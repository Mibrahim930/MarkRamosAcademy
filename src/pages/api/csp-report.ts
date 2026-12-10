// Receives Content-Security-Policy violation reports from browsers (the
// report-uri in src/server/policy.mjs) and writes one "[csp]" line per report
// to the server log. While the policy is report-only, these lines are the list
// of what would break if it were enforced. Nothing is stored. Rate-limited per
// connection so a noisy page or a script cannot flood the log.
import type { APIRoute } from 'astro';
import { bodyTooLarge } from '../../server/http';
import { clientIp, RateLimiter } from '../../server/ratelimit';

export const prerender = false;

const MAX_BODY_BYTES = 8_000;
const perIp = new RateLimiter(20, 10 * 60 * 1000);

// Browsers send either the older report-uri format ({"csp-report": {...}}) or
// the Reporting API format ([{type, body: {...}}]); field names differ.
type Report = Record<string, unknown>;
function reportsIn(payload: unknown): Report[] {
  if (Array.isArray(payload)) {
    return payload.map((r) => (r && typeof r === 'object' ? ((r as Report).body as Report) : null)).filter(Boolean) as Report[];
  }
  const legacy = payload && typeof payload === 'object' ? (payload as Report)['csp-report'] : null;
  return legacy && typeof legacy === 'object' ? [legacy as Report] : [];
}

const field = (report: Report, ...names: string[]) => {
  for (const name of names) if (typeof report[name] === 'string') return (report[name] as string).slice(0, 200);
  return '';
};

// Page addresses are logged without their query string (a review key) and
// with booking tokens masked: the server log must not hold a way into
// someone's booking.
const safeUrl = (value: string) => {
  try {
    const url = new URL(value);
    return url.origin + url.pathname.replace(/^\/booking\/[^/]+/, '/booking/<token>');
  } catch {
    return value; // "inline", "eval", "data" and similar keywords
  }
};

const noContent = () => new Response(null, { status: 204 });

export const POST: APIRoute = async (context) => {
  const tooLarge = bodyTooLarge(context.request, MAX_BODY_BYTES);
  if (tooLarge) return tooLarge;

  const ip = clientIp(context.request, () => context.clientAddress);
  const now = Date.now();
  if (perIp.retryAfter(ip, now)) return noContent();
  perIp.record(ip, now);

  let payload: unknown;
  try {
    payload = JSON.parse(await context.request.text());
  } catch {
    return noContent();
  }
  for (const report of reportsIn(payload).slice(0, 5)) {
    const directive = field(report, 'effective-directive', 'effectiveDirective', 'violated-directive');
    const blocked = safeUrl(field(report, 'blocked-uri', 'blockedURL'));
    const page = safeUrl(field(report, 'document-uri', 'documentURL'));
    const where = [safeUrl(field(report, 'source-file', 'sourceFile')), report['line-number'] ?? report.lineNumber]
      .filter(Boolean)
      .join(':');
    console.warn(`[csp] ${directive} blocked ${blocked || '(inline)'} on ${page}${where ? ` at ${where}` : ''}`);
  }
  return noContent();
};
