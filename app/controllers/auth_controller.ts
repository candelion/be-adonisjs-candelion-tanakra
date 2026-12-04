import { DateTime } from 'luxon'
import hash from '@adonisjs/core/services/hash'
import type { HttpContext } from '@adonisjs/core/http'
import User from '#models/user'
import AuditService from '#services/audit_service'
import RbacService from '#services/rbac_service'
import TanakraException from '#exceptions/tanakra_exception'
import { SESSION_LOGIN_AT_KEY } from '#middleware/auth_middleware'
import { changePasswordValidator, loginValidator, updateProfileValidator } from '#validators/auth'

/**
 * Otentikasi berbasis sesi cookie HttpOnly (lihat `config/session.ts`).
 * Token tidak pernah dikirim atau disimpan di sisi browser.
 */
export default class AuthController {
  private rbac = new RbacService()
  private audit = new AuditService()

  /**
   * POST /api/v1/auth/login
   */
  async login(ctx: HttpContext) {
    const { request, i18n, auth, session } = ctx
    const payload = await request.validateUsing(loginValidator, {
      messagesProvider: i18n.createMessagesProvider(),
    })

    let user: User
    try {
      user = await User.verifyCredentials(payload.email.toLowerCase(), payload.password)
    } catch (error) {
      const code = (error as { code?: string })?.code
      if (code === 'E_INVALID_CREDENTIALS') {
        throw new TanakraException('messages.auth.invalid_credentials', {
          status: 401,
          code: 'E_INVALID_CREDENTIALS',
        })
      }
      throw error
    }

    if (!user.isActive || user.deletedAt) {
      throw new TanakraException('messages.auth.account_inactive', {
        status: 403,
        code: 'E_ACCOUNT_INACTIVE',
      })
    }

    await auth.use('web').login(user)
    session.put(SESSION_LOGIN_AT_KEY, DateTime.utc().toISO())

    user.lastLoginAt = DateTime.utc()
    await user.save()

    await this.audit.record({
      ctx,
      actor: user,
      action: 'auth.login',
      module: 'users',
      referenceType: 'user',
      referenceId: user.id,
      description: 'Pengguna masuk ke aplikasi.',
    })

    return {
      success: true,
      data: this.presentUser(user),
    }
  }

  /**
   * GET /api/v1/auth/me
   */
  async me({ auth }: HttpContext) {
    const user = auth.getUserOrFail()
    return { success: true, data: this.presentUser(user) }
  }

  /**
   * GET /api/v1/auth/permissions
   * Daftar "module:action" milik peran pengguna, dipakai frontend untuk menu dan tombol aksi.
   */
  async permissions({ auth }: HttpContext) {
    const user = auth.getUserOrFail()
    return {
      success: true,
      data: {
        role: user.role,
        permissions: await this.rbac.listPermissionsForRole(user.role),
      },
    }
  }

  /**
   * POST /api/v1/auth/logout
   */
  async logout(ctx: HttpContext) {
    const { auth, i18n, session } = ctx
    const user = auth.getUserOrFail()

    await auth.use('web').logout()
    session.forget(SESSION_LOGIN_AT_KEY)

    await this.audit.record({
      ctx,
      actor: user,
      action: 'auth.logout',
      module: 'users',
      referenceType: 'user',
      referenceId: user.id,
      description: 'Pengguna keluar dari aplikasi.',
    })

    return {
      success: true,
      message: i18n.t('messages.auth.logged_out'),
    }
  }

  /**
   * PATCH /api/v1/auth/profile
   */
  async updateProfile(ctx: HttpContext) {
    const { auth, request, i18n } = ctx
    const user = auth.getUserOrFail()

    const payload = await request.validateUsing(updateProfileValidator, {
      messagesProvider: i18n.createMessagesProvider(),
    })

    user.merge(payload)
    await user.save()

    await this.audit.record({
      ctx,
      actor: user,
      action: 'auth.profile_updated',
      module: 'users',
      referenceType: 'user',
      referenceId: user.id,
      description: 'Pengguna memperbarui profilnya.',
    })

    return {
      success: true,
      message: i18n.t('messages.auth.profile_updated'),
      data: this.presentUser(user),
    }
  }

  /**
   * PATCH /api/v1/auth/password
   * Setelah kata sandi berubah, sesi saat ini dibuat ulang.
   */
  async changePassword(ctx: HttpContext) {
    const { auth, request, i18n, session } = ctx
    const user = auth.getUserOrFail()

    const payload = await request.validateUsing(changePasswordValidator, {
      messagesProvider: i18n.createMessagesProvider(),
    })

    const isCurrentPasswordValid = await hash.verify(user.password, payload.currentPassword)
    if (!isCurrentPasswordValid) {
      throw new TanakraException('messages.auth.current_password_invalid', {
        status: 422,
        code: 'E_CURRENT_PASSWORD_INVALID',
      })
    }

    user.password = payload.newPassword
    user.sessionInvalidBefore = DateTime.utc()
    await user.save()

    await auth.use('web').logout()
    await auth.use('web').login(user)
    session.put(SESSION_LOGIN_AT_KEY, DateTime.utc().toISO())

    await this.audit.record({
      ctx,
      actor: user,
      action: 'auth.password_changed',
      module: 'users',
      referenceType: 'user',
      referenceId: user.id,
      description: 'Pengguna mengubah kata sandinya sendiri.',
    })

    return {
      success: true,
      message: i18n.t('messages.auth.password_changed'),
    }
  }

  private presentUser(user: User) {
    return {
      id: user.id,
      role: user.role,
      fullName: user.fullName,
      email: user.email,
      jobTitle: user.jobTitle,
      phone: user.phone,
      preferredLanguage: user.preferredLanguage,
      lastLoginAt: user.lastLoginAt?.toISO() ?? null,
    }
  }
}
