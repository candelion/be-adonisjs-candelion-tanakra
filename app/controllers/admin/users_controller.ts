import { DateTime } from 'luxon'
import type { HttpContext } from '@adonisjs/core/http'
import db from '@adonisjs/lucid/services/db'
import User from '#models/user'
import AuditService from '#services/audit_service'
import TanakraException from '#exceptions/tanakra_exception'
import { optionalQuery, parseBooleanQuery, parsePagination } from '#services/query_utils'
import { SESSION_LOGIN_AT_KEY } from '#middleware/auth_middleware'
import {
  createUserValidator,
  resetUserPasswordValidator,
  updateUserStatusValidator,
  updateUserValidator,
} from '#validators/admin'
import { USER_ROLES, type UserRole } from '../../types/tanakra.js'

/**
 * Manajemen pengguna oleh Administrator.
 * Aturan pengaman: Administrator tidak dapat menonaktifkan, menghapus, atau
 * menurunkan peran dirinya sendiri; Administrator aktif terakhir selalu dilindungi.
 */
export default class AdminUsersController {
  private audit = new AuditService()

  /**
   * GET /api/v1/admin/users?search=&role=&isActive=&page=&limit=
   */
  async index({ request }: HttpContext) {
    const { page, limit } = parsePagination(request)
    const search = optionalQuery(request, 'search')
    const role = optionalQuery(request, 'role')
    const isActive = parseBooleanQuery(request, 'isActive')

    const query = User.query().whereNull('deleted_at').orderBy('full_name')

    if (search) {
      query.where((builder) => {
        builder
          .whereILike('full_name', `%${search}%`)
          .orWhereILike('email', `%${search}%`)
          .orWhereILike('job_title', `%${search}%`)
      })
    }

    if (role && USER_ROLES.includes(role as UserRole)) {
      query.where('role', role)
    }

    if (isActive !== null) {
      query.where('is_active', isActive)
    }

    const paginator = await query.paginate(page, limit)

    return {
      success: true,
      meta: paginator.getMeta(),
      data: paginator.all().map((user) => this.present(user)),
    }
  }

  /**
   * GET /api/v1/admin/users/:id
   */
  async show({ params }: HttpContext) {
    const user = await this.findUser(params.id)
    return { success: true, data: this.present(user) }
  }

  /**
   * POST /api/v1/admin/users
   */
  async store(ctx: HttpContext) {
    const { request, response, i18n, auth } = ctx
    const payload = await request.validateUsing(createUserValidator, {
      messagesProvider: i18n.createMessagesProvider(),
    })

    const duplicate = await User.query().where('email', payload.email).first()
    if (duplicate) {
      throw new TanakraException('messages.users.email_taken', {
        status: 409,
        code: 'E_EMAIL_TAKEN',
      })
    }

    const user = await User.create({
      role: payload.role,
      fullName: payload.fullName,
      email: payload.email,
      password: payload.password,
      jobTitle: payload.jobTitle ?? null,
      phone: payload.phone ?? null,
      preferredLanguage: payload.preferredLanguage ?? 'id',
      isActive: true,
      lastLoginAt: null,
      sessionInvalidBefore: null,
      deletedAt: null,
    })

    await this.audit.record({
      ctx,
      actor: auth.getUserOrFail(),
      action: 'user.created',
      module: 'users',
      referenceType: 'user',
      referenceId: user.id,
      description: `Membuat pengguna ${user.email} dengan peran ${user.role}.`,
      metadata: { role: user.role },
    })

    response.status(201)
    return {
      success: true,
      message: i18n.t('messages.users.created'),
      data: this.present(user),
    }
  }

  /**
   * PATCH /api/v1/admin/users/:id
   */
  async update(ctx: HttpContext) {
    const { params, request, i18n, auth } = ctx
    const actor = auth.getUserOrFail()
    const user = await this.findUser(params.id)

    const payload = await request.validateUsing(updateUserValidator, {
      messagesProvider: i18n.createMessagesProvider(),
    })

    const nextRole = payload.role ?? user.role
    if (user.role === 'admin' && nextRole !== 'admin' && (await this.activeAdminCount()) <= 1) {
      throw new TanakraException('messages.users.last_admin_protected', {
        status: 409,
        code: 'E_LAST_ADMIN_PROTECTED',
      })
    }

    if (user.id === actor.id && nextRole !== user.role) {
      throw new TanakraException('messages.users.self_role_forbidden', {
        status: 409,
        code: 'E_SELF_ROLE_FORBIDDEN',
      })
    }

    if (payload.email && payload.email !== user.email) {
      const duplicate = await User.query()
        .where('email', payload.email)
        .whereNot('id', user.id)
        .first()
      if (duplicate) {
        throw new TanakraException('messages.users.email_taken', {
          status: 409,
          code: 'E_EMAIL_TAKEN',
        })
      }
      user.email = payload.email
    }

    const changed: Record<string, { from: string | null; to: string | null }> = {}
    const track = (field: string, from: string | null, to: string | null) => {
      if (from !== to) changed[field] = { from, to }
    }

    if (payload.fullName !== undefined) {
      track('fullName', user.fullName, payload.fullName)
      user.fullName = payload.fullName
    }
    if (payload.jobTitle !== undefined) {
      track('jobTitle', user.jobTitle, payload.jobTitle)
      user.jobTitle = payload.jobTitle
    }
    if (payload.phone !== undefined) {
      track('phone', user.phone, payload.phone)
      user.phone = payload.phone
    }
    if (payload.preferredLanguage !== undefined) {
      track('preferredLanguage', user.preferredLanguage, payload.preferredLanguage)
      user.preferredLanguage = payload.preferredLanguage
    }
    if (payload.role !== undefined && payload.role !== user.role) {
      track('role', user.role, payload.role)
      user.role = payload.role
    }

    await user.save()

    await this.audit.record({
      ctx,
      actor,
      action: 'user.updated',
      module: 'users',
      referenceType: 'user',
      referenceId: user.id,
      description: `Memperbarui pengguna ${user.email}.`,
      metadata: { changes: changed },
    })

    return {
      success: true,
      message: i18n.t('messages.users.updated'),
      data: this.present(user),
    }
  }

  /**
   * PATCH /api/v1/admin/users/:id/status
   */
  async updateStatus(ctx: HttpContext) {
    const { params, request, i18n, auth } = ctx
    const actor = auth.getUserOrFail()
    const user = await this.findUser(params.id)

    const payload = await request.validateUsing(updateUserStatusValidator, {
      messagesProvider: i18n.createMessagesProvider(),
    })

    if (user.id === actor.id && !payload.isActive) {
      throw new TanakraException('messages.users.self_deactivate_forbidden', {
        status: 409,
        code: 'E_SELF_DEACTIVATE_FORBIDDEN',
      })
    }

    if (!payload.isActive && user.role === 'admin' && (await this.activeAdminCount()) <= 1) {
      throw new TanakraException('messages.users.last_admin_protected', {
        status: 409,
        code: 'E_LAST_ADMIN_PROTECTED',
      })
    }

    user.isActive = payload.isActive
    if (!payload.isActive) {
      user.sessionInvalidBefore = DateTime.utc()
    }
    await user.save()

    await this.audit.record({
      ctx,
      actor,
      action: payload.isActive ? 'user.activated' : 'user.deactivated',
      module: 'users',
      referenceType: 'user',
      referenceId: user.id,
      description: payload.isActive
        ? `Mengaktifkan kembali pengguna ${user.email}.`
        : `Menonaktifkan pengguna ${user.email}.`,
    })

    return {
      success: true,
      message: i18n.t(payload.isActive ? 'messages.users.activated' : 'messages.users.deactivated'),
      data: this.present(user),
    }
  }

  /**
   * PATCH /api/v1/admin/users/:id/password
   * Mengatur ulang kata sandi pengguna lain dan mencabut seluruh sesinya.
   */
  async resetPassword(ctx: HttpContext) {
    const { params, request, i18n, auth, session } = ctx
    const actor = auth.getUserOrFail()
    const user = await this.findUser(params.id)

    const payload = await request.validateUsing(resetUserPasswordValidator, {
      messagesProvider: i18n.createMessagesProvider(),
    })

    user.password = payload.newPassword
    user.sessionInvalidBefore = DateTime.utc()
    await user.save()

    if (user.id === actor.id) {
      // Administrator yang mereset kata sandinya sendiri tetap dapat memakai sesi ini.
      await auth.use('web').login(user)
      session.put(SESSION_LOGIN_AT_KEY, DateTime.utc().toISO())
    }

    await this.audit.record({
      ctx,
      actor,
      action: 'user.password_reset',
      module: 'users',
      referenceType: 'user',
      referenceId: user.id,
      description: `Mengatur ulang kata sandi pengguna ${user.email}.`,
    })

    return {
      success: true,
      message: i18n.t('messages.users.password_reset'),
    }
  }

  /**
   * DELETE /api/v1/admin/users/:id
   * Penghapusan lunak: data tetap tersimpan untuk keperluan audit.
   */
  async destroy(ctx: HttpContext) {
    const { params, i18n, auth } = ctx
    const actor = auth.getUserOrFail()
    const user = await this.findUser(params.id)

    if (user.id === actor.id) {
      throw new TanakraException('messages.users.self_delete_forbidden', {
        status: 409,
        code: 'E_SELF_DELETE_FORBIDDEN',
      })
    }

    if (user.role === 'admin' && (await this.activeAdminCount()) <= 1) {
      throw new TanakraException('messages.users.last_admin_protected', {
        status: 409,
        code: 'E_LAST_ADMIN_PROTECTED',
      })
    }

    user.isActive = false
    user.deletedAt = DateTime.utc()
    user.sessionInvalidBefore = DateTime.utc()
    await user.save()

    await this.audit.record({
      ctx,
      actor,
      action: 'user.deleted',
      module: 'users',
      referenceType: 'user',
      referenceId: user.id,
      description: `Menghapus pengguna ${user.email}.`,
    })

    return {
      success: true,
      message: i18n.t('messages.users.deleted'),
    }
  }

  private async findUser(id: string): Promise<User> {
    const user = await User.query().where('id', id).whereNull('deleted_at').first()
    if (!user) {
      throw new TanakraException('messages.users.not_found', {
        status: 404,
        code: 'E_USER_NOT_FOUND',
      })
    }
    return user
  }

  private async activeAdminCount(): Promise<number> {
    const row = await db
      .from('users')
      .where('role', 'admin')
      .where('is_active', true)
      .whereNull('deleted_at')
      .count('* as total')
      .first()

    return Number((row as { total?: string } | undefined)?.total ?? 0)
  }

  private present(user: User) {
    return {
      id: user.id,
      role: user.role,
      fullName: user.fullName,
      email: user.email,
      jobTitle: user.jobTitle,
      phone: user.phone,
      preferredLanguage: user.preferredLanguage,
      isActive: user.isActive,
      lastLoginAt: user.lastLoginAt?.toISO() ?? null,
      createdAt: user.createdAt.toISO(),
    }
  }
}
