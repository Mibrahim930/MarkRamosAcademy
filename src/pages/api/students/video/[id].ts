// Plays a student-area video. The middleware has already checked that a
// student (or staff) is signed in; the answer is a redirect to an address in
// the video store that works for a few hours, so the file itself never passes
// through this server and the address is useless to pass on for long.
import type { APIRoute } from 'astro';
import { hasDb } from '../../../../server/db';
import { mediaEnabled, playbackUrl } from '../../../../server/media.mjs';
import { videoKey } from '../../../../server/studentPosts';
import { isUuid } from '../../../../server/students';

const notFound = () => new Response('Not found', { status: 404 });

export const GET: APIRoute = async ({ params }) => {
  const id = params.id ?? '';
  if (!isUuid(id) || !hasDb() || !mediaEnabled()) return notFound();
  const key = await videoKey(id);
  if (!key) return notFound();
  return new Response(null, { status: 302, headers: { Location: playbackUrl(key) } });
};
