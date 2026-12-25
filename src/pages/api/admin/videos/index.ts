// Step 1 of a video upload from /admin/student-posts/: staff's browser says
// what it is about to send and gets back where to send it (a signed address
// in the video store). Staff only (src/middleware.ts guards /api/admin).
import type { APIRoute } from 'astro';
import { isSameOrigin } from '../../../../server/auth';
import { hasDb } from '../../../../server/db';
import { fail, json, readText } from '../../../../server/http';
import { config } from '../../../../server/config';
import { allowUploadsFrom, maxVideoBytes, mediaEnabled } from '../../../../server/media.mjs';
import { prepareVideo, VideoInput, VideoTooLargeError } from '../../../../server/studentPosts';

export const POST: APIRoute = async ({ request, url }) => {
  if (!isSameOrigin(request, url)) return fail(403, 'Cross-site request refused');
  if (!hasDb() || !mediaEnabled()) return fail(503, 'Video upload is not set up on this site yet.');
  const text = await readText(request, 2048);
  if (text instanceof Response) return text;
  let body: unknown;
  try {
    body = JSON.parse(text);
  } catch {
    return fail(400, 'That request was not understood.');
  }
  const parsed = VideoInput.safeParse(body);
  if (!parsed.success) return fail(400, parsed.error.issues[0]?.message ?? 'That file cannot be used.');
  try {
    // The bucket must know this site may upload to it (once per server start).
    await allowUploadsFrom([...new Set([url.origin, new URL(config.siteUrl).origin])]);
    const { id, uploadUrl } = await prepareVideo(parsed.data);
    return json(200, { ok: true, id, uploadUrl, contentType: parsed.data.type });
  } catch (err) {
    if (err instanceof VideoTooLargeError) {
      const limit = Math.round(maxVideoBytes() / (1024 * 1024));
      return fail(413, `That video is too large. The limit is ${limit >= 1024 ? `${(limit / 1024).toFixed(limit % 1024 ? 1 : 0)} GB` : `${limit} MB`}.`);
    }
    console.error('[admin] could not prepare a video upload:', err);
    return fail(500, 'The upload could not be started. Try again in a moment.');
  }
};
