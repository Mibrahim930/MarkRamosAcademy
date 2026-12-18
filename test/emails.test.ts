// What the emails say and when they go (src/server/emailTemplates.ts,
// email.ts, ics.ts, bookings.ts's followupDue), the email setup warning
// (config.ts) and the scheduler's start-once guard (scheduler.ts). No
// database and no network: fetch is replaced where an email would be sent.
import assert from 'node:assert/strict';
import { afterEach, describe, mock, test } from 'node:test';
import { beforeYouCome } from '../src/data/firstVisit';
import { getProgram } from '../src/data/programs';
import { followupDue } from '../src/server/bookings';
import { emailSetupWarnings } from '../src/server/config';
import { sendCancellation, sendDigest, sendOwnerAlert } from '../src/server/email';
import {
  bookingConfirmation,
  cancellation,
  digest,
  followup,
  googleCalendarUrl,
  ownerCancellation,
  ownerNotification,
  reminder,
} from '../src/server/emailTemplates';
import { bookingInvite } from '../src/server/ics';
import { startScheduler, stopScheduler } from '../src/server/scheduler';
import type { Booking } from '../src/server/types';

const adult: Booking = {
  id: '6f1c2d4e-0000-4000-8000-000000000003',
  token: 'secret-token-abcdefghijklmnopqrstuvwxyz',
  createdAt: new Date('2026-12-18T14:00:00Z'),
  who: 'adult',
  firstName: 'Ana',
  lastName: 'Silva',
  email: 'ana@example.com',
  phone: '(201) 555-0123',
  childName: null,
  childAge: null,
  experience: 'none',
  classDate: '2026-12-22', // a Tuesday
  classStart: '18:30',
  classEnd: '19:30',
  className: 'No-Gi (All Levels)',
  program: 'no-gi',
  style: 'No-Gi',
  startsAt: new Date('2026-12-22T23:30:00Z'),
  status: 'booked',
  notes: null,
  confirmationSentAt: null,
  ownerNotifiedAt: null,
  reminderSentAt: null,
  followupSentAt: null,
  confirmationFailedAt: null,
};
const child: Booking = {
  ...adult,
  who: 'child',
  childName: 'Sam',
  childAge: 8,
  classDate: '2026-12-23', // a Wednesday
  classStart: '16:30',
  classEnd: '17:30',
  className: 'Kids Class',
  program: 'kids',
  style: 'Gi',
  startsAt: new Date('2026-12-23T21:30:00Z'),
};
const both: Booking = { ...child, who: 'both', childName: 'James', childAge: 10 };

const everything = (e: { subject: string; html: string; text: string }) => `${e.subject}\n${e.html}\n${e.text}`;
const before = new Date('2026-12-18T14:00:00Z');

describe('no email promises a change the booking page cannot make', () => {
  const emails = [bookingConfirmation(adult, before), reminder(adult, before)];
  test('they say cancel, then book again', () => {
    for (const e of emails) {
      assert.ok(!/change/i.test(everything(e)), e.subject);
      assert.ok(e.html.includes("Can&#39;t make it? Cancel here, then book another day."));
      assert.ok(e.text.includes("Can't make it? Cancel here, then book another day. http"));
      assert.ok(e.html.includes('View or cancel my booking'));
    }
  });
  test('nor does the calendar invite', () => {
    const ics = bookingInvite(adult, 'visitor').replace(/\r\n /g, '');
    assert.ok(!/change/i.test(ics));
    assert.ok(ics.includes('View or cancel your booking'));
  });
});

describe('before you come', () => {
  test('the email lists what the booking page lists: arrive, the program gear, nails', () => {
    const list = beforeYouCome('kids');
    assert.equal(list[1], getProgram('kids')!.bring);
    assert.equal(list[2], 'Trimmed fingernails and toenails, and no jewelry.');
    const e = bookingConfirmation(child, before);
    for (const line of list) assert.ok(e.text.includes(`- ${line}`), line);
    for (const line of beforeYouCome('kids')) assert.ok(reminder(child, before).text.includes(`- ${line}`), line);
  });
  test('the confirmation gives the free week end date', () => {
    assert.ok(bookingConfirmation(adult, before).text.includes('Your free week runs for seven days from this class, until Monday, December 28.'));
  });
});

describe('confirmation wording', () => {
  test('a parent training with their child', () => {
    const e = bookingConfirmation(both, before);
    assert.ok(e.text.includes('Here are the details for your first class with James.'));
    assert.ok(!e.text.includes('your and'));
  });
  test('a class later the same day says today', () => {
    const sameDay = new Date('2026-12-22T15:00:00Z'); // 10am in Lodi, class at 6:30pm
    const e = bookingConfirmation(adult, sameDay);
    assert.equal(e.subject, 'Your free class: No-Gi (All Levels), today at 6:30pm');
    assert.ok(e.text.includes('Here are the details for your first class, today at 6:30pm.'));
    assert.equal(bookingConfirmation(adult, before).subject, 'Your free class: No-Gi (All Levels), Tue Dec 22 at 6:30pm');
  });
});

describe('the follow-up', () => {
  test('thanks only someone marked attended', () => {
    const came = followup({ ...adult, status: 'attended' });
    assert.equal(came.subject, 'Thanks for training with us');
    assert.ok(came.text.includes('It was good to have you on the mat.'));
    assert.ok(!came.text.includes('could not make it'));
  });
  test('asks an unmarked booking how it went, and offers another class', () => {
    const e = followup(adult);
    assert.equal(e.subject, 'How was your first class?');
    assert.ok(!/thanks for (training|coming)|good to have/i.test(everything(e)));
    assert.ok(e.text.includes('If you could not make it, your free week is still open: pick another class here: http'));
    assert.ok(e.html.includes('/free-week/'));
    assert.equal(followup(child).subject, "How was Sam's first class?");
    assert.equal(followup(both).subject, 'How was your first class with James?');
  });
  test('names no price', () => {
    for (const e of [followup(adult), followup({ ...adult, status: 'attended' })]) assert.ok(!/\$\d/.test(everything(e)));
  });
});

describe('when the follow-up goes', () => {
  // Class Tuesday Dec 22 at 6:30pm New York (23:30Z).
  const at = (iso: string) => followupDue(adult, new Date(iso));
  test('not on the night of the class or before 10am the next day', () => {
    assert.equal(at('2026-12-23T03:00:00Z'), false); // 10pm Tuesday
    assert.equal(at('2026-12-23T14:55:00Z'), false); // 9:55am Wednesday
  });
  test('from 10am the next day', () => {
    assert.equal(at('2026-12-23T15:00:00Z'), true); // 10:00am Wednesday
    assert.equal(at('2026-12-23T18:00:00Z'), true);
  });
  test('never at night, and not after 72 hours', () => {
    assert.equal(at('2026-12-24T02:30:00Z'), false); // 9:30pm Wednesday
    assert.equal(at('2026-12-24T15:00:00Z'), true); // 10am Thursday, if Wednesday was missed
    assert.equal(at('2026-12-25T23:31:00Z'), false); // past 72 hours
  });
  test('a 9:30am class is followed up at 10am the next day, not at 3:30am', () => {
    const morning = { classDate: '2026-12-22', startsAt: new Date('2026-12-22T14:30:00Z') };
    assert.equal(followupDue(morning, new Date('2026-12-23T08:30:00Z')), false); // 3:30am
    assert.equal(followupDue(morning, new Date('2026-12-23T15:05:00Z')), true);
  });
});

describe('calendar links and invites', () => {
  test('the Google link carries the page wording, no private link, and one title', () => {
    const url = new URL(googleCalendarUrl(adult, 'visitor'));
    assert.equal(url.searchParams.get('text'), 'Free class: No-Gi (All Levels) at Mark Ramos Academy');
    assert.ok(url.searchParams.get('location')!.startsWith('Mark Ramos Academy, '));
    assert.ok(!url.toString().includes(adult.token));
    assert.ok(url.searchParams.get('details')!.endsWith('To see or cancel your booking, use the link in your confirmation email.'));
    const ics = bookingInvite(adult, 'visitor').replace(/\r\n /g, '');
    assert.ok(ics.includes('SUMMARY:Free class: No-Gi (All Levels) at Mark Ramos Academy'));
    assert.ok(ics.includes('LOCATION:Mark Ramos Academy\\, '));
  });
  test('a cancelled booking gives a cancelling file for the same event', () => {
    const live = bookingInvite(adult, 'visitor');
    const gone = bookingInvite({ ...adult, status: 'cancelled' }, 'visitor').replace(/\r\n /g, '');
    assert.ok(live.includes('METHOD:PUBLISH') && live.includes('SEQUENCE:0'));
    for (const line of ['METHOD:CANCEL', 'STATUS:CANCELLED', 'SEQUENCE:1', `UID:${adult.id}@markramosacademy.com`, 'ORGANIZER;']) {
      assert.ok(gone.includes(line), line);
    }
    assert.ok(!gone.includes('BEGIN:VALARM'));
  });
});

describe('the cancellation email', () => {
  afterEach(() => {
    mock.restoreAll();
    process.env.RESEND_API_KEY = '';
    process.env.OWNER_EMAIL = '';
  });
  test('tells the visitor to remove the class from their calendar', () => {
    assert.ok(cancellation(adult).text.includes('Remove it from your calendar if you added it.'));
    assert.ok(cancellation(both).text.includes('We have canceled your first class with James:'));
  });
  test("the visitor's copy carries the cancelling .ics; the owner's does not", async () => {
    process.env.RESEND_API_KEY = 're_test_dummy';
    process.env.OWNER_EMAIL = 'owner@example.com';
    const bodies: Array<Record<string, any>> = [];
    mock.method(globalThis, 'fetch', async (_url: string, init: RequestInit) => {
      bodies.push(JSON.parse(String(init.body)));
      return new Response('{}');
    });
    mock.method(console, 'warn', () => {});
    assert.equal(await sendCancellation({ ...adult, status: 'cancelled' }), true);
    const [visitor, owner] = bodies;
    assert.deepEqual(visitor.to, ['ana@example.com']);
    assert.equal(visitor.attachments.length, 1);
    assert.match(visitor.attachments[0].content_type, /method=CANCEL/);
    assert.ok(Buffer.from(visitor.attachments[0].content, 'base64').toString().includes('METHOD:CANCEL'));
    assert.equal(owner.attachments, undefined);
  });
  test('owner alerts and the digest reply to the academy', async () => {
    process.env.RESEND_API_KEY = 're_test_dummy';
    process.env.OWNER_EMAIL = 'owner@example.com';
    const bodies: Array<Record<string, any>> = [];
    mock.method(globalThis, 'fetch', async (_url: string, init: RequestInit) => {
      bodies.push(JSON.parse(String(init.body)));
      return new Response('{}');
    });
    assert.equal(await sendOwnerAlert('Test', 'Body'), true);
    assert.equal(await sendDigest('2026-12-23', [child]), true);
    assert.equal(bodies.length, 2);
    for (const body of bodies) assert.equal(body.reply_to, 'markramosacademy@gmail.com');
  });
});

describe('owner emails', () => {
  test('subjects lead with the time and name the child', () => {
    assert.equal(ownerNotification(child).subject, 'New trial Wed Dec 23, 4:30pm: Sam (8), Kids Class');
    assert.equal(ownerNotification(both).subject, 'New trial Wed Dec 23, 4:30pm: Ana Silva and James (10), Kids Class');
    assert.equal(ownerNotification(adult).subject, 'New trial Tue Dec 22, 6:30pm: Ana Silva, No-Gi (All Levels)');
    assert.equal(ownerCancellation(child).subject, 'Canceled trial Wed Dec 23, 4:30pm: Sam (8), Kids Class');
  });
  test('the digest counts people: a parent with their child is two', () => {
    const e = digest('2026-12-23', [child, both]);
    assert.equal(e.subject, "Today's trials: 3 people booked (Wed Dec 23)");
    assert.ok(e.text.includes('3 people are booked for a free class on Wednesday, December 23.'));
  });
  test('a long email address can wrap; a phone number cannot', () => {
    const long = { ...adult, email: `${'a'.repeat(60)}@example-very-long-domain-name.com` };
    const html = ownerNotification(long).html;
    assert.match(html, /<a href="mailto:a+@[^"]+" style="[^"]*word-break:break-all;overflow-wrap:anywhere;/);
    assert.match(html, /<a href="tel:\+12015550123" style="[^"]*white-space:nowrap;/);
    assert.ok(/<td valign="top" style="[^"]*overflow-wrap:anywhere;[^"]*"><a href="mailto:/.test(html));
  });
  test('names are escaped', () => {
    const e = ownerNotification({ ...adult, firstName: '<b>Bold</b>' });
    assert.ok(!e.html.includes('<b>Bold</b>'));
    assert.ok(e.html.includes('&lt;b&gt;Bold&lt;/b&gt;'));
  });
});

describe('email setup warning', () => {
  const saved = { ...process.env };
  afterEach(() => {
    for (const key of ['RESEND_API_KEY', 'EMAIL_FROM', 'SITE_URL']) process.env[key] = saved[key] ?? '';
  });
  test('nothing while email is a dry run', () => {
    process.env.RESEND_API_KEY = '';
    assert.deepEqual(emailSetupWarnings(), []);
  });
  test('names EMAIL_FROM and SITE_URL when they are left at their defaults', () => {
    process.env.RESEND_API_KEY = 're_test_dummy';
    process.env.EMAIL_FROM = '';
    process.env.SITE_URL = '';
    const warnings = emailSetupWarnings();
    assert.equal(warnings.length, 2);
    assert.match(warnings[0], /^EMAIL_FROM /);
    assert.match(warnings[1], /^SITE_URL /);
  });
  test('quiet once both are set', () => {
    process.env.RESEND_API_KEY = 're_test_dummy';
    process.env.EMAIL_FROM = 'Mark Ramos Academy <hello@markramosacademy.com>';
    process.env.SITE_URL = 'https://www.markramosacademy.com';
    assert.deepEqual(emailSetupWarnings(), []);
  });
});

describe('scheduler start', () => {
  afterEach(() => {
    stopScheduler();
    process.env.DATABASE_URL = '';
    mock.restoreAll();
  });
  test('does nothing without a database', () => {
    assert.equal(startScheduler(), false);
  });
  test('starts once, however often it is called', () => {
    process.env.DATABASE_URL = 'postgres://test@127.0.0.1:1/none';
    const logs = mock.method(console, 'log', () => {});
    assert.equal(startScheduler(), true);
    assert.equal(startScheduler(), false);
    assert.equal(startScheduler(), false);
    assert.equal(logs.mock.calls.filter((c) => String(c.arguments[0]).startsWith('[scheduler] started')).length, 1);
  });
});
