// Staff admin sessions: one shared password, and a session cookie that
// carries its own expiry signed with HMAC-SHA256. No server-side session
// store is needed, so sessions survive restarts and redeploys.
import { createHash, createHmac, timingSafeEqual } from 'node:crypto';
import type { AstroCookies } from 'astro';
import { config } from './config';

export const ADMIN_COOKIE = 'mra_admin';

const SESSION_DAYS = 14;
const SESSION_MS = SESSION_DAYS * 24 * 60 * 60 * 1000;

/** Admin is available only when both the password and the signing secret are set. */
export function adminEnabled(): boolean {
  return Boolean(config.adminPassword && config.sessionSecret);
}

const sha256 = (value: string) => createHash('sha256').update(value, 'utf8').digest();

// The password's hash is part of the signed message, so changing
// ADMIN_PASSWORD signs everyone out as well as rotating SESSION_SECRET does.
function signature(expires: number): Buffer {
  const message = `mra-admin.v1.${expires}.${sha256(config.adminPassword ?? '').toString('hex')}`;
  return createHmac('sha256', config.sessionSecret ?? '').update(message, 'utf8').digest();
}

function safeEqual(a: Buffer, b: Buffer): boolean {
  return a.length === b.length && timingSafeEqual(a, b);
}

/** True when the request carries a valid admin session cookie. */
export function isAdminSession(cookies: AstroCookies): boolean {
  if (!adminEnabled()) return false;
  const value = cookies.get(ADMIN_COOKIE)?.value;
  if (!value) return false;
  const match = /^(\d{10,16})\.([A-Za-z0-9_-]{43})$/.exec(value);
  if (!match) return false;
  const expires = Number(match[1]);
  if (!Number.isSafeInteger(expires) || expires <= Date.now()) return false;
  return safeEqual(Buffer.from(match[2], 'base64url'), signature(expires));
}

/** Constant-time check of a submitted password against ADMIN_PASSWORD. */
export function passwordMatches(submitted: string): boolean {
  const expected = config.adminPassword;
  if (!expected || !config.sessionSecret) return false;
  return safeEqual(sha256(submitted), sha256(expected));
}

/** True when the visitor reached us over https, directly or through the hosting proxy. */
export function isHttps(request: Request, url: URL): boolean {
  if (url.protocol === 'https:') return true;
  const forwarded = request.headers.get('x-forwarded-proto')?.split(',')[0]?.trim().toLowerCase();
  return forwarded === 'https';
}

export function startSession(cookies: AstroCookies, secure: boolean): void {
  const expires = Date.now() + SESSION_MS;
  cookies.set(ADMIN_COOKIE, `${expires}.${signature(expires).toString('base64url')}`, {
    httpOnly: true,
    sameSite: 'strict',
    secure,
    path: '/',
    maxAge: SESSION_MS / 1000,
  });
}

/**
 * A page to go to after signing in, if it is one of the pages under `home` on
 * this site; `home` itself for anything else and for the pages in `never`.
 */
export function safeReturnPath(next: unknown, home: '/students/' | '/admin/', never: RegExp): string {
  if (typeof next !== 'string' || next.length > 300 || !next.startsWith(home)) return home;
  // A double slash or a backslash can turn a path into another site's address; browsers drop control characters.
  if (next.includes('//') || /[\\\u0000-\u001f\u007f]/.test(next)) return home;
  let url: URL;
  try {
    url = new URL(next, 'http://site.invalid');
  } catch {
    return home;
  }
  // Read again after "/../" (also written %2e%2e) has been resolved.
  if (url.host !== 'site.invalid' || !url.pathname.startsWith(home) || url.pathname.includes('//')) return home;
  if (never.test(url.pathname)) return home;
  return url.pathname + url.search + url.hash;
}

/** Where staff go after signing in: the staff page they asked for, or the first one. */
export const adminReturnPath = (next: unknown): string => safeReturnPath(next, '/admin/', /^\/admin\/login(\/|$)/);

/** The sign-in page for staff, which leads back to the staff page that was asked for. */
export function adminLoginPath(asked: string): string {
  const wanted = adminReturnPath(asked);
  return `/admin/login/${wanted === '/admin/' ? '' : `?next=${encodeURIComponent(wanted)}`}`;
}

export function endSession(cookies: AstroCookies, secure: boolean): void {
  cookies.delete(ADMIN_COOKIE, { path: '/', httpOnly: true, sameSite: 'strict', secure });
}

/**
 * CSRF guard for state-changing requests: the Origin header (or, failing
 * that, the Referer) must name this host. Used alongside the SameSite=Strict
 * session cookie.
 */
export function isSameOrigin(request: Request, url: URL): boolean {
  const source = request.headers.get('origin') ?? request.headers.get('referer');
  if (!source || source === 'null') return false;
  let sourceHost: string;
  try {
    sourceHost = new URL(source).host.toLowerCase();
  } catch {
    return false;
  }
  const hosts = new Set([url.host.toLowerCase()]);
  const hostHeader = request.headers.get('host');
  if (hostHeader) hosts.add(hostHeader.toLowerCase());
  return hosts.has(sourceHost);
}

/* ---------------------------------------------------------------
   Login rate limiting, in memory. One server process runs the site,
   so a per-process counter is enough.
---------------------------------------------------------------- */
/** Attempts allowed for one key per window, unless a page asks for another number. */
export const MAX_ATTEMPTS = 8;
const WINDOW_MS = 15 * 60 * 1000;
const attempts = new Map<string, { count: number; since: number }>();

// The client IP for these counters comes from clientIp() in ./ratelimit. The
// staff sign-in counts under the bare address; the student pages use the same
// counters under their own keys ("student:<ip>" and so on).

export interface LoginLimit {
  key: string;
  max: number;
}

/** The limits on a staff sign-in, over the same 15 minutes. */
export function staffLoginLimits(ip: string): { ip: LoginLimit; all: LoginLimit } {
  return {
    ip: { key: ip, max: MAX_ATTEMPTS },
    // Guesses at the one staff password from many connections. While it is reached
    // no coach can sign in either (who is signed in stays so), so it takes five
    // connections at the least to get there.
    all: { key: 'staff-all', max: 40 },
  };
}

/** The limits on a student sign-in, all over the same 15 minutes. */
export function studentLoginLimits(email: string, ip: string): { pair: LoginLimit; ip: LoginLimit; email: LoginLimit } {
  const address = email.trim().toLowerCase();
  return {
    // The strict one: this account from this connection.
    pair: { key: `student-pair:${ip} ${address}`, max: MAX_ATTEMPTS },
    // A whole class shares the gym's Wi-Fi address, so one connection gets many more.
    ip: { key: `student:${ip}`, max: 60 },
    // Guesses at one account from many connections. High enough that somebody
    // who only knows a student's email cannot easily lock them out with it.
    email: { key: `student-email:${address}`, max: 40 },
  };
}

let lastPrune = 0;

/** Drops counts that no longer matter. It looks at every one, so at most once a minute and only when there are many. */
function prune(now: number) {
  if (attempts.size <= 5000 || now - lastPrune < 60_000) return;
  lastPrune = now;
  for (const [key, entry] of attempts) if (now - entry.since >= WINDOW_MS) attempts.delete(key);
}

/**
 * Counts one attempt against every limit given. Call it BEFORE checking the
 * password: checking takes a moment, and guesses sent together would otherwise
 * all get through before the first failure was counted. Returns 0 when the
 * attempt may go ahead, or the minutes to wait when a limit is reached (then
 * nothing is counted).
 *
 * After a right password call clearLoginAttempts for a strict limit, and
 * giveBackLoginAttempt for a shared one or when nothing was checked after all.
 */
export function takeLoginAttempt(limits: LoginLimit[], now = Date.now()): number {
  let wait = 0;
  for (const { key, max } of limits) {
    const entry = attempts.get(key);
    if (entry && now - entry.since < WINDOW_MS && entry.count >= max) {
      wait = Math.max(wait, 1, Math.ceil((entry.since + WINDOW_MS - now) / 60_000));
    }
  }
  if (wait) return wait;
  prune(now);
  for (const { key } of limits) {
    const entry = attempts.get(key);
    if (!entry || now - entry.since >= WINDOW_MS) attempts.set(key, { count: 1, since: now });
    else entry.count += 1;
  }
  return 0;
}

/** Takes one counted attempt back. */
export function giveBackLoginAttempt({ key }: LoginLimit): void {
  const entry = attempts.get(key);
  if (!entry) return;
  if (entry.count <= 1) attempts.delete(key);
  else entry.count -= 1;
}

/** Forgets every counted attempt for this limit. */
export function clearLoginAttempts({ key }: LoginLimit): void {
  attempts.delete(key);
}
