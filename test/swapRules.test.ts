// The sums behind the tabs of the student area changing the page in place
// (src/lib/studentPages/rules.ts).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { AGAIN_MS, fetchesAhead, hasOtherStyles, hushed, isFresh, isNothing, isPage, LIMIT_MS, missingStyles, newest, opensInPlace, stylesIn, swapsAfter } from '../src/lib/studentPages/rules';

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

test('the same tab pressed again asks once more, before the connection is given up and not at a double tap', () => {
  assert.ok(AGAIN_MS > 500 && AGAIN_MS < LIMIT_MS / 2);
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

test('a kept page is shown for a minute, and not after the clock was changed', () => {
  assert.equal(isFresh(0), true);
  assert.equal(isFresh(59_999), true);
  assert.equal(isFresh(60_000), false);
  assert.equal(isFresh(-1), false);
});

test('pages are fetched ahead only for a student who is there, on a connection that costs nothing', () => {
  const now = { sinceOpened: 300, hidden: false, saveData: false, connection: '4g' };
  assert.equal(fetchesAhead(now), true);
  // Safari does not say what the connection is.
  assert.equal(fetchesAhead({ ...now, connection: undefined }), true);
  assert.equal(fetchesAhead({ ...now, connection: '3g' }), true);
  for (const connection of ['2g', 'slow-2g']) assert.equal(fetchesAhead({ ...now, connection }), false);
  assert.equal(fetchesAhead({ ...now, saveData: true }), false);
  assert.equal(fetchesAhead({ ...now, hidden: true }), false);
  // A phone that wakes: asking the server for a page then could write down a visit
  // nobody made, and "new since your last visit" would forget what came in between.
  assert.equal(fetchesAhead({ ...now, sinceOpened: 5 * 3600_000 }), false);
  assert.equal(fetchesAhead({ ...now, sinceOpened: 10 * 60_000 }), false);
  assert.equal(fetchesAhead({ ...now, sinceOpened: -1 }), false);
});

test('the stylesheets of a page are read from its head alone', () => {
  const html = '<head><link rel="preload" href="/f.woff2" as="font"><link rel="stylesheet" href="/_astro/a.css"><link href="/_astro/b.css" rel="stylesheet"></head><body><link rel="stylesheet" href="/c.css"></body>';
  assert.deepEqual(stylesIn(html), ['/_astro/a.css', '/_astro/b.css']);
  assert.deepEqual(stylesIn('not signed in'), []);
});

test('a style sheet that has changed is a new version of the site; one that is not here yet is not', () => {
  const here = ['/_astro/Base.DlcL17yn.css', '/_astro/Student.CbOZc3fO.css', '.a{color:red}', '/_astro/index.CxeJHxvK.css'];
  assert.equal(hasOtherStyles(here, here), false);
  // The library brings its own, and has none of the home page's.
  assert.equal(hasOtherStyles(here, ['/_astro/Base.DlcL17yn.css', '/_astro/Student.CbOZc3fO.css', '/_astro/_section_.DNhGAHa4.css', '.b{color:blue}']), false);
  assert.equal(hasOtherStyles(here, ['/_astro/Base.DlcL17yn.css', '/_astro/Student.B-9_xQ2z.css']), true);
  // "Student" and "StudentBar" are two files.
  assert.equal(hasOtherStyles(here, ['/_astro/StudentBar.BSjzr-pq.css']), false);
  assert.equal(hasOtherStyles([], here), false);
});

test('a link opens in place only if it is another page of the student area, in this window', () => {
  const at = (href: string, target = '', download = false) => {
    const { origin, pathname, search, hash } = new URL(href, 'https://academy.test/students/');
    return opensInPlace({ origin, pathname, search, hash, target }, download, 'https://academy.test');
  };
  for (const href of ['/students/', '/students/post/1b2c/', '/students/library/?page=2&q=review', '/students/saved/?show=notes']) assert.equal(at(href), true, href);
  assert.equal(at('/students/library/', '_self'), true);
  for (const href of ['/', '/schedule/', '/admin/student-posts/', '/studentsx/', '/students', 'https://other.test/students/', '/students/login/', '/students/login', '/students/welcome/abc/', '/students/post/1/#your-notes', '/students/?swap=0', '/students/library/?q=a&review=key']) assert.equal(at(href), false, href);
  assert.equal(at('/students/', '_blank'), false);
  assert.equal(at('/students/', '', true), false);
});

test('how far down the reader was is known for the newest places only', () => {
  assert.deepEqual(newest({}, 'a', 5, 3), { a: 5 });
  assert.deepEqual(Object.keys(newest({ a: 1, b: 2, c: 3 }, 'd', 4, 3)), ['b', 'c', 'd']);
  // A place that is left again is the newest again.
  assert.deepEqual(Object.entries(newest({ a: 1, b: 2, c: 3 }, 'a', 9.5, 3)), [['b', 2], ['c', 3], ['a', 9.5]]);
});
