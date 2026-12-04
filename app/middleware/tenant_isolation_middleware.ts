import type { HttpContext } from '@adonisjs/core/http'
import type { NextFn } from '@adonisjs/core/types/http'
import Company from '#models/company'
import VexoraException from '#exceptions/vexora_exception'

/**
 * Enforces absolute B2B multi-tenant isolation (`company_id`).
 * Every protected company route receives `ctx.tenantCompanyId` and `ctx.tenantCompany`.
 * Rejects suspended tenants or users without a valid tenant binding.
 */
export default class TenantIsolationMiddleware {
  async handle(ctx: HttpContext, next: NextFn) {
    const user = ctx.auth.getUserOrFail()

    if (!user.isActive || user.deletedAt) {
      throw new VexoraException('messages.auth.account_inactive', {
        status: 403,
        code: 'E_ACCOUNT_INACTIVE',
      })
    }

    if (!user.companyId) {
      throw new VexoraException('messages.tenant.required', {
        status: 403,
        code: 'E_TENANT_REQUIRED',
      })
    }

    const company = await Company.query()
      .where('id', user.companyId)
      .whereNull('deleted_at')
      .preload('subscriptionPlan')
      .first()

    if (
      !company ||
      !company.isActive ||
      company.billingStatus === 'suspended' ||
      company.billingStatus === 'cancelled'
    ) {
      throw new VexoraException('messages.auth.company_suspended', {
        status: 402,
        code: 'E_COMPANY_SUSPENDED',
      })
    }

    // Optional strict header assertion if client passes X-Company-Id
    const headerCompanyId = ctx.request.header('x-company-id')
    if (headerCompanyId && headerCompanyId !== company.id) {
      throw new VexoraException('messages.tenant.forbidden', {
        status: 403,
        code: 'E_TENANT_MISMATCH',
      })
    }

    ctx.tenantCompanyId = company.id
    ctx.tenantCompany = company

    return next()
  }
}
