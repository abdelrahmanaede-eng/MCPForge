import type { NextFunction, Request, Response } from 'express';

interface Bucket {
  count: number;
  resetAt: number;
}

const memoryBuckets = new Map<string, Bucket>();
const UPSTASH_TIMEOUT_MS = 2_500;

function getUpstashConfig(): { url: string; token: string } | null {
  const rawUrl = process.env.UPSTASH_REDIS_REST_URL?.trim();
  const token = process.env.UPSTASH_REDIS_REST_TOKEN?.trim();
  if (!rawUrl || !token) return null;
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return null;
    return { url: rawUrl.replace(/\/+$/, ''), token };
  } catch {
    return null;
  }
}

export function getRateLimitMode(): 'memory' | 'external' {
  return getUpstashConfig() ? 'external' : 'memory';
}

async function incrementUpstash(
  config: { url: string; token: string },
  key: string,
  windowMs: number
): Promise<{ count: number; resetAt: number } | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), UPSTASH_TIMEOUT_MS);

  try {
    const response = await fetch(`${config.url}/pipeline`, {
      method: 'POST',
      signal: controller.signal,
      headers: {
        Authorization: `Bearer ${config.token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify([
        ['INCR', key],
        ['PTTL', key],
      ]),
    });

    if (!response.ok) return null;
    const data = (await response.json()) as Array<{ result?: number | string; error?: string }>;
    if (!Array.isArray(data) || data.length < 2) return null;

    const count = Number(data[0]?.result);
    let ttlMs = Number(data[1]?.result);
    if (!Number.isFinite(count) || count < 1) return null;

    if (!Number.isFinite(ttlMs) || ttlMs < 0) {
      await fetch(`${config.url}/pexpire/${encodeURIComponent(key)}/${Math.ceil(windowMs)}`, {
        method: 'POST',
        signal: controller.signal,
        headers: { Authorization: `Bearer ${config.token}` },
      });
      ttlMs = windowMs;
    }

    return { count, resetAt: Date.now() + ttlMs };
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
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
    const key = `ratelimit:${options.prefix}:${ip}`;
    const now = Date.now();

    let count: number;
    let resetAt: number;
    let activeStore: 'memory' | 'external' = 'memory';

    const upstash = getUpstashConfig();
    const externalResult = upstash
      ? await incrementUpstash(upstash, key, options.windowMs)
      : null;

    if (externalResult) {
      count = externalResult.count;
      resetAt = externalResult.resetAt;
      activeStore = 'external';
    } else {
      let bucket = memoryBuckets.get(key);
      if (!bucket || now >= bucket.resetAt) {
        bucket = { count: 0, resetAt: now + options.windowMs };
        memoryBuckets.set(key, bucket);
      }
      bucket.count += 1;
      count = bucket.count;
      resetAt = bucket.resetAt;

      if (memoryBuckets.size > 5000) {
        for (const [k, b] of memoryBuckets.entries()) {
          if (now >= b.resetAt) memoryBuckets.delete(k);
        }
      }
    }

    const remaining = Math.max(0, options.maxRequests - count);
    res.setHeader('X-RateLimit-Limit', String(options.maxRequests));
    res.setHeader('X-RateLimit-Remaining', String(remaining));
    res.setHeader('X-RateLimit-Reset', String(Math.ceil(resetAt / 1000)));
    res.setHeader('X-RateLimit-Store', activeStore);

    if (count > options.maxRequests) {
      res.status(429).json({
        error: 'Rate limit exceeded. Please wait before trying again.',
        retryAfterSeconds: Math.max(1, Math.ceil((resetAt - now) / 1000)),
      });
      return;
    }

    next();
  };
}
