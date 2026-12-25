// The next classes on the student home (src/lib/nextClasses.ts): what is on
// now, closed days, and the academy's day while the server runs on UTC.
import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import type { ClassSlot } from '../src/data/schedule';
import { nextClasses, type NextClass } from '../src/lib/nextClasses';

const classes: ClassSlot[] = [
  { day: 'Mon', start: '18:30', end: '19:30', name: 'No-Gi (All Levels)', program: 'no-gi', style: 'No-Gi', trial: true },
  { day: 'Mon', start: '16:30', end: '17:30', name: 'Kids Class', program: 'kids', style: 'Gi', trial: true },
  { day: 'Tue', start: '19:00', end: '20:30', name: 'BJJ (All Levels)', program: 'adults', style: 'Gi', trial: true },
  { day: 'Wed', start: '19:00', end: '20:30', name: 'No-Gi (All Levels)', program: 'no-gi', style: 'No-Gi', trial: true },
  { day: 'Sun', start: '11:00', end: '12:30', name: 'Open Mat', program: 'adults', style: 'No-Gi', trial: false },
];

/** "2026-12-21 16:30 Kids Class", with "(now)" or the closed day's reason. */
const words = (list: NextClass[]) =>
  list.map((c) =>
    c.type === 'closed'
      ? `${c.date}${c.until === c.date ? '' : ` to ${c.until}`} closed: ${c.reason}`
      : `${c.date} ${c.start} ${c.name}${c.now ? ' (now)' : ''}`,
  );

// Monday 2026-12-21 in Lodi is UTC-5.
const monday = (time: string) => new Date(`2026-12-21T${time}:00-05:00`);

describe('nextClasses', () => {
  test('the next three, soonest first, across days', () => {
    assert.deepEqual(words(nextClasses(classes, [], monday('09:00'))), [
      '2026-12-21 16:30 Kids Class',
      '2026-12-21 18:30 No-Gi (All Levels)',
      '2026-12-22 19:00 BJJ (All Levels)',
    ]);
  });

  test('a class about to start is kept, and one in progress is marked until it ends', () => {
    assert.equal(words(nextClasses(classes, [], monday('18:29')))[0], '2026-12-21 18:30 No-Gi (All Levels)');
    assert.equal(words(nextClasses(classes, [], monday('18:30')))[0], '2026-12-21 18:30 No-Gi (All Levels) (now)');
    assert.equal(words(nextClasses(classes, [], monday('19:29')))[0], '2026-12-21 18:30 No-Gi (All Levels) (now)');
    assert.equal(words(nextClasses(classes, [], monday('19:30')))[0], '2026-12-22 19:00 BJJ (All Levels)');
  });

  test('a class that is not part of the free week is listed', () => {
    const list = nextClasses(classes, [], new Date('2026-12-26T12:00:00-05:00'));
    assert.equal(words(list)[0], '2026-12-27 11:00 Open Mat');
  });

  test('a closed day takes its place in the list and does not count as a class', () => {
    const closed = [{ date: '2026-12-22', reason: 'Snow' }];
    assert.deepEqual(words(nextClasses(classes, closed, monday('18:00'))), [
      '2026-12-21 18:30 No-Gi (All Levels)',
      '2026-12-22 closed: Snow',
      '2026-12-23 19:00 No-Gi (All Levels)',
      '2026-12-27 11:00 Open Mat',
    ]);
  });

  test('a closed day is left out once its classes would be over, or if it has none', () => {
    const closed = [
      { date: '2026-12-21', reason: 'Snow' },
      { date: '2026-12-25', reason: 'Christmas Day' }, // a Friday: no class in this timetable
    ];
    assert.equal(words(nextClasses(classes, closed, monday('19:00')))[0], '2026-12-21 closed: Snow');
    assert.ok(!words(nextClasses(classes, closed, monday('19:30'))).some((w) => w.includes('closed')));
  });

  test('closed days in a row with one reason are one line', () => {
    const closed = ['2026-12-21', '2026-12-22', '2026-12-23'].map((date) => ({ date, reason: 'Repairs' }));
    assert.deepEqual(words(nextClasses(classes, closed, monday('09:00'), 1)), [
      '2026-12-21 to 2026-12-23 closed: Repairs',
      '2026-12-27 11:00 Open Mat',
    ]);
  });

  test('a long closure is followed to its real last day, and the class after it is found', () => {
    const start = Date.UTC(2026, 11, 26);
    const closed = Array.from({ length: 62 }, (_, i) => ({
      date: new Date(start + i * 24 * 60 * 60 * 1000).toISOString().slice(0, 10),
      reason: 'Repairs',
    }));
    // December 26 is a Saturday, with no class here, so the line starts on Sunday.
    assert.deepEqual(words(nextClasses(classes, closed, new Date('2026-12-26T09:00:00-05:00'), 1)), [
      '2026-12-27 to 2027-02-25 closed: Repairs',
      '2027-02-28 11:00 Open Mat',
    ]);
  });

  test('the day is the one in New Jersey, not the server\'s UTC day', () => {
    // 7:15pm on Monday in Lodi is already Tuesday in UTC.
    const evening = new Date('2026-12-22T00:15:00Z');
    assert.equal(words(nextClasses(classes, [], evening))[0], '2026-12-21 18:30 No-Gi (All Levels) (now)');
    // Midnight in Lodi: Monday is over there too.
    assert.equal(words(nextClasses(classes, [], new Date('2026-12-22T05:00:00Z')))[0], '2026-12-22 19:00 BJJ (All Levels)');
    // In summer Lodi is an hour closer to UTC: 8:29pm on Tuesday, July 7, is still in class.
    assert.equal(words(nextClasses(classes, [], new Date('2026-07-08T00:29:00Z')))[0], '2026-07-07 19:00 BJJ (All Levels) (now)');
    assert.equal(words(nextClasses(classes, [], new Date('2026-07-08T00:30:00Z')))[0], '2026-07-08 19:00 No-Gi (All Levels)');
  });

  test('an empty timetable gives an empty list', () => {
    assert.deepEqual(nextClasses([], [], monday('09:00')), []);
  });
});
