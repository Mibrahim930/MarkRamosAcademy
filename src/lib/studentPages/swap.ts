// The pages of the student area change in place: a tab of the bar, a card or
// any other link to one of them, Back and Forward. The page was fetched ahead or
// is fetched now (pages.ts), and what stands in .sa above and below the bar is
// replaced in one step. The header, the footer and the bar stay, and with them
// the lens on its way. The old page stands until then.
//
// It is a shortcut and never the only way. Whatever is not exactly as expected
// (signed out, an error, another set of tabs, a new version of the site, a dead
// connection) goes to the browser, which opens the page as any link does; that
// holds for a page that was fetched ahead as for one that comes now. `?swap=0` turns it off for this browser
// session, `?swap=1` on again.
import { setUpAhead } from './ahead';
import type { Bar } from './bar';
import { clearContent, setUpContent } from './content';
import { giveUpNotes, notesUnsaved } from './notes';
import { comeBack, isShown, mayGoBack, moveBack, moveOn } from './places';
import { askAgain, forgetEverywhere, getPage, Nothing, silence } from './pages';
import { isPlain, letGo } from './pressed';
import { AGAIN_MS, hasOtherStyles, hushed, missingStyles, opensInPlace, swapsAfter } from './rules';
import { settle } from './watching';

const ON = 'sa-swap';
let on = true;
try {
  on = swapsAfter(location.search, sessionStorage.getItem(ON) !== '0');
  sessionStorage.setItem(ON, on ? '1' : '0');
} catch {
  // No storage: as it is by itself.
}

const STYLES = 'link[rel="stylesheet"], style';
const styleOf = (el: Element) => el.getAttribute('href') ?? el.textContent!;
const scriptOf = (el: HTMLScriptElement) => el.getAttribute('src') ?? el.textContent!;
const scriptsIn = (doc: Document) => [...doc.querySelectorAll<HTMLScriptElement>('script:not([type="application/ld+json"])')].map(scriptOf);
const stylesOf = (doc: Document) => [...doc.head.querySelectorAll('link[rel="stylesheet"]')].map(styleOf);
const isSame = (one: string, other: string) => one.split('#')[0] === other.split('#')[0];
/** Not a telephone number or an email address, which leave the page where it is. */
const isWeb = (url: string) => /^https?:/.test(url);
const tabsOf = (nav: Element) => [...nav.querySelectorAll('.sn-tab')].map((tab) => tab.getAttribute('href')).join(' ');

/** Puts in the styles that page has and this one has not, and waits for those that are files. */
async function bringStyles(page: Document, signal: AbortSignal) {
  const here = new Map([...document.head.querySelectorAll(STYLES)].map((el) => [styleOf(el), el]));
  const there = new Map([...page.head.querySelectorAll(STYLES)].map((el) => [styleOf(el), el]));
  const waiting: Promise<void>[] = [];
  for (const { style, after } of missingStyles([...here.keys()], [...there.keys()])) {
    const el = document.importNode(there.get(style)!, true);
    if (el instanceof HTMLLinkElement) {
      // For print alone until it is there: nothing on the screen waits for it.
      el.media = 'print';
      waiting.push(
        new Promise((done, fail) => {
          el.onload = () => {
            el.onload = el.onerror = null;
            el.sheet!.media.mediaText = 'all';
            done();
          };
          el.onerror = fail;
          signal.addEventListener('abort', fail, { once: true });
        }),
      );
    }
    const before = after === undefined ? undefined : here.get(after);
    if (before) before.after(el);
    else document.head.prepend(el);
    here.set(style, el);
  }
  try {
    await Promise.all(waiting);
  } catch (error) {
    // Not here after all: the next try starts afresh.
    for (const el of here.values()) if (el instanceof HTMLLinkElement && el.onload) el.remove();
    throw error;
  }
}

/** What the browser shows and tells others about the page, beside its address. */
function introduce(page: Document) {
  document.title = page.title;
  for (const meta of page.head.querySelectorAll<HTMLMetaElement>('meta[property], meta[name]')) {
    const key = meta.hasAttribute('property') ? 'property' : 'name';
    const mine = document.head.querySelector<HTMLMetaElement>(`meta[${key}="${meta.getAttribute(key)}"]`);
    if (mine && mine.content !== meta.content) mine.content = meta.content;
  }
}

/** How a page is asked for: with a tab of the bar, by Back or Forward, or else with a link. */
type Way = { tab?: number; back?: boolean };

/**
 * What a new page does for a screen reader and for a keyboard. The reader hears
 * what page it is: the heading has the focus. The keyboard starts at the
 * beginning of the page: the first Tab goes to "Skip to content", unless the
 * student has pressed somewhere before.
 */
function introduceTo(heading: HTMLElement) {
  // Only a script (or a finger on it) gives the heading the focus, now or when the
  // window has it again, and never to bring it into view: Base.astro would
  // scroll the page for it, away from where the reader is put.
  heading.addEventListener('focusin', (event) => event.stopPropagation());
  heading.focus({ preventScroll: true });
  const moved = new AbortController();
  const { signal } = moved;
  heading.addEventListener(
    'keydown',
    (event) => {
      if (event.key !== 'Tab' || event.shiftKey || event.metaKey || event.ctrlKey || event.altKey) return;
      const first = document.querySelector<HTMLElement>('body a[href]');
      if (!first) return;
      event.preventDefault();
      first.focus();
    },
    { signal },
  );
  for (const event of ['pointerdown', 'blur']) heading.addEventListener(event, () => moved.abort(), { signal });
}

/** Once for as long as the document lives. */
export function setUpSwap(area: HTMLElement, nav: HTMLElement, bar: Bar, more: Parameters<typeof setUpContent>[1]) {
  const tabs = [...nav.querySelectorAll<HTMLAnchorElement>('.sn-tab')];
  /** The page on its way. */
  let coming: { url: string; way: Way; pressed: number; over: AbortController } | undefined;
  /** The student has gone elsewhere meanwhile. */
  const drop = () => {
    if (!coming) return;
    coming.over.abort();
    coming = undefined;
    bar.stay();
  };
  /** The page that is shown is the one the student stays on. */
  const stay = () => {
    drop();
    giveUpNotes(false);
    bar.stay();
  };
  /**
   * The browser is loading a page in full. What is chosen now is left to it too:
   * only that ends the load before, which would else take this page's place when
   * it is done. What was pressed last is what opens.
   */
  let loading = false;

  // Comment mode pins its notes to the page it was loaded on.
  const inPlace = () => on && !document.querySelector('[data-rvw]') && !new URLSearchParams(location.search).has('review');
  const ahead = setUpAhead(tabs, () => coming !== undefined || loading || !inPlace());
  nav.addEventListener('pointerdown', (event) => {
    const tab = event.target instanceof Element && event.target.closest<HTMLAnchorElement>('.sn-tab');
    if (tab && event.isPrimary && isPlain(event)) ahead.touched(tab.href);
  });

  /** Leaves it to the browser. */
  const inFull = (url: string, { back }: Way) => {
    if (back && !mayGoBack()) return stay(); // typed since the page was asked for
    loading = true;
    if (back) location.reload(); // it is at that address already
    else location.assign(url);
  };
  /** The same, after a Back that was still on its way: from the page that is shown, so that this one stays in the history. */
  const inFullFromHere = (url: string) => {
    loading = true;
    void comeBack().then(() => inFull(url, {}));
  };

  /** Opens a page in place; false if the browser is to do it. */
  const go = (url: string, way: Way): boolean => {
    // Pressed once more while it is on its way.
    if (coming?.url === url && !way.back && !coming.way.back) {
      if (Date.now() - coming.pressed > AGAIN_MS) {
        coming.pressed = Date.now();
        askAgain(url);
      }
      return true;
    }
    const elsewhere = coming?.way.back && !way.back;
    if (way.tab === undefined) drop();
    coming?.over.abort();
    coming = undefined;
    // Notes that are not saved: only the browser may ask. (Back has asked by now.)
    if (loading || !inPlace() || notesUnsaved()) {
      if (elsewhere) inFullFromHere(url);
      return Boolean(elsewhere);
    }
    const mine = (coming = { url, way, pressed: Date.now(), over: new AbortController() });
    open(mine).then(
      () => {
        if (coming === mine) coming = undefined;
      },
      (error: unknown) => {
        if (coming !== mine) return; // another page was chosen on the way
        coming = undefined;
        mine.over.abort();
        if (!(error instanceof Nothing)) return inFull(url, way);
        // Nothing to open: as in a browser, everything stays as it is, the address too.
        letGo();
        void comeBack();
        stay();
      },
    );
    return true;
  };

  async function open(mine: NonNullable<typeof coming>) {
    const { url, way, over } = mine;
    // A Back that was still on its way is called off.
    const here = way.back ? undefined : comeBack();
    // How far the student got in a video goes to the server first (watching.ts).
    settle();
    // The page that is open, once more: the student wants to see what is new on it.
    const { html, asked } = await getPage(url, over.signal, !way.back && isShown(url));
    const { signal, end } = silence(over.signal);
    let page: Document | undefined;
    try {
      page = new DOMParser().parseFromString(hushed(html), 'text/html');
      const next = page.querySelector<HTMLElement>('#main > .sa');
      const nextBar = next?.querySelector(':scope > .sn');
      if (!next || !nextBar || !nextBar.previousElementSibling || !nextBar.nextElementSibling) throw new Error('not a student page');
      const tab = [...nextBar.querySelectorAll('.sn-tab')].findIndex((el) => el.hasAttribute('aria-current'));
      if (tabsOf(nextBar) !== tabsOf(nav)) {
        forgetEverywhere(); // signed in or out meanwhile: what is kept is not for whoever this is
        throw new Error('other tabs');
      }
      if (tab < 0 || tab !== (way.tab ?? tab)) throw new Error('not marked as that page');
      if (page.querySelector('[data-rvw]')) throw new Error('comment mode');
      // The site has a new version, or that page brings a script with it that this one does not have.
      const scripts = new Set(scriptsIn(document));
      if (next.dataset.build !== area.dataset.build || !scriptsIn(page).every((script) => scripts.has(script)) || hasOtherStyles(stylesOf(document), stylesOf(page))) throw new Error('another version');
      await bringStyles(page, signal);
      await here;
      await inOneStep(url, way, () => {
        // Typed while the page was on its way.
        if (signal.aborted || (notesUnsaved() && !way.back)) throw new Error('not now');
        coming = undefined; // from here on it is not to be stopped
        if (way.back && !mayGoBack()) return stay();
        try {
          put(url, way, tab, page!, next, nextBar);
          ahead.opened(asked);
        } catch {
          inFull(url, way);
        }
      });
    } finally {
      end();
      // Chromium keeps a document that was only read for as long as there is a video in it.
      page?.querySelectorAll('video').forEach((video) => video.remove());
    }
  }

  // Where the browser fades from one student page to the next (students.css 9), a
  // link and Back do so here too. The tabs do not, neither with their own pages
  // nor on the way back between them.
  const fading = matchMedia('(prefers-reduced-motion: no-preference) and (width >= 48rem)');
  const isTabs = (url: string) => tabs.some((tab) => isSame(tab.href, url));
  async function inOneStep(url: string, { tab, back }: Way, change: () => void) {
    if (tab !== undefined || !fading.matches || !('onpageswap' in window) || !document.startViewTransition || (back && isTabs(url) && tabs.some((one) => isShown(one.href)))) return change();
    // Scrolled out of sight: it comes from under the header, not over it, as in bar.ts.
    if (nav.firstElementChild!.getBoundingClientRect().bottom < 0) nav.setAttribute('data-pinned', '');
    const fade = document.startViewTransition(() => {
      nav.removeAttribute('data-pinned');
      change();
    });
    fade.ready.catch(() => {});
    fade.finished.catch(() => {});
    await fade.updateCallbackDone;
  }

  // What was under a finger (or the mouse button) as the page changed is gone, and
  // what stands there now was not meant: the click that follows opens nothing.
  let pressing: EventTarget | null = null;
  let gone = false;
  let timer = 0;
  const lifted = () => {
    pressing = null;
    gone = false;
  };
  const lifting = () => {
    clearTimeout(timer);
    timer = window.setTimeout(lifted, 700); // the click comes before that, if one comes
  };
  addEventListener('pointerdown', ({ target }) => {
    clearTimeout(timer);
    lifted();
    pressing = target;
  }, true);
  addEventListener('pointerup', lifting, true);
  addEventListener('pointercancel', lifting, true);
  addEventListener('click', (event) => {
    if (!event.isTrusted) return; // made by a script: a tab, as the finger lifts (bar.ts)
    if (gone) {
      event.preventDefault();
      event.stopImmediatePropagation();
    }
    lifted();
  }, true);

  /** All in one go, so that no frame shows half of it. */
  function put(url: string, { back }: Way, tab: number, page: Document, next: Element, nextBar: Element) {
    // Copied, not moved: in the document it was read into, a video has tried its
    // file already and failed, there being no page to play it on.
    const nodes = [...next.childNodes].map((node) => (node === nextBar ? nextBar : document.importNode(node, true)));
    const at = nodes.indexOf(nextBar);
    let top = 0;
    if (back) top = moveBack();
    else moveOn(url);
    letGo();
    clearContent();
    introduce(page);
    for (const node of [...area.childNodes]) if (node !== nav) node.remove();
    nav.before(...nodes.slice(0, at));
    nav.after(...nodes.slice(at + 1));
    if (pressing instanceof Element && !pressing.isConnected) {
      gone = true;
      pressing = null;
    }
    scrollTo({ top, behavior: 'instant' });
    const heading = area.querySelector<HTMLElement>('h1');
    if (heading) introduceTo(heading);
    bar.arrived(tab);
    setUpContent(area, more);
    dispatchEvent(new Event('sa-content'));
  }

  bar.opens((link, tab) => link.origin === location.origin && !link.target && go(link.href, { tab }));
  const isOurs = (link: HTMLAnchorElement) => opensInPlace(link, link.hasAttribute('download'), location.origin);
  // Any other link, once nobody else has taken the click; and a form: that is where the student is going now.
  addEventListener('click', (event) => {
    const link = event.target instanceof Element ? event.target.closest<HTMLAnchorElement>('a[href]') : null;
    if (!link || event.defaultPrevented || !isPlain(event)) return;
    if (area.contains(link) && !nav.contains(link) && isOurs(link) && go(link.href, {})) return event.preventDefault();
    const elsewhere = coming?.way.back;
    drop();
    if (link.target || link.hasAttribute('download') || !isWeb(link.href) || isSame(link.href, location.href)) return;
    if (elsewhere) {
      event.preventDefault();
      inFullFromHere(link.href);
    } else loading = true;
  });
  addEventListener('submit', (event) => {
    if (event.defaultPrevented) return;
    drop();
    loading = true;
  });
  // The browser itself knows best, where it says so: Back to a page of another document too, and when nothing came of it.
  // (Within this document places.ts and the clicks above tell.)
  window.navigation?.addEventListener('navigate', (event) => {
    if (event.destination.sameDocument) return;
    drop();
    if (event.downloadRequest === null && isWeb(event.destination.url)) loading = true;
  });
  window.navigation?.addEventListener('navigateerror', () => (loading = false));
  addEventListener('pageshow', (event) => event.persisted && (loading = false));

  return {
    /** A link is all but opened: its page is asked for a moment before the click. */
    meant: (link: HTMLAnchorElement) => isOurs(link) && ahead.touched(link.href),
    /** Back or Forward: the browser is at the address already. */
    to() {
      drop();
      bar.going(location.pathname);
      if (!go(location.href, { back: true })) inFull(location.href, { back: true });
    },
    stay,
  };
}
