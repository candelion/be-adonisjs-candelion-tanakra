import app from '@adonisjs/core/services/app'
import env from '#start/env'
import { defineConfig } from '@adonisjs/cors'

function resolveAllowedOrigins(): boolean | string[] {
  if (app.inDev) {
    return true
  }

  const origins = new Set<string>()
  const corsOrigin = env.get('CORS_ORIGIN')
  const frontendUrl = env.get('FRONTEND_URL')

  if (corsOrigin) {
    for (const entry of corsOrigin.split(',')) {
      const trimmed = entry.trim().replace(/\/$/, '')
      if (trimmed) origins.add(trimmed)
    }
  }

  if (frontendUrl) {
    origins.add(frontendUrl.trim().replace(/\/$/, ''))
  }

  return Array.from(origins)
}

/**
 * Configuration options to tweak the CORS policy.
 * Production uses an explicit allowlist derived from `CORS_ORIGIN` and `FRONTEND_URL`.
 */
const corsConfig = defineConfig({
  enabled: true,
  origin: resolveAllowedOrigins(),
  methods: ['GET', 'HEAD', 'POST', 'PUT', 'PATCH', 'DELETE'],
  headers: true,
  exposeHeaders: ['X-RateLimit-Limit', 'X-RateLimit-Remaining', 'Retry-After'],
  credentials: true,
  maxAge: 90,
})

export default corsConfig
