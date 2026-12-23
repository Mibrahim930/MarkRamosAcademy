import type { ProgramSlug } from './programs';
import type { CoachSlug } from './coaches';
import type { Style } from '../lib/contracts';

// The academy's timetable as posted on its Instagram in June 2026 (the
// update that moved the Tuesday and Wednesday evening classes to 7:00-8:30pm),
// with the Saturday class at 10:00-11:30am (owner, 2026-12-15: "The saturday
// class is from 10am -11:30am"; it was 11:30am-1pm).
// Staff can change it in the admin area; this is the built-in starting point.
export const defaultScheduleIsSample = false;

export const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] as const;
export type Day = (typeof days)[number];

export const dayNames: Record<Day, string> = {
  Mon: 'Monday',
  Tue: 'Tuesday',
  Wed: 'Wednesday',
  Thu: 'Thursday',
  Fri: 'Friday',
  Sat: 'Saturday',
  Sun: 'Sunday',
};

export interface ClassSlot {
  day: Day;
  start: string; // 24-hour "HH:MM"
  end: string;
  name: string;
  program: ProgramSlug;
  style: Style;
  trial: boolean; // can a new student book this class for their free week?
  /**
   * Who teaches it, when it differs from the academy's standing arrangement.
   * Usually left out: coachFor() in coaches.ts works it out. The admin
   * schedule editor does not keep this field, so never rely on it alone.
   */
  coach?: CoachSlug;
}

/**
 * Days with no regular classes that are set here, in the website, as well as
 * the ones staff enter on /admin/closed/. Nobody can book a class on them.
 * Owner, 2026-12-22: no class December 24 and 25; January 1 is an open mat,
 * time to come. Past days are ignored and can be deleted.
 */
export const builtInClosedDays: { date: string; reason: string }[] = [
  { date: '2026-12-24', reason: 'Christmas Eve' },
  { date: '2026-12-25', reason: 'Christmas Day' },
  { date: '2027-01-01', reason: 'Open mat only, time TBD' },
];

export const defaultClasses: ClassSlot[] = [
  { day: 'Mon', start: '16:30', end: '17:30', name: 'Kids Class', program: 'kids', style: 'Gi', trial: true },
  { day: 'Mon', start: '18:30', end: '19:30', name: 'No-Gi (All Levels)', program: 'no-gi', style: 'No-Gi', trial: true },

  { day: 'Tue', start: '09:30', end: '10:30', name: 'BJJ (All Levels)', program: 'adults', style: 'Gi', trial: true },
  { day: 'Tue', start: '16:30', end: '17:30', name: 'Kids Class', program: 'kids', style: 'Gi', trial: true },
  { day: 'Tue', start: '19:00', end: '20:30', name: 'BJJ (All Levels)', program: 'adults', style: 'Gi', trial: true },

  { day: 'Wed', start: '16:30', end: '17:30', name: 'Kids Class', program: 'kids', style: 'Gi', trial: true },
  { day: 'Wed', start: '19:00', end: '20:30', name: 'No-Gi (All Levels)', program: 'no-gi', style: 'No-Gi', trial: true },

  { day: 'Thu', start: '16:30', end: '17:30', name: 'Kids Class', program: 'kids', style: 'Gi', trial: true },
  { day: 'Thu', start: '18:30', end: '19:30', name: 'BJJ (All Levels)', program: 'adults', style: 'Gi', trial: true },

  { day: 'Fri', start: '09:30', end: '10:30', name: 'No-Gi (All Levels)', program: 'no-gi', style: 'No-Gi', trial: true },
  { day: 'Fri', start: '18:30', end: '19:30', name: 'No-Gi (All Levels)', program: 'no-gi', style: 'No-Gi', trial: true },

  { day: 'Sat', start: '10:00', end: '11:30', name: 'BJJ (All Levels)', program: 'adults', style: 'Gi', trial: true },

  { day: 'Sun', start: '11:00', end: '12:30', name: 'Open Mat', program: 'adults', style: 'No-Gi', trial: true },
];

/** "18:30" -> "6:30pm", "12:00" -> "12pm". */
export function formatTime(hhmm: string): string {
  const [h, m] = hhmm.split(':').map(Number);
  const suffix = h >= 12 ? 'pm' : 'am';
  const hour = h % 12 === 0 ? 12 : h % 12;
  return m === 0 ? `${hour}${suffix}` : `${hour}:${String(m).padStart(2, '0')}${suffix}`;
}

/**
 * A class's time range, written the same way everywhere:
 *   'dash'    (default) "6:30pm – 7:30pm"  tables, cards, timetables
 *   'compact'           "6:30–7:30pm"      tight lists such as class times per day;
 *                                           drops the first am/pm when both ends share it
 *   'words'             "6:30pm to 7:30pm" sentences, emails, calendar text
 */
export function formatTimeRange(start: string, end: string, style: 'dash' | 'compact' | 'words' = 'dash'): string {
  const a = formatTime(start);
  const b = formatTime(end);
  if (style === 'words') return `${a} to ${b}`;
  if (style === 'compact') {
    const same = a.slice(-2) === b.slice(-2);
    return `${same ? a.slice(0, -2) : a}–${b}`;
  }
  return `${a} – ${b}`;
}

export const classesOn = (classes: ClassSlot[], day: Day) =>
  classes.filter((c) => c.day === day).sort((a, b) => a.start.localeCompare(b.start));

const minutes = (hhmm: string) => {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
};

/** One stretch of the day when classes run back to back. */
export interface ClassBlock {
  opens: string; // "HH:MM"
  closes: string;
}

/**
 * Classes closer together than this are one block: the academy stays open
 * between them (kids at 4:30, adults at 6:30 on a Monday). A longer gap, like
 * Tuesday's 10:30am to 4:30pm, splits the day so nobody reads it as open.
 */
export const BLOCK_GAP_MINUTES = 60;

/** A day's classes merged into blocks, earliest first. */
export function blocksFrom(list: ClassSlot[], gap = BLOCK_GAP_MINUTES): ClassBlock[] {
  const blocks: ClassBlock[] = [];
  for (const c of [...list].sort((a, b) => a.start.localeCompare(b.start))) {
    const last = blocks.at(-1);
    if (last && minutes(c.start) - minutes(last.closes) <= gap) {
      if (c.end > last.closes) last.closes = c.end;
    } else {
      blocks.push({ opens: c.start, closes: c.end });
    }
  }
  return blocks;
}

/**
 * When the academy is open, worked out from the timetable, for the footer,
 * the contact page and the search-engine business data. This is the only
 * source of opening hours: there is no separate hours list to keep in step.
 *
 * Each day has `blocks`: the true hours, split around long gaps.
 */
export const hoursFrom = (classes: ClassSlot[], gap = BLOCK_GAP_MINUTES) =>
  days.map((day) => {
    const blocks = blocksFrom(classesOn(classes, day), gap);
    return { day, blocks };
  });

export type DayHours = ReturnType<typeof hoursFrom>[number];

/**
 * schema.org openingHoursSpecification for the business JSON-LD: one entry
 * per block, so search engines never show the academy as open between the
 * morning and evening classes. (Several entries for one day are allowed.)
 */
export const openingHoursSpecification = (classes: ClassSlot[]) =>
  hoursFrom(classes).flatMap((h) =>
    h.blocks.map((b) => ({
      '@type': 'OpeningHoursSpecification',
      dayOfWeek: dayNames[h.day],
      opens: b.opens,
      closes: b.closes,
    })),
  );
