// Slot generation and findSlot (src/server/slots.ts), and the timetable's
// booking links built on them (src/server/classLinks.ts): who may book what,
// the lead time and the two-week window, closed days, and academy-local
// times across both US daylight-saving changes and around midnight.
import assert from 'node:assert/strict';
import { afterEach, describe, test } from 'node:test';
import type { ClassSlot } from '../src/data/schedule';
import { classBookings } from '../src/server/classLinks';
import { setKnownClosures } from '../src/server/closures';
import { BOOKING_DAYS, closedBookingDays, findSlot, upcomingSlots } from '../src/server/slots';

const classes: ClassSlot[] = [
  { day: 'Mon', start: '16:30', end: '17:30', name: 'Kids Class', program: 'kids', style: 'Gi', trial: true },
  { day: 'Mon', start: '18:30', end: '19:30', name: 'No-Gi (All Levels)', program: 'no-gi', style: 'No-Gi', trial: true },
  { day: 'Thu', start: '18:30', end: '19:30', name: 'BJJ (All Levels)', program: 'adults', style: 'Gi', trial: true },
  { day: 'Thu', start: '18:30', end: '19:30', name: 'Kids Competition', program: 'kids', style: 'Gi', trial: true },
  { day: 'Sat', start: '10:00', end: '11:30', name: 'BJJ (All Levels)', program: 'adults', style: 'Gi', trial: true },
  { day: 'Sun', start: '11:00', end: '12:30', name: 'Open Mat', program: 'adults', style: 'No-Gi', trial: false },
];

// Friday 2026-12-18, 9:00am in Lodi (EST, UTC-5).
const friday9am = new Date('2026-12-18T14:00:00Z');

afterEach(() => setKnownClosures([]));

describe('upcomingSlots', () => {
  test('lists trial classes over the next two weeks, soonest first', () => {
    const slots = upcomingSlots(classes, friday9am, { closed: [] });
    assert.equal(slots[0].date, '2026-12-19');
    assert.equal(slots[0].name, 'BJJ (All Levels)');
    const last = slots.at(-1)!;
    assert.ok(last.date <= '2026-12-31', `last slot ${last.date} is past the ${BOOKING_DAYS}-day window`);
    for (let i = 1; i < slots.length; i++) assert.ok(slots[i - 1].startsAt <= slots[i].startsAt);
  });

  test('leaves out classes that are not open to free-week visitors', () => {
    const slots = upcomingSlots(classes, friday9am, { closed: [] });
    assert.ok(!slots.some((s) => s.name === 'Open Mat'));
  });

  test('a child sees kids classes only; an adult never sees them', () => {
    const child = upcomingSlots(classes, friday9am, { who: 'child', closed: [] });
    assert.ok(child.length > 0);
    assert.ok(child.every((s) => s.program === 'kids'));
    const adult = upcomingSlots(classes, friday9am, { who: 'adult', closed: [] });
    assert.ok(adult.length > 0);
    assert.ok(adult.every((s) => s.program !== 'kids'));
    const both = upcomingSlots(classes, friday9am, { who: 'both', closed: [] });
    assert.equal(both.length, child.length + adult.length);
  });

  test('a class less than an hour away, or already started, is not offered', () => {
    // Saturday 2026-12-19 at 9:15am: the 10:00 class is 45 minutes away.
    const at = new Date('2026-12-19T14:15:00Z');
    const slots = upcomingSlots(classes, at, { closed: [] });
    assert.ok(!slots.some((s) => s.date === '2026-12-19' && s.start === '10:00'));
    // At 8:59am it is just over an hour away and still bookable.
    const earlier = upcomingSlots(classes, new Date('2026-12-19T13:59:00Z'), { closed: [] });
    assert.ok(earlier.some((s) => s.date === '2026-12-19' && s.start === '10:00'));
  });

  test('skips closed days, given explicitly', () => {
    const slots = upcomingSlots(classes, friday9am, { closed: [{ date: '2026-12-24', reason: 'Christmas Eve' }] });
    assert.ok(!slots.some((s) => s.date === '2026-12-24'));
    assert.ok(slots.some((s) => s.date === '2026-12-21'));
  });

  test('falls back to the closed days last read when none are passed', () => {
    setKnownClosures([{ date: '2026-12-21', reason: null }]);
    assert.ok(!upcomingSlots(classes, friday9am).some((s) => s.date === '2026-12-21'));
    // An explicit empty list overrides the fallback.
    assert.ok(upcomingSlots(classes, friday9am, { closed: [] }).some((s) => s.date === '2026-12-21'));
  });

  test('keeps local times across the spring daylight-saving change (2027-03-14)', () => {
    // Thursday 2027-03-11, noon EST. The Monday after the change is 2027-03-15.
    const slots = upcomingSlots(classes, new Date('2027-03-11T17:00:00Z'), { who: 'adult', closed: [] });
    const before = slots.find((s) => s.date === '2027-03-13' && s.start === '10:00')!;
    const after = slots.find((s) => s.date === '2027-03-15' && s.start === '18:30')!;
    assert.equal(before.startsAt.toISOString(), '2027-03-13T15:00:00.000Z'); // EST, UTC-5
    assert.equal(after.startsAt.toISOString(), '2027-03-15T22:30:00.000Z'); // EDT, UTC-4
  });

  test('keeps local times across the autumn daylight-saving change (2026-11-01)', () => {
    const slots = upcomingSlots(classes, new Date('2026-10-29T16:00:00Z'), { who: 'adult', closed: [] });
    const before = slots.find((s) => s.date === '2026-10-31' && s.start === '10:00')!;
    const after = slots.find((s) => s.date === '2026-11-02' && s.start === '18:30')!;
    assert.equal(before.startsAt.toISOString(), '2026-10-31T14:00:00.000Z'); // EDT, UTC-4
    assert.equal(after.startsAt.toISOString(), '2026-11-02T23:30:00.000Z'); // EST, UTC-5
  });

  test('uses the academy date, not the server date, around midnight', () => {
    const late: ClassSlot[] = [
      { day: 'Thu', start: '23:30', end: '23:59', name: 'Late Class', program: 'adults', style: 'Gi', trial: true },
    ];
    // 03:00 UTC on Friday is still Thursday 10:00pm in Lodi.
    const slots = upcomingSlots(late, new Date('2026-12-18T03:00:00Z'), { closed: [] });
    assert.equal(slots[0].date, '2026-12-17');
    assert.equal(slots[0].startsAt.toISOString(), '2026-12-18T04:30:00.000Z');
    // Closing Friday the 18th (the server's date) does not hide Thursday's class.
    const closedFri = upcomingSlots(late, new Date('2026-12-18T03:00:00Z'), { closed: [{ date: '2026-12-18', reason: null }] });
    assert.equal(closedFri[0].date, '2026-12-17');
  });
});

describe('findSlot', () => {
  const now = friday9am;

  test('finds a bookable class by date, start and name', () => {
    const slot = findSlot(classes, '2026-12-24', '18:30', { now, name: 'BJJ (All Levels)', closed: [] });
    assert.equal(slot?.program, 'adults');
  });

  test('two classes at the same time need a name or an audience to tell them apart', () => {
    assert.equal(findSlot(classes, '2026-12-24', '18:30', { now, closed: [] }), null);
    assert.equal(findSlot(classes, '2026-12-24', '18:30', { now, who: 'child', closed: [] })?.name, 'Kids Competition');
  });

  test('a kids class is not found for an adult, nor an adult class for a child', () => {
    assert.equal(findSlot(classes, '2026-12-21', '16:30', { now, who: 'adult', name: 'Kids Class', closed: [] }), null);
    assert.equal(findSlot(classes, '2026-12-21', '18:30', { now, who: 'child', name: 'No-Gi (All Levels)', closed: [] }), null);
    assert.ok(findSlot(classes, '2026-12-21', '16:30', { now, who: 'child', name: 'Kids Class', closed: [] }));
  });

  test('a past class, one too soon, or one beyond the window is not found', () => {
    assert.equal(findSlot(classes, '2026-12-17', '18:30', { now, name: 'BJJ (All Levels)', closed: [] }), null);
    const soon = new Date('2026-12-19T14:30:00Z'); // 9:30am, class at 10:00
    assert.equal(findSlot(classes, '2026-12-19', '10:00', { now: soon, name: 'BJJ (All Levels)', closed: [] }), null);
    assert.equal(findSlot(classes, '2027-01-07', '18:30', { now, name: 'BJJ (All Levels)', closed: [] }), null);
  });

  test('a class on a closed day is not found', () => {
    const closed = [{ date: '2026-12-24', reason: 'Christmas Eve' }];
    assert.equal(findSlot(classes, '2026-12-24', '18:30', { now, name: 'BJJ (All Levels)', closed }), null);
  });

  test('malformed input finds nothing', () => {
    assert.equal(findSlot(classes, '2026-02-30', '18:30', { now, closed: [] }), null);
    assert.equal(findSlot(classes, '2026-12-24', '6:30pm', { now, closed: [] }), null);
  });
});

describe('closedBookingDays', () => {
  test('lists closed days in the window that would have had classes', () => {
    const closed = [
      { date: '2026-12-25', reason: 'Christmas Day' }, // Friday: no classes in this fixture
      { date: '2026-12-24', reason: 'Christmas Eve' }, // Thursday: classes
      { date: '2027-03-01', reason: null }, // outside the window
    ];
    assert.deepEqual(closedBookingDays(classes, friday9am, closed), [
      { date: '2026-12-24', reason: 'Christmas Eve', programs: ['adults', 'kids'] },
    ]);
  });
});

describe('classBookings', () => {
  test('links a weekly class to its next open date, skipping closed days', () => {
    const thursday = classes[2];
    const lookup = classBookings(classes, friday9am, [{ date: '2026-12-24', reason: null }]);
    assert.equal(lookup(thursday)?.date, '2026-12-31');
    assert.match(lookup(thursday)!.href, /slot=2026-12-31T18:30$/);
  });

  test('a class closed on every date in the window still links to the form, without a date', () => {
    const closed = [
      { date: '2026-12-24', reason: 'Christmas Eve' },
      { date: '2026-12-31', reason: "New Year's Eve" },
    ];
    const booking = classBookings(classes, friday9am, closed)(classes[2]);
    assert.equal(booking?.date, null);
    assert.equal(booking?.href, '/free-week/?who=adult');
    assert.equal(classBookings(classes, friday9am, closed)(classes[5]), undefined, 'the open mat is still not bookable');
  });
});
