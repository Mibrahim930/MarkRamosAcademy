// How far a student has got in a video (src/lib/watching.ts), and what the
// player may tell the server about it (src/server/studentProgress.ts,
// src/pages/api/students/progress.ts). Nothing here touches the database: the
// route is only asked for what it must refuse before it gets there.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, test } from 'node:test';
import {
  addPlayed,
  countPlayed,
  isAtEnd,
  isDue,
  isFinished,
  isInVideo,
  isNews,
  isPlace,
  isPlayed,
  isWatched,
  NO_PARTS,
  PARTS,
  placeShare,
  placeWords,
  resumeFrom,
  resumeLine,
  WATCHED_PARTS,
  watchesOn,
} from '../src/lib/watching';
import { POST } from '../src/pages/api/students/progress';
import { parseProgress } from '../src/server/studentProgress';

const ID = '3f2b8c1e-4a5d-4e6f-8a9b-0c1d2e3f4a5b';
const VIDEO = '9a2b8c1e-4a5d-4e6f-8a9b-0c1d2e3f4a5c';

describe('the end of a video', () => {
  test('is its last tenth', () => {
    assert.equal(isAtEnd({ at: 53, length: 60 }), false);
    assert.equal(isAtEnd({ at: 54, length: 60 }), true);
    assert.equal(isAtEnd({ at: 60, length: 60 }), true);
    assert.equal(isAtEnd({ at: 305, length: 340 }), false);
    assert.equal(isAtEnd({ at: 306, length: 340 }), true, '5:06 of 5:40');
  });
  test('and never more than its last minute', () => {
    assert.equal(isAtEnd({ at: 27 * 60, length: 30 * 60 }), false, 'three minutes of a class are left');
    assert.equal(isAtEnd({ at: 29 * 60 - 1, length: 30 * 60 }), false);
    assert.equal(isAtEnd({ at: 29 * 60, length: 30 * 60 }), true);
  });
  test('is not known before the length is', () => {
    assert.equal(isAtEnd({ at: 0, length: 0 }), false);
    assert.equal(isAtEnd({ at: 5, length: NaN }), false);
  });
});

describe('what was played', () => {
  /** Plays as a browser tells of it, a moment every quarter of a second. */
  const play = (parts: string, from: number, to: number, length: number, step = 0.25) => {
    for (let at = from; at < to; at += step) parts = addPlayed(parts, at, Math.min(to, at + step), length);
    return parts;
  };
  const whole = (length: number) => play(NO_PARTS, 0, length, length);

  test('a video that is played through is played in all its parts, a clip as well as a class', () => {
    for (const length of [4, 20, 60, 340.4, 1800]) assert.equal(countPlayed(whole(length)), PARTS, `${length} s`);
    assert.equal(countPlayed(play(NO_PARTS, 0, 1800, 1800, 16)), PARTS, 'at sixteen times the speed');
  });
  test('half of it is half of the parts, and the pieces it comes in make no difference', () => {
    assert.equal(countPlayed(play(NO_PARTS, 0, 30, 60)), 50);
    assert.equal(play(NO_PARTS, 0, 200, 340), addPlayed(NO_PARTS, 0, 200, 340));
    assert.equal(play(play(NO_PARTS, 0, 7.3, 60), 7.3, 40, 60), play(NO_PARTS, 0, 40, 60));
  });
  test('what is played again counts once', () => {
    let parts = play(NO_PARTS, 0, 10, 60);
    for (let i = 0; i < 20; i++) parts = play(parts, 5, 10, 60);
    assert.equal(parts, play(NO_PARTS, 0, 10, 60));
  });
  test('a jump is not played, a look here and there is next to nothing', () => {
    const parts = play(play(NO_PARTS, 60, 68, 340), 322, 323.6, 340);
    assert.ok(countPlayed(parts) <= 4, String(countPlayed(parts)));
  });
  test('nothing, the wrong way round or an unknown length adds nothing', () => {
    for (const [from, to, length] of [[5, 5, 60], [9, 5, 60], [0, 5, NaN], [0, 5, 0], [0, NaN, 60]]) assert.equal(addPlayed(NO_PARTS, from, to, length), NO_PARTS);
    assert.equal(addPlayed(NO_PARTS, 59, 75, 60).length, PARTS);
  });
});

describe('watched', () => {
  const watched = (furthest: number, length: number, played: number) => isWatched({ furthest, length, played });
  test('the end was reached by playing, and most of it was played', () => {
    assert.equal(watched(340, 340, 100), true);
    assert.equal(watched(340, 340, WATCHED_PARTS), true, 'the talk at the beginning was skipped');
    assert.equal(watched(340, 340, WATCHED_PARTS - 1), false);
    assert.equal(watched(323.6, 340, 4), false, 'a second near the end');
    assert.equal(watched(212, 340, 62), false, 'not at the end yet');
  });
  test('in whatever order: the end first, the beginning another day', () => {
    const end = addPlayed(NO_PARTS, 27, 60, 60);
    assert.equal(watched(60, 60, countPlayed(end)), false, 'the first 27 seconds were skipped');
    assert.equal(watched(60, 60, countPlayed(addPlayed(end, 0, 29, 60))), true, 'and seen later');
  });
  test('for a clip of twenty seconds and for a class of half an hour', () => {
    const played = (seconds: number, length: number) => countPlayed(addPlayed(NO_PARTS, 0, seconds, length));
    assert.equal(watched(18, 20, played(18, 20)), true);
    assert.equal(watched(17, 20, played(17, 20)), false);
    assert.equal(watched(20, 20, played(11, 20)), false, 'eleven seconds of it, then the end');
    assert.equal(watched(29 * 60, 30 * 60, played(29 * 60, 30 * 60)), true);
    assert.equal(watched(27 * 60, 30 * 60, played(27 * 60, 30 * 60)), false, 'three minutes to go');
    assert.equal(watched(30 * 60, 30 * 60, played(15 * 60, 30 * 60)), false, 'half of the class');
  });
  test('a moment that was only jumped to was not played', () => {
    assert.equal(isPlayed({ from: 58, to: 58 }), false);
    assert.equal(isPlayed({ from: 58, to: 58.4 }), false);
    assert.equal(isPlayed({ from: 58, to: 59 }), true);
  });
});

describe('whether the student is where the video is', () => {
  test('anywhere they play or jump to', () => {
    assert.equal(isPlace({ from: 0, to: 0.5 }, 340), true);
    assert.equal(isPlace({ from: 200, to: 200 }, 340), true);
    assert.equal(isPlace({ from: 300, to: 340 }, 340), true, 'played into the end');
  });
  test('but not for a look at the end', () => {
    assert.equal(isPlace({ from: 322, to: 322 }, 340), false);
    assert.equal(isPlace({ from: 322, to: 323.6 }, 340), false);
    assert.equal(isPlace({ from: 322, to: 327 }, 340), true, 'they stay there');
    assert.equal(isPlace({ from: 19, to: 20 }, 20), false);
  });
});

describe('looking something up', () => {
  const on = (from: number, to: number, left: number | null, length = 340) => watchesOn({ from, to }, length, left);
  test('a few seconds at a moment from a note do not move the place', () => {
    assert.equal(on(325, 328, 121), false);
    assert.equal(on(12, 15, 30, 60), false);
    assert.equal(on(12, 12, 121), false);
    assert.equal(on(325, 340, 121), false, 'nor do the last fifteen');
  });
  test('watching on from there does', () => {
    assert.equal(on(12, 41.9, 121), false);
    assert.equal(on(12, 42, 121), true, 'half a minute');
    assert.equal(on(200, 230, null), true);
    assert.equal(on(4, 14, null, 20), true, 'half of a short clip');
    assert.equal(on(4, 13, null, 20), false);
  });
  test('seen to its very end from there, it is finished, though the place stays', () => {
    assert.equal(isFinished({ from: 46, to: 60 }, 60), true);
    assert.equal(isFinished({ from: 325, to: 339.7 }, 340), true, 'some browsers stop a hair before the end');
    assert.equal(isFinished({ from: 325, to: 338 }, 340), false);
    assert.equal(isFinished({ from: 59.5, to: 60 }, 60), false, 'only jumped to');
    assert.equal(on(325, 340, 121), false);
  });
  test('and so does playing past the place itself, but not a jump beyond it', () => {
    assert.equal(on(115, 121, 121), true);
    assert.equal(on(115, 120, 121), false);
    assert.equal(on(130, 135, 121), false);
  });
  test('a moment the video does not have is no moment of it', () => {
    assert.equal(isInVideo(390, 60), false, 'class at 6:30');
    assert.equal(isInVideo(60, 60), false, 'as in the notes (noteTimes.ts)');
    assert.equal(isInVideo(59, 60), true);
    assert.equal(isInVideo(390, undefined), true, 'nobody knows yet');
    assert.equal(isInVideo(null, 60), false);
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
    const parts = addPlayed(NO_PARTS, 0, 30, 60);
    const told = { at: 30, speed: 1, parts, furthest: 30 };
    const news = (now: object) => isNews(told, { ...told, ...now }, 60);
    assert.equal(isNews(undefined, told, 60), true);
    assert.equal(news({}), false);
    assert.equal(news({ at: 30.9 }), false);
    assert.equal(news({ at: 31 }), true);
    assert.equal(news({ at: 12 }), true, 'back is a move too');
    assert.equal(news({ speed: 0.5 }), true);
    assert.equal(news({ parts: addPlayed(parts, 30, 33, 60) }), true);
    assert.equal(news({ furthest: 60 }), true, 'the end was reached by playing');
    assert.equal(isNews({ ...told, furthest: 60 }, { ...told, furthest: 60 }, 60), false, 'and that was told');
  });
  test('while only a moment is looked at, neither where it is nor its speed', () => {
    const told = { at: 30, speed: 1, parts: NO_PARTS, furthest: 0 };
    assert.equal(isNews(told, { ...told, at: null, speed: null }, 60), false);
    assert.equal(isNews(undefined, { at: null, speed: null, parts: NO_PARTS, furthest: 0 }, 60), false);
    assert.equal(isNews({ ...told, at: null, speed: null }, told, 60), true, 'now they are there');
  });
});

describe('what the player sends', () => {
  const parse = (fields: Record<string, string>) => parseProgress(new URLSearchParams({ post_id: ID, ...fields }));
  const parts = addPlayed(NO_PARTS, 0, 200, 340.4);
  const whole = { video_id: VIDEO, length: '340.4', at: '130.25', furthest: '200', speed: '0.5', parts };
  const played = { videoId: VIDEO, length: 340.4, at: 130.25, furthest: 200, speed: 0.5, parts };

  test('a page that was opened is the post alone', () => {
    assert.deepEqual(parse({}), { postIds: [ID], played: null });
    assert.equal(parseProgress(new URLSearchParams({ post_id: 'x' })), null);
    assert.equal(parseProgress(new URLSearchParams()), null);
  });
  test('announcements that were seen in their list are the posts of a page of it', () => {
    const list = (n: number, more: [string, string][] = []) => parseProgress(new URLSearchParams([...Array.from({ length: n }, () => ['post_id', ID]), ...more]));
    assert.equal(list(12)?.postIds.length, 12);
    assert.equal(list(21), null);
    assert.equal(list(2, [['post_id', "' or 1=1"]]), null);
    assert.equal(list(2, Object.entries(whole)), null, 'one video, one post');
  });
  test('a video that was played comes with its place, the furthest moment and the speed', () => {
    assert.deepEqual(parse(whole), { postIds: [ID], played });
    assert.deepEqual(parse({ ...whole, student_id: 'someone-else' }), { postIds: [ID], played }, 'a student in the form is ignored');
    const { speed: _, ...home } = whole;
    assert.deepEqual(parse(home), { postIds: [ID], played: { ...played, speed: null } }, 'the home page has no speeds');
  });
  test('without the place when a moment was only looked at', () => {
    const { speed: _, at: __, ...look } = whole;
    assert.deepEqual(parse(look), { postIds: [ID], played: { ...played, at: null, speed: null } });
  });
  test('from a page that was open before the site knew of parts: none', () => {
    const { parts: _, ...old } = whole;
    assert.deepEqual(parse(old), { postIds: [ID], played: { ...played, parts: NO_PARTS } });
  });
  test('a moment past the end is the end', () => {
    assert.deepEqual(parse({ ...whole, at: '340.41', furthest: '99999' }), { postIds: [ID], played: { ...played, at: 340.4, furthest: 340.4 } });
  });
  test('anything that is not a time, a length or a speed is refused', () => {
    for (const wrong of ['', ' 1', '-1', 'NaN', 'Infinity', '1e9', '1.', '.5', '0x10', '1234567', '1;drop']) {
      for (const field of ['at', 'furthest', 'length', 'speed']) {
        assert.equal(parse({ ...whole, [field]: wrong }), null, `${field}=${JSON.stringify(wrong)}`);
      }
    }
    for (const wrong of ['', '1', parts.slice(1), `${parts}0`, parts.replace('1', '2')]) assert.equal(parse({ ...whole, parts: wrong }), null);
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
