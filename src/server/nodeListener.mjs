// The request listener server.mjs puts in front of the Astro Node adapter's
// handler in production. Plain JavaScript because server.mjs loads it as is,
// without a build. It adds what the adapter does not do:
// - compression: gzip or brotli for HTML, CSS, JS, JSON and SVG. The site may
//   or may not sit behind a CDN, so it does not rely on one. The chat's event
//   stream is never compressed, because compression buffers output and the
//   replies must reach the visitor as they are written;
// - security headers on every response, including the files in public/ and
//   /_astro/ that never pass through src/middleware.ts;
// - cache lifetimes for the video, share image and icons (the adapter sends
//   max-age=0 for everything outside /_astro/);
// - the student area's videos, when they are kept in a folder on this machine
//   (media.mjs): sent in and played back through signed /media/ addresses,
//   as a stream, never through Astro's 128 KB request limit.
// The rules themselves live in policy.mjs, shared with the middleware.
import compression from 'compression';
import { handleLocalMedia } from './media.mjs';
import { securityHeaders, staticCacheControl } from './policy.mjs';

// Text compresses to a quarter of its size or less; below 1 KB it is not
// worth the CPU. compression.filter skips responses marked no-transform and
// types that are already compressed (images, video, woff2).
const compress = compression({
  threshold: 1024,
  filter: (req, res) => {
    if (String(res.getHeader('Content-Type') ?? '').startsWith('text/event-stream')) return false;
    return compression.filter(req, res);
  },
});

/** Applies the public-file cache policy, but only to successful responses. */
function setStaticCaching(res, cacheControl) {
  const writeHead = res.writeHead;
  res.writeHead = function (status, ...rest) {
    if (status === 200 || status === 206 || status === 304) this.setHeader('Cache-Control', cacheControl);
    return writeHead.call(this, status, ...rest);
  };
}

/**
 * Wraps the adapter's request handler.
 * @param {import('node:http').RequestListener} handler
 * @returns {import('node:http').RequestListener}
 */
export function createListener(handler) {
  return (req, res) => {
    // Railway terminates TLS and forwards plain http with X-Forwarded-Proto.
    const https = req.headers['x-forwarded-proto'] === 'https' || Boolean(req.socket.encrypted);
    for (const [name, value] of Object.entries(securityHeaders(https))) res.setHeader(name, value);

    if ((req.url ?? '').startsWith('/media/')) {
      handleLocalMedia(req, res).catch((err) => {
        console.error('[media] request failed:', err instanceof Error ? err.message : err);
        if (!res.headersSent) res.writeHead(500);
        res.end();
      });
      return;
    }

    const cacheControl = staticCacheControl((req.url ?? '/').split('?')[0]);
    if (cacheControl) setStaticCaching(res, cacheControl);

    compress(req, res, () => handler(req, res));
  };
}
