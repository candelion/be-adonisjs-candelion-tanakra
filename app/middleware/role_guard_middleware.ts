import type { HttpContext } from '@adonisjs/core/http'
import type { NextFn } from '@adonisjs/core/types/http'
import VexoraException from '#exceptions/vexora_exception'
import type { UserRole } from '../types/vexora.js'

/**
 * Role-Based Access Control (RBAC) middleware supporting:
 * `platform_super_admin`, `company_admin`, `curator`, `creator`, `learner`.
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
      throw new VexoraException('messages.tenant.role_forbidden', {
        status: 403,
        code: 'E_ROLE_FORBIDDEN',
      })
    }

    return next()
  }
}
