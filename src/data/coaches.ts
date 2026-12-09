export interface Coach {
  name: string;
  title: string;
  role: string;
  belt: 'black' | 'none'; // 'none' hides the belt bar until rank is confirmed
  lineage?: string;
  bio: string[];
  honours: string[];
  photo: string;
}

// Honours are as listed on the academy's current website.
// TODO: confirm Mark's current degree and the academy's team affiliation.
// TODO: confirm Katherina Conti's rank, and add any other coaches.
export const coaches: Coach[] = [
  {
    name: 'Mark Ramos',
    title: 'Professor',
    role: 'Head Instructor and Founder',
    belt: 'black',
    lineage: 'Carlos Gracie → Carlson Gracie → Edson Carvalho → Mark Ramos',
    bio: [
      'Born and raised in New Jersey, Mark Ramos holds black belts in both Brazilian Jiu-Jitsu and Judo under Edson Carvalho. He earned his jiu-jitsu black belt in 2011 and opened the academy the following January.',
      'He built his name in no-gi competition, winning world titles on the way up through the coloured belts and earning his place at ADCC through the North American Trials. He teaches the way he trained: details first, then pressure.',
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
    role: 'Youth Program Lead',
    belt: 'none',
    bio: [
      'Katherina began training in 2009 and came up through the same Carvalho lineage as the academy. She runs the youth program, where she is known for patience, high standards and classes kids ask to come back to.',
    ],
    honours: [],
    photo: 'Portrait of Katherina Conti',
  },
];
