import { defineMiddleware } from 'astro:middleware';
import { isAdminSession } from './server/auth';
import { startScheduler } from './server/scheduler';

const isPrivatePath = (path: string) =>
  path.startsWith('/admin') || path.startsWith('/api/') || path.startsWith('/booking/');

export const onRequest = defineMiddleware(async (context, next) => {
  startScheduler();

  const path = context.url.pathname;

  // Staff area: everything under /admin and /api/admin needs a session,
  // except the login page and its form handler.
  const needsAdmin =
    (path.startsWith('/admin') && !path.startsWith('/admin/login')) || path.startsWith('/api/admin');
  if (needsAdmin && !isAdminSession(context.cookies)) {
    if (path.startsWith('/api/')) {
      return new Response(JSON.stringify({ error: 'Not signed in' }), {
        status: 401,
        headers: { 'content-type': 'application/json', 'cache-control': 'no-store' },
      });
    }
    return context.redirect('/admin/login/');
  }

  const response = await next();

  response.headers.set('X-Content-Type-Options', 'nosniff');
  response.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  response.headers.set('X-Frame-Options', 'SAMEORIGIN');
  response.headers.set('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  if (context.url.protocol === 'https:') {
    response.headers.set('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  }
  if (isPrivatePath(path)) {
    response.headers.set('Cache-Control', 'no-store');
    response.headers.set('X-Robots-Tag', 'noindex, nofollow');
  }
  return response;
});
