// The staff "close a day" form (src/server/closures.ts).
import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { CLOSED_RANGE_MAX_DAYS, closedLabel, parseClosedDaysInput } from '../src/server/closures';

const today = '2026-12-18';

describe('parseClosedDaysInput', () => {
  test('one day, with a reason', () => {
    assert.deepEqual(parseClosedDaysInput({ from: '2026-12-25', reason: '  Christmas   Day ' }, today), {
      ok: true,
      dates: ['2026-12-25'],
      reason: 'Christmas Day',
    });
  });

  test('a range, across the new year, without a reason', () => {
    const r = parseClosedDaysInput({ from: '2026-12-30', to: '2027-01-02', reason: '' }, today);
    assert.deepEqual(r, { ok: true, dates: ['2026-12-30', '2026-12-31', '2027-01-01', '2027-01-02'], reason: null });
  });

  test('today is allowed, a past day is not', () => {
    assert.equal(parseClosedDaysInput({ from: today }, today).ok, true);
    assert.equal(parseClosedDaysInput({ from: '2026-12-17' }, today).ok, false);
  });

  test('refuses a missing or impossible date, a backwards range, an overlong range or reason', () => {
    for (const raw of [
      { from: '' },
      { from: '2026-02-30' },
      { from: '2026-12-25', to: '2026-12-24' },
      { from: '2026-12-25', to: 'soon' },
      { from: '2026-12-20', to: '2027-01-20' },
      { from: '2026-12-25', reason: 'x'.repeat(61) },
    ]) {
      assert.equal(parseClosedDaysInput(raw, today).ok, false, JSON.stringify(raw));
    }
  });

  test(`allows exactly ${CLOSED_RANGE_MAX_DAYS} days`, () => {
    const r = parseClosedDaysInput({ from: '2027-01-01', to: '2027-01-31' }, today);
    assert.ok(r.ok && r.dates.length === CLOSED_RANGE_MAX_DAYS);
  });

  test('reports every problem at once', () => {
    const r = parseClosedDaysInput({ from: '2026-01-01', reason: 'x'.repeat(80) }, today);
    assert.ok(!r.ok && r.errors.length === 2);
  });
});

test('closedLabel', () => {
  assert.equal(closedLabel({ reason: 'Christmas Day' }), 'Closed: Christmas Day');
  assert.equal(closedLabel({ reason: null }), 'Closed');
});

test('built-in closed days join the staff list in date order, and staff reasons win', async () => {
  const { withBuiltInClosures, isBuiltInClosure } = await import('../src/server/closures');
  const staff = [
    { date: '2026-12-25', reason: 'Merry Christmas' },
    { date: '2026-12-31', reason: null },
  ];
  assert.deepEqual(
    withBuiltInClosures(staff, '2026-12-24').map((c) => [c.date, c.reason]),
    [
      ['2026-12-24', 'Christmas Eve'],
      ['2026-12-25', 'Merry Christmas'],
      ['2026-12-31', null],
      ['2027-01-01', 'Open mat only, time TBD'],
    ],
  );
  assert.deepEqual(withBuiltInClosures([], '2027-01-02'), []);
  assert.equal(isBuiltInClosure('2026-12-24'), true);
  assert.equal(isBuiltInClosure('2026-12-31'), false);
});
