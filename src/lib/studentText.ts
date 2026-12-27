// Small rules shared by the student pages and the staff pages for them. Pure
// functions only: no database, no Astro.

/**
 * A piece of a coach's notes: plain text, or a web address to show as a link.
 * Only http and https addresses are ever linked.
 */
export type TextPart = { text: string; href?: string };

// A web address ends at white space; punctuation that closes a sentence or a
// bracket right after it is not part of it ("see https://example.com/a.").
const ADDRESS = /https?:\/\/[^\s<>"']+/g;
const TRAILING = /[.,;:!?)\]}'"]+$/;

/** Splits notes into text and link parts, in order. Nothing is ever dropped. */
export function linkParts(text: string): TextPart[] {
  const parts: TextPart[] = [];
  let at = 0;
  for (const match of text.matchAll(ADDRESS)) {
    const start = match.index;
    let address = match[0].replace(TRAILING, '');
    // Keep a closing bracket that belongs to the address: .../Guard_(grappling)
    if (match[0][address.length] === ')' && address.includes('(') && !address.includes(')')) address += ')';
    let host = '';
    try {
      host = new URL(address).hostname;
    } catch {
      host = '';
    }
    if (!host.includes('.')) continue; // "http://" alone, or not an address at all
    if (start > at) parts.push({ text: text.slice(at, start) });
    parts.push({ text: address, href: address });
    at = start + address.length;
  }
  if (at < text.length) parts.push({ text: text.slice(at) });
  return parts;
}

/** The moves that a day has already: their titles, and the one students see before the coach's own, null when that is theirs. */
export interface SameDay {
  titles: string[];
  first: string | null;
}

/** Which move of the day students will see first, by its title. `own` is the title of the coach's, as far as it is typed. */
export function sameDayFirst({ titles, first }: SameDay, own: string): string {
  if (first !== null) return `Students will see "${first}" first on that day, because it was posted later than this one. This one will be in the library.`;
  return `Students will see yours${own.trim() ? `, "${own.trim()}",` : ''} first on that day, and the other${titles.length === 1 ? '' : 's'} in the library.`;
}

/** What a coach is told before a move goes on a day that has one already. */
export const sameDaySaid = (titles: readonly string[]): string =>
  titles.length === 1
    ? `There is already a move for this day: "${titles[0]}".`
    : `There are already ${titles.length} moves for this day: ${titles.map((title) => `"${title}"`).join(', ')}.`;

/** How many days ahead staff may date a move, a class video or a competition video. */
export const POST_FUTURE_DAYS_MAX = 30;

/**
 * Whether students can see a post yet. A move, a class video or a competition
 * video dated ahead stays hidden until its day (staff use that to line posts
 * up); an announcement shows at once, because its date is the day it is about.
 * Dates are academy-local 'YYYY-MM-DD' strings, which compare as text.
 */
export function visibleToStudents(kind: 'move' | 'class' | 'competition' | 'announcement', date: string, today: string): boolean {
  return kind === 'announcement' || date <= today;
}
