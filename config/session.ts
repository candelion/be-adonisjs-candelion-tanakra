import env from '#start/env'
import app from '@adonisjs/core/services/app'
import { defineConfig, stores } from '@adonisjs/session'

/**
 * Sesi login disimpan di cookie HttpOnly, Secure (produksi), dan SameSite=Strict.
 * Umur absolut sesi (dari waktu login) juga diperiksa di `AuthMiddleware`
 * memakai `SESSION_LIFETIME_HOURS`.
 */
const sessionConfig = defineConfig({
  enabled: true,

  cookieName: 'tanakra-session',

  clearWithBrowser: false,

  age: `${env.get('SESSION_LIFETIME_HOURS', 8)}h`,

  cookie: {
    path: '/',
    httpOnly: true,
    secure: app.inProduction,
    // 'none' dipakai bila frontend dan API berbeda domain (mis. hiwayapi.com).
    // Harus tetap Secure di produksi. Default aman: strict.
    sameSite: env.get('SESSION_SAME_SITE') ?? 'strict',
  },

  store: env.get('SESSION_DRIVER'),

  stores: {
    cookie: stores.cookie(),
    database: stores.database(),
  },
})

export default sessionConfig
