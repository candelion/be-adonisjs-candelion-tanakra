import type { HttpContext } from '@adonisjs/core/http'

export interface Pagination {
  page: number
  limit: number
}

/**
 * Membaca `page` dan `limit` dari query string dengan batas aman.
 */
export function parsePagination(
  request: HttpContext['request'],
  options: { defaultLimit?: number; maxLimit?: number } = {}
): Pagination {
  const defaultLimit = options.defaultLimit ?? 20
  const maxLimit = options.maxLimit ?? 100

  const rawPage = Number(request.input('page', 1))
  const rawLimit = Number(request.input('limit', defaultLimit))

  const page = Number.isFinite(rawPage) ? Math.max(1, Math.floor(rawPage)) : 1
  const limit = Number.isFinite(rawLimit)
    ? Math.min(maxLimit, Math.max(1, Math.floor(rawLimit)))
    : defaultLimit

  return { page, limit }
}

/**
 * Query opsional yang sudah dipangkas; string kosong dianggap tidak diisi.
 */
export function optionalQuery(request: HttpContext['request'], key: string): string | null {
  const value = request.input(key)
  if (typeof value !== 'string') return null
  const trimmed = value.trim()
  return trimmed.length > 0 ? trimmed : null
}

export function parseBooleanQuery(request: HttpContext['request'], key: string): boolean | null {
  const value = request.input(key)
  if (value === 'true' || value === true) return true
  if (value === 'false' || value === false) return false
  return null
}

/**
 * Membulatkan nilai uang ke dua desimal dan mengembalikan string agar tidak
 * kehilangan presisi saat melewati JSON.
 */
export function toMoneyString(value: number | null | undefined): string | null {
  if (value === null || value === undefined) return null
  return value.toFixed(2)
}
