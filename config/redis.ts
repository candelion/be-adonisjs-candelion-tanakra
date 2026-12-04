import env from '#start/env'
import { defineConfig } from '@adonisjs/redis'
import type { InferConnections } from '@adonisjs/redis/types'

const redisConfig = defineConfig({
  connection: 'main',

  connections: {
    main: {
      host: env.get('REDIS_HOST'),
      port: env.get('REDIS_PORT'),
      password: env.get('REDIS_PASSWORD'),
      db: env.get('REDIS_DB', 0),
      keyPrefix: 'tanakra:',
      // Perintah yang butuh fallback (rate limit, publish notifikasi) memakai
      // klien mandiri gagal-cepat dari `app/services/redis_utils.ts`, bukan
      // koneksi utama ini, supaya request tidak pernah menggantung.
      retryStrategy(times) {
        if (times > 10) return 30_000
        return Math.min(times * 500, 5000)
      },
    },
  },
})

export default redisConfig

declare module '@adonisjs/redis/types' {
  export interface RedisConnections extends InferConnections<typeof redisConfig> {}
}
