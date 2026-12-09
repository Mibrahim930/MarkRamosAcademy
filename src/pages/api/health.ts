import type { APIRoute } from 'astro';
import { hasDb, sql } from '../../server/db';

const DB_TIMEOUT_MS = 3000;

async function databaseStatus(): Promise<'ok' | 'unreachable' | 'not_configured'> {
  if (!hasDb()) return 'not_configured';
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    await Promise.race([
      sql()`select 1`,
      new Promise((_, reject) => {
        timer = setTimeout(() => reject(new Error('timeout')), DB_TIMEOUT_MS);
      }),
    ]);
    return 'ok';
  } catch (err) {
    console.error('[health] database check failed:', err instanceof Error ? err.message : err);
    return 'unreachable';
  } finally {
    clearTimeout(timer);
  }
}

// Used by Railway's deploy health check and uptime monitors. The site still
// serves pages on built-in content when the database is down, so the check
// answers 200 either way and reports the database separately.
export const GET: APIRoute = async () => {
  const database = await databaseStatus();
  return new Response(JSON.stringify({ ok: true, database }), {
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
  });
};
