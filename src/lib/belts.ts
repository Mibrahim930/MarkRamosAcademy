// A student's belt in Brazilian jiu-jitsu, as a coach sets it on the staff
// pages and the student sees it on their own. Pure data and words: no
// database, no Astro.
import { formatDateLong, isIsoDate } from '../server/time';

/** The belts in the order they are earned: the children's colours, then the adults'. Drawn by ui/BeltBar.astro. */
export const BELTS = [
  { id: 'white', label: 'White' },
  { id: 'grey', label: 'Grey' },
  { id: 'yellow', label: 'Yellow' },
  { id: 'orange', label: 'Orange' },
  { id: 'green', label: 'Green' },
  { id: 'blue', label: 'Blue' },
  { id: 'purple', label: 'Purple' },
  { id: 'brown', label: 'Brown' },
  { id: 'black', label: 'Black' },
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

/* ---------------------------------------------------------------
   Promotions.
---------------------------------------------------------------- */

/** A belt with the stripes on it. */
export interface Rank {
  belt: string;
  stripes: number;
}

/** A rank as a form carries it: 'blue.2', or '' for a student without a belt. */
export const rankKey = (rank: Rank | null): string => (rank ? `${rank.belt}.${rank.stripes}` : '');
/** The rank a form carries; undefined when it is none that there is. */
export function parseRank(key: string): Rank | null | undefined {
  if (key === '') return null;
  const [belt, stripes, ...rest] = key.split('.');
  return beltOf(belt) && /^\d$/.test(stripes ?? '') && Number(stripes) <= STRIPES_MAX && rest.length === 0 ? { belt, stripes: Number(stripes) } : undefined;
}
export const sameRank = (a: Rank | null, b: Rank | null): boolean => rankKey(a) === rankKey(b);

/** A rank in a sentence: "a white belt", "an orange belt with 2 stripes", "no belt". */
export function rankPhrase(rank: Rank | null): string {
  const found = beltOf(rank?.belt);
  if (!rank || !found) return 'no belt';
  const label = found.label.toLowerCase();
  const unit = found.id === 'black' ? 'degree' : 'stripe';
  const marks = rank.stripes > 0 ? ` with ${rank.stripes} ${unit}${rank.stripes === 1 ? '' : 's'}` : '';
  return `${/^[aeiou]/.test(label) ? 'an' : 'a'} ${label} belt${marks}`;
}

/** Whether a rank comes after another in the order of BELTS: a later belt, or the same with more stripes. */
export const comesAfter = (rank: Rank, before: Rank): boolean =>
  rank.belt === before.belt ? rank.stripes > before.stripes : placeOf(rank.belt) > placeOf(before.belt);

/** What a student is given: one more stripe, or a belt without stripes. */
export type Step = 'stripe' | BeltId;
export const cleanStep = (typed: string): Step | '' => (typed === 'stripe' ? typed : (beltOf(typed)?.id ?? ''));

const placeOf = (belt: string) => BELTS.findIndex(({ id }) => id === belt);

/**
 * The belt that comes after this one in the order of BELTS; null where that
 * order does not say it, and a coach has to choose from the list: before the
 * first belt, after black, and after white, from which a child goes on to grey
 * and an adult to blue.
 */
export const nextBelt = (belt: string | null): BeltId | null => (belt && placeOf(belt) > 0 ? (BELTS[placeOf(belt) + 1]?.id ?? null) : null);

/** The belts a student with this one can be promoted to. */
export const beltsAfter = (belt: string | null) => BELTS.slice(belt ? placeOf(belt) + 1 : 0);

/** The rank that a step leads to, or why it does not: words for staff that follow the student's name. */
export function promotionTo(from: Rank | null, step: Step): { to: Rank } | { problem: string } {
  const now = beltOf(from?.belt);
  if (step === 'stripe') {
    if (!from || !now) return { problem: 'has no belt yet. Choose a belt.' };
    if (from.stripes < STRIPES_MAX) return { to: { belt: from.belt, stripes: from.stripes + 1 } };
    return { problem: now.id === 'black' ? `already has ${STRIPES_MAX} degrees, the most that can be kept here.` : `already has ${STRIPES_MAX} stripes. Choose the next belt.` };
  }
  if (!now || placeOf(step) > placeOf(now.id)) return { to: { belt: step, stripes: 0 } };
  const label = now.label.toLowerCase();
  return { problem: now.id === step ? `already has a ${label} belt.` : `already has a ${label} belt, which comes after ${step}.` };
}

/** 'December 20, 2026'. */
const dayWords = (date: string) => `${formatDateLong(date).replace(/^\w+, /, '')}, ${date.slice(0, 4)}`;

/** Why a student is left out of a belt day of that date, or null: words for staff that follow the student's name. */
export const leftOutByDate = (date: string, last: string | null): string | null =>
  last && date < last ? `has a promotion of ${dayWords(last)}, which is after the date you chose.` : null;

const tooEarly = (date: string, last: string | null | undefined): string | null =>
  last && date < last ? `An earlier promotion was on ${dayWords(last)}. Choose that day or a later one.` : null;

/** What is wrong with the date of a new promotion, in words for staff, or null. `last` is the latest date of the ones before it, if a coach gave any. */
export function promotionDateProblem(date: string, today: string, last: string | null): string | null {
  if (!isIsoDate(date)) return 'Choose the date of the promotion.';
  if (date > today) return 'A promotion cannot be in the future.';
  if (date < '1950-01-01') return 'Check the year of the promotion.';
  return tooEarly(date, last);
}

/** A belt as staff set it: '' for none, and null for a date they did not give. */
export interface BeltFields {
  belt: string;
  stripes: number;
  promotedOn: string | null;
}
/** The three in one word: how a form tells what it showed, and whether a coach changed it. */
export const beltKey = ({ belt, stripes, promotedOn }: { belt: string | null; stripes: number; promotedOn: string | null }): string =>
  `${belt ?? ''}.${belt ? stripes : 0}.${(belt && promotedOn) || ''}`;

/**
 * What is wrong with the date of the last promotion, in words for staff, or
 * null, when a coach puts it right. '' means it was left empty; `before` is the
 * latest date of the promotions before it. Dates are 'YYYY-MM-DD' and compare as text.
 */
export function promotedProblem(date: string, today: string, before: string | null = null): string | null {
  if (date === '') return null;
  // February 30 is not a day: the database would refuse it.
  if (!isIsoDate(date)) return 'Choose a real date for the last promotion, or leave it empty.';
  if (date > today) return 'The last promotion cannot be in the future.';
  if (date < '1950-01-01') return 'Check the year of the last promotion.';
  return tooEarly(date, before);
}
