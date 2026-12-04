import type { HttpContext } from '@adonisjs/core/http'
import type { NextFn } from '@adonisjs/core/types/http'
import i18nManager from '@adonisjs/i18n/services/main'
import type { SupportedLocale } from '../types/tanakra.js'

const SUPPORTED_LOCALES: SupportedLocale[] = ['id', 'en']

/**
 * Menentukan bahasa respons (`id` atau `en`) dari query `?lang=` atau header
 * `Accept-Language`, dengan fallback ke bahasa pilihan pengguna lalu `id`.
 * Juga mengaitkan pesan validasi VineJS yang sudah diterjemahkan ke `ctx.request`.
 */
export default class LocaleMiddleware {
  async handle(ctx: HttpContext, next: NextFn) {
    const acceptHeader = ctx.request.header('accept-language')
    const queryLang = ctx.request.qs().lang as string | undefined

    let resolved: SupportedLocale | null = null

    if (queryLang && SUPPORTED_LOCALES.includes(queryLang as SupportedLocale)) {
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

    const locale: SupportedLocale = resolved ?? 'id'
    ctx.locale = locale
    ctx.i18n = i18nManager.locale(locale)

    ctx.response.header('Content-Language', locale)
    return next()
  }
}
