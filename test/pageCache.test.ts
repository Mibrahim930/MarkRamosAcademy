// The short-lived cache of the public pages (src/server/pageCache.ts): which
// requests may be answered from it, which answers may be kept, that a crowd
// asking for one page at once has it made once, and that it lets go again.
import assert from 'node:assert/strict';
import { beforeEach, describe, test } from 'node:test';
import { cacheablePage, cachedPage, clearPageCache, keepablePage, PAGE_CACHE_ENTRIES, PAGE_CACHE_MS, pageCacheSize } from '../src/server/pageCache';

const get = (path: string, headers: Record<string, string> = {}, method = 'GET') => {
  const url = new URL(path, 'https://example.test');
  return [new Request(url, { method, headers }), url] as const;
};
const page = (body = '<p>hello</p>', init: ResponseInit = {}) =>
  new Response(body, { status: 200, headers: { 'content-type': 'text/html; charset=utf-8' }, ...init });

beforeEach(clearPageCache);

describe('which requests may be answered from the cache', () => {
  test('a visitor with no cookies asking for a public page', () => {
    assert.ok(cacheablePage(...get('/')));
    assert.ok(cacheablePage(...get('/schedule/')));
    assert.ok(cacheablePage(...get('/programs/kids/')));
  });

  test('never the staff area, the student area, a booking or an API', () => {
    for (const path of ['/admin/', '/admin/login/', '/students/', '/students/login/', '/booking/abc/', '/api/health/', '/api/slots/']) {
      assert.ok(!cacheablePage(...get(path)), path);
    }
  });

  test("never a file or one of the site's own addresses", () => {
    for (const path of ['/_image', '/_astro/x.css', '/favicon.svg', '/robots.txt', '/video/mra-reel.v4.mp4']) {
      assert.ok(!cacheablePage(...get(path)), path);
    }
  });

  test('never with a cookie: the menu says "Students" to whoever is signed in, and comment mode has one', () => {
    assert.ok(!cacheablePage(...get('/', { cookie: 'mra_student=abc' })));
    assert.ok(!cacheablePage(...get('/', { cookie: 'anything=1' })));
    assert.ok(!cacheablePage(...get('/', { authorization: 'Bearer x' })));
  });

  test('never with a query: those switch things on (?intro=0, ?review=..., ?lineage=teaser)', () => {
    assert.ok(!cacheablePage(...get('/?intro=0')));
    assert.ok(!cacheablePage(...get('/schedule/?program=kids')));
  });

  test('only GET', () => {
    assert.ok(!cacheablePage(...get('/', {}, 'HEAD')));
    assert.ok(!cacheablePage(...get('/', {}, 'POST')));
  });
});

describe('which answers may be kept', () => {
  test('a whole page of HTML that sets no cookie', () => {
    assert.ok(keepablePage(page()));
  });

  test('nothing else', () => {
    assert.ok(!keepablePage(page('', { status: 404 })));
    assert.ok(!keepablePage(page('', { status: 500 })));
    assert.ok(!keepablePage(new Response(null, { status: 302, headers: { location: '/' } })));
    assert.ok(!keepablePage(new Response('{}', { headers: { 'content-type': 'application/json' } })));
    const withCookie = page();
    withCookie.headers.append('set-cookie', 'a=1');
    assert.ok(!keepablePage(withCookie));
    const forbidden = page();
    forbidden.headers.set('cache-control', 'no-store');
    assert.ok(!keepablePage(forbidden));
  });
});

describe('the cache', () => {
  test('a crowd asking for one page at once has it made once, and each gets the whole page', async () => {
    let made = 0;
    const render = async () => {
      made += 1;
      await new Promise((resolve) => setTimeout(resolve, 20));
      return page('<p>home</p>');
    };
    const answers = await Promise.all(Array.from({ length: 50 }, () => cachedPage('/', render)));
    assert.equal(made, 1);
    for (const one of answers) {
      assert.equal(one.status, 200);
      assert.equal(one.headers.get('content-type'), 'text/html; charset=utf-8');
      assert.equal(await one.text(), '<p>home</p>');
    }
  });

  test('is used until it is PAGE_CACHE_MS old, then the page is made again', async () => {
    let made = 0;
    const render = async () => page(`<p>${++made}</p>`);
    assert.equal(await (await cachedPage('/', render, 1000)).text(), '<p>1</p>');
    assert.equal(await (await cachedPage('/', render, 1000 + PAGE_CACHE_MS - 1)).text(), '<p>1</p>');
    assert.equal(await (await cachedPage('/', render, 1000 + PAGE_CACHE_MS)).text(), '<p>2</p>');
    assert.equal(made, 2);
  });

  test('says whether an answer came from it', async () => {
    const render = async () => page();
    assert.equal((await cachedPage('/', render)).headers.get('x-page-cache'), 'miss');
    assert.equal((await cachedPage('/', render)).headers.get('x-page-cache'), 'hit');
  });

  test('keeps each page apart', async () => {
    assert.equal(await (await cachedPage('/a/', async () => page('a'))).text(), 'a');
    assert.equal(await (await cachedPage('/b/', async () => page('b'))).text(), 'b');
    assert.equal(await (await cachedPage('/a/', async () => page('never'))).text(), 'a');
  });

  test('an answer that may not be kept is passed on and not kept', async () => {
    let made = 0;
    const render = async () => page(`<p>${++made}</p>`, { status: 500 });
    const first = await cachedPage('/', render);
    assert.equal(first.status, 500);
    assert.equal(await first.text(), '<p>1</p>');
    assert.equal(await (await cachedPage('/', render)).text(), '<p>2</p>');
    assert.equal(pageCacheSize(), 0);
  });

  test('a page that fails to be made fails for whoever asked, and is tried again next time', async () => {
    await assert.rejects(cachedPage('/', async () => { throw new Error('boom'); }), /boom/);
    assert.equal(await (await cachedPage('/', async () => page('ok'))).text(), 'ok');
  });

  test('a page that breaks half way down fails with its own error, and is not kept', async () => {
    const broken = () =>
      Promise.resolve(
        new Response(
          new ReadableStream({
            start(controller) {
              controller.enqueue(new TextEncoder().encode('<p>half'));
              controller.error(new Error('broke half way'));
            },
          }),
          { status: 200, headers: { 'content-type': 'text/html' } },
        ),
      );
    await assert.rejects(cachedPage('/', broken), /broke half way/);
    assert.equal(pageCacheSize(), 0);
    assert.equal(await (await cachedPage('/', async () => page('ok'))).text(), 'ok');
  });

  test('a flood of pages that are not kept does not push the kept ones out', async () => {
    await cachedPage('/', async () => page('home'));
    for (let i = 0; i < PAGE_CACHE_ENTRIES * 2; i++) await cachedPage(`/nope${i}/`, async () => page('', { status: 404 }));
    assert.equal((await cachedPage('/', async () => page('again'))).headers.get('x-page-cache'), 'hit');
    assert.equal(pageCacheSize(), 1);
  });

  test('is emptied when staff change something', async () => {
    let made = 0;
    const render = async () => page(`<p>${++made}</p>`);
    await cachedPage('/', render);
    clearPageCache();
    assert.equal(await (await cachedPage('/', render)).text(), '<p>2</p>');
  });

  test('never holds more than PAGE_CACHE_ENTRIES pages, whatever is asked for', async () => {
    for (let i = 0; i < PAGE_CACHE_ENTRIES + 25; i++) await cachedPage(`/p${i}/`, async () => page(String(i)));
    assert.ok(pageCacheSize() <= PAGE_CACHE_ENTRIES);
    // The newest are the ones still there.
    assert.equal((await cachedPage(`/p${PAGE_CACHE_ENTRIES + 24}/`, async () => page('again'))).headers.get('x-page-cache'), 'hit');
  });
});
