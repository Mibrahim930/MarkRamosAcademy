// The visitor's calendar invite, linked from the booking page.
import type { APIRoute } from 'astro';
import { getBookingByToken } from '../../../server/bookings';
import { hasDb } from '../../../server/db';
import { bookingInvite, inviteFilename } from '../../../server/ics';
import type { Booking } from '../../../server/types';

export const prerender = false;

const notFound = () =>
  new Response('Not found', { status: 404, headers: { 'content-type': 'text/plain; charset=utf-8' } });

export const GET: APIRoute = async ({ params }) => {
  const token = params.token ?? '';
  if (!hasDb() || !/^[A-Za-z0-9_-]{32,64}$/.test(token)) return notFound();

  let booking: Booking | null;
  try {
    booking = await getBookingByToken(token);
  } catch (err) {
    console.error('[invite] could not load booking:', err instanceof Error ? err.message : err);
    return new Response('Temporarily unavailable', {
      status: 503,
      headers: { 'content-type': 'text/plain; charset=utf-8', 'retry-after': '30' },
    });
  }
  if (!booking) return notFound();

  return new Response(bookingInvite(booking, 'visitor'), {
    status: 200,
    headers: {
      'content-type': 'text/calendar; charset=utf-8',
      'content-disposition': `attachment; filename="${inviteFilename('visitor')}"`,
      'cache-control': 'no-store',
    },
  });
};
