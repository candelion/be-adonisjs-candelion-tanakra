import env from '#start/env';
import { defineConfig } from '@adonisjs/redis';
const redisConfig = defineConfig({
    connection: 'main',
    connections: {
        main: {
            host: env.get('REDIS_HOST'),
            port: env.get('REDIS_PORT'),
            password: env.get('REDIS_PASSWORD'),
            db: env.get('REDIS_DB', 0),
            keyPrefix: 'vexora:',
            retryStrategy(times) {
                return Math.min(times * 100, 3000);
            },
        },
    },
});
export default redisConfig;
//# sourceMappingURL=redis.js.map