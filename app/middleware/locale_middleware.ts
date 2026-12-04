import type { HttpContext } from '@adonisjs/core/http'
import type { NextFn } from '@adonisjs/core/types/http'
import i18nManager from '@adonisjs/i18n/services/main'
import type { SupportedLocale } from '../types/vexora.js'

/**
 * Resolves the active locale (`en` or `id`) from the `Accept-Language` HTTP header
 * (used by both Next.js Web and Flutter Mobile clients), falling back to the
 * authenticated user's persisted `preferredLanguage` or `'en'`.
 *
 * Also binds localized VineJS validation messages onto `ctx.request`.
 */
export default class LocaleMiddleware {
  async handle(ctx: HttpContext, next: NextFn) {
    const supported: SupportedLocale[] = ['en', 'id']
    const acceptHeader = ctx.request.header('accept-language')
    const queryLang = ctx.request.qs().lang as string | undefined

    let resolved: SupportedLocale | null = null

    if (queryLang && supported.includes(queryLang as SupportedLocale)) {
      resolved = queryLang as SupportedLocale
    } else if (acceptHeader) {
      const normalized = acceptHeader.toLowerCase()
      if (
        normalized.startsWith('id') ||
        normalized.includes(',id') ||
        normalized.includes('id-id')
      ) {
        resolved = 'id'
      } else if (normalized.startsWith('en') || normalized.includes(',en')) {
        resolved = 'en'
      }
    }

    if (!resolved && ctx.auth?.user?.preferredLanguage) {
      resolved = ctx.auth.user.preferredLanguage
    }

    const locale: SupportedLocale = resolved ?? 'en'
    ctx.locale = locale
    ctx.i18n = i18nManager.locale(locale)

    ctx.response.header('Content-Language', locale)
    return next()
  }
}
