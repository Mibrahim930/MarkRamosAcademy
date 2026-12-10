// The coaches: who they are, what they hold, what they teach. Every fact
// about a coach lives in this file, including the sentences other files use
// to describe Mark's record (headCoachCopy below), so a correction is one
// edit here.
//
// Confirmed by the academy: Mark is a 4-stripe black belt and teaches the
// adult classes; Katherina Conti is a brown belt and teaches the kids classes;
// Darwin is a purple belt and teaches the morning classes (HANDOFF section 2).
// Darwin's bio is the owner's own description (owner answers, 2026-12-10),
// and the owner asked for no list of his results, so his `honors` stays empty.
// Not yet confirmed (HANDOFF section 6): several of Mark's titles, his Judo
// black belt and the bios' background details. Their wording stays exactly as
// it is until the owner confirms it.
// TODO: confirm the academy's team affiliation.
import type { PhotoId } from './photos';
import type { ProgramSlug } from './programs';
import type { ClassSlot, Day } from './schedule';

export type CoachSlug = 'mark-ramos' | 'katherina-conti' | 'darwin';
export type Belt = 'black' | 'brown' | 'purple' | 'none';

export interface Coach {
  /** Stable id: the coach's anchor on /coaches/ (#mark-ramos) and the ?coach= filter value. */
  slug: CoachSlug;
  name: string;
  /** For short labels: "with Katherina", "See Darwin's classes". */
  firstName: string;
  title: string;
  role: string;
  /** 'none' hides the belt until the rank is confirmed. */
  belt: Belt;
  /** Stripes on the rank bar (0 to 4 on colored belts, degrees on a black belt). */
  stripes: number;
  /** The rank as one line under the belt, e.g. "Brown belt". */
  rankLine: string;
  bio: string[];
  honors: string[];
  /** @deprecated Old spelling of `honors`; same array. */
  honours: string[];
  /** Programs this coach teaches, lead coach of a program listed first in `coaches`. */
  teaches: ProgramSlug[];
  photo: PhotoId;
  /** The head coach's four headline figures (home page stat strip). */
  headline?: { figure: string; label: string }[];
}

/** "black belt", "brown belt", ... for sentences. */
export const beltName: Record<Belt, string> = {
  black: 'black belt',
  brown: 'brown belt',
  purple: 'purple belt',
  none: '',
};

type CoachData = Omit<Coach, 'honours'>;
const withAliases = (c: CoachData): Coach => ({ ...c, honours: c.honors });

export const coaches: Coach[] = (
  [
    {
      slug: 'mark-ramos',
      name: 'Mark Ramos',
      firstName: 'Mark',
      title: 'Professor',
      role: 'Head Instructor and Founder',
      belt: 'black',
      stripes: 4,
      rankLine: '4-stripe black belt in Jiu-Jitsu · Black belt in Judo',
      bio: [
        'Born and raised in New Jersey, Mark Ramos holds black belts in both Brazilian Jiu-Jitsu and Judo under Edson Carvalho. He earned his jiu-jitsu black belt in 2011, opened the academy the following January, and today wears four stripes on that belt.',
        'He built his name in no-gi competition, winning world titles on the way up through the colored belts and earning his place at ADCC through the North American Trials. He teaches the way he trained: details first, then pressure.',
        'Mark teaches the adult classes himself, gi and no-gi, so every adult student learns directly from the head instructor.',
      ],
      // As listed on the academy's previous website; see HANDOFF section 6.
      honors: [
        '2x No-Gi World Champion',
        '2x Pan American Champion',
        '2x ADCC North American Trials Champion',
        'American Nationals Champion',
        '4x Pan No-Gi silver medalist',
        'ADCC veteran',
      ],
      headline: [
        { figure: '2x', label: 'No-Gi World Champion' },
        { figure: '2x', label: 'Pan American Champion' },
        { figure: '2x', label: 'ADCC Trials Champion' },
      ],
      teaches: ['adults', 'no-gi', 'judo', 'competition'],
      photo: 'coach-mark-ramos',
    },
    {
      slug: 'katherina-conti',
      name: 'Katherina Conti',
      firstName: 'Katherina',
      // Owner to confirm whether a brown belt is titled Professor or Coach.
      title: 'Professor',
      role: 'Kids Classes',
      belt: 'brown',
      stripes: 0,
      rankLine: 'Brown belt',
      bio: [
        'Katherina is a brown belt who began training in 2009 and came up through the same Carvalho lineage as the academy. She teaches the kids classes, where she is known for patience, high standards and classes kids ask to come back to.',
      ],
      honors: [],
      teaches: ['kids'],
      photo: 'coach-katherina-conti',
    },
    {
      // No surname given by the owner, so the site uses his first name only.
      slug: 'darwin',
      name: 'Darwin',
      firstName: 'Darwin',
      title: 'Coach',
      role: 'Morning Classes',
      belt: 'purple',
      stripes: 0,
      rankLine: 'Purple belt',
      // The owner's words, nothing added: no placements, years or titles.
      bio: [
        'Darwin is a very active competitor, winning at some of the biggest tournaments in the world, such as IBJJF Worlds, the ADCC Trials and the Pans, as well as local tournaments.',
      ],
      // The owner asked for no list of results (2026-12-10). Empty renders
      // nothing on /coaches/ and leaves him out of the chat's honours line.
      honors: [],
      teaches: ['adults', 'no-gi'],
      photo: 'coach-darwin',
    },
  ] satisfies CoachData[]
).map(withAliases);

export const getCoach = (slug: string) => coaches.find((c) => c.slug === slug);
export const headCoach = getCoach('mark-ramos')!;

/** Where a coach's section is on /coaches/. */
export const coachHref = (slug: CoachSlug) => `/coaches/#${slug}`;
/** The timetable filtered to one coach's classes. */
export const coachScheduleHref = (slug: CoachSlug) => `/schedule/?coach=${slug}`;

/** Coaches who teach a program, lead coach first ("Taught by" on program pages). */
export const coachesFor = (program: ProgramSlug) => coaches.filter((c) => c.teaches.includes(program));

const weekdays: readonly Day[] = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'];

/**
 * Who teaches a class. A class can name its coach (ClassSlot.coach);
 * otherwise the academy's standing arrangement applies: Katherina teaches
 * the kids classes, Darwin the weekday morning classes, Mark every other
 * adult class. Classes closed to free-week visitors (Sunday Open Mat) have no
 * set coach, so this returns undefined for them.
 * Owner to confirm (HANDOFF open item 8): does Mark also teach mornings,
 * and who runs the Open Mat?
 */
export function coachFor(c: Pick<ClassSlot, 'day' | 'start' | 'program' | 'trial' | 'coach'>): Coach | undefined {
  if (c.coach) return getCoach(c.coach);
  if (c.program === 'kids') return getCoach('katherina-conti');
  if (!c.trial) return undefined;
  if (weekdays.includes(c.day) && c.start < '12:00') return getCoach('darwin');
  return headCoach;
}

/** A coach's classes from a timetable, Monday first, then by start time. */
export const classesTaughtBy = <T extends ClassSlot>(classes: T[], slug: CoachSlug): T[] => {
  const order: Day[] = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  return classes
    .filter((c) => coachFor(c)?.slug === slug)
    .sort((a, b) => order.indexOf(a.day) - order.indexOf(b.day) || a.start.localeCompare(b.start));
};

/**
 * Every sentence outside this file that describes Mark's record, kept here so
 * the planned correction (HANDOFF section 6: "World Champion" reads as a
 * black-belt title, "2x Pan American Champion" should be "Pan Champion and
 * Pan No-Gi Champion", no winning-record language) is made in one place.
 * Wording is unchanged from before and awaits the owner's confirmation.
 * Used by: site.ts (tagline, description), programs.ts (intros), lineage.ts
 * (Mark's story), and the /coaches/ meta description.
 * Also check: honors, bio and headline above, and the home hero headline,
 * which highlights words of `tagline` in its own markup.
 */
export const headCoachCopy = {
  tagline: 'Train with a World Champion',
  siteDescription:
    'Brazilian Jiu-Jitsu, No-Gi and Judo for adults and kids in Lodi, New Jersey, taught by black belt and No-Gi World Champion Mark Ramos. Your first week is free.',
  coachesPageDescription:
    'Meet Professor Mark Ramos, Jiu-Jitsu and Judo black belt and 2x No-Gi World Champion, and the coaching team at Mark Ramos Academy in Lodi, NJ.',
  adultsIntro:
    'Learn Brazilian Jiu-Jitsu in the gi from a black belt who has won at the highest level. Classes are structured so a first-day student and a ten-year veteran both leave better than they came in.',
  noGiIntro:
    'No-gi is Mark Ramos’s home turf: two No-Gi World Championship titles and two ADCC North American Trials wins. This is where that knowledge gets passed on.',
  judoIntro:
    'Every match starts standing. Mark Ramos holds a black belt in Judo as well as Jiu-Jitsu, and the academy treats takedowns as a skill to be trained, not avoided.',
  competitionIntro:
    'Train for tournaments under a coach who has stood on the podium at Worlds, Pans and the ADCC Trials.',
  lineageStory:
    'Born and raised in New Jersey. A No-Gi World Champion on his way up through the belts, an ADCC veteran, and the founder of the academy in 2012. He teaches the adult classes in Lodi himself.',
} as const;
