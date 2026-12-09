export interface Coach {
  name: string;
  title: string;
  role: string;
  belt: 'black' | 'brown' | 'purple' | 'none'; // 'none' hides the belt line until rank is confirmed
  bio: string[];
  honours: string[];
  photo: string;
}

// Honours are as listed on the academy's current website.
// Mark is a 4-stripe (fourth-degree) black belt, confirmed by the academy.
// TODO: confirm the academy's team affiliation.
// Katherina Conti is a brown belt, confirmed by the academy.
export const coaches: Coach[] = [
  {
    name: 'Mark Ramos',
    title: 'Professor',
    role: 'Head Instructor and Founder',
    belt: 'black',
    bio: [
      'Born and raised in New Jersey, Mark Ramos holds black belts in both Brazilian Jiu-Jitsu and Judo under Edson Carvalho. He earned his jiu-jitsu black belt in 2011, opened the academy the following January, and today wears four stripes on that belt.',
      'He built his name in no-gi competition, winning world titles on the way up through the coloured belts and earning his place at ADCC through the North American Trials. He teaches the way he trained: details first, then pressure.',
      'Mark teaches the adult classes himself, gi and no-gi, so every adult student learns directly from the head instructor.',
    ],
    honours: [
      '2x No-Gi World Champion',
      '2x Pan American Champion',
      '2x ADCC North American Trials Champion',
      'American Nationals Champion',
      '4x Pan No-Gi silver medalist',
      'ADCC veteran',
    ],
    photo: 'Portrait of Mark Ramos',
  },
  {
    name: 'Katherina Conti',
    title: 'Professor',
    role: 'Kids Classes',
    belt: 'brown',
    bio: [
      'Katherina is a brown belt who began training in 2009 and came up through the same Carvalho lineage as the academy. She teaches the kids classes, where she is known for patience, high standards and classes kids ask to come back to.',
    ],
    honours: [],
    photo: 'Portrait of Katherina Conti',
  },
  {
    // TODO: confirm Darwin's surname and any other results to list.
    name: 'Darwin',
    title: 'Coach',
    role: 'Morning Classes',
    belt: 'purple',
    bio: [
      'Darwin is a purple belt who trains and competes under Professor Mark Ramos, and passes that knowledge on to the next group of students coming up through the academy.',
      'He teaches the morning classes, gi and no-gi, for students who train before work or around a shift.',
    ],
    honours: ['Gold, Jiu Jitsu World League New Jersey Open (2024)'],
    photo: 'Portrait of Darwin',
  },
];
