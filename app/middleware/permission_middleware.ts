import type { HttpContext } from '@adonisjs/core/http'
import type { NextFn } from '@adonisjs/core/types/http'
import type { PermissionAction, PermissionModule } from '../types/tanakra.js'
import TanakraException from '#exceptions/tanakra_exception'
import RbacService from '#services/rbac_service'

/**
 * Memeriksa hak akses granular (module + action) per peran.
 * Pemakaian: `middleware.permission({ module: 'lands', action: 'create' })`.
 */
export default class PermissionMiddleware {
  private rbac = new RbacService()

  async handle(
    ctx: HttpContext,
    next: NextFn,
    options: {
      module: PermissionModule
      action: PermissionAction
    }
  ) {
    const user = ctx.auth.getUserOrFail()
    const allowed = await this.rbac.roleHasPermission(user.role, options.module, options.action)

    if (!allowed) {
      throw new TanakraException('messages.access.permission_denied', {
        status: 403,
        code: 'E_PERMISSION_DENIED',
      })
    }

    return next()
  }
}
