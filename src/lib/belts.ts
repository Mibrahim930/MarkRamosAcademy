// A student's belt in Brazilian jiu-jitsu, as a coach sets it on the staff
// pages and the student sees it on their own. Pure data and words: no
// database, no Astro.
import { isIsoDate } from '../server/time';

/** The belts in the order they are earned: the children's colours, then the adults'. */
export const BELTS = [
  { id: 'white', label: 'White', colour: '#f4f3ef' },
  { id: 'grey', label: 'Grey', colour: '#9aa0a6' },
  { id: 'yellow', label: 'Yellow', colour: '#f2c230' },
  { id: 'orange', label: 'Orange', colour: '#f07f24' },
  { id: 'green', label: 'Green', colour: '#2f9e44' },
  { id: 'blue', label: 'Blue', colour: '#1f56c4' },
  { id: 'purple', label: 'Purple', colour: '#6f3fb8' },
  { id: 'brown', label: 'Brown', colour: '#7a4a2b' },
  { id: 'black', label: 'Black', colour: '#141414' },
] as const;
export type BeltId = (typeof BELTS)[number]['id'];

/** The most stripes a belt carries. */
export const STRIPES_MAX = 4;

export const beltOf = (id: string | null | undefined) => BELTS.find((belt) => belt.id === id) ?? null;

/** What staff chose for the belt: its id if it is on the list, '' if not. */
export const cleanBelt = (typed: string | null | undefined): string => beltOf(typed)?.id ?? '';

/** What staff chose for the stripes: a whole number from 0 to STRIPES_MAX; anything else is 0. */
export function cleanStripes(typed: string | number | null | undefined): number {
  const n = Number(typed);
  return Number.isInteger(n) && n >= 0 && n <= STRIPES_MAX ? n : 0;
}

/** "Blue belt, 2 stripes", "White belt", "Black belt, 1 degree"; null without a belt. */
export function beltWords(belt: string | null | undefined, stripes: number): string | null {
  const found = beltOf(belt);
  if (!found) return null;
  const unit = found.id === 'black' ? 'degree' : 'stripe';
  return `${found.label} belt${stripes > 0 ? `, ${stripes} ${unit}${stripes === 1 ? '' : 's'}` : ''}`;
}

/**
 * What is wrong with the date of the last promotion, in words for staff, or
 * null. '' means it was left empty. Dates are 'YYYY-MM-DD' and compare as text.
 */
export function promotedProblem(date: string, today: string): string | null {
  if (date === '') return null;
  // February 30 is not a day: the database would refuse it.
  if (!isIsoDate(date)) return 'Choose a real date for the last promotion, or leave it empty.';
  if (date > today) return 'The last promotion cannot be in the future.';
  if (date < '1950-01-01') return 'Check the year of the last promotion.';
  return null;
}
