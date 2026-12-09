// Bookable free-week class occurrences, derived from the weekly timetable.
// All date arithmetic is in academy time (America/New_York), never the
// server's own zone.
import type { ClassSlot } from '../data/schedule';
import { academyParts, academyToUtc, addDays, isIsoDate, weekdayOf } from './time';
import type { Slot, Who } from './types';

export const BOOKING_DAYS = 14;
/** A class must be at least this far away to be booked. */
export const MIN_LEAD_MINUTES = 60;

export interface SlotOptions {
  /** Limit to classes suitable for this audience. All trial classes when omitted. */
  who?: Who;
}

export function suitsAudience(program: ClassSlot['program'], who: Who | undefined): boolean {
  if (who === 'child') return program === 'kids';
  if (who === 'adult') return program !== 'kids';
  return true;
}

/** Trial classes over the next two weeks, soonest first. */
export function upcomingSlots(classes: ClassSlot[], now: Date = new Date(), opts: SlotOptions = {}): Slot[] {
  const today = academyParts(now).date;
  const earliest = now.getTime() + MIN_LEAD_MINUTES * 60_000;
  const slots: Slot[] = [];

  for (let offset = 0; offset < BOOKING_DAYS; offset++) {
    const date = addDays(today, offset);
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
  const matches = upcomingSlots(classes, opts.now, { who: opts.who }).filter(
    (s) => s.date === date && s.start === start && (opts.name === undefined || s.name === opts.name),
  );
  if (opts.name === undefined && matches.length > 1) return null;
  return matches[0] ?? null;
}
