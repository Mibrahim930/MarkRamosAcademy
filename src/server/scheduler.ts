// Background jobs: class reminders, post-class follow-ups, morning digest,
// a daily purge of bookings past the retention period, and the student posts
// that staff deleted more than a week ago.
// The in-process timer starts at server boot: server.mjs makes one request to
// /api/health/ as soon as it listens, and src/middleware.ts calls
// startScheduler() on every request (only the first call starts anything).
// The same middleware call starts it in `astro dev`. /api/cron/run can
// trigger a run over HTTP. Every job is idempotent, so extra runs are harmless.
//
// Closed days (closures.ts): a booking on a day staff closed after it was
// made is never cancelled here; staff call those people (the closed-days
// admin page lists them). Until then it gets no "see you tomorrow" reminder
// and no "how was it?" follow-up, and the morning digest says the day is closed.
import { bookingsOnDate, dueFollowups, dueReminders, purgeOldBookings } from './bookings';
import { closureMap } from './closures';
import { config } from './config';
import { listClosedDays } from './content';
import { ensureSchema, hasDb, sql } from './db';
import { sendDigest, sendFollowup, sendReminder } from './email';
import { pruneDeletedPosts } from './studentPosts';
import { academyParts } from './time';
import type { Booking } from './types';

export interface JobReport {
  reminders: number;
  followups: number;
  digestSent: boolean;
  /** Bookings deleted by the daily retention purge, when it ran during this call. */
  purged?: number;
  /** Student posts deleted for good, with their videos, if there were any. */
  postsDeleted?: number;
}

const INTERVAL_MS = 5 * 60 * 1000;
const FIRST_RUN_DELAY_MS = 20 * 1000;
const DIGEST_FROM = '07:00'; // academy-local

let inFlight: Promise<JobReport> | null = null;

async function sendEach(
  label: string,
  load: () => Promise<Booking[]>,
  send: (b: Booking) => Promise<boolean>,
): Promise<number> {
  let due: Booking[];
  try {
    due = await load();
  } catch (err) {
    console.error(`[scheduler] could not load due ${label}:`, err instanceof Error ? err.message : err);
    return 0;
  }
  let sent = 0;
  for (const booking of due) {
    try {
      if (await send(booking)) sent++;
    } catch (err) {
      console.error(`[scheduler] ${label} for booking ${booking.id} failed:`, err);
    }
  }
  return sent;
}

/**
 * The due reminders or follow-ups that may go now. None goes for a booking
 * on a closed day, except a follow-up to someone staff marked as attended
 * (they did come). With `closed` null (the list could not be read) none goes
 * at all: an email for a day that may be closed is worse than one five
 * minutes late. Either way the booking is left unmarked, so the email still
 * goes on a later run if the day is opened again or the read succeeds.
 */
export function sendableNow(due: Booking[], closed: ReadonlyMap<string, string> | null): Booking[] {
  if (!closed) return [];
  return due.filter((b) => !closed.has(b.classDate) || b.status === 'attended');
}

async function runDigest(now: Date, closed: Map<string, string>): Promise<boolean> {
  const { date, time } = academyParts(now);
  if (time < DIGEST_FROM) return false;
  const key = `digest:${date}`;
  try {
    const done = await sql()`select 1 from jobs where key = ${key}`;
    if (done.length) return false;

    // Load first so a failed read leaves the day unclaimed and retried.
    const bookings = await bookingsOnDate(date);

    // The insert is the lock: only the run whose insert lands may send.
    const claimed = await sql()`
      insert into jobs (key) values (${key}) on conflict (key) do nothing returning key
    `;
    if (claimed.length === 0 || bookings.length === 0 || config.ownerEmails.length === 0) return false;

    const ok = await sendDigest(date, bookings, closed.has(date) ? { reason: closed.get(date) || null } : undefined);
    if (!ok) {
      // A definite failure: release the day so the next run retries. Resend's
      // idempotency key stops a duplicate if the failed attempt did land.
      await sql()`delete from jobs where key = ${key}`;
    }
    return ok;
  } catch (err) {
    console.error('[scheduler] digest failed:', err instanceof Error ? err.message : err);
    return false;
  }
}

/**
 * Retention clean-up, once per academy-local day. Returns the number of
 * bookings deleted, or null when it did not run (already done today, or failed).
 */
async function runPurge(now: Date): Promise<number | null> {
  const key = `purge:${academyParts(now).date}`;
  try {
    // The insert is the lock: only the run whose insert lands may purge.
    const claimed = await sql()`
      insert into jobs (key) values (${key}) on conflict (key) do nothing returning key
    `;
    if (claimed.length === 0) return null;
    try {
      const purged = await purgeOldBookings(now);
      if (purged > 0) console.log(`[scheduler] retention: deleted ${purged} booking(s) past the retention period`);
      return purged;
    } catch (err) {
      // Release the day so a later run retries.
      await sql()`delete from jobs where key = ${key}`.catch(() => {});
      throw err;
    }
  } catch (err) {
    console.error('[scheduler] retention purge failed:', err instanceof Error ? err.message : err);
    return null;
  }
}

async function run(now: Date): Promise<JobReport> {
  const report: JobReport = { reminders: 0, followups: 0, digestSent: false };
  if (!hasDb()) return report;
  try {
    await ensureSchema();
  } catch (err) {
    console.error('[scheduler] database unavailable:', err instanceof Error ? err.message : err);
    return report;
  }
  // Read before any visitor email goes, so none goes for a closed day.
  let closed: Map<string, string> | null = null;
  try {
    // From three days back: follow-ups go out up to 72 hours after class.
    closed = closureMap(await listClosedDays(new Date(now.getTime() - 3 * 24 * 60 * 60 * 1000)));
  } catch (err) {
    console.error('[scheduler] could not read closed days:', err instanceof Error ? err.message : err);
  }
  report.reminders = await sendEach('reminders', async () => sendableNow(await dueReminders(now), closed), sendReminder);
  report.followups = await sendEach('follow-ups', async () => sendableNow(await dueFollowups(now), closed), sendFollowup);
  report.digestSent = await runDigest(now, closed ?? new Map());
  // Last, and self-contained, so a purge problem never holds up the emails above.
  const purged = await runPurge(now);
  if (purged !== null) report.purged = purged;
  try {
    const gone = await pruneDeletedPosts();
    if (gone > 0) {
      report.postsDeleted = gone;
      console.log(`[scheduler] deleted ${gone} student post(s) for good`);
    }
  } catch (err) {
    console.error('[scheduler] could not delete old student posts for good:', err instanceof Error ? err.message : err);
  }
  return report;
}

/** Run every job that is due at `now`. Idempotent: safe to call repeatedly. */
export async function runDueJobs(now: Date = new Date()): Promise<JobReport> {
  // A run already in progress in this process is shared rather than overlapped.
  if (inFlight) return inFlight;
  inFlight = run(now).finally(() => {
    inFlight = null;
  });
  return inFlight;
}

// Kept on globalThis so a dev-server module reload (or a second copy of this
// module in a bundle) does not start a second timer.
const TIMER_KEY = Symbol.for('mra.scheduler.timer');
type Timers = { interval: ReturnType<typeof setInterval>; firstRun: ReturnType<typeof setTimeout> };
type TimerHolder = { [TIMER_KEY]?: Timers };

/**
 * Start the in-process timer that calls runDueJobs every few minutes. Safe to
 * call any number of times: only the first call (with a database configured)
 * starts it. Returns true when this call started it.
 */
export function startScheduler(): boolean {
  try {
    const holder = globalThis as TimerHolder;
    if (holder[TIMER_KEY] || !hasDb()) return false;

    const tick = () => {
      runDueJobs().catch((err) => console.error('[scheduler] run failed:', err));
    };
    const interval = setInterval(tick, INTERVAL_MS);
    interval.unref?.();
    const firstRun = setTimeout(tick, FIRST_RUN_DELAY_MS);
    firstRun.unref?.();
    holder[TIMER_KEY] = { interval, firstRun };
    console.log(`[scheduler] started: jobs run every ${INTERVAL_MS / 60_000} minutes`);
    return true;
  } catch (err) {
    console.error('[scheduler] could not start:', err);
    return false;
  }
}

/** Stop the timer (for the tests). */
export function stopScheduler(): void {
  const holder = globalThis as TimerHolder;
  const timers = holder[TIMER_KEY];
  if (!timers) return;
  clearInterval(timers.interval);
  clearTimeout(timers.firstRun);
  delete holder[TIMER_KEY];
}
