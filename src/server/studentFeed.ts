// What students may read: the lists behind the student home and its section
// pages. Staff write the posts through studentPosts.ts; every query that a
// student's page makes for a list or a count is here, so that the rule for
// what they may see yet is applied in one place (visibleSql below).
import { ensureSchema, sql } from './db';
import { labelMatches, type LibrarySection } from '../lib/library';
import { POST_KINDS, postColumns, postsWithVideo, sectionOf, toPost, type PostKind, type PostRow, type StudentPost } from './studentPosts';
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

interface Row extends PostRow {
  is_new: boolean;
}

const toFeedPost = (row: Row): FeedPost => ({ ...toPost(row), isNew: row.is_new });

/**
 * visibleToStudents (src/lib/studentText.ts) in SQL, as a condition on a post
 * `p`. test/studentFeed.test.ts holds the two together. This is the only place
 * the rule is written in SQL: studentSaves.ts uses it too.
 */
export const visibleSql = (reader: Pick<Reader, 'today'>) =>
  sql()`(p.kind = 'announcement' or p.post_date <= ${reader.today}::date)`;

/**
 * New since the last visit: posted after it (by when it was posted, because
 * coaches back-date), or posted before it but dated ahead, so still hidden then.
 */
const newSql = (reader: Reader) =>
  reader.newSince
    ? sql()`(p.created_at > ${reader.newSince} or (p.kind <> 'announcement' and p.post_date > ${academyParts(reader.newSince).date}::date))`
    : sql()`false`;

/**
 * Every word of the search must be in the title or the notes, or in the name
 * of the post's position or program: "takedown" finds what is filed under
 * Takedowns, whatever its title. "Competition" finds every competition video.
 */
const matchSql = (search: string) => {
  const words = search.split(' ').filter(Boolean);
  const patterns = searchPatterns(search);
  return patterns.reduce((all, pattern, i) => {
    const labelled = labelMatches(words[i]);
    return sql()`${all} and ((p.title || ' ' || p.body) ilike ${pattern}
      or p.position = any(${labelled.positions}::text[]) or p.program = any(${labelled.programs}::text[])
      or p.kind = any(${labelled.kinds}::text[]))`;
  }, sql()`true`);
};

/** One kind of post, or one section of the library (src/lib/library.ts). */
export type Feed = PostKind | LibrarySection;

/**
 * What the student home is made of. The competition videos are not in it: they
 * are found in the library's own section and nowhere on the home (the owner's
 * word), so the home does not count them as new either.
 */
export const HOME_FEEDS = ['technique', 'announcement'] as const satisfies readonly Feed[];

/** Which posts of a feed to list or count: a search, and the library's filters (src/lib/library.ts). */
export interface FeedFilter {
  search?: string;
  position?: string;
  program?: string;
}

/** The kinds of post a feed lists. */
export const kindsIn = (feed: Feed): PostKind[] => POST_KINDS.filter((kind) => kind === feed || sectionOf(kind) === feed);

/** The posts of one feed or several, as a condition on a post `p`. */
export const feedSql = (...feeds: Feed[]) => sql()`p.kind in ${sql()(feeds.flatMap(kindsIn))}`;

const filterSql = ({ search = '', position = '', program = '' }: FeedFilter) => sql()`
  ${matchSql(search)}
  and ${position ? sql()`p.position = ${position}` : sql()`true`}
  and ${program ? sql()`p.program = ${program}` : sql()`true`}`;

const selectSql = (reader: Reader) => sql()`
  select ${postColumns()}, ${newSql(reader)} as is_new
  from ${postsWithVideo()}
  where ${visibleSql(reader)}`;

/**
 * The posts of a feed, newest first, that match the search and the filters if
 * there are any. Asks for one more than `limit` to tell whether there are older ones.
 */
export async function listFeed(
  feed: Feed,
  reader: Reader,
  { limit, offset = 0, ...filter }: { limit: number; offset?: number } & FeedFilter,
): Promise<{ posts: FeedPost[]; more: boolean }> {
  await ensureSchema();
  const rows = await sql()<Row[]>`
    ${selectSql(reader)} and ${feedSql(feed)} and ${filterSql(filter)}
    order by p.post_date desc, p.created_at desc, p.id
    limit ${limit + 1} offset ${offset}`;
  return { posts: rows.slice(0, limit).map(toFeedPost), more: rows.length > limit };
}

/** How many posts of a feed match a search and the filters. */
export async function countMatches(feed: Feed, reader: Reader, filter: FeedFilter): Promise<number> {
  await ensureSchema();
  const [row] = await sql()<{ n: number }[]>`
    select count(*)::int as n from student_posts p
    where ${visibleSql(reader)} and ${feedSql(feed)} and ${filterSql(filter)}`;
  return row.n;
}

/** How many posts of these feeds are new to the reader. */
export async function countNew(feeds: readonly Feed[], reader: Reader): Promise<number> {
  if (!reader.newSince) return 0;
  await ensureSchema();
  const [row] = await sql()<{ n: number }[]>`
    select count(*)::int as n from student_posts p where ${visibleSql(reader)} and ${feedSql(...feeds)} and ${newSql(reader)}`;
  return row.n;
}

/** The announcement pinned to the top of the home today; the last one posted if there are several. */
export async function pinnedAnnouncement(reader: Reader): Promise<FeedPost | null> {
  await ensureSchema();
  const [row] = await sql()<Row[]>`
    ${selectSql(reader)} and p.kind = 'announcement' and p.pin_until >= ${reader.today}::date
    order by p.created_at desc
    limit 1`;
  return row ? toFeedPost(row) : null;
}
