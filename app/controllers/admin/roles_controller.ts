import type { HttpContext } from '@adonisjs/core/http'
import db from '@adonisjs/lucid/services/db'
import AuditService from '#services/audit_service'
import RbacService from '#services/rbac_service'
import TanakraException from '#exceptions/tanakra_exception'
import { updateRolePermissionsValidator } from '#validators/admin'
import { USER_ROLES, type UserRole } from '../../types/tanakra.js'

/**
 * Pengaturan hak akses per peran. Peran `admin` selalu memiliki seluruh hak
 * akses dan tidak dapat diubah, sehingga tidak mungkin mengunci diri sendiri.
 */
export default class AdminRolesController {
  private rbac = new RbacService()
  private audit = new AuditService()

  /**
   * GET /api/v1/admin/roles
   */
  async index() {
    const totalRow = await db.from('permissions').count('* as total').first()
    const totalPermissions = Number((totalRow as { total?: string } | undefined)?.total ?? 0)

    const counts = await db
      .from('role_permissions')
      .select('role')
      .count('* as total')
      .groupBy('role')

    const countByRole = new Map<string, number>(
      counts.map((row) => [String(row.role), Number(row.total)])
    )

    return {
      success: true,
      data: USER_ROLES.map((role) => ({
        role,
        permissionCount: role === 'admin' ? totalPermissions : (countByRole.get(role) ?? 0),
        totalPermissions,
        isLocked: role === 'admin',
      })),
    }
  }

  /**
   * GET /api/v1/admin/roles/:role/permissions
   */
  async show({ params }: HttpContext) {
    const role = this.parseRole(params.role)

    return {
      success: true,
      data: {
        role,
        permissions: await this.rbac.listPermissionsForRole(role),
        isLocked: role === 'admin',
      },
    }
  }

  /**
   * PUT /api/v1/admin/roles/:role/permissions
   */
  async update(ctx: HttpContext) {
    const { params, request, i18n, auth } = ctx
    const role = this.parseRole(params.role)

    if (role === 'admin') {
      throw new TanakraException('messages.roles.admin_locked', {
        status: 409,
        code: 'E_ADMIN_ROLE_LOCKED',
      })
    }

    const payload = await request.validateUsing(updateRolePermissionsValidator, {
      messagesProvider: i18n.createMessagesProvider(),
    })

    const permissionKeys = [...new Set(payload.permissions)]

    const catalog = await db.from('permissions').select('id', 'module', 'action')
    const idByKey = new Map(
      catalog.map((row) => [`${String(row.module)}:${String(row.action)}`, String(row.id)])
    )

    const unknown = permissionKeys.filter((key) => !idByKey.has(key))
    if (unknown.length > 0) {
      throw new TanakraException('messages.roles.invalid_permission', {
        status: 422,
        code: 'E_INVALID_PERMISSION',
        params: { permissions: unknown.join(', ') },
      })
    }

    await db.transaction(async (trx) => {
      await trx.from('role_permissions').where('role', role).delete()

      if (permissionKeys.length > 0) {
        await trx.table('role_permissions').insert(
          permissionKeys.map((key) => ({
            role,
            permission_id: idByKey.get(key)!,
          }))
        )
      }
    })

    await this.audit.record({
      ctx,
      actor: auth.getUserOrFail(),
      action: 'role.permissions_updated',
      module: 'roles',
      referenceType: 'role',
      description: `Memperbarui hak akses peran ${role}.`,
      metadata: { role, permissions: [...permissionKeys].sort() },
    })

    return {
      success: true,
      message: i18n.t('messages.roles.permissions_updated'),
      data: {
        role,
        permissions: await this.rbac.listPermissionsForRole(role),
        isLocked: false,
      },
    }
  }

  private parseRole(raw: string): UserRole {
    if (!USER_ROLES.includes(raw as UserRole)) {
      throw new TanakraException('messages.roles.not_found', {
        status: 404,
        code: 'E_ROLE_NOT_FOUND',
      })
    }
    return raw as UserRole
  }
}
