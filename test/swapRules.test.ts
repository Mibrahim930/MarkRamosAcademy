// The sums behind the tabs of the student area changing the page in place
// (src/lib/studentPages/rules.ts).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { hushed, isNothing, isPage, LIMIT_MS, missingStyles, swapsAfter } from '../src/lib/studentPages/rules';

const answer = { status: 200, type: 'basic', redirected: false, contentType: 'text/html; charset=utf-8' };

test('only a plain page that answers for itself is shown in place', () => {
  assert.equal(isPage(answer), true);
  assert.equal(isPage({ ...answer, contentType: 'TEXT/HTML' }), true);
  // Signed out: the sign-in page must be opened by the browser.
  assert.equal(isPage({ ...answer, redirected: true }), false);
  assert.equal(isPage({ ...answer, status: 0, type: 'opaqueredirect', contentType: null }), false);
  // Another page than asked for, an error, nothing at all, something else.
  for (const status of [201, 204, 206, 304, 404, 429, 500, 503]) assert.equal(isPage({ ...answer, status }), false);
  assert.equal(isPage({ ...answer, type: 'cors' }), false);
  assert.equal(isPage({ ...answer, contentType: 'application/json' }), false);
  assert.equal(isPage({ ...answer, contentType: 'text/html5' }), false);
  assert.equal(isPage({ ...answer, contentType: null }), false);
});

test('an answer that says there is nothing to open is no reason to ask again', () => {
  for (const status of [204, 205]) assert.equal(isNothing(status), true);
  for (const status of [0, 200, 202, 206, 304, 404, 503]) assert.equal(isNothing(status), false);
});

test('a slow answer is waited for, and a dead connection is not', () => {
  // The server itself gives a page up after 5 s, and then the answer needs its way back.
  assert.ok(LIMIT_MS >= 5000 + 2200);
  // The bar shows the open page's tab again after 10 s (bar.ts): by then the browser is at it.
  assert.ok(LIMIT_MS < 10_000);
});

test('?swap=0 turns it off and ?swap=1 on; anything else leaves it as it was', () => {
  assert.equal(swapsAfter('?swap=0', true), false);
  assert.equal(swapsAfter('?show=notes&swap=1', false), true);
  for (const before of [true, false]) for (const search of ['', '?swap', '?swap=', '?swap=2', '?q=swap%3D0']) assert.equal(swapsAfter(search, before), before);
});

test('what is meant for a browser without scripts stays words', () => {
  assert.equal(hushed('<p>a</p><noscript><style>.x { color: red }</style></noscript><p>b</p>'), '<p>a</p><noscript>&lt;style>.x { color: red }&lt;/style></noscript><p>b</p>');
  // Words that were written out already come back as they were.
  assert.equal(hushed('<noscript>A &amp; B</noscript>'), '<noscript>A &amp;amp; B</noscript>');
  // Each by itself, and nothing outside them.
  assert.equal(hushed('<noscript><b></b></noscript><b>&amp;</b><noscript><i></i></noscript>'), '<noscript>&lt;b>&lt;/b></noscript><b>&amp;</b><noscript>&lt;i>&lt;/i></noscript>');
  assert.equal(hushed('<p>no such thing</p>'), '<p>no such thing</p>');
});

test('missing styles come in at the place they have on their own page', () => {
  // Home is open, the library is wanted.
  assert.deepEqual(missingStyles(['base', 'student', 'global', 'bar', 'home'], ['base', 'student', 'card', 'global', 'bar', 'list']), [
    { style: 'card', after: 'student' },
    { style: 'list', after: 'bar' },
  ]);
  // Two in a row: the second comes after the first, which is there by then.
  assert.deepEqual(missingStyles(['a'], ['a', 'b', 'c']), [
    { style: 'b', after: 'a' },
    { style: 'c', after: 'b' },
  ]);
  assert.deepEqual(missingStyles(['a'], ['z', 'a']), [{ style: 'z', after: undefined }]);
  assert.deepEqual(missingStyles(['a', 'b'], ['b', 'a']), []);
});
