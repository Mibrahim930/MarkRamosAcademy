// What students may read: the lists behind the student home and its section
// pages. Staff write the posts through studentPosts.ts; every query that a
// student's page makes for a list or a count is here, so that the rule for
// what they may see yet is applied in one place (visibleSql below).
import { ensureSchema, sql } from './db';
import type { LibrarySection } from '../lib/library';
import { LEFT_MAX_SECONDS, LEFT_SHARE, STARTED_SECONDS, type Place } from '../lib/watching';
import {
  matchSql,
  POST_KINDS,
  postColumns,
  postsWithVideo,
  sectionOf,
  standsSql,
  titledFirst,
  toPost,
  type Found,
  type PostKind,
  type PostRow,
  type StudentPost,
} from './studentPosts';
import type { Student } from './students';
import { academyParts, addDays } from './time';

/** Who is reading, and when. */
export interface Reader {
  /** The academy's date today ('YYYY-MM-DD'). */
  today: string;
  /** Null for staff and for a visitor of an open preview: to them nothing is new, started or watched. */
  studentId: string | null;
  /** What came after this is new to the student until they open it. */
  newFrom: Date | null;
}

/** This long a post may be marked new, when the student never opens it: so the marks cannot pile up for ever. */
export const NEW_DAYS = 14;

export const readerFor = (student: Pick<Student, 'id' | 'createdAt'> | null, today: string, now = Date.now()): Reader => ({
  today,
  studentId: student?.id ?? null,
  // Not what was there before the account was made: a new student would find a whole library "New".
  newFrom: student && new Date(Math.max(student.createdAt.getTime(), now - NEW_DAYS * 24 * 60 * 60 * 1000)),
});

export interface FeedPost extends StudentPost {
  /** New to the student, who has not opened it (isNewTo). */
  isNew: boolean;
  /** The student has watched its video. */
  watched: boolean;
  /** Where the student stopped in its video; null when they have not played it. */
  place: Place | null;
}

/** The longest search, in characters. */
export const SEARCH_MAX = 80;

/**
 * What was typed in a search box, tidied: control characters (Postgres refuses
 * some) and runs of spaces become one space, and it is cut to SEARCH_MAX.
 */
export const cleanSearch = (typed: string | null): string =>
  [...(typed ?? '').replace(/[\s\p{Cc}]+/gu, ' ').trim()].slice(0, SEARCH_MAX).join('').trim();

interface Row extends PostRow {
  opened: boolean;
  watched: boolean | null;
  stopped_s: number | null;
  length_s: number | null;
}

const toFeedPost = (reader: Reader, row: Row): FeedPost => {
  const post = toPost(row);
  return {
    ...post,
    isNew: isNewTo(reader, post, row.opened),
    watched: Boolean(row.watched),
    place: row.stopped_s === null || row.length_s === null ? null : { at: row.stopped_s, length: row.length_s },
  };
};

/**
 * What students may see, as a condition on a post `p`: it stands (staff have not
 * deleted it), and its day has come, which is visibleToStudents
 * (src/lib/studentText.ts) in SQL. test/studentFeed.test.ts holds the two
 * together. This is the only place the rule is written in SQL: studentSaves.ts
 * and studentProgress.ts use it too.
 */
export const visibleSql = (reader: Pick<Reader, 'today'>) =>
  sql()`(${standsSql()} and (p.kind = 'announcement' or p.post_date <= ${reader.today}::date))`;

/**
 * Whether students could first see a post after this moment: it was posted
 * later (by when it was posted, because coaches back-date), or posted before
 * but dated ahead, so still hidden then.
 */
export const cameAfter = (since: Date, post: Pick<StudentPost, 'kind' | 'createdAt' | 'date'>): boolean =>
  post.createdAt > since || (post.kind !== 'announcement' && post.date > academyParts(since).date);

/**
 * Whether a post is marked "New": it came in the last NEW_DAYS, its own date is
 * no older than that, and the student has not opened it. (The academy puts up
 * sixty old videos in a day: they stand among the old ones, by their dates, and
 * nobody would find what is marked there.) The one rule for the marks and for the
 * number on the home (countNew), for every kind of post and however often they come.
 */
export const isNewTo = (
  { newFrom, today }: Pick<Reader, 'newFrom' | 'today'>,
  post: Pick<StudentPost, 'kind' | 'createdAt' | 'date'>,
  opened: boolean,
): boolean => !opened && newFrom !== null && cameAfter(newFrom, post) && post.date >= addDays(today, -NEW_DAYS);
/** The same in SQL, but for whether it was opened, on a post `p`. test/studentFeed.test.ts holds the two together. */
export const isNewSql = (newFrom: Date, today: string) => sql()`
  (p.created_at > ${newFrom} or (p.kind <> 'announcement' and p.post_date > ${academyParts(newFrom).date}::date))
  and p.post_date >= ${addDays(today, -NEW_DAYS)}::date`;

/**
 * What the student knows of a post `p` with the video `v` (student_progress as
 * `w`). A place and a tick are the video's: they say nothing of another one
 * that staff have put in its place.
 */
const watchColumns = () => sql()`
  (w.post_id is not null) as opened, (w.video_id = v.id and w.watched_at is not null) as watched,
  case when w.video_id = v.id then w.stopped_s end as stopped_s, case when w.video_id = v.id then w.length_s end as length_s`;
const watchJoin = (reader: Reader) => sql()`left join student_progress w on w.post_id = p.id and w.student_id = ${reader.studentId}::uuid`;

/**
 * A video that was begun and not seen to its end: resumeFrom (src/lib/watching.ts)
 * in SQL, on a row `w`. test/studentFeed.test.ts holds the two together.
 */
export const startedSql = () =>
  sql()`(w.stopped_s >= ${STARTED_SECONDS}::real and w.length_s - w.stopped_s > least(w.length_s * ${LEFT_SHARE}::real, ${LEFT_MAX_SECONDS}::real))`;

/** The order of a list: newest first, and after a search those with it in their title before the rest. */
export const orderSql = (found?: Found) => sql()`${titledFirst(found)} p.post_date desc, p.created_at desc, p.id`;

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
  /** What a search found; without a search every post counts. */
  found?: Found;
  position?: string;
  program?: string;
}

/** The kinds of post a feed lists. */
export const kindsIn = (feed: Feed): PostKind[] => POST_KINDS.filter((kind) => kind === feed || sectionOf(kind) === feed);

/** The posts of one feed or several, as a condition on a post `p`. */
export const feedSql = (...feeds: Feed[]) => sql()`p.kind in ${sql()(feeds.flatMap(kindsIn))}`;

export const filterSql = ({ found, position = '', program = '' }: FeedFilter) => sql()`
  ${matchSql(found)}
  and ${position ? sql()`p.position = ${position}` : sql()`true`}
  and ${program ? sql()`p.program = ${program}` : sql()`true`}`;

const selectSql = (reader: Reader) => sql()`
  select ${postColumns()}, ${watchColumns()}
  from ${postsWithVideo()} ${watchJoin(reader)}
  where ${visibleSql(reader)}`;

/**
 * The posts of a feed, newest first (after a search those with it in the title before the rest), that match the search and the filters if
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
    order by ${orderSql(filter.found)}
    limit ${limit + 1} offset ${offset}`;
  return { posts: rows.slice(0, limit).map((row) => toFeedPost(reader, row)), more: rows.length > limit };
}

/** How many posts of a feed match a search and the filters. */
export async function countMatches(feed: Feed, reader: Reader, filter: FeedFilter): Promise<number> {
  await ensureSchema();
  const [row] = await sql()<{ n: number }[]>`
    select count(*)::int as n from student_posts p
    where ${visibleSql(reader)} and ${feedSql(feed)} and ${filterSql(filter)}`;
  return row.n;
}

/** How many of the posts on each of these lists are marked new to the student (isNewTo). */
export async function countNew<F extends Feed>(feeds: readonly F[], reader: Reader): Promise<Record<F, number>> {
  const counts = Object.fromEntries(feeds.map((feed) => [feed, 0])) as Record<F, number>;
  if (!reader.newFrom) return counts;
  await ensureSchema();
  const rows = await sql()<{ kind: PostKind; n: number }[]>`
    select p.kind, count(*)::int as n
    from student_posts p ${watchJoin(reader)}
    where ${visibleSql(reader)} and ${feedSql(...feeds)} and ${isNewSql(reader.newFrom, reader.today)} and w.post_id is null
    group by p.kind`;
  for (const { kind, n } of rows) counts[feeds.find((feed) => kindsIn(feed).includes(kind))!] += n;
  return counts;
}

/** The videos of these feeds that the student began and has not watched, the one played last first. */
export async function listUnfinished(feeds: readonly Feed[], reader: Reader, limit: number): Promise<FeedPost[]> {
  if (!reader.studentId) return [];
  await ensureSchema();
  const rows = await sql()<Row[]>`
    ${selectSql(reader)} and ${feedSql(...feeds)} and w.video_id = v.id and w.watched_at is null and ${startedSql()}
    order by w.played_at desc
    limit ${limit}`;
  return rows.map((row) => toFeedPost(reader, row));
}

/** The announcement pinned to the top of the home today; the last one posted if there are several. */
export async function pinnedAnnouncement(reader: Reader): Promise<FeedPost | null> {
  await ensureSchema();
  const [row] = await sql()<Row[]>`
    ${selectSql(reader)} and p.kind = 'announcement' and p.pin_until >= ${reader.today}::date
    order by p.created_at desc
    limit 1`;
  return row ? toFeedPost(reader, row) : null;
}

/** The announcements in the banner on the home, `max` at the most: the pinned one, then the others in the order they come. Each stands there once. */
export const bannerRows = <P extends Pick<StudentPost, 'id'>>(pinned: P | null, newest: readonly P[], max: number): P[] =>
  [...(pinned ? [pinned] : []), ...newest.filter(({ id }) => id !== pinned?.id)].slice(0, max);
