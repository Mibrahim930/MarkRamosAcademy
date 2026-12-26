// How the glass lens behind the student area's tabs moves (src/lib/tabLens.ts).
import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { carriedAt, gapAfter, glide, heldAt, leaning, lensAt, onTab, pose, springAt, still, strayed, tabUnder, trip, type Pose } from '../src/lib/tabLens';

const near = (actual: number, expected: number, by = 0.01) => assert.ok(Math.abs(actual - expected) <= by, `${actual} is not within ${by} of ${expected}`);
/** What is seen of a pose, in tabs. */
const read = ({ width, height, transform }: Pose) => {
  const [wide, high] = [width, height].map((size) => Number(/^calc\(([\d.]+) \* var\(--sn-(?:tab|lens)\)\)$/.exec(size!)![1])) as [number, number];
  const [, across, down] = /^translate\((-?[\d.]+)%, (-?[\d.]+)%\)$/.exec(transform)!.map(Number);
  const left = (across! / 100) * wide;
  return { left, right: left + wide, wide, high, top: (down! / 100) * high };
};
/** The frames of a trip, one pose after another. */
const poses = (...args: Parameters<typeof trip>): Pose[] => {
  const { width, height, transform } = trip(...args).frames;
  return transform.map((_, i) => ({ width: width![i], height: height![i], transform: transform[i]! }));
};
const resting = (tab: number): Pose => ({ width: 'calc(1 * var(--sn-tab))', height: 'calc(1 * var(--sn-lens))', transform: `translate(${tab * 100}%, 0%)` });

describe('a spring', () => {
  const spring = { speed: 20, damping: 0.85 };
  test('starts where it was let go, at the speed it had, and ends in its place', () => {
    const start = springAt({ x: 1, v: 3 }, 4, spring, 0);
    near(start.x, 1, 1e-9);
    near(start.v, 3, 1e-9);
    const end = springAt({ x: 1, v: 3 }, 4, spring, 2);
    near(end.x, 4, 1e-6);
    near(end.v, 0, 1e-6);
  });
  test('may be stopped and sent on halfway without a jump', () => {
    const half = springAt({ x: 0, v: 0 }, 3, spring, 0.1);
    const straight = springAt({ x: 0, v: 0 }, 3, spring, 0.25);
    const inTwo = springAt(half, 3, spring, 0.15);
    near(inTwo.x, straight.x, 1e-9);
    near(inTwo.v, straight.v, 1e-9);
  });
});

describe('a trip from tab to tab', () => {
  const first = still(onTab(0));
  /** When the middle of the lens has nine tenths of the way behind it, in seconds. */
  const nearlyThere = (tabs: number) => {
    for (let t = 0; ; t += 0.001) {
      const { left, right } = lensAt(first, onTab(tabs), t);
      if ((left.x + right.x - 1) / 2 >= 0.9 * tabs) return t;
    }
  };
  test('begins on one tab, ends exactly on the other, and does not dawdle', () => {
    for (const [from, to] of [[0, 1], [0, 4], [4, 0], [2, 1]] as const) {
      const all = poses(still(onTab(from)), onTab(to), 5);
      assert.deepEqual(all[0], resting(from));
      assert.deepEqual(all.at(-1), resting(to));
      const { ms } = trip(still(onTab(from)), onTab(to), 5);
      assert.ok(ms > 200 && ms < 750, `${ms} ms`);
      // To the eye it is there well before that.
      const lens = lensAt(still(onTab(from)), onTab(to), 0.4);
      near(lens.left.x, to, 0.04);
      near(lens.right.x, to + 1, 0.04);
    }
  });
  test('is calmer the longer it is', () => {
    near(nearlyThere(1), 0.145, 0.015);
    near(nearlyThere(4), 0.205, 0.015);
  });
  test('stretches on the way, the front edge ahead, and grows thinner as it does', () => {
    const widest = poses(first, onTab(3), 5).map(read).reduce((a, b) => (b.wide > a.wide ? b : a));
    assert.ok(widest.wide > 1.3 && widest.wide < 2.2, JSON.stringify(widest));
    assert.ok(widest.high < 1 && widest.high >= 0.84);
    near(widest.top, (1 - widest.high) / 2, 0.001);
    const early = lensAt(first, onTab(3), 0.06);
    assert.ok(early.right.x - 1 > early.left.x);
    const back = lensAt(still(onTab(3)), onTab(0), 0.06);
    assert.ok(3 - back.left.x > 4 - back.right.x, 'to the left, the left edge leads');
  });
  test('never leaves the bar', () => {
    for (const to of [0, 4]) {
      for (const frame of poses(still(onTab(4 - to)), onTab(to), 5).map(read)) {
        assert.ok(frame.left >= -0.001 && frame.right <= 5.001, JSON.stringify(frame));
      }
    }
  });
  test('a lens already in its place has nowhere to go', () => {
    assert.deepEqual(poses(first, onTab(0), 5), [resting(0), resting(0)]);
    assert.ok(trip(first, onTab(0), 5).ms < 20);
  });
});

describe('on a touch screen', () => {
  /** What is seen of it, in tabs: where its middle is, how long and how high. */
  const seen = ({ transform }: Pose) => {
    const [, across, wide, high] = /^translateX\((-?[\d.]+)%\) scale\(([\d.]+), ([\d.]+)\)$/.exec(transform)!.map(Number) as [number, number, number, number];
    return { middle: across / 100 + 0.5, wide, high };
  };
  test('nothing but its transform ever changes, and at rest it is exactly one tab', () => {
    for (const [from, to] of [[0, 1], [0, 4], [4, 1]] as const) {
      const { frames, ms } = trip(still(onTab(from)), onTab(to), 5, glide);
      assert.deepEqual(Object.keys(frames), ['transform']);
      assert.equal(frames.transform[0], `translateX(${from * 100}%) scale(1, 1)`);
      assert.equal(frames.transform.at(-1), `translateX(${to * 100}%) scale(1, 1)`);
      assert.ok(ms < trip(still(onTab(from)), onTab(to), 5).ms * 0.85, 'it is over sooner than on a computer');
    }
  });
  test('it stretches a little on the way, never enough to spoil its round ends, and stays inside the bar', () => {
    for (const [from, to] of [[0, 4], [4, 0], [1, 2]] as const) {
      const all = trip(still(onTab(from)), onTab(to), 5, glide).frames.transform.map((transform) => seen({ transform }));
      const widest = Math.max(...all.map(({ wide }) => wide));
      assert.ok(widest > 1.05 && widest <= 1.15, String(widest));
      for (const { middle, wide, high } of all) {
        assert.ok(high <= 1 && high >= 0.9);
        assert.ok(middle - wide / 2 >= -0.001 && middle + wide / 2 <= 5.001, `${middle}, ${wide}`);
      }
    }
  });
  test('picked up on its way it catches up with the finger in a moment, without a jump', () => {
    assert.deepEqual(carriedAt(3.5, -1.5, 0, 5), [1.5, 2.5], 'where it was');
    near(carriedAt(3.5, -1.5, 0.12, 5)[0], 3, 0.08);
    assert.deepEqual(carriedAt(3.5, -1.5, 0.5, 5), [3, 4], 'then exactly under the finger');
    assert.equal(gapAfter(-1.5, 0.5), 0);
    assert.deepEqual(carriedAt(9, 0.4, 0, 5), [4, 5], 'and never outside the bar');
  });
});

describe('following the hand', () => {
  test('leans towards the tab under the mouse and keeps its far edge', () => {
    assert.deepEqual(leaning(2, 2), [2, 3]);
    assert.equal(leaning(2, 4)[0], 2);
    assert.ok(leaning(2, 4)[1] > 3 && leaning(2, 4)[1] < 3.2);
    assert.equal(leaning(2, 0)[1], 3);
    assert.ok(leaning(2, 0)[0] < 2 && leaning(2, 0)[0] > 1.8);
    assert.ok(leaning(2, 1)[0] < leaning(2, 0)[0], 'less towards one further away');
  });
  test('stays under the finger, but inside the bar', () => {
    assert.deepEqual(heldAt(2.25, 5), [1.75, 2.75]);
    assert.deepEqual(heldAt(-3, 5), [0, 1]);
    assert.deepEqual(heldAt(9, 5), [4, 5]);
  });
  test('knows the tab under a finger that has strayed past an end', () => {
    assert.equal(tabUnder(1.99, 5), 1);
    assert.equal(tabUnder(-0.4, 5), 0);
    assert.equal(tabUnder(5.2, 5), 4);
    assert.equal(tabUnder(2.9, 3), 2);
  });
  test('a finger may stray a little off the bar, to any side; further away, letting go opens nothing', () => {
    const bar = { left: 20, right: 370, top: 604, bottom: 652 };
    assert.equal(strayed(200, 630, bar), false);
    assert.equal(strayed(200, 560, bar), false, 'a little above');
    assert.equal(strayed(0, 630, bar), false, "at the screen's edge");
    for (const [x, y] of [[200, 540], [200, 720], [-40, 630], [430, 630]] as const) assert.equal(strayed(x, y, bar), true, `${x}, ${y}`);
  });
  test('held, it is all but there within a tenth of a second', () => {
    const lens = lensAt(still(onTab(0)), onTab(1), 0.1, true);
    near(lens.right.x, 2, 0.02);
    near(lens.left.x, 1, 0.15);
  });
  test('pressed against an end it gives a little and stays inside', () => {
    const { left, right } = read(pose({ left: { x: -0.1, v: 0 }, right: { x: 0.9, v: 0 } }, 5));
    near(left, 0, 0.001);
    near(right, 0.9, 0.001);
  });
});
