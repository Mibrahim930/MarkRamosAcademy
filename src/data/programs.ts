// The programs, in the order the site lists them. Sentences about Mark's
// record come from headCoachCopy in coaches.ts so they can be corrected in
// one place; who teaches each program is coaches.ts `teaches` (coachesFor).
import { headCoachCopy } from './coaches';
import type { PhotoId } from './photos';

export type ProgramSlug = 'adults' | 'kids' | 'no-gi' | 'judo' | 'competition';

export interface Program {
  slug: ProgramSlug;
  name: string;
  short: string;
  /** Who it is for, as one short line (eyebrow on /programs/ and the program page). */
  audience: string;
  intro: string;
  body: string[];
  learn: string[];
  /** Program-specific gear. General first-visit advice is in firstVisit.ts. */
  bring: string;
  photo: PhotoId;
}

export const programs: Program[] = [
  {
    slug: 'adults',
    name: 'Adult Gi BJJ',
    short: 'Gi classes for every level, from first day to black belt.',
    audience: 'Ages 14 and up. No experience needed.',
    intro: headCoachCopy.adultsIntro,
    body: [
      'Every class follows the same rhythm: a warm-up built from real jiu-jitsu movement, a technique taught in detail, drilling with a partner, and live training matched to your level.',
      'You do not need to be in shape to start. Training is how you get in shape. Coaches pair new students with experienced partners who know how to look after a beginner.',
    ],
    learn: [
      'Escapes and survival from bad positions',
      'Guard, sweeps and passing',
      'Takedowns drawn from Judo and wrestling',
      'Submissions and how to defend them',
    ],
    bring: 'Athletic clothes and water for your first class. A gi comes later.',
    photo: 'team-gi',
  },
  {
    slug: 'kids',
    name: 'Kids Class',
    short: 'Confidence, discipline and real self-defense, taught through play.',
    // No age range: the owner is not sure of it (2026-12-10), so the site
    // states none. The coach credit that used to be here comes from
    // coachesFor('kids').
    audience: 'For kids. No experience needed.',
    intro:
      'Kids learn to move, to listen, and to stay calm under pressure. They also learn jiu-jitsu that works, in a room where effort earns respect.',
    body: [
      'Classes mix games that build balance and coordination with technique taught in small, clear steps. Children practice with partners their own size and are never pushed into anything they are not ready for.',
      'Parents are welcome to watch. Stripes and belts are earned through attendance, attitude and skill, so every promotion means something.',
    ],
    learn: [
      'How to fall, roll and move safely',
      'Controlling a situation without striking',
      'Focus, patience and respect for training partners',
      'Standing up to bullying with confidence',
    ],
    bring: 'Comfortable clothes without zips or buttons, and a water bottle.',
    photo: 'kids-medals',
  },
  {
    slug: 'no-gi',
    name: 'No-Gi BJJ',
    short: 'Fast-paced submission grappling without the kimono.',
    audience: 'Ages 14 and up. Open to all levels.',
    intro: headCoachCopy.noGiIntro,
    body: [
      'Without sleeves and collars to hold, everything is quicker. You will learn to control with underhooks, head position and pressure, and to finish from anywhere.',
      'No-gi pairs naturally with gi training. Most students do both, and each one makes the other better.',
    ],
    learn: [
      'Wrestling-based takedowns and front headlock attacks',
      'Leg locks and their defenses',
      'Back attacks and chokes',
      'Scrambling and positional control',
    ],
    bring: 'A rash guard or fitted T-shirt and shorts without pockets.',
    photo: 'team-nogi',
  },
  {
    slug: 'judo',
    name: 'Judo & Wrestling',
    short: 'Learn takedowns from a Judo black belt with a wrestling background.',
    audience: 'Open to adults and teens.',
    intro: headCoachCopy.judoIntro,
    body: [
      'You will learn to break balance, enter cleanly and land in a dominant position, along with the breakfalls that keep you safe while you learn.',
      'Judo brings throws and grip fighting; wrestling adds shots, sprawls and the top pressure that keeps an opponent down. Together they give jiu-jitsu students something most academies never offer: the confidence to start on the feet.',
    ],
    learn: [
      'Breakfalls and safe landing',
      'Grip fighting and off-balancing',
      'Core throws and foot sweeps',
      'Wrestling shots and sprawls',
      'Linking takedowns to ground control',
    ],
    bring: 'A gi is needed for Judo, not for wrestling. Ask about a loaner gi for your free week.',
    photo: 'mats',
  },
  {
    slug: 'competition',
    name: 'Competition Training',
    short: 'Hard rounds and match strategy for students who want to compete.',
    audience: 'For experienced students, by coach approval.',
    intro: headCoachCopy.competitionIntro,
    body: [
      'Competition sessions are built around timed rounds, specific-position sparring and the details that decide close matches: grips, pace, points and the clock.',
      'Competing is never required. For those who want it, the academy travels and corners together.',
    ],
    learn: [
      'Match strategy and scoring',
      'Conditioning through live rounds',
      'Opening exchanges and takedowns',
      'Preparing and making weight sensibly',
    ],
    bring: 'Gi and no-gi gear, mouthguard, and a full water bottle.',
    photo: 'competition-gold',
  },
];

export const programSlugs = programs.map((p) => p.slug);
export const getProgram = (slug: string) => programs.find((p) => p.slug === slug);
