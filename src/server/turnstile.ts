// Cloudflare Turnstile verification for the booking form. Only used when
// TURNSTILE_SECRET_KEY is set.
import { config } from './config';

const VERIFY_URL = 'https://challenges.cloudflare.com/turnstile/v0/siteverify';

export const turnstileEnabled = () => Boolean(config.turnstileSecretKey && config.turnstileSiteKey);

/**
 * True when Cloudflare confirms the token. If Cloudflare cannot be reached
 * the check passes: a missed booking costs the academy more than a rare spam
 * entry, and the honeypot, timing and rate limits still apply.
 */
export async function verifyTurnstile(token: string, ip: string): Promise<boolean> {
  const secret = config.turnstileSecretKey;
  if (!secret) return true;
  if (!token) return false;

  const body = new URLSearchParams({ secret, response: token });
  if (ip !== 'unknown') body.set('remoteip', ip);
  try {
    const res = await fetch(VERIFY_URL, { method: 'POST', body, signal: AbortSignal.timeout(8000) });
    if (!res.ok) {
      console.error(`[turnstile] verification service returned ${res.status}; allowing the request`);
      return true;
    }
    const result = (await res.json()) as { success?: boolean };
    return result.success === true;
  } catch (err) {
    console.error('[turnstile] verification service unreachable; allowing the request:', err);
    return true;
  }
}
