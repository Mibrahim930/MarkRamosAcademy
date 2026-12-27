// What students see in the student area: the move of the day, videos from
// classes and competitions, and announcements. Staff write them on /admin/student-posts/.
// A post may carry one uploaded video (src/server/media.mjs keeps the file).
import { randomUUID } from 'node:crypto';
import type postgres from 'postgres';
import { z } from 'zod';
import type { ClassSlot, Day } from '../data/schedule';
import { cleanPosition, cleanProgram, labelsIn, type LibrarySection } from '../lib/library';
import { POST_FUTURE_DAYS_MAX, type SameDay } from '../lib/studentText';
import { ensureSchema, sql, withTimeout } from './db';
import { deleteStored, maxVideoBytes, mediaEnabled, PLAYBACK_TTL_SECONDS, storedSize, uploadUrl, VIDEO_TYPES } from './media.mjs';
import { academyParts, addDays, formatDateLong, isIsoDate } from './time';

/** The database knows this list too: a new kind also goes into the check in src/server/db.ts ("[posts]"). */
export const POST_KINDS = ['move', 'class', 'competition', 'announcement'] as const;
export type PostKind = (typeof POST_KINDS)[number];

/** The section of the library a kind is listed in (src/lib/library.ts); null for an announcement, which is in none. */
export const sectionOf = (kind: PostKind): LibrarySection | null =>
  kind === 'announcement' ? null : kind === 'competition' ? 'competition' : 'technique';

/** The kinds that are nothing without a video. A move of the day may be words only. */
export const needsVideo = (kind: PostKind): boolean => kind === 'class' || kind === 'competition';

/** The kind an address asks for (?kind=class); null for all of them, and for anything else. */
export const cleanKind = (asked: string | null): PostKind | null => POST_KINDS.find((kind) => kind === asked) ?? null;

/** How each kind is named to staff and students. */
export const KIND_LABELS: Record<PostKind, string> = {
  move: 'Move of the day',
  class: 'Class video',
  competition: 'Competition video',
  announcement: 'Announcement',
};

export const POST_TITLE_MAX = 100;
export const POST_BODY_MAX = 2000;
/** How many days ahead an announcement may be kept at the top of the student home. */
export const PIN_DAYS_MAX = 60;
/**
 * The oldest date a competition video may have. Coaches competed long before
 * the academy opened; a year before this one is a slip of the keyboard ("1919").
 */
export const COMPETITION_DATE_MIN = '1990-01-01';
/** A deleted post is kept this long, out of every student's sight, before it is deleted for good. */
export const RESTORE_DAYS = 7;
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
  /** 'YYYY-MM-DD': the day the move, class or match was, or the day the announcement is for. */
  date: string;
  title: string;
  body: string;
  video: PostVideo | null;
  createdAt: Date;
  /** An announcement shown at the top of the student home through this day ('YYYY-MM-DD'); null for none. */
  pinUntil: string | null;
  /** When staff last edited the post; null if never. */
  updatedAt: Date | null;
  /** How the library sorts it (src/lib/library.ts): what it teaches and who it is for. Null for none. */
  position: string | null;
  program: string | null;
  /** Another one with every save: that save's id, '' for a post nobody has saved since there are versions. */
  version: string;
}

/** Pasted text can carry null characters, which nobody sees and the database refuses. */
export const cleanTitle = (text: string): string => text.replaceAll('\0', '').trim();

/**
 * Notes as they are stored. A form sends every line break as two characters
 * (CR LF) while the browser counts it as one, so notes the page accepted
 * would be too long here unless they are put back to one.
 */
export const cleanNotes = (text: string): string => cleanTitle(text.replace(/\r\n?/g, '\n'));

/** The post form as staff fill it in. The messages are written for staff. */
export const PostInput = z.object({
  kind: z.enum(POST_KINDS, { error: 'Choose what kind of post this is.' }),
  // A year typed as "19" arrives as 0019, which is not a real date here.
  date: z.string().refine(isIsoDate, {
    error: ({ input }) => (input ? 'That is not a real date. Type the year with four digits.' : 'Choose a date.'),
  }),
  title: z
    .string()
    .transform(cleanTitle)
    .pipe(z.string().min(1, 'Enter a title.').max(POST_TITLE_MAX, `Keep the title to ${POST_TITLE_MAX} characters or fewer.`)),
  body: z
    .string()
    .transform(cleanNotes)
    .pipe(z.string().max(POST_BODY_MAX, `Keep the text to ${POST_BODY_MAX} characters or fewer.`)),
  /** Only an announcement keeps it (see pinFor); '' for none. */
  pinUntil: z
    .string()
    .trim()
    .refine((value) => value === '' || isIsoDate(value), 'Choose a real date for the top of the student home, or leave it empty.')
    .default(''),
  /** Each kind keeps the ones it can have (see labelsFor); '' for none, and for anything not on the lists. */
  position: z.string().default('').transform(cleanPosition),
  program: z.string().default('').transform(cleanProgram),
});
export type PostFields = z.output<typeof PostInput>;

/* ---------------------------------------------------------------
   Rules about dates. All dates are academy-local 'YYYY-MM-DD' strings, which
   compare as text; `today` is academyParts().date.
---------------------------------------------------------------- */

/** The same day in another year. Only ever compared as text, so February 29 needs no care. */
const yearsFrom = (date: string, years: number) => `${String(Number(date.slice(0, 4)) + years).padStart(4, '0')}${date.slice(4)}`;

/** 'Monday, January 4', with the year added when it is not this year. */
export const formatPostDate = (date: string, today: string): string =>
  formatDateLong(date) + (date.slice(0, 4) === today.slice(0, 4) ? '' : `, ${date.slice(0, 4)}`);

/** 'January 9', with the year added when it is not this year. */
export const formatPostDay = (date: string, today: string): string => formatPostDate(date, today).replace(/^\w+, /, '');

/**
 * What is wrong with a post's date, in words for staff, or null. A date far
 * ahead would keep a move first in the list for years. An old match may be
 * posted; anything else more than a year back is taken for a mistake. `kept`
 * is the post as it is now: correcting the title of an old post must stay
 * possible, but an old match does not become an old move by changing its kind.
 */
export function postDateProblem(kind: PostKind, date: string, today: string, kept?: Pick<StudentPost, 'kind' | 'date'>): string | null {
  if (kind === 'announcement') {
    if (date > yearsFrom(today, 1)) return 'An announcement can be dated up to a year ahead. Check the year.';
  } else {
    const last = addDays(today, POST_FUTURE_DAYS_MAX);
    if (date > last) {
      const what = kind === 'move' ? 'A move' : `A ${KIND_LABELS[kind].toLowerCase()}`;
      return `${what} can be dated up to ${POST_FUTURE_DAYS_MAX} days ahead. The last day you can choose is ${formatPostDate(last, today)}.`;
    }
  }
  if (kind === 'competition') {
    return date < COMPETITION_DATE_MIN ? `A competition video can be dated back to ${COMPETITION_DATE_MIN.slice(0, 4)}. Check the year.` : null;
  }
  if (date < yearsFrom(today, -1) && !(kept?.date === date && kept.kind !== 'competition')) {
    return 'That date is more than a year ago, and only a competition video can be that old. Check the year, or what kind of post this is.';
  }
  return null;
}

/** What is wrong with the last day an announcement is to stay at the top, or null. '' means it is not kept there. */
export function pinProblem(pinUntil: string, today: string): string | null {
  if (pinUntil === '') return null;
  if (pinUntil < today) return 'The last day at the top has already passed. Choose today or later, or leave it empty.';
  const last = addDays(today, PIN_DAYS_MAX);
  if (pinUntil > last) {
    return `An announcement can stay at the top for up to ${PIN_DAYS_MAX} days. The last day you can choose is ${formatPostDate(last, today)}.`;
  }
  return null;
}

/** Whether a coach is asked before a move goes on a day that has one: not when the post is that day's move already. */
export const asksAboutDay = (input: Pick<StudentPost, 'kind' | 'date'>, kept?: Pick<StudentPost, 'kind' | 'date'> | null): boolean =>
  input.kind === 'move' && !(kept?.kind === 'move' && kept.date === input.date);

/**
 * What saving an edited post does to its video. `change` is what staff chose
 * on a post that showed a video, '' on a form that showed none; `videoId` is
 * the video sent with the form, `current` the one on the post now, which may
 * differ from what the form showed: another tab, or a first try that was
 * saved and whose answer got lost.
 */
export function videoPlan(
  change: string,
  videoId: string,
  current: string | null,
): { video: string | null } | { problem: 'choose' | 'changed' } {
  if (change === 'remove') return { video: null };
  if (change === 'keep') return { video: current };
  if (change === 'replace') return videoId ? { video: videoId } : { problem: 'choose' };
  if (!videoId || videoId === current) return { video: current };
  // Staff never saw the video that is there now, so they cannot have meant to replace it.
  return current ? { problem: 'changed' } : { video: videoId };
}

/** One try to save a post. */
export interface Edition {
  /** The version the form was filled in from. */
  seen: string;
  /** Earlier tries with this text whose answer never came: one of them may have been saved. */
  tried: readonly string[];
  /** The id of this try, which becomes the version it saves. */
  save: string;
}

/**
 * Whether a try may save over what the post is now: only when nobody else has
 * saved it since the form was filled in. What this form saved itself does not
 * count, when the answer got lost on the way. Another tab with the same text is
 * somebody else: it may say less by now.
 */
export const mayOverwrite = (version: string, { seen, tried, save }: Edition): boolean => version === seen || version === save || tried.includes(version);

/** The day to store: only an announcement is kept at the top. */
export const pinFor = (input: PostFields): string | null => (input.kind === 'announcement' && input.pinUntil ? input.pinUntil : null);

/** The library labels to store: those of the kind's section. An announcement is not in the library and has none. */
export function labelsFor(input: Pick<PostFields, 'kind' | 'position' | 'program'>): { position: string | null; program: string | null } {
  const section = sectionOf(input.kind);
  const labels = section ? labelsIn(section, input) : null;
  return { position: labels?.position || null, program: labels?.program || null };
}

/**
 * Today's classes as titles for a class video: the class that finished most
 * recently first (the one just filmed), then the rest in the order they start.
 * Two classes with the same name are one title.
 */
export function classTitles(classes: readonly ClassSlot[], weekday: Day, time: string): string[] {
  const todays = classes.filter((c) => c.day === weekday);
  const finished = todays.filter((c) => c.end <= time).sort((a, b) => b.end.localeCompare(a.end));
  const others = todays.filter((c) => c.end > time).sort((a, b) => a.start.localeCompare(b.start));
  return [...new Set([...finished, ...others].map((c) => c.name))];
}

/** A post as the queries below and in studentFeed.ts and studentSaves.ts read it. */
export interface PostRow {
  id: string;
  kind: PostKind;
  post_date: string;
  title: string;
  body: string;
  created_at: Date;
  pin_until: string | null;
  updated_at: Date | null;
  position: string | null;
  program: string | null;
  version: string | null;
  video_id: string | null;
  has_poster: boolean | null;
  width: number | null;
  height: number | null;
}
type Row = PostRow;

/**
 * A post `p` that stands: staff have not deleted it. Deleting only puts a post
 * away at first (deletePost), so whatever reads posts asks for this, or for
 * visibleSql (studentFeed.ts), which has it in it. test/deletedPosts.test.ts
 * looks for a query that does neither.
 */
export const standsSql = () => sql()`p.deleted_at is null`;

/**
 * Every query that reads posts is built from these two, so that what counts
 * as a post's video is said once: a finished upload that has not been
 * discarded. `p` is the post and `v` its video.
 */
export const postColumns = () => sql()`
  p.id, p.kind, to_char(p.post_date, 'YYYY-MM-DD') as post_date, p.title, p.body, p.created_at,
  to_char(p.pin_until, 'YYYY-MM-DD') as pin_until, p.updated_at, p.position, p.program, p.version,
  v.id as video_id, (v.poster is not null) as has_poster, v.width, v.height`;
export const postsWithVideo = () => sql()`
  student_posts p
  left join student_videos v on v.id = p.video_id and v.status = 'ready' and v.discarded_at is null`;

export const toPost = (row: PostRow): StudentPost => ({
  id: row.id,
  kind: row.kind,
  date: row.post_date,
  title: row.title,
  body: row.body,
  createdAt: row.created_at,
  pinUntil: row.pin_until,
  updatedAt: row.updated_at,
  position: row.position,
  program: row.program,
  version: row.version ?? '',
  video: row.video_id
    ? { id: row.video_id, hasPoster: Boolean(row.has_poster), width: row.width, height: row.height }
    : null,
});

/** The posts that a search found (src/server/studentSearch.ts). */
export interface Found {
  ids: string[];
  /** Those that have all of it in their title. */
  titled: string[];
}
export const matchSql = (found: Found | undefined) => (found ? sql()`p.id = any(${found.ids}::uuid[])` : sql()`true`);
/** What has the search in its title comes before what has it only in the notes. */
export const titledFirst = (found: Found | undefined) => (found?.titled.length ? sql()`p.id = any(${found.titled}::uuid[]) desc,` : sql()``);

/**
 * Posts of the given kinds for staff, those dated ahead too, newest first
 * (after a search those with it in the title before the rest). Asks for one
 * more than `limit` so the caller can tell whether there are older ones.
 */
export async function listPosts(
  kinds: readonly PostKind[],
  limit: number,
  offset = 0,
  found?: Found,
): Promise<{ posts: StudentPost[]; more: boolean }> {
  await ensureSchema();
  const rows = await sql()<Row[]>`
    select ${postColumns()} from ${postsWithVideo()}
    where ${standsSql()} and p.kind in ${sql()(kinds as PostKind[])} and ${matchSql(found)}
    order by ${titledFirst(found)} p.post_date desc, p.created_at desc, p.id
    limit ${limit + 1} offset ${offset}`;
  return { posts: rows.slice(0, limit).map(toPost), more: rows.length > limit };
}

/** One post, or null when it is not there (any more), or deleted. */
export async function getPost(id: string): Promise<StudentPost | null> {
  await ensureSchema();
  const [row] = await sql()<Row[]>`select ${postColumns()} from ${postsWithVideo()} where p.id = ${id} and ${standsSql()}`;
  return row ? toPost(row) : null;
}

/**
 * The moves of the day that there are from a day on, other than one post, by
 * date. A coach is told before a second one goes on the same day, and which of
 * them students will see first: the one that was posted last, as everywhere. `made`
 * is when this one was posted; null for a new one, which will be the last.
 */
export async function movesFrom(date: string, except: string, made: Date | null): Promise<Record<string, SameDay>> {
  await ensureSchema();
  const rows = await sql()<{ date: string; title: string; created_at: Date }[]>`
    select to_char(p.post_date, 'YYYY-MM-DD') as date, p.title, p.created_at from student_posts p
    where ${standsSql()} and p.kind = 'move' and p.post_date >= ${date}::date and p.id <> ${except}
    order by p.created_at desc`;
  const moves: Record<string, SameDay> = {};
  for (const { date, title, created_at } of rows) {
    // The newest of a day comes first.
    moves[date] ??= { titles: [], first: made && created_at > made ? title : null };
    moves[date].titles.push(title);
  }
  return moves;
}

/** True when the post with this id is already exactly this: the same form, sent twice. */
export async function isSamePost(id: string, input: PostFields, videoId: string | null): Promise<boolean> {
  const post = await getPost(id);
  return (
    post !== null &&
    post.kind === input.kind &&
    post.date === input.date &&
    post.title === input.title &&
    post.body === input.body &&
    post.pinUntil === pinFor(input) &&
    post.position === labelsFor(input).position &&
    post.program === labelsFor(input).program &&
    (post.video?.id ?? null) === videoId
  );
}

type VideoProblem = 'video-missing' | 'video-used';

/**
 * Claims a video for a post, inside the transaction that saves the post. The
 * row is locked first and the posts are asked afterwards, so a discard or
 * another post at the same moment waits and then sees the outcome.
 */
async function claimVideo(tx: postgres.TransactionSql, videoId: string, postId: string): Promise<VideoProblem | null> {
  const [video] = await tx`
    select 1 from student_videos where id = ${videoId} and status = 'ready' and discarded_at is null for update`;
  if (!video) return 'video-missing';
  const [post] = await tx`select 1 from student_posts where video_id = ${videoId} and id <> ${postId}`;
  return post ? 'video-used' : null;
}

/**
 * Saves a new post. The id comes with the form, so a form that arrives twice
 * (a double tap, or a second try because the answer to the first was lost)
 * finds its own post: 'exists'.
 */
export async function createPost(
  input: PostFields,
  videoId: string | null,
  id: string = randomUUID(),
  version: string = id,
): Promise<'saved' | 'exists' | VideoProblem> {
  await ensureSchema();
  return sql().begin(async (tx) => {
    if (videoId) {
      const problem = await claimVideo(tx, videoId, id);
      if (problem) return problem;
    }
    const labels = labelsFor(input);
    const rows = await tx`
      insert into student_posts (id, version, kind, post_date, title, body, video_id, pin_until, position, program)
      values (${id}, ${version}, ${input.kind}, ${input.date}, ${input.title}, ${input.body}, ${videoId}, ${pinFor(input)}, ${labels.position}, ${labels.program})
      on conflict (id) do nothing
      returning id`;
    return rows.length > 0 ? 'saved' : 'exists';
  });
}

/**
 * Saves an edited post with `videoId` as its video (null for none), unless
 * somebody else has saved it since the form was filled in: then nothing is
 * touched ('changed'). The old video is deleted only once the post is
 * saved without it; 'video-left' says the post is saved but the store refused
 * to delete the old file (pruneUnusedVideos tries again).
 *
 * With `offerOld` a video taken off is not deleted but offered again
 * (waitingVideos): for a new post whose form is sent again after its first
 * answer got lost, with corrections.
 */
export async function updatePost(
  id: string,
  input: PostFields,
  videoId: string | null,
  edition: Edition,
  { offerOld = false } = {},
): Promise<'saved' | 'video-left' | 'gone' | 'changed' | VideoProblem> {
  await ensureSchema();
  const result = await sql().begin(async (tx) => {
    const [row] = await tx<{ video_id: string | null; version: string | null }[]>`
      select p.video_id, p.version from student_posts p where p.id = ${id} and ${standsSql()} for update`;
    if (!row) return 'gone' as const;
    if (!mayOverwrite(row.version ?? '', edition)) return 'changed' as const;
    if (videoId && videoId !== row.video_id) {
      const problem = await claimVideo(tx, videoId, id);
      if (problem) return problem;
    }
    await tx`
      update student_posts
      set kind = ${input.kind}, post_date = ${input.date}, title = ${input.title}, body = ${input.body},
          pin_until = ${pinFor(input)}, position = ${labelsFor(input).position}, program = ${labelsFor(input).program},
          video_id = ${videoId}, version = ${edition.save}, updated_at = now()
      where id = ${id}`;
    return row;
  });
  if (typeof result === 'string') return result;
  if (offerOld || !result.video_id || result.video_id === videoId) return 'saved';
  return (await discardVideo(result.video_id)) === 'later' ? 'video-left' : 'saved';
}

/* ---------------------------------------------------------------
   Deleting. A deleted post is put away first: students no longer find it or its
   video, and nothing of it is touched, so that restoring it brings back all of
   it, the saves and notes under it too. After RESTORE_DAYS it is
   deleted for good.
---------------------------------------------------------------- */

/** Whether a post deleted then can still be restored. */
export const restorable = (deletedAt: Date, now = Date.now()): boolean => now - deletedAt.getTime() < RESTORE_DAYS * 24 * 60 * 60 * 1000;
/** The day a post deleted then is deleted for good, by the academy's calendar. */
export const goneOn = (deletedAt: Date): string => academyParts(new Date(deletedAt.getTime() + RESTORE_DAYS * 24 * 60 * 60 * 1000)).date;
/** restorable(), on a post `p` that is deleted. */
const restorableSql = () => sql()`p.deleted_at > now() - make_interval(days => ${RESTORE_DAYS})`;

/**
 * How many hours a student who has a video open can go on with it after its post
 * was deleted: the address they play it from works for that long (media.mjs), and
 * the file is still there. Deleting for good takes the file, and that ends it.
 */
export const PLAYS_ON_HOURS = PLAYBACK_TTL_SECONDS / 3600;
/** The same in words for the pages: "1 hour", "6 hours". */
export const PLAYS_ON_WORDS = `${PLAYS_ON_HOURS} hour${PLAYS_ON_HOURS === 1 ? '' : 's'}`;

/** Puts a post away; one that is put away already keeps its day. Says whether it has a video; null when it is not there. */
export async function deletePost(id: string): Promise<{ hasVideo: boolean } | null> {
  await ensureSchema();
  const [row] = await sql()<{ has_video: boolean }[]>`
    update student_posts set deleted_at = coalesce(deleted_at, now()) where id = ${id} returning video_id is not null as has_video`;
  return row ? { hasVideo: row.has_video } : null;
}

/** Brings a deleted post back as it was. False when it is too late for that. */
export async function restorePost(id: string): Promise<boolean> {
  await ensureSchema();
  const rows = await sql()`
    update student_posts p set deleted_at = null where p.id = ${id} and (${standsSql()} or ${restorableSql()}) returning 1`;
  return rows.length > 0;
}

export interface DeletedPost extends StudentPost {
  deletedAt: Date;
}

/**
 * The posts staff have deleted and that are not gone for good yet, the last one
 * first. Past its days one is only still here while its video is being deleted:
 * without a video there is nothing left to say of it.
 */
export async function listDeleted(): Promise<DeletedPost[]> {
  await ensureSchema();
  const rows = await sql()<(Row & { deleted_at: Date })[]>`
    select ${postColumns()}, p.deleted_at from ${postsWithVideo()}
    where p.deleted_at is not null and (p.video_id is not null or ${restorableSql()}) order by p.deleted_at desc, p.id`;
  return rows.map((row) => ({ ...toPost(row), deletedAt: row.deleted_at }));
}

/**
 * Deletes a deleted post for good and, with it, its video. From the first step
 * on nobody can restore it, so a post never comes back without its video. The
 * stored file goes before the record: if the store refuses, or is not
 * connected, the record stays, so the file is never left behind with nothing
 * pointing to it (a parent may have asked for it to come down). 'later' then:
 * pruneDeletedPosts tries again. 'restored': it stands, so nothing was done.
 */
export async function deletePostForGood(id: string): Promise<'deleted' | 'later' | 'restored'> {
  await ensureSchema();
  const [row] = await sql()<{ video_id: string | null }[]>`
    update student_posts set deleted_at = least(deleted_at, now() - make_interval(days => ${RESTORE_DAYS}))
    where id = ${id} and deleted_at is not null returning video_id`;
  if (!row) return (await getPost(id)) ? 'restored' : 'deleted';
  const [video] = await sql()<{ storage_key: string }[]>`select storage_key from student_videos where id = ${row.video_id}`;
  if (video && !(await removeFile(video.storage_key))) return 'later';
  await sql().begin(async (tx) => {
    await tx`delete from student_posts where id = ${id}`;
    if (row.video_id) {
      await tx`
        update student_videos v set discarded_at = now(), poster = null
        where v.id = ${row.video_id} and not exists (select 1 from student_posts p where p.video_id = v.id)`;
    }
  });
  if (row.video_id) await forgetOldRow(row.video_id);
  return 'deleted';
}

/**
 * Deletes for good what was deleted more than RESTORE_DAYS ago, and tries again
 * where the store refused. Run when staff open the posts page and by the
 * scheduler, so that it also happens when nobody opens it. How many are gone.
 */
export async function pruneDeletedPosts(): Promise<number> {
  await ensureSchema();
  const rows = await sql()<{ id: string }[]>`
    select p.id from student_posts p where p.deleted_at is not null and not ${restorableSql()}`;
  let gone = 0;
  for (const { id } of rows) if ((await deletePostForGood(id)) === 'deleted') gone++;
  return gone;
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

/** A file's size for staff: '412 MB', '2.4 GB', '2 GB'. */
export function sizeLabel(bytes: number): string {
  const mb = bytes / 1024 ** 2;
  if (mb >= 1000) return `${(mb / 1024).toFixed(1).replace(/\.0$/, '')} GB`;
  return `${Math.max(1, Math.round(mb))} MB`;
}

export const tooLargeMessage = (size: number, limit: number): string =>
  `That video is too large: ${sizeLabel(size)}, and the limit is ${sizeLabel(limit)}. Trim it in Photos, then choose it again.`;

/** Records a video that is about to be uploaded from this browser and returns where to send it. */
export async function prepareVideo(input: { type: string; size: number }, browser: string): Promise<{ id: string; uploadUrl: string }> {
  if (input.size > maxVideoBytes()) throw new VideoTooLargeError();
  await ensureSchema();
  const id = randomUUID();
  const key = `videos/${id}.${(VIDEO_TYPES as Record<string, string>)[input.type]}`;
  await sql()`
    insert into student_videos (id, storage_key, content_type, size_bytes, browser_id)
    values (${id}, ${key}, ${input.type}, ${input.size}, ${browser})`;
  return { id, uploadUrl: uploadUrl(key, input.size) };
}

/** How far an upload got, and when it was begun. */
export interface UploadState {
  /** 'ready': checked. 'arrived': the whole file is in the store, not checked yet. 'waiting': not there. 'gone': forgotten. */
  state: 'ready' | 'arrived' | 'waiting' | 'gone';
  sentAt: Date | null;
  hasPoster: boolean;
}

/** Asked by a browser that lost the connection, so that it sends the file again only when it has to, or that has the upload's id from what was typed with it. */
export async function uploadState(id: string): Promise<UploadState> {
  await ensureSchema();
  const [row] = await sql()<{ storage_key: string; size_bytes: string; status: string; created_at: Date; has_poster: boolean }[]>`
    select storage_key, size_bytes, status, created_at, poster is not null as has_poster
    from student_videos where id = ${id} and discarded_at is null`;
  if (!row) return { state: 'gone', sentAt: null, hasPoster: false };
  const there = row.status === 'ready' || (await storedSize(row.storage_key)) === Number(row.size_bytes);
  return { state: row.status === 'ready' ? 'ready' : there ? 'arrived' : 'waiting', sentAt: row.created_at, hasPoster: row.has_poster };
}

/**
 * Marks an uploaded video ready once the store holds exactly the announced
 * number of bytes. Returns false (and forgets the video) otherwise. A video
 * that is ready already is a yes: the browser asks again when our first
 * answer was lost on the way, or has the upload's id from what was typed with
 * it. From then on it is the upload of the `browser` that asks: nobody but its
 * sender has the id, and their cookies may have been cleared since.
 */
export async function completeVideo(
  id: string,
  details: { poster: Buffer | null; width: number | null; height: number | null },
  browser: string,
): Promise<boolean> {
  await ensureSchema();
  const [row] = await sql()<{ storage_key: string; size_bytes: string; status: string }[]>`
    select storage_key, size_bytes, status from student_videos where id = ${id} and discarded_at is null`;
  if (!row) return false;
  if (row.status !== 'ready') {
    const size = await storedSize(row.storage_key);
    if (size === null || size !== Number(row.size_bytes)) {
      await discardVideo(id);
      return false;
    }
  }
  // What is already known stays: a repeated or late call only fills gaps.
  const done = await sql()`
    update student_videos
    set status = 'ready', browser_id = ${browser}, poster = coalesce(poster, ${details.poster}),
        width = coalesce(width, ${details.width}), height = coalesce(height, ${details.height})
    where id = ${id} and discarded_at is null
    returning id`;
  return done.length > 0;
}

/** A finished upload whose post was never saved, offered again on the posts page, to the browser that sent it. */
export interface WaitingVideo {
  id: string;
  sentAt: Date;
  hasPoster: boolean;
}

/**
 * Finished uploads from this browser that no post uses, newest first. The page may have been closed
 * after the file arrived and before the browser could say so: those are
 * looked up in the store and finished here (without a still picture).
 */
export async function waitingVideos(browser: string): Promise<WaitingVideo[]> {
  await ensureSchema();
  const pending = await sql()<{ id: string }[]>`
    select id from student_videos where browser_id = ${browser} and status = 'pending' and discarded_at is null
      and created_at > now() - interval '1 day'
    order by created_at desc limit 3`;
  const none = { poster: null, width: null, height: null };
  // Best effort, and only for a moment: a slow store must not hold up the page.
  await withTimeout(
    Promise.all(pending.map(async ({ id }) => ((await uploadState(id)).state === 'arrived' ? completeVideo(id, none, browser) : false))),
    3000,
    'looking for arrived videos',
  ).catch((err) => console.warn('[students] could not look for arrived videos:', err instanceof Error ? err.message : err));
  const rows = await sql()<{ id: string; created_at: Date; has_poster: boolean }[]>`
    select v.id, v.created_at, (v.poster is not null) as has_poster from student_videos v
    where v.browser_id = ${browser} and v.status = 'ready' and v.discarded_at is null and v.created_at > now() - interval '1 day'
      and not exists (select 1 from student_posts p where p.video_id = v.id)
    order by v.created_at desc`;
  return rows.map((row) => ({ id: row.id, sentAt: row.created_at, hasPoster: row.has_poster }));
}

/** Said when staff discard a video that somebody has posted meanwhile. (A deleted post keeps its video too, until it is gone for good.) */
export const VIDEO_IN_USE = 'That video is on a post, so it was not discarded. To take it down, edit or delete the post.';

/** Said when a browser asks to discard a video that another one sent. */
export const VIDEO_NOT_YOURS = 'That video was sent from another phone or computer, so it was not discarded.';

/**
 * Discards a video at the word of the browser that sent it, and of no other:
 * a coach may still be typing the post it is for. ('deleted' for one that is
 * not there any more, as discardVideo says.)
 */
export async function discardOwnVideo(id: string, browser: string | null): Promise<'deleted' | 'later' | 'in-use' | 'not-yours'> {
  await ensureSchema();
  const [video] = await sql()<{ browser_id: string | null }[]>`select browser_id from student_videos where id = ${id}`;
  if (video && (!browser || video.browser_id !== browser)) return 'not-yours';
  return discardVideo(id);
}

/**
 * Deletes a stored file. False when the store refused, and also when no store
 * is connected: a video exists, so there was a store, and its file is still
 * in it. Saying "deleted" then would leave the file behind with no record.
 */
async function removeFile(key: string): Promise<boolean> {
  if (!mediaEnabled()) return false;
  try {
    await deleteStored(key);
    return true;
  } catch (err) {
    console.error('[students] could not delete a stored video:', err instanceof Error ? err.message : err);
    return false;
  }
}

/**
 * Deletes the row of a discarded video whose file is gone, but not within a
 * day of the upload's start. An upload address works for hours
 * (UPLOAD_TTL_SECONDS), a slow upload begun just before it ends takes hours
 * more, and a store may finish saving a file after the browser gave up on it.
 * Without the row, a file that lands late would stay for ever with no record
 * of it; with it, pruneUnusedVideos deletes the file once more.
 */
async function forgetOldRow(id: string): Promise<void> {
  await sql()`
    delete from student_videos
    where id = ${id} and discarded_at is not null and created_at < now() - interval '1 day'`;
}

/**
 * Takes a video that no post uses out of use, and deletes its file. It is
 * marked first, so it is not offered, posted or played again whatever the
 * store answers. 'later': the store refused, and pruneUnusedVideos tries
 * again. 'in-use': it is on a post, so nothing was done.
 */
export async function discardVideo(id: string): Promise<'deleted' | 'later' | 'in-use'> {
  await ensureSchema();
  const found = await sql().begin(async (tx) => {
    // Lock first, ask second: a post being saved with this video is waited for (claimVideo).
    const [video] = await tx<{ storage_key: string }[]>`select storage_key from student_videos where id = ${id} for update`;
    if (!video) return 'deleted' as const;
    const [post] = await tx`select 1 from student_posts where video_id = ${id}`;
    if (post) return 'in-use' as const;
    await tx`update student_videos set discarded_at = coalesce(discarded_at, now()), poster = null where id = ${id}`;
    return video;
  });
  if (typeof found === 'string') return found;
  if (!(await removeFile(found.storage_key))) return 'later';
  await forgetOldRow(id);
  return 'deleted';
}

/**
 * Forgets uploads that were started and never used: an upload that was
 * abandoned, or one that finished but whose post was never saved within a
 * day. Also deletes the files of discarded videos again: the store may have
 * refused before, or the file may have landed after it was deleted (see
 * forgetOldRow). Run when staff open the posts page.
 */
export async function pruneUnusedVideos(): Promise<void> {
  await ensureSchema();
  const rows = await sql()<{ id: string }[]>`
    select v.id from student_videos v
    where (v.created_at < now() - interval '1 day' or v.discarded_at is not null)
      and not exists (select 1 from student_posts p where p.video_id = v.id)`;
  for (const row of rows) await discardVideo(row.id);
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
