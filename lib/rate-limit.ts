import "server-only";

type Entry = { count: number; resetAt: number };

type LimitOptions = {
  max: number;
  windowMs: number;
};

const buckets = new Map<string, Entry>();

function now() {
  return Date.now();
}

function maybePrune() {
  if (buckets.size < 1000) return;
  const t = now();
  for (const [key, value] of buckets.entries()) {
    if (value.resetAt <= t) buckets.delete(key);
  }
}

export function consumeRateLimit(key: string, { max, windowMs }: LimitOptions) {
  const t = now();
  const current = buckets.get(key);

  if (!current || current.resetAt <= t) {
    buckets.set(key, { count: 1, resetAt: t + windowMs });
    maybePrune();
    return { allowed: true, remaining: max - 1, retryAfterMs: windowMs };
  }

  if (current.count >= max) {
    return {
      allowed: false,
      remaining: 0,
      retryAfterMs: Math.max(0, current.resetAt - t),
    };
  }

  current.count += 1;
  buckets.set(key, current);
  return {
    allowed: true,
    remaining: Math.max(0, max - current.count),
    retryAfterMs: Math.max(0, current.resetAt - t),
  };
}
