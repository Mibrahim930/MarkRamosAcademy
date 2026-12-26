// Saving posts and the page for one post (src/server/studentSaves.ts,
// src/pages/api/students/save.ts). Nothing here touches the database: the
// route is only asked for what it must refuse before it gets there.
import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import type { AstroCookies } from 'astro';
import { POST } from '../src/pages/api/students/save';
import { ADMIN_COOKIE, startSession } from '../src/server/auth';
import { fileFor, parseSave, postDateLabel, postFor, stillFor, viewerFor } from '../src/server/studentSaves';

const ID = '3f2b8c1e-4a5d-4e6f-8a9b-0c1d2e3f4a5b';

test('the Save form names a post and says save or remove', () => {
  const parse = (body: string) => parseSave(new URLSearchParams(body));
  assert.deepEqual(parse(`post_id=${ID}&save=1`), { postId: ID, save: true });
  assert.deepEqual(parse(`post_id=${ID}&save=0`), { postId: ID, save: false });
  assert.deepEqual(parse(`post_id=${ID}&save=1&student_id=someone-else`), { postId: ID, save: true }, 'a student in the form is ignored');
  assert.equal(parse(`post_id=${ID}`), null);
  assert.equal(parse(`post_id=${ID}&save=yes`), null);
  assert.equal(parse('post_id=1&save=1'), null);
  assert.equal(parse(''), null);
});

test('a date is given in full, with the year only when it is another one', () => {
  assert.equal(postDateLabel('2026-12-24', '2026-12-25'), 'Yesterday · Thursday, December 24');
  assert.equal(postDateLabel('2026-12-21', '2026-12-25'), 'Monday, December 21');
  assert.equal(postDateLabel('2026-12-25', '2026-12-25'), 'Today · Friday, December 25');
  assert.equal(postDateLabel('2025-12-24', '2026-12-25'), 'Wednesday, December 24, 2025');
  assert.equal(postDateLabel('2027-01-04', '2026-12-25'), 'Monday, January 4, 2027');
});

test('an id that is not a uuid is nothing, without asking the database', async () => {
  assert.equal(await postFor('student', 'nope', '2026-12-25'), null);
  assert.equal(await postFor('staff', "' or 1=1", '2026-12-25'), null);
  assert.equal(await stillFor('staff', '../x', '2026-12-25'), null);
  assert.equal(await fileFor('student', '../x', '2026-12-25'), null);
});

test('a browser signed in as staff looks as staff, whoever else it is signed in as', () => {
  process.env.ADMIN_PASSWORD = 'staff password';
  process.env.SESSION_SECRET = 'test-secret-for-signing';
  try {
    const jar = new Map<string, string>([['mra_student', 'any student session']]);
    const cookies = {
      get: (name: string) => (jar.has(name) ? { value: jar.get(name) } : undefined),
      set: (name: string, value: string) => void jar.set(name, value),
    } as unknown as AstroCookies;
    assert.equal(viewerFor(cookies), 'student');
    startSession(cookies, false);
    assert.equal(viewerFor(cookies), 'staff');
    jar.set(ADMIN_COOKIE, `${Date.now() + 60_000}.${'A'.repeat(43)}`);
    assert.equal(viewerFor(cookies), 'student', 'a forged staff cookie is not staff');
  } finally {
    process.env.ADMIN_PASSWORD = '';
    process.env.SESSION_SECRET = '';
  }
});

describe('the save route refuses', () => {
  const student = { id: ID, name: 'Ana' };
  const send = (options: { origin?: string; student?: object | null; body?: string; json?: boolean }) => {
    const url = new URL('http://site.test/api/students/save');
    const headers: Record<string, string> = { 'content-type': 'application/x-www-form-urlencoded' };
    if (options.origin) headers.origin = options.origin;
    if (options.json) headers.accept = 'application/json';
    const request = new Request(url, { method: 'POST', headers, body: options.body ?? `post_id=${ID}&save=1` });
    // Only the parts of Astro's context that the route reads.
    const context = { request, url, locals: { student: options.student }, redirect: (to: string, status: number) => new Response(null, { status, headers: { location: to } }) };
    return POST(context as unknown as Parameters<typeof POST>[0]) as Promise<Response>;
  };

  test('another site, even with a signed-in student', async () => {
    assert.equal((await send({ student, origin: 'http://evil.test' })).status, 403);
    assert.equal((await send({ student })).status, 403, 'no origin at all');
  });
  test('staff looking around', async () => {
    const res = await send({ student: null, origin: 'http://site.test', json: true });
    assert.equal(res.status, 403);
    assert.deepEqual(await res.json(), { ok: false, error: 'Saving is for students.' });
  });
  test('a request that makes no sense', async () => {
    const nonsense = { student, origin: 'http://site.test', body: 'post_id=x&save=1' };
    assert.equal((await send({ ...nonsense, json: true })).status, 400);
    const long = { ...nonsense, body: `post_id=${ID}&save=1&x=${'a'.repeat(2000)}` };
    assert.equal((await send({ ...long, json: true })).status, 413);
    // A plain form is never left on a page of bare text.
    for (const request of [nonsense, long]) {
      const res = await send(request);
      assert.equal(res.status, 303);
      assert.equal(res.headers.get('location'), '/students/saved/');
    }
  });
  test('a plain form goes back to the post when the change could not be made', async (t) => {
    t.mock.method(console, 'error', () => {}); // no database here: the route logs it
    const res = await send({ student, origin: 'http://site.test' });
    assert.equal(res.status, 303);
    assert.equal(res.headers.get('location'), `/students/post/${ID}/?not-changed`);
    assert.equal((await send({ student, origin: 'http://site.test', json: true })).status, 500);
  });
});
