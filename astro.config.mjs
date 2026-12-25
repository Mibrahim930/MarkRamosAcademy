import { defineConfig } from 'astro/config';
import node from '@astrojs/node';
import tailwindcss from '@tailwindcss/vite';
import { handleLocalMedia } from './src/server/media.mjs';
import { MAX_REQUEST_BODY_BYTES } from './src/server/policy.mjs';

// Pages render on the server so staff edits (schedule, announcement) appear
// without a redeploy. On Railway, `npm start` runs server.mjs, which adds
// compression and static-file headers in front of the adapter's handler.
// The sitemap and robots.txt are server routes (src/pages/sitemap.xml.ts,
// src/pages/robots.txt.ts) so they follow ALLOW_INDEXING at runtime.
export default defineConfig({
  site: 'https://www.markramosacademy.com',
  output: 'server',
  // bodySizeLimit: the adapter's default is 1 GiB per request body, read into
  // memory; this also covers bodies sent without a declared length.
  adapter: node({ mode: 'standalone', bodySizeLimit: MAX_REQUEST_BODY_BYTES }),
  // Astro 7's default ('jsx') drops the space where a line of text wraps onto
  // a link or expression ("Call<a>…"). HTML rules keep what the browser would show.
  compressHTML: true,
  // Listen on all interfaces. Railway routes traffic to the container from
  // outside, so the default (localhost only) would fail its health check.
  server: { host: true },
  // trailingSlash stays at its default ('ignore'): src/middleware.ts redirects
  // page addresses to their slash form (src/server/canonical.ts). 'always'
  // would also redirect the /api/* routes that scripts and Railway call.
  trailingSlash: 'ignore',
  // Hosts the site answers on. Behind Railway's proxy the real host arrives in
  // forwarded headers, which Astro only trusts for hosts listed here; without
  // this, form posts (staff sign-in, cancelling a booking) are rejected as
  // cross-site.
  security: {
    allowedDomains: [
      { hostname: 'markramosacademy.com', protocol: 'https' },
      { hostname: 'www.markramosacademy.com', protocol: 'https' },
      { hostname: '**.up.railway.app', protocol: 'https' },
      { hostname: 'localhost' },
      { hostname: '127.0.0.1' },
    ],
  },
  // Addresses from the old Wix site, so existing links and search results keep working.
  redirects: {
    '/our-schedule': '/schedule/',
    '/plans-pricing': '/free-week/',
    // The visitors' page was folded into the free week page (owner, 2026-12-10).
    '/drop-in': '/free-week/#visiting',
    // Other addresses the old Wix site answered on or linked to (checked
    // 2026-12-18). Its "challenges" and pricing pages were template text.
    '/home': '/',
    '/blank': '/',
    '/about': '/coaches/',
    '/staff': '/coaches/',
    '/book-online': '/free-week/',
    '/pricing': '/free-week/',
    '/challenges': '/programs/',
    '/challenge-page/[...rest]': '/programs/',
    '/account/[...rest]': '/',
  },
  integrations: [
    {
      // `astro dev` only: the student area's videos kept in a folder
      // (VIDEO_DIR). In production server.mjs serves the same addresses.
      name: 'mra-local-media',
      hooks: {
        'astro:server:setup': ({ server }) => {
          server.middlewares.use((req, res, next) => {
            if (!(req.url ?? '').startsWith('/media/')) return next();
            handleLocalMedia(req, res).catch(next);
          });
        },
      },
    },
  ],
  vite: { plugins: [tailwindcss()] },
});
