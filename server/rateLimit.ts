import type { RequestHandler } from 'express';

const requestLimit = 60;
const windowMs = 60_000;

interface RateLimitBucket {
  count: number;
  resetAt: number;
}

const buckets = new Map<string, RateLimitBucket>();

setInterval(() => {
  const now = Date.now();
  for (const [key, bucket] of buckets) {
    if (bucket.resetAt <= now) buckets.delete(key);
  }
}, windowMs).unref();

export const mcpRateLimit: RequestHandler = (req, res, next) => {
  const key = req.ip ?? req.socket.remoteAddress ?? 'unknown';
  const now = Date.now();
  let bucket = buckets.get(key);

  if (!bucket || bucket.resetAt <= now) {
    bucket = { count: 0, resetAt: now + windowMs };
    buckets.set(key, bucket);
  }

  bucket.count += 1;
  if (bucket.count > requestLimit) {
    res.status(429).json({
      jsonrpc: '2.0',
      error: { code: -32000, message: 'Request rate limit exceeded. Try again shortly.' },
      id: null,
    });
    return;
  }

  next();
};
