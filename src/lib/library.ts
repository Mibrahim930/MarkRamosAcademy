// How the videos in the student area's library are sorted: by what a video
// teaches (its position) and by who it is for (its program). Staff pick both
// when they post; students filter the library by them. Pure data: no
// database, no Astro.
import type { ProgramSlug } from '../data/programs';

/** What a video teaches. The order is the order of a match: on the feet first, then down. */
export const POSITIONS = [
  { id: 'takedowns', label: 'Takedowns' },
  { id: 'guard', label: 'Guard' },
  { id: 'passing', label: 'Guard passing' },
  { id: 'side-control', label: 'Side control' },
  { id: 'mount', label: 'Mount' },
  { id: 'back', label: 'Back' },
  { id: 'submissions', label: 'Submissions' },
  { id: 'escapes', label: 'Escapes' },
] as const;

/** The academy's programs (src/data/programs.ts) under the short names students use for them. */
const PROGRAM_LABELS = {
  adults: 'Gi',
  'no-gi': 'No-Gi',
  kids: 'Kids',
  judo: 'Judo & Wrestling',
  competition: 'Competition',
} as const satisfies Record<ProgramSlug, string>;

export const LIBRARY_PROGRAMS = (Object.keys(PROGRAM_LABELS) as ProgramSlug[]).map((id) => ({ id, label: PROGRAM_LABELS[id] }));

const labelIn = (list: readonly { id: string; label: string }[], id: string | null | undefined): string | null =>
  list.find((item) => item.id === id)?.label ?? null;

/** The name of a position, or null for none or one that is no longer on the list. */
export const positionLabel = (id: string | null | undefined): string | null => labelIn(POSITIONS, id);
/** The name of a program, or null for none or one that is no longer on the list. */
export const programLabel = (id: string | null | undefined): string | null => labelIn(LIBRARY_PROGRAMS, id);

/** What was chosen in a filter or on the staff form: the id if it is on the list, '' if not. */
export const cleanPosition = (typed: string | null | undefined): string => (positionLabel(typed) ? String(typed) : '');
export const cleanProgram = (typed: string | null | undefined): string => (programLabel(typed) ? String(typed) : '');

/** The positions and programs whose name holds this word, whatever its case: what a search for it also finds. */
export function labelMatches(word: string): { positions: string[]; programs: string[] } {
  const wanted = word.toLowerCase();
  const holding = (list: readonly { id: string; label: string }[]) =>
    wanted ? list.filter((item) => item.label.toLowerCase().includes(wanted)).map((item) => item.id) : [];
  return { positions: holding(POSITIONS), programs: holding(LIBRARY_PROGRAMS) };
}

/** A post's labels as its card shows them: "Guard · No-Gi", or '' for none. */
export const postLabels = (post: { position: string | null; program: string | null }): string =>
  [positionLabel(post.position), programLabel(post.program)].filter(Boolean).join(' · ');

/** The library's address with these filters, a search and a page; the plain address for none. */
export function libraryHref({ position = '', program = '', search = '', page = 1 }: { position?: string; program?: string; search?: string; page?: number } = {}): string {
  const query = new URLSearchParams();
  if (search) query.set('q', search);
  if (position) query.set('position', position);
  if (program) query.set('program', program);
  if (page > 1) query.set('page', String(page));
  return query.size ? `/students/library/?${query}` : '/students/library/';
}
