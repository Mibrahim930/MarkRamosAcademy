import { defineConfig } from 'astro/config';
import node from '@astrojs/node';
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';

// Pages are prerendered to static HTML; the Node adapter is here so the
// phase 2 booking endpoints can run on the same Railway service.
export default defineConfig({
  site: 'https://www.markramosacademy.com',
  adapter: node({ mode: 'standalone' }),
  integrations: [sitemap()],
  vite: { plugins: [tailwindcss()] },
});
