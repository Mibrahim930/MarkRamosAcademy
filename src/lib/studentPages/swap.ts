// A tab of the bar opens its page in place: the page is fetched as the tab is
// tapped, the same request the browser would make, and what stands in .sa above
// and below the bar is replaced in one step. The header, the footer and the bar
// stay, and with them the lens on its way. The old page stands until then.
//
// It is a shortcut and never the only way. Whatever is not exactly as expected
// (signed out, an error, another set of tabs, a new version of the site, a slow
// answer) goes to the browser, which opens the page as any link does. Nothing
// is kept of a page that is gone. `?swap=0` turns it off for this browser
// session, `?swap=1` on again.
import type { Bar } from './bar';
import { clearContent, setUpContent } from './content';
import { notesUnsaved } from './notes';
import { moveOn } from './places';
import { letGo } from './pressed';
import { hushed, isPage, LIMIT_MS, missingStyles, swapsAfter } from './rules';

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

/** Once for as long as the document lives. */
export function setUpSwap(area: HTMLElement, nav: HTMLElement, bar: Bar, more: Parameters<typeof setUpContent>[1]) {
  /** The page on its way. */
  let coming: AbortController | undefined;
  /** The student has gone elsewhere meanwhile. */
  const drop = () => {
    if (!coming) return;
    coming.abort();
    coming = undefined;
    bar.stay();
  };

  /** Opens a tab in place; false if the browser is to do it. */
  bar.opens((link, tab) => {
    coming?.abort();
    coming = undefined;
    // Comment mode pins its notes to the page it was loaded on.
    if (!on || notesUnsaved() || document.querySelector('[data-rvw]') || new URLSearchParams(location.search).has('review')) return false;
    if (link.origin !== location.origin || link.target) return false;
    const mine = (coming = new AbortController());
    open(link.href, tab, mine.signal).then(
      () => {
        if (coming === mine) coming = undefined;
      },
      () => {
        if (coming !== mine) return; // another page was chosen on the way
        coming = undefined;
        mine.abort();
        location.assign(link.href);
      },
    );
    return true;
  });

  async function open(url: string, tab: number, over: AbortSignal) {
    const limit = new AbortController();
    const timer = setTimeout(() => limit.abort(), LIMIT_MS);
    over.addEventListener('abort', () => limit.abort(), { once: true });
    const { signal } = limit;
    let page: Document | undefined;
    try {
      // The same request a tap makes, so visits are counted as they are (src/server/students.ts).
      const answer = await fetch(url, { cache: 'no-store', credentials: 'same-origin', redirect: 'manual', headers: { Accept: 'text/html' }, signal });
      if (!isPage({ status: answer.status, type: answer.type, redirected: answer.redirected, contentType: answer.headers.get('content-type') })) throw new Error('not that page');
      page = new DOMParser().parseFromString(hushed(await answer.text()), 'text/html');
      const next = page.querySelector('#main > .sa');
      const nextBar = next?.querySelector(':scope > .sn');
      if (!next || !nextBar || !nextBar.previousElementSibling || !nextBar.nextElementSibling) throw new Error('not a student page');
      if (tabsOf(nextBar) !== tabsOf(nav) || !nextBar.querySelectorAll('.sn-tab')[tab]?.hasAttribute('aria-current')) throw new Error('other tabs');
      if (page.querySelector('[data-rvw]')) throw new Error('comment mode');
      // A script this page does not have: that page brings something with it, or the site has a new version.
      const scripts = new Set(scriptsIn(document));
      if (!scriptsIn(page).every((script) => scripts.has(script))) throw new Error('other scripts');
      await bringStyles(page, signal);
      // Typed while the page was on its way: only the browser may ask.
      if (signal.aborted || notesUnsaved()) throw new Error('not now');
      clearTimeout(timer);
      coming = undefined; // from here on it is not to be stopped
      try {
        put(url, tab, page, next, nextBar);
      } catch {
        location.assign(url);
      }
    } finally {
      clearTimeout(timer);
      // Chromium keeps a document that was only read for as long as there is a video in it.
      page?.querySelectorAll('video').forEach((video) => video.remove());
    }
  }

  /** All in one go, so that no frame shows half of it. */
  function put(url: string, tab: number, page: Document, next: Element, nextBar: Element) {
    // Copied, not moved: in the document it was read into, a video has tried its
    // file already and failed, there being no page to play it on.
    const nodes = [...next.childNodes].map((node) => (node === nextBar ? nextBar : document.importNode(node, true)));
    const at = nodes.indexOf(nextBar);
    letGo();
    clearContent();
    moveOn(url);
    introduce(page);
    for (const node of [...area.childNodes]) if (node !== nav) node.remove();
    nav.before(...nodes.slice(0, at));
    nav.after(...nodes.slice(at + 1));
    scrollTo({ top: 0, behavior: 'instant' });
    // What a new page does for a keyboard and a screen reader: both start at its
    // beginning, and the reader hears what page it is. The focus on the page's
    // heading does that in one; left on the tab, neither would know of the change.
    area.querySelector<HTMLElement>('h1')?.focus({ preventScroll: true });
    bar.arrived(tab);
    setUpContent(area, more);
    dispatchEvent(new Event('sa-content'));
  }

  // Another link, a form, Back: that is where the student is going now.
  window.navigation?.addEventListener('navigate', drop);
  addEventListener('submit', (event) => event.defaultPrevented || drop());
  addEventListener('click', (event) => {
    const link = event.target instanceof Element ? event.target.closest('a[href]') : null;
    if (link && !event.defaultPrevented && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) drop();
  });
  addEventListener('popstate', drop);
}
