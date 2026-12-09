// The academy's teaching lineage, oldest first. This is the single source of
// facts for every lineage display on the site: do not add claims about these
// people anywhere else. Dates and details are limited to what is well
// documented; the owner should review the wording.

export interface LineageLink {
  id: string;
  name: string;
  /** Life dates, where well documented. */
  years?: string;
  /** One short line for compact displays. */
  note: string;
  /** Two or three sentences for expanded displays. */
  story: string;
  /** The belt worn in the display: every teacher in the line is a black belt; the visitor starts white. */
  belt: 'black' | 'white';
}

export const lineage: LineageLink[] = [
  {
    id: 'maeda',
    name: 'Mitsuyo Maeda',
    years: '1878–1941',
    note: 'Carried the art from Japan to Brazil',
    story:
      'A judoka from the Kodokan in Tokyo who travelled the world taking on challengers. He settled in Brazil, where he arrived in 1914, and taught in Belém. One of his students there was a teenager named Carlos Gracie.',
    belt: 'black',
  },
  {
    id: 'carlos-gracie',
    name: 'Carlos Gracie',
    years: '1902–1994',
    note: 'Founder of Gracie Jiu-Jitsu',
    story:
      'Carlos took what he learned from Maeda and, with his brothers, shaped it into what the world now calls Brazilian Jiu-Jitsu. He opened the first Gracie academy in Rio de Janeiro in 1925.',
    belt: 'black',
  },
  {
    id: 'carlson-gracie',
    name: 'Carlson Gracie',
    years: '1932–2006',
    note: 'Champion and teacher of champions',
    story:
      'The eldest son of Carlos, Carlson defended the family name in the ring and then built one of the most successful competition teams the sport has seen. His students went on to found academies around the world.',
    belt: 'black',
  },
  {
    id: 'edson-carvalho',
    name: 'Edson Carvalho',
    note: "Mark's professor",
    story:
      'A black belt in both Jiu-Jitsu and Judo who brought the Carlson Gracie line to New Jersey with Team Carvalho. He awarded Mark Ramos his black belt in 2011.',
    belt: 'black',
  },
  {
    id: 'mark-ramos',
    name: 'Mark Ramos',
    note: 'Head instructor, 4-stripe black belt',
    story:
      'Born and raised in New Jersey. A No-Gi World Champion on his way up through the belts, an ADCC veteran, and the founder of the academy in 2012. He teaches the adult classes in Lodi himself.',
    belt: 'black',
  },
];

/** The last link in every display: the visitor. */
export const nextLink: LineageLink = {
  id: 'you',
  name: 'You',
  note: 'Your white belt is waiting',
  story:
    'Every person above started exactly where you are: day one, white belt, not sure what to expect. Your first week is free.',
  belt: 'white',
};
