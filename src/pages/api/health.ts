// Health check, in two forms:
//
//   GET /api/health/            Always 200, so Railway's deploy health check
//                               never fails a deploy over a database hiccup:
//                               the site deliberately still serves its pages
//                               (on built-in content) without a database. The
//                               body is honest: `ok` is false when the
//                               database is configured but unreachable, which
//                               means bookings are failing.
//   GET /api/health/?strict=1   For an uptime monitor: 503 in that same case,
//                               so the monitor alerts.
//
// Body: { ok, database: 'ok' | 'unreachable' | 'not_configured' }. Running
// without a database at all (not_configured) is a supported setup, so it
// counts as ok in both forms.
import type { APIRoute } from 'astro';
import { databaseStatus, healthResponse } from '../../server/health';
import { json } from '../../server/http';

export const GET: APIRoute = async ({ url }) => {
  const strict = ['1', 'true'].includes(url.searchParams.get('strict') ?? '');
  const { status, body } = healthResponse(await databaseStatus(), strict);
  return json(status, body);
};
