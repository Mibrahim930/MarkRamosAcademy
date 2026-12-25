// What students may read: the lists behind the student home and its section
// pages. Staff write the posts through studentPosts.ts; every query that a
// student's page makes for a list or a count is here, so that the rule for
// what they may see yet is applied in one place (visibleSql below).
import { ensureSchema, sql } from './db';
import type { PostKind, StudentPost } from './studentPosts';
import { academyParts } from './time';

/** Who is reading, and when. */
export interface Reader {
  /** The academy's date today ('YYYY-MM-DD'). */
  today: string;
  /** Student.newSince: null on a first visit and for staff, when nothing is marked new. */
  newSince: Date | null;
}

export interface FeedPost extends StudentPost {
  /** The student could not have seen it on the last visit. */
  isNew: boolean;
}

/** The longest search, in characters. */
export const SEARCH_MAX = 80;

/**
 * What was typed in a search box, tidied: control characters (Postgres refuses
 * some) and runs of spaces become one space, and it is cut to SEARCH_MAX.
 */
export const cleanSearch = (typed: string | null): string =>
  [...(typed ?? '').replace(/[\s\p{Cc}]+/gu, ' ').trim()].slice(0, SEARCH_MAX).join('').trim();

/**
 * One ilike pattern per word, so "mount armbar" finds "Armbar from mount".
 * The characters ilike treats specially stand for themselves.
 */
export const searchPatterns = (search: string): string[] =>
  search
    .split(' ')
    .filter(Boolean)
    .map((word) => `%${word.replace(/[\\%_]/g, '\\$&')}%`);

interface Row {
  id: string;
  kind: PostKind;
  post_date: string;
  title: string;
  body: string;
  created_at: Date;
  pin_until: string | null;
  updated_at: Date | null;
  is_new: boolean;
  video_id: string | null;
  has_poster: boolean | null;
  width: number | null;
  height: number | null;
}

const toPost = (row: Row): FeedPost => ({
  id: row.id,
  kind: row.kind,
  date: row.post_date,
  title: row.title,
  body: row.body,
  createdAt: row.created_at,
  pinUntil: row.pin_until,
  updatedAt: row.updated_at,
  isNew: row.is_new,
  video: row.video_id
    ? { id: row.video_id, hasPoster: Boolean(row.has_poster), width: row.width, height: row.height }
    : null,
});

/** visibleToStudents (src/lib/studentText.ts) in SQL. test/studentFeed.test.ts holds the two together. */
export const visibleSql = (reader: Reader) => sql()`(p.kind = 'announcement' or p.post_date <= ${reader.today}::date)`;

/**
 * New since the last visit: posted after it (by when it was posted, because
 * coaches back-date), or posted before it but dated ahead, so still hidden then.
 */
const newSql = (reader: Reader) =>
  reader.newSince
    ? sql()`(p.created_at > ${reader.newSince} or (p.kind <> 'announcement' and p.post_date > ${academyParts(reader.newSince).date}::date))`
    : sql()`false`;

const matchSql = (search: string) => {
  const patterns = searchPatterns(search);
  return patterns.length ? sql()`(p.title || ' ' || p.body) ilike all(${patterns}::text[])` : sql()`true`;
};

const selectSql = (reader: Reader) => sql()`
  select p.id, p.kind, to_char(p.post_date, 'YYYY-MM-DD') as post_date, p.title, p.body, p.created_at,
         to_char(p.pin_until, 'YYYY-MM-DD') as pin_until, p.updated_at, ${newSql(reader)} as is_new,
         v.id as video_id, (v.poster is not null) as has_poster, v.width, v.height
  from student_posts p
  left join student_videos v on v.id = p.video_id and v.status = 'ready'
  where ${visibleSql(reader)}`;

/**
 * Posts of one kind, newest first, that match the search if there is one.
 * Asks for one more than `limit` to tell whether there are older ones.
 */
export async function listFeed(
  kind: PostKind,
  reader: Reader,
  { limit, offset = 0, search = '' }: { limit: number; offset?: number; search?: string },
): Promise<{ posts: FeedPost[]; more: boolean }> {
  await ensureSchema();
  const rows = await sql()<Row[]>`
    ${selectSql(reader)} and p.kind = ${kind} and ${matchSql(search)}
    order by p.post_date desc, p.created_at desc, p.id
    limit ${limit + 1} offset ${offset}`;
  return { posts: rows.slice(0, limit).map(toPost), more: rows.length > limit };
}

/** How many posts of one kind match a search. */
export async function countMatches(kind: PostKind, reader: Reader, search: string): Promise<number> {
  await ensureSchema();
  const [row] = await sql()<{ n: number }[]>`
    select count(*)::int as n from student_posts p
    where ${visibleSql(reader)} and p.kind = ${kind} and ${matchSql(search)}`;
  return row.n;
}

/** How many posts of any kind are new to the reader. */
export async function countNew(reader: Reader): Promise<number> {
  if (!reader.newSince) return 0;
  await ensureSchema();
  const [row] = await sql()<{ n: number }[]>`
    select count(*)::int as n from student_posts p where ${visibleSql(reader)} and ${newSql(reader)}`;
  return row.n;
}

/** The announcement pinned to the top of the home today; the last one posted if there are several. */
export async function pinnedAnnouncement(reader: Reader): Promise<FeedPost | null> {
  await ensureSchema();
  const [row] = await sql()<Row[]>`
    ${selectSql(reader)} and p.kind = 'announcement' and p.pin_until >= ${reader.today}::date
    order by p.created_at desc
    limit 1`;
  return row ? toPost(row) : null;
}
