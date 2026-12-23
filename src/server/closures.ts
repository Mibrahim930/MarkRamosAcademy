// Days the academy is closed (holidays and the like), as staff enter them on
// /admin/closed/. A class on a closed day is never offered or booked.
//
// This file holds no database code, so the slot rules (slots.ts) and their
// tests can import it on their own. The rows live in the `closed_dates`
// table and are read and written by content.ts, which also keeps the copy
// below up to date: every page reads the schedule through content.ts before
// it lists classes, so by then this copy is current (never older than
// content.ts's 30-second refresh, and updated at once when staff save here).
// Components that cannot be handed the list (the program pages' class rows,
// for one) still leave closed days out because upcomingSlots falls back to it.
// POST /api/book does not rely on it: it reads the table afresh.
import { addDays, isIsoDate } from './time';
import { builtInClosedDays } from '../data/schedule';

/** One closed academy-local day. */
export interface ClosedDay {
  date: string; // 'YYYY-MM-DD', academy local (America/New_York)
  reason: string | null; // short, e.g. "Christmas Day"
}

/** Whether the website itself closes this day (src/data/schedule.ts): staff cannot open it again. */
export const isBuiltInClosure = (date: string) => builtInClosedDays.some((c) => c.date === date);

/** The staff's closed days plus the built-in ones from `from` on, soonest first. Staff's reason wins. */
export function withBuiltInClosures(list: readonly ClosedDay[], from: string): ClosedDay[] {
  const staff = new Set(list.map((c) => c.date));
  return [...list, ...builtInClosedDays.filter((c) => c.date >= from && !staff.has(c.date))].sort((a, b) =>
    a.date < b.date ? -1 : 1,
  );
}

/** Longest reason staff may give, in characters. */
export const CLOSED_REASON_MAX = 60;
/** Most days one "close a range" request may add, so a typo cannot close a year. */
export const CLOSED_RANGE_MAX_DAYS = 31;

let known: readonly ClosedDay[] = builtInClosedDays;

/** The closed days content.ts last read. Only the built-in ones with no database. */
export const knownClosures = (): readonly ClosedDay[] => known;

/** Called by content.ts after every read or change of the table. */
export function setKnownClosures(list: readonly ClosedDay[]): void {
  known = [...list];
}

/** Date → reason ('' when none was given), for quick lookups. */
export function closureMap(list: Iterable<ClosedDay>): Map<string, string> {
  return new Map([...list].map((c) => [c.date, c.reason ?? '']));
}

/** "Closed" or "Closed: Christmas Day". */
export const closedLabel = (c: Pick<ClosedDay, 'reason'>) => (c.reason ? `Closed: ${c.reason}` : 'Closed');

/** The message every booking form shows when a class falls on a closed day. */
export const CLOSED_MESSAGE = 'The academy is closed that day. Please pick another class.';

export type ClosedDaysInput =
  | { ok: true; dates: string[]; reason: string | null }
  | { ok: false; errors: string[] };

/**
 * The "close a day" form as staff fill it in: a first day, an optional last
 * day for a range, and an optional reason. Every problem is reported at once,
 * in words for staff. `today` is the academy-local date; past days are refused.
 */
export function parseClosedDaysInput(
  raw: { from?: string; to?: string; reason?: string },
  today: string,
): ClosedDaysInput {
  const from = (raw.from ?? '').trim();
  const to = (raw.to ?? '').trim() || from;
  // One line: the reason is shown inside sentences on the public pages.
  const reason = (raw.reason ?? '').replace(/\s+/g, ' ').trim();
  const errors: string[] = [];

  if (!isIsoDate(from)) errors.push('Choose the day the academy is closed.');
  else if (from < today) errors.push('That day has already passed. Choose today or a later day.');
  if (from && to !== from && !isIsoDate(to)) errors.push('The last day is not a real date.');
  if (isIsoDate(from) && isIsoDate(to)) {
    if (to < from) errors.push('The last day must be on or after the first day.');
    else if (addDays(from, CLOSED_RANGE_MAX_DAYS - 1) < to) {
      errors.push(`Close at most ${CLOSED_RANGE_MAX_DAYS} days at a time.`);
    }
  }
  if (reason.length > CLOSED_REASON_MAX) errors.push(`Keep the reason to ${CLOSED_REASON_MAX} characters or fewer.`);
  if (errors.length) return { ok: false, errors };

  const dates: string[] = [];
  for (let d = from; d <= to; d = addDays(d, 1)) dates.push(d);
  return { ok: true, dates, reason: reason || null };
}
