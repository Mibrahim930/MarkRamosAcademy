// The Save button on a post's page: keeps the post on the student's Saved
// page, or takes it off. Plain form posts are sent back to the post; the
// button's script asks for JSON and stays where it is. The middleware has
// checked the sign-in; staff looking around have nothing to save to.
import type { APIRoute } from 'astro';
import { isSameOrigin } from '../../../server/auth';
import { fail, json, readText } from '../../../server/http';
import { parseSave, savePost, unsavePost } from '../../../server/studentSaves';
import { academyParts } from '../../../server/time';

export const POST: APIRoute = async ({ request, url, locals, redirect }) => {
  const wantsJson = request.headers.get('accept')?.includes('application/json') ?? false;
  const refuse = (status: number, message: string) =>
    wantsJson ? fail(status, message) : new Response(message, { status, headers: { 'content-type': 'text/plain; charset=utf-8' } });

  if (!isSameOrigin(request, url)) return refuse(403, 'Cross-site request refused');
  const student = locals.student;
  if (!student) return refuse(403, 'Saving is for students.');

  const text = await readText(request, 1024);
  if (text instanceof Response) return text;
  const input = parseSave(new URLSearchParams(text));
  if (!input) return refuse(400, 'That request was not understood. Reload the page and try again.');

  try {
    if (!input.save) await unsavePost(student.id, input.postId);
    else if (!(await savePost(student.id, input.postId, academyParts().date))) {
      return refuse(404, 'This post is no longer here.');
    }
  } catch (err) {
    console.error('[students] could not change a saved post:', err instanceof Error ? err.message : err);
    return refuse(500, 'This could not be changed. Try again in a minute.');
  }
  return wantsJson ? json(200, { ok: true, saved: input.save }) : redirect(`/students/post/${input.postId}/`, 303);
};
