// The still picture shown before a student-area video is played. Signed-in
// students and staff only (src/middleware.ts); a student only when they may
// see the post the video belongs to.
import type { APIRoute } from 'astro';
import { hasDb } from '../../../../server/db';
import { videoPoster } from '../../../../server/studentPosts';
import { isUuid } from '../../../../server/students';
import { mayFetchVideo } from '../../../../server/studentSaves';
import { academyParts } from '../../../../server/time';

export const GET: APIRoute = async ({ params, locals }) => {
  const id = params.id ?? '';
  // The staff pages show stills of uploads that are not posted yet.
  const allowed =
    isUuid(id) && hasDb() && (await mayFetchVideo(locals.student ? 'student' : 'staff', id, academyParts().date));
  const poster = allowed ? await videoPoster(id) : null;
  if (!poster) return new Response('Not found', { status: 404 });
  return new Response(new Uint8Array(poster), {
    headers: {
      'Content-Type': 'image/jpeg',
      // A video's still never changes; the viewer's own browser may keep it.
      'Cache-Control': 'private, max-age=604800, immutable',
    },
  });
};
