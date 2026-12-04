import type { HttpContext } from '@adonisjs/core/http'
import type { NextFn } from '@adonisjs/core/types/http'
import TanakraException from '#exceptions/tanakra_exception'
import type { UserRole } from '../types/tanakra.js'

/**
 * Pembatas berdasarkan peran. Untuk hak akses granular per modul,
 * gunakan `middleware.permission({ module, action })`.
 */
export default class RoleGuardMiddleware {
  async handle(
    ctx: HttpContext,
    next: NextFn,
    options: {
      roles: UserRole[]
    }
  ) {
    const user = ctx.auth.getUserOrFail()

    if (!options.roles.includes(user.role)) {
      throw new TanakraException('messages.access.role_forbidden', {
        status: 403,
        code: 'E_ROLE_FORBIDDEN',
      })
    }

    return next()
  }
}
