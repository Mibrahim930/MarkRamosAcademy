// One uploaded video, before a post uses it. Staff only (src/middleware.ts
// guards /api/admin).
//   GET     how far the upload got, asked after a dropped connection so the
//           file is sent again only when it has to be, and when what was typed
//           with it is offered again
//   DELETE  staff chose another file, or discarded a video that was waiting;
//           only from the browser that sent it
import type { APIRoute } from 'astro';
import { isSameOrigin } from '../../../../../server/auth';
import { hasDb } from '../../../../../server/db';
import { fail, json } from '../../../../../server/http';
import { browserOf } from '../../../../../server/staffBrowser';
import { discardOwnVideo, uploadState, VIDEO_IN_USE, VIDEO_NOT_YOURS } from '../../../../../server/studentPosts';
import { isUuid } from '../../../../../server/students';
import { sentLabel } from '../../../../../server/time';

export const GET: APIRoute = async ({ params }) => {
  if (!hasDb()) return fail(503, 'The database is not connected.');
  const id = params.id ?? '';
  if (!isUuid(id)) return fail(404, 'That upload was not found.');
  try {
    const { state, sentAt, hasPoster } = await uploadState(id);
    return json(200, { ok: true, state, sent: sentAt && sentLabel(sentAt), hasPoster });
  } catch (err) {
    console.error('[admin] could not check a video upload:', err);
    return fail(500, 'The upload could not be checked. Try again in a moment.');
  }
};

export const DELETE: APIRoute = async ({ request, url, params, cookies }) => {
  if (!isSameOrigin(request, url)) return fail(403, 'Cross-site request refused');
  if (!hasDb()) return fail(503, 'The database is not connected.');
  const id = params.id ?? '';
  if (!isUuid(id)) return fail(404, 'That upload was not found.');
  try {
    // A file the store would not delete now is tried again later (pruneUnusedVideos).
    const result = await discardOwnVideo(id, browserOf(cookies));
    if (result === 'not-yours') return fail(403, VIDEO_NOT_YOURS);
    if (result === 'in-use') return fail(409, VIDEO_IN_USE);
    return json(200, { ok: true, deleted: result === 'deleted' });
  } catch (err) {
    console.error('[admin] could not discard a video:', err);
    return fail(500, 'The video could not be discarded. Try again in a moment.');
  }
};
