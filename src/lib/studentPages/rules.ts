// The sums behind changing the page in place (swap.ts): pure functions only, so
// they can be tested without a browser.

/** Longer than this without the whole answer, and the browser is left to do it its own way, with its own sign of loading. */
export const LIMIT_MS = 4000;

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
