// One address per page. Search engines and shared links should only ever see
// https://www.markramosacademy.com/<path>/ , so the other forms answer with a
// permanent redirect to it:
// - a page path without its trailing slash (/schedule -> /schedule/), which
//   the sitemap and every canonical tag use;
// - once the site is indexed (ALLOW_INDEXING=true), any other host the
//   server answers on (markramosacademy.com, the *.up.railway.app address).
//
// Only GET and HEAD are redirected: a redirected form post loses its body.
// Exempt, because they are not pages or are called by address from code:
// /api/* (fetch calls, the Railway health check, the cron trigger whose
// Authorization header a cross-host redirect would drop), /_image, /_astro
// and other /_ paths, and any path whose last part has a file extension
// (robots.txt, sitemap.xml, invite.ics). Local hosts are never redirected.
// Self-contained (no imports) so it can be tested without Astro.

const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1', '[::1]']);

// Error pages are reached through Astro.rewrite('/404'), which runs the
// middleware again with that path; redirecting it would turn a 404 into a 301.
const ERROR_PAGES = new Set(['/404', '/500']);

/** Where `url` should permanently redirect to, or null to serve it as is. */
export function canonicalRedirect(
  url: URL,
  method: string,
  { canonicalOrigin, enforceHost }: { canonicalOrigin: string; enforceHost: boolean },
): string | null {
  if (method !== 'GET' && method !== 'HEAD') return null;
  const path = url.pathname;
  if (path.startsWith('/api/') || ERROR_PAGES.has(path)) return null;

  const canonical = new URL(canonicalOrigin);
  const wrongHost = enforceHost && url.hostname !== canonical.hostname && !LOCAL_HOSTS.has(url.hostname);

  const lastPart = path.slice(path.lastIndexOf('/') + 1);
  const isPagePath = !path.startsWith('/_') && !path.startsWith('/@') && !lastPart.includes('.');
  const missingSlash = isPagePath && !path.endsWith('/');

  if (!wrongHost && !missingSlash) return null;
  const target = (missingSlash ? `${path}/` : path) + url.search;
  return wrongHost ? `${canonical.origin}${target}` : target;
}
