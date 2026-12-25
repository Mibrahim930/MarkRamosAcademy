// Runtime configuration, read from environment variables.
// In production these are set on the Railway service. For local development
// they come from a git-ignored .env file in the project root.
import { existsSync } from 'node:fs';

if (existsSync('.env')) {
  try {
    process.loadEnvFile('.env');
  } catch {
    // Ignore a malformed .env; missing values fall back to the defaults below.
  }
}

/** Resend's sandbox sender: it only delivers to the Resend account's own address. */
export const DEFAULT_EMAIL_FROM = 'Mark Ramos Academy <onboarding@resend.dev>';

const env = (key: string): string | undefined => {
  const value = process.env[key];
  return value && value.trim() !== '' ? value.trim() : undefined;
};

export const config = {
  /** Postgres connection string. Without it the site runs read-only on built-in content. */
  get databaseUrl() {
    return env('DATABASE_URL');
  },
  /**
   * Preview-only comment mode (see src/server/review.ts). Opening any page
   * with ?review=<this key> turns it on for that browser. Unset = feature off.
   * Remove before launch.
   */
  get reviewKey() {
    return env('REVIEW_KEY');
  },
  /** Public address of the site, used in emails and calendar invites. No trailing slash. */
  get siteUrl() {
    return (env('SITE_URL') ?? 'http://localhost:4321').replace(/\/$/, '');
  },
  /** Resend API key. Without it, emails are logged instead of sent (dry run). */
  get resendApiKey() {
    return env('RESEND_API_KEY');
  },
  /** Sender shown on emails, e.g. "Mark Ramos Academy <hello@markramosacademy.com>". */
  get emailFrom() {
    return env('EMAIL_FROM') ?? DEFAULT_EMAIL_FROM;
  },
  /**
   * Test mode: when set, EVERY email (visitor and staff) is delivered to this
   * one address instead of its real recipient, with a note saying who it was
   * meant for. Use it for demos; remove it to email visitors for real.
   */
  get emailTestRecipient() {
    return env('EMAIL_TEST_RECIPIENT');
  },
  /** Where booking alerts and the morning digest go. Comma-separated for several people. */
  get ownerEmails() {
    return (env('OWNER_EMAIL') ?? '')
      .split(',')
      .map((e) => e.trim())
      .filter(Boolean);
  },
  /** Password for the staff admin area. Admin is disabled when unset. */
  get adminPassword() {
    return env('ADMIN_PASSWORD');
  },
  /** Secret used to sign admin session cookies. */
  get sessionSecret() {
    return env('SESSION_SECRET');
  },
  /** Shared secret for manually triggering scheduled jobs over HTTP. */
  get cronSecret() {
    return env('CRON_SECRET');
  },
  /** Cloudflare Turnstile keys. Spam check is skipped when unset. */
  get turnstileSiteKey() {
    return env('TURNSTILE_SITE_KEY');
  },
  get turnstileSecretKey() {
    return env('TURNSTILE_SECRET_KEY');
  },
  /**
   * Anthropic API key for the website's chat assistant. Without it the chat
   * button still opens, shows quick links and answers to common questions,
   * and tells visitors the assistant is offline.
   */
  get anthropicApiKey() {
    return env('ANTHROPIC_API_KEY');
  },
  /** Claude model the chat assistant uses. */
  get chatModel() {
    return env('CHAT_MODEL') ?? 'claude-sonnet-5-5';
  },
  /** Set to "false" to remove the chat button from the site entirely. */
  get chatEnabled() {
    return env('CHAT_ENABLED') !== 'false';
  },
  /** Set to "true" at launch to let search engines index the site. */
  get allowIndexing() {
    return env('ALLOW_INDEXING') === 'true';
  },
  /**
   * Preview only. "true" opens the student area to anyone, with no sign-in, so
   * the owner can look around it quickly (2026-12-25: "get rid of the login for
   * right now"). A visitor sees what a student sees, without saving or an
   * account. NEVER on the live site: class videos would be public. It is
   * ignored once ALLOW_INDEXING is true, which is the launched site.
   */
  get studentAreaOpen() {
    return env('STUDENT_AREA_OPEN') === 'true' && !this.allowIndexing;
  },
  /**
   * Which version of the pages to show. "interactive" puts the scroll-driven
   * lineage and the montage video hero on the real pages; anything else shows
   * the standard pages. Lets two preview sites run from the same code.
   */
  get siteVariant() {
    return env('SITE_VARIANT') === 'interactive' ? 'interactive' : 'standard';
  },
  /**
   * The belt-untying intro in front of the video hero on the home page
   * (interactive variant only). Set to "false" to turn it off.
   */
  get beltIntro() {
    return env('BELT_INTRO') !== 'false';
  },
};

/**
 * What is still half set up for real email: with RESEND_API_KEY set, emails
 * go out, but from Resend's sandbox sender (which reaches nobody but the
 * Resend account) or with links to localhost. Empty when all is well, or
 * while email is a dry run anyway.
 */
export function emailSetupWarnings(): string[] {
  if (!config.resendApiKey) return [];
  const warnings: string[] = [];
  if (/@resend\.dev>?\s*$/i.test(config.emailFrom)) {
    warnings.push(
      'EMAIL_FROM is not set, so emails go from Resend\'s sandbox sender (onboarding@resend.dev), which only delivers to the Resend account\'s own address. Set EMAIL_FROM to an address on a domain verified in Resend.',
    );
  }
  let host = '';
  try {
    host = new URL(config.siteUrl).hostname;
  } catch {
    host = '';
  }
  if (!host || host === 'localhost' || host === '127.0.0.1' || host === '[::1]' || host.endsWith('.localhost')) {
    warnings.push(
      `SITE_URL is ${config.siteUrl}, so the links in emails and calendar invites point at this computer. Set SITE_URL to the site's public address, e.g. https://www.markramosacademy.com.`,
    );
  }
  return warnings;
}

const WARNED_KEY = Symbol.for('mra.config.emailWarned');

/** Log emailSetupWarnings() once per process (the middleware calls this on every request). Never blocks sending. */
export function warnEmailSetupOnce(): void {
  const holder = globalThis as { [WARNED_KEY]?: boolean };
  if (holder[WARNED_KEY]) return;
  holder[WARNED_KEY] = true;
  for (const warning of emailSetupWarnings()) console.warn(`[config] ${warning}`);
}
