// What a student has opened and how far they have watched it: the place a video
// opens at, the "watched" tick, and what is still "New". The rules are in
// src/lib/watching.ts; the lists that show it are in studentFeed.ts.
//
// The same two rules as for saves and notes (studentSaves.ts): only posts the
// student may see, and only ever the signed-in student's own rows, whatever a
// request says. No page shows any of it to staff.
import { isWatched, type Place } from '../lib/watching';
import { ensureSchema, sql } from './db';
import { visibleSql } from './studentFeed';
import type { StudentPost } from './studentPosts';
import { isUuid } from './students';

/** What the player says about a video that was played. */
export interface Played extends Place {
  videoId: string;
  /** The furthest moment that was played. */
  furthest: number;
  /** Null where the player has no speeds to choose from: what was set before stays. */
  speed: number | null;
}

/** No video here is longer than this; more is not a length but a mistake. */
const LENGTH_MAX = 24 * 60 * 60;
/** Seconds as the player writes them: plain digits, never '', ' 1', '1e9' or 'NaN'. */
const seconds = (text: string | null): number | null => (text !== null && /^\d{1,6}(\.\d{1,9})?$/.test(text) ? Number(text) : null);

/**
 * What the player sends: a post whose page was opened, and with it, once its
 * video was played, how far. Null when it is not that. A moment past the end
 * (a player may report one by a hair) is the end.
 */
export function parseProgress(form: URLSearchParams): { postId: string; played: Played | null } | null {
  const postId = form.get('post_id') ?? '';
  if (!isUuid(postId)) return null;
  const videoId = form.get('video_id');
  if (videoId === null) return { postId, played: null };
  const [length, at, furthest] = ['length', 'at', 'furthest'].map((name) => seconds(form.get(name)));
  if (!isUuid(videoId) || length === null || at === null || furthest === null || length === 0 || length > LENGTH_MAX) return null;
  const speed = form.has('speed') ? seconds(form.get('speed')) : null;
  // What browsers can play at (Chrome's limits).
  if (form.has('speed') && (speed === null || speed < 0.0625 || speed > 16)) return null;
  return { postId, played: { videoId, length, at: Math.min(at, length), furthest: Math.min(furthest, length), speed } };
}

/** The student has opened this post: from now on it is not new to them. False when there is no such post for them to see. */
export async function markOpened(studentId: string, postId: string, today: string): Promise<boolean> {
  await ensureSchema();
  const rows = await sql()`
    with post as (select p.id from student_posts p where p.id = ${postId} and ${visibleSql({ today })}),
    mark as (
      insert into student_progress (student_id, post_id) select ${studentId}, id from post
      on conflict (student_id, post_id) do nothing
    )
    select 1 from post`;
  return rows.length > 0;
}

/**
 * Keeps where the student is in a post's video. One statement. False when there
 * is no such post for them to see, or it has another video by now: that
 * one's place is not this one's, and a page left open must not say it is.
 */
export async function savePlace(studentId: string, postId: string, played: Played, today: string): Promise<boolean> {
  await ensureSchema();
  const { videoId, length, at, furthest, speed } = played;
  const rows = await sql()`
    insert into student_progress as w (student_id, post_id, video_id, length_s, stopped_s, furthest_s, speed, watched_at, played_at)
    select ${studentId}, p.id, p.video_id, ${length}::real, ${at}::real, ${furthest}::real, ${speed}::real,
      case when ${isWatched(furthest, length)}::boolean then now() end, now()
    from student_posts p
    where p.id = ${postId} and p.video_id = ${videoId} and ${visibleSql({ today })}
    on conflict (student_id, post_id) do update set
      video_id = excluded.video_id,
      length_s = excluded.length_s,
      stopped_s = excluded.stopped_s,
      played_at = excluded.played_at,
      -- What was reached before counts on, but only for the same video.
      furthest_s = case when w.video_id = excluded.video_id then greatest(w.furthest_s, excluded.furthest_s) else excluded.furthest_s end,
      watched_at = case when w.video_id = excluded.video_id then coalesce(w.watched_at, excluded.watched_at) else excluded.watched_at end,
      speed = case when w.video_id = excluded.video_id then coalesce(excluded.speed, w.speed) else excluded.speed end
    returning 1`;
  return rows.length > 0;
}

export interface Watching {
  /** The student has opened this post before. */
  opened: boolean;
  /** Where they stopped in the video it has now; null when they have not played it. */
  place: Place | null;
  speed: number | null;
}

/** What is known of this student and one post. */
export async function watchingOf(studentId: string, post: Pick<StudentPost, 'id' | 'video'>): Promise<Watching> {
  await ensureSchema();
  const [row] = await sql()<{ video_id: string | null; length_s: number; stopped_s: number; speed: number | null }[]>`
    select video_id, length_s, stopped_s, speed from student_progress where student_id = ${studentId} and post_id = ${post.id}`;
  const played = row && row.video_id !== null && row.video_id === post.video?.id;
  return {
    opened: Boolean(row),
    place: played ? { at: row.stopped_s, length: row.length_s } : null,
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
