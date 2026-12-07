/**
 * Small in-process LRU cache with TTL, stale-on-error fallback and in-flight
 * request de-duplication. Each server instance keeps its own copy; API routes
 * additionally send Cache-Control headers so a CDN (e.g. Vercel) can cache too.
 */
const MAX_ENTRIES = 1000;
const store = globalThis.__melodyCache ?? new Map();
const inflight = globalThis.__melodyInflight ?? new Map();
if (process.env.NODE_ENV !== "production") {
  globalThis.__melodyCache = store;
  globalThis.__melodyInflight = inflight;
}

function setEntry(key, value, ttlMs, staleMs) {
  if (store.has(key)) store.delete(key);
  store.set(key, { value, expires: Date.now() + ttlMs, staleUntil: Date.now() + ttlMs + staleMs });
  while (store.size > MAX_ENTRIES) store.delete(store.keys().next().value);
}

/**
 * Returns a cached value or runs `fn` to produce it.
 * If `fn` throws and an expired (but not too old) copy exists, the stale copy
 * is returned instead so a provider outage doesn't blank the UI.
 */
export async function cached(key, ttlSeconds, fn, { staleSeconds = 60 * 60 * 6 } = {}) {
  const now = Date.now();
  const entry = store.get(key);
  if (entry && entry.expires > now) {
    store.delete(key);
    store.set(key, entry); // refresh LRU position
    return entry.value;
  }
  if (inflight.has(key)) return inflight.get(key);

  const promise = (async () => {
    try {
      const value = await fn();
      setEntry(key, value, ttlSeconds * 1000, staleSeconds * 1000);
      return value;
    } catch (err) {
      if (entry && entry.staleUntil > Date.now()) return entry.value;
      throw err;
    } finally {
      inflight.delete(key);
    }
  })();
  inflight.set(key, promise);
  return promise;
}

export function clearCache() {
  store.clear();
}
