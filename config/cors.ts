import env from '#start/env'
import { defineConfig } from '@adonisjs/cors'

/**
 * Hanya origin frontend yang tercantum di `CORS_ORIGIN` (dipisah koma) dan
 * `FRONTEND_URL` yang diizinkan memanggil API dengan cookie.
 */
function resolveAllowedOrigins(): string[] {
  const origins = new Set<string>()

  for (const value of [env.get('CORS_ORIGIN'), env.get('FRONTEND_URL')]) {
    if (!value) continue
    for (const entry of value.split(',')) {
      const trimmed = entry.trim().replace(/\/$/, '')
      if (trimmed) origins.add(trimmed)
    }
  }

  return Array.from(origins)
}

export const allowedOrigins = resolveAllowedOrigins()

const corsConfig = defineConfig({
  enabled: true,
  origin: allowedOrigins,
  methods: ['GET', 'HEAD', 'POST', 'PUT', 'PATCH', 'DELETE'],
  headers: true,
  exposeHeaders: ['X-RateLimit-Limit', 'X-RateLimit-Remaining', 'Retry-After'],
  credentials: true,
  maxAge: 90,
})

export default corsConfig
