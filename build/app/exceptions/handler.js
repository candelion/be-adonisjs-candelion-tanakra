import app from '@adonisjs/core/services/app';
import { ExceptionHandler } from '@adonisjs/core/http';
export default class HttpExceptionHandler extends ExceptionHandler {
    debug = !app.inProduction;
    async handle(error, ctx) {
        const pgCode = typeof error === 'object' && error !== null && 'code' in error
            ? String(error.code ?? '')
            : '';
        if (pgCode === '22P02') {
            return ctx.response.status(400).send({
                success: false,
                error: {
                    code: 'E_INVALID_IDENTIFIER',
                    message: ctx.locale === 'id'
                        ? 'Format ID yang diberikan tidak valid.'
                        : 'Invalid identifier format.',
                },
            });
        }
        if (pgCode === '23505') {
            return ctx.response.status(409).send({
                success: false,
                error: {
                    code: 'E_DUPLICATE_CONFLICT',
                    message: ctx.locale === 'id'
                        ? 'Data dengan nilai unik tersebut sudah terdaftar.'
                        : 'A record with this unique value already exists.',
                },
            });
        }
        return super.handle(error, ctx);
    }
    async report(error, ctx) {
        return super.report(error, ctx);
    }
}
//# sourceMappingURL=handler.js.map