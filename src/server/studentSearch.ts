// The search over the library and the announcements: which posts a student's
// words find. The reading of words is in src/lib/search.ts; here are the posts
// they are held against. All of them are kept in memory, ready to be searched,
// for as long as none is posted, edited, deleted or restored: a cheap question before
// each search tells. So a search is never behind, and needs nothing of the
// database that it might not have.
import { positionLabel, programLabel } from '../lib/library';
import { finds, knownWords, meantBy, readSearch, searchText, type SearchText } from '../lib/search';
import { visibleToStudents } from '../lib/studentText';
import { ensureSchema, sql } from './db';
import { kindsIn, type Feed, type Reader } from './studentFeed';
import { standsSql, type Found, type PostKind } from './studentPosts';

interface Searched extends SearchText {
  id: string;
  kind: PostKind;
  date: string;
  /** The title as it was written. */
  written: string;
  /** When it was posted or last edited. */
  version: string;
}

let kept: { stamp: string; posts: Searched[] } = { stamp: '', posts: [] };

const versionSql = () => sql()`extract(epoch from greatest(created_at, updated_at))`;

async function allPosts(): Promise<Searched[]> {
  await ensureSchema();
  // Changes with every post that comes, goes or is edited.
  const [{ stamp }] = await sql()<{ stamp: string }[]>`
    select count(*) || '/' || coalesce(sum(${versionSql()}), 0) as stamp from student_posts p where ${standsSql()}`;
  const { posts: before, stamp: then } = kept;
  if (then === stamp) return before;
  // Only what is new or was edited is read again: that takes 40 ms for a thousand posts.
  const same = new Map(before.map((post) => [post.id + post.version, post]));
  const now = await sql()<{ id: string; version: string }[]>`
    select id, ${versionSql()}::text as version from student_posts p where ${standsSql()}`;
  const changed = now.filter(({ id, version }) => !same.has(id + version)).map(({ id }) => id);
  const rows = await sql()<
    { id: string; version: string; kind: PostKind; date: string; title: string; body: string; position: string | null; program: string | null }[]
  >`
    select id, ${versionSql()}::text as version, kind, to_char(post_date, 'YYYY-MM-DD') as date, title, body, position, program
    from student_posts where id = any(${changed}::uuid[])`;
  const read = rows.map(({ id, version, kind, date, title, body, position, program }) => ({
    id,
    version,
    kind,
    date,
    written: title,
    ...searchText(title, positionLabel(position), programLabel(program), body),
  }));
  const posts = [...now.flatMap(({ id, version }) => same.get(id + version) ?? []), ...read];
  kept = { stamp, posts };
  return posts;
}

export interface Answer extends Found {
  /** What was searched for in place of a mistyped word; null when the search was taken as typed. */
  meant: string | null;
  /** Nothing was found, but this may have been meant: to be offered, not shown. */
  maybe: string | null;
}

/**
 * The posts of a feed that the reader may see and that the search finds.
 * `asTyped`: with no typing mistake put right.
 */
export async function findPosts(feed: Feed, reader: Pick<Reader, 'today'>, search: string, { asTyped = false } = {}): Promise<Answer> {
  const kinds = kindsIn(feed);
  // The same rule as visibleSql, so that no title is given away before its day. (A deleted post is not among them.)
  return findAmong((await allPosts()).filter(({ kind, date }) => kinds.includes(kind) && visibleToStudents(kind, date, reader.today)), search, asTyped);
}

/** The same for staff: posts of these kinds, and those whose day has not come too. */
export async function findForStaff(kinds: readonly PostKind[], search: string): Promise<Answer> {
  return findAmong((await allPosts()).filter(({ kind }) => kinds.includes(kind)), search, false);
}

/**
 * Those of these posts that have every word of the search in the title, the
 * notes or the name of the position or program they are filed under, by the
 * word itself or another name for it. When there are none, a slip of the
 * keyboard is put right if it is clear what was meant (meantBy), unless the
 * search is taken `asTyped`.
 */
function findAmong(posts: Searched[], search: string, asTyped: boolean): Answer {
  const look = (words: string, meant: string | null): Answer => {
    const answer: Answer = { ids: [], titled: [], meant, maybe: null };
    const wanted = readSearch(words);
    for (const post of posts) {
      const where = finds(wanted, post);
      if (where) answer.ids.push(post.id);
      if (where === 'title') answer.titled.push(post.id);
    }
    return answer;
  };
  const answer = look(search, null);
  if (asTyped || answer.ids.length > 0) return answer;
  const guess = meantBy(search, posts, knownWords(posts.map(({ written }) => written)));
  return guess?.sure ? look(guess.words, guess.words) : { ...answer, maybe: guess?.words ?? null };
}
