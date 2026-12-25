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
import { isAdminSession } from './server/auth';
import { canonicalRedirect } from './server/canonical';
import { config, warnEmailSetupOnce } from './server/config';
import { fail, json } from './server/http';
import { cachedImage, refusal } from './server/images';
import { contentSecurityPolicy, MAX_REQUEST_BODY_BYTES, securityHeaders } from './server/policy.mjs';
import { startScheduler } from './server/scheduler';
import { currentStudent } from './server/students';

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

  // Staff area: everything under /admin and /api/admin needs a session,
  // except the login page and its form handler.
  const needsAdmin =
    (path.startsWith('/admin') && !path.startsWith('/admin/login')) || path.startsWith('/api/admin');
  if (needsAdmin && !isAdminSession(context.cookies)) {
    if (path.startsWith('/api/')) return json(401, { ok: false, error: 'Not signed in' });
    return context.redirect('/admin/login/');
  }

  // Student area: everything under /students and /api/students needs a
  // signed-in student, except signing in and the one-time set-up link. Staff
  // may look around too, to see what students see.
  const needsStudent =
    (path.startsWith('/students') && !path.startsWith('/students/login') && !path.startsWith('/students/welcome')) ||
    path.startsWith('/api/students');
  if (needsStudent) {
    const student = await currentStudent(context.cookies).catch((err) => {
      console.error('[students] could not check the session:', err instanceof Error ? err.message : err);
      return null;
    });
    if (!student && !isAdminSession(context.cookies)) {
      if (path.startsWith('/api/')) return json(401, { ok: false, error: 'Not signed in' });
      return context.redirect('/students/login/');
    }
    context.locals.student = student;
  }

  return next();
};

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
