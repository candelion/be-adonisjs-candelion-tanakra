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

  // Session
  SESSION_DRIVER: Env.schema.enum(['cookie', 'memory', 'database'] as const),

  // Database (PostgreSQL)
  DB_HOST: Env.schema.string({ format: 'host' }),
  DB_PORT: Env.schema.number(),
  DB_USER: Env.schema.string(),
  DB_PASSWORD: Env.schema.string.optional(),
  DB_DATABASE: Env.schema.string(),

  // Redis (Leaderboards, Quiz 1x Lock, BullMQ)
  REDIS_HOST: Env.schema.string({ format: 'host' }),
  REDIS_PORT: Env.schema.number(),
  REDIS_PASSWORD: Env.schema.string.optional(),
  REDIS_DB: Env.schema.number.optional(),

  // Drive / Storage S3 / Cloudflare R2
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

  // Xendit Payment Gateway
  XENDIT_SECRET_KEY: Env.schema.string.optional(),
  XENDIT_WEBHOOK_TOKEN: Env.schema.string.optional(),
  XENDIT_IS_PRODUCTION: Env.schema.boolean.optional(),

  // Cloudflare Stream
  CLOUDFLARE_ACCOUNT_ID: Env.schema.string.optional(),
  CLOUDFLARE_STREAM_API_TOKEN: Env.schema.string.optional(),
  CLOUDFLARE_CUSTOMER_SUBDOMAIN: Env.schema.string.optional(),
  CLOUDFLARE_STREAM_SIGNING_KEY_ID: Env.schema.string.optional(),
  CLOUDFLARE_STREAM_SIGNING_PRIVATE_KEY: Env.schema.string.optional(),
  CLOUDFLARE_STREAM_WEBHOOK_SECRET: Env.schema.string.optional(),
  CLOUDFLARE_STREAM_CUSTOMER_SUBDOMAIN: Env.schema.string.optional(),
})
