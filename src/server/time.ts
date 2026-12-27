// Date and time helpers. The academy runs on New Jersey time; the server
// runs on UTC. Everything that touches class times goes through here.
import type { Day } from '../data/schedule';

export const ACADEMY_TZ = 'America/New_York';

const partsFormat = new Intl.DateTimeFormat('en-US', {
  timeZone: ACADEMY_TZ,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
  weekday: 'short',
});

/** The academy-local date, time and weekday for an instant. */
export function academyParts(instant: Date = new Date()): { date: string; time: string; weekday: Day } {
  const p = Object.fromEntries(partsFormat.formatToParts(instant).map((x) => [x.type, x.value]));
  return {
    date: `${p.year}-${p.month}-${p.day}`,
    time: `${p.hour}:${p.minute}`,
    weekday: p.weekday as Day,
  };
}

/** Convert an academy-local date ('YYYY-MM-DD') and time ('HH:MM') to an absolute instant. */
export function academyToUtc(date: string, time: string): Date {
  const [y, mo, d] = date.split('-').map(Number);
  const [h, mi] = time.split(':').map(Number);
  // Start from the same wall-clock reading in UTC, then correct by the zone's
  // offset at that moment. Two passes handle daylight-saving boundaries.
  let guess = Date.UTC(y, mo - 1, d, h, mi);
  for (let i = 0; i < 2; i++) {
    const shown = academyParts(new Date(guess));
    const [sy, smo, sd] = shown.date.split('-').map(Number);
    const [sh, smi] = shown.time.split(':').map(Number);
    const diff = Date.UTC(sy, smo - 1, sd, sh, smi) - Date.UTC(y, mo - 1, d, h, mi);
    guess -= diff;
  }
  return new Date(guess);
}

/** Add whole days to a 'YYYY-MM-DD' date. */
export function addDays(date: string, days: number): string {
  const [y, m, d] = date.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d + days)).toISOString().slice(0, 10);
}

/** The weekday of a 'YYYY-MM-DD' date. */
export function weekdayOf(date: string): Day {
  const [y, m, d] = date.split('-').map(Number);
  return (['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const)[new Date(Date.UTC(y, m - 1, d)).getUTCDay()];
}

/** 'Wednesday, December 9' for a 'YYYY-MM-DD' date. */
export function formatDateLong(date: string): string {
  const [y, m, d] = date.split('-').map(Number);
  return new Intl.DateTimeFormat('en-US', {
    timeZone: 'UTC',
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  }).format(new Date(Date.UTC(y, m - 1, d)));
}

/** True for a well-formed 'YYYY-MM-DD' string that is a real calendar date. */
export function isIsoDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [y, m, d] = value.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}

/** When something happened, for "Your video from ...": '7:42pm' as the public pages write times, or 'Friday, 7:42pm' when that was not today. */
export function sentLabel(sentAt: Date, now: Date = new Date()): string {
  const sent = academyParts(sentAt);
  const [hours, minutes] = sent.time.split(':');
  const time = `${Number(hours) % 12 || 12}:${minutes}${Number(hours) >= 12 ? 'pm' : 'am'}`;
  return sent.date === academyParts(now).date ? time : `${formatDateLong(sent.date).split(',')[0]}, ${time}`;
}
