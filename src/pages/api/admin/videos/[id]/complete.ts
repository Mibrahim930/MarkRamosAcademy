// Step 3 of a video upload: after the browser has sent the file to the video
// store, it reports here. The store is asked whether the whole file arrived;
// only then can a post use the video. The browser may add a still picture of
// the video and its size on screen.
import type { APIRoute } from 'astro';
import { isHttps, isSameOrigin } from '../../../../../server/auth';
import { hasDb } from '../../../../../server/db';
import { fail, json, readText } from '../../../../../server/http';
import { knownBrowser } from '../../../../../server/staffBrowser';
import { completeVideo, posterFromDataUrl } from '../../../../../server/studentPosts';
import { isUuid } from '../../../../../server/students';

const dimension = (value: unknown): number | null =>
  typeof value === 'number' && Number.isInteger(value) && value > 0 && value <= 16384 ? value : null;

export const POST: APIRoute = async ({ request, url, params, cookies }) => {
  if (!isSameOrigin(request, url)) return fail(403, 'Cross-site request refused');
  if (!hasDb()) return fail(503, 'The database is not connected.');
  const id = params.id ?? '';
  if (!isUuid(id)) return fail(404, 'That upload was not found.');
  // A still picture is at most 80 KB, about 107 KB as text.
  const text = await readText(request, 120 * 1024);
  if (text instanceof Response) return text;
  let body: { poster?: unknown; width?: unknown; height?: unknown } = {};
  try {
    body = text ? JSON.parse(text) : {};
  } catch {
    return fail(400, 'That request was not understood.');
  }
  try {
    const width = dimension(body.width);
    const height = dimension(body.height);
    const details = {
      poster: posterFromDataUrl(body.poster),
      width: width && height ? width : null,
      height: width && height ? height : null,
    };
    const ok = await completeVideo(id, details, knownBrowser(cookies, isHttps(request, url)));
    if (!ok) return fail(409, 'The video did not arrive in full. Choose the file and upload it again.');
    return json(200, { ok: true, id });
  } catch (err) {
    console.error('[admin] could not finish a video upload:', err);
    return fail(500, 'The upload could not be checked. Try again in a moment.');
  }
};
