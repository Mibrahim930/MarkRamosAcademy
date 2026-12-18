// Free-week booking endpoint. JSON in, JSON out, in the shape every public
// route uses (src/server/http.ts): { ok, error?, fields? }, where `fields`
// maps an input's name to its message so the form can show it in place.
import type { APIRoute } from 'astro';
import { site } from '../../data/site';
import { fixFieldsMessage } from '../../lib/booking-rules';
import {
  createBookingIfNone,
  EMAIL_BOOKING_LIMIT,
  EMAIL_BOOKING_WINDOW_DAYS,
  SITE_BOOKING_LIMIT,
} from '../../server/bookings';
import { CLOSED_MESSAGE } from '../../server/closures';
import { getSchedule, listClosedDays } from '../../server/content';
import { hasDb } from '../../server/db';
import { callUs, fail, json, readText } from '../../server/http';
import { sendBookingConfirmation, sendOwnerAlert, sendOwnerNotification } from '../../server/email';
import { clientIp, RateLimiter } from '../../server/ratelimit';
import { findSlot } from '../../server/slots';
import { academyParts } from '../../server/time';
import { turnstileEnabled, verifyTurnstile } from '../../server/turnstile';
import { parseBookingInput } from '../../server/validation';

const MIN_FILL_MS = 3000;
const MAX_BODY_BYTES = 10_000;

// Any request at all, to keep scripted floods off the database.
const attempts = new RateLimiter(30, 60 * 60 * 1000);
// Bookings actually made.
const bookingsMade = new RateLimiter(5, 60 * 60 * 1000);

/**
 * The form carries the time the page was rendered. A submission sooner than
 * a person could fill three steps is a bot. A missing value is let through
 * (an old cached page, a privacy extension); one that is not a sensible
 * timestamp was forged.
 */
function looksAutomated(renderedAt: unknown, now: number): boolean {
  if (renderedAt === undefined || renderedAt === null || renderedAt === '') return false;
  const t = Number(renderedAt);
  if (!Number.isFinite(t) || t <= 0) return true;
  if (t > now + 60_000) return true;
  return now - t < MIN_FILL_MS;
}

/** Tell the owner, at most once per academy-local day, that online booking is paused. */
function alertSiteLimit(now: number): Promise<boolean> {
  const date = academyParts(new Date(now)).date;
  return sendOwnerAlert(
    'Online booking paused: daily limit reached',
    [
      `The website has taken ${SITE_BOOKING_LIMIT} free-week bookings in the last 24 hours, which is its safety limit, so it has stopped taking new ones for now.`,
      `Until the count drops below the limit, visitors are asked to call ${site.phone.display}. Booking reopens on its own; nothing needs to be done.`,
      'If you were not expecting this many bookings, check the list in the admin for entries that look automated or that you do not recognize.',
    ].join('\n\n'),
    { onceKey: `alert:booking-cap:${date}` },
  );
}

export const POST: APIRoute = async (context) => {
  const { request } = context;
  if (!hasDb()) {
    return fail(503, `Online booking is not available right now. Please ${callUs} and we will book you in.`);
  }

  // Read lazily: Astro throws if the adapter cannot supply an address.
  const ip = clientIp(request, () => context.clientAddress);
  const now = Date.now();

  const wait = attempts.retryAfter(ip, now);
  if (wait) {
    return fail(429, `Too many attempts from this connection. Please try again later, or ${callUs}.`, undefined, {
      'retry-after': String(wait),
    });
  }
  attempts.record(ip, now);

  if (!request.headers.get('content-type')?.includes('application/json')) {
    return fail(415, 'Please submit the booking form from our website.');
  }
  const text = await readText(request, MAX_BODY_BYTES);
  if (text instanceof Response) return text;
  let body: Record<string, unknown>;
  try {
    const parsed: unknown = JSON.parse(text);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) throw new Error('not an object');
    body = parsed as Record<string, unknown>;
  } catch {
    return fail(400, 'We could not read that request. Please refresh the page and try again.');
  }

  if (typeof body.website === 'string' ? body.website.trim() !== '' : body.website != null) {
    return fail(400, `We could not take that booking. Please refresh the page and try again, or ${callUs}.`);
  }
  if (looksAutomated(body.renderedAt, now)) {
    return fail(400, 'That was quicker than we expected. Please check your details and submit again.');
  }

  const parsed = parseBookingInput(body);
  if (!parsed.ok) {
    return fail(400, fixFieldsMessage(Object.keys(parsed.fields).length), parsed.fields);
  }
  const input = parsed.data;

  if (turnstileEnabled()) {
    const token = typeof body.turnstileToken === 'string' ? body.turnstileToken : '';
    if (!(await verifyTurnstile(token, ip))) {
      return fail(400, 'We could not confirm you are not a bot. Please complete the check and try again.');
    }
  }

  try {
    // Closed days are read afresh, not from the kept copy the pages use, so a
    // form left open since before staff closed the day cannot book it.
    const [{ classes }, closed] = await Promise.all([getSchedule(), listClosedDays(new Date(now))]);
    if (closed.some((c) => c.date === input.classDate)) {
      return fail(409, CLOSED_MESSAGE, { slot: CLOSED_MESSAGE });
    }
    const when = { now: new Date(now), name: input.className, closed };
    const slot = findSlot(classes, input.classDate, input.classStart, { ...when, who: input.who });
    if (!slot) {
      // Bookable, just not for this person: say why rather than "gone".
      if (findSlot(classes, input.classDate, input.classStart, when)) {
        return fail(400, 'That class is not open to the person training.', {
          slot:
            input.who === 'child'
              ? 'Please pick one of the kids classes.'
              : 'Kids classes are for children only. Please pick another class.',
        });
      }
      return fail(409, 'That class is no longer available to book.', {
        slot: 'That class is no longer available. Please pick another.',
      });
    }

    const wait = bookingsMade.retryAfter(ip, now);
    if (wait) {
      return fail(429, `Too many bookings from this connection. Please try again later, or ${callUs}.`, undefined, {
        'retry-after': String(wait),
      });
    }

    const result = await createBookingIfNone(input, slot, new Date(now));
    if (result.status === 'duplicate') {
      return fail(
        409,
        `This email already has a free-week class booked. Check your inbox for the confirmation email, which has a link to see or cancel it. To change it, ${callUs}.`,
        { email: 'This email already has an upcoming class booked.' },
      );
    }
    if (result.status === 'email_limit') {
      return fail(
        429,
        `This email address has already been used for ${EMAIL_BOOKING_LIMIT} free-week bookings in the last ${EMAIL_BOOKING_WINDOW_DAYS} days, which is as many as we can take online. Please ${callUs} and we will book you in.`,
        { email: `Please ${callUs} to book.` },
      );
    }
    if (result.status === 'site_limit') {
      await alertSiteLimit(now);
      return fail(
        503,
        `We have had a lot of bookings today and online booking is paused for now. Please ${callUs} and we will book you in.`,
      );
    }

    const { booking } = result;
    bookingsMade.record(ip, now);
    await Promise.allSettled([sendBookingConfirmation(booking), sendOwnerNotification(booking)]);

    return json(201, { ok: true, manageUrl: `/booking/${booking.token}/` });
  } catch (err) {
    console.error('[book] booking failed:', err);
    return fail(500, `Something went wrong on our side and your booking was not saved. Please try again, or ${callUs}.`);
  }
};
