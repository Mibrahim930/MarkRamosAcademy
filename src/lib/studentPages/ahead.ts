// Fetches the pages of the other tabs ahead, so that a tap on one does not wait
// for the server: soon after a page has opened, one after the other, and once
// more as a finger lands on a tab, for one that is not kept (any more).
//
// Opening a page may write a visit down on the server (src/server/students.ts),
// and opening a post takes its "New" mark away. Fetching one ahead does
// neither: the request says so. Nothing at all is fetched ahead unless the
// student has just opened a page: a phone that wakes in a pocket asks for
// nothing, and the first page opened after a rest is asked for as it is opened,
// which writes the visit down. Nor is anything on a connection where it would
// cost the student something.
import { fetchAhead, forget, forgetEverywhere, isHere } from './pages';
import { isShown } from './places';
import { fetchesAhead, stylesIn } from './rules';
import { settle } from './watching';

/** The page on the screen, its pictures too, comes before those that may be next. */
const SETTLE_MS = 300;

interface NetworkInformation {
  saveData?: boolean;
  effectiveType?: string;
}

export interface Ahead {
  /** A page is on the screen that the server was asked for at that time. */
  opened(asked: number): void;
  /** A finger has landed on a link to this page, or has just tapped it. */
  touched(url: string): void;
}

/** Once for as long as the document lives. `busy` says when it is not the time: a page is being opened, or none is changed in place. */
export function setUpAhead(tabs: HTMLAnchorElement[], busy: () => boolean): Ahead {
  let since = Date.now();
  let timer = 0;
  const may = () => {
    const { saveData = false, effectiveType } = (navigator as { connection?: NetworkInformation }).connection ?? {};
    return !busy() && fetchesAhead({ sinceOpened: Date.now() - since, hidden: document.hidden, saveData, connection: effectiveType });
  };

  /** Styles of a page that this document has not: into the browser's own cache, where they are kept for good. */
  const warmed = new Set<string>();
  const warm = (html: string) => {
    for (const href of stylesIn(html)) {
      if (warmed.has(href) || document.head.querySelector(`link[href="${href}"]`)) continue;
      warmed.add(href);
      void fetch(href, { priority: 'low' })
        .then((answer) => answer.arrayBuffer())
        .catch(() => warmed.delete(href));
    }
  };
  const round = async () => {
    for (const { href } of tabs) {
      if (!may()) return;
      if (isShown(href) || isHere(href)) continue;
      try {
        warm((await fetchAhead(href, 'low')).html);
      } catch {
        return; // signed out, or the server has trouble enough: a tap will find out
      }
    }
  };
  const plan = () => {
    clearTimeout(timer);
    timer = window.setTimeout(round, SETTLE_MS);
  };

  if (document.readyState === 'complete') plan();
  else addEventListener('load', plan, { once: true });
  addEventListener('sa-changed', plan);
  // Put aside or left: what is kept is kept for as long as it is looked at. And
  // no round begins when the student comes back; the next page they open brings one.
  const away = () => {
    clearTimeout(timer);
    forget();
  };
  addEventListener('pagehide', away);
  document.addEventListener('visibilitychange', () => document.hidden && away());
  // A form sent the browser's own way: signing in or out, a new password.
  addEventListener('submit', (event) => event.defaultPrevented || forgetEverywhere());

  return {
    opened(asked) {
      since = asked;
      plan();
    },
    touched(url) {
      if (!may() || isShown(url)) return;
      // A video was played here: the next page is to show how far. What is kept does not.
      settle();
      if (!isHere(url)) fetchAhead(url).catch(() => {});
    },
  };
}
