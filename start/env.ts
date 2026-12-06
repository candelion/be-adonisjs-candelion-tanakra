/*
|--------------------------------------------------------------------------
| Environment variables service
|--------------------------------------------------------------------------
*/

import { Env } from '@adonisjs/core/env'

export default await Env.create(new URL('../', import.meta.url), {
  // Node
  NODE_ENV: Env.schema.enum(['development', 'production', 'test'] as const),
  PORT: Env.schema.number(),
  HOST: Env.schema.string({ format: 'host' }),
  LOG_LEVEL: Env.schema.string(),

  // App
  APP_KEY: Env.schema.secret(),
  APP_URL: Env.schema.string({ format: 'url', tld: false }),
  FRONTEND_URL: Env.schema.string.optional({ format: 'url', tld: false }),
  CORS_ORIGIN: Env.schema.string.optional(),

  // Sesi
  SESSION_DRIVER: Env.schema.enum(['cookie', 'memory', 'database'] as const),
  SESSION_LIFETIME_HOURS: Env.schema.number.optional(),
  SESSION_SAME_SITE: Env.schema.enum.optional(['strict', 'lax', 'none'] as const),

  // Database (PostgreSQL + PostGIS)
  DB_HOST: Env.schema.string({ format: 'host' }),
  DB_PORT: Env.schema.number(),
  DB_USER: Env.schema.string(),
  DB_PASSWORD: Env.schema.string.optional(),
  DB_DATABASE: Env.schema.string(),

  // Redis (rate limit, antrean BullMQ, Pub/Sub SSE)
  REDIS_HOST: Env.schema.string({ format: 'host' }),
  REDIS_PORT: Env.schema.number(),
  REDIS_PASSWORD: Env.schema.string.optional(),
  REDIS_DB: Env.schema.number.optional(),

  // Penyimpanan dokumen (Cloudflare R2 via driver S3)
  DRIVE_DISK: Env.schema.enum(['s3', 'r2', 'fs'] as const),
  S3_KEY: Env.schema.string.optional(),
  S3_SECRET: Env.schema.string.optional(),
  S3_BUCKET: Env.schema.string.optional(),
  S3_REGION: Env.schema.string.optional(),
  S3_ENDPOINT: Env.schema.string.optional(),
  STORAGE_BASE_URL: Env.schema.string.optional(),
  R2_ACCESS_KEY_ID: Env.schema.string.optional(),
  R2_SECRET_ACCESS_KEY: Env.schema.string.optional(),
  R2_BUCKET: Env.schema.string.optional(),
  R2_ENDPOINT: Env.schema.string.optional(),
  R2_PUBLIC_URL: Env.schema.string.optional(),

  // Kunci enkripsi dokumen di sisi aplikasi (32 byte, base64 atau hex 64 karakter).
  DOCUMENT_ENCRYPTION_KEY: Env.schema.string.optional(),

  // Akun admin awal (dipakai seeder; tidak disimpan di kode)
  ADMIN_EMAIL: Env.schema.string.optional({ format: 'email' }),
  ADMIN_PASSWORD: Env.schema.string.optional(),

  // Isi data demo lintas modul saat `db:seed` (matikan di produksi nyata).
  DEMO_SEED: Env.schema.boolean.optional(),
})
