import VexoraException from '#exceptions/vexora_exception';
export default class RoleGuardMiddleware {
    async handle(ctx, next, options) {
        const user = ctx.auth.getUserOrFail();
        if (!options.roles.includes(user.role)) {
            throw new VexoraException('messages.tenant.role_forbidden', {
                status: 403,
                code: 'E_ROLE_FORBIDDEN',
            });
        }
        return next();
    }
}
//# sourceMappingURL=role_guard_middleware.js.map