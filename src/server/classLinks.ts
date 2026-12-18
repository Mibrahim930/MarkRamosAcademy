// Links from a weekly class to booking it. The timetable (ScheduleTable), the
// program pages' "Class times" box and the program heroes all send visitors
// to /free-week/ with the same two parameters, which the booking form reads
// to preselect its steps:
//
//   who   'adult' or 'child' (the free-week form's step 1)
//   slot  'YYYY-MM-DDTHH:MM', the value of one of the form's class radios
//
// A weekly class ("Thursday 6:30pm") is linked to its NEXT bookable date,
// worked out by upcomingSlots, so the lead time and the two-week window are
// the same rules the form and /api/book apply (a closed day is skipped, so
// the link books the next open week). The link carries no trust: the
// server checks the slot again when the form is sent, and the form falls back
// to its class list when a slot has gone (a page left open past class time).
import type { ProgramSlug } from '../data/programs';
import { cta } from '../data/site';
import { slotValue, whoForProgram } from '../lib/booking-rules';
import { dayNames, type ClassSlot } from '../data/schedule';
import type { ClosedDay } from './closures';
import { upcomingSlots } from './slots';
import { academyParts, addDays, weekdayOf } from './time';
import type { Slot } from './types';

/** /free-week/ with "who" preselected: the program pages' main button. */
export const freeWeekHrefFor = (program: ProgramSlug) => `${cta.freeWeekHref}?who=${whoForProgram(program)}`;

/** The booking link for one bookable date of a class (the same values the form's radios carry). */
export const slotHref = (s: Pick<Slot, 'program' | 'date' | 'start'>) =>
  `${cta.freeWeekHref}?who=${whoForProgram(s.program)}&slot=${slotValue(s)}`;

export interface ClassBooking {
  href: string;
  /** The date booked, 'YYYY-MM-DD' in academy time; null when every date is closed (see classBookings). */
  date: string | null;
  /** "Thursday, December 17": which week's class the link books, for screen
   *  readers (the timetable itself only shows weekdays). */
  when: string;
}

const shortDate = new Intl.DateTimeFormat('en-US', { timeZone: 'UTC', month: 'long', day: 'numeric' });
const monthDay = (date: string) => shortDate.format(new Date(`${date}T12:00:00Z`));

/**
 * Returns a lookup from a weekly class to its booking link, or undefined for
 * a class a newcomer cannot book (trial: false, such as the members' open
 * mat). Build it once per page; the lookup is cheap. `closed` defaults to
 * the closed days last read (see upcomingSlots).
 */
export function classBookings(classes: ClassSlot[], now: Date = new Date(), closed?: Iterable<ClosedDay>) {
  const next = new Map<string, ClassBooking>();
  for (const s of upcomingSlots(classes, now, { closed })) {
    const key = `${weekdayOf(s.date)}|${s.start}|${s.name}`;
    if (next.has(key)) continue; // slots come soonest first
    next.set(key, {
      href: slotHref(s),
      date: s.date,
      when: `${dayNames[weekdayOf(s.date)]}, ${monthDay(s.date)}`,
    });
  }
  // A class whose every date in the window falls on a closed day (Christmas
  // Eve and New Year's Eve are both Thursdays in 2026) still links to the
  // form, without a date, rather than reading "not in the free week".
  for (const s of upcomingSlots(classes, now, { closed: [] })) {
    const key = `${weekdayOf(s.date)}|${s.start}|${s.name}`;
    if (next.has(key)) continue;
    next.set(key, { href: freeWeekHrefFor(s.program), date: null, when: 'a day the academy is open' });
  }
  return (c: Pick<ClassSlot, 'day' | 'start' | 'name' | 'trial'>): ClassBooking | undefined =>
    c.trial ? next.get(`${c.day}|${c.start}|${c.name}`) : undefined;
}

/**
 * "Today", "Tomorrow" or "Sat, Dec 12" for a bookable date, relative to now in
 * academy time. For lists of upcoming classes.
 */
export function relativeDay(date: string, now: Date = new Date()): string {
  const today = academyParts(now).date;
  if (date === today) return 'Today';
  if (date === addDays(today, 1)) return 'Tomorrow';
  return new Intl.DateTimeFormat('en-US', { timeZone: 'UTC', weekday: 'short', month: 'short', day: 'numeric' }).format(
    new Date(`${date}T12:00:00Z`),
  );
}
