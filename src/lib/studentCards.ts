// How posts are worded on the student pages' cards. Pure functions only: no
// database, no Astro.
import { addDays } from '../server/time';

// Made once and kept: making one takes a server about as long as the rest of
// a card, and a page asks for two dates a card.
const format = (options: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat('en-US', { timeZone: 'UTC', day: 'numeric', ...options });
const SHORT = { thisYear: format({ weekday: 'short', month: 'short' }), otherYear: format({ weekday: 'short', month: 'short', year: 'numeric' }) };
const FULL = { thisYear: format({ weekday: 'long', month: 'long' }), otherYear: format({ weekday: 'long', month: 'long', year: 'numeric' }) };

/** A 'YYYY-MM-DD' in words, with the year when it is not this year's. */
function inWords(date: string, today: string, words: typeof SHORT): string {
  const [y, m, d] = date.split('-').map(Number);
  return words[date.slice(0, 4) === today.slice(0, 4) ? 'thisYear' : 'otherYear'].format(new Date(Date.UTC(y, m - 1, d)));
}

/**
 * A post's date as its card shows it: "Today", "Yesterday", "Mon, Dec 21",
 * with the year when it is not this year's. Both dates are academy-local
 * 'YYYY-MM-DD'.
 */
export function shortDate(date: string, today: string): string {
  if (date === today) return 'Today';
  if (date === addDays(today, -1)) return 'Yesterday';
  return inWords(date, today, SHORT);
}

/**
 * A post's date in full: "Today · Friday, December 25", "Yesterday · Thursday,
 * December 24", "Monday, December 21", with the year when it is not this
 * year's. The same words on the home page and on the post's own page.
 */
export function fullDate(date: string, today: string): string {
  const day = inWords(date, today, FULL);
  if (date === today) return `Today · ${day}`;
  return date === addDays(today, -1) ? `Yesterday · ${day}` : day;
}

/**
 * Notes for a place that shows only their first lines: an empty line between
 * paragraphs would use up one of the lines, and can leave "…" alone on the last.
 */
export const firstLines = (text: string): string => text.replace(/\n\s*\n+/g, '\n').trim();
