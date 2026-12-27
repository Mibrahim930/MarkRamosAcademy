// The sums behind changing the page in place (swap.ts): pure functions only, so
// they can be tested without a browser.

/**
 * Nothing heard for this long, and the browser is left to do it its own way,
 * with its own sign of loading. Not a slow answer but a dead connection: the
 * server gives up a page itself after 5 s (src/middleware.ts), and on the
 * slowest connection a phone knows (2 s there and back) nothing is silent for
 * more than 2.6. A second before the bar would show the open page's tab again.
 */
export const LIMIT_MS = 8000;

/** Pressed again this long after the first time, and the student means it: the page is asked for once more (a double tap is one tap). */
export const AGAIN_MS = 2000;

/** Answers that say there is nothing to open; a browser that gets one stays on its page. */
export const isNothing = (status: number): boolean => status === 204 || status === 205;

/** A page that was fetched longer ago than this is fetched again before it is shown. */
const KEEP_MS = 60_000;
/** Whether a page asked for so long ago may still be shown. (Less than nothing: the clock was put back.) */
export const isFresh = (age: number): boolean => age >= 0 && age < KEEP_MS;

/**
 * The header of a request for a page that nobody has opened (yet). The server
 * does not write a visit down for it (src/server/students.ts).
 */
export const AHEAD_HEADER = 'x-fetch-ahead';

/**
 * The header with which a request for a page brings along where the student is
 * in the video on the page before (watching.ts). The server keeps it and then makes
 * the page, which so shows it: one answer to wait for, not two.
 */
export const PLACE_HEADER = 'x-place';

/**
 * Longer than this since a page was opened, and the student may have been away:
 * then only opening a page asks the server for one, and that is what writes the
 * visit down. So it must be far under the 4 hours between two visits.
 */
const AWAY_MS = 10 * 60_000;
/** Whether pages the student may open next are fetched now. */
export const fetchesAhead = (now: { sinceOpened: number; hidden: boolean; saveData: boolean; connection: string | undefined }): boolean =>
  now.sinceOpened >= 0 && now.sinceOpened < AWAY_MS && !now.hidden && !now.saveData && !/(^|-)2g$/.test(now.connection ?? '');

/** What a file of the site is for: its name without the part that changes with what is in it (/_astro/Student.CbOZc3fO.css). */
const purpose = (file: string) => /\/([^/]+)\.[\w-]{8}\.css$/.exec(file)?.[1];
/**
 * Whether a page comes from another version of the site, by its styles: it
 * wants a file that stands here with other content. (One that is not here at
 * all only belongs to a page that was not open yet.) The old and the new one
 * together would show the new page with the old one's rules.
 */
export const hasOtherStyles = (here: string[], wanted: string[]): boolean => {
  const ours = new Map(here.flatMap((file) => (purpose(file) ? [[purpose(file), file]] : [])));
  return wanted.some((file) => (ours.get(purpose(file)) ?? file) !== file);
};

/** The stylesheets a page names, without reading it as a page. */
export const stylesIn = (html: string): string[] =>
  [...html.slice(0, html.indexOf('</head>')).matchAll(/<link\b[^>]*>/g)].flatMap(([tag]) => {
    const href = /\brel="stylesheet"/.test(tag) && /\bhref="([^"]+)"/.exec(tag)?.[1];
    return href ? [href] : [];
  });

/**
 * Whether a link in the student area opens its page in place: another page of
 * the area, in this window. Not the pages for signing in, which have no tabs,
 * nor a part of a page, nor what turns something on or off for the whole
 * browser session (?swap=, and ?review= for comment mode).
 */
export const opensInPlace = (link: { origin: string; pathname: string; search: string; hash: string; target: string }, download: boolean, origin: string): boolean =>
  link.origin === origin &&
  (link.target === '' || link.target === '_self') &&
  !download &&
  !link.hash &&
  /^\/students\/(?!(login|welcome)(\/|$))/.test(link.pathname) &&
  !/[?&](swap|review)\b/.test(link.search);

/** What is known of the places in the history with this one added, and only the newest of them. */
export const newest = (places: Record<string, number>, name: string, top: number, most: number): Record<string, number> => {
  const { [name]: _, ...others } = places;
  return Object.fromEntries([...Object.entries(others), [name, top] as const].slice(-most));
};

/** What is asked of an answer before it is looked into: a page, and the very one that was asked for. */
export const isPage = (answer: { status: number; type: string; redirected: boolean; contentType: string | null }): boolean =>
  answer.status === 200 && answer.type === 'basic' && !answer.redirected && /^text\/html\b/i.test(answer.contentType ?? '');

/**
 * Whether tabs change the page in place in this browser session. `?swap=0` in
 * the address of any student page turns it off and `?swap=1` on again.
 */
export const swapsAfter = (search: string, before: boolean): boolean => {
  const said = new URLSearchParams(search).get('swap');
  return said === '0' ? false : said === '1' ? true : before;
};

/**
 * The words inside <noscript> as words. A page read by a script is read as if
 * there were no scripts, and what is meant for that case would come to life.
 */
export const hushed = (html: string): string =>
  html.replace(/(<noscript>)([\s\S]*?)(?=<\/noscript>)/gi, (_, tag: string, inside: string) => tag + inside.replaceAll('&', '&amp;').replaceAll('<', '&lt;'));

/**
 * The styles a page wants that are not here yet, each with the one it comes
 * after. So all of them stand in the order they have on that page, which
 * decides between two rules of the same weight.
 */
export function missingStyles(here: string[], wanted: string[]): { style: string; after: string | undefined }[] {
  const known = new Set(here);
  return wanted.flatMap((style, i) => (known.has(style) ? [] : [{ style, after: wanted[i - 1] }]));
}
