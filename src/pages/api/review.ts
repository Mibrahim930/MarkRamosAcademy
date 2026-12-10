// Preview-only comment mode: save, list and remove the notes pinned to pages.
// Allowed for a browser in comment mode (cookie) or a request carrying the
// review key (?key=...). See src/server/review.ts.
import type { APIRoute } from 'astro';
import { z } from 'zod';
import { hasDb } from '../../server/db';
import { addNote, deleteNote, hasReviewCookie, isReviewKey, listNotes, setNoteDone } from '../../server/review';

export const prerender = false;

const json = (status: number, body: object) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json', 'cache-control': 'no-store' },
  });

const allowed = (context: Parameters<APIRoute>[0]) =>
  hasReviewCookie(context.cookies) || isReviewKey(context.url.searchParams.get('key'));

const NewNote = z.object({
  path: z.string().min(1).max(300).startsWith('/'),
  x: z.number().min(0).max(1),
  y: z.number().int().min(0).max(200000),
  scrollY: z.number().int().min(0).max(200000),
  viewportW: z.number().int().min(100).max(10000),
  viewportH: z.number().int().min(100).max(10000),
  target: z.string().max(300),
  theme: z.string().max(40).nullable(),
  note: z.string().trim().min(1).max(2000),
});

const guard = (context: Parameters<APIRoute>[0]) => {
  if (!allowed(context)) return json(404, { ok: false });
  if (!hasDb()) return json(503, { ok: false, error: 'No database is attached, so notes cannot be saved here.' });
  return null;
};

export const GET: APIRoute = async (context) => {
  const stop = guard(context);
  if (stop) return stop;
  const path = context.url.searchParams.get('path') ?? undefined;
  return json(200, { ok: true, notes: await listNotes(path) });
};

export const POST: APIRoute = async (context) => {
  const stop = guard(context);
  if (stop) return stop;
  const parsed = NewNote.safeParse(await context.request.json().catch(() => null));
  if (!parsed.success) return json(400, { ok: false, error: 'That note could not be read.' });
  return json(200, { ok: true, note: await addNote(parsed.data) });
};

const Change = z.object({ id: z.string().uuid(), done: z.boolean().optional() });

/** Mark a note done or not done. */
export const PATCH: APIRoute = async (context) => {
  const stop = guard(context);
  if (stop) return stop;
  const parsed = Change.safeParse(await context.request.json().catch(() => null));
  if (!parsed.success || parsed.data.done === undefined) return json(400, { ok: false });
  await setNoteDone(parsed.data.id, parsed.data.done);
  return json(200, { ok: true });
};

export const DELETE: APIRoute = async (context) => {
  const stop = guard(context);
  if (stop) return stop;
  const parsed = Change.safeParse(await context.request.json().catch(() => null));
  if (!parsed.success) return json(400, { ok: false });
  await deleteNote(parsed.data.id);
  return json(200, { ok: true });
};
