// Members' Google reviews: the one source for every review on the site.
//
// Transcribed exactly from the owner's screenshots (docs/audit/owner-answers.md,
// item 5) and used with the owner's go-ahead: "use all four, full names,
// trimmed". Each quote keeps whole sentences only, word for word, spelling and
// punctuation as written ("Marks Ramos Academy", "i’ve", "Ive" included):
// sentences may be left out, never edited. All four are 5-star reviews. Add
// nothing here that is not on the review itself (no dates, no totals).

export interface Review {
  /** Stable key, used to pick a review for a page. */
  id: 'wilbert-batista' | 'mina-ibrahim' | 'dayana-jovel' | 'jansel-zamora';
  /** The reviewer's name as shown on Google. */
  name: string;
  /** Star rating, out of 5. */
  stars: 1 | 2 | 3 | 4 | 5;
  /** Whole sentences from the review, in their original order. */
  quote: readonly string[];
  /** Who they are, only where the review itself says so. */
  context?: string;
}

export type ReviewId = Review['id'];

export const reviewSource = 'Google';

export const reviews: readonly Review[] = [
  {
    id: 'wilbert-batista',
    name: 'Wilbert Batista',
    stars: 5,
    quote: [
      'Training at Mark Ramos Academy has been an amazing experience.',
      'The instructors are knowledgeable, supportive, and truly care about helping everyone improve.',
      'Whether you’re a beginner or experienced, this is a great place to train.',
    ],
  },
  {
    id: 'mina-ibrahim',
    name: 'Mina Ibrahim',
    stars: 5,
    quote: [
      'I wish I can give this gym more than 5 stars, honestly the best experience I’ve had at any MMA gym.',
      'Coach Mark is extremely helpful with developing students that are new to the sport while also maintaining development for more experienced athletes.',
      'He goes above and beyond with staying after class to share any knowledge and showing up to all his students competitions to help out in any way.',
    ],
  },
  {
    id: 'dayana-jovel',
    name: 'Dayana Jovel',
    stars: 5,
    quote: [
      'My son has been going to Marks Ramos Academy since day one and it has been phenomenal.',
      'At marks you have to earn those promotional belts.',
      'Teaches the kids discipline and patience.',
    ],
    context: 'Parent of a student',
  },
  {
    id: 'jansel-zamora',
    name: 'Jansel Zamora',
    stars: 5,
    quote: [
      'I just want to say this is not your regular bjj gym it’s a family.',
      'Out of the 2 1/2 years that i’ve been at MRA my experiences have been nothing short of stellar.',
      'The best decision Ive ever made.',
    ],
  },
];

/** The reviews with these ids, in the order given. */
export function reviewsById(ids: readonly ReviewId[]): Review[] {
  return ids.map((id) => {
    const review = reviews.find((r) => r.id === id);
    if (!review) throw new Error(`No review with id "${id}"`);
    return review;
  });
}
