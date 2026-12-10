// Validation of the public free-week booking form. The limits, the phone
// rule and the messages come from src/lib/booking-rules.ts, which the two
// forms in the browser use too, so a visitor sees the same rule everywhere.
import { z } from 'zod';
import { EXPERIENCE, WHO } from '../lib/contracts';
import { CHILD_AGE, EMAIL_MAX, FIELD_MESSAGES, isPhoneWellFormed, NAME_MAX, PHONE_CHARS, PHONE_MAX } from '../lib/booking-rules';
import type { NewBookingInput } from './types';

// Control characters (including tabs and line breaks), plus the Unicode line
// and paragraph separators. None belongs in a name or phone number, and they
// could break the email subject lines the names appear in.
const CONTROL_CHARS = /[\p{Cc}\p{Zl}\p{Zp}]/u;

// Names are copied into emails to the visitor and the academy. A web address
// or email address in one turns the confirmation into a message to whoever
// typed someone else's email, so those are refused.
const LINK_LIKE = /:\/\/|www\.|@/i;

const name = (label: string, missing: string) =>
  z
    .string({ error: missing })
    .trim()
    .min(1, missing)
    .max(NAME_MAX, `Keep ${label} under ${NAME_MAX} characters.`)
    .refine((v) => !CONTROL_CHARS.test(v) && !LINK_LIKE.test(v), 'Use letters only in the name.');

const bookingSchema = z.object({
  who: z.enum(WHO, { error: FIELD_MESSAGES.who }),
  firstName: name('your first name', FIELD_MESSAGES.firstName),
  lastName: name('your last name', FIELD_MESSAGES.lastName),
  email: z
    .string({ error: 'Enter your email address.' })
    .trim()
    .min(1, 'Enter your email address.')
    .max(EMAIL_MAX, 'That email address is too long.')
    .pipe(z.email({ error: FIELD_MESSAGES.email })),
  phone: z
    .string({ error: 'Enter your mobile number.' })
    .trim()
    .min(1, 'Enter your mobile number.')
    .max(PHONE_MAX, 'That phone number is too long.')
    .refine(
      (v) => !CONTROL_CHARS.test(v) && PHONE_CHARS.test(v),
      'Use only digits, spaces and ( ) - + in the phone number.',
    )
    .refine(isPhoneWellFormed, FIELD_MESSAGES.phone),
  experience: z.enum(EXPERIENCE).catch('none'),
  classDate: z.string({ error: 'Choose a class.' }).trim().min(1, 'Choose a class.'),
  classStart: z.string({ error: 'Choose a class.' }).trim().min(1, 'Choose a class.'),
  // Optional only so a page cached before it was added can still book.
  className: z
    .string({ error: 'Choose a class.' })
    .trim()
    .min(1, 'Choose a class.')
    .max(NAME_MAX, 'Choose a class.')
    .optional(),
});

// Checked separately so its errors appear alongside the others, whatever
// else is wrong, when a child is training.
const childSchema = z.object({
  childName: name("your child's first name", FIELD_MESSAGES.childName),
  childAge: z.coerce
    .number({ error: FIELD_MESSAGES.childAge })
    .int(FIELD_MESSAGES.childAge)
    .min(CHILD_AGE.min, FIELD_MESSAGES.childAge)
    .max(CHILD_AGE.max, FIELD_MESSAGES.childAge),
});

export type FieldErrors = Record<string, string>;

/** Validate raw form input. Field errors are keyed by input name, first message per field. */
export function parseBookingInput(raw: unknown): { ok: true; data: NewBookingInput } | { ok: false; fields: FieldErrors } {
  const base = bookingSchema.safeParse(raw);
  const who = (raw as { who?: unknown } | null)?.who;
  const needsChild = who === 'child' || who === 'both';
  const child = needsChild ? childSchema.safeParse(raw) : null;

  if (base.success && (!child || child.success)) {
    return {
      ok: true,
      data: {
        ...base.data,
        childName: child?.data?.childName ?? null,
        childAge: child?.data?.childAge ?? null,
      },
    };
  }

  const fields: FieldErrors = {};
  for (const issue of [...(base.error?.issues ?? []), ...(child?.error?.issues ?? [])]) {
    const key = String(issue.path[0] ?? 'form');
    // The class fields surface as one "slot" choice on the form.
    const field = key === 'classDate' || key === 'classStart' || key === 'className' ? 'slot' : key;
    fields[field] ??= issue.message;
  }
  return { ok: false, fields };
}
