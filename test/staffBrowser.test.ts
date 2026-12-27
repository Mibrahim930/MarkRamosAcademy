// The browser an upload belongs to (src/server/staffBrowser.ts). Nothing here touches the database.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import type { AstroCookies } from 'astro';
import { BROWSER_COOKIE, browserOf, knownBrowser } from '../src/server/staffBrowser';
import { isUuid } from '../src/server/students';

function jar(start: Record<string, string> = {}) {
  const values = new Map(Object.entries(start));
  const options: Record<string, unknown>[] = [];
  const cookies = {
    get: (name: string) => (values.has(name) ? { value: values.get(name) } : undefined),
    set: (name: string, value: string, how: Record<string, unknown>) => {
      values.set(name, value);
      options.push(how);
    },
  } as unknown as AstroCookies;
  return { cookies, options };
}

test('a browser gets an id of its own and keeps it', () => {
  const { cookies, options } = jar();
  assert.equal(browserOf(cookies), null);
  const id = knownBrowser(cookies, true);
  assert.ok(isUuid(id));
  assert.equal(knownBrowser(cookies, true), id);
  assert.equal(browserOf(cookies), id);
  assert.notEqual(knownBrowser(jar().cookies, true), id, 'another browser is another one');
  // Kept for as long as browsers allow, and never shown to a script or another site.
  assert.deepEqual(options[1], { httpOnly: true, sameSite: 'strict', secure: true, path: '/', maxAge: 400 * 24 * 60 * 60 });
});

test('anything else in the cookie is no id', () => {
  for (const value of ['', 'x', "' or 1=1", '3f2b8c1e']) {
    const { cookies } = jar({ [BROWSER_COOKIE]: value });
    assert.equal(browserOf(cookies), null, value);
    assert.ok(isUuid(knownBrowser(cookies, false)));
  }
});

test('whatever staff can press to discard a video asks who sent it', () => {
  for (const page of ['../src/pages/admin/student-posts.astro', '../src/pages/api/admin/videos/[id]/index.ts']) {
    const code = readFileSync(new URL(page, import.meta.url), 'utf8');
    assert.match(code, /discardOwnVideo\(/, page);
    assert.doesNotMatch(code, /discardVideo\(/, page);
  }
});
