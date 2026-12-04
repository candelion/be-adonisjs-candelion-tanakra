import redis from '@adonisjs/redis/services/main';
import VexoraException from '#exceptions/vexora_exception';
const memoryBuckets = new Map();
const MAX_MEMORY_BUCKETS = 10_000;
export default class RateLimitMiddleware {
    incrementMemory(key, windowSeconds) {
        const now = Date.now();
        if (memoryBuckets.size >= MAX_MEMORY_BUCKETS) {
            for (const [k, bucket] of memoryBuckets.entries()) {
                if (bucket.expiresAt <= now) {
                    memoryBuckets.delete(k);
                }
            }
            if (memoryBuckets.size >= MAX_MEMORY_BUCKETS) {
                let evicted = 0;
                for (const k of memoryBuckets.keys()) {
                    memoryBuckets.delete(k);
                    evicted += 1;
                    if (evicted >= 1000)
                        break;
                }
            }
        }
        const existing = memoryBuckets.get(key);
        if (!existing || existing.expiresAt <= now) {
            memoryBuckets.set(key, { count: 1, expiresAt: now + windowSeconds * 1000 });
            return { count: 1, ttl: windowSeconds };
        }
        existing.count += 1;
        return {
            count: existing.count,
            ttl: Math.max(1, Math.ceil((existing.expiresAt - now) / 1000)),
        };
    }
    async handle(ctx, next, options = { keyPrefix: 'global', maxRequests: 60, windowSeconds: 60 }) {
        const clientIp = ctx.request.ip() || 'unknown';
        const bucketKey = `ratelimit:${options.keyPrefix}:${clientIp}`;
        let count = 1;
        let ttl = options.windowSeconds;
        try {
            const luaScript = `
        local c = redis.call('INCR', KEYS[1])
        if c == 1 then
          redis.call('EXPIRE', KEYS[1], ARGV[1])
        end
        local t = redis.call('TTL', KEYS[1])
        if t < 0 then
          redis.call('EXPIRE', KEYS[1], ARGV[1])
          t = tonumber(ARGV[1])
        end
        return {c, t}
      `;
            const result = (await redis.eval(luaScript, 1, bucketKey, String(options.windowSeconds)));
            count = Number(result[0] ?? 1);
            if (Number(result[1]) > 0)
                ttl = Number(result[1]);
        }
        catch {
            const fallback = this.incrementMemory(bucketKey, options.windowSeconds);
            count = fallback.count;
            ttl = fallback.ttl;
        }
        const remaining = Math.max(0, options.maxRequests - count);
        ctx.response.header('X-RateLimit-Limit', String(options.maxRequests));
        ctx.response.header('X-RateLimit-Remaining', String(remaining));
        if (count > options.maxRequests) {
            ctx.response.header('Retry-After', String(ttl));
            throw new VexoraException('messages.auth.too_many_requests', {
                status: 429,
                code: 'E_TOO_MANY_REQUESTS',
                params: { retryAfter: ttl },
            });
        }
        return next();
    }
}
//# sourceMappingURL=rate_limit_middleware.js.map