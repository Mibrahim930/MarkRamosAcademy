// Runs in front of every page and API route (not in front of the files in
// public/ or /_astro/, which the production server in server.mjs serves
// directly). In order:
//   1. starts the in-process scheduler and logs any half-done email setup
//      (first request only; server.mjs makes that first request at boot);
//   2. refuses request bodies over the size limit before anything reads them;
//   3. redirects to the one canonical address of a page (src/server/canonical.ts);
//   4. checks and caches /_image (src/server/images.ts);
//   5. guards the staff area and the student area;
//   6. adds security, caching and robots headers to the response.
import type { MiddlewareHandler } from 'astro';
import { defineMiddleware } from 'astro:middleware';
import { site } from './data/site';
import { adminLoginPath, isAdminSession, isHttps } from './server/auth';
import { canonicalRedirect } from './server/canonical';
import { config, warnEmailSetupOnce } from './server/config';
import { withTimeout } from './server/db';
import { fail, json } from './server/http';
import { cachedImage, refusal } from './server/images';
import { cacheablePage, cachedPage, clearPageCache } from './server/pageCache';
import { contentSecurityPolicy, MAX_REQUEST_BODY_BYTES, securityHeaders } from './server/policy.mjs';
import { startScheduler } from './server/scheduler';
import { keepTold } from './server/studentProgress';
import { currentStudent, opensAPage, studentReturnPath, type Student } from './server/students';
import { PLACE_HEADER } from './lib/studentPages/rules';

const isPrivatePath = (path: string) =>
  path.startsWith('/admin') || path.startsWith('/api/') || path.startsWith('/booking/') || path.startsWith('/students');

export const onRequest = defineMiddleware(async (context, next) => {
  startScheduler();
  warnEmailSetupOnce();
  return withHeaders(await route(context, next), context.url);
});

// Every branch answers with a Response (never void), so withHeaders can set headers on it.
const route = async (...[context, next]: Parameters<MiddlewareHandler>): Promise<Response> => {
  const { request, url } = context;
  const path = url.pathname;

  // The production adapter also enforces this limit on bodies sent without a
  // declared length (astro.config.mjs); this check answers early and in dev.
  if (Number(request.headers.get('content-length') ?? 0) > MAX_REQUEST_BODY_BYTES) {
    return fail(413, 'That request was too large.');
  }

  const redirectTo = canonicalRedirect(url, request.method, {
    canonicalOrigin: site.url,
    enforceHost: config.allowIndexing,
  });
  if (redirectTo) return context.redirect(redirectTo, 301);

  if (path === '/_image') {
    const reason = refusal(url.searchParams);
    if (reason) {
      console.warn(`[image] refused ${url.search}: ${reason}`);
      return new Response(`Image refused: ${reason}`, { status: 400, headers: { 'content-type': 'text/plain' } });
    }
    // In dev the source path stays the same when a photo is replaced, so
    // caching would keep showing the old file.
    if (import.meta.env.DEV) return next();
    return cachedImage(url.search, () => next());
  }

  // A public page for a visitor nobody knows is made once in half a minute and
  // handed to everyone who asks meanwhile (src/server/pageCache.ts). Not in dev,
  // where a page must show an edit at once.
  if (!import.meta.env.DEV && cacheablePage(request, url)) return cachedPage(path, () => next());

  // Staff area: everything under /admin and /api/admin needs a session,
  // except the login page and its form handler.
  const needsAdmin =
    (path.startsWith('/admin') && !path.startsWith('/admin/login')) || path.startsWith('/api/admin');
  if (needsAdmin && !isAdminSession(context.cookies)) {
    if (path.startsWith('/api/')) return json(401, { ok: false, error: 'Not signed in' });
    // Back to the page asked for after signing in. A form that was posted is gone
    // by then, so its page is opened without the query.
    return context.redirect(adminLoginPath(request.method === 'GET' ? path + url.search : path));
  }

  // Student area: everything under /students and /api/students needs a
  // signed-in student, except signing in and the one-time set-up link. Staff
  // may look around too, to see what students see.
  const needsStudent =
    (path.startsWith('/students') && !path.startsWith('/students/login') && !path.startsWith('/students/welcome')) ||
    path.startsWith('/api/students');
  if (needsStudent) {
    const isApi = path.startsWith('/api/');
    const asksForPage = !isApi && request.method === 'GET';
    let student: Student | null = null;
    let unreachable = false;
    try {
      // The visit is written down and the session kept going only when a page is opened.
      const visit = asksForPage && opensAPage(request) ? { secure: isHttps(request, url) } : undefined;
      student = await withTimeout(currentStudent(context.cookies, visit), 5000, 'the student session check');
    } catch (err) {
      console.error('[students] could not check the session:', err instanceof Error ? err.message : err);
      unreachable = true;
    }
    // A preview with the sign-in switched off (STUDENT_AREA_OPEN): anyone may
    // look, as a visitor with no account. Nothing can be changed without one:
    // only reading (GET) is let through.
    const openToAll = config.studentAreaOpen && (request.method === 'GET' || request.method === 'HEAD');
    if (!student && !isAdminSession(context.cookies) && !openToAll) {
      // Whoever holds a session cookie may well be signed in: sending them to
      // the sign-in page would only have them type a password that cannot be checked.
      if (unreachable) return isApi ? fail(503, studentAreaDown, undefined, { 'Retry-After': '60' }) : studentAreaDownPage();
      // A script asks for JSON and shows its own message. A form sent without
      // one (Save or Sign out with JavaScript off) is a person looking at the
      // answer: send them to sign in, not to a line of JSON.
      if (isApi) {
        const person = request.method === 'POST' && (request.headers.get('accept') ?? '').includes('text/html');
        return person ? context.redirect('/students/login/', 303) : json(401, { ok: false, error: 'Not signed in' });
      }
      // Come back to the page asked for after signing in. A form that was posted
      // is gone by then, so its page is opened without the query.
      const wanted = studentReturnPath(asksForPage ? path + url.search : path);
      return context.redirect(`/students/login/${wanted === '/students/' ? '' : `?next=${encodeURIComponent(wanted)}`}`);
    }
    context.locals.student = student;
    // Where the student is in the video of the page before: kept before this page
    // is made, so that it shows it. (A header of our own: only a script of this
    // very site can send it.)
    const place = asksForPage && request.headers.get(PLACE_HEADER);
    if (student && place) {
      try {
        await withTimeout(keepTold(student.id, place), 1500, 'keeping a place in a video');
      } catch (err) {
        console.error('[students] could not keep a place in a video:', err instanceof Error ? err.message : err);
      }
    }
  }

  // Whatever staff save (the timetable, the announcement, a closed day) may
  // stand on a public page: those are made anew for the next visitor.
  // Only for staff who are signed in: a stranger posting to the sign-in page must
  // not be able to keep the cache empty.
  const changes =
    request.method !== 'GET' &&
    request.method !== 'HEAD' &&
    (path.startsWith('/admin') || path.startsWith('/api/admin')) &&
    isAdminSession(context.cookies);
  if (!changes) return next();
  try {
    return await next();
  } finally {
    clearPageCache();
  }
};

const studentAreaDown = 'The student area is not working right now. Try again in a minute.';

// Plain HTML, because the site's own layout reads the timetable from the same
// database that has just failed to answer.
function studentAreaDownPage(): Response {
  const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>Not working right now | ${site.name}</title>
<style>
body { margin: 0; padding: 3rem 1.25rem; font: 1.125rem/1.5 system-ui, sans-serif; color: #111; background: #fff; }
main { max-width: 28rem; margin: 0 auto; }
h1 { font-size: 1.75rem; line-height: 1.2; }
a { display: inline-block; padding: 0.6rem 0; color: inherit; }
</style>
</head>
<body>
<main>
<p>${site.name}</p>
<h1>Student area</h1>
<p>${studentAreaDown}</p>
<p><a href="">Try again</a><br><a href="/">Back to the website</a></p>
</main>
</body>
</html>`;
  return new Response(html, { status: 503, headers: { 'content-type': 'text/html; charset=utf-8', 'Retry-After': '60' } });
}

function withHeaders(response: Response, url: URL): Response {
  const path = url.pathname;
  for (const [name, value] of Object.entries(securityHeaders(url.protocol === 'https:'))) {
    response.headers.set(name, value);
  }
  if (response.headers.get('content-type')?.startsWith('text/html')) {
    response.headers.set('Content-Security-Policy-Report-Only', contentSecurityPolicy);
  }
  if (isPrivatePath(path)) {
    // A signed-in viewer's own browser may keep a video's still picture; nothing else is kept.
    if (!response.headers.get('Cache-Control')?.startsWith('private, max-age')) {
      response.headers.set('Cache-Control', 'no-store');
    }
    response.headers.set('X-Robots-Tag', 'noindex, nofollow');
  } else if (response.status === 404) {
    // A missing page must never be indexed, whatever ALLOW_INDEXING says.
    response.headers.set('X-Robots-Tag', 'noindex');
  }
  return response;
}
