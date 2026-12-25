// How the glass lens behind the student area's tabs moves
// (src/components/students/StudentNav.astro). Pure functions only, so they can
// be tested without a browser.
//
// The lens has two edges and each is on its own spring. The one in front is
// quick, the one behind it soft, so the lens stretches as it leaves and gathers
// itself as it lands, and either can be sent somewhere else at any moment
// without a jump. Places are counted in tabs: the first tab is from 0 to 1.
// Times are in seconds.

/** One edge: where it is and how fast it is going (tabs a second). */
export interface Edge {
  x: number;
  v: number;
}
export interface Lens {
  left: Edge;
  right: Edge;
}
/** Where the two edges should come to rest. */
export type Spot = [left: number, right: number];

/** A spring, by its natural speed (radians a second) and damping (1: no overshoot at all). */
interface Spring {
  speed: number;
  damping: number;
}
const FRONT: Spring = { speed: 27, damping: 0.86 };
const BACK: Spring = { speed: 17, damping: 0.88 };
/** While a finger holds it the lens hardly trails. */
const HELD_FRONT: Spring = { speed: 60, damping: 0.95 };
const HELD_BACK: Spring = { speed: 34, damping: 0.95 };

/** How far the lens reaches towards the tab under the mouse, in tabs. */
const REACH = 0.13;
const FRAME = 1 / 60;
/** Nothing takes longer than this, whatever it was doing before. */
const LONGEST = 0.6;
/** Closer than this to its place, and slower than this, an edge has arrived. */
const NEAR = 0.002;
const SLOW = 0.05;

/** Where a spring let go at `from` is after `t` seconds: the exact answer, not a sum of small steps. */
export function springAt(from: Edge, to: number, { speed, damping }: Spring, t: number): Edge {
  const fade = speed * damping;
  const swing = speed * Math.sqrt(1 - damping * damping);
  const away = from.x - to;
  const push = (from.v + fade * away) / swing;
  const cos = Math.cos(swing * t);
  const sin = Math.sin(swing * t);
  const left = Math.exp(-fade * t);
  const x = left * (away * cos + push * sin);
  return { x: to + x, v: left * swing * (push * cos - away * sin) - fade * x };
}

export const onTab = (tab: number): Spot => [tab, tab + 1];
export const still = ([left, right]: Spot): Lens => ({ left: { x: left, v: 0 }, right: { x: right, v: 0 } });

/** The mouse is on another tab: the near edge reaches for it, the far edge stays where it is. */
export function leaning(home: number, hovered: number): Spot {
  if (hovered > home) return [home, home + 1 + REACH];
  if (hovered < home) return [home - REACH, home + 1];
  return onTab(home);
}

/** Held by a finger: centred under it, but never past the ends of the bar. */
export function heldAt(finger: number, tabs: number): Spot {
  const middle = Math.min(Math.max(finger, 0.5), tabs - 0.5);
  return [middle - 0.5, middle + 0.5];
}

/** The tab under a finger, which may have strayed past either end. */
export const tabUnder = (finger: number, tabs: number): number => Math.min(Math.max(Math.floor(finger), 0), tabs - 1);

/** The lens `t` seconds after it set off from `from` for `to`. */
export function lensAt(from: Lens, to: Spot, t: number, held = false): Lens {
  const front = held ? HELD_FRONT : FRONT;
  const back = held ? HELD_BACK : BACK;
  const rightwards = to[0] + to[1] >= from.left.x + from.right.x;
  return {
    left: springAt(from.left, to[0], rightwards ? back : front, t),
    right: springAt(from.right, to[1], rightwards ? front : back, t),
  };
}

/**
 * The lens as a CSS transform of a box one tab wide that stands on the first
 * tab. The ends of the bar are walls: the lens gives a little against them. As
 * it grows longer it grows thinner, as a drop does.
 */
export function pose(lens: Lens, tabs: number): string {
  const left = Math.max(lens.left.x, 0);
  const right = Math.min(lens.right.x, tabs);
  const width = Math.max(right - left, 0.7);
  const height = Math.min(Math.max(1 - 0.22 * (width - 1), 0.84), 1.04);
  const move = (left + right - 1) / 2;
  return `translateX(${round(move * 100)}%) scale(${round(width)}, ${round(height)})`;
}
const round = (n: number) => Number(n.toFixed(4));

const arrived = (edge: Edge, to: number) => Math.abs(edge.x - to) < NEAR && Math.abs(edge.v) < SLOW;

/** A whole trip as the frames of an animation, so the browser can play it without the page's help. */
export function trip(from: Lens, to: Spot, tabs: number): { frames: string[]; ms: number } {
  const frames = [pose(from, tabs)];
  for (let t = FRAME; t < LONGEST; t += FRAME) {
    const lens = lensAt(from, to, t);
    if (arrived(lens.left, to[0]) && arrived(lens.right, to[1])) break;
    frames.push(pose(lens, tabs));
  }
  frames.push(pose(still(to), tabs));
  return { frames, ms: Math.round((frames.length - 1) * FRAME * 1000) };
}
