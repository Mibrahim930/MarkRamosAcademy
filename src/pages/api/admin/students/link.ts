// Makes a one-time set-up link for a student, for the "Send set-up link" button
// on /admin/students/. Staff only (src/middleware.ts guards /api/admin). A
// request of its own, not a form post of the page: reloading the page must not
// make another link and so cancel the one just sent.
import type { APIRoute } from 'astro';
import { z } from 'zod';
import { isSameOrigin } from '../../../../server/auth';
import { fail, json, readText } from '../../../../server/http';
import {
  newSetupLink,
  replaceQuestion,
  setupMessage,
  studentsEnabled,
  studentState,
  studentStatus,
} from '../../../../server/students';

const Body = z.object({
  id: z.uuid(),
  /** Staff have read what the new link replaces, and want it. */
  replace: z.boolean().default(false),
});

export const POST: APIRoute = async ({ request, url }) => {
  if (!isSameOrigin(request, url)) return fail(403, 'Cross-site request refused');
  if (!studentsEnabled()) return fail(503, 'The student area is not set up, so no link was made.');
  const text = await readText(request, 1024);
  if (text instanceof Response) return text;
  let body: unknown;
  try {
    body = JSON.parse(text);
  } catch {
    return fail(400, 'That request was not understood.');
  }
  const parsed = Body.safeParse(body);
  if (!parsed.success) return fail(400, 'That request was not understood.');
  try {
    const link = await newSetupLink(parsed.data.id, parsed.data.replace);
    if (!link.ok) {
      if (link.reason === 'missing') return fail(404, 'That student was not found. Reload the page.');
      if (link.reason === 'paused') return fail(409, `${link.student.name} is paused. Resume the account first, then send a link.`);
      // Not an error: the page shows the question and asks again with `replace`.
      return json(409, { ok: false, question: replaceQuestion(link.student) ?? 'This replaces the link made before.' });
    }
    const { student, token } = link;
    const address = new URL(`/students/welcome/${token}/`, url).href;
    return json(200, {
      ok: true,
      url: address,
      message: setupMessage(student, address),
      // So the row can show where the student stands now without reloading the page.
      status: studentStatus(student),
      state: studentState(student),
    });
  } catch (err) {
    console.error('[admin] could not make a set-up link:', err);
    return fail(500, 'The link could not be made. Try again in a moment.');
  }
};
