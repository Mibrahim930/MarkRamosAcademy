// The free-week booking rules that the visitor's browser and the server must
// agree on: who may take which class, what a well-formed phone number is, the
// limits on each field and the message shown when a field is wrong. Declared
// once here and used by the /free-week/ form, the chat's booking form and
// the server, so changing the age range or the phone rule is one edit and
// every form says the same thing.
//
// Like contracts.ts, this file imports only types, so browser scripts can
// bundle it without pulling in server code.
import type { Who } from './contracts';

/** Ages a child may be booked for (the kids program). */
export const CHILD_AGE = { min: 3, max: 17 } as const;

/** Longest first, last or child's name, in characters. */
export const NAME_MAX = 60;
/** Longest email address (the limit in the email standard). */
export const EMAIL_MAX = 254;
/** Longest phone number as typed, spaces and brackets included. */
export const PHONE_MAX = 30;
/** How many digits a phone number may have: a US number with area code, up to an international one. */
export const PHONE_DIGITS = { min: 10, max: 15 } as const;
/** The characters a phone number may be typed with. */
export const PHONE_CHARS = /^[\d\s().+-]+$/;

/** True when a phone number uses only digits, spaces and ( ) - + and has a sensible number of digits. */
export function isPhoneWellFormed(value: string): boolean {
  const v = value.trim();
  const digits = v.replace(/\D/g, '').length;
  return PHONE_CHARS.test(v) && digits >= PHONE_DIGITS.min && digits <= PHONE_DIGITS.max;
}

/**
 * Whether a class of this program suits the person training: kids classes
 * are for children only, every other class is for adults and teens, and
 * "both" (or no answer yet) may pick either.
 */
export function suitsAudience(program: string, who: Who | '' | undefined): boolean {
  if (who === 'child') return program === 'kids';
  if (who === 'adult') return program !== 'kids';
  return true;
}

/** The "who" answer that a class implies when none was given: a kids class means a child is training. */
export const whoForProgram = (program: string): Exclude<Who, 'both'> => (program === 'kids' ? 'child' : 'adult');

/**
 * What each form says when a field is missing or wrong, keyed by input name.
 * The server's own messages (validation.ts) should read the same.
 */
export const FIELD_MESSAGES = {
  who: 'Choose who is training to continue.',
  slot: 'Choose a class to continue.',
  firstName: 'Enter your first name.',
  lastName: 'Enter your last name.',
  email: 'Enter a valid email address, like name@example.com.',
  phone: 'Enter a phone number with area code, like (201) 555-0123.',
  childName: "Enter your child's first name.",
  // Neutral on purpose: the owner has not confirmed a kids age range, so the
  // site states none. CHILD_AGE stays only as a sanity check on the number.
  childAge: "Enter your child's age.",
} as const;

/** What the free week includes, beside the booking form and on the confirmation page. */
export const FREE_WEEK_PERKS = [
  'Seven days of classes for your program',
  'A coach to welcome you and guide your first class',
  'No payment details and no contract',
] as const;

/** The summary above the submit button when some details are wrong. */
export const fixFieldsMessage = (count: number) =>
  count === 1 ? 'Please fix the highlighted field.' : `Please fix the ${count} highlighted fields.`;

/**
 * A booking link's class, as /free-week/?slot= carries it and as the form's
 * class radios are valued: 'YYYY-MM-DDTHH:MM' in academy time.
 */
export const SLOT_PARAM = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/;
export const slotValue = (s: { date: string; start: string }) => `${s.date}T${s.start}`;

/**
 * A class's name with its style only when the name does not already say it:
 * "No-Gi (All Levels)", "BJJ (All Levels) · Gi", "Kids Class · Gi". Used by
 * both booking forms and the confirmation page so every label matches.
 * The style must appear as a whole word ("Gi" is not found in "No-Gi").
 */
export function classLabel(c: { name: string; style: string }): string {
  const style = c.style.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const named = new RegExp(`(^|[^\\p{L}-])${style}($|[^\\p{L}-])`, 'iu').test(c.name);
  return named ? c.name : `${c.name} · ${c.style}`;
}
