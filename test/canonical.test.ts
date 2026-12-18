// Canonical redirects (src/server/canonical.ts).
import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { canonicalRedirect } from '../src/server/canonical';

const origin = 'https://www.markramosacademy.com';
const go = (url: string, opts: { method?: string; enforceHost?: boolean } = {}) =>
  canonicalRedirect(new URL(url), opts.method ?? 'GET', { canonicalOrigin: origin, enforceHost: opts.enforceHost ?? false });

describe('canonicalRedirect', () => {
  test('adds the trailing slash to a page path, keeping the query', () => {
    assert.equal(go('https://www.markramosacademy.com/schedule'), '/schedule/');
    assert.equal(go('https://www.markramosacademy.com/free-week?who=child'), '/free-week/?who=child');
    assert.equal(go('https://www.markramosacademy.com/schedule/'), null);
    assert.equal(go('https://www.markramosacademy.com/'), null);
  });

  test('leaves APIs, files, internal paths and error pages alone', () => {
    for (const path of ['/api/health', '/robots.txt', '/sitemap.xml', '/_image', '/_astro/x.js', '/404']) {
      assert.equal(go(`https://www.markramosacademy.com${path}`), null, path);
    }
  });

  test('only redirects GET and HEAD', () => {
    assert.equal(go('https://www.markramosacademy.com/schedule', { method: 'HEAD' }), '/schedule/');
    assert.equal(go('https://www.markramosacademy.com/schedule', { method: 'POST' }), null);
  });

  test('sends other hosts to the canonical one once indexing is on', () => {
    assert.equal(go('https://markramosacademy.com/schedule/', { enforceHost: true }), `${origin}/schedule/`);
    assert.equal(go('https://web-production.up.railway.app/coaches', { enforceHost: true }), `${origin}/coaches/`);
    assert.equal(go('https://markramosacademy.com/schedule/', { enforceHost: false }), null);
    assert.equal(go('http://localhost:4321/schedule/', { enforceHost: true }), null);
    assert.equal(go('https://markramosacademy.com/api/health', { enforceHost: true }), null);
  });
});
