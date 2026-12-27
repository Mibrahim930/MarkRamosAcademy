// The pages of the student area for changing the page in place (swap.ts): asked
// of the server with the same request the browser would make, and kept for a
// minute, so that a page fetched ahead (ahead.ts) or just left is there at once.
//
// They are kept in this document's own memory and nowhere else. They are gone
// when the page is left or put aside, when the student changes something, and
// when anything of the kind happens in another tab of the browser.
//
// A slow answer is waited for: it is on its way, and asking again would only
// start it over. Given up is only what has fallen silent, for then the
// connection is dead and a new one may not be.
import { AHEAD_HEADER, isFresh, isNothing, isPage, LIMIT_MS } from './rules';

/** The answer was that there is nothing to open: the browser would stay where it is too. */
export class Nothing extends Error {}

export interface Page {
  html: string;
  /** When the server was asked for it. */
  asked: number;
}

/** Stops the work when nothing has been heard for LIMIT_MS; each `heard` starts the wait afresh. */
export function silence(over: AbortSignal) {
  const limit = new AbortController();
  const stop = () => limit.abort();
  let timer = setTimeout(stop, LIMIT_MS);
  over.addEventListener('abort', stop, { once: true });
  return {
    signal: limit.signal,
    heard() {
      clearTimeout(timer);
      timer = setTimeout(stop, LIMIT_MS);
    },
    end() {
      clearTimeout(timer);
      over.removeEventListener('abort', stop);
    },
  };
}

/** What the server is being told that the next pages show. They do not wait for it longer than this. */
let telling: Promise<unknown> | undefined;
const TELL_MS = 1500;
/** Every page from here on is asked for once this is done. It must not fail. */
export function askAfter(work: Promise<unknown>) {
  const mine = Promise.race([work, new Promise((done) => setTimeout(done, TELL_MS))]).finally(() => {
    if (telling === mine) telling = undefined;
  });
  telling = mine;
}

/** What the server sends for this address, if it is a page and the very one that was asked for. */
async function askFor(url: string, over: AbortSignal, priority: RequestPriority, ahead: boolean): Promise<string> {
  if (telling) await telling;
  over.throwIfAborted();
  const { signal, heard, end } = silence(over);
  try {
    const headers = { Accept: 'text/html', ...(ahead && { [AHEAD_HEADER]: '1' }) };
    const answer = await fetch(url, { cache: 'no-store', credentials: 'same-origin', redirect: 'manual', headers, signal, priority });
    heard();
    if (isNothing(answer.status)) throw new Nothing();
    if (!isPage({ status: answer.status, type: answer.type, redirected: answer.redirected, contentType: answer.headers.get('content-type') })) {
      // The first sign that the student is signed out, however that came about.
      forgetEverywhere();
      throw new Error('not that page');
    }
    if (!answer.body) return await answer.text();
    // Piece by piece, for a page that keeps coming is not lost, however slowly it comes.
    const pieces = answer.body.getReader();
    const words = new TextDecoder();
    let html = '';
    for (let piece = await pieces.read(); !piece.done; piece = await pieces.read()) {
      heard();
      html += words.decode(piece.value, { stream: true });
    }
    return html + words.decode();
  } finally {
    end();
  }
}

const kept = new Map<string, Page>();
/** Goes up with every change: a page asked for before it does not show it. */
let changes = 0;

interface Asked {
  page: Promise<Page>;
  stop: () => void;
  /** Asks once more, beside the first time: what comes first is the page. A slow answer is not lost by it, a dead connection is made good. */
  again: () => void;
  /** A page to be opened, not only fetched ahead. */
  wanted: boolean;
}
const onTheWay = new Map<string, Asked>();

function ask(url: string, ahead = false, priority: RequestPriority = 'auto'): Asked {
  const own = new AbortController();
  const before = changes;
  let again = () => {};
  const first = new Promise<Page>((resolve, reject) => {
    let waiting = 0;
    again = () => {
      waiting++;
      const asked = Date.now();
      askFor(url, own.signal, priority, ahead && !one.wanted).then(
        (html) => resolve({ html, asked }),
        (error: unknown) => --waiting || reject(error),
      );
    };
  });
  const done = () => {
    own.abort(); // the other one, if it was asked twice
    if (onTheWay.get(url) === one) onTheWay.delete(url);
  };
  const one: Asked = {
    wanted: false,
    stop: done,
    again,
    page: first
      .then((page) => {
        for (const [old, { asked }] of kept) if (!isFresh(Date.now() - asked)) kept.delete(old);
        if (before === changes) kept.set(url, page);
        return page;
      })
      .finally(done),
  };
  onTheWay.set(url, one);
  again();
  return one;
}

/** Whether this page is kept, or on its way. */
export function isHere(url: string): boolean {
  const page = kept.get(url);
  return (page !== undefined && isFresh(Date.now() - page.asked)) || onTheWay.has(url);
}

/** The page to be opened: what is kept, what is on its way already, or else asked for now. `anew`: only the last will do. */
export function getPage(url: string, over: AbortSignal, anew = false): Promise<Page> {
  const page = kept.get(url);
  if (!anew && page && isFresh(Date.now() - page.asked)) return Promise.resolve(page);
  const one = (!anew && onTheWay.get(url)) || ask(url);
  one.wanted = true;
  over.addEventListener('abort', one.stop, { once: true });
  return one.page;
}

/** The student presses for a page that is still on its way. */
export const askAgain = (url: string) => onTheWay.get(url)?.again();

/** Fetches a page that may be opened next. Fails like any other request; nobody is waiting for it. */
export const fetchAhead = (url: string, priority?: RequestPriority): Promise<Page> => (onTheWay.get(url) ?? ask(url, true, priority)).page;

/** Nothing that was fetched until now is to be shown any more. */
export function forget() {
  changes++;
  kept.clear();
  for (const one of [...onTheWay.values()]) if (!one.wanted) one.stop();
}

// The student's other tabs and windows of this browser share the sign-in, the
// saved posts and the notes.
const others = 'BroadcastChannel' in window ? new BroadcastChannel('sa-pages') : undefined;
if (others) others.onmessage = forget;
/** Told to them too: signed in or out, or something was changed. */
export function forgetEverywhere() {
  forget();
  others?.postMessage('forget');
}

/** Something is being changed that other pages show: until that is done, and at its end, nothing is kept. */
export async function changing<T>(work: Promise<T>): Promise<T> {
  forgetEverywhere();
  try {
    return await work;
  } finally {
    forgetEverywhere();
    dispatchEvent(new Event('sa-changed'));
  }
}
