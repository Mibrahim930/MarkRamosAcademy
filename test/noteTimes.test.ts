// Moments of the video in a student's notes (src/lib/noteTimes.ts).
import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { noteParts, noteTimes, postAt, shortNote, timeAsked, timeToAdd } from '../src/lib/noteTimes';

describe('times in a note', () => {
  test('minutes and seconds, or hours too, typed by hand or put in', () => {
    assert.deepEqual(noteTimes('0:12 grip, 1:05 hip out, 12:30 again'), [12, 65, 750]);
    assert.deepEqual(noteTimes('1:02:03 the last round'), [3723]);
    assert.deepEqual(noteTimes('(0:04). 0:09, 0:12-0:19; "0:31"'), [4, 9, 12, 19, 31]);
    assert.deepEqual(noteTimes('90:00'), [5400]);
    assert.deepEqual(noteTimes('0:12 then 0:12 again'), [12], 'each once');
  });

  test('not a part of something longer, nor what is no time', () => {
    for (const note of ['0:1', '1:75', '1:234', '1:2:03', '1:61:00', '10:12:13:14', '2.0:12', 'a:12', '12', '0:60', 'https://x.co:8080', '']) {
      assert.deepEqual(noteTimes(note), [], note);
    }
    for (const note of ['Class at 6:30 pm', '6:30PM', '9:15 a.m.', '9:15am']) assert.deepEqual(noteTimes(note), [], note);
    assert.deepEqual(noteTimes('0:12 a grip, 0:20 am I late'), [12], 'the price of it');
  });

  test('only within the length of the video, once that is known', () => {
    assert.deepEqual(noteTimes('0:12 and 6:30'), [12, 390]);
    assert.deepEqual(noteTimes('0:12 and 6:30', NaN), [12, 390]);
    assert.deepEqual(noteTimes('0:12, 0:20 and 6:30', 20.04), [12, 20]);
    assert.deepEqual(noteTimes('0:12, 0:20 and 6:30', 20), [12], 'nothing to see at the very end');
    assert.deepEqual(noteTimes('0:12', 0), []);
  });

  test('while the length is not known, a time that reads like the clock is left alone', () => {
    assert.deepEqual(noteTimes('Grip at 0:12 and finish 0:45, class at 6:30, end 9:59'), [12, 45, 599]);
    assert.deepEqual(noteTimes('At 12:15 the door opens, at 13:05 it shuts'), [785], 'no clock here says 13:05');
    assert.deepEqual(noteTimes('that 6:30, a hat 1:05'), [390, 65], 'only the word "at"');
    assert.deepEqual(noteTimes('Class at 6:30', 600), [390], 'known, and within it: a moment of the video');
    assert.deepEqual(noteTimes('Class at 6:30', 60), []);
  });

  test('nothing of the note is lost', () => {
    const note = 'First 0:12 this\nthen (1:05) that, at 6:30 pm. 0:40';
    assert.equal(noteParts(note).map(({ text }) => text).join(''), note);
    assert.deepEqual(noteParts('0:12 grip'), [{ text: '0:12', time: 12 }, { text: ' grip' }]);
    assert.deepEqual(noteParts('no time'), [{ text: 'no time' }]);
    assert.deepEqual(noteParts('6:30 x', 20), [{ text: '6:30 x' }]);
  });
});

describe('adding a time', () => {
  test('as plain text, apart from the words beside it', () => {
    assert.equal(timeToAdd(12.7, '', ''), '0:12 ');
    assert.equal(timeToAdd(12, 'Grip first', ''), ' 0:12 ');
    assert.equal(timeToAdd(12, 'Grip first ', 'then'), '0:12 ');
    assert.equal(timeToAdd(12, 'Grip first\n', '\nthen'), '0:12 ');
    assert.equal(timeToAdd(12, 'Grip first', ' then'), ' 0:12');
    assert.equal(timeToAdd(3723, '', ''), '1:02:03 ');
  });

  test('and it is found again where it was put', () => {
    for (const seconds of [0, 7.3, 59.99, 60, 3599, 3600, 35999]) assert.deepEqual(noteTimes(`x${timeToAdd(seconds, 'x', 'y')}y`), [Math.floor(seconds)]);
  });
});

test('the address of a moment, there and back', () => {
  assert.equal(postAt('abc', 72), '/students/post/abc/?t=72');
  assert.equal(timeAsked('?t=72'), 72);
  assert.equal(timeAsked('?q=armbar&t=0'), 0);
  for (const search of ['', '?t=', '?t=-1', '?t=1.5', '?t=1e3', '?t=0:12', '?t=999999', '?tt=1']) assert.equal(timeAsked(search), null, search);
});

describe('a note on a card', () => {
  test('a short one whole, without its empty lines', () => {
    assert.equal(shortNote('0:02 Pin the knee.\n\n0:06 Crossface.'), '0:02 Pin the knee.\n0:06 Crossface.');
    assert.equal(shortNote(''), '');
  });

  test('a long one to about four lines, at the end of a word', () => {
    const cut = shortNote('one two three '.repeat(40));
    assert.ok(cut.length <= 4 * 40 + 2 && cut.length > 120, String(cut.length));
    assert.match(cut, /\w …$/);
    assert.equal(shortNote('a\nb\nc\nd\ne'), 'a\nb\nc\nd …');
    assert.equal(shortNote(`a\nb\nc\n${'long words '.repeat(9)}`), 'a\nb\nc\nlong words long words long words long …');
    assert.equal(shortNote('x'.repeat(500)).length, 162, 'one endless word is cut where the room ends');
  });
});
