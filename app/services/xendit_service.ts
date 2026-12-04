import crypto from 'node:crypto'
import { DateTime } from 'luxon'
import db from '@adonisjs/lucid/services/db'
import logger from '@adonisjs/core/services/logger'
import env from '#start/env'
import Company from '#models/company'
import SubscriptionPlan from '#models/subscription_plan'
import SubscriptionInvoice from '#models/subscription_invoice'
import NotificationService from '#services/notification_service'
import VexoraException from '#exceptions/vexora_exception'

export interface XenditInvoiceWebhookPayload {
  id: string
  external_id: string
  status: string
  amount: number
  paid_amount?: number
  currency?: string
  paid_at?: string
  payment_method?: string
  payment_channel?: string
}

export interface CreateCheckoutResult {
  mode: 'xendit' | 'dev_sandbox'
  status: 'pending' | 'paid'
  externalReferenceId: string
  paymentUrl: string | null
  gatewayResponse: Record<string, unknown>
}

/**
 * Xendit Payment Gateway Integration Service:
 * - Creates real Xendit Invoices (`POST https://api.xendit.co/v2/invoices`) when `XENDIT_SECRET_KEY` is configured.
 * - Fails closed in production if `XENDIT_SECRET_KEY` is missing (no free upgrades in production).
 * - Verifies `x-callback-token` in constant time via `crypto.timingSafeEqual`.
 * - Idempotently activates company subscription quotas ONLY when Xendit posts `PAID`/`SETTLED`.
 * - Periodically downgrades expired active subscriptions to `past_due` and alerts Company Admins.
 */
export default class XenditService {
  private readonly xenditBaseUrl = 'https://api.xendit.co/v2/invoices'
  private readonly notifications = new NotificationService()

  private get secretKey(): string {
    return (env.get('XENDIT_SECRET_KEY') ?? '').trim()
  }

  private get webhookToken(): string {
    return (env.get('XENDIT_WEBHOOK_TOKEN') ?? '').trim()
  }

  private get isProduction(): boolean {
    return env.get('NODE_ENV') === 'production' || Boolean(env.get('XENDIT_IS_PRODUCTION'))
  }

  /**
   * Constant-time verification of Xendit's `x-callback-token` webhook header.
   * Always fails closed when `XENDIT_WEBHOOK_TOKEN` is missing or empty.
   */
  verifyCallbackToken(providedToken: string | undefined, expectedTokenOverride?: string): boolean {
    const expected = (expectedTokenOverride ?? this.webhookToken).trim()
    if (!expected || !providedToken) {
      return false
    }

    const expectedBuf = Buffer.from(expected, 'utf8')
    const providedBuf = Buffer.from(providedToken.trim(), 'utf8')
    if (expectedBuf.length !== providedBuf.length) {
      return false
    }

    return crypto.timingSafeEqual(expectedBuf, providedBuf)
  }

  /**
   * Creates a Xendit Invoice checkout session.
   * - If `XENDIT_SECRET_KEY` is configured: calls Xendit v2 Invoices API and returns a `pending` checkout URL.
   * - If missing in production: throws 503 `E_PAYMENT_GATEWAY_NOT_CONFIGURED`.
   * - If missing in development/test: returns `dev_sandbox` so local workflows remain testable without live keys.
   */
  async createCheckoutInvoice(params: {
    invoiceNumber: string
    company: Company
    plan: SubscriptionPlan
    currency: 'IDR' | 'USD'
    amount: number
    payerEmail: string
    locale: 'en' | 'id'
  }): Promise<CreateCheckoutResult> {
    if (!this.secretKey) {
      if (this.isProduction) {
        throw new VexoraException('messages.quota.payment_gateway_not_configured', {
          status: 503,
          code: 'E_PAYMENT_GATEWAY_NOT_CONFIGURED',
        })
      }

      return {
        mode: 'dev_sandbox',
        status: 'paid',
        externalReferenceId: `sandbox_${crypto.randomBytes(6).toString('hex')}`,
        paymentUrl: null,
        gatewayResponse: { sandbox: true },
      }
    }

    const frontendBase = (env.get('FRONTEND_URL') ?? 'http://localhost:3000').replace(/\/$/, '')
    const authHeader = `Basic ${Buffer.from(`${this.secretKey}:`).toString('base64')}`

    const body = {
      external_id: params.invoiceNumber,
      amount: params.amount,
      currency: params.currency,
      payer_email: params.payerEmail,
      description: `VEXORA Subscription Upgrade: ${params.plan.getLocalizedName(params.locale)} (${params.company.name})`,
      invoice_duration: 86400, // 24 hours
      success_redirect_url: `${frontendBase}/${params.locale}/admin?payment=success&invoice=${encodeURIComponent(params.invoiceNumber)}`,
      failure_redirect_url: `${frontendBase}/${params.locale}/admin?payment=failed&invoice=${encodeURIComponent(params.invoiceNumber)}`,
      metadata: {
        companyId: params.company.id,
        subscriptionPlanId: params.plan.id,
        invoiceNumber: params.invoiceNumber,
      },
    }

    const response = await fetch(this.xenditBaseUrl, {
      method: 'POST',
      headers: {
        'Authorization': authHeader,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
    })

    const json = (await response.json().catch(() => ({}))) as {
      id?: string
      invoice_url?: string
      message?: string
      error_code?: string
    }

    if (!response.ok || !json.id || !json.invoice_url) {
      logger.error(
        { status: response.status, errorCode: json.error_code, message: json.message },
        'Xendit invoice creation failed'
      )
      throw new VexoraException('messages.quota.payment_gateway_error', {
        status: 502,
        code: 'E_XENDIT_INVOICE_FAILED',
      })
    }

    return {
      mode: 'xendit',
      status: 'pending',
      externalReferenceId: json.id,
      paymentUrl: json.invoice_url,
      gatewayResponse: json as Record<string, unknown>,
    }
  }

  /**
   * Idempotently processes Xendit Invoice webhook callbacks (`PAID`, `SETTLED`, `EXPIRED`, `FAILED`).
   * Unlocks company plan quotas atomically inside a DB transaction with row locking (`forUpdate`).
   */
  async handleInvoiceWebhook(payload: XenditInvoiceWebhookPayload) {
    const normalizedStatus = payload.status.toUpperCase()
    const isPaid = normalizedStatus === 'PAID' || normalizedStatus === 'SETTLED'
    const isFailed = normalizedStatus === 'EXPIRED' || normalizedStatus === 'FAILED'

    const txResult = await db.transaction(async (trx) => {
      const invoice = await SubscriptionInvoice.query({ client: trx })
        .where((q) => {
          q.where('external_reference_id', payload.id).orWhere('invoice_number', payload.external_id)
        })
        .forUpdate()
        .first()

      if (!invoice) {
        return { outcome: 'not_found' as const }
      }

      if (invoice.status === 'paid') {
        return { outcome: 'already_paid' as const }
      }

      if (isFailed) {
        invoice.status = 'failed'
        invoice.metadata = {
          ...(invoice.metadata ?? {}),
          xenditWebhookStatus: normalizedStatus,
        }
        await invoice.useTransaction(trx).save()
        return { outcome: 'marked_failed' as const }
      }

      if (!isPaid) {
        return { outcome: 'ignored' as const }
      }

      // Verify currency matches invoice currency and paid amount is not less than invoice amount
      if (
        payload.currency &&
        payload.currency.toUpperCase() !== invoice.currency.toUpperCase()
      ) {
        logger.warn(
          {
            invoiceNumber: invoice.invoiceNumber,
            expectedCurrency: invoice.currency,
            receivedCurrency: payload.currency,
          },
          'Xendit webhook currency mismatch rejected'
        )
        return { outcome: 'ignored' as const }
      }

      const receivedAmount = Number(payload.paid_amount ?? payload.amount ?? 0)
      if (receivedAmount < Number(invoice.amount)) {
        logger.warn(
          {
            invoiceNumber: invoice.invoiceNumber,
            expectedAmount: invoice.amount,
            receivedAmount,
          },
          'Xendit webhook underpayment rejected'
        )
        return { outcome: 'ignored' as const }
      }

      const plan = await SubscriptionPlan.query({ client: trx })
        .where('id', invoice.subscriptionPlanId)
        .first()

      if (!plan) {
        return { outcome: 'not_found' as const }
      }

      const paidAt = payload.paid_at ? DateTime.fromISO(payload.paid_at).toUTC() : DateTime.utc()
      const periodEndsAt = paidAt.plus({ days: plan.billingCycleDays })

      invoice.status = 'paid'
      invoice.paidAt = paidAt.isValid ? paidAt : DateTime.utc()
      invoice.periodStartsAt = invoice.paidAt
      invoice.periodEndsAt = periodEndsAt.isValid
        ? periodEndsAt
        : DateTime.utc().plus({ days: plan.billingCycleDays })
      invoice.externalReferenceId = payload.id
      invoice.metadata = {
        ...(invoice.metadata ?? {}),
        xenditWebhookStatus: normalizedStatus,
        paymentMethod: payload.payment_method ?? null,
        paymentChannel: payload.payment_channel ?? null,
      }
      await invoice.useTransaction(trx).save()

      await Company.query({ client: trx }).where('id', invoice.companyId).update({
        subscription_plan_id: plan.id,
        billing_status: 'active',
        subscription_starts_at: invoice.periodStartsAt.toSQL(),
        subscription_ends_at: invoice.periodEndsAt.toSQL(),
        max_video_seconds: plan.maxVideoSeconds,
        max_storage_bytes: plan.maxStorageBytes,
      })

      return {
        outcome: 'activated' as const,
        companyId: invoice.companyId,
        planNameEn: plan.nameEn,
        planNameId: plan.nameId,
      }
    })

    if (txResult.outcome === 'activated') {
      await this.notifications.notifyRoles(txResult.companyId, ['company_admin'], {
        type: 'system',
        titleI18n: {
          en: `Subscription Upgraded: ${txResult.planNameEn}`,
          id: `Langganan Di-upgrade: ${txResult.planNameId}`,
        },
        bodyI18n: {
          en: `Payment verified via Xendit. Your new video and file storage quotas are now active.`,
          id: `Pembayaran Xendit telah terverifikasi. Kuota video dan penyimpanan file baru Anda kini aktif.`,
        },
        actionUrl: '/admin',
        metadata: { xenditInvoiceId: payload.id, externalId: payload.external_id },
      })
    }

    return { outcome: txResult.outcome, externalId: payload.external_id }
  }

  /**
   * Periodic subscription lifecycle maintenance job:
   * Marks active companies whose `subscription_ends_at` has passed as `past_due`
   * and notifies Company Admins.
   */
  async syncExpiredSubscriptions(): Promise<{ expiredCount: number }> {
    const now = DateTime.utc()
    const expiredCompanies = await Company.query()
      .where('billing_status', 'active')
      .whereNotNull('subscription_ends_at')
      .where('subscription_ends_at', '<', now.toSQL()!)

    for (const company of expiredCompanies) {
      company.billingStatus = 'past_due'
      await company.save()

      await this.notifications.notifyRoles(company.id, ['company_admin'], {
        type: 'system',
        titleI18n: {
          en: 'Company Subscription Past Due',
          id: 'Masa Aktif Langganan Perusahaan Berakhir',
        },
        bodyI18n: {
          en: 'Your current billing cycle has ended. Please renew or upgrade your plan in Admin Console to avoid service interruption.',
          id: 'Periode langganan Anda telah berakhir. Silakan perpanjang atau upgrade paket di Konsol Admin untuk menghindari gangguan layanan.',
        },
        actionUrl: '/admin',
        metadata: { billingStatus: 'past_due' },
      })
    }

    return { expiredCount: expiredCompanies.length }
  }
}
