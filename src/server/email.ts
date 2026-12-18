// Outgoing email. Each function sends one kind of message, records it in
// `email_log`, marks the booking where relevant, and NEVER throws: it
// resolves true when sent (or dry-run logged), false on failure.
// Delivery is through Resend's HTTP API. Without RESEND_API_KEY every
// message is a dry run: logged to the console and email_log, never sent.
import { createHash } from 'node:crypto';
import { site } from '../data/site';
import { markConfirmationFailed, markEmailSent } from './bookings';
import { config } from './config';
import { ensureSchema, hasDb, sql } from './db';
import * as templates from './emailTemplates';
import { bookingInvite, inviteFilename, inviteMethod } from './ics';
import { formatDateLong } from './time';
import type { Booking, EmailKind } from './types';

const RESEND_URL = 'https://api.resend.com/emails';
const SEND_TIMEOUT_MS = 15_000;

interface Attachment {
  filename: string;
  content: string; // base64
  contentType: string;
}

interface Outgoing {
  kind: EmailKind;
  bookingId: string | null;
  to: string[];
  replyTo?: string;
  subject: string;
  html: string;
  text: string;
  attachments?: Attachment[];
}

type Status = 'sent' | 'dry_run' | 'failed';

// For a cancelled booking this is the cancelling file (METHOD:CANCEL, see ics.ts).
const icsAttachment = (booking: Booking, audience: 'visitor' | 'owner'): Attachment => ({
  filename: inviteFilename(audience),
  content: Buffer.from(bookingInvite(booking, audience), 'utf8').toString('base64'),
  contentType: `text/calendar; charset=utf-8; method=${inviteMethod(booking)}`,
});

async function logAttempt(msg: Outgoing, status: Status, error: string | null): Promise<void> {
  if (!hasDb()) return;
  try {
    await ensureSchema();
    await sql()`
      insert into email_log (booking_id, kind, to_email, subject, status, error)
      values (${msg.bookingId}, ${msg.kind}, ${msg.to.join(', ')}, ${msg.subject}, ${status}, ${error})
    `;
  } catch (err) {
    console.error('[email] could not write email_log:', err instanceof Error ? err.message : err);
  }
}

/**
 * A subject on one line: control characters (CR and LF included) and the
 * Unicode line separators become spaces. Subjects carry visitor-typed names,
 * and a line break there could add headers or garble the message.
 */
export function safeSubject(subject: string): string {
  return subject
    .replace(/[\p{Cc}\p{Zl}\p{Zp}]/gu, ' ')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

/** For the server log: who and what is left out, as both can be personal data. */
const logLabel = (msg: Outgoing) => `${msg.kind} for booking ${msg.bookingId ?? 'none'}`;

/** In test mode, send to the test address and say who the email was meant for. */
function applyTestRecipient(msg: Outgoing): Outgoing {
  const testTo = config.emailTestRecipient;
  if (!testTo || msg.to.length === 0) return msg;
  const meantFor = msg.to.join(', ');
  const noteText = `[Test mode] In normal use this email goes to: ${meantFor}`;
  const noteHtml = `<div style="background:#fff4cc;border:1px solid #e6c200;padding:8px 12px;margin:0 0 12px;font-family:Arial,sans-serif;font-size:13px;color:#5a4a00;">${templates.esc(noteText)}</div>`;
  const html = /<body[^>]*>/i.test(msg.html)
    ? msg.html.replace(/<body[^>]*>/i, (tag) => `${tag}${noteHtml}`)
    : `${noteHtml}${msg.html}`;
  return { ...msg, to: [testTo], html, text: `${noteText}\n\n${msg.text}` };
}

async function deliver(original: Outgoing): Promise<boolean> {
  const msg: Outgoing = applyTestRecipient({ ...original, subject: safeSubject(original.subject) });
  try {
    if (msg.to.length === 0) {
      await logAttempt(msg, 'failed', 'no recipient');
      return false;
    }

    const apiKey = config.resendApiKey;
    if (!apiKey) {
      console.log(`[email] ${logLabel(msg)}: dry_run`);
      await logAttempt(msg, 'dry_run', null);
      return true;
    }

    // Same message, same key: a retry after a timeout cannot deliver twice
    // (Resend keeps idempotency keys for 24 hours).
    const idempotencyKey = `${msg.kind}/${msg.bookingId ?? 'none'}/${createHash('sha256')
      .update(JSON.stringify([msg.to, msg.subject, msg.html]))
      .digest('hex')
      .slice(0, 32)}`;

    let status: Status = 'failed';
    let error: string | null = null;
    // The server log gets only this; the full error (which may quote the
    // address) goes to email_log, which only staff can read.
    let reason = '';
    try {
      const res = await fetch(RESEND_URL, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
          'Idempotency-Key': idempotencyKey,
        },
        body: JSON.stringify({
          from: config.emailFrom,
          to: msg.to,
          subject: msg.subject,
          html: msg.html,
          text: msg.text,
          ...(msg.replyTo ? { reply_to: msg.replyTo } : {}),
          ...(msg.attachments?.length
            ? {
                attachments: msg.attachments.map((a) => ({
                  filename: a.filename,
                  content: a.content,
                  content_type: a.contentType,
                })),
              }
            : {}),
        }),
        signal: AbortSignal.timeout(SEND_TIMEOUT_MS),
      });
      if (res.ok) {
        status = 'sent';
      } else {
        const detail = (await res.text().catch(() => '')).slice(0, 500);
        error = `HTTP ${res.status}${detail ? `: ${detail}` : ''}`;
        reason = `HTTP ${res.status}`;
      }
    } catch (err) {
      error = err instanceof Error ? `${err.name}: ${err.message}` : String(err);
      reason = err instanceof Error ? err.name : 'error';
    }

    if (status === 'failed') console.error(`[email] ${logLabel(msg)}: failed (${reason})`);
    await logAttempt(msg, status, error);
    return status === 'sent';
  } catch (err) {
    console.error(`[email] ${logLabel(msg)}: failed (unexpected ${err instanceof Error ? err.name : 'error'})`);
    return false;
  }
}

async function mark(booking: Booking, kind: 'confirmation' | 'owner' | 'reminder' | 'followup'): Promise<void> {
  try {
    await markEmailSent(booking.id, kind);
  } catch (err) {
    console.error(`[email] could not mark ${kind} sent for booking ${booking.id}:`, err instanceof Error ? err.message : err);
  }
}

/**
 * The owner alert sent when a visitor's confirmation or reminder fails: who,
 * which class, how to reach them, and that someone should call. Exported for
 * its tests; sending goes through alertVisitorEmailFailed.
 */
export function visitorEmailFailedAlert(booking: Booking, kind: 'confirmation' | 'reminder'): { subject: string; text: string } {
  const who = templates.fullName(booking);
  const what = kind === 'confirmation' ? 'booking confirmation' : 'class reminder';
  const consequence =
    kind === 'confirmation'
      ? 'They may not know their booking went through. Please call them to confirm it.'
      : 'They may forget their class. Please call them to remind them.';
  return {
    subject: `Call ${who}: their ${what} email did not send`,
    text: [
      `${who} booked a free class on the website, but the ${what} email to them could not be sent. ${consequence}`,
      [
        `Class: ${templates.classOf(booking)}, ${formatDateLong(booking.classDate)}, ${templates.timeRange(booking)}`,
        `Who is training: ${templates.traineeLabel(booking)}`,
        `Phone: ${booking.phone}`,
        `Email: ${booking.email}`,
      ].join('\n'),
      'The email address may have a typo: check it with them on the phone. The booking itself is saved and shows in the admin.',
    ].join('\n\n'),
  };
}

/**
 * Tell the owner that an email to a visitor failed, once per booking and
 * kind, and flag the booking in the admin list. Never rejects: a failure here
 * is logged.
 */
async function alertVisitorEmailFailed(booking: Booking, kind: 'confirmation' | 'reminder'): Promise<void> {
  try {
    if (kind === 'confirmation') {
      await markConfirmationFailed(booking.id).catch((err) =>
        console.error(`[email] could not flag booking ${booking.id}:`, err instanceof Error ? err.message : err),
      );
    }
    const { subject, text } = visitorEmailFailedAlert(booking, kind);
    const ok = await sendOwnerAlert(subject, text, { onceKey: `alert:${kind}-failed:${booking.id}` });
    if (!ok) console.error(`[email] could not alert the owner that the ${kind} for booking ${booking.id} failed`);
  } catch (err) {
    console.error(`[email] alert for booking ${booking.id} failed:`, err instanceof Error ? err.message : err);
  }
}

// Alerts still being sent (see toVisitor), so the tests can wait for them.
const alertsInFlight = new Set<Promise<void>>();

/** Resolves once every failed-email alert started so far has finished. */
export async function alertsSettled(): Promise<void> {
  await Promise.all(alertsInFlight);
}

/** Send to the visitor and, when it went out, stamp the booking. */
async function toVisitor(
  booking: Booking,
  kind: 'confirmation' | 'reminder' | 'followup',
  rendered: templates.RenderedEmail,
  attachments?: Attachment[],
): Promise<boolean> {
  const ok = await deliver({
    kind,
    bookingId: booking.id,
    to: [booking.email],
    replyTo: site.email,
    ...rendered,
    attachments,
  });
  if (ok) {
    await mark(booking, kind);
  } else if (kind === 'confirmation' || kind === 'reminder') {
    // deliver() reports a dry run (no RESEND_API_KEY) as sent, so this is a
    // real failure. The alert is not waited for: when Resend is down it can
    // take as long as the failed send did, and a visitor booking a class
    // should not wait through both.
    const alert = alertVisitorEmailFailed(booking, kind).finally(() => alertsInFlight.delete(alert));
    alertsInFlight.add(alert);
  }
  return ok;
}

/** To the visitor: booking confirmed, with details, calendar invite and manage link. */
export async function sendBookingConfirmation(booking: Booking): Promise<boolean> {
  try {
    return await toVisitor(booking, 'confirmation', templates.bookingConfirmation(booking), [
      icsAttachment(booking, 'visitor'),
    ]);
  } catch (err) {
    console.error('[email] confirmation failed:', err);
    return false;
  }
}

/** To the owner: someone booked, with their details and a calendar invite. */
export async function sendOwnerNotification(booking: Booking): Promise<boolean> {
  try {
    const owners = config.ownerEmails;
    if (owners.length === 0) return true;
    const ok = await deliver({
      kind: 'owner',
      bookingId: booking.id,
      to: owners,
      replyTo: booking.email,
      ...templates.ownerNotification(booking),
      attachments: [icsAttachment(booking, 'owner')],
    });
    if (ok) await mark(booking, 'owner');
    return ok;
  } catch (err) {
    console.error('[email] owner notification failed:', err);
    return false;
  }
}

/** To the visitor, about a day before class. */
export async function sendReminder(booking: Booking): Promise<boolean> {
  try {
    return await toVisitor(booking, 'reminder', templates.reminder(booking));
  } catch (err) {
    console.error('[email] reminder failed:', err);
    return false;
  }
}

/** To the visitor, the day after their first class. */
export async function sendFollowup(booking: Booking): Promise<boolean> {
  try {
    return await toVisitor(booking, 'followup', templates.followup(booking));
  } catch (err) {
    console.error('[email] follow-up failed:', err);
    return false;
  }
}

/**
 * To the visitor (confirmation of cancellation, with a calendar file that
 * removes the class from their calendar) and the owner (notice).
 */
export async function sendCancellation(booking: Booking): Promise<boolean> {
  try {
    const visitorOk = await deliver({
      kind: 'cancellation',
      bookingId: booking.id,
      to: [booking.email],
      replyTo: site.email,
      ...templates.cancellation(booking),
      // Only a cancelled booking gives a cancelling file; anything else would re-add the class.
      attachments: booking.status === 'cancelled' ? [icsAttachment(booking, 'visitor')] : undefined,
    });
    const owners = config.ownerEmails;
    const ownerOk =
      owners.length === 0 ||
      (await deliver({
        kind: 'cancellation',
        bookingId: booking.id,
        to: owners,
        replyTo: booking.email,
        ...templates.ownerCancellation(booking),
      }));
    return visitorOk && ownerOk;
  } catch (err) {
    console.error('[email] cancellation failed:', err);
    return false;
  }
}

/**
 * To the owner: a short operational alert. With `onceKey` it is sent at most
 * once for that key: the key is claimed in the `jobs` table first (the
 * insert is the lock, as for the digest) and released again if sending
 * fails, so a later call retries. Resolves true when sent, already sent, or
 * there is no owner address to send to.
 */
export async function sendOwnerAlert(subject: string, text: string, opts: { onceKey?: string } = {}): Promise<boolean> {
  try {
    const owners = config.ownerEmails;
    if (owners.length === 0) return true;
    const key = opts.onceKey;
    if (key) {
      if (!hasDb()) return false;
      await ensureSchema();
      const claimed = await sql()`
        insert into jobs (key) values (${key}) on conflict (key) do nothing returning key
      `;
      if (claimed.length === 0) return true;
    }
    // Reply-to the academy, as on every other email: the sender address
    // (EMAIL_FROM) may be one nobody reads.
    const ok = await deliver({
      kind: 'alert',
      bookingId: null,
      to: owners,
      replyTo: site.email,
      ...templates.ownerAlert(subject, text),
    });
    if (!ok && key) {
      await sql()`delete from jobs where key = ${key}`.catch(() => {});
    }
    return ok;
  } catch (err) {
    console.error('[email] owner alert failed:', err instanceof Error ? err.message : err);
    return false;
  }
}

/** To the owner: everyone booked for a trial on this academy-local date. Skipped (returns true) when there are none or no owner address is configured. */
export async function sendDigest(
  date: string,
  bookings: Booking[],
  closed?: { reason: string | null },
): Promise<boolean> {
  try {
    const owners = config.ownerEmails;
    if (owners.length === 0 || bookings.length === 0) return true;
    return await deliver({
      kind: 'digest',
      bookingId: null,
      to: owners,
      replyTo: site.email,
      ...templates.digest(date, bookings, closed),
    });
  } catch (err) {
    console.error('[email] digest failed:', err);
    return false;
  }
}
