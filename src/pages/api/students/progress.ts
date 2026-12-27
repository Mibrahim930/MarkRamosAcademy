// What the player tells about a video being watched, and a page that was opened
// after it had been fetched ahead (src/lib/studentPages/watching.ts). It
// keeps the student's own place and marks, and is only ever asked by a script.
// The middleware has checked the sign-in; staff looking around and visitors of
// an open preview have no place to keep.
import type { APIRoute } from 'astro';
import { isSameOrigin } from '../../../server/auth';
import { fail, json, readText } from '../../../server/http';
import { RateLimiter } from '../../../server/ratelimit';
import { markOpened, parseProgress, savePlace } from '../../../server/studentProgress';
import { academyParts } from '../../../server/time';

// A player tells six times a minute, and once more for a pause or a jump: this
// is room for a phone and a laptop at once, and an end to a script gone wild.
const perStudent = new RateLimiter(60, 60 * 1000);

export const POST: APIRoute = async ({ request, url, locals }) => {
  if (!isSameOrigin(request, url)) return fail(403, 'Cross-site request refused');
  const student = locals.student;
  if (!student) return fail(403, 'Only a student has a place to keep.');
  const now = Date.now();
  const wait = perStudent.retryAfter(student.id, now);
  if (wait) return fail(429, 'Too many at once.', undefined, { 'Retry-After': String(wait) });
  perStudent.record(student.id, now);

  const text = await readText(request, 1024);
  if (text instanceof Response) return text;
  const input = parseProgress(new URLSearchParams(text));
  if (!input) return fail(400, 'That request was not understood.');

  const { postId, played } = input;
  const today = academyParts().date;
  try {
    const kept = await (played ? savePlace(student.id, postId, played, today) : markOpened(student.id, postId, today));
    return kept ? json(200, { ok: true }) : fail(404, 'This post is no longer here.');
  } catch (err) {
    console.error('[students] could not keep a place in a video:', err instanceof Error ? err.message : err);
    return fail(500, 'This was not kept.');
  }
};
