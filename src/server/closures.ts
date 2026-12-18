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

/** One closed academy-local day. */
export interface ClosedDay {
  date: string; // 'YYYY-MM-DD', academy local (America/New_York)
  reason: string | null; // short, e.g. "Christmas Day"
}

/** Longest reason staff may give, in characters. */
export const CLOSED_REASON_MAX = 60;
/** Most days one "close a range" request may add, so a typo cannot close a year. */
export const CLOSED_RANGE_MAX_DAYS = 31;

let known: readonly ClosedDay[] = [];

/** The closed days content.ts last read. Empty with no database. */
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
