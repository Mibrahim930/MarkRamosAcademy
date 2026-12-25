// One post for one viewer, and the posts a student has saved.
//
// Two rules hold everywhere here. A student is only ever given what
// visibleToStudents() allows: a move or class video dated ahead stays hidden
// until its day, its page and its files alike. And a student only ever reads
// or changes their own saves: the student's id is always the signed-in one
// (Astro.locals.student), never anything the request says.
import type { AstroCookies } from 'astro';
import { visibleToStudents } from '../lib/studentText';
import { isAdminSession } from './auth';
import { ensureSchema, sql } from './db';
import { visibleSql } from './studentFeed';
import { postColumns, postsWithVideo, toPost, type PostKind, type PostRow, type StudentPost } from './studentPosts';
import { isUuid } from './students';
import { formatDateLong } from './time';

/** Who is looking. Staff see every post; students only those whose day has come. */
export type Viewer = 'student' | 'staff';

/**
 * Staff whenever the staff sign-in is there, also in a browser that is signed
 * in as a student too: a coach trying out both sides must not lose the
 * uploads and the posts dated ahead that the staff pages link to.
 */
export const viewerFor = (cookies: AstroCookies): Viewer => (isAdminSession(cookies) ? 'staff' : 'student');

// visibleToStudents() as a condition on a post `p`, for queries that count or
// page through posts and so cannot check them afterwards. Staff see every post.
const visible = (viewer: Viewer, today: string) => (viewer === 'staff' ? sql()`true` : visibleSql({ today }));

/** One post, or null when there is none or this viewer may not see it yet. */
export async function postFor(viewer: Viewer, id: string, today: string): Promise<StudentPost | null> {
  if (!isUuid(id)) return null;
  await ensureSchema();
  const [row] = await sql()<PostRow[]>`select ${postColumns()} from ${postsWithVideo()} where p.id = ${id}`;
  if (!row) return null;
  if (viewer === 'student' && !visibleToStudents(row.kind, row.post_date, today)) return null;
  return toPost(row);
}

export interface Neighbour {
  id: string;
  title: string;
}

/** The posts of the same kind either side of this one that the viewer may see, in the order the lists use. */
export async function neighboursOf(
  viewer: Viewer,
  id: string,
  today: string,
): Promise<{ newer: Neighbour | null; older: Neighbour | null }> {
  await ensureSchema();
  // Compared in the database: its times are finer than a JavaScript Date.
  const [[newer], [older]] = await Promise.all([
    sql()<Neighbour[]>`
      select p.id, p.title from student_posts p join student_posts here on here.id = ${id} and p.kind = here.kind
      where (p.post_date, p.created_at, p.id) > (here.post_date, here.created_at, here.id) and ${visible(viewer, today)}
      order by p.post_date, p.created_at, p.id limit 1`,
    sql()<Neighbour[]>`
      select p.id, p.title from student_posts p join student_posts here on here.id = ${id} and p.kind = here.kind
      where (p.post_date, p.created_at, p.id) < (here.post_date, here.created_at, here.id) and ${visible(viewer, today)}
      order by p.post_date desc, p.created_at desc, p.id desc limit 1`,
  ]);
  return { newer: newer ?? null, older: older ?? null };
}

/**
 * Whether this viewer may have a video's file and still picture. A student:
 * only when a post they may see carries it, so not one that staff uploaded
 * and have not posted. Staff: any.
 */
export async function mayFetchVideo(viewer: Viewer, videoId: string, today: string): Promise<boolean> {
  if (!isUuid(videoId)) return false;
  if (viewer === 'staff') return true;
  await ensureSchema();
  const rows = await sql()<{ kind: PostKind; post_date: string }[]>`
    select kind, to_char(post_date, 'YYYY-MM-DD') as post_date from student_posts where video_id = ${videoId}`;
  return rows.some((row) => visibleToStudents(row.kind, row.post_date, today));
}

/** Whether the student has saved this post. */
export async function isSaved(studentId: string, postId: string): Promise<boolean> {
  await ensureSchema();
  const rows = await sql()`select 1 from student_saves where student_id = ${studentId} and post_id = ${postId}`;
  return rows.length > 0;
}

/** Saves a post. False when there is no such post for students to see. Saving twice changes nothing. */
export async function savePost(studentId: string, postId: string, today: string): Promise<boolean> {
  await ensureSchema();
  const rows = await sql()`
    insert into student_saves (student_id, post_id)
    select ${studentId}, p.id from student_posts p where p.id = ${postId} and ${visible('student', today)}
    on conflict (student_id, post_id) do update set created_at = student_saves.created_at
    returning 1`;
  return rows.length > 0;
}

/** Takes a post off the student's saved list. Nothing to remove is not an error. */
export async function unsavePost(studentId: string, postId: string): Promise<void> {
  await ensureSchema();
  await sql()`delete from student_saves where student_id = ${studentId} and post_id = ${postId}`;
}

/** The student's saved posts, most recently saved first. */
export async function listSaved(
  studentId: string,
  today: string,
  limit: number,
  offset = 0,
): Promise<{ posts: StudentPost[]; more: boolean }> {
  await ensureSchema();
  const rows = await sql()<PostRow[]>`
    select ${postColumns()}
    from student_saves s
    join student_posts p on p.id = s.post_id
    left join student_videos v on v.id = p.video_id and v.status = 'ready' and v.discarded_at is null
    where s.student_id = ${studentId} and ${visible('student', today)}
    order by s.created_at desc, p.id
    limit ${limit + 1} offset ${offset}`;
  return { posts: rows.slice(0, limit).map(toPost), more: rows.length > limit };
}

/** What the Save button sends: which post, and whether to keep it. Null when it is not that. */
export function parseSave(form: URLSearchParams): { postId: string; save: boolean } | null {
  const postId = form.get('post_id') ?? '';
  const save = form.get('save');
  if (!isUuid(postId) || (save !== '1' && save !== '0')) return null;
  return { postId, save: save === '1' };
}

/** 'Thursday, December 24', with "Today" in front on the day and the year when it is another year. */
export function postDateLabel(date: string, today: string): string {
  const year = date.slice(0, 4);
  const full = year === today.slice(0, 4) ? formatDateLong(date) : `${formatDateLong(date)}, ${year}`;
  return date === today ? `Today · ${full}` : full;
}
