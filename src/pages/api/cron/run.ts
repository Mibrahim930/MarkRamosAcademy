// Manually trigger the scheduled jobs, e.g. from an external cron service:
//   curl -X POST -H "Authorization: Bearer $CRON_SECRET" https://…/api/cron/run
// Answers 404 unless the secret matches, so the route's existence is not revealed.
import type { APIRoute } from 'astro';
import { createHash, timingSafeEqual } from 'node:crypto';
import { config } from '../../../server/config';
import { runDueJobs } from '../../../server/scheduler';

export const prerender = false;

const notFound = () =>
  new Response('Not found', { status: 404, headers: { 'content-type': 'text/plain; charset=utf-8' } });

// Hashing both sides gives equal-length buffers, so the comparison time does
// not depend on how much of the secret matched or on its length.
const digest = (value: string) => createHash('sha256').update(value, 'utf8').digest();

function authorized(request: Request): boolean {
  const secret = config.cronSecret;
  if (!secret) return false;
  const match = /^Bearer\s+(.+)$/i.exec(request.headers.get('authorization') ?? '');
  if (!match) return false;
  return timingSafeEqual(digest(match[1].trim()), digest(secret));
}

const handle: APIRoute = async ({ request }) => {
  if (!authorized(request)) return notFound();
  try {
    const report = await runDueJobs(new Date());
    return new Response(JSON.stringify(report), {
      status: 200,
      headers: { 'content-type': 'application/json', 'cache-control': 'no-store' },
    });
  } catch (err) {
    console.error('[cron] run failed:', err);
    return new Response(JSON.stringify({ error: 'Run failed' }), {
      status: 500,
      headers: { 'content-type': 'application/json', 'cache-control': 'no-store' },
    });
  }
};

export const GET = handle;
export const POST = handle;
