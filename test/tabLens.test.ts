// How the glass lens behind the student area's tabs moves (src/lib/tabLens.ts).
import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { heldAt, leaning, lensAt, onTab, pose, springAt, still, tabUnder, trip } from '../src/lib/tabLens';

const near = (actual: number, expected: number, by = 0.01) => assert.ok(Math.abs(actual - expected) <= by, `${actual} is not within ${by} of ${expected}`);
/** What a pose says: the middle of the lens and its size, in tabs. */
const read = (transform: string) => {
  const [, move, width, height] = /^translateX\((-?[\d.]+)%\) scale\(([\d.]+), ([\d.]+)\)$/.exec(transform)!.map(Number);
  return { left: move! / 100 + 0.5 - width! / 2, right: move! / 100 + 0.5 + width! / 2, width: width!, height: height! };
};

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
  test('begins on one tab, ends exactly on the other, and does not dawdle', () => {
    for (const [from, to] of [[0, 1], [0, 4], [4, 0], [2, 1]] as const) {
      const { frames, ms } = trip(still(onTab(from)), onTab(to), 5);
      assert.equal(frames[0], `translateX(${from * 100}%) scale(1, 1)`);
      assert.equal(frames.at(-1), `translateX(${to * 100}%) scale(1, 1)`);
      assert.ok(ms > 200 && ms < 600, `${ms} ms`);
      // To the eye it is there after a third of a second.
      const lens = lensAt(still(onTab(from)), onTab(to), 0.33);
      near(lens.left.x, to, 0.04);
      near(lens.right.x, to + 1, 0.04);
    }
  });
  test('stretches on the way, the front edge ahead, and grows thinner as it does', () => {
    const { frames } = trip(first, onTab(3), 5);
    const widest = frames.map(read).reduce((a, b) => (b.width > a.width ? b : a));
    assert.ok(widest.width > 1.3 && widest.width < 2.2, `${widest.width}`);
    assert.ok(widest.height < 1 && widest.height >= 0.84);
    const early = lensAt(first, onTab(3), 0.06);
    assert.ok(early.right.x - 1 > early.left.x);
    const back = lensAt(still(onTab(3)), onTab(0), 0.06);
    assert.ok(3 - back.left.x > 4 - back.right.x, 'to the left, the left edge leads');
  });
  test('never leaves the bar', () => {
    for (const to of [0, 4]) {
      for (const frame of trip(still(onTab(4 - to)), onTab(to), 5).frames.map(read)) {
        assert.ok(frame.left >= -0.001 && frame.right <= 5.001, JSON.stringify(frame));
      }
    }
  });
  test('a lens already in its place has nowhere to go', () => {
    const { frames, ms } = trip(first, onTab(0), 5);
    assert.equal(new Set(frames).size, 1);
    assert.ok(ms < 20);
  });
});

describe('following the hand', () => {
  test('leans towards the tab under the mouse and keeps its far edge', () => {
    assert.deepEqual(leaning(2, 2), [2, 3]);
    assert.equal(leaning(2, 4)[0], 2);
    assert.ok(leaning(2, 4)[1] > 3 && leaning(2, 4)[1] < 3.2);
    assert.equal(leaning(2, 0)[1], 3);
    assert.ok(leaning(2, 0)[0] < 2 && leaning(2, 0)[0] > 1.8);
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
  test('held, it is all but there within a tenth of a second', () => {
    const lens = lensAt(still(onTab(0)), onTab(1), 0.1, true);
    near(lens.right.x, 2, 0.02);
    near(lens.left.x, 1, 0.15);
  });
  test('pressed against an end it gives a little and stays inside', () => {
    const { left, right, width } = read(pose({ left: { x: -0.1, v: 0 }, right: { x: 0.9, v: 0 } }, 5));
    near(left, 0, 0.001);
    near(right, 0.9, 0.001);
    assert.ok(width < 1);
  });
});
