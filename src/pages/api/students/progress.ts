// What the player tells about a video being watched, and a page that was opened
// after it had been fetched ahead (src/lib/studentPages/watching.ts). It
// keeps the student's own place and marks, and is only ever asked by a script.
// The middleware has checked the sign-in; staff looking around and visitors of
// an open preview have no place to keep.
import type { APIRoute } from 'astro';
import { isSameOrigin } from '../../../server/auth';
import { fail, json, readText } from '../../../server/http';
import { keepTold } from '../../../server/studentProgress';

export const POST: APIRoute = async ({ request, url, locals }) => {
  if (!isSameOrigin(request, url)) return fail(403, 'Cross-site request refused');
  const student = locals.student;
  if (!student) return fail(403, 'Only a student has a place to keep.');
  const text = await readText(request, 1024);
  if (text instanceof Response) return text;
  try {
    const outcome = await keepTold(student.id, text);
    if (outcome === 'unclear') return fail(400, 'That request was not understood.');
    if (outcome === 'gone') return fail(404, 'This post is no longer here.');
    if (outcome === 'too-many') return fail(429, 'Too many at once.', undefined, { 'Retry-After': '60' });
    return json(200, { ok: true });
  } catch (err) {
    console.error('[students] could not keep a place in a video:', err instanceof Error ? err.message : err);
    return fail(500, 'This was not kept.');
  }
};
