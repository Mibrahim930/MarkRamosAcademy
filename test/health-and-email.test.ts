// The health check's answer, the owner alert when a visitor email fails, and
// the closed-day wording in the digest and the chat's class list. No database
// and no network: fetch is replaced where an email would be sent.
import assert from 'node:assert/strict';
import { afterEach, describe, mock, test } from 'node:test';
import { openClassesNote } from '../src/server/bookingForm';
import { alertsSettled, sendBookingConfirmation, visitorEmailFailedAlert } from '../src/server/email';
import { digest } from '../src/server/emailTemplates';
import { healthResponse } from '../src/server/health';
import type { Booking } from '../src/server/types';

const booking: Booking = {
  id: '6f1c2d4e-0000-4000-8000-000000000002',
  token: 'tok',
  createdAt: new Date('2026-12-18T14:00:00Z'),
  who: 'child',
  firstName: 'Ana',
  lastName: 'Silva',
  email: 'ana@example.com',
  phone: '(201) 555-0123',
  childName: 'Sam',
  childAge: 8,
  experience: 'none',
  classDate: '2026-12-21',
  classStart: '16:30',
  classEnd: '17:30',
  className: 'Kids Class',
  program: 'kids',
  style: 'Gi',
  startsAt: new Date('2026-12-21T21:30:00Z'),
  status: 'booked',
  notes: null,
  confirmationSentAt: null,
  ownerNotifiedAt: null,
  reminderSentAt: null,
  followupSentAt: null,
  confirmationFailedAt: null,
};

describe('healthResponse', () => {
  test('plain form: always 200, with an honest ok', () => {
    assert.deepEqual(healthResponse('ok', false), { status: 200, body: { ok: true, database: 'ok' } });
    assert.deepEqual(healthResponse('unreachable', false), { status: 200, body: { ok: false, database: 'unreachable' } });
    assert.deepEqual(healthResponse('not_configured', false), { status: 200, body: { ok: true, database: 'not_configured' } });
  });

  test('strict form: 503 only when the database is configured but unreachable', () => {
    assert.equal(healthResponse('unreachable', true).status, 503);
    assert.equal(healthResponse('ok', true).status, 200);
    assert.equal(healthResponse('not_configured', true).status, 200);
  });
});

describe('visitor email failure', () => {
  afterEach(() => {
    mock.restoreAll();
    delete process.env.RESEND_API_KEY;
    delete process.env.OWNER_EMAIL;
  });

  test('the owner alert says who, which class, how to reach them, and to call', () => {
    const { subject, text } = visitorEmailFailedAlert(booking, 'confirmation');
    assert.match(subject, /^Call Ana Silva/);
    for (const part of ['Kids Class', 'Monday, December 21', '(201) 555-0123', 'ana@example.com', 'Child: Sam, 8', 'call them']) {
      assert.ok(text.includes(part), part);
    }
  });

  test('dry run (no RESEND_API_KEY): nothing is sent and nothing fails', async () => {
    const fetchMock = mock.method(globalThis, 'fetch', async () => new Response('{}'));
    assert.equal(await sendBookingConfirmation(booking), true);
    assert.equal(fetchMock.mock.callCount(), 0);
  });

  test('a failed send resolves false and never throws, even when the alert cannot go', async () => {
    process.env.RESEND_API_KEY = 're_test_dummy';
    process.env.OWNER_EMAIL = 'owner@example.com';
    const fetchMock = mock.method(globalThis, 'fetch', async () => new Response('down', { status: 500 }));
    const errors = mock.method(console, 'error', () => {});
    assert.equal(await sendBookingConfirmation(booking), false);
    await alertsSettled();
    // One attempt at the visitor's email. The once-only alert needs the
    // database for its marker, so without one it is logged instead of sent.
    assert.equal(fetchMock.mock.callCount(), 1);
    assert.ok(errors.mock.calls.some((c) => String(c.arguments[0]).includes('could not alert the owner')));
  });
});

describe('closed days in emails and the chat', () => {
  test('the digest says the day is closed and to call', () => {
    const email = digest('2026-12-21', [booking], { reason: 'Snow day' });
    assert.match(email.subject, /^Closed today, but 1 person still booked/);
    assert.ok(email.text.includes('(Snow day)') && email.text.includes('call them'));
    assert.match(digest('2026-12-21', [booking]).subject, /^Today's trials: 1 person booked/);
  });

  test("the chat's class list names closed days in the next two weeks", () => {
    const now = new Date('2026-12-18T14:00:00Z');
    const note = openClassesNote([], [{ date: '2026-12-25', reason: 'Christmas Day' }, { date: '2027-02-01', reason: null }], now);
    assert.ok(note.includes('2026-12-25 Fri: Closed: Christmas Day'));
    assert.ok(!note.includes('2027-02-01'));
    assert.ok(!openClassesNote([], [], now).includes('closed'));
  });
});
