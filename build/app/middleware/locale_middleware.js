import i18nManager from '@adonisjs/i18n/services/main';
export default class LocaleMiddleware {
    async handle(ctx, next) {
        const supported = ['en', 'id'];
        const acceptHeader = ctx.request.header('accept-language');
        const queryLang = ctx.request.qs().lang;
        let resolved = null;
        if (queryLang && supported.includes(queryLang)) {
            resolved = queryLang;
        }
        else if (acceptHeader) {
            const normalized = acceptHeader.toLowerCase();
            if (normalized.startsWith('id') ||
                normalized.includes(',id') ||
                normalized.includes('id-id')) {
                resolved = 'id';
            }
            else if (normalized.startsWith('en') || normalized.includes(',en')) {
                resolved = 'en';
            }
        }
        if (!resolved && ctx.auth?.user?.preferredLanguage) {
            resolved = ctx.auth.user.preferredLanguage;
        }
        const locale = resolved ?? 'en';
        ctx.locale = locale;
        ctx.i18n = i18nManager.locale(locale);
        ctx.response.header('Content-Language', locale);
        return next();
    }
}
//# sourceMappingURL=locale_middleware.js.map