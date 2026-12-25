// The sums behind the study controls under a class video (src/lib/studyPlayer.ts).
import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { backTime, clampTime, formatTime, loopLabel, loopReturn, makeLoop, nextSpeed, speedLabel } from '../src/lib/studyPlayer';

describe('speed', () => {
  test('a slow button turns its speed on, and off when pressed again', () => {
    assert.equal(nextSpeed(1, 0.5), 0.5);
    assert.equal(nextSpeed(0.5, 0.5), 1);
    assert.equal(nextSpeed(0.5, 0.25), 0.25);
    assert.equal(nextSpeed(0.25, 0.25), 1);
    assert.equal(nextSpeed(1.5, 0.5), 0.5, "from a speed set in the browser's own menu");
  });
  test('the speed is said in words', () => {
    assert.equal(speedLabel(1), 'Normal speed');
    assert.equal(speedLabel(0.5), 'Half speed');
    assert.equal(speedLabel(0.25), 'Quarter speed');
    assert.equal(speedLabel(0.75), '0.75 times normal speed');
  });
});

describe('times', () => {
  test('are written as the player writes them', () => {
    assert.equal(formatTime(0), '0:00');
    assert.equal(formatTime(12.96), '0:12');
    assert.equal(formatTime(60), '1:00');
    assert.equal(formatTime(754), '12:34');
    assert.equal(formatTime(3723), '1:02:03');
    assert.equal(formatTime(7.3, true), '0:07.3');
    assert.equal(formatTime(59.99, true), '0:59.9');
  });
  test('an unknown or impossible time is the beginning', () => {
    for (const value of [NaN, Infinity, -3]) assert.equal(formatTime(value), '0:00');
  });
  test('stay inside the video', () => {
    assert.equal(clampTime(-1, 60), 0);
    assert.equal(clampTime(61, 60), 60);
    assert.equal(clampTime(12, NaN), 12, 'the length is not known until the video has loaded');
  });
});

describe('looping a part', () => {
  test('the end must be at least half a second after the start', () => {
    assert.deepEqual(makeLoop(12, 19, 60), { start: 12, end: 19 });
    assert.ok(makeLoop(12.1, 12.6, 60), 'exactly half a second');
    assert.equal(makeLoop(12, 12.4, 60), null);
    assert.equal(makeLoop(12, 12, 60), null);
    assert.equal(makeLoop(19, 12, 60), null);
  });
  test('the end is never past the end of the video', () => {
    assert.deepEqual(makeLoop(5, 7, 6.2), { start: 5, end: 6.2 });
    assert.equal(makeLoop(6, 7, 6.2), null);
  });
  test('goes back to the start at the end and not before', () => {
    const loop = { start: 12, end: 19 };
    assert.equal(loopReturn(18.9, loop), null);
    assert.equal(loopReturn(19, loop), 12);
    assert.equal(loopReturn(40, loop), 12);
    assert.equal(loopReturn(3, loop), null, 'moved to before the part: it plays into it');
    assert.equal(loopReturn(40, null), null);
  });
  test('shows its times, to the tenth when they are within one second', () => {
    assert.equal(loopLabel({ start: 12.4, end: 19.2 }), 'Looping 0:12 to 0:19');
    assert.equal(loopLabel({ start: 12.1, end: 12.8 }), 'Looping 0:12.1 to 0:12.8');
  });
});

test('five seconds back stops at the beginning of the video or of the looped part', () => {
  assert.equal(backTime(12, null), 7);
  assert.equal(backTime(3, null), 0);
  assert.equal(backTime(18, { start: 15, end: 19 }), 15);
  assert.equal(backTime(18, { start: 10, end: 19 }), 13);
  assert.equal(backTime(9, { start: 10, end: 19 }), 4, 'already before the part');
});
