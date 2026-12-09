export type ProgramSlug = 'adults' | 'kids' | 'no-gi' | 'judo' | 'competition';

export interface Program {
  slug: ProgramSlug;
  name: string;
  short: string;
  audience: string;
  intro: string;
  body: string[];
  learn: string[];
  bring: string;
  photo: string;
}

export const programs: Program[] = [
  {
    slug: 'adults',
    name: 'Adult Jiu-Jitsu',
    short: 'Gi classes for every level, from first day to black belt.',
    audience: 'Ages 14 and up. No experience needed.',
    intro:
      'Learn Brazilian Jiu-Jitsu in the gi from a black belt who has won at the highest level. Classes are structured so a first-day student and a ten-year veteran both leave better than they came in.',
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
    photo: 'Adult gi class drilling',
  },
  {
    slug: 'kids',
    name: 'Kids Jiu-Jitsu',
    short: 'Confidence, discipline and real self-defense, taught through play.',
    audience: 'Youth program led by Professor Katherina Conti.',
    intro:
      'Kids learn to move, to listen, and to stay calm under pressure. They also learn jiu-jitsu that works, in a room where effort earns respect.',
    body: [
      'Classes mix games that build balance and coordination with technique taught in small, clear steps. Children practise with partners their own size and are never pushed into anything they are not ready for.',
      'Parents are welcome to watch. Stripes and belts are earned through attendance, attitude and skill, so every promotion means something.',
    ],
    learn: [
      'How to fall, roll and move safely',
      'Controlling a situation without striking',
      'Focus, patience and respect for training partners',
      'Standing up to bullying with confidence',
    ],
    bring: 'Comfortable clothes without zips or buttons, and a water bottle.',
    photo: 'Kids class on the mats',
  },
  {
    slug: 'no-gi',
    name: 'No-Gi Grappling',
    short: 'Fast, sweat-soaked submission grappling without the kimono.',
    audience: 'Ages 14 and up. Open to all levels.',
    intro:
      'No-gi is Mark Ramos’s home turf: two No-Gi World Championship titles and two ADCC North American Trials wins. This is where that knowledge gets passed on.',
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
    photo: 'No-gi sparring round',
  },
  {
    slug: 'judo',
    name: 'Judo',
    short: 'Throws, trips and takedowns from a Judo black belt.',
    audience: 'Open to adults and teens.',
    intro:
      'Every match starts standing. Mark Ramos holds a black belt in Judo as well as Jiu-Jitsu, and the academy treats takedowns as a skill to be trained, not avoided.',
    body: [
      'You will learn to break balance, enter cleanly and land in a dominant position, along with the breakfalls that keep you safe while you learn.',
      'Judo training gives jiu-jitsu students something most academies never offer: the confidence to start on the feet.',
    ],
    learn: [
      'Breakfalls and safe landing',
      'Grip fighting and off-balancing',
      'Core throws and foot sweeps',
      'Linking takedowns to ground control',
    ],
    bring: 'A gi is needed for Judo. Ask about a loaner for your free week.',
    photo: 'Judo throw practice',
  },
  {
    slug: 'competition',
    name: 'Competition Training',
    short: 'Hard rounds and match strategy for students who want to compete.',
    audience: 'For experienced students, by coach approval.',
    intro:
      'Train for tournaments under a coach who has stood on the podium at Worlds, Pans and the ADCC Trials.',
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
    photo: 'Competition team rounds',
  },
];

export const getProgram = (slug: string) => programs.find((p) => p.slug === slug);
