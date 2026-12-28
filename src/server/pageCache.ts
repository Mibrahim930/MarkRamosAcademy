// A short-lived cache of the public pages, in memory.
//
// Every page is made on the server for each request. Measured on 2026-12-28:
// the home page is about 150 KB of HTML and the server makes about 145 of them
// a second; with 1000 visitors at once most waited 15 seconds and some got an
// error. Nearly all of them are sent the very same page, so one that was just
// made is kept for half a minute and handed to whoever asks next, and a crowd
// that asks for a page at the same moment has it made once.
//
// Only for a visitor nobody knows: GET, a public page, no cookie and no query.
// With a cookie the menu may say "Students" (Header.astro) and comment mode may
// be on; a query switches things on (?intro=0, ?review=..., ?lineage=teaser).
// The staff area, the student area, bookings and every API are never kept. What
// staff change shows at once: the middleware empties the cache after it.
//
// The pattern is cachedImage's (images.ts), with an age on it.

/** How long a page is handed out again before it is made anew. */
export const PAGE_CACHE_MS = 30_000;
/** The most pages kept. The site has about fifteen; the limit is for addresses nobody thought of. */
export const PAGE_CACHE_ENTRIES = 100;

interface Kept {
  body: ArrayBuffer;
  headers: [string, string][];
}
interface Entry {
  until: number;
  /** Null when the answer may not be kept, or the page could not be made. */
  page: Promise<Kept | null>;
}

const pages = new Map<string, Entry>();

// As isPrivatePath in the middleware: these are a person's own, or change something.
const NEVER = ['/admin', '/api/', '/booking/', '/students'];

/** Whether a request may be answered with a page that was made for somebody else. */
export function cacheablePage(request: Pick<Request, 'method' | 'headers'>, url: URL): boolean {
  if (request.method !== 'GET' || url.search) return false;
  if (request.headers.has('cookie') || request.headers.has('authorization')) return false;
  const path = url.pathname;
  if (NEVER.some((start) => path.startsWith(start))) return false;
  // Files and the site's own addresses (/_image, /_astro) are served and cached elsewhere.
  if (path.startsWith('/_') || path.startsWith('/@')) return false;
  return !path.slice(path.lastIndexOf('/') + 1).includes('.');
}

/**
 * Whether an answer may be kept: a whole page of HTML that does not forbid it.
 * A cookie set through Astro.cookies is added after the middleware and cannot
 * be seen here (and is never replayed from here either): a public page that
 * ever answers one visitor differently from another without a cookie or a query
 * in the request must send "Cache-Control: private" to stay out.
 */
export function keepablePage(response: Response): boolean {
  if (response.status !== 200) return false;
  if (!response.headers.get('content-type')?.startsWith('text/html')) return false;
  if (response.headers.has('set-cookie')) return false;
  return !/no-store|private/i.test(response.headers.get('cache-control') ?? '');
}

const answer = (kept: Kept, how: 'hit' | 'miss') =>
  new Response(kept.body, { status: 200, headers: [...kept.headers, ['x-page-cache', how]] });

/**
 * The page under `key`: the one kept if it is young enough, else made with
 * `render` and kept. Requests that arrive while it is being made wait for that
 * one. An answer that may not be kept is passed on as it is; a page that cannot
 * be made fails for whoever asked, and is tried again by the next.
 */
export async function cachedPage(key: string, render: () => Promise<Response>, now: number = Date.now()): Promise<Response> {
  const known = pages.get(key);
  if (known && now < known.until) {
    const kept = await known.page;
    if (kept) return answer(kept, 'hit');
  }
  // What this request gets when the page is not kept: the answer as it came, or
  // why it could not be made. A page that breaks while it is being read (an
  // error half way down) is such a failure too: its body is used up by then, so
  // it is never passed on.
  let passedOn: Response | undefined;
  let failure: { why: unknown } | undefined;
  const mine: Entry = {
    until: now + PAGE_CACHE_MS,
    page: render()
      .then(async (response) => {
        if (!keepablePage(response)) {
          passedOn = response;
          return null;
        }
        return { body: await response.arrayBuffer(), headers: [...response.headers.entries()] };
      })
      .catch((why: unknown) => {
        failure = { why };
        return null;
      }),
  };
  // Known at once, so that whoever asks meanwhile waits for this one.
  pages.delete(key);
  pages.set(key, mine);
  const kept = await mine.page;
  if (kept) {
    // Only a page that is kept pushes the oldest out: a flood of addresses
    // that do not exist (404, never kept) cannot empty the cache.
    for (const oldest of pages.keys()) {
      if (pages.size <= PAGE_CACHE_ENTRIES) break;
      if (oldest !== key) pages.delete(oldest);
    }
    return answer(kept, 'miss');
  }
  if (pages.get(key) === mine) pages.delete(key);
  if (passedOn) return passedOn;
  throw failure ? failure.why : new Error('the page was neither kept nor passed on');
}

/** Empties the cache: after staff changed something a public page shows. */
export function clearPageCache(): void {
  pages.clear();
}

/** How many pages are kept, for the tests. */
export const pageCacheSize = (): number => pages.size;
