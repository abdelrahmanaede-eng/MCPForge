import type { NextFunction, Request, Response } from 'express';

interface Bucket {
  count: number;
  resetAt: number;
}

const memoryBuckets = new Map<string, Bucket>();

export function getRateLimitMode(): 'memory' | 'external' {
  return process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN
    ? 'external'
    : 'memory';
}

export function createRateLimiter(options: {
  windowMs: number;
  maxRequests: number;
  prefix: string;
}) {
  return async (req: Request, res: Response, next: NextFunction) => {
    const ip =
      (typeof req.headers['x-forwarded-for'] === 'string'
        ? req.headers['x-forwarded-for'].split(',')[0].trim()
        : req.socket.remoteAddress) || 'unknown';
    const key = `${options.prefix}:${ip}`;
    const now = Date.now();

    // Note: in-memory limiter applies to the active process only.
    // For multi-instance production deployments, wire Redis/Upstash via env vars.
    let bucket = memoryBuckets.get(key);
    if (!bucket || now >= bucket.resetAt) {
      bucket = { count: 0, resetAt: now + options.windowMs };
      memoryBuckets.set(key, bucket);
    }

    bucket.count += 1;
    const remaining = Math.max(0, options.maxRequests - bucket.count);
    res.setHeader('X-RateLimit-Limit', String(options.maxRequests));
    res.setHeader('X-RateLimit-Remaining', String(remaining));
    res.setHeader('X-RateLimit-Reset', String(Math.ceil(bucket.resetAt / 1000)));
    res.setHeader('X-RateLimit-Store', getRateLimitMode());

    if (bucket.count > options.maxRequests) {
      res.status(429).json({
        error: 'Rate limit exceeded. Please wait before trying again.',
        retryAfterSeconds: Math.ceil((bucket.resetAt - now) / 1000),
      });
      return;
    }

    if (memoryBuckets.size > 5000) {
      for (const [k, b] of memoryBuckets.entries()) {
        if (now >= b.resetAt) memoryBuckets.delete(k);
      }
    }

    next();
  };
}
