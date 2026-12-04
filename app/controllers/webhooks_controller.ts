import vine from '@vinejs/vine'
import type { HttpContext } from '@adonisjs/core/http'
import CloudflareStreamService, {
  type CloudflareWebhookPayload,
} from '#services/cloudflare_stream_service'
import XenditService, { type XenditInvoiceWebhookPayload } from '#services/xendit_service'

const xenditInvoiceWebhookValidator = vine.compile(
  vine.object({
    id: vine.string().trim().minLength(2).maxLength(160),
    external_id: vine.string().trim().minLength(2).maxLength(160),
    status: vine.string().trim().minLength(2).maxLength(40),
    amount: vine.number().min(0),
    paid_amount: vine.number().min(0).optional(),
    currency: vine.string().trim().maxLength(10).optional(),
    paid_at: vine.string().trim().maxLength(64).optional(),
    payment_method: vine.string().trim().maxLength(80).optional(),
    payment_channel: vine.string().trim().maxLength(80).optional(),
  })
)

const cloudflareStreamWebhookValidator = vine.compile(
  vine.object({
    uid: vine.string().trim().minLength(3).maxLength(128),
    readyToStream: vine.boolean(),
    duration: vine.number().min(0).optional(),
    status: vine
      .object({
        state: vine.string().optional(),
        errorReasonCode: vine.string().optional(),
        errorReasonText: vine.string().optional(),
      })
      .optional(),
    input: vine
      .object({
        width: vine.number().min(1).optional(),
        height: vine.number().min(1).optional(),
      })
      .optional(),
    meta: vine
      .object({
        companyId: vine.string().uuid().optional(),
        lessonId: vine.string().uuid().optional(),
        actorUserId: vine.string().uuid().optional(),
        videoFormat: vine.enum(['standard', 'reel'] as const).optional(),
      })
      .optional(),
  })
)

export default class WebhooksController {
  private streamService = new CloudflareStreamService()
  private xenditService = new XenditService()

  /**
   * POST /api/v1/webhooks/cloudflare/stream
   * Verifies `Webhook-Signature` HMAC-SHA256 + timestamp replay window, validates schema,
   * and idempotently syncs video duration onto `lessons` and company quota.
   */
  async cloudflareStream({ request, response }: HttpContext) {
    const rawBody = request.raw() ?? JSON.stringify(request.body())
    const signature = request.header('webhook-signature')

    if (!this.streamService.verifyWebhookSignature(rawBody, signature)) {
      return response.unauthorized({
        success: false,
        error: {
          code: 'E_INVALID_WEBHOOK_SIGNATURE',
          message: 'Invalid Cloudflare Stream webhook signature.',
        },
      })
    }

    const payload = (await request.validateUsing(
      cloudflareStreamWebhookValidator
    )) as CloudflareWebhookPayload
    const result = await this.streamService.handleWebhookEvent(payload)

    return {
      success: true,
      data: result,
    }
  }

  /**
   * POST /api/v1/webhooks/xendit/invoice
   * Verifies `x-callback-token` in constant time, validates payload via VineJS,
   * and idempotently activates company subscription quotas on PAID/SETTLED.
   */
  async xenditInvoice({ request, response }: HttpContext) {
    const callbackToken = request.header('x-callback-token')

    if (!this.xenditService.verifyCallbackToken(callbackToken)) {
      return response.unauthorized({
        success: false,
        error: {
          code: 'E_INVALID_XENDIT_CALLBACK_TOKEN',
          message: 'Invalid Xendit webhook callback token.',
        },
      })
    }

    const payload = (await request.validateUsing(
      xenditInvoiceWebhookValidator
    )) as XenditInvoiceWebhookPayload

    const result = await this.xenditService.handleInvoiceWebhook(payload)

    return {
      success: true,
      data: result,
    }
  }
}
