// The notes a student writes for themselves under a post. The box's script
// asks for JSON and stays where it is; a plain form post is sent back to the
// post. An empty note takes the note away. The middleware has checked the
// sign-in; staff looking around have no notes.
import type { APIRoute } from 'astro';
import { isSameOrigin } from '../../../server/auth';
import { fail, json, readText } from '../../../server/http';
import { NOTE_MAX, parseNote, saveNote } from '../../../server/studentSaves';
import { academyParts } from '../../../server/time';

export const POST: APIRoute = async ({ request, url, locals, redirect }) => {
  if (!isSameOrigin(request, url)) return fail(403, 'Cross-site request refused');
  const student = locals.student;
  if (!student) return fail(403, 'Notes are for students.');

  const wantsJson = request.headers.get('accept')?.includes('application/json') ?? false;
  // A character can take four bytes, and a form sends each byte as three.
  const text = await readText(request, NOTE_MAX * 12 + 1024);
  const input = typeof text === 'string' ? parseNote(new URLSearchParams(text)) : null;
  if (!input) {
    if (!wantsJson) return redirect('/students/saved/?show=notes', 303);
    return text instanceof Response ? text : fail(400, `Keep your notes to ${NOTE_MAX} characters or fewer.`);
  }

  const postPage = `/students/post/${input.postId}/`;
  try {
    const done = await saveNote(student.id, input.postId, input.body, academyParts().date);
    if (wantsJson) return done ? json(200, { ok: true, kept: input.body !== '' }) : fail(404, 'This post is no longer here.');
    return redirect(done ? `${postPage}?${input.body ? 'note-saved' : 'note-cleared'}#your-notes` : '/students/saved/?gone', 303);
  } catch (err) {
    console.error('[students] could not save a note:', err instanceof Error ? err.message : err);
    return wantsJson ? fail(500, 'Your notes were not saved. Try again in a minute.') : redirect(`${postPage}?note-not-saved#your-notes`, 303);
  }
};
