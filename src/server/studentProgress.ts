// What a student has opened and how far they have watched it: the place a video
// opens at, the "watched" tick, and what is still "New". The rules are in
// src/lib/watching.ts; the lists that show it are in studentFeed.ts.
//
// The same two rules as for saves and notes (studentSaves.ts): only posts the
// student may see, and only ever the signed-in student's own rows, whatever a
// request says. No page shows any of it to staff.
import { countPlayed, isWatched, NO_PARTS, type Place } from '../lib/watching';
import { ensureSchema, sql } from './db';
import { RateLimiter } from './ratelimit';
import { visibleSql } from './studentFeed';
import type { StudentPost } from './studentPosts';
import { isUuid } from './students';
import { academyParts } from './time';

/** What the player says about a video that was played. */
export interface Played {
  videoId: string;
  length: number;
  /** Where the student is; null when they only looked at a moment of it: the place they had stays, and its speed. */
  at: number | null;
  /** Null where the player has no speeds to choose from: what was set before stays. */
  speed: number | null;
  /** The furthest moment that was played since it last told. (Not one the student only looked at.) */
  furthest: number;
  /** Which hundredths of it were played, '1' for each. */
  parts: string;
}

/** No video here is longer than this; more is not a length but a mistake. */
const LENGTH_MAX = 24 * 60 * 60;
/** Seconds as the player writes them: plain digits, never '', ' 1', '1e9' or 'NaN'. */
const seconds = (text: string | null): number | null => (text !== null && /^\d{1,6}(\.\d{1,9})?$/.test(text) ? Number(text) : null);

/** As many as a list shows on a page, and room for more. */
const POSTS_MAX = 20;

/**
 * What a page sends: the posts the student has seen on it, one that was opened or
 * the new ones of a list of announcements; and with a single one, once its video
 * was played, how far. Null when it is not that. A moment past the end (a player
 * may report one by a hair) is the end.
 */
export function parseProgress(form: URLSearchParams): { postIds: string[]; played: Played | null } | null {
  const postIds = form.getAll('post_id');
  if (postIds.length === 0 || postIds.length > POSTS_MAX || !postIds.every(isUuid)) return null;
  const videoId = form.get('video_id');
  if (videoId === null) return { postIds, played: null };
  if (postIds.length > 1) return null;
  const [length, at, furthest, speed] = ['length', 'at', 'furthest', 'speed'].map((name) => seconds(form.get(name)));
  if (!isUuid(videoId) || length === null || furthest === null || length === 0 || length > LENGTH_MAX) return null;
  if ((form.has('at') && at === null) || (form.has('speed') && speed === null)) return null;
  // What browsers can play at (Chrome's limits).
  if (speed !== null && (speed < 0.0625 || speed > 16)) return null;
  // (A page that was open before the site knew of parts tells none.)
  const parts = form.get('parts') ?? NO_PARTS;
  if (!/^[01]{100}$/.test(parts)) return null;
  return { postIds, played: { videoId, length, at: at && Math.min(at, length), speed, furthest: Math.min(furthest, length), parts } };
}

/** The student has seen these posts: from now on they are not new to them. False when none of them is there for them to see. */
export async function markSeen(studentId: string, postIds: string[], today: string): Promise<boolean> {
  await ensureSchema();
  const rows = await sql()`
    with post as (select p.id from student_posts p where p.id = any(${postIds}::uuid[]) and ${visibleSql({ today })}),
    mark as (
      insert into student_progress (student_id, post_id) select ${studentId}, id from post
      on conflict (student_id, post_id) do nothing
    )
    select 1 from post`;
  return rows.length > 0;
}

/**
 * Keeps where the student is in a post's video. One statement, and a second one
 * the one time it makes the video count as watched. False when there is no such
 * post for them to see, or it has another video by now: that one's place is not
 * this one's, and a page left open must not say it is.
 */
export async function savePlace(studentId: string, postId: string, played: Played, today: string): Promise<boolean> {
  await ensureSchema();
  const { videoId, length, at, furthest, speed, parts } = played;
  const [row] = await sql()<{ watched: boolean; played: string; furthest_s: number; length_s: number }[]>`
    insert into student_progress as w (student_id, post_id, video_id, length_s, stopped_s, furthest_s, speed, played, played_at)
    select ${studentId}, p.id, p.video_id, ${length}::real, ${at}::real, ${furthest}::real, ${speed}::real, ${parts}::bit(100), now()
    from student_posts p
    where p.id = ${postId} and p.video_id = ${videoId} and ${visibleSql({ today })}
    on conflict (student_id, post_id) do update set
      video_id = excluded.video_id,
      length_s = excluded.length_s,
      played_at = excluded.played_at,
      -- What was so before counts on, but only for the same video.
      stopped_s = case when w.video_id = excluded.video_id then coalesce(excluded.stopped_s, w.stopped_s) else excluded.stopped_s end,
      speed = case when w.video_id = excluded.video_id then coalesce(excluded.speed, w.speed) else excluded.speed end,
      furthest_s = case when w.video_id = excluded.video_id then greatest(w.furthest_s, excluded.furthest_s) else excluded.furthest_s end,
      played = case when w.video_id = excluded.video_id then coalesce(w.played | excluded.played, excluded.played) else excluded.played end,
      watched_at = case when w.video_id = excluded.video_id then w.watched_at end
    returning watched_at is not null as watched, played::text as played, furthest_s, length_s`;
  // By what is kept, not by what was just told: the end may have been seen first and the beginning later.
  if (row && !row.watched && isWatched({ furthest: row.furthest_s, length: row.length_s, played: countPlayed(row.played) })) {
    // Finished from a moment they had looked up: they did not leave off anywhere, and it opens from its start again.
    await sql()`
      update student_progress set watched_at = now() ${at === null ? sql()`, stopped_s = length_s` : sql()``}
      where student_id = ${studentId} and post_id = ${postId} and video_id = ${videoId} and watched_at is null`;
  }
  return Boolean(row);
}

// A player tells six times a minute, and once more for a pause or a jump: this
// is room for a phone and a laptop at once, and an end to a script gone wild.
const perStudent = new RateLimiter(60, 60 * 1000);

/**
 * Keeps what the page of a signed-in student tells (parseProgress): sent by
 * itself (src/pages/api/students/progress.ts), or brought along by the request
 * for the next page (src/middleware.ts).
 */
export async function keepTold(studentId: string, text: string): Promise<'kept' | 'gone' | 'unclear' | 'too-many'> {
  if (perStudent.retryAfter(studentId)) return 'too-many';
  perStudent.record(studentId);
  const told = parseProgress(new URLSearchParams(text));
  if (!told) return 'unclear';
  const today = academyParts().date;
  const kept = await (told.played ? savePlace(studentId, told.postIds[0], told.played, today) : markSeen(studentId, told.postIds, today));
  return kept ? 'kept' : 'gone';
}

export interface Watching {
  /** The student has opened this post before (or seen it in the list, an announcement). */
  opened: boolean;
  /** Where they stopped in the video it has now; null when they have not played it. */
  place: Place | null;
  speed: number | null;
}

/** What is known of this student and one post. */
export async function watchingOf(studentId: string, post: Pick<StudentPost, 'id' | 'video'>): Promise<Watching> {
  await ensureSchema();
  const [row] = await sql()<{ video_id: string | null; length_s: number; stopped_s: number | null; speed: number | null }[]>`
    select video_id, length_s, stopped_s, speed from student_progress where student_id = ${studentId} and post_id = ${post.id}`;
  const played = row && row.video_id !== null && row.video_id === post.video?.id;
  return {
    opened: Boolean(row),
    place: played && row.stopped_s !== null ? { at: row.stopped_s, length: row.length_s } : null,
    speed: played ? row.speed : null,
  };
}

/** Which of these posts the student has watched the video of, for a list that studentFeed.ts does not make. */
export async function watchedAmong(studentId: string, posts: readonly Pick<StudentPost, 'id' | 'video'>[]): Promise<Set<string>> {
  const withVideo = posts.filter((post) => post.video).map((post) => post.id);
  if (withVideo.length === 0) return new Set();
  await ensureSchema();
  const rows = await sql()<{ id: string }[]>`
    select p.id from student_progress w join student_posts p on p.id = w.post_id and p.video_id = w.video_id
    where w.student_id = ${studentId} and w.post_id in ${sql()(withVideo)} and w.watched_at is not null`;
  return new Set(rows.map((row) => row.id));
}
