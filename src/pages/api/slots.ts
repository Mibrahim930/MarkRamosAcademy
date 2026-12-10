// Open free-week classes for the booking form inside the chat widget, used
// when the widget opens the form itself (the Home tab's "Book my free week",
// or while the assistant is offline) rather than through the assistant. It
// exposes nothing /free-week/ does not already show. JSON out, never cached.
import type { APIRoute } from 'astro';
import { formPayload, openSlots } from '../../server/bookingForm';
import { hasDb } from '../../server/db';
import { callUs, fail, json } from '../../server/http';
import { clientIp, RateLimiter } from '../../server/ratelimit';

export const prerender = false;

// Generous for a person opening and reopening the form, tight enough that a
// script cannot use it to hammer the database.
const perIp = new RateLimiter(30, 10 * 60 * 1000);

export const GET: APIRoute = async (context) => {
  if (!hasDb()) {
    return fail(503, `Online booking is not available right now. Please ${callUs} and we will book you in.`);
  }

  // Read lazily: Astro throws if the adapter cannot supply an address.
  const ip = clientIp(context.request, () => context.clientAddress);
  const now = Date.now();
  const wait = perIp.retryAfter(ip, now);
  if (wait) {
    return fail(429, `Too many requests from this connection. Please try again later, or ${callUs}.`, undefined, {
      'retry-after': String(wait),
    });
  }
  perIp.record(ip, now);

  try {
    const at = new Date(now);
    const slots = await openSlots(at);
    if (!slots.length) {
      return fail(200, `There are no open classes in the next two weeks. Please ${callUs} and we will find a time that works.`);
    }
    return json(200, { ok: true, ...formPayload(slots, {}, at) });
  } catch (err) {
    console.error('[slots] could not read open classes:', err);
    return fail(500, `Something went wrong on our side. Please try again, or ${callUs}.`);
  }
};
