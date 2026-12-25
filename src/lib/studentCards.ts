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

/**
 * A post's date in full: "Today · Friday, December 25", "Yesterday · Thursday,
 * December 24", "Monday, December 21", with the year when it is not this
 * year's. The same words on the home page and on the post's own page.
 */
export function fullDate(date: string, today: string): string {
  const [y, m, d] = date.split('-').map(Number);
  const day = new Intl.DateTimeFormat('en-US', {
    timeZone: 'UTC',
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: date.slice(0, 4) === today.slice(0, 4) ? undefined : 'numeric',
  }).format(new Date(Date.UTC(y, m - 1, d)));
  if (date === today) return `Today · ${day}`;
  return date === addDays(today, -1) ? `Yesterday · ${day}` : day;
}

/**
 * Notes for a place that shows only their first lines: an empty line between
 * paragraphs would use up one of the lines, and can leave "…" alone on the last.
 */
export const firstLines = (text: string): string => text.replace(/\n\s*\n+/g, '\n').trim();

/** The look of the small "New" mark, the same on every card. */
export const newMark =
  'inline-block bg-ink px-1.5 py-0.5 text-xs font-semibold uppercase leading-none tracking-widest text-bg rounded';
