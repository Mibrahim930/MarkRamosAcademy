// Staff-editable content. Values live in the `content` table; when the
// database is unavailable or a key has never been saved, the built-in
// defaults from src/data are used so the site always renders.
//
// Every page reads this (the footer shows opening hours worked out from the
// timetable), so a slow database must never hold a page:
// - Both keys are read in one query and kept in memory. After 30 s the next
//   page still gets the kept copy at once and a fresh read starts in the
//   background (stale-while-revalidate). Concurrent requests share one read.
// - Only the very first read after a start waits for the database, and for at
//   most 2 s; after that it falls back to the built-in content and retries
//   every 5 s.
// - When the database fails, the last good copy is kept, so a staff-edited
//   timetable is never swapped for the built-in one while the site is up.
// - Rows are checked against the same schemas the admin forms use; a row that
//   does not match (a hand edit in SQL, an older shape) is logged and replaced
//   by the built-in default instead of breaking every page.
import { defaultClasses, defaultScheduleIsSample } from '../data/schedule';
import { ensureSchema, hasDb, sql, TimeoutError, withTimeout } from './db';
import { AnnouncementContent, ScheduleContent } from './schemas';
import type { Announcement } from './types';

interface Content {
  schedule: ScheduleContent;
  announcement: Announcement;
}
type ContentKey = keyof Content;

const defaults: Content = {
  schedule: { classes: defaultClasses, isSample: defaultScheduleIsSample },
  announcement: { enabled: false, text: '', href: null },
};

const schemas = { schedule: ScheduleContent, announcement: AnnouncementContent };

/** How long a read counts as fresh before a background refresh starts. */
const FRESH_MS = 30_000;
/** After a failed read, how long to wait before asking the database again. */
const RETRY_MS = 5_000;
/** The longest a page waits for the first read. */
const FIRST_READ_WAIT_MS = 2_000;

let kept: Content | undefined; // the last good read, if any
let keptAt = 0;
let failedAt = 0;
let reading: Promise<Content> | undefined;
// Bumped by every save, so a read that started before the save cannot
// overwrite the newer value when it finishes.
let generation = 0;

function validated<K extends ContentKey>(key: K, value: unknown): Content[K] {
  const result = schemas[key].safeParse(value);
  if (result.success) return result.data as Content[K];
  const problems = result.error.issues.slice(0, 3).map((i) => `${i.path.join('.') || '(value)'}: ${i.message}`);
  console.error(`[content] stored "${key}" is invalid, using defaults: ${problems.join('; ')}`);
  return defaults[key];
}

/** Reads both keys in one query. Concurrent callers share the same read. */
function readFromDb(): Promise<Content> {
  reading ??= (async () => {
    const startedAt = generation;
    await ensureSchema();
    const rows = await sql()`select key, value from content where key in ('schedule', 'announcement')`;
    const fresh: Content = { ...defaults };
    for (const row of rows) {
      if (row.key === 'schedule') fresh.schedule = validated('schedule', row.value);
      if (row.key === 'announcement') fresh.announcement = validated('announcement', row.value);
    }
    if (startedAt === generation) {
      kept = fresh;
      keptAt = Date.now();
    }
    failedAt = 0;
    return kept ?? fresh;
  })()
    .catch((err) => {
      failedAt = Date.now();
      console.error('[content] could not load from the database:', err instanceof Error ? err.message : err);
      throw err;
    })
    .finally(() => {
      reading = undefined;
    });
  return reading;
}

async function current(): Promise<Content> {
  if (!hasDb()) return defaults;
  const now = Date.now();
  const retryAllowed = now - failedAt >= RETRY_MS;

  if (kept) {
    // Serve what we have now; refresh behind it if it is old.
    if (now - keptAt >= FRESH_MS && retryAllowed && !reading) readFromDb().catch(() => {});
    return kept;
  }
  if (!retryAllowed) return defaults;
  try {
    return await withTimeout(readFromDb(), FIRST_READ_WAIT_MS, 'content read');
  } catch (err) {
    // A timeout leaves the read running: when it lands it fills `kept`.
    // Until then, pages for the next few seconds get the defaults without
    // waiting again.
    if (err instanceof TimeoutError) {
      failedAt = Date.now();
      console.error(`[content] showing built-in content: ${err.message}`);
    }
    return defaults;
  }
}

const read = async <K extends ContentKey>(key: K): Promise<Content[K]> => (await current())[key];

/** Save a content value and make it visible immediately. */
export async function saveContent<K extends ContentKey>(key: K, value: Content[K]): Promise<void> {
  await ensureSchema();
  await sql()`
    insert into content (key, value, updated_at) values (${key}, ${sql().json(value as never)}, now())
    on conflict (key) do update set value = excluded.value, updated_at = now()
  `;
  generation++;
  // With nothing kept yet, the next read loads every key from the database.
  if (kept) kept = { ...kept, [key]: value };
}

/** Remove a saved value so the built-in default applies again. */
export async function resetContent(key: ContentKey): Promise<void> {
  await ensureSchema();
  await sql()`delete from content where key = ${key}`;
  generation++;
  if (kept) kept = { ...kept, [key]: defaults[key] };
}

export const getSchedule = () => read('schedule');
export const getAnnouncement = () => read('announcement');
