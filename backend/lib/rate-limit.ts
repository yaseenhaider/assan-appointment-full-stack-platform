interface Entry {
  count: number;
  resetAt: number;
}

declare global {
  var rateLimitStore: Map<string, Entry> | undefined;
}

const store: Map<string, Entry> = global.rateLimitStore ?? new Map();
global.rateLimitStore = store;

export function checkRateLimit(key: string, max: number, windowMs: number) {
  const now = Date.now();
  const current = store.get(key);

  if (!current || current.resetAt <= now) {
    store.set(key, { count: 1, resetAt: now + windowMs });
    return { allowed: true, retryAfter: 0 };
  }

  current.count += 1;
  if (current.count > max) {
    return { allowed: false, retryAfter: Math.ceil((current.resetAt - now) / 1000) };
  }
  return { allowed: true, retryAfter: 0 };
}

export function clearRateLimit(key: string) {
  store.delete(key);
}
