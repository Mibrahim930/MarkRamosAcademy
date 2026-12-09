// Staff-editable content. Values live in the `content` table; when the
// database is unavailable or a key has never been saved, the built-in
// defaults from src/data are used so the site always renders.
import { defaultClasses, defaultScheduleIsSample, type ClassSlot } from '../data/schedule';
import { ensureSchema, hasDb, sql } from './db';
import type { Announcement } from './types';

export interface ScheduleContent {
  classes: ClassSlot[];
  isSample: boolean;
}

const defaults = {
  schedule: { classes: defaultClasses, isSample: defaultScheduleIsSample } satisfies ScheduleContent,
  announcement: { enabled: false, text: '', href: null } satisfies Announcement,
};
type ContentKey = keyof typeof defaults;
type ContentValue<K extends ContentKey> = K extends 'schedule' ? ScheduleContent : Announcement;

const CACHE_MS = 30_000;
const cache = new Map<ContentKey, { value: unknown; at: number }>();

async function read<K extends ContentKey>(key: K): Promise<ContentValue<K>> {
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < CACHE_MS) return hit.value as ContentValue<K>;

  let value: unknown = defaults[key];
  if (hasDb()) {
    try {
      await ensureSchema();
      const rows = await sql()`select value from content where key = ${key}`;
      if (rows.length) value = rows[0].value;
    } catch (err) {
      console.error(`[content] could not load "${key}", using defaults:`, err);
    }
  }
  cache.set(key, { value, at: Date.now() });
  return value as ContentValue<K>;
}

/** Save a content value and make it visible immediately. */
export async function saveContent<K extends ContentKey>(key: K, value: ContentValue<K>): Promise<void> {
  await ensureSchema();
  await sql()`
    insert into content (key, value, updated_at) values (${key}, ${sql().json(value as never)}, now())
    on conflict (key) do update set value = excluded.value, updated_at = now()
  `;
  cache.set(key, { value, at: Date.now() });
}

/** Remove a saved value so the built-in default applies again. */
export async function resetContent(key: ContentKey): Promise<void> {
  await ensureSchema();
  await sql()`delete from content where key = ${key}`;
  cache.delete(key);
}

export const getSchedule = () => read('schedule');
export const getAnnouncement = () => read('announcement');
