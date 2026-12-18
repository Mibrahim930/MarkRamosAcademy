// Which due reminders and follow-ups the scheduler sends (src/server/scheduler.ts):
// none for a closed day, and none at all when the closed days could not be read.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { sendableNow } from '../src/server/scheduler';
import type { Booking } from '../src/server/types';

const due = (id: string, classDate: string, status: Booking['status'] = 'booked') => ({ id, classDate, status }) as Booking;
const ids = (list: Booking[]) => list.map((b) => b.id);

const list = [due('open', '2026-12-23'), due('closed', '2026-12-24'), due('came', '2026-12-24', 'attended')];

test('a booking on a closed day gets nothing, unless staff marked it attended', () => {
  assert.deepEqual(ids(sendableNow(list, new Map([['2026-12-24', 'Christmas Eve']]))), ['open', 'came']);
});

test('with no closed days, everything due goes', () => {
  assert.deepEqual(ids(sendableNow(list, new Map())), ['open', 'closed', 'came']);
});

test('when the closed days could not be read, nothing goes this run', () => {
  assert.deepEqual(sendableNow(list, null), []);
});
