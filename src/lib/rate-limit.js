/**
 * Fixed-window, in-memory rate limiter for sensitive endpoints (login,
 * registration, password reset). Per-instance; put a shared store such as
 * Redis behind this if you scale out horizontally.
 */
const windows = globalThis.__melodyRate ?? new Map();
globalThis.__melodyRate = windows;

export function rateLimit(key, { limit = 10, windowMs = 60_000 } = {}) {
  const now = Date.now();
  let w = windows.get(key);
  if (!w || w.reset <= now) {
    w = { count: 0, reset: now + windowMs };
    windows.set(key, w);
  }
  w.count += 1;
  if (windows.size > 10_000) {
    for (const [k, v] of windows) if (v.reset <= now) windows.delete(k);
  }
  return { ok: w.count <= limit, remaining: Math.max(0, limit - w.count), retryAfter: Math.ceil((w.reset - now) / 1000) };
}

export function clientIp(request) {
  const fwd = request.headers.get("x-forwarded-for");
  return (fwd ? fwd.split(",")[0] : request.headers.get("x-real-ip")) || "local";
}
