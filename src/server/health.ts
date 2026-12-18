// The health check's logic, for /api/health (see the comment there).
import { hasDb, sql, withTimeout } from './db';

const DB_TIMEOUT_MS = 3000;

export type DatabaseStatus = 'ok' | 'unreachable' | 'not_configured';

/** Whether the database answers a trivial query within a few seconds. */
export async function databaseStatus(): Promise<DatabaseStatus> {
  if (!hasDb()) return 'not_configured';
  try {
    await withTimeout(sql()`select 1`, DB_TIMEOUT_MS, 'health check');
    return 'ok';
  } catch (err) {
    console.error('[health] database check failed:', err instanceof Error ? err.message : err);
    return 'unreachable';
  }
}

/** The answer for a database status: status code and body. Pure, for the tests. */
export function healthResponse(database: DatabaseStatus, strict: boolean): { status: number; body: { ok: boolean; database: DatabaseStatus } } {
  const ok = database !== 'unreachable';
  return { status: !ok && strict ? 503 : 200, body: { ok, database } };
}
