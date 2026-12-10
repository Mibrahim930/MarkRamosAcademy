// Small helpers shared by the API routes (src/pages/api), so every route
// answers in the same shape: JSON, never cached, `{ ok, error?, fields? }`.
// Routes stay thin: parse, call into src/server, reply with these.
import { site } from '../data/site';

/** A JSON response that no browser or proxy may cache. */
export const json = (status: number, body: object, headers: Record<string, string> = {}): Response =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json', 'cache-control': 'no-store', ...headers },
  });

/**
 * The failure shape every public route uses. `fields` maps an input's name to
 * its message, so a form can put each message under the right field.
 */
export const fail = (
  status: number,
  error: string,
  fields?: Record<string, string>,
  headers: Record<string, string> = {},
): Response => json(status, fields ? { ok: false, error, fields } : { ok: false, error }, headers);

/** The fallback offered in visitor-facing errors ("… or call us on <phone>"). */
export const callUs = `call us on ${site.phone.display}`;

/** Both ways to reach the academy, for messages where email also fits. */
export const contactLine = `call us on ${site.phone.display} or email ${site.email}`;

/**
 * Rejects a request whose declared body is larger than `maxBytes`, before
 * anything reads it. Returns the 413 to send, or null to carry on. A request
 * with no Content-Length (chunked) passes here; the adapter's bodySizeLimit
 * (astro.config.mjs) still stops it in production.
 */
export function bodyTooLarge(request: Request, maxBytes: number): Response | null {
  const declared = request.headers.get('content-length');
  if (declared === null) return null;
  const length = Number(declared);
  if (!Number.isFinite(length) || length < 0 || length > maxBytes) {
    return fail(413, 'That request was too large.');
  }
  return null;
}

/**
 * Reads a request body as text, or returns the 413 to send when it is too
 * large. The declared length is checked first; a chunked body is cut off by
 * the adapter's bodySizeLimit (astro.config.mjs), which makes the read throw,
 * and is checked again after reading (dev has no adapter limit).
 */
export async function readText(request: Request, maxBytes: number): Promise<string | Response> {
  const tooLarge = bodyTooLarge(request, maxBytes);
  if (tooLarge) return tooLarge;
  const text = await request.text().catch(() => null);
  if (text === null || new TextEncoder().encode(text).byteLength > maxBytes) {
    return fail(413, 'That request was too large.');
  }
  return text;
}
