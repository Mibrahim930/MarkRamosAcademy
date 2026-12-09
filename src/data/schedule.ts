import type { ProgramSlug } from './programs';

// SAMPLE TIMETABLE. The academy's published schedule is an image dated
// March 2024, so these classes are placeholders shaped around the opening
// hours shown in public listings. Replace with the owner's real timetable
// and then set `scheduleIsSample` to false.
export const scheduleIsSample = true;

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

export const classes: ClassSlot[] = [
  { day: 'Mon', start: '09:30', end: '10:30', name: 'Morning Jiu-Jitsu', program: 'adults', style: 'Gi', trial: true },
  { day: 'Mon', start: '18:30', end: '19:30', name: 'Adult Jiu-Jitsu', program: 'adults', style: 'Gi', trial: true },

  { day: 'Tue', start: '16:00', end: '16:45', name: 'Kids Jiu-Jitsu', program: 'kids', style: 'Gi', trial: true },
  { day: 'Tue', start: '17:00', end: '18:00', name: 'Youth Jiu-Jitsu', program: 'kids', style: 'Gi', trial: true },
  { day: 'Tue', start: '18:30', end: '19:30', name: 'No-Gi Grappling', program: 'no-gi', style: 'No-Gi', trial: true },
  { day: 'Tue', start: '19:30', end: '21:00', name: 'Competition Training', program: 'competition', style: 'No-Gi', trial: false },

  { day: 'Wed', start: '16:00', end: '16:45', name: 'Kids Jiu-Jitsu', program: 'kids', style: 'Gi', trial: true },
  { day: 'Wed', start: '17:00', end: '18:00', name: 'Youth Jiu-Jitsu', program: 'kids', style: 'Gi', trial: true },
  { day: 'Wed', start: '18:30', end: '19:30', name: 'Adult Jiu-Jitsu', program: 'adults', style: 'Gi', trial: true },
  { day: 'Wed', start: '19:30', end: '20:30', name: 'Judo', program: 'judo', style: 'Judo', trial: true },

  { day: 'Thu', start: '16:00', end: '16:45', name: 'Kids Jiu-Jitsu', program: 'kids', style: 'Gi', trial: true },
  { day: 'Thu', start: '17:00', end: '18:00', name: 'Youth Jiu-Jitsu', program: 'kids', style: 'Gi', trial: true },
  { day: 'Thu', start: '18:30', end: '19:30', name: 'No-Gi Grappling', program: 'no-gi', style: 'No-Gi', trial: true },

  { day: 'Fri', start: '18:00', end: '19:00', name: 'Adult Jiu-Jitsu', program: 'adults', style: 'Gi', trial: true },
  { day: 'Fri', start: '19:00', end: '20:30', name: 'Competition Training', program: 'competition', style: 'Gi', trial: false },

  { day: 'Sat', start: '10:30', end: '11:15', name: 'Kids Jiu-Jitsu', program: 'kids', style: 'Gi', trial: true },
  { day: 'Sat', start: '11:15', end: '12:00', name: 'Adult Jiu-Jitsu', program: 'adults', style: 'Gi', trial: true },
  { day: 'Sat', start: '12:00', end: '13:00', name: 'Open Mat', program: 'adults', style: 'No-Gi', trial: false },

  { day: 'Sun', start: '11:00', end: '12:00', name: 'No-Gi Grappling', program: 'no-gi', style: 'No-Gi', trial: true },
];

export function formatTime(hhmm: string): string {
  const [h, m] = hhmm.split(':').map(Number);
  const suffix = h >= 12 ? 'pm' : 'am';
  const hour = h % 12 === 0 ? 12 : h % 12;
  return m === 0 ? `${hour}${suffix}` : `${hour}:${String(m).padStart(2, '0')}${suffix}`;
}

export const classesOn = (day: Day) =>
  classes.filter((c) => c.day === day).sort((a, b) => a.start.localeCompare(b.start));

// Opening hours derived from the timetable, for the footer, contact page
// and search-engine business data.
export const hours = days.map((day) => {
  const list = classesOn(day);
  return {
    day,
    opens: list[0]?.start ?? null,
    closes: list.length ? list.map((c) => c.end).sort().at(-1)! : null,
  };
});
