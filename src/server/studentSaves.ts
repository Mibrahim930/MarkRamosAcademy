// One post for one viewer, and what a student keeps for themselves: the posts
// they saved and the notes they wrote under posts.
//
// Two rules hold everywhere here. A student is only ever given what
// visibleToStudents() allows: a move or a video dated ahead stays hidden until
// its day, its page and its files alike. And a student only ever reads
// or changes their own saves and notes: the student's id is always the
// signed-in one (Astro.locals.student), never anything the request says.
import type { AstroCookies } from 'astro';
import { fullDate } from '../lib/studentCards';
import { visibleToStudents } from '../lib/studentText';
import { isAdminSession } from './auth';
import { ensureSchema, sql } from './db';
import { feedSql, filterSql, orderSql, visibleSql, type FeedFilter } from './studentFeed';
import { postColumns, postsWithVideo, sectionOf, toPost, type PostRow, type StudentPost } from './studentPosts';
import { isUuid } from './students';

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
  /** 'YYYY-MM-DD'. Two class videos often share a title; the date tells them apart. */
  date: string;
}

/**
 * The posts either side of this one that the viewer may see, from the same list
 * and in its order: the announcements, or the post's own section of the library.
 * Of a list that was searched or filtered, only what that one shows; none when
 * this post is not in it.
 */
export async function neighboursOf(
  viewer: Viewer,
  { id, kind }: Pick<StudentPost, 'id' | 'kind'>,
  today: string,
  filter: FeedFilter = {},
): Promise<{ before: Neighbour | null; after: Neighbour | null }> {
  await ensureSchema();
  const rows = await sql()<(Neighbour & { is_before: boolean })[]>`
    with list as (
      select p.id, p.title, p.post_date, row_number() over (order by ${orderSql(filter.found)}) as place
      from student_posts p
      where ${feedSql(sectionOf(kind) ?? 'announcement')} and ${filterSql(filter)} and ${visible(viewer, today)}
    )
    select list.id, list.title, to_char(list.post_date, 'YYYY-MM-DD') as date, list.place < here.place as is_before
    from list join list here on here.id = ${id} and abs(list.place - here.place) = 1`;
  const at = (before: boolean): Neighbour | null => {
    const row = rows.find(({ is_before }) => is_before === before);
    return row ? { id: row.id, title: row.title, date: row.date } : null;
  };
  return { before: at(true), after: at(false) };
}

/**
 * A finished video `v` that this viewer may have the file and the still picture
 * of. A student: only when a post they may see carries it, so not one that
 * staff uploaded and have not posted. Staff: any.
 */
const fetchable = (viewer: Viewer, videoId: string, today: string) => sql()`
  v.id = ${videoId} and v.status = 'ready' and v.discarded_at is null
  and ${viewer === 'staff' ? sql()`true` : sql()`exists (select 1 from student_posts p where p.video_id = v.id and ${visibleSql({ today })})`}`;

/** The still picture of a video, for this viewer. Null when there is none, or it is not for them. */
export async function stillFor(viewer: Viewer, videoId: string, today: string): Promise<Buffer | null> {
  if (!isUuid(videoId)) return null;
  await ensureSchema();
  const [row] = await sql()<{ poster: Buffer | null }[]>`select v.poster from student_videos v where ${fetchable(viewer, videoId, today)}`;
  return row?.poster ?? null;
}

/** Where a video's file is in the store, for this viewer. Null when there is none, or it is not for them. */
export async function fileFor(viewer: Viewer, videoId: string, today: string): Promise<string | null> {
  if (!isUuid(videoId)) return null;
  await ensureSchema();
  const [row] = await sql()<{ storage_key: string }[]>`
    select v.storage_key from student_videos v where ${fetchable(viewer, videoId, today)}`;
  return row?.storage_key ?? null;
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

/* ---------------------------------------------------------------
   A student's own notes under a post. Nobody else is shown them.
---------------------------------------------------------------- */

/** The longest note, in characters. */
export const NOTE_MAX = 2000;

/** A note as it is stored: line breaks as one character each (a form sends two), no null characters, no space around it. */
export const cleanNote = (text: string): string => text.replaceAll('\0', '').replace(/\r\n?/g, '\n').trim();

/** What the notes form sends: which post, and the text ('' takes the note away). Null when it is not that. */
export function parseNote(form: URLSearchParams): { postId: string; body: string } | null {
  const postId = form.get('post_id') ?? '';
  const body = form.get('note');
  if (!isUuid(postId) || body === null) return null;
  const note = cleanNote(body);
  return [...note].length > NOTE_MAX ? null : { postId, body: note };
}

/** The student's note under a post; '' when there is none. */
export async function noteFor(studentId: string, postId: string): Promise<string> {
  await ensureSchema();
  const [row] = await sql()<{ body: string }[]>`select body from student_notes where student_id = ${studentId} and post_id = ${postId}`;
  return row?.body ?? '';
}

/**
 * Keeps the student's note under a post, or takes it away when it is empty.
 * False when there is no such post for students to see.
 */
export async function saveNote(studentId: string, postId: string, body: string, today: string): Promise<boolean> {
  await ensureSchema();
  if (body === '') {
    await sql()`delete from student_notes where student_id = ${studentId} and post_id = ${postId}`;
    return true;
  }
  const rows = await sql()`
    insert into student_notes (student_id, post_id, body)
    select ${studentId}, p.id, ${body} from student_posts p where p.id = ${postId} and ${visible('student', today)}
    on conflict (student_id, post_id) do update set body = excluded.body, updated_at = now()
    returning 1`;
  return rows.length > 0;
}

export interface NotedPost extends StudentPost {
  /** What the student wrote under it. */
  note: string;
  /** How long its video is, in seconds, as the student's own player said (studentProgress.ts); null until they have played it. */
  videoLength: number | null;
}

/** The posts the student has written notes under, the note changed last first. */
export async function listNoted(
  studentId: string,
  today: string,
  limit: number,
  offset = 0,
): Promise<{ posts: NotedPost[]; more: boolean }> {
  await ensureSchema();
  const rows = await sql()<(PostRow & { note: string; length_s: number | null })[]>`
    select ${postColumns()}, n.body as note, w.length_s
    from student_notes n
    join student_posts p on p.id = n.post_id
    left join student_videos v on v.id = p.video_id and v.status = 'ready' and v.discarded_at is null
    left join student_progress w on w.student_id = n.student_id and w.post_id = p.id and w.video_id = v.id
    where n.student_id = ${studentId} and ${visible('student', today)}
    order by n.updated_at desc, p.id
    limit ${limit + 1} offset ${offset}`;
  return { posts: rows.slice(0, limit).map((row) => ({ ...toPost(row), note: row.note, videoLength: row.length_s })), more: rows.length > limit };
}

/** A post's date in full, as its own page and the home page show it (fullDate in src/lib/studentCards.ts). */
export const postDateLabel = fullDate;
