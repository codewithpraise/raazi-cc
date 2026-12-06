/**
 * Raazi Platform — Enterprise In-Memory Sliding Window Rate Limiter
 * Edge-compatible, memory-bounded, zero-dependency.
 */

interface RateLimitRecord {
  timestamps: number[]
  lastReset: number
}

class SlidingWindowRateLimiter {
  private cache: Map<string, RateLimitRecord> = new Map()
  private cleanupInterval: number = 60 * 1000 // 1 minute
  private lastPrune: number = Date.now()
  private maxEntries: number = 10000 // bounded memory protection

  constructor() {
    // Initialized without long-running background timers for serverless/edge compatibility
  }

  /**
   * Check if an identifier (e.g. IP address) exceeds the limit within the time window.
   * @param key Unique identifier (IP, user token)
   * @param limit Max allowed requests within window
   * @param windowMs Window duration in milliseconds
   */
  public check(
    key: string,
    limit: number = 60,
    windowMs: number = 60 * 1000
  ): {
    success: boolean
    limit: number
    remaining: number
    resetMs: number
  } {
    const now = Date.now()

    // Periodic memory hygiene on active execution
    if (now - this.lastPrune > this.cleanupInterval || this.cache.size > this.maxEntries) {
      this.prune(now, windowMs)
    }

    const record = this.cache.get(key) ?? { timestamps: [], lastReset: now }
    // Filter timestamps within current window
    const windowStart = now - windowMs
    const validTimestamps = record.timestamps.filter((ts) => ts > windowStart)

    if (validTimestamps.length >= limit) {
      const oldest = validTimestamps[0] ?? now
      const resetMs = Math.max(0, oldest + windowMs - now)
      return {
        success: false,
        limit,
        remaining: 0,
        resetMs,
      }
    }

    validTimestamps.push(now)
    this.cache.set(key, { timestamps: validTimestamps, lastReset: now })

    return {
      success: true,
      limit,
      remaining: Math.max(0, limit - validTimestamps.length),
      resetMs: windowMs,
    }
  }

  /**
   * Prune expired entries to prevent memory bloat in high-traffic or persistent instances
   */
  private prune(now: number, windowMs: number): void {
    const cutoff = now - windowMs * 2
    for (const [key, record] of this.cache.entries()) {
      const lastTs = record.timestamps[record.timestamps.length - 1] ?? 0
      if (record.timestamps.length === 0 || lastTs < cutoff) {
        this.cache.delete(key)
      }
    }
    this.lastPrune = now
  }
}

// Global singletons for Edge middleware and API handlers
export const edgeRateLimiter = new SlidingWindowRateLimiter()
export const apiSearchRateLimiter = new SlidingWindowRateLimiter()
export const formSubmitRateLimiter = new SlidingWindowRateLimiter()
export const gatewayRateLimiter = new SlidingWindowRateLimiter()
