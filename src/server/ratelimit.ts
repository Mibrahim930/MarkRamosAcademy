// In-memory sliding-window rate limiting, keyed by client IP. The site runs
// as a single Node process, so process memory is the whole picture; counts
// reset on restart, which is acceptable for spam protection.

export class RateLimiter {
  private hits = new Map<string, number[]>();
  private lastSweep = Date.now();

  constructor(
    private readonly limit: number,
    private readonly windowMs: number,
  ) {}

  private recent(key: string, now: number): number[] {
    const list = (this.hits.get(key) ?? []).filter((t) => now - t < this.windowMs);
    if (list.length) this.hits.set(key, list);
    else this.hits.delete(key);
    return list;
  }

  private sweep(now: number) {
    if (now - this.lastSweep < this.windowMs) return;
    this.lastSweep = now;
    for (const key of [...this.hits.keys()]) this.recent(key, now);
  }

  /** Seconds until another hit is allowed, or 0 if one is allowed now. */
  retryAfter(key: string, now = Date.now()): number {
    this.sweep(now);
    const list = this.recent(key, now);
    if (list.length < this.limit) return 0;
    return Math.ceil((list[0] + this.windowMs - now) / 1000);
  }

  record(key: string, now = Date.now()) {
    const list = this.recent(key, now);
    list.push(now);
    this.hits.set(key, list);
  }
}

/**
 * The visitor's IP, for rate limiting. Shared by the booking endpoint and the
 * staff sign-in. In order of trust:
 * 1. X-Real-IP, which Railway's proxy sets to the address it saw;
 * 2. the last X-Forwarded-For entry, which the proxy appends (earlier entries
 *    are whatever the client sent, so they are ignored);
 * 3. the socket address, read lazily because Astro throws when the adapter
 *    cannot supply one.
 */
export function clientIp(request: Request, socketAddress: () => string | undefined): string {
  const realIp = request.headers.get('x-real-ip')?.trim();
  if (realIp) return realIp;
  const forwarded = request.headers
    .get('x-forwarded-for')
    ?.split(',')
    .map((s) => s.trim())
    .filter(Boolean)
    .at(-1);
  if (forwarded) return forwarded;
  try {
    return socketAddress() || 'unknown';
  } catch {
    return 'unknown';
  }
}
