import { Exception } from '@adonisjs/core/exceptions';
export default class VexoraException extends Exception {
    translationKey;
    constructor(translationKey, options = {}) {
        super(translationKey, {
            status: options.status ?? 400,
            code: options.code ?? 'E_VEXORA_DOMAIN_ERROR',
        });
        this.translationKey = translationKey;
        this.params = options.params ?? {};
    }
    params;
    async handle(error, ctx) {
        const message = ctx.i18n ? ctx.i18n.t(error.translationKey, error.params) : error.translationKey;
        return ctx.response.status(error.status).send({
            success: false,
            error: {
                code: error.code,
                message,
                locale: ctx.locale ?? 'en',
            },
        });
    }
}
//# sourceMappingURL=vexora_exception.js.map