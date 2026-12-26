// Asks the server for a page of the student area, for changing the page in
// place (swap.ts): the same request the browser would make.
//
// A slow answer is waited for: it is on its way, and asking again would only
// start it over. Given up is only what has fallen silent, for then the
// connection is dead and a new one may not be.
import { isNothing, isPage, LIMIT_MS } from './rules';

/** The answer was that there is nothing to open: the browser would stay where it is too. */
export class Nothing extends Error {}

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

/** The page at this address, as the server sent it. Fails for anything that is not exactly that. */
export async function askFor(url: string, over: AbortSignal): Promise<string> {
  const { signal, heard, end } = silence(over);
  try {
    // The same request a tap makes, so visits are counted as they are (src/server/students.ts).
    const answer = await fetch(url, { cache: 'no-store', credentials: 'same-origin', redirect: 'manual', headers: { Accept: 'text/html' }, signal });
    heard();
    if (isNothing(answer.status)) throw new Nothing();
    if (!isPage({ status: answer.status, type: answer.type, redirected: answer.redirected, contentType: answer.headers.get('content-type') })) throw new Error('not that page');
    return await answer.text();
  } finally {
    end();
  }
}
