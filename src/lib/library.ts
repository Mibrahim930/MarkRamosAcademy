// How the videos in the student area's library are sorted. First into two
// sections: technique (the moves of the day and the class videos together) and
// competition videos. Inside a section by what a video teaches (its position)
// and by who it is for (its program). Staff pick these when they post; students
// filter the library by them. Pure data: no database, no Astro.
import type { ProgramSlug } from '../data/programs';

/** The library's two sections, by the names on the switch at its top. The first is what the plain address opens on. */
export const LIBRARY_SECTIONS = [
  { id: 'technique', label: 'Move of the day' },
  { id: 'competition', label: 'Competition videos' },
] as const;
export type LibrarySection = (typeof LIBRARY_SECTIONS)[number]['id'];

/** The section an address asks for (?show=competition); the first one for anything else. */
export const cleanSection = (asked: string | null | undefined): LibrarySection => (asked === 'competition' ? 'competition' : 'technique');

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

/** The program that a competition video is not asked about: there it would say nothing. */
export const COMPETITION_PROGRAM = 'competition' satisfies ProgramSlug;

/** What a section can be narrowed to. A match goes through every position, so competition videos have none. */
export const positionsIn = (section: LibrarySection) => (section === 'competition' ? [] : POSITIONS);
export const programsIn = (section: LibrarySection) =>
  section === 'competition' ? LIBRARY_PROGRAMS.filter(({ id }) => id !== COMPETITION_PROGRAM) : LIBRARY_PROGRAMS;

const labelIn = (list: readonly { id: string; label: string }[], id: string | null | undefined): string | null =>
  list.find((item) => item.id === id)?.label ?? null;

/** The name of a position, or null for none or one that is no longer on the list. */
export const positionLabel = (id: string | null | undefined): string | null => labelIn(POSITIONS, id);
/** The name of a program, or null for none or one that is no longer on the list. */
export const programLabel = (id: string | null | undefined): string | null => labelIn(LIBRARY_PROGRAMS, id);

/** What was chosen in a filter or on the staff form: the id if it is on the list, '' if not. */
export const cleanPosition = (typed: string | null | undefined): string => (positionLabel(typed) ? String(typed) : '');
export const cleanProgram = (typed: string | null | undefined): string => (programLabel(typed) ? String(typed) : '');

/** The labels that count in a section, '' for one that it does not have: what a post there keeps, and what its list is filtered by. */
export const labelsIn = (section: LibrarySection, { position, program }: { position?: string | null; program?: string | null }) => ({
  position: positionsIn(section).some(({ id }) => id === position) ? String(position) : '',
  program: programsIn(section).some(({ id }) => id === program) ? String(program) : '',
});

/**
 * What a search for this word also finds, whatever its case: the positions and
 * programs whose name holds it, and every competition video for a word of
 * their section's name ("competition", "comp", "videos").
 */
export function labelMatches(word: string): { positions: string[]; programs: string[]; kinds: 'competition'[] } {
  const wanted = word.toLowerCase();
  const holding = (list: readonly { id: string; label: string }[]) =>
    wanted ? list.filter((item) => item.label.toLowerCase().includes(wanted)).map((item) => item.id) : [];
  const named = wanted !== '' && LIBRARY_SECTIONS[1].label.toLowerCase().split(' ').some((part) => part.startsWith(wanted));
  return { positions: holding(POSITIONS), programs: holding(LIBRARY_PROGRAMS), kinds: named ? ['competition'] : [] };
}

/** A post's labels as its card shows them: "Guard · No-Gi", or '' for none. */
export const postLabels = (post: { position: string | null; program: string | null }): string =>
  [positionLabel(post.position), programLabel(post.program)].filter(Boolean).join(' · ');

/** The library's address: a section with these filters, a search and a page. The plain address is the first section with none. */
export function libraryHref({
  section = 'technique',
  position = '',
  program = '',
  search = '',
  page = 1,
}: { section?: LibrarySection; position?: string; program?: string; search?: string; page?: number } = {}): string {
  const query = new URLSearchParams();
  if (section !== 'technique') query.set('show', section);
  if (search) query.set('q', search);
  if (position) query.set('position', position);
  if (program) query.set('program', program);
  if (page > 1) query.set('page', String(page));
  return query.size ? `/students/library/?${query}` : '/students/library/';
}
