// How classes and programs are labelled on the timetable, the program pages
// and /programs/, so the three always word them the same way. Presentation
// only: the facts stay in src/data.
import type { Program, ProgramSlug } from '../data/programs';
import type { ClassSlot } from '../data/schedule';
import type { Style } from './contracts';

/** Who a class is for, as a short tag: the free-week form's two audiences. */
export const audienceTag = (program: ProgramSlug) => (program === 'kids' ? 'Kids' : 'Adults & teens');

/**
 * A class name split so its level never breaks inside the brackets:
 * "BJJ (All Levels)" -> { main: 'BJJ', level: '(All Levels)' }. Render the
 * level in a whitespace-nowrap span; a name without brackets has no level.
 */
export function splitClassName(name: string): { main: string; level?: string } {
  const m = /^(.*?)\s*(\([^)]*\))$/.exec(name);
  return m ? { main: m[1], level: m[2] } : { main: name };
}

/**
 * A program's `audience` sentence as an eyebrow: no full stops, parts joined
 * by a middle dot ("Ages 14 and up. No experience needed." -> "Ages 14 and
 * up · No experience needed"), so every program's eyebrow reads the same way.
 */
export const programEyebrow = (p: Pick<Program, 'audience'>) =>
  p.audience
    .split(/\.\s+/)
    .map((s) => s.replace(/\.$/, '').trim())
    .filter(Boolean)
    .join(' · ');

/** The style most of a program's classes use, so a row only names its style when it differs. */
export function usualStyle(classes: Pick<ClassSlot, 'style'>[]): Style | undefined {
  const counts = new Map<Style, number>();
  for (const c of classes) counts.set(c.style, (counts.get(c.style) ?? 0) + 1);
  return [...counts].sort((a, b) => b[1] - a[1])[0]?.[0];
}
