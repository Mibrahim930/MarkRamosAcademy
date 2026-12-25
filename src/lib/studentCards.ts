// How posts are worded on the student pages' cards. Pure functions only: no
// database, no Astro.
import { addDays } from '../server/time';

/**
 * A post's date as its card shows it: "Today", "Yesterday", "Mon, Dec 21",
 * with the year when it is not this year's. Both dates are academy-local
 * 'YYYY-MM-DD'.
 */
export function shortDate(date: string, today: string): string {
  if (date === today) return 'Today';
  if (date === addDays(today, -1)) return 'Yesterday';
  const [y, m, d] = date.split('-').map(Number);
  return new Intl.DateTimeFormat('en-US', {
    timeZone: 'UTC',
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: date.slice(0, 4) === today.slice(0, 4) ? undefined : 'numeric',
  }).format(new Date(Date.UTC(y, m - 1, d)));
}

/** Longer than this, or with more lines, an announcement is cut short on the home page. */
const SHORT_NOTE_CHARS = 320;
const SHORT_NOTE_LINES = 6;

/**
 * Whether an announcement's notes are too long to show whole on the home page.
 * Most are a sentence or two, often ending in a link to sign up, and are
 * worth reading there; a long one is cut and read on its own page.
 */
export const isLongNote = (text: string) =>
  text.length > SHORT_NOTE_CHARS || text.split('\n').length > SHORT_NOTE_LINES;

/**
 * Whether notes are certain to fit three lines on the narrowest phone (about
 * 30 characters to a line). Longer ones are measured in the browser.
 */
export const fitsThreeLines = (text: string) =>
  text.split('\n').reduce((lines, line) => lines + Math.max(1, Math.ceil(line.length / 30)), 0) <= 3;

/** The look of the small "New" mark, the same on every card. */
export const newMark =
  'inline-block bg-ink px-1.5 py-0.5 text-xs font-semibold uppercase leading-none tracking-widest text-bg rounded';
