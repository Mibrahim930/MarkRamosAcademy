// Open free-week classes for the booking form inside the chat widget, used
// when the widget opens the form itself (the Home tab's "Book my free week",
// or while the assistant is offline) rather than through the assistant. It
// exposes nothing /free-week/ does not already show. JSON out, never cached.
import type { APIRoute } from 'astro';
import { site } from '../../data/site';
import { formPayload, openSlots } from '../../server/bookingForm';
import { hasDb } from '../../server/db';
import { clientIp, RateLimiter } from '../../server/ratelimit';

export const prerender = false;

// Generous for a person opening and reopening the form, tight enough that a
// script cannot use it to hammer the database.
const perIp = new RateLimiter(30, 10 * 60 * 1000);

const callUs = `call us on ${site.phone.display}`;

const json = (status: number, body: object, headers: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json', 'cache-control': 'no-store', ...headers },
  });

export const GET: APIRoute = async (context) => {
  if (!hasDb()) {
    return json(503, { ok: false, error: `Online booking is not available right now. Please ${callUs} and we will book you in.` });
  }

  // Read lazily: Astro throws if the adapter cannot supply an address.
  const ip = clientIp(context.request, () => context.clientAddress);
  const now = Date.now();
  const wait = perIp.retryAfter(ip, now);
  if (wait) {
    return json(429, { ok: false, error: `Too many requests from this connection. Please try again later, or ${callUs}.` }, {
      'retry-after': String(wait),
    });
  }
  perIp.record(ip, now);

  try {
    const at = new Date(now);
    const slots = await openSlots(at);
    if (!slots.length) {
      return json(200, {
        ok: false,
        error: `There are no open classes in the next two weeks. Please ${callUs} and we will find a time that works.`,
      });
    }
    return json(200, { ok: true, ...formPayload(slots, {}, at) });
  } catch (err) {
    console.error('[slots] could not read open classes:', err);
    return json(500, { ok: false, error: `Something went wrong on our side. Please try again, or ${callUs}.` });
  }
};
