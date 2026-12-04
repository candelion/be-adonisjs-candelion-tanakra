import type { HttpContext } from '@adonisjs/core/http'
import type { NextFn } from '@adonisjs/core/types/http'
import TanakraException from '#exceptions/tanakra_exception'
import { getFailFastRedis } from '#services/redis_utils'

export interface RateLimitOptions {
  keyPrefix: string
  maxRequests: number
  windowSeconds: number
}

interface MemoryBucket {
  count: number
  expiresAt: number
}

const memoryBuckets = new Map<string, MemoryBucket>()
const MAX_MEMORY_BUCKETS = 10_000

/**
 * Distributed Redis Rate Limiting Middleware (OWASP A07 / Brute-Force Protection)
 * with a bounded in-memory fallback when Redis is unavailable.
 */
export default class RateLimitMiddleware {
  private incrementMemory(key: string, windowSeconds: number): { count: number; ttl: number } {
    const now = Date.now()
    if (memoryBuckets.size >= MAX_MEMORY_BUCKETS) {
      for (const [k, bucket] of memoryBuckets.entries()) {
        if (bucket.expiresAt <= now) {
          memoryBuckets.delete(k)
        }
      }
      if (memoryBuckets.size >= MAX_MEMORY_BUCKETS) {
        // Evict only the oldest 1,000 entries instead of wiping all active rate limits
        let evicted = 0
        for (const k of memoryBuckets.keys()) {
          memoryBuckets.delete(k)
          evicted += 1
          if (evicted >= 1000) break
        }
      }
    }

    const existing = memoryBuckets.get(key)
    if (!existing || existing.expiresAt <= now) {
      memoryBuckets.set(key, { count: 1, expiresAt: now + windowSeconds * 1000 })
      return { count: 1, ttl: windowSeconds }
    }

    existing.count += 1
    return {
      count: existing.count,
      ttl: Math.max(1, Math.ceil((existing.expiresAt - now) / 1000)),
    }
  }

  async handle(
    ctx: HttpContext,
    next: NextFn,
    options: RateLimitOptions = { keyPrefix: 'global', maxRequests: 60, windowSeconds: 60 }
  ) {
    const clientIp = ctx.request.ip() || 'unknown'
    const bucketKey = `ratelimit:${options.keyPrefix}:${clientIp}`

    let count = 1
    let ttl = options.windowSeconds

    try {
      const redis = getFailFastRedis()

      // Atomic INCR + EXPIRE via Lua script prevents orphan keys without TTL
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
      `
      const result = (await redis.eval(luaScript, 1, bucketKey, String(options.windowSeconds))) as [
        number,
        number,
      ]
      count = Number(result[0] ?? 1)
      if (Number(result[1]) > 0) ttl = Number(result[1])
    } catch {
      const fallback = this.incrementMemory(bucketKey, options.windowSeconds)
      count = fallback.count
      ttl = fallback.ttl
    }

    const remaining = Math.max(0, options.maxRequests - count)
    ctx.response.header('X-RateLimit-Limit', String(options.maxRequests))
    ctx.response.header('X-RateLimit-Remaining', String(remaining))

    if (count > options.maxRequests) {
      ctx.response.header('Retry-After', String(ttl))
      throw new TanakraException('messages.auth.too_many_requests', {
        status: 429,
        code: 'E_TOO_MANY_REQUESTS',
        params: { retryAfter: ttl },
      })
    }

    return next()
  }
}
