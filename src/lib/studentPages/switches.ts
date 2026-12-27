// The page's own switches (.sa-tabs: the library's two views, Saved and Your
// notes, the three speeds of the study player) have the tab bar's lens: one
// white capsule with a short red line that slides to the one chosen. Without
// this script each shows its chosen one as it is, with no slide (students.css 6).
//
// A switch of links opens another page, which comes in place (swap.ts) and
// brings a switch of its own. The lens of that one starts where the old one
// was, so the slide goes on across the change.
import { isPlain } from './pressed';
import type { SetUp } from './content';

const CHOSEN = ':scope > :is([aria-current="page"], [aria-pressed="true"])';
type Box = { x: number; y: number; w: number; h: number };

/** Where the lens of the switch last stood, by the switch's name, for the page that follows. */
const left = new Map<string, { box: Box; at: number }>();
/** A page that takes longer than this has not been slid to. */
const CARRY_MS = 1500;

export const setUpSwitches: SetUp = (content, signal) => {
  for (const el of content.querySelectorAll<HTMLElement>('.sa-tabs')) setUp(el, signal);
};

function setUp(el: HTMLElement, signal: AbortSignal) {
  const name = `${el.className} ${el.getAttribute('aria-label') ?? ''}`;
  /** A link of the switch that was pressed: its page is on the way. */
  let going: HTMLElement | undefined;

  const boxOf = (item: HTMLElement): Box => ({ x: item.offsetLeft, y: item.offsetTop, w: item.offsetWidth, h: item.offsetHeight });
  const put = (box: Box) => {
    el.style.setProperty('--st-x', `${box.x}px`);
    el.style.setProperty('--st-y', `${box.y}px`);
    el.style.setProperty('--st-w', `${box.w}px`);
    el.style.setProperty('--st-h', `${box.h}px`);
  };
  const place = () => {
    const item = going ?? el.querySelector<HTMLElement>(CHOSEN);
    el.toggleAttribute('data-lens-none', !item);
    if (item) put(boxOf(item));
  };
  /** Without a slide: the first time, and when the switch itself changes its size. */
  const still = (work: () => void) => {
    el.removeAttribute('data-lens-live');
    work();
    void el.offsetWidth;
    el.setAttribute('data-lens-live', '');
  };

  el.setAttribute('data-lens', '');
  const before = left.get(name);
  left.delete(name);
  if (before && Date.now() - before.at < CARRY_MS) {
    still(() => put(before.box));
    place();
  } else still(place);

  // Chosen by a script (a speed), or let go of: the page did not come after all.
  const watch = new MutationObserver(() => {
    if (going && !going.hasAttribute('data-held')) going = undefined;
    place();
  });
  watch.observe(el, { attributes: true, subtree: true, attributeFilter: ['aria-current', 'aria-pressed', 'data-held'] });
  const size = new ResizeObserver(() => still(place));
  size.observe(el);

  // The lens leaves as a link is pressed; the page it opens finds it on its way.
  el.addEventListener(
    'click',
    (event) => {
      const link = event.target instanceof Element ? event.target.closest<HTMLAnchorElement>('a[href]') : null;
      if (!link || link.parentElement !== el || !isPlain(event) || link.matches('[aria-current="page"]')) return;
      going = link;
      place();
    },
    { signal },
  );

  signal.addEventListener('abort', () => {
    watch.disconnect();
    size.disconnect();
    if (!going) return;
    // Where it is on its way, not where it is going.
    const lens = getComputedStyle(el, '::before');
    const [x = 0, y = 0] = lens.translate.split(' ').map(parseFloat);
    const w = parseFloat(lens.width);
    const h = parseFloat(lens.height);
    if ([x, y, w, h].every(Number.isFinite)) left.set(name, { box: { x, y, w, h }, at: Date.now() });
  });
}
