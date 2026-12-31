// A tapped card or link in the student area answers as the finger lands and
// stays pressed until what it opens is there: the wait is never silent. (The
// tab bar answers in its own way, bar.ts, and a form's button with aria-busy.)
// The look is `[data-held]` in students.css, the same as while it is pressed.

/** A card is pressed as a whole: the link on its title covers it. */
const WHOLE = '.sa-card, .hm-news-row';
/** Further than this and the finger is not tapping. */
const SLOP = 12;

let held: HTMLElement | undefined;
let timer = 0;
/** Holds a card or link down; after a while it lets go by itself, if nothing has come of it. */
const hold = (place: HTMLElement, ms: number) => {
  if (held !== place) letGo();
  held = place;
  held.toggleAttribute('data-held', true);
  clearTimeout(timer);
  timer = window.setTimeout(letGo, ms);
};
export const letGo = () => {
  clearTimeout(timer);
  held?.removeAttribute('data-held');
  held = undefined;
};

/** The link that was meant and what shows it; nothing for one that opens no other page here. */
const linkAt = (target: EventTarget | null): { link: HTMLAnchorElement; place: HTMLElement } | undefined => {
  const link = target instanceof Element ? target.closest<HTMLAnchorElement>('a[href]') : null;
  if (!link || (link.target && link.target !== '_self') || link.hasAttribute('download') || !/^https?:$/.test(link.protocol)) return;
  if (link.hash && link.pathname === location.pathname && link.search === location.search) return;
  if (link.closest('.sn')) return;
  return { link, place: (link.matches('.stretched-link') && link.closest<HTMLElement>(WHOLE)) || link };
};
/** Not one that asks for a new tab or window, or for a menu. */
export const isPlain = (event: MouseEvent) => !event.button && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey;

/**
 * Once for as long as the document lives: it listens on the student area, not on
 * its links. `meant` is told of a link as soon as it is all but certain that it
 * is being opened: a mouse button that goes down on it, a finger that lifts (one
 * that lands may be about to scroll).
 */
export function setUpPressed(area: HTMLElement, meant: (link: HTMLAnchorElement) => void) {
  let start: { id: number; x: number; y: number; link: HTMLAnchorElement } | undefined;
  area.addEventListener('pointerdown', (event) => {
    const found = event.isPrimary && isPlain(event) ? linkAt(event.target) : undefined;
    if (!found) return;
    start = { id: event.pointerId, x: event.clientX, y: event.clientY, link: found.link };
    hold(found.place, 10_000);
    if (event.pointerType === 'mouse') meant(found.link);
  });
  // The click is a moment behind the finger that lifts, on an iPhone 32 ms and
  // more. Should none come (the finger rolled off, or only its menu opened), it lets go.
  area.addEventListener('pointerup', (event) => {
    if (start?.id !== event.pointerId) return;
    const far = Math.hypot(event.clientX - start.x, event.clientY - start.y);
    const { link } = start;
    start = undefined;
    if (!held) return;
    if (far > SLOP) return letGo();
    hold(held, 700);
    if (event.pointerType !== 'mouse') meant(link);
  });
  // The finger scrolls the page.
  addEventListener('pointercancel', (event) => {
    if (start?.id !== event.pointerId) return;
    start = undefined;
    letGo();
  });
  addEventListener('click', (event) => {
    const found = isPlain(event) ? linkAt(event.target) : undefined;
    if (found) hold(found.place, 10_000);
  });
  // Not leaving after all: stopped, or the student stays with unsaved notes.
  window.navigation?.addEventListener('navigateerror', () => setTimeout(letGo, 50));
  // Back on a page the browser kept.
  addEventListener('pageshow', (event) => event.persisted && letGo());
}
