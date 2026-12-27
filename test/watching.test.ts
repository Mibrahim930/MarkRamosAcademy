// How far a student has got in a video (src/lib/watching.ts), and what the
// player may tell the server about it (src/server/studentProgress.ts,
// src/pages/api/students/progress.ts). Nothing here touches the database: the
// route is only asked for what it must refuse before it gets there.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, test } from 'node:test';
import { isAtEnd, isDue, isNews, isPlayed, isWatched, placeShare, placeWords, resumeFrom, resumeLine } from '../src/lib/watching';
import { POST } from '../src/pages/api/students/progress';
import { parseProgress } from '../src/server/studentProgress';

const ID = '3f2b8c1e-4a5d-4e6f-8a9b-0c1d2e3f4a5b';
const VIDEO = '9a2b8c1e-4a5d-4e6f-8a9b-0c1d2e3f4a5c';

describe('watched', () => {
  test('a video counts as watched from nine tenths of its length', () => {
    assert.equal(isWatched(53, 60), false);
    assert.equal(isWatched(54, 60), true);
    assert.equal(isWatched(60, 60), true);
    assert.equal(isWatched(305, 340), false);
    assert.equal(isWatched(306, 340), true, '5:06 of 5:40');
  });
  test('and never with more than a minute to go', () => {
    assert.equal(isWatched(27 * 60, 30 * 60), false, 'three minutes of a class are left');
    assert.equal(isWatched(29 * 60 - 1, 30 * 60), false);
    assert.equal(isWatched(29 * 60, 30 * 60), true);
  });
  test('a length that is not known yet is not an end', () => {
    assert.equal(isAtEnd({ at: 0, length: 0 }), false);
    assert.equal(isAtEnd({ at: 5, length: NaN }), false);
  });
  test('a moment that was only jumped to was not played', () => {
    assert.equal(isPlayed(58, 58), false);
    assert.equal(isPlayed(58, 58.4), false);
    assert.equal(isPlayed(58, 59), true);
    assert.equal(isPlayed(0, 12), true);
    assert.equal(isPlayed(40, 12), false, 'back, and not on again yet');
  });
});

describe('where a video opens', () => {
  test('where it was left', () => {
    assert.equal(resumeFrom({ at: 130, length: 340 }), 130);
    assert.equal(resumeFrom({ at: 5, length: 60 }), 5);
    assert.equal(resumeFrom({ at: 53.9, length: 60 }), 53.9);
  });
  test('from its start when it was hardly begun, never played, or seen to its end', () => {
    assert.equal(resumeFrom({ at: 4.9, length: 60 }), null);
    assert.equal(resumeFrom(null), null);
    assert.equal(resumeFrom({ at: 60, length: 60 }), null);
    assert.equal(resumeFrom({ at: 55, length: 60 }), null);
    assert.equal(resumeFrom({ at: 5, length: 5.2 }), null, 'a very short one');
  });
  test('it says so, with the speed when it is not the normal one', () => {
    assert.equal(resumeLine(130.7, null), 'You left off at 2:10.');
    assert.equal(resumeLine(130, 1), 'You left off at 2:10.');
    assert.equal(resumeLine(130, 0.5), 'You left off at 2:10, at half speed.');
    assert.equal(resumeLine(130, 0.75), 'You left off at 2:10, at 0.75 times normal speed.');
  });
  test('and the cards say how far that is', () => {
    assert.equal(placeWords({ at: 130, length: 340.4 }), '2:10 of 5:40');
    assert.equal(placeShare({ at: 85, length: 340 }), 0.25);
    assert.equal(placeShare({ at: 400, length: 340 }), 1);
    assert.equal(placeShare({ at: 1, length: 0 }), 0);
  });
});

describe('when the player tells the server', () => {
  test('six seconds after play began, when it counts as started, then every ten', () => {
    assert.equal(isDue(5999, false), false);
    assert.equal(isDue(6000, false), true);
    assert.equal(isDue(9999, true), false);
    assert.equal(isDue(10_000, true), true);
  });
  test('and only what has changed', () => {
    const told = { at: 30, furthest: 40, speed: 1 };
    assert.equal(isNews(undefined, told), true);
    assert.equal(isNews(told, { ...told }), false);
    assert.equal(isNews(told, { ...told, at: 30.9 }), false);
    assert.equal(isNews(told, { ...told, at: 31 }), true);
    assert.equal(isNews(told, { ...told, at: 12 }), true, 'back is a move too');
    assert.equal(isNews(told, { ...told, furthest: 41 }), true);
    assert.equal(isNews(told, { ...told, speed: 0.5 }), true);
  });
});

describe('what the player sends', () => {
  const parse = (fields: Record<string, string>) => parseProgress(new URLSearchParams({ post_id: ID, ...fields }));
  const whole = { video_id: VIDEO, length: '340.4', at: '130.25', furthest: '200', speed: '0.5' };
  const played = { videoId: VIDEO, length: 340.4, at: 130.25, furthest: 200, speed: 0.5 };

  test('a page that was opened is the post alone', () => {
    assert.deepEqual(parse({}), { postId: ID, played: null });
    assert.equal(parseProgress(new URLSearchParams({ post_id: 'x' })), null);
    assert.equal(parseProgress(new URLSearchParams()), null);
  });
  test('a video that was played comes with its place, the furthest moment and the speed', () => {
    assert.deepEqual(parse(whole), { postId: ID, played });
    assert.deepEqual(parse({ ...whole, student_id: 'someone-else' }), { postId: ID, played }, 'a student in the form is ignored');
    const { speed: _, ...home } = whole;
    assert.deepEqual(parse(home), { postId: ID, played: { ...played, speed: null } }, 'the home page has no speeds');
  });
  test('a moment past the end is the end', () => {
    assert.deepEqual(parse({ ...whole, at: '340.41', furthest: '99999' }), { postId: ID, played: { ...played, at: 340.4, furthest: 340.4 } });
  });
  test('anything that is not a time, a length or a speed is refused', () => {
    for (const wrong of ['', ' 1', '-1', 'NaN', 'Infinity', '1e9', '1.', '.5', '0x10', '1234567', '1;drop']) {
      for (const field of ['at', 'furthest', 'length', 'speed']) {
        assert.equal(parse({ ...whole, [field]: wrong }), null, `${field}=${JSON.stringify(wrong)}`);
      }
    }
    assert.equal(parse({ ...whole, length: '0' }), null);
    assert.equal(parse({ ...whole, length: '86401' }), null);
    assert.equal(parse({ ...whole, speed: '0' }), null);
    assert.equal(parse({ ...whole, speed: '17' }), null);
    assert.equal(parse({ ...whole, video_id: 'x' }), null);
    assert.equal(parse({ video_id: VIDEO }), null);
  });
});

describe('the progress route refuses', () => {
  const student = { id: ID, name: 'Ana' };
  const send = (options: { origin?: string; student?: object | null; body?: string }) => {
    const url = new URL('http://site.test/api/students/progress');
    const headers: Record<string, string> = { 'content-type': 'application/x-www-form-urlencoded' };
    if (options.origin) headers.origin = options.origin;
    const request = new Request(url, { method: 'POST', headers, body: options.body ?? `post_id=${ID}` });
    const context = { request, url, locals: { student: options.student } };
    return POST(context as unknown as Parameters<typeof POST>[0]) as Promise<Response>;
  };
  const origin = 'http://site.test';

  test('another site, even with a signed-in student', async () => {
    assert.equal((await send({ student, origin: 'http://evil.test' })).status, 403);
    assert.equal((await send({ student })).status, 403, 'no origin at all');
  });
  test('staff looking around, and the visitor of an open preview', async () => {
    const res = await send({ student: null, origin });
    assert.equal(res.status, 403);
    assert.deepEqual(await res.json(), { ok: false, error: 'Only a student has a place to keep.' });
  });
  test('a request that makes no sense, or is far too long', async () => {
    assert.equal((await send({ student, origin, body: 'post_id=x' })).status, 400);
    assert.equal((await send({ student, origin, body: `post_id=${ID}&video_id=${VIDEO}&at=x&length=1&furthest=1` })).status, 400);
    assert.equal((await send({ student, origin, body: `post_id=${ID}&x=${'a'.repeat(2000)}` })).status, 413);
  });
  test('more than sixty in a minute from one student, and nobody else for it', async (t) => {
    t.mock.method(console, 'error', () => {}); // no database here: the route logs it
    const wild = { id: 'wild' };
    const codes: number[] = [];
    for (let i = 0; i < 61; i++) codes.push((await send({ student: wild, origin, body: 'nonsense' })).status);
    assert.ok(codes.slice(0, 60).every((code) => code === 400));
    assert.equal(codes[60], 429);
    assert.equal((await send({ student: { id: 'calm' }, origin })).status, 500);
  });
});

test('what is kept goes with the student and with the post', () => {
  const db = readFileSync(new URL('../src/server/db.ts', import.meta.url), 'utf8');
  const table = /create table if not exists student_progress \(([\s\S]*?)\n\);/.exec(db)?.[1] ?? '';
  assert.match(table, /student_id uuid not null references students\(id\) on delete cascade/);
  assert.match(table, /post_id uuid not null references student_posts\(id\) on delete cascade/);
});
