// How the glass lens behind the student area's tabs moves
// (src/components/students/StudentNav.astro). Pure functions only, so they can
// be tested without a browser.
//
// The lens has two edges and each is on its own spring. The one in front is
// quick, the one behind it soft, so the lens stretches as it leaves and gathers
// itself as it lands, and either can be sent somewhere else at any moment
// without a jump. Places are counted in tabs: the first tab is from 0 to 1.
// Times are in seconds.
//
// The same springs are drawn in two ways. On a computer the lens is a box that
// really changes its size (pose). On a touch screen it is one tab wide and only
// ever moved and scaled (glide): that a phone can do by itself, smoothly, while
// the page is busy; a size it has to lay out and paint again for every frame.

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
const FRONT: Spring = { speed: 28, damping: 0.86 };
const BACK: Spring = { speed: 19, damping: 0.88 };
/** A longer trip is a little calmer: four tabs take 1.4 times as long as one. */
const CALMER = 0.25;
/** While a finger holds it the lens hardly trails. */
const HELD_FRONT: Spring = { speed: 60, damping: 0.95 };
const HELD_BACK: Spring = { speed: 34, damping: 0.95 };

/** How far the lens reaches towards the next tab when the mouse is on it, in tabs. */
const REACH = 0.09;
/** A lens picked up on its way closes two thirds of what is left in this time. */
const CLOSING = 0.04;
const FRAME = 1 / 60;
/** Nothing takes longer than this, whatever it was doing before. */
const LONGEST = 0.8;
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

/** The mouse is on another tab: the near edge reaches for it, less the further away it is; the far edge stays. */
export function leaning(home: number, hovered: number): Spot {
  if (hovered > home) return [home, home + 1 + REACH / (hovered - home)];
  if (hovered < home) return [home - REACH / (home - hovered), home + 1];
  return onTab(home);
}

/** Held by a finger: centred under it, but never past the ends of the bar. */
export function heldAt(finger: number, tabs: number): Spot {
  const middle = Math.min(Math.max(finger, 0.5), tabs - 0.5);
  return [middle - 0.5, middle + 0.5];
}

/** The tab under a finger, which may have strayed past either end. */
export const tabUnder = (finger: number, tabs: number): number => Math.min(Math.max(Math.floor(finger), 0), tabs - 1);

/** How far off the bar, to any side, a finger may stray before letting go means "never mind" (px). */
const STRAY = 56;
export const strayed = (x: number, y: number, bar: Pick<DOMRect, 'left' | 'right' | 'top' | 'bottom'>): boolean =>
  x < bar.left - STRAY || x > bar.right + STRAY || y < bar.top - STRAY || y > bar.bottom + STRAY;

const at = (pace: number, { speed, damping }: Spring): Spring => ({ speed: speed * pace, damping });

/** On a touch screen the whole trip is this much quicker: it should be over before the next page is there. */
export const QUICK = 1.3;

/** The lens `t` seconds after it set off from `from` for `to`. */
export function lensAt(from: Lens, to: Spot, t: number, held = false, quick = 1): Lens {
  const way = (to[0] + to[1] - from.left.x - from.right.x) / 2;
  const rightwards = way >= 0;
  const pace = held ? 1 : quick * Math.max(Math.abs(way), 1) ** -CALMER;
  const front = at(pace, held ? HELD_FRONT : FRONT);
  const back = at(pace, held ? HELD_BACK : BACK);
  return {
    left: springAt(from.left, to[0], rightwards ? back : front, t),
    right: springAt(from.right, to[1], rightwards ? front : back, t),
  };
}

/** Held by a finger on a touch screen: under it at once, but for what is left of the way it still had to go when it was picked up. */
export function carriedAt(finger: number, gap: number, since: number, tabs: number): Spot {
  const [left, right] = heldAt(finger, tabs);
  const rest = gapAfter(gap, since);
  return heldAt((left + right) / 2 + rest, tabs);
}
/** That rest, `since` seconds after the lens was picked up `gap` tabs away; gone in about a tenth of a second. */
export const gapAfter = (gap: number, since: number): number => (Math.abs(gap) * Math.exp(-since / CLOSING) < NEAR ? 0 : gap * Math.exp(-since / CLOSING));

/** The lens as CSS: the transform that puts it in its place and, on a computer, its size. */
export interface Pose {
  width?: string;
  height?: string;
  transform: string;
}

/**
 * How the lens is drawn when it is there. It is a box of that size and not one
 * tab scaled up, so its ends stay round and its edge stays fine however long
 * it grows. As it grows longer it grows thinner, as a drop does. The ends of
 * the bar are walls: the lens gives a little against them. (`--sn-tab` and
 * `--sn-lens` are the size of the lens at rest; see the style in
 * StudentNav.astro. A percentage in a transform is of the box's own size.)
 */
export function pose(lens: Lens, tabs: number): Pose {
  const left = Math.max(lens.left.x, 0);
  const right = Math.min(lens.right.x, tabs);
  const width = Math.max(right - left, 0.7);
  const height = Math.min(Math.max(1 - 0.22 * (width - 1), 0.84), 1.04);
  return {
    width: `calc(${round(width)} * var(--sn-tab))`,
    height: `calc(${round(height)} * var(--sn-lens))`,
    transform: `translate(${round((((left + right - width) / 2) / width) * 100)}%, ${round((1 / height - 1) * 50)}%)`,
  };
}
const round = (n: number) => Number(n.toFixed(4));

/**
 * The same on a touch screen: one tab wide, moved to the middle of the two
 * edges, and a little longer and thinner the further they are apart. No more
 * than a seventh: scaled further, its round ends would show that they are.
 */
export function glide(lens: Lens, tabs: number): Pose {
  const apart = Math.max(lens.right.x - lens.left.x - 1, 0);
  const wide = 1 + 0.3 * Math.min(apart, 0.5);
  const middle = Math.min(Math.max((lens.left.x + lens.right.x) / 2, wide / 2), tabs - wide / 2);
  return { transform: `translateX(${round((middle - 0.5) * 100)}%) scale(${round(wide)}, ${round(1 - 0.6 * (wide - 1))})` };
}

const arrived = (edge: Edge, to: number) => Math.abs(edge.x - to) < NEAR && Math.abs(edge.v) < SLOW;

/** A whole trip as the frames of an animation, drawn as a box (pose) or only moved (glide). */
export type Frames = { width?: string[]; height?: string[]; transform: string[] };
export function trip(from: Lens, to: Spot, tabs: number, draw = pose): { frames: Frames; ms: number } {
  const quick = draw === glide ? QUICK : 1;
  const poses = [draw(from, tabs)];
  for (let t = FRAME; t < LONGEST; t += FRAME) {
    const lens = lensAt(from, to, t, false, quick);
    if (arrived(lens.left, to[0]) && arrived(lens.right, to[1])) break;
    poses.push(draw(lens, tabs));
  }
  poses.push(draw(still(to), tabs));
  const frames: Frames = { transform: poses.map((one) => one.transform) };
  if (poses[0]!.width) Object.assign(frames, { width: poses.map((one) => one.width), height: poses.map((one) => one.height) });
  return { frames, ms: Math.round((poses.length - 1) * FRAME * 1000) };
}
