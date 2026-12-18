import type { MiddlewareHandler } from 'hono';

interface BucketEntry {
  count: number;
  resetAtMs: number;
}

export function rateLimit(options: {
  windowMs: number;
  maxRequests: number;
  keyPrefix: string;
}): MiddlewareHandler {
  const buckets = new Map<string, BucketEntry>();

  return async (c, next) => {
    const now = Date.now();
    if (buckets.size > 5000) {
      for (const [k, v] of buckets) {
        if (v.resetAtMs <= now) {
          buckets.delete(k);
        }
      }
    }

    const forwarded = c.req.header('x-forwarded-for')?.split(',')[0]?.trim();
    const clientIp = forwarded || c.req.header('x-real-ip') || 'local';
    const key = `${options.keyPrefix}:${clientIp}`;

    const existing = buckets.get(key);
    if (!existing || existing.resetAtMs <= now) {
      buckets.set(key, { count: 1, resetAtMs: now + options.windowMs });
      await next();
      return;
    }

    if (existing.count >= options.maxRequests) {
      const retryAfterSec = Math.max(1, Math.ceil((existing.resetAtMs - now) / 1000));
      c.header('Retry-After', String(retryAfterSec));
      return c.json(
        {
          ok: false,
          error: {
            code: 'RATE_LIMITED',
            message: 'คำขอถี่เกินไป กรุณารอสักครู่แล้วลองใหม่',
          },
        },
        429,
      );
    }

    existing.count += 1;
    await next();
  };
}
