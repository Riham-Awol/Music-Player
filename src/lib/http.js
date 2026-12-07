/**
 * Outbound HTTP helper for music providers: timeouts, retries with backoff,
 * and per-provider rate limiting (token bucket) so we stay within each
 * provider's published limits.
 */
export class ProviderError extends Error {
  constructor(provider, message, { status, retryable = false } = {}) {
    super(`[${provider}] ${message}`);
    this.name = "ProviderError";
    this.provider = provider;
    this.status = status;
    this.retryable = retryable;
  }
}

// Published / commonly documented limits:
// - Deezer: 50 requests / 5 seconds
// - iTunes Search: ~20 requests / minute
// - MusicBrainz: 1 request / second, meaningful User-Agent required
// - LRCLIB: no hard limit published; be polite
const LIMITS = {
  deezer: { capacity: 40, refillPerSec: 8 },
  itunes: { capacity: 10, refillPerSec: 20 / 60 },
  musicbrainz: { capacity: 1, refillPerSec: 1 },
  lrclib: { capacity: 5, refillPerSec: 3 },
};
const MAX_WAIT_MS = 4000;

const buckets = globalThis.__melodyBuckets ?? {};
globalThis.__melodyBuckets = buckets;

async function takeToken(provider) {
  const limit = LIMITS[provider];
  if (!limit) return;
  let b = buckets[provider];
  if (!b) b = buckets[provider] = { tokens: limit.capacity, last: Date.now(), queue: Promise.resolve() };

  // Serialize waiters so tokens are handed out in order.
  const turn = b.queue.then(async () => {
    const refill = () => {
      const now = Date.now();
      b.tokens = Math.min(limit.capacity, b.tokens + ((now - b.last) / 1000) * limit.refillPerSec);
      b.last = now;
    };
    refill();
    if (b.tokens < 1) {
      const waitMs = ((1 - b.tokens) / limit.refillPerSec) * 1000;
      if (waitMs > MAX_WAIT_MS) {
        throw new ProviderError(provider, "local rate limit reached", { status: 429, retryable: true });
      }
      await new Promise((r) => setTimeout(r, waitMs));
      refill();
    }
    b.tokens -= 1;
  });
  b.queue = turn.catch(() => {});
  return turn;
}

export function userAgent() {
  return process.env.MUSIC_USER_AGENT || "Melody/1.0 ( personal music discovery app )";
}

export async function fetchJson(url, { provider = "generic", timeoutMs = 8000, retries = 1, headers = {} } = {}) {
  let attempt = 0;
  for (;;) {
    await takeToken(provider);
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const res = await fetch(url, {
        headers: { Accept: "application/json", "User-Agent": userAgent(), ...headers },
        signal: controller.signal,
        cache: "no-store",
      });
      if (res.status === 404) return null;
      if (res.status === 429 || res.status === 503 || res.status >= 500) {
        throw new ProviderError(provider, `HTTP ${res.status}`, { status: res.status, retryable: true });
      }
      if (!res.ok) throw new ProviderError(provider, `HTTP ${res.status}`, { status: res.status });
      const text = await res.text();
      try {
        return JSON.parse(text);
      } catch {
        throw new ProviderError(provider, "invalid JSON response", { retryable: true });
      }
    } catch (err) {
      const e =
        err instanceof ProviderError
          ? err
          : new ProviderError(provider, err.name === "AbortError" ? "request timed out" : err.message, { retryable: true });
      if (e.retryable && attempt < retries && e.status !== 429) {
        attempt += 1;
        await new Promise((r) => setTimeout(r, 300 * 2 ** attempt));
        continue;
      }
      throw e;
    } finally {
      clearTimeout(timer);
    }
  }
}
