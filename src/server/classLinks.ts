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
// the same rules the form and /api/book apply. The link carries no trust: the
// server checks the slot again when the form is sent, and the form falls back
// to its class list when a slot has gone (a page left open past class time).
import type { ProgramSlug } from '../data/programs';
import { cta } from '../data/site';
import { dayNames, type ClassSlot } from '../data/schedule';
import { upcomingSlots } from './slots';
import { academyParts, addDays, weekdayOf } from './time';
import type { Slot } from './types';

/** The free-week form's "who" answer for a program. */
export const whoFor = (program: ProgramSlug) => (program === 'kids' ? 'child' : 'adult');

/** /free-week/ with "who" preselected: the program pages' main button. */
export const freeWeekHrefFor = (program: ProgramSlug) => `${cta.freeWeekHref}?who=${whoFor(program)}`;

/** The booking link for one bookable date of a class. */
export const slotHref = (s: Pick<Slot, 'program' | 'date' | 'start'>) =>
  `${cta.freeWeekHref}?who=${whoFor(s.program)}&slot=${s.date}T${s.start}`;

export interface ClassBooking {
  href: string;
  /** The date booked, 'YYYY-MM-DD' in academy time. */
  date: string;
  /** "Thursday, December 17": which week's class the link books, for screen
   *  readers (the timetable itself only shows weekdays). */
  when: string;
}

const shortDate = new Intl.DateTimeFormat('en-US', { timeZone: 'UTC', month: 'long', day: 'numeric' });
const monthDay = (date: string) => shortDate.format(new Date(`${date}T12:00:00Z`));

/**
 * Returns a lookup from a weekly class to its booking link, or undefined for
 * a class a newcomer cannot book (trial: false, such as the members' open
 * mat). Build it once per page; the lookup is cheap.
 */
export function classBookings(classes: ClassSlot[], now: Date = new Date()) {
  const next = new Map<string, ClassBooking>();
  for (const s of upcomingSlots(classes, now)) {
    const key = `${weekdayOf(s.date)}|${s.start}|${s.name}`;
    if (next.has(key)) continue; // slots come soonest first
    next.set(key, {
      href: slotHref(s),
      date: s.date,
      when: `${dayNames[weekdayOf(s.date)]}, ${monthDay(s.date)}`,
    });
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
