import type { ProgramSlug } from './programs';

// The academy's timetable as posted on its Instagram in June 2026 (the
// update that moved the Tuesday and Wednesday evening classes to 7:00-8:30pm).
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
  style: 'Gi' | 'No-Gi' | 'Judo';
  trial: boolean; // can a new student book this class for their free week?
}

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

  { day: 'Sat', start: '11:30', end: '13:00', name: 'BJJ (All Levels)', program: 'adults', style: 'Gi', trial: true },

  { day: 'Sun', start: '11:00', end: '12:30', name: 'Open Mat', program: 'adults', style: 'No-Gi', trial: false },
];

export function formatTime(hhmm: string): string {
  const [h, m] = hhmm.split(':').map(Number);
  const suffix = h >= 12 ? 'pm' : 'am';
  const hour = h % 12 === 0 ? 12 : h % 12;
  return m === 0 ? `${hour}${suffix}` : `${hour}:${String(m).padStart(2, '0')}${suffix}`;
}

export const classesOn = (classes: ClassSlot[], day: Day) =>
  classes.filter((c) => c.day === day).sort((a, b) => a.start.localeCompare(b.start));

// Opening hours derived from a timetable, for the footer, contact page
// and search-engine business data.
export const hoursFrom = (classes: ClassSlot[]) =>
  days.map((day) => {
    const list = classesOn(classes, day);
    return {
      day,
      opens: list[0]?.start ?? null,
      closes: list.length ? list.map((c) => c.end).sort().at(-1)! : null,
    };
  });
