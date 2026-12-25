// The still picture shown before a student-area video is played. Signed-in
// students and staff only (src/middleware.ts).
import type { APIRoute } from 'astro';
import { hasDb } from '../../../../server/db';
import { videoPoster } from '../../../../server/studentPosts';
import { isUuid } from '../../../../server/students';

export const GET: APIRoute = async ({ params }) => {
  const id = params.id ?? '';
  const poster = isUuid(id) && hasDb() ? await videoPoster(id) : null;
  if (!poster) return new Response('Not found', { status: 404 });
  return new Response(new Uint8Array(poster), {
    headers: {
      'Content-Type': 'image/jpeg',
      // A video's still never changes; the viewer's own browser may keep it.
      'Cache-Control': 'private, max-age=604800, immutable',
    },
  });
};
