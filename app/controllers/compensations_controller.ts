import type { HttpContext } from '@adonisjs/core/http'
import AuditService from '#services/audit_service'
import {
  NegotiationService,
  PaymentService,
  ValuationService,
  NEGOTIATION_STATUSES,
  PAYMENT_STATUSES,
  VALUATION_STATUSES,
  type NegotiationStatus,
  type PaymentStatus,
  type ValuationStatus,
} from '#services/compensation_service'
import TanakraException from '#exceptions/tanakra_exception'
import { optionalQuery, parsePagination } from '#services/query_utils'
import {
  agreeNegotiationValidator,
  createNegotiationValidator,
  createPaymentValidator,
  createValuationValidator,
  decideValuationValidator,
  payPaymentValidator,
  updateNegotiationValidator,
  updatePaymentValidator,
  updateValuationValidator,
} from '#validators/compensation'

function isoDate(value: { toISODate: () => string | null } | null | undefined): string | null {
  if (!value) return null
  return value.toISODate()
}

function isoDateTime(value: { toISO: () => string | null } | null | undefined): string | null {
  if (!value) return null
  return value.toISO()
}

function enumQuery<T extends string>(value: string | null, allowed: readonly T[], code: string) {
  if (value && !allowed.includes(value as T)) {
    throw new TanakraException('messages.compensation.invalid_filter', {
      status: 422,
      code,
    })
  }
  return value as T | null
}

/**
 * Rantai kompensasi: penilaian, negosiasi, dan pembayaran.
 */
export default class CompensationsController {
  private valuations = new ValuationService()
  private negotiations = new NegotiationService()
  private payments = new PaymentService()
  private audit = new AuditService()

  async valuationsIndex({ request }: HttpContext) {
    const { page, limit } = parsePagination(request)
    const status = enumQuery(
      optionalQuery(request, 'status'),
      VALUATION_STATUSES,
      'E_INVALID_VALUATION_STATUS'
    )
    const result = await this.valuations.list(
      {
        projectId: optionalQuery(request, 'projectId'),
        landId: optionalQuery(request, 'landId'),
        status: status as ValuationStatus | null,
        search: optionalQuery(request, 'search'),
      },
      page,
      limit
    )
    return this.indexResponse(result.rows, result.total, page, limit)
  }

  async valuationsShow({ params }: HttpContext) {
    const record = await this.valuations.findById(params.id)
    if (!record) {
      throw new TanakraException('messages.valuations.not_found', {
        status: 404,
        code: 'E_VALUATION_NOT_FOUND',
      })
    }
    return { success: true, data: record }
  }

  async valuationsStore(ctx: HttpContext) {
    const { request, response, i18n, auth } = ctx
    const payload = await request.validateUsing(createValuationValidator, {
      messagesProvider: i18n.createMessagesProvider(),
    })
    const record = await this.valuations.create(
      {
        landId: payload.landId,
        method: payload.method,
        status: payload.status,
        marketValue: payload.marketValue,
        offerValue: payload.offerValue,
        valuationDate: isoDate(payload.valuationDate),
        valuerName: payload.valuerName ?? null,
        notes: payload.notes ?? null,
      },
      auth.getUserOrFail().id
    )
    await this.audit.record({
      ctx,
      actor: auth.getUserOrFail(),
      action: 'valuation.created',
      module: 'valuations',
      referenceType: 'valuation',
      referenceId: record.id,
      description: `Membuat penilaian bidang ${record.land.code}.`,
      metadata: {
        landId: record.landId,
        projectId: record.projectId,
        offerValue: record.offerValue,
      },
    })
    response.status(201)
    return { success: true, message: i18n.t('messages.valuations.created'), data: record }
  }

  async valuationsUpdate(ctx: HttpContext) {
    const { params, request, i18n, auth } = ctx
    const payload = await request.validateUsing(updateValuationValidator, {
      messagesProvider: i18n.createMessagesProvider(),
    })
    const record = await this.valuations.update(params.id, {
      method: payload.method,
      status: payload.status,
      marketValue: payload.marketValue,
      offerValue: payload.offerValue,
      valuationDate:
        payload.valuationDate === undefined ? undefined : isoDate(payload.valuationDate),
      valuerName: payload.valuerName,
      notes: payload.notes,
    })
    await this.audit.record({
      ctx,
      actor: auth.getUserOrFail(),
      action: 'valuation.updated',
      module: 'valuations',
      referenceType: 'valuation',
      referenceId: record.id,
      description: `Memperbarui penilaian bidang ${record.land.code}.`,
      metadata: {
        landId: record.landId,
        projectId: record.projectId,
        fields: Object.keys(payload),
      },
    })
    return { success: true, message: i18n.t('messages.valuations.updated'), data: record }
  }

  async valuationsDecide(ctx: HttpContext, decision: 'approved' | 'rejected') {
    const { params, request, i18n, auth } = ctx
    const payload = await request.validateUsing(decideValuationValidator, {
      messagesProvider: i18n.createMessagesProvider(),
    })
    const record = await this.valuations.decide(
      params.id,
      decision,
      payload.approvedValue ?? null,
      auth.getUserOrFail().id
    )
    await this.audit.record({
      ctx,
      actor: auth.getUserOrFail(),
      action: decision === 'approved' ? 'valuation.approved' : 'valuation.rejected',
      module: 'valuations',
      referenceType: 'valuation',
      referenceId: record.id,
      description: `${decision === 'approved' ? 'Menyetujui' : 'Menolak'} penilaian bidang ${record.land.code}.`,
      metadata: {
        landId: record.landId,
        projectId: record.projectId,
        approvedValue: record.approvedValue,
      },
    })
    return {
      success: true,
      message: i18n.t(
        decision === 'approved' ? 'messages.valuations.approved' : 'messages.valuations.rejected'
      ),
      data: record,
    }
  }

  async valuationsApprove(ctx: HttpContext) {
    return this.valuationsDecide(ctx, 'approved')
  }

  async valuationsReject(ctx: HttpContext) {
    return this.valuationsDecide(ctx, 'rejected')
  }

  async valuationsDestroy(ctx: HttpContext) {
    const { params, i18n, auth } = ctx
    const record = await this.valuations.findById(params.id)
    if (!record) {
      throw new TanakraException('messages.valuations.not_found', {
        status: 404,
        code: 'E_VALUATION_NOT_FOUND',
      })
    }
    await this.valuations.remove(record.id)
    await this.audit.record({
      ctx,
      actor: auth.getUserOrFail(),
      action: 'valuation.deleted',
      module: 'valuations',
      referenceType: 'valuation',
      referenceId: record.id,
      description: `Menghapus penilaian bidang ${record.land.code}.`,
      metadata: { landId: record.landId, projectId: record.projectId },
    })
    return { success: true, message: i18n.t('messages.valuations.deleted') }
  }

  async negotiationsIndex({ request }: HttpContext) {
    const { page, limit } = parsePagination(request)
    const status = enumQuery(
      optionalQuery(request, 'status'),
      NEGOTIATION_STATUSES,
      'E_INVALID_NEGOTIATION_STATUS'
    )
    const result = await this.negotiations.list(
      {
        projectId: optionalQuery(request, 'projectId'),
        landId: optionalQuery(request, 'landId'),
        status: status as NegotiationStatus | null,
        search: optionalQuery(request, 'search'),
      },
      page,
      limit
    )
    return this.indexResponse(result.rows, result.total, page, limit)
  }

  async negotiationsShow({ params }: HttpContext) {
    const record = await this.negotiations.findById(params.id)
    if (!record) {
      throw new TanakraException('messages.negotiations.not_found', {
        status: 404,
        code: 'E_NEGOTIATION_NOT_FOUND',
      })
    }
    return { success: true, data: record }
  }

  async negotiationsStore(ctx: HttpContext) {
    const { request, response, i18n, auth } = ctx
    const payload = await request.validateUsing(createNegotiationValidator, {
      messagesProvider: i18n.createMessagesProvider(),
    })
    const record = await this.negotiations.create(
      {
        landId: payload.landId,
        status: payload.status,
        round: payload.round,
        offerAmount: payload.offerAmount,
        counterAmount: payload.counterAmount ?? null,
        scheduledAt: isoDate(payload.scheduledAt),
        negotiatorId: payload.negotiatorId ?? null,
        notes: payload.notes ?? null,
      },
      auth.getUserOrFail().id
    )
    await this.audit.record({
      ctx,
      actor: auth.getUserOrFail(),
      action: 'negotiation.created',
      module: 'negotiations',
      referenceType: 'negotiation',
      referenceId: record.id,
      description: `Membuat negosiasi bidang ${record.land.code}.`,
      metadata: { landId: record.landId, projectId: record.projectId, round: record.round },
    })
    response.status(201)
    return { success: true, message: i18n.t('messages.negotiations.created'), data: record }
  }

  async negotiationsUpdate(ctx: HttpContext) {
    const { params, request, i18n, auth } = ctx
    const payload = await request.validateUsing(updateNegotiationValidator, {
      messagesProvider: i18n.createMessagesProvider(),
    })
    const record = await this.negotiations.update(params.id, {
      status: payload.status,
      round: payload.round,
      offerAmount: payload.offerAmount,
      counterAmount: payload.counterAmount,
      scheduledAt: payload.scheduledAt === undefined ? undefined : isoDate(payload.scheduledAt),
      closedAt: payload.closedAt === undefined ? undefined : isoDate(payload.closedAt),
      negotiatorId: payload.negotiatorId,
      notes: payload.notes,
    })
    await this.audit.record({
      ctx,
      actor: auth.getUserOrFail(),
      action: 'negotiation.updated',
      module: 'negotiations',
      referenceType: 'negotiation',
      referenceId: record.id,
      description: `Memperbarui negosiasi bidang ${record.land.code}.`,
      metadata: {
        landId: record.landId,
        projectId: record.projectId,
        fields: Object.keys(payload),
      },
    })
    return { success: true, message: i18n.t('messages.negotiations.updated'), data: record }
  }

  async negotiationsAgree(ctx: HttpContext) {
    const { params, request, i18n, auth } = ctx
    const payload = await request.validateUsing(agreeNegotiationValidator, {
      messagesProvider: i18n.createMessagesProvider(),
    })
    const record = await this.negotiations.agree(
      params.id,
      payload.agreedAmount,
      isoDate(payload.closedAt)
    )
    await this.audit.record({
      ctx,
      actor: auth.getUserOrFail(),
      action: 'negotiation.agreed',
      module: 'negotiations',
      referenceType: 'negotiation',
      referenceId: record.id,
      description: `Menyepakati kompensasi bidang ${record.land.code}.`,
      metadata: {
        landId: record.landId,
        projectId: record.projectId,
        agreedAmount: record.agreedAmount,
      },
    })
    return { success: true, message: i18n.t('messages.negotiations.agreed'), data: record }
  }

  async negotiationsDestroy(ctx: HttpContext) {
    const { params, i18n, auth } = ctx
    const record = await this.negotiations.findById(params.id)
    if (!record) {
      throw new TanakraException('messages.negotiations.not_found', {
        status: 404,
        code: 'E_NEGOTIATION_NOT_FOUND',
      })
    }
    await this.negotiations.remove(record.id)
    await this.audit.record({
      ctx,
      actor: auth.getUserOrFail(),
      action: 'negotiation.deleted',
      module: 'negotiations',
      referenceType: 'negotiation',
      referenceId: record.id,
      description: `Menghapus negosiasi bidang ${record.land.code}.`,
      metadata: { landId: record.landId, projectId: record.projectId },
    })
    return { success: true, message: i18n.t('messages.negotiations.deleted') }
  }

  async paymentsIndex({ request }: HttpContext) {
    const { page, limit } = parsePagination(request)
    const status = enumQuery(
      optionalQuery(request, 'status'),
      PAYMENT_STATUSES,
      'E_INVALID_PAYMENT_STATUS'
    )
    const result = await this.payments.list(
      {
        projectId: optionalQuery(request, 'projectId'),
        landId: optionalQuery(request, 'landId'),
        status: status as PaymentStatus | null,
        search: optionalQuery(request, 'search'),
      },
      page,
      limit
    )
    return this.indexResponse(result.rows, result.total, page, limit)
  }

  async paymentsShow({ params }: HttpContext) {
    const record = await this.payments.findById(params.id)
    if (!record) {
      throw new TanakraException('messages.payments.not_found', {
        status: 404,
        code: 'E_PAYMENT_NOT_FOUND',
      })
    }
    return { success: true, data: record }
  }

  async paymentsStore(ctx: HttpContext) {
    const { request, response, i18n, auth } = ctx
    const payload = await request.validateUsing(createPaymentValidator, {
      messagesProvider: i18n.createMessagesProvider(),
    })
    const record = await this.payments.create(
      {
        landId: payload.landId,
        status: payload.status,
        term: payload.term,
        amount: payload.amount,
        dueDate: isoDate(payload.dueDate),
        notes: payload.notes ?? null,
      },
      auth.getUserOrFail().id
    )
    await this.audit.record({
      ctx,
      actor: auth.getUserOrFail(),
      action: 'payment.created',
      module: 'payments',
      referenceType: 'payment',
      referenceId: record.id,
      description: `Membuat pembayaran ${record.term} untuk bidang ${record.land.code}.`,
      metadata: { landId: record.landId, projectId: record.projectId, amount: record.amount },
    })
    response.status(201)
    return { success: true, message: i18n.t('messages.payments.created'), data: record }
  }

  async paymentsUpdate(ctx: HttpContext) {
    const { params, request, i18n, auth } = ctx
    const payload = await request.validateUsing(updatePaymentValidator, {
      messagesProvider: i18n.createMessagesProvider(),
    })
    const record = await this.payments.update(params.id, {
      status: payload.status,
      term: payload.term,
      amount: payload.amount,
      dueDate: payload.dueDate === undefined ? undefined : isoDate(payload.dueDate),
      notes: payload.notes,
    })
    await this.audit.record({
      ctx,
      actor: auth.getUserOrFail(),
      action: 'payment.updated',
      module: 'payments',
      referenceType: 'payment',
      referenceId: record.id,
      description: `Memperbarui pembayaran ${record.term} bidang ${record.land.code}.`,
      metadata: {
        landId: record.landId,
        projectId: record.projectId,
        fields: Object.keys(payload),
      },
    })
    return { success: true, message: i18n.t('messages.payments.updated'), data: record }
  }

  async paymentsApprove(ctx: HttpContext) {
    const { params, i18n, auth } = ctx
    const record = await this.payments.approve(params.id, auth.getUserOrFail().id)
    await this.audit.record({
      ctx,
      actor: auth.getUserOrFail(),
      action: 'payment.approved',
      module: 'payments',
      referenceType: 'payment',
      referenceId: record.id,
      description: `Menyetujui pembayaran ${record.term} bidang ${record.land.code}.`,
      metadata: { landId: record.landId, projectId: record.projectId, amount: record.amount },
    })
    return { success: true, message: i18n.t('messages.payments.approved'), data: record }
  }

  async paymentsPay(ctx: HttpContext) {
    const { params, request, i18n, auth } = ctx
    const payload = await request.validateUsing(payPaymentValidator, {
      messagesProvider: i18n.createMessagesProvider(),
    })
    const record = await this.payments.pay(params.id, {
      paidAt: isoDateTime(payload.paidAt),
      paymentMethod: payload.paymentMethod ?? null,
      referenceNumber: payload.referenceNumber ?? null,
    })
    await this.audit.record({
      ctx,
      actor: auth.getUserOrFail(),
      action: 'payment.paid',
      module: 'payments',
      referenceType: 'payment',
      referenceId: record.id,
      description: `Menandai pembayaran ${record.term} bidang ${record.land.code} lunas.`,
      metadata: {
        landId: record.landId,
        projectId: record.projectId,
        amount: record.amount,
        paidAt: record.paidAt,
      },
    })
    return { success: true, message: i18n.t('messages.payments.paid'), data: record }
  }

  async paymentsDestroy(ctx: HttpContext) {
    const { params, i18n, auth } = ctx
    const record = await this.payments.findById(params.id)
    if (!record) {
      throw new TanakraException('messages.payments.not_found', {
        status: 404,
        code: 'E_PAYMENT_NOT_FOUND',
      })
    }
    await this.payments.remove(record.id)
    await this.audit.record({
      ctx,
      actor: auth.getUserOrFail(),
      action: 'payment.deleted',
      module: 'payments',
      referenceType: 'payment',
      referenceId: record.id,
      description: `Menghapus pembayaran ${record.term} bidang ${record.land.code}.`,
      metadata: { landId: record.landId, projectId: record.projectId },
    })
    return { success: true, message: i18n.t('messages.payments.deleted') }
  }

  private indexResponse(rows: unknown[], total: number, page: number, limit: number) {
    return {
      success: true,
      meta: {
        total,
        perPage: limit,
        currentPage: page,
        lastPage: Math.max(1, Math.ceil(total / limit)),
        firstPage: 1,
      },
      data: rows,
    }
  }
}
