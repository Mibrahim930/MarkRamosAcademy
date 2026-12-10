import type { APIRoute } from 'astro';
import { hasDb, sql, withTimeout } from '../../server/db';
import { json } from '../../server/http';

const DB_TIMEOUT_MS = 3000;

async function databaseStatus(): Promise<'ok' | 'unreachable' | 'not_configured'> {
  if (!hasDb()) return 'not_configured';
  try {
    await withTimeout(sql()`select 1`, DB_TIMEOUT_MS, 'health check');
    return 'ok';
  } catch (err) {
    console.error('[health] database check failed:', err instanceof Error ? err.message : err);
    return 'unreachable';
  }
}

// Used by Railway's deploy health check and uptime monitors. The site still
// serves pages on built-in content when the database is down, so the check
// answers 200 either way and reports the database separately.
export const GET: APIRoute = async () => {
  return json(200, { ok: true, database: await databaseStatus() });
};
