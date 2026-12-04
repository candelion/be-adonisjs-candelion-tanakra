import Company from '#models/company';
import VexoraException from '#exceptions/vexora_exception';
export default class TenantIsolationMiddleware {
    async handle(ctx, next) {
        const user = ctx.auth.getUserOrFail();
        if (!user.isActive || user.deletedAt) {
            throw new VexoraException('messages.auth.account_inactive', {
                status: 403,
                code: 'E_ACCOUNT_INACTIVE',
            });
        }
        if (!user.companyId) {
            throw new VexoraException('messages.tenant.required', {
                status: 403,
                code: 'E_TENANT_REQUIRED',
            });
        }
        const company = await Company.query()
            .where('id', user.companyId)
            .whereNull('deleted_at')
            .preload('subscriptionPlan')
            .first();
        if (!company ||
            !company.isActive ||
            company.billingStatus === 'suspended' ||
            company.billingStatus === 'cancelled') {
            throw new VexoraException('messages.auth.company_suspended', {
                status: 402,
                code: 'E_COMPANY_SUSPENDED',
            });
        }
        const headerCompanyId = ctx.request.header('x-company-id');
        if (headerCompanyId && headerCompanyId !== company.id) {
            throw new VexoraException('messages.tenant.forbidden', {
                status: 403,
                code: 'E_TENANT_MISMATCH',
            });
        }
        ctx.tenantCompanyId = company.id;
        ctx.tenantCompany = company;
        return next();
    }
}
//# sourceMappingURL=tenant_isolation_middleware.js.map