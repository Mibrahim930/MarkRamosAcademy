// The shapes of the staff-editable content, as zod schemas. One definition
// serves two jobs: the admin forms validate what staff type
// (src/pages/admin/schedule.astro, announcement.astro), and content.ts checks
// what it reads back from the database, so a hand-edited or out-of-date row
// can never reach the pages.
import { z } from 'zod';
import { programs } from '../data/programs';
import { days, type ClassSlot } from '../data/schedule';
import { STYLES } from '../lib/contracts';
import type { Announcement } from './types';

const HHMM = /^([01]\d|2[0-3]):[0-5]\d$/;
const programSlugs = programs.map((p) => p.slug) as [ClassSlot['program'], ...ClassSlot['program'][]];

/** One class in the timetable. The messages are written for staff. */
export const ClassInput = z
  .object({
    day: z.enum(days, { error: 'Choose a day.' }),
    start: z.string().regex(HHMM, 'Enter a start time.'),
    end: z.string().regex(HHMM, 'Enter an end time.'),
    name: z
      .string()
      .trim()
      .min(1, 'Enter a class name.')
      .max(60, 'Keep the class name to 60 characters or fewer.'),
    program: z.enum(programSlugs, { error: 'Choose a program.' }),
    style: z.enum(STYLES, { error: 'Choose a style.' }),
    trial: z.boolean(),
  })
  .refine((c) => c.end > c.start, {
    message: 'The end time must be after the start time.',
    path: ['end'],
    // Check the times even when another field (say, the name) is invalid,
    // so every problem is reported at once.
    when: ({ value }) => {
      const v = value as { start?: unknown; end?: unknown };
      return typeof v.start === 'string' && typeof v.end === 'string' && HHMM.test(v.start) && HHMM.test(v.end);
    },
  });

/** The stored timetable: the content table's "schedule" row. */
export const ScheduleContent = z.object({
  classes: z.array(ClassInput),
  isSample: z.boolean(),
});
export type ScheduleContent = { classes: ClassSlot[]; isSample: boolean };

/** Longest announcement bar message, in characters. */
export const ANNOUNCEMENT_MAX = 140;

/** A link the announcement bar may point at: a page on this site, or any https address. */
export const isAllowedLink = (value: string) => {
  if (value.startsWith('/')) return !value.startsWith('//') && !value.includes('\\') && !/\s/.test(value);
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && Boolean(url.hostname);
  } catch {
    return false;
  }
};

/** The announcement form as staff fill it in (an empty link means none). */
export const AnnouncementInput = z
  .object({
    enabled: z.boolean(),
    text: z.string().trim().max(ANNOUNCEMENT_MAX, `Keep the message to ${ANNOUNCEMENT_MAX} characters or fewer.`),
    href: z
      .string()
      .trim()
      .max(500, 'That link is too long.')
      .refine((v) => v === '' || isAllowedLink(v), {
        message: 'The link must start with / (a page on this website) or https://.',
      }),
  })
  .refine((a) => !a.enabled || a.text.length > 0, {
    message: 'Write a message before switching the bar on.',
    path: ['text'],
  });

/** The stored announcement: the content table's "announcement" row. */
export const AnnouncementContent: z.ZodType<Announcement> = z.object({
  enabled: z.boolean(),
  text: z.string().max(ANNOUNCEMENT_MAX),
  href: z.string().max(500).refine(isAllowedLink).nullable(),
});
