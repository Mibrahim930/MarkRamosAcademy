// What students see in the student area: the move of the day, videos from
// classes, and announcements. Staff write them on /admin/student-posts/.
// A post may carry one uploaded video (src/server/media.mjs keeps the file).
import { randomUUID } from 'node:crypto';
import { z } from 'zod';
import { ensureSchema, sql } from './db';
import { deleteStored, maxVideoBytes, storedSize, uploadUrl, VIDEO_TYPES } from './media.mjs';
import { isIsoDate } from './time';

export const POST_KINDS = ['move', 'class', 'announcement'] as const;
export type PostKind = (typeof POST_KINDS)[number];

/** How each kind is named to staff and students. */
export const KIND_LABELS: Record<PostKind, string> = {
  move: 'Move of the day',
  class: 'Class video',
  announcement: 'Announcement',
};

export const POST_TITLE_MAX = 100;
export const POST_BODY_MAX = 2000;
/** The largest still picture kept with a video, in bytes. */
export const POSTER_MAX_BYTES = 80 * 1024;

export interface PostVideo {
  id: string;
  hasPoster: boolean;
  width: number | null;
  height: number | null;
}

export interface StudentPost {
  id: string;
  kind: PostKind;
  /** 'YYYY-MM-DD': the day the move or class was, or the day the announcement is for. */
  date: string;
  title: string;
  body: string;
  video: PostVideo | null;
  createdAt: Date;
  /** An announcement shown at the top of the student home through this day ('YYYY-MM-DD'); null for none. */
  pinUntil: string | null;
  /** When staff last edited the post; null if never. */
  updatedAt: Date | null;
}

/** The post form as staff fill it in. The messages are written for staff. */
export const PostInput = z.object({
  kind: z.enum(POST_KINDS, { error: 'Choose what kind of post this is.' }),
  date: z.string().refine(isIsoDate, 'Choose a date.'),
  title: z
    .string()
    .trim()
    .min(1, 'Enter a title.')
    .max(POST_TITLE_MAX, `Keep the title to ${POST_TITLE_MAX} characters or fewer.`),
  body: z.string().trim().max(POST_BODY_MAX, `Keep the text to ${POST_BODY_MAX} characters or fewer.`),
});

interface Row {
  id: string;
  kind: PostKind;
  post_date: string;
  title: string;
  body: string;
  created_at: Date;
  pin_until: string | null;
  updated_at: Date | null;
  video_id: string | null;
  has_poster: boolean | null;
  width: number | null;
  height: number | null;
}

const toPost = (row: Row): StudentPost => ({
  id: row.id,
  kind: row.kind,
  date: row.post_date,
  title: row.title,
  body: row.body,
  createdAt: row.created_at,
  pinUntil: row.pin_until,
  updatedAt: row.updated_at,
  video: row.video_id
    ? { id: row.video_id, hasPoster: Boolean(row.has_poster), width: row.width, height: row.height }
    : null,
});

/**
 * Posts of the given kinds, newest first. Asks for one more than `limit` so
 * the caller can tell whether there are older ones.
 */
export async function listPosts(kinds: readonly PostKind[], limit: number, offset = 0): Promise<{ posts: StudentPost[]; more: boolean }> {
  await ensureSchema();
  const rows = await sql()<Row[]>`
    select p.id, p.kind, to_char(p.post_date, 'YYYY-MM-DD') as post_date, p.title, p.body, p.created_at,
           to_char(p.pin_until, 'YYYY-MM-DD') as pin_until, p.updated_at,
           v.id as video_id, (v.poster is not null) as has_poster, v.width, v.height
    from student_posts p
    left join student_videos v on v.id = p.video_id and v.status = 'ready'
    where p.kind in ${sql()(kinds as PostKind[])}
    order by p.post_date desc, p.created_at desc
    limit ${limit + 1} offset ${offset}`;
  return { posts: rows.slice(0, limit).map(toPost), more: rows.length > limit };
}

export async function createPost(input: z.infer<typeof PostInput>, videoId: string | null): Promise<void> {
  await ensureSchema();
  await sql()`
    insert into student_posts (kind, post_date, title, body, video_id)
    values (${input.kind}, ${input.date}, ${input.title}, ${input.body}, ${videoId})`;
}

/** Deletes a post and, with it, its video. */
export async function deletePost(id: string): Promise<boolean> {
  await ensureSchema();
  const [row] = await sql()<{ video_id: string | null }[]>`delete from student_posts where id = ${id} returning video_id`;
  if (!row) return false;
  if (row.video_id) await deleteVideo(row.video_id);
  return true;
}

/* ---------------------------------------------------------------
   Videos. An upload goes: prepare (a row and a signed address) ->
   the browser sends the file to the store -> complete (checked, ready).
---------------------------------------------------------------- */

/** What the uploader's browser says about the file it is about to send. */
export const VideoInput = z.object({
  type: z.enum(Object.keys(VIDEO_TYPES) as [string, ...string[]], {
    error: 'That file is not a video this site can play. Use an MP4 or MOV video (the kind a phone records).',
  }),
  size: z.number().int().positive('That file is empty.'),
});

export class VideoTooLargeError extends Error {}

/** Records a video that is about to be uploaded and returns where to send it. */
export async function prepareVideo(input: { type: string; size: number }): Promise<{ id: string; uploadUrl: string }> {
  if (input.size > maxVideoBytes()) throw new VideoTooLargeError();
  await ensureSchema();
  const id = randomUUID();
  const key = `videos/${id}.${(VIDEO_TYPES as Record<string, string>)[input.type]}`;
  await sql()`
    insert into student_videos (id, storage_key, content_type, size_bytes)
    values (${id}, ${key}, ${input.type}, ${input.size})`;
  return { id, uploadUrl: uploadUrl(key, input.size) };
}

/**
 * Marks an uploaded video ready once the store holds exactly the announced
 * number of bytes. Returns false (and forgets the video) otherwise.
 */
export async function completeVideo(
  id: string,
  details: { poster: Buffer | null; width: number | null; height: number | null },
): Promise<boolean> {
  await ensureSchema();
  const [row] = await sql()<{ storage_key: string; size_bytes: string }[]>`
    select storage_key, size_bytes from student_videos where id = ${id} and status = 'pending'`;
  if (!row) return false;
  const size = await storedSize(row.storage_key);
  if (size === null || size !== Number(row.size_bytes)) {
    await deleteVideo(id);
    return false;
  }
  await sql()`
    update student_videos
    set status = 'ready', poster = ${details.poster}, width = ${details.width}, height = ${details.height}
    where id = ${id}`;
  return true;
}

/** True when the id names a finished upload that no post uses yet. */
export async function isUnusedReadyVideo(id: string): Promise<boolean> {
  await ensureSchema();
  const rows = await sql()`
    select 1 from student_videos v
    where v.id = ${id} and v.status = 'ready' and not exists (select 1 from student_posts p where p.video_id = v.id)`;
  return rows.length > 0;
}

/** Where a ready video is stored, or null. */
export async function videoKey(id: string): Promise<string | null> {
  await ensureSchema();
  const [row] = await sql()<{ storage_key: string }[]>`
    select storage_key from student_videos where id = ${id} and status = 'ready'`;
  return row?.storage_key ?? null;
}

export async function videoPoster(id: string): Promise<Buffer | null> {
  await ensureSchema();
  const [row] = await sql()<{ poster: Buffer | null }[]>`
    select poster from student_videos where id = ${id} and status = 'ready'`;
  return row?.poster ?? null;
}

async function deleteVideo(id: string): Promise<void> {
  const [row] = await sql()<{ storage_key: string }[]>`delete from student_videos where id = ${id} returning storage_key`;
  if (!row) return;
  // The row is gone either way; a file left behind costs a little storage, not a broken page.
  await deleteStored(row.storage_key).catch((err) =>
    console.error('[students] could not delete a stored video:', err instanceof Error ? err.message : err),
  );
}

/**
 * Forgets uploads that were started and never used: an upload that was
 * abandoned, or one that finished but whose post was never saved. Run when
 * staff open the posts page.
 */
export async function pruneUnusedVideos(): Promise<void> {
  await ensureSchema();
  const rows = await sql()<{ id: string }[]>`
    select v.id from student_videos v
    where v.created_at < now() - interval '1 day'
      and not exists (select 1 from student_posts p where p.video_id = v.id)`;
  for (const row of rows) await deleteVideo(row.id);
}

/**
 * A still picture sent as a data URL ("data:image/jpeg;base64,..."), as bytes.
 * Null when it is missing, not a JPEG or too large: the video then has no still.
 */
export function posterFromDataUrl(value: unknown): Buffer | null {
  if (typeof value !== 'string') return null;
  const match = /^data:image\/jpeg;base64,([A-Za-z0-9+/]+=*)$/.exec(value);
  if (!match) return null;
  const bytes = Buffer.from(match[1], 'base64');
  // Every JPEG starts FF D8 FF.
  if (bytes.length < 4 || bytes.length > POSTER_MAX_BYTES || bytes[0] !== 0xff || bytes[1] !== 0xd8 || bytes[2] !== 0xff) return null;
  return bytes;
}
