// The Save button on a post's page: keeps the post on the student's Saved
// page, or takes it off. The button's script asks for JSON and stays where it
// is. A plain form post is always sent on to a page: back to the post, or to
// the Saved page when the post is no longer there for the student. The
// middleware has checked the sign-in; staff looking around have nothing to
// save to.
import type { APIRoute } from 'astro';
import { isSameOrigin } from '../../../server/auth';
import { fail, json, readText } from '../../../server/http';
import { parseSave, postFor, savePost, unsavePost, viewerFor } from '../../../server/studentSaves';
import { academyParts } from '../../../server/time';

export const POST: APIRoute = async ({ request, url, locals, cookies, redirect }) => {
  if (!isSameOrigin(request, url)) return fail(403, 'Cross-site request refused');
  const student = locals.student;
  if (!student) return fail(403, 'Saving is for students.');

  const wantsJson = request.headers.get('accept')?.includes('application/json') ?? false;
  const text = await readText(request, 1024);
  const input = typeof text === 'string' ? parseSave(new URLSearchParams(text)) : null;
  if (!input) {
    if (!wantsJson) return redirect('/students/saved/', 303);
    return text instanceof Response ? text : fail(400, 'That request was not understood. Reload the page and try again.');
  }

  const postPage = `/students/post/${input.postId}/`;
  const today = academyParts().date;
  try {
    let done = true;
    if (input.save) done = await savePost(student.id, input.postId, today);
    else await unsavePost(student.id, input.postId);
    if (wantsJson) return done ? json(200, { ok: true, saved: input.save }) : fail(404, 'This post is no longer here.');
    const there = done && (await postFor(viewerFor(cookies), input.postId, today));
    return redirect(there ? postPage : '/students/saved/?gone', 303);
  } catch (err) {
    console.error('[students] could not change a saved post:', err instanceof Error ? err.message : err);
    return wantsJson ? fail(500, 'This could not be changed. Try again in a minute.') : redirect(`${postPage}?not-changed`, 303);
  }
};
