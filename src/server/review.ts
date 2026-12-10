// Preview-only comment mode. The owner opens any page with ?review=<REVIEW_KEY>;
// that browser then gets a "Comment" button on every page and can pin notes to
// the exact spot they mean. Notes are stored in review_notes and read back by
// whoever is doing the work (GET /api/review/?key=<REVIEW_KEY>).
//
// The whole feature is off unless REVIEW_KEY is set, and should be removed
// before launch (this file, src/pages/api/review.ts, src/components/ReviewMode.astro,
// the hook in src/layouts/Base.astro and the review_notes table).
import { createHash, timingSafeEqual } from 'node:crypto';
import type { AstroCookies } from 'astro';
import { config } from './config';
import { ensureSchema, sql } from './db';

export const REVIEW_COOKIE = 'mra_review';

const digest = (value: string) => createHash('sha256').update(value, 'utf8').digest();

/** True when the given value is the review key (compared in constant time). */
export function isReviewKey(value: string | null | undefined): boolean {
  const key = config.reviewKey;
  if (!key || !value) return false;
  return timingSafeEqual(digest(value), digest(key));
}

export const hasReviewCookie = (cookies: AstroCookies) => isReviewKey(cookies.get(REVIEW_COOKIE)?.value);

/**
 * For a page render: turns comment mode on for a browser that arrives with
 * ?review=<key> (and off with ?review=off), and says whether it is on.
 */
export function reviewing(Astro: { url: URL; cookies: AstroCookies }): boolean {
  if (!config.reviewKey) return false;
  const asked = Astro.url.searchParams.get('review');
  if (asked === 'off') {
    Astro.cookies.delete(REVIEW_COOKIE, { path: '/' });
    return false;
  }
  if (isReviewKey(asked)) {
    Astro.cookies.set(REVIEW_COOKIE, asked as string, {
      path: '/',
      httpOnly: true,
      sameSite: 'lax',
      secure: Astro.url.protocol === 'https:',
      maxAge: 60 * 60 * 24 * 60,
    });
    return true;
  }
  return hasReviewCookie(Astro.cookies);
}

export interface ReviewNote {
  id: string;
  createdAt: string;
  path: string;
  x: number;
  y: number;
  scrollY: number;
  viewportW: number;
  viewportH: number;
  target: string;
  theme: string | null;
  note: string;
  done: boolean;
}

export type NewReviewNote = Omit<ReviewNote, 'id' | 'createdAt' | 'done'>;

const fromRow = (r: Record<string, unknown>): ReviewNote => ({
  id: String(r.id),
  createdAt: (r.created_at as Date).toISOString(),
  path: String(r.path),
  x: Number(r.x),
  y: Number(r.y),
  scrollY: Number(r.scroll_y),
  viewportW: Number(r.viewport_w),
  viewportH: Number(r.viewport_h),
  target: String(r.target),
  theme: (r.theme as string | null) ?? null,
  note: String(r.note),
  done: Boolean(r.done),
});

export async function addNote(n: NewReviewNote): Promise<ReviewNote> {
  await ensureSchema();
  const rows = await sql()`
    insert into review_notes (path, x, y, scroll_y, viewport_w, viewport_h, target, theme, note)
    values (${n.path}, ${n.x}, ${n.y}, ${n.scrollY}, ${n.viewportW}, ${n.viewportH}, ${n.target}, ${n.theme}, ${n.note})
    returning *`;
  return fromRow(rows[0]);
}

/** Notes for one page, or every note when no path is given. Oldest first. */
export async function listNotes(path?: string): Promise<ReviewNote[]> {
  await ensureSchema();
  const rows = path
    ? await sql()`select * from review_notes where path = ${path} order by created_at`
    : await sql()`select * from review_notes order by created_at`;
  return rows.map(fromRow);
}

export async function deleteNote(id: string): Promise<void> {
  await ensureSchema();
  await sql()`delete from review_notes where id = ${id}`;
}

export async function setNoteDone(id: string, done: boolean): Promise<void> {
  await ensureSchema();
  await sql()`update review_notes set done = ${done} where id = ${id}`;
}
