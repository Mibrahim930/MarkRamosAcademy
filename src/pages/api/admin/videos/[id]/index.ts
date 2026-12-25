// One uploaded video, before a post uses it. Staff only (src/middleware.ts
// guards /api/admin).
//   GET     how far the upload got, asked after a dropped connection so the
//           file is sent again only when it has to be
//   DELETE  staff chose another file, or discarded a video that was waiting
import type { APIRoute } from 'astro';
import { isSameOrigin } from '../../../../../server/auth';
import { hasDb } from '../../../../../server/db';
import { fail, json } from '../../../../../server/http';
import { discardVideo, uploadState, videoUse } from '../../../../../server/studentPosts';
import { isUuid } from '../../../../../server/students';

export const GET: APIRoute = async ({ params }) => {
  if (!hasDb()) return fail(503, 'The database is not connected.');
  const id = params.id ?? '';
  if (!isUuid(id)) return fail(404, 'That upload was not found.');
  try {
    return json(200, { ok: true, state: await uploadState(id) });
  } catch (err) {
    console.error('[admin] could not check a video upload:', err);
    return fail(500, 'The upload could not be checked. Try again in a moment.');
  }
};

export const DELETE: APIRoute = async ({ request, url, params }) => {
  if (!isSameOrigin(request, url)) return fail(403, 'Cross-site request refused');
  if (!hasDb()) return fail(503, 'The database is not connected.');
  const id = params.id ?? '';
  if (!isUuid(id)) return fail(404, 'That upload was not found.');
  try {
    if ((await videoUse(id)).state === 'used') return fail(409, 'That video is on a post. Delete or edit the post instead.');
    // A file the store would not delete now is tried again later (pruneUnusedVideos).
    return json(200, { ok: true, deleted: await discardVideo(id) });
  } catch (err) {
    console.error('[admin] could not discard a video:', err);
    return fail(500, 'The video could not be discarded. Try again in a moment.');
  }
};
