import type { APIRoute } from 'astro';
import { site } from '../data/site';
import { config } from '../server/config';

// Search engines are kept out entirely until ALLOW_INDEXING=true at launch.
export const GET: APIRoute = () => {
  const body = config.allowIndexing
    ? [
        'User-agent: *',
        'Disallow: /admin',
        'Disallow: /api/',
        'Disallow: /booking/',
        'Disallow: /students',
        '',
        `Sitemap: ${site.url}/sitemap.xml`,
        '',
      ].join('\n')
    : ['User-agent: *', 'Disallow: /', ''].join('\n');

  return new Response(body, {
    headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'public, max-age=3600' },
  });
};
