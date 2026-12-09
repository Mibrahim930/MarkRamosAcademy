// Visitor cancels their own booking. Called with fetch (JSON response) from
// the manage page, or as a plain form post (redirects back) without script.
import type { APIRoute } from 'astro';
import { site } from '../../../../data/site';
import { cancelBooking, getBookingByToken } from '../../../../server/bookings';
import { hasDb } from '../../../../server/db';
import { sendCancellation } from '../../../../server/email';

const TOKEN = /^[A-Za-z0-9_-]{32,64}$/;

export const POST: APIRoute = async ({ params, request, redirect }) => {
  const wantsJson = request.headers.get('accept')?.includes('application/json') ?? false;
  const reply = (status: number, body: { ok: boolean; error?: string }, token?: string) =>
    wantsJson || !token
      ? new Response(JSON.stringify(body), {
          status,
          headers: { 'content-type': 'application/json', 'cache-control': 'no-store' },
        })
      : redirect(`/booking/${token}/`, 303);

  if (!hasDb()) {
    return reply(503, { ok: false, error: `Please call us on ${site.phone.display} to cancel.` });
  }
  const token = params.token ?? '';
  if (!TOKEN.test(token)) return reply(404, { ok: false, error: 'We could not find that booking.' });

  try {
    const existing = await getBookingByToken(token);
    if (!existing) return reply(404, { ok: false, error: 'We could not find that booking.' });
    if (existing.status === 'cancelled') return reply(200, { ok: true }, token);
    if (existing.status !== 'booked' || existing.startsAt.getTime() <= Date.now()) {
      return reply(409, { ok: false, error: 'This class has already taken place, so it cannot be cancelled.' }, token);
    }

    const cancelled = await cancelBooking(token);
    if (cancelled?.status === 'cancelled') await sendCancellation(cancelled);
    return reply(200, { ok: true }, token);
  } catch (err) {
    console.error('[cancel] cancellation failed:', err);
    return reply(500, {
      ok: false,
      error: `Something went wrong and your booking was not cancelled. Please try again, or call us on ${site.phone.display}.`,
    });
  }
};
