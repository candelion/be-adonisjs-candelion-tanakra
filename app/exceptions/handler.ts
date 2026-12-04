import app from '@adonisjs/core/services/app'
import { type HttpContext, ExceptionHandler } from '@adonisjs/core/http'

export default class HttpExceptionHandler extends ExceptionHandler {
  /**
   * In debug mode, the exception handler will display verbose errors
   * with pretty printed stack traces.
   */
  protected debug = !app.inProduction

  /**
   * The method is used for handling errors and returning
   * response to the client
   */
  async handle(error: unknown, ctx: HttpContext) {
    const pgCode =
      typeof error === 'object' && error !== null && 'code' in error
        ? String((error as { code?: unknown }).code ?? '')
        : ''

    // Gracefully map PostgreSQL invalid UUID syntax (22P02) & unique constraint (23505)
    if (pgCode === '22P02') {
      return ctx.response.status(400).send({
        success: false,
        error: {
          code: 'E_INVALID_IDENTIFIER',
          message:
            ctx.locale === 'en'
              ? 'Invalid identifier format.'
              : 'Format ID yang diberikan tidak valid.',
        },
      })
    }

    if (pgCode === '23505') {
      return ctx.response.status(409).send({
        success: false,
        error: {
          code: 'E_DUPLICATE_CONFLICT',
          message:
            ctx.locale === 'en'
              ? 'A record with this unique value already exists.'
              : 'Data dengan nilai unik tersebut sudah terdaftar.',
        },
      })
    }

    return super.handle(error, ctx)
  }

  /**
   * The method is used to report error to the logging service or
   * the a third party error monitoring service.
   *
   * @note You should not attempt to send a response from this method.
   */
  async report(error: unknown, ctx: HttpContext) {
    return super.report(error, ctx)
  }
}
