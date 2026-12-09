import { defineConfig } from 'astro/config';
import node from '@astrojs/node';
import tailwindcss from '@tailwindcss/vite';

// Pages render on the server so staff edits (schedule, announcement) appear
// without a redeploy. The standalone Node server runs on Railway.
// The sitemap and robots.txt are server routes (src/pages/sitemap.xml.ts,
// src/pages/robots.txt.ts) so they follow ALLOW_INDEXING at runtime.
export default defineConfig({
  site: 'https://www.markramosacademy.com',
  output: 'server',
  adapter: node({ mode: 'standalone' }),
  // Astro 7's default ('jsx') drops the space where a line of text wraps onto
  // a link or expression ("Call<a>…"). HTML rules keep what the browser would show.
  compressHTML: true,
  // Listen on all interfaces. Railway routes traffic to the container from
  // outside, so the default (localhost only) would fail its health check.
  server: { host: true },
  // Addresses from the old Wix site, so existing links and search results keep working.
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
  redirects: {
    '/our-schedule': '/schedule/',
    '/plans-pricing': '/free-week/',
  },
  vite: { plugins: [tailwindcss()] },
});
