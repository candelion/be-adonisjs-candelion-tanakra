import { Redis } from 'ioredis'
import env from '#start/env'

let publishClient: Redis | null = null

/**
 * Klien Redis mandiri yang gagal cepat (tidak antre, tidak menyambung ulang).
 * Dipakai untuk operasi yang punya fallback memori/proses-lokal sehingga
 * permintaan HTTP tidak pernah menunggu Redis yang mati. Klien dibuat ulang
 * otomatis setelah koneksi berakhir.
 */
export function getFailFastRedis(): Redis {
  if (publishClient && publishClient.status !== 'end') {
    return publishClient
  }

  publishClient = new Redis({
    host: env.get('REDIS_HOST'),
    port: env.get('REDIS_PORT'),
    password: env.get('REDIS_PASSWORD') || undefined,
    db: env.get('REDIS_DB', 0),
    lazyConnect: true,
    maxRetriesPerRequest: 1,
    retryStrategy: null,
    connectTimeout: 2000,
    enableOfflineQueue: false,
  })

  publishClient.on('error', () => {
    // Kegagalan koneksi sudah ditangani lewat try/catch pada pemanggil;
    // listener ini mencegah peringatan "Unhandled error event".
  })

  publishClient.on('end', () => {
    publishClient = null
  })

  return publishClient
}
