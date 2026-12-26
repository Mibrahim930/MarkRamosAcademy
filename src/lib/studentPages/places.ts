// The history of pages that were changed in place (swap.ts). The browser knows
// one document there, whatever it showed. So each place in the history gets a
// name, and how far down the reader was in it is kept here, for as long as the
// browser tab is open. Back and Forward load the page in full, and it opens
// where the reader left it: the address, the content and the place agree.
import { clearContent } from './content';
import { notesUnsaved } from './notes';

/** Also read by the few lines in src/layouts/Student.astro that put the reader back. */
const KEY = 'sa-places';
const address = () => location.pathname + location.search;

/** What the document shows; the address runs ahead of it when the reader goes back. */
let shown = address();
let name = history.state?.sa as string | undefined;
let turning = false;

const places = (): Record<string, number> => {
  try {
    return JSON.parse(sessionStorage.getItem(KEY) ?? '{}');
  } catch {
    return {}; // No storage: a page opens at its top.
  }
};
const keep = () => {
  if (!name) return;
  try {
    sessionStorage.setItem(KEY, JSON.stringify({ ...places(), [name]: Math.round(scrollY) }));
  } catch {
    // As above.
  }
};
/** Puts the reader where they were in the place that is open now, if that is known. */
const putBack = () => {
  const top = name ? places()[name] : undefined;
  if (top !== undefined && Math.abs(scrollY - top) > 1) scrollTo({ top, behavior: 'instant' });
};
/** Names the place in the history that is open now, unless it has a name. */
const named = () => {
  name ??= Math.random().toString(36).slice(2);
  if (history.state?.sa !== name) history.replaceState({ ...history.state, sa: name }, '');
  // Else the browser would scroll the old content to where the new one was left.
  history.scrollRestoration = 'manual';
};

/** The next page is in: its address, and a place of its own unless it is the same page again, as with any link. */
export function moveOn(url: string) {
  if (url !== location.href) {
    named();
    keep();
    name = undefined;
    history.pushState(null, '', url);
  }
  named();
  shown = address();
}

/** Once for as long as the document lives. `turn` is told when another page of the history is about to be loaded. */
export function setUpPlaces(turn: () => void) {
  // The few lines in the page have done it, as far as the page was there by then.
  putBack();
  addEventListener('pagehide', () => turning || keep());
  addEventListener('popstate', () => {
    if (!turning) keep();
    // The same page: another part of it (#main), or it was opened twice.
    if (!turning && address() === shown) {
      name = history.state?.sa;
      putBack();
      return;
    }
    // The browser asks before a page is left, but this one it does not call leaving.
    if (notesUnsaved() && !confirm('Leave this page? Your notes are not saved yet.')) {
      name = undefined;
      history.pushState(null, '', shown);
      named();
      return;
    }
    turning = true;
    clearContent();
    turn();
    location.reload();
  });
  // Kept whole by the browser, but gone back to at another of its places.
  addEventListener('pageshow', (event) => event.persisted && address() !== shown && location.reload());
}
