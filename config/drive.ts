import env from '#start/env'
import app from '@adonisjs/core/services/app'
import { defineConfig, services } from '@adonisjs/drive'

/**
 * Penyimpanan dokumen di Cloudflare R2 (kompatibel S3).
 * Bucket bersifat privat: semua akses file melalui backend agar dapat
 * diperiksa izinnya, diberi watermark, dan dicatat di audit trail.
 */
const s3R2Config = services.s3({
  credentials: {
    accessKeyId: env.get('S3_KEY') ?? env.get('R2_ACCESS_KEY_ID') ?? '',
    secretAccessKey: env.get('S3_SECRET') ?? env.get('R2_SECRET_ACCESS_KEY') ?? '',
  },
  region: env.get('S3_REGION') ?? 'auto',
  bucket: env.get('S3_BUCKET') ?? env.get('R2_BUCKET') ?? 'tanakra-documents',
  endpoint:
    env.get('S3_ENDPOINT') ?? env.get('R2_ENDPOINT') ?? 'https://example.r2.cloudflarestorage.com',
  cdnUrl: env.get('STORAGE_BASE_URL') ?? env.get('R2_PUBLIC_URL'),
  visibility: 'private',
})

const driveConfig = defineConfig({
  default: env.get('DRIVE_DISK'),

  services: {
    s3: s3R2Config,
    r2: s3R2Config,

    fs: services.fs({
      location: app.makePath('storage'),
      serveFiles: false,
      visibility: 'private',
    }),
  },
})

export default driveConfig

declare module '@adonisjs/drive/types' {
  export interface DriveDisks extends InferDriveDisks<typeof driveConfig> {}
}
