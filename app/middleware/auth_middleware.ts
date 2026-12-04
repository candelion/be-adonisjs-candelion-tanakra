import { DateTime } from 'luxon'
import type { HttpContext } from '@adonisjs/core/http'
import type { NextFn } from '@adonisjs/core/types/http'
import type { Authenticators } from '@adonisjs/auth/types'
import env from '#start/env'
import TanakraException from '#exceptions/tanakra_exception'

/**
 * Kunci sesi yang menyimpan waktu login (ISO 8601) untuk membatasi umur
 * absolut sesi, terlepas dari aktivitas pengguna.
 */
export const SESSION_LOGIN_AT_KEY = 'login_at'

/**
 * Memastikan request datang dari pengguna yang sudah login, akunnya aktif,
 * dan sesinya belum melewati `SESSION_LIFETIME_HOURS` sejak login.
 */
export default class AuthMiddleware {
  async handle(
    ctx: HttpContext,
    next: NextFn,
    options: {
      guards?: (keyof Authenticators)[]
    } = {}
  ) {
    await ctx.auth.authenticateUsing(options.guards ?? ['web'])

    const user = ctx.auth.getUserOrFail()

    if (!user.isActive || user.deletedAt) {
      await ctx.auth.use('web').logout()
      throw new TanakraException('messages.auth.account_inactive', {
        status: 403,
        code: 'E_ACCOUNT_INACTIVE',
      })
    }

    const loginAt = ctx.session.get(SESSION_LOGIN_AT_KEY)
    const startedAt = typeof loginAt === 'string' ? DateTime.fromISO(loginAt) : null
    const lifetimeHours = env.get('SESSION_LIFETIME_HOURS', 8)
    const elapsedHours = startedAt?.isValid ? DateTime.utc().diff(startedAt).as('hours') : Infinity

    if (elapsedHours >= lifetimeHours) {
      await ctx.auth.use('web').logout()
      throw new TanakraException('messages.auth.session_expired', {
        status: 401,
        code: 'E_SESSION_EXPIRED',
      })
    }

    const invalidBefore = user.sessionInvalidBefore
    if (invalidBefore && startedAt && startedAt < invalidBefore) {
      await ctx.auth.use('web').logout()
      throw new TanakraException('messages.auth.session_revoked', {
        status: 401,
        code: 'E_SESSION_REVOKED',
      })
    }

    return next()
  }
}
