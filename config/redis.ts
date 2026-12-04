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
      // Tanpa Redis, perintah (mis. rate limit) harus gagal cepat supaya aplikasi
      // langsung memakai fallback memori, bukan menunggu antrean offline.
      enableOfflineQueue: false,
      maxRetriesPerRequest: 1,
      // Coba sambung singkat di awal, lalu mundur perlahan. Setelah 10 percobaan,
      // coba sekali tiap 30 detik supaya log tidak banjir dan koneksi tetap
      // pulih sendiri ketika Redis kembali.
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
