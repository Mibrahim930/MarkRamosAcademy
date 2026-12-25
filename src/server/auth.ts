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
const MAX_FAILURES = 8;
const WINDOW_MS = 15 * 60 * 1000;
const failures = new Map<string, { count: number; since: number }>();

// The client IP for these counters comes from clientIp() in ./ratelimit.
// The student sign-in (src/pages/students/login.astro) uses the same counters
// under its own keys ("student:<ip>", "student-email:<address>").

function prune(now: number) {
  for (const [ip, entry] of failures) if (now - entry.since >= WINDOW_MS) failures.delete(ip);
}

/** Minutes until this IP may try again, or 0 if it may try now. */
export function loginLockedMinutes(ip: string, now = Date.now()): number {
  const entry = failures.get(ip);
  if (!entry || now - entry.since >= WINDOW_MS) return 0;
  if (entry.count < MAX_FAILURES) return 0;
  return Math.max(1, Math.ceil((entry.since + WINDOW_MS - now) / 60_000));
}

export function recordLoginFailure(ip: string, now = Date.now()): void {
  if (failures.size > 5000) prune(now);
  const entry = failures.get(ip);
  if (!entry || now - entry.since >= WINDOW_MS) failures.set(ip, { count: 1, since: now });
  else entry.count += 1;
}

export function clearLoginFailures(ip: string): void {
  failures.delete(ip);
}
