// The history of pages that are changed in place (swap.ts). The browser knows
// one document there, whatever it showed, and cannot put the reader back in it
// by itself. So each place in the history gets a name, and how far down the
// reader was in it is kept here, for as long as the browser tab is open. Back
// and Forward bring the page of that place in, in place too, and it opens where
// the reader left it: the address, the content and the place agree. The same
// holds for a page that is loaded in full, by a reload or from elsewhere.
import { giveUpNotes, notesUnsaved } from './notes';
import { newest } from './rules';

/** Also read by the few lines in src/layouts/Student.astro that put the reader back. */
const KEY = 'sa-places';
/** More places than a browser keeps in the history of a tab. */
const MOST = 100;
const address = ({ pathname, search }: { pathname: string; search: string } = location) => pathname + search;

/** What the document shows, and in which place; the browser's address runs ahead of it when the reader goes back. */
let shown = '';
let name = '';
/** Where that place stands among those before and after it, and its whole address. */
let step = 0;
let href = '';

const places = (): Record<string, number> => {
  try {
    return JSON.parse(sessionStorage.getItem(KEY) ?? '{}');
  } catch {
    return {}; // No storage: a page opens at its top.
  }
};
/** Writes down where the reader is on the page that is shown. */
const keep = () => {
  if (!name) return;
  try {
    sessionStorage.setItem(KEY, JSON.stringify(newest(places(), name, scrollY, MOST)));
  } catch {
    // As above.
  }
};
/** Puts the reader where they were in the place that is open now, if that is known. */
const putBack = () => {
  const top = places()[name];
  if (top !== undefined && top !== scrollY) scrollTo({ top, behavior: 'instant' });
};
/** The mark of a new place in the history. */
const mark = (step: number) => ({ sa: Math.random().toString(36).slice(2), step });
/** The place in the history that is open now shows what the document shows. It is given a mark, unless it has one. */
const settle = () => {
  shown = address();
  // The same address again has taken the place of the one before; any other comes after it.
  if (!history.state?.sa) history.replaceState({ ...history.state, ...mark(href === location.href ? step : step + 1) }, '');
  name = history.state.sa;
  step = history.state.step ?? step;
  href = location.href;
  // Else the browser would scroll the old content to where the new one was left.
  history.scrollRestoration = 'manual';
};

/** The browser is on its way back to the place that is shown. */
let returning: { there: Promise<void>; arrived: () => void } | undefined;
/**
 * The browser has gone to another place of the history, and the student has not
 * followed: something else was pressed before its page was there, or the student
 * stays with unsaved notes. It is sent back to the place that is shown, so that
 * the history is as if it had never left. There at once, as a rule: no page is loaded.
 */
export function comeBack(): Promise<void> {
  if (returning) return returning.there;
  const away = step - (history.state?.step ?? step);
  if (!away) return Promise.resolve();
  let arrived = () => {};
  const there = new Promise<void>((resolve) => (arrived = resolve));
  returning = { there, arrived };
  history.go(away);
  // Should nothing come of it, the next page simply goes in where the browser is.
  setTimeout(() => {
    if (returning?.there !== there) return;
    returning = undefined;
    arrived();
  }, 500);
  return there;
}

/** Whether this is the page that is shown. */
export const isShown = (url: string) => address(new URL(url)) === shown;

/** The page that is shown goes by another address from here on: a part of the old one counted only once. */
export function readdress(url: string) {
  history.replaceState(history.state, '', url);
  if (!shown) return; // not set up yet: it will find the new one
  shown = address();
  href = location.href;
}

/** The next page is in: its address, and a place of its own unless it is the same page again, as with any link. */
export function moveOn(url: string) {
  keep();
  // It comes after the place the browser is at, whatever is shown.
  if (url !== location.href) history.pushState(mark((history.state?.step ?? step) + 1), '', url);
  settle();
}

/** The page of another place in the history is in, the one the browser has gone to already. How far down the reader was in it. */
export function moveBack(): number {
  keep();
  settle();
  return places()[name] ?? 0;
}

/**
 * Asks before notes are lost that were typed and not saved; the browser asks
 * before a page is left, but Back within this document it does not call
 * leaving. If the student stays, so does the history.
 */
export function mayGoBack(): boolean {
  if (!notesUnsaved()) return true;
  if (confirm('Leave this page? Your notes are not saved yet.')) {
    giveUpNotes(true); // the browser is not to ask once more
    return true;
  }
  if (history.state?.step === undefined || history.state.step === step) {
    // It is not known how far away the shown place is: then it gets a new one.
    history.pushState(mark(step + 1), '', shown);
    settle();
  } else void comeBack();
  return false;
}

interface Turn {
  /** Another page of the history is wanted: the one at the browser's address. */
  to(): void;
  /** The one that is shown is wanted after all. */
  stay(): void;
}

/**
 * The page that was loaded. While it was loading the reader may have gone back
 * once more: then the address is another one by now, and nobody has been told.
 * Both the server and the browser must say so, each in its own words.
 */
const loaded = document.querySelector<HTMLElement>('.sa')?.dataset.address;
const asked = performance.getEntriesByType('navigation')[0]?.name;
const overtaken = loaded !== undefined && loaded !== address() && asked !== undefined && address(new URL(asked)) !== address();

/** Once for as long as the document lives. */
export function setUpPlaces(turn: Turn) {
  if (overtaken) {
    shown = loaded;
    history.scrollRestoration = 'manual';
    turn.to();
  } else {
    settle();
    // The few lines in the page have done it, as far as the page was there by then.
    putBack();
  }
  addEventListener('pagehide', keep);
  // A phone may end a page that is put aside without another word.
  document.addEventListener('visibilitychange', () => document.hidden && keep());
  // On to another part of the same page (#your-notes): where the reader is, before the browser goes there.
  addEventListener(
    'click',
    (event) => {
      const link = event.target instanceof Element ? event.target.closest<HTMLAnchorElement>('a[href]') : null;
      if (link?.hash && address(link) === shown) keep();
    },
    true,
  );
  addEventListener('popstate', () => {
    if (returning) {
      const { arrived } = returning;
      returning = undefined;
      arrived();
      if (history.state?.sa === name) return; // else the student was quicker, and is somewhere else again
    }
    if (address() === shown) {
      // That other part: a new place, and the reader is there. Or between two parts of the page, or it was opened twice.
      if (!history.state?.sa) return settle();
      keep();
      settle();
      putBack();
      turn.stay();
    } else if (mayGoBack()) turn.to();
  });
  // Kept whole by the browser, but gone back to at another of its places.
  addEventListener('pageshow', (event) => event.persisted && address() !== shown && location.reload());
}
