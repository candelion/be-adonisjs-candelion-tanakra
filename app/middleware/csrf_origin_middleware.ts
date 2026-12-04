import type { HttpContext } from '@adonisjs/core/http'
import type { NextFn } from '@adonisjs/core/types/http'
import { allowedOrigins } from '#config/cors'
import TanakraException from '#exceptions/tanakra_exception'

const STATE_CHANGING_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE'])

/**
 * Perlindungan CSRF untuk API yang mengautentikasi lewat cookie.
 *
 * Setiap permintaan yang mengubah data wajib membawa header `Origin` dari
 * frontend yang diizinkan. Browser selalu mengirim `Origin` pada request
 * POST/PUT/PATCH/DELETE dan nilainya tidak bisa dipalsukan oleh JavaScript,
 * sehingga situs lain tidak dapat memakai cookie pengguna.
 */
export default class CsrfOriginMiddleware {
  async handle(ctx: HttpContext, next: NextFn) {
    if (!STATE_CHANGING_METHODS.has(ctx.request.method())) {
      return next()
    }

    const origin = ctx.request.header('origin')

    if (!origin || !allowedOrigins.includes(origin)) {
      throw new TanakraException('messages.access.csrf_origin_rejected', {
        status: 403,
        code: 'E_CSRF_ORIGIN_REJECTED',
      })
    }

    return next()
  }
}
