// What a new student needs to know before their first class: when to arrive,
// what to wear, what to bring. Written once here and used by the home page
// steps, /first-class/, the FAQ, the booking page, the confirmation and
// reminder emails and the calendar invite, so changing the arrival time (or
// adding a loaner-gi policy) is one edit.
//
// Gear that differs by program (a gi for Judo, a mouthguard for competition)
// stays in each program's `bring` in programs.ts.

/** How early a first-timer should arrive. */
export const arriveEarlyMinutes = 15;

/** Why they arrive early, as a full sentence (booking page, emails). */
export const arriveLine = `Arrive ${arriveEarlyMinutes} minutes early so a coach can show you around and get you settled.`;

/** What to wear, as a list item (no full stop). */
export const wear = 'A T-shirt or rash guard, and shorts or leggings, preferably without zips or pockets';

/** The full "What to bring" list for /first-class/. */
export const bringList = [
  wear,
  'A water bottle',
  'Sandals or slides for walking off the mats',
  'Trimmed fingernails and toenails, and no jewelry',
] as const;

/**
 * The same advice as three short sentences, for the booking page and emails:
 * arrive, wear, bring.
 */
export const checklist = [
  arriveLine,
  `Wear ${wear[0].toLowerCase()}${wear.slice(1)}.`,
  'Bring a water bottle, and sandals or slides for walking off the mats.',
] as const;

/** One line for tight spaces: the calendar invite description, the email preheader. */
export const oneLine = `Arrive ${arriveEarlyMinutes} minutes early. Wear a T-shirt and shorts or leggings, preferably without zips or pockets, and bring water.`;

/** The home page "Show up" step: the short, friendly version. */
export const showUpStep = `Arrive ${arriveEarlyMinutes} minutes early in a T-shirt and shorts. We will take it from there.`;
