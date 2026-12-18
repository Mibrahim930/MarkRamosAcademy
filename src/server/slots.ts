// Bookable free-week class occurrences, derived from the weekly timetable.
// All date arithmetic is in academy time (America/New_York), never the
// server's own zone. Days staff have marked closed (closures.ts) are skipped.
import type { ClassSlot } from '../data/schedule';
// The audience rule is the one both booking forms use.
import { suitsAudience } from '../lib/booking-rules';
import { closureMap, knownClosures, type ClosedDay } from './closures';
import { academyParts, academyToUtc, addDays, isIsoDate, weekdayOf } from './time';
import type { Slot, Who } from './types';

export const BOOKING_DAYS = 14;
/** A class must be at least this far away to be booked. */
export const MIN_LEAD_MINUTES = 60;

export interface SlotOptions {
  /** Limit to classes suitable for this audience. All trial classes when omitted. */
  who?: Who;
  /**
   * Days with no classes. When omitted, the closed days content.ts last read
   * (knownClosures), so a caller cannot forget them; pass [] to ignore them.
   */
  closed?: Iterable<ClosedDay>;
}

/** Trial classes over the next two weeks, soonest first. */
export function upcomingSlots(classes: ClassSlot[], now: Date = new Date(), opts: SlotOptions = {}): Slot[] {
  const today = academyParts(now).date;
  const earliest = now.getTime() + MIN_LEAD_MINUTES * 60_000;
  const closed = closureMap(opts.closed ?? knownClosures());
  const slots: Slot[] = [];

  for (let offset = 0; offset < BOOKING_DAYS; offset++) {
    const date = addDays(today, offset);
    if (closed.has(date)) continue;
    const weekday = weekdayOf(date);
    for (const c of classes) {
      if (!c.trial || c.day !== weekday || !suitsAudience(c.program, opts.who)) continue;
      const startsAt = academyToUtc(date, c.start);
      if (startsAt.getTime() < earliest) continue;
      slots.push({ date, start: c.start, end: c.end, name: c.name, program: c.program, style: c.style, startsAt });
    }
  }
  return slots.sort((a, b) => a.startsAt.getTime() - b.startsAt.getTime() || a.name.localeCompare(b.name));
}

/**
 * The slot with this date, start time and class name, among those open to
 * `who`, only if it can be booked right now. Two classes can start at the same
 * time (a kids class and an adult class, say), so the name is what picks one.
 * Without a name (a page cached before the name was sent) a slot is returned
 * only when it is the single match, never a guess.
 */
export function findSlot(
  classes: ClassSlot[],
  date: string,
  start: string,
  opts: SlotOptions & { now?: Date; name?: string } = {},
): Slot | null {
  if (!isIsoDate(date) || !/^\d{2}:\d{2}$/.test(start)) return null;
  const matches = upcomingSlots(classes, opts.now, { who: opts.who, closed: opts.closed }).filter(
    (s) => s.date === date && s.start === start && (opts.name === undefined || s.name === opts.name),
  );
  if (opts.name === undefined && matches.length > 1) return null;
  return matches[0] ?? null;
}

/**
 * The closed days inside the booking window that would otherwise have had a
 * bookable class, soonest first, each with the programs of those classes:
 * what the booking form lists as "Closed" (to the visitors one of those
 * classes would suit) so a visitor looking for December 25 sees why it is
 * missing. A closed Sunday with no free-week classes anyway is left out.
 */
export function closedBookingDays(
  classes: ClassSlot[],
  now: Date = new Date(),
  closed?: Iterable<ClosedDay>,
): (ClosedDay & { programs: string[] })[] {
  const list = [...(closed ?? knownClosures())];
  if (!list.length) return [];
  const programs = new Map<string, Set<string>>();
  for (const s of upcomingSlots(classes, now, { closed: [] })) {
    programs.set(s.date, (programs.get(s.date) ?? new Set()).add(s.program));
  }
  return list
    .filter((c) => programs.has(c.date))
    .map((c) => ({ ...c, programs: [...programs.get(c.date)!].sort() }))
    .sort((a, b) => a.date.localeCompare(b.date));
}
