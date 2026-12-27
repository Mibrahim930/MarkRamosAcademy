// The photo of a shop item. Signed-in students and staff only
// (src/middleware.ts); a student only of an item that is shown, staff of any.
// Its address carries the photo's version (?v=3), so the picture behind one
// address never changes and the viewer's own browser may keep it.
import type { APIRoute } from 'astro';
import { hasDb } from '../../../../server/db';
import { photoOf } from '../../../../server/shop';
import { viewerFor } from '../../../../server/studentSaves';

export const GET: APIRoute = async ({ params, cookies }) => {
  let photo: Buffer | null = null;
  try {
    photo = hasDb() ? await photoOf(params.id ?? '', viewerFor(cookies)) : null;
  } catch (err) {
    console.error('[shop] could not read a photo:', err instanceof Error ? err.message : err);
    return new Response('Not available right now', { status: 503 });
  }
  if (!photo) return new Response('Not found', { status: 404 });
  return new Response(new Uint8Array(photo), {
    headers: {
      'Content-Type': 'image/jpeg',
      'X-Content-Type-Options': 'nosniff',
      'Cache-Control': 'private, max-age=604800, immutable',
    },
  });
};
