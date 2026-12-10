// The small fixed value lists that the booking form, the chat form, the
// server validation, the admin and the timetable all have to agree on.
// Each list is declared once here, as a const array, and its type is derived
// from it, so `z.enum(WHO)` on the server and `Who` in a component can never
// drift apart. Import from here; do not retype the values.
//
// This file imports nothing, so browser scripts, server code and src/data
// can all use it.

/** Who is training: the visitor, their child, or both of them. */
export const WHO = ['adult', 'child', 'both'] as const;
export type Who = (typeof WHO)[number];

/** How much grappling the visitor has done before (free-week form). */
export const EXPERIENCE = ['none', 'some', 'belt'] as const;
export type Experience = (typeof EXPERIENCE)[number];

/** The visitor-facing option labels, in the order the forms list them
 *  (/free-week/ and the chat form). Staff screens and emails word these
 *  in the third person and keep their own labels. */
export const EXPERIENCE_OPTIONS: Record<Experience, string> = {
  none: 'Brand new',
  some: 'Some training',
  belt: 'I hold a belt rank',
};

/** What a class is taught in. */
export const STYLES = ['Gi', 'No-Gi', 'Judo'] as const;
export type Style = (typeof STYLES)[number];
