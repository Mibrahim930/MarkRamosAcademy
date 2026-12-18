// Calendar invites (src/server/ics.ts).
import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { bookingInvite, escapeText, foldLine, icsUtc } from '../src/server/ics';
import type { Booking } from '../src/server/types';

const booking: Booking = {
  id: '6f1c2d4e-0000-4000-8000-000000000001',
  token: 'tok',
  createdAt: new Date('2026-12-18T14:00:00Z'),
  who: 'adult',
  firstName: 'Ana',
  lastName: 'Silva, Jr.',
  email: 'ana@example.com',
  phone: '(201) 555-0123',
  childName: null,
  childAge: null,
  experience: 'none',
  classDate: '2026-12-21',
  classStart: '18:30',
  classEnd: '19:30',
  className: 'No-Gi (All Levels)',
  program: 'no-gi',
  style: 'No-Gi',
  startsAt: new Date('2026-12-21T23:30:00Z'),
  status: 'booked',
  notes: null,
  confirmationSentAt: null,
  ownerNotifiedAt: null,
  reminderSentAt: null,
  followupSentAt: null,
  confirmationFailedAt: null,
};

describe('bookingInvite', () => {
  const ics = bookingInvite(booking, 'visitor', new Date('2026-12-18T14:00:00Z'));
  const unfolded = ics.replace(/\r\n /g, '');

  test('is one VEVENT with CRLF line endings', () => {
    assert.ok(ics.startsWith('BEGIN:VCALENDAR\r\n'));
    assert.ok(ics.endsWith('END:VCALENDAR\r\n'));
    assert.equal(ics.split('BEGIN:VEVENT').length, 2);
    assert.ok(!/[^\r]\n/.test(ics), 'every line ends in CRLF');
  });

  test('times are UTC, from the booking', () => {
    assert.ok(unfolded.includes('DTSTART:20261221T233000Z'));
    assert.ok(unfolded.includes('DTEND:20261222T003000Z'));
    assert.ok(unfolded.includes(`UID:${booking.id}@markramosacademy.com`));
  });

  test('no line is longer than 75 octets', () => {
    for (const line of ics.split('\r\n')) assert.ok(new TextEncoder().encode(line).length <= 75, line);
  });

  test('the owner copy carries contact details, escaped', () => {
    const owner = bookingInvite(booking, 'owner').replace(/\r\n /g, '');
    assert.ok(owner.includes('Silva\\, Jr.'));
    assert.ok(owner.includes('Phone: (201) 555-0123'));
    assert.ok(!owner.includes('BEGIN:VALARM'));
  });

  test('a cancelled booking says so', () => {
    assert.ok(bookingInvite({ ...booking, status: 'cancelled' }, 'visitor').includes('STATUS:CANCELLED'));
  });
});

test('helpers', () => {
  assert.equal(escapeText('a;b,c\\d\ne'), 'a\\;b\\,c\\\\d\\ne');
  assert.equal(icsUtc(new Date('2026-03-08T07:05:09.123Z')), '20260308T070509Z');
  const folded = foldLine(`SUMMARY:${'é'.repeat(60)}`);
  for (const part of folded.split('\r\n')) assert.ok(new TextEncoder().encode(part).length <= 75);
  assert.equal(folded.replace(/\r\n /g, ''), `SUMMARY:${'é'.repeat(60)}`);
});
