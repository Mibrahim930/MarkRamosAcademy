// The free-week booking form as it appears inside the chat widget. The server,
// not the model and not the browser, decides which classes can be offered:
// this module turns the live timetable into the list the in-chat form shows,
// checks the model's suggested prefill against it, and writes the short list
// of open classes the model reads so it can turn "Thursday evening" into a
// real date. Bookings themselves still go only through POST /api/book.
import { z } from 'zod';
import { formatTime, formatTimeRange } from '../data/schedule';
import { classLabel, suitsAudience } from '../lib/booking-rules';
import { WHO } from '../lib/contracts';
import { closedLabel, knownClosures, type ClosedDay } from './closures';
import { config } from './config';
import { getClosedDays, getSchedule } from './content';
import { hasDb } from './db';
import { BOOKING_DAYS, upcomingSlots } from './slots';
import { academyParts, addDays, formatDateLong, weekdayOf } from './time';
import { turnstileEnabled } from './turnstile';
import type { Slot, Who } from './types';

/** One bookable class as the in-chat form shows it. Nothing here is not already on /free-week/. */
export interface FormSlot {
  date: string; // 'YYYY-MM-DD'
  start: string; // 'HH:MM'
  end: string;
  name: string;
  program: string;
  /** "Today, Wednesday, December 9", as on /free-week/. */
  day: string;
  /** "6:30pm to 7:30pm". */
  time: string;
  /** "BJJ (All Levels) · Gi": the name, plus the style when the name does not say it. */
  label: string;
}

export interface FormPrefill {
  who?: Who;
  slot?: { date: string; start: string; name: string };
}

/** What the widget needs to draw the form: sent as the chat's "form" event and by GET /api/slots. */
export interface FormPayload {
  slots: FormSlot[];
  prefill: FormPrefill;
  turnstileSiteKey?: string;
  /** Server time the form was issued, sent back to /api/book as renderedAt for its minimum fill time. */
  renderedAt: number;
}

/** Open trial classes for the next two weeks, closed days left out, or none when online booking cannot work. */
export async function openSlots(now: Date = new Date()): Promise<Slot[]> {
  if (!hasDb()) return [];
  const [{ classes }, closed] = await Promise.all([getSchedule(), getClosedDays()]);
  return upcomingSlots(classes, now, { closed });
}

function toFormSlots(slots: Slot[], now: Date): FormSlot[] {
  const today = academyParts(now).date;
  const tomorrow = addDays(today, 1);
  return slots.map((s) => {
    const label = formatDateLong(s.date);
    return {
      date: s.date,
      start: s.start,
      end: s.end,
      name: s.name,
      program: s.program,
      day: s.date === today ? `Today, ${label}` : s.date === tomorrow ? `Tomorrow, ${label}` : label,
      time: formatTimeRange(s.start, s.end, 'words'),
      label: classLabel(s),
    };
  });
}

// What the model may pass to show_booking_form. Every field is optional and
// read on its own, so one malformed value drops only that value.
const whoSchema = z.enum(WHO);
const dateSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const startSchema = z.string().regex(/^\d{1,2}:\d{2}$/);
const nameSchema = z.string().trim().min(1).max(80);

/**
 * Keep only the part of the model's suggestion that matches a class that can
 * be booked right now for the person training. Anything else is dropped
 * silently: the visitor still gets the form and picks for themselves.
 */
export function validatePrefill(input: unknown, slots: Slot[]): FormPrefill {
  const raw = (input && typeof input === 'object' ? input : {}) as Record<string, unknown>;
  const who = whoSchema.safeParse(raw.who).data;
  const date = dateSchema.safeParse(raw.class_date).data;
  const start = startSchema.safeParse(raw.class_start).data?.padStart(5, '0');
  const name = nameSchema.safeParse(raw.class_name).data?.toLowerCase();

  const prefill: FormPrefill = who ? { who } : {};
  if (!date || !start) return prefill;

  const matches = slots.filter(
    (s) =>
      s.date === date &&
      s.start === start &&
      suitsAudience(s.program, who) &&
      (name === undefined || s.name.toLowerCase() === name),
  );
  // Two classes can start together (a kids class and an adult class); without
  // a name or an audience that settles it, guessing would be worse than asking.
  if (matches.length !== 1) return prefill;
  const slot = matches[0];
  // A kids class means a child is training. Without this the form would open
  // with the class picked and nobody chosen, and choosing "adult" there would
  // silently drop the class the visitor was offered.
  const settled: FormPrefill = slot.program === 'kids' && !who ? { who: 'child' } : prefill;
  return { ...settled, slot: { date: slot.date, start: slot.start, name: slot.name } };
}

export function formPayload(slots: Slot[], prefill: FormPrefill, now: Date = new Date()): FormPayload {
  return {
    slots: toFormSlots(slots, now),
    prefill,
    ...(turnstileEnabled() && config.turnstileSiteKey ? { turnstileSiteKey: config.turnstileSiteKey } : {}),
    renderedAt: now.getTime(),
  };
}

/**
 * The open classes, compact, for the uncached part of the system prompt. The
 * 24-hour start is what the tool takes; the 12-hour form is what the model
 * should say to the visitor.
 */
export function openClassesNote(
  slots: Slot[],
  closed: readonly ClosedDay[] = knownClosures(),
  now: Date = new Date(),
): string {
  const lines = slots.map((s) => {
    const audience = s.program === 'kids' ? 'children only' : 'adults and teens';
    return `${s.date} ${weekdayOf(s.date)} ${s.start} (${formatTime(s.start)}) ${s.name}, ${audience}`;
  });
  const note = `Classes a new student can book as their first class over the next 14 days (date, weekday, 24-hour start, 12-hour start, class, who it is for):\n${lines.join('\n')}`;
  // So "are you open on Christmas Eve?" gets a true answer.
  const today = academyParts(now).date;
  const last = addDays(today, BOOKING_DAYS - 1);
  const shut = closed.filter((c) => c.date >= today && c.date <= last);
  if (!shut.length) return note;
  const shutLines = shut.map((c) => `${c.date} ${weekdayOf(c.date)}: ${closedLabel(c)}`);
  return `${note}\n\nDays the academy is closed, with no classes at all (date, weekday, reason):\n${shutLines.join('\n')}`;
}
