// Rules the server applies to every request and response: the request-body
// limit, security headers and the cache policy for public files. Plain
// JavaScript (not TypeScript) because three places read it: astro.config.mjs,
// src/middleware.ts (pages and API, in dev and production) and
// nodeListener.mjs (the production server's wrapper, which also covers the
// files in public/ and /_astro/ that never reach Astro's middleware).

/**
 * Largest request body the server accepts, in bytes. The biggest legitimate
 * one is a long chat conversation (64 KB, src/pages/api/chat.ts); booking and
 * admin forms are a few KB. Without a limit the Node adapter would buffer up
 * to 1 GiB per request.
 */
export const MAX_REQUEST_BODY_BYTES = 128 * 1024;

/**
 * Content-Security-Policy, sent as Content-Security-Policy-Report-Only for now.
 * The site still has inline scripts (component scripts marked
 * is:inline, JSON-LD) and style= attributes, so enforcing this today would
 * break the page. Browsers log each would-be violation to the console.
 *
 * Reporting is switched off for now: the inline scripts made every page view
 * POST 4 to 10 reports to /api/csp-report, all of them known. When the inline
 * scripts are gone (or hashed) and the policy can be enforced, add
 * 'report-uri /api/csp-report' back at the end of the list (the endpoint is
 * still there and writes one "[csp]" line per report to the server log), watch
 * a few days of real traffic, then send this value as Content-Security-Policy
 * instead (replacing enforcedPolicy).
 *
 * External origins, and why each is here:
 *   https://challenges.cloudflare.com  Turnstile spam check (script and iframe)
 *   https://www.google.com             the Google map (home, /contact/, booking page)
 *   https://*.storageapi.dev           Railway's storage buckets: the student area's videos
 *                                      are uploaded to and played from there (media.mjs)
 */
export const contentSecurityPolicy = [
  "default-src 'self'",
  "script-src 'self' https://challenges.cloudflare.com",
  // style= attributes are used for per-element values (object-position,
  // custom properties), which CSP can only allow with 'unsafe-inline'.
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data:",
  "font-src 'self'",
  "media-src 'self' https://*.storageapi.dev",
  "connect-src 'self' https://*.storageapi.dev",
  'frame-src https://www.google.com https://challenges.cloudflare.com',
  "frame-ancestors 'self'",
  "base-uri 'self'",
  "form-action 'self'",
  "object-src 'none'",
  // 'report-uri /api/csp-report': restore when the policy is made enforceable (see above).
].join('; ');

/**
 * The part of the policy that is safe to enforce today: it cannot block any
 * script or style, only framing by other sites, <base> hijacking and plugins.
 * frame-ancestors replaces X-Frame-Options in current browsers; the older
 * header stays for the few that only know that one.
 */
const enforcedPolicy = ["frame-ancestors 'self'", "base-uri 'self'", "object-src 'none'"].join('; ');

/**
 * Headers for every response, whatever its type.
 * @param {boolean} https whether the visitor reached the site over https (HSTS
 *   must never be sent over plain http, where it would be ignored anyway).
 * @returns {Record<string, string>}
 */
export function securityHeaders(https) {
  return {
    'X-Content-Type-Options': 'nosniff',
    // strict-origin-when-cross-origin keeps /booking/<token>/ out of the
    // Referer that other sites receive.
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    'X-Frame-Options': 'SAMEORIGIN',
    'Content-Security-Policy': enforcedPolicy,
    // The site never scripts a window it opens, so it can cut the link to
    // and from any cross-origin window (window.opener attacks, XS-Leaks).
    'Cross-Origin-Opener-Policy': 'same-origin',
    'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=(), usb=()',
    ...(https ? { 'Strict-Transport-Security': 'max-age=31536000; includeSubDomains' } : {}),
  };
}

const DAY = 60 * 60 * 24;
const YEAR = DAY * 365;

/**
 * Cache-Control for a file served from public/ or dist/client/, or undefined to
 * keep the server's default. Only applied to successful responses (200, 206
 * and 304), never to a 404 page rendered for a missing file.
 *
 * A video whose name carries a version (mra-reel.v3.mp4) never changes under
 * that name, so browsers may keep it for a year: to replace it, add the file
 * as .v4 and point the page at it. Everything else here can be replaced under the same name by a
 * deploy (a new reel, a new share image), so browsers keep it for a day and
 * then revalidate with the ETag; stale-while-revalidate lets a returning
 * visitor see the old copy at once while the check happens in the background.
 *
 * Files under /_astro/ (built CSS, JS, and the Anton and Barlow fonts) are left
 * alone: the Node adapter already marks them immutable.
 * @param {string} pathname
 * @returns {string | undefined}
 */
export function staticCacheControl(pathname) {
  if (pathname.startsWith('/_astro/')) return undefined;
  if (pathname.startsWith('/video/')) {
    const versioned = /\.v\d+\.[a-z0-9]+$/.test(pathname);
    return versioned
      ? `public, max-age=${YEAR}, immutable`
      : `public, max-age=${DAY}, stale-while-revalidate=${7 * DAY}`;
  }
  if (/^\/(og-mra\.png|favicon\.svg|apple-touch-icon\.png|icon-\d+\.png|site\.webmanifest)$/.test(pathname)) {
    return `public, max-age=${DAY}, stale-while-revalidate=${7 * DAY}`;
  }
  return undefined;
}
