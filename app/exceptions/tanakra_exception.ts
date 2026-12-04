import { Exception } from '@adonisjs/core/exceptions'
import type { HttpContext } from '@adonisjs/core/http'

/**
 * Exception domain dengan pesan yang diterjemahkan lewat i18n (`id` / `en`).
 */
export default class TanakraException extends Exception {
  constructor(
    public translationKey: string,
    options: {
      status?: number
      code?: string
      params?: Record<string, string | number>
      details?: unknown
    } = {}
  ) {
    super(translationKey, {
      status: options.status ?? 400,
      code: options.code ?? 'E_TANAKRA_DOMAIN_ERROR',
    })
    this.params = options.params ?? {}
    this.details = options.details
  }

  public params: Record<string, string | number>
  public details?: unknown

  async handle(error: this, ctx: HttpContext) {
    const message = ctx.i18n ? ctx.i18n.t(error.translationKey, error.params) : error.translationKey

    return ctx.response.status(error.status).send({
      success: false,
      error: {
        code: error.code,
        message,
        locale: ctx.locale ?? 'id',
        ...(error.details !== undefined ? { details: error.details } : {}),
      },
    })
  }
}
