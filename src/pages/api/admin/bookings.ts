// Staff updates to a booking: status, notes, and permanent deletion (for when
// someone asks for their details to be removed). Works as a plain form post
// (redirects back to the dashboard) and as a fetch call (JSON reply).
import type { APIRoute } from 'astro';
import { z } from 'zod';
import { isSameOrigin } from '../../../server/auth';
import { deleteBooking, updateBooking } from '../../../server/bookings';
import { hasDb } from '../../../server/db';

const Update = z.discriminatedUnion('intent', [
  z.object({
    intent: z.literal('status'),
    id: z.uuid(),
    status: z.enum(['booked', 'cancelled', 'attended', 'no_show']),
  }),
  z.object({
    intent: z.literal('notes'),
    id: z.uuid(),
    notes: z.string().max(2000),
  }),
  z.object({
    intent: z.literal('delete'),
    id: z.uuid(),
    // The confirmation checkbox: absent from the form data unless ticked.
    confirm: z.literal('yes').optional(),
  }),
]);

export const POST: APIRoute = async ({ request, url, redirect }) => {
  const wantsJson = (request.headers.get('accept') ?? '').includes('application/json');
  const fail = (status: number, message: string, code: string) =>
    wantsJson
      ? Response.json({ error: message }, { status })
      : redirect(`/admin/?error=${code}`, 303);

  if (!isSameOrigin(request, url)) return new Response('Cross-site request refused', { status: 403 });
  if (!hasDb()) return fail(503, 'The database is not connected.', 'db');

  const form = await request.formData().catch(() => null);
  const parsed = Update.safeParse(form ? Object.fromEntries(form) : {});
  if (!parsed.success) return fail(400, 'That change could not be read. Reload the page and try again.', 'invalid');

  const input = parsed.data;

  if (input.intent === 'delete') {
    if (input.confirm !== 'yes') {
      return fail(400, 'Tick the box to confirm, then press delete again.', 'unconfirmed');
    }
    try {
      const deleted = await deleteBooking(input.id);
      if (!deleted) return fail(404, 'That booking no longer exists.', 'missing');
      if (wantsJson) return Response.json({ ok: true, id: input.id, deleted: true });
      return redirect('/admin/?deleted=1', 303);
    } catch (err) {
      console.error('[admin] booking delete failed:', err);
      return fail(500, 'The record was not deleted. Try again in a moment.', 'delete-failed');
    }
  }

  try {
    const patch =
      input.intent === 'status' ? { status: input.status } : { notes: input.notes.trim() === '' ? null : input.notes.trim() };
    const booking = await updateBooking(input.id, patch);
    if (!booking) return fail(404, 'That booking no longer exists.', 'missing');
    if (wantsJson) return Response.json({ ok: true, id: booking.id, status: booking.status, notes: booking.notes });
    return redirect(`/admin/?updated=${booking.id}#booking-${booking.id}`, 303);
  } catch (err) {
    console.error('[admin] booking update failed:', err);
    return fail(500, 'The change was not saved. Try again in a moment.', 'failed');
  }
};
