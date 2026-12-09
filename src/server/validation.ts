// Validation of the public free-week booking form.
import { z } from 'zod';
import type { NewBookingInput } from './types';

// Control characters (including tabs and line breaks), plus the Unicode line
// and paragraph separators. None belongs in a name or phone number, and they
// could break the email subject lines the names appear in.
const CONTROL_CHARS = /[\p{Cc}\p{Zl}\p{Zp}]/u;

// Names are copied into emails to the visitor and the academy. A web address
// or email address in one turns the confirmation into a message to whoever
// typed someone else's email, so those are refused.
const LINK_LIKE = /:\/\/|www\.|@/i;

const name = (label: string) =>
  z
    .string({ error: `Enter ${label}.` })
    .trim()
    .min(1, `Enter ${label}.`)
    .max(60, `Keep ${label} under 60 characters.`)
    .refine((v) => !CONTROL_CHARS.test(v) && !LINK_LIKE.test(v), 'Use letters only in the name.');

const bookingSchema = z.object({
  who: z.enum(['adult', 'child', 'both'], { error: 'Choose who is training.' }),
  firstName: name('your first name'),
  lastName: name('your last name'),
  email: z
    .string({ error: 'Enter your email address.' })
    .trim()
    .min(1, 'Enter your email address.')
    .max(254, 'That email address is too long.')
    .pipe(z.email({ error: 'Enter a valid email address, like name@example.com.' })),
  phone: z
    .string({ error: 'Enter your mobile number.' })
    .trim()
    .min(1, 'Enter your mobile number.')
    .max(30, 'That phone number is too long.')
    .refine(
      (v) => !CONTROL_CHARS.test(v) && /^[\d\s().+-]+$/.test(v),
      'Use only digits, spaces and ( ) - + in the phone number.',
    )
    .refine((v) => {
      const digits = v.replace(/\D/g, '').length;
      return digits >= 10 && digits <= 15;
    }, 'Enter a phone number with area code, like (201) 555-0123.'),
  experience: z.enum(['none', 'some', 'belt']).catch('none'),
  classDate: z.string({ error: 'Choose a class.' }).trim().min(1, 'Choose a class.'),
  classStart: z.string({ error: 'Choose a class.' }).trim().min(1, 'Choose a class.'),
  // Optional only so a page cached before it was added can still book.
  className: z
    .string({ error: 'Choose a class.' })
    .trim()
    .min(1, 'Choose a class.')
    .max(60, 'Choose a class.')
    .optional(),
});

// Checked separately so its errors appear alongside the others, whatever
// else is wrong, when a child is training.
const childSchema = z.object({
  childName: name("your child's first name"),
  childAge: z.coerce
    .number({ error: 'Enter an age from 3 to 17.' })
    .int('Enter an age from 3 to 17.')
    .min(3, 'Enter an age from 3 to 17.')
    .max(17, 'Enter an age from 3 to 17.'),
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
