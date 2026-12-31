// Several videos chosen for one post on /admin/student-posts/: one post with all
// of them as its clips, or a post for each. The first clip is the post's own
// video (student_posts.video_id), and the ones after it are its further clips
// (student_post_clips). Pure rules, for the server and the page's script alike.

/** The most videos that go up together. */
export const CLIPS_MAX = 10;

/** How several videos go up. */
export const CLIPS_AS = ['together', 'separate'] as const;
export type ClipsAs = (typeof CLIPS_AS)[number];
/** What was picked; null for nothing, and for anything else. */
export const cleanClipsAs = (asked: string): ClipsAs | null => CLIPS_AS.find((as) => as === asked) ?? null;

/** The clips of a post in order: its video, then the further ones. None twice, and no empty places: without its first, the next one is the first. */
export const clipsInOrder = (first: string | null, further: readonly string[]): string[] => [...new Set([first ?? '', ...further])].filter(Boolean);

/**
 * The clips a post has `now`, as a form that was opened earlier means them. One
 * that it showed after the first is never its first: when that one leads now,
 * the first that the form showed is off already, and the form's word on it
 * ("Remove video") has been done. `first` is null then.
 */
export const clipsAsSeen = (now: readonly string[], furtherSeen: readonly string[]): { first: string | null; further: readonly string[] } =>
  now.length === 0 || furtherSeen.includes(now[0]) ? { first: null, further: now } : { first: now[0], further: now.slice(1) };

export const tooManyClips = `Up to ${CLIPS_MAX} videos can go up together.`;

/** What a post of a separate clip is called: 'Gi Guard · Part 2'. `part` counts from 1. */
export const partTitle = (title: string, part: number): string => `${title} · Part ${part}`;

/** What is wrong with a title that every one of `parts` posts gets, with its part after it, or null. `max` is the longest title. */
export function partTitleProblem(title: string, parts: number, max: number): string | null {
  const room = max - partTitle('', parts).length;
  return title.length > room ? `"Part ${parts}" goes after the title of separate posts: keep the title to ${room} characters or fewer.` : null;
}

/** The list with the item at `at` one place up (-1) or down (1); the same list where there is no such place. */
export function moveClip<T>(list: readonly T[], at: number, by: -1 | 1): readonly T[] {
  const to = at + by;
  if (at < 0 || at >= list.length || to < 0 || to >= list.length) return list;
  return list.map((item, i) => (i === at ? list[to] : i === to ? list[at] : item));
}

/** 'Clip 2 of 3': `at` counts from 0. */
export const clipLabel = (at: number, count: number): string => `Clip ${at + 1} of ${count}`;

/** '3 clips', for a post with this many further ones; '' for a post with one video or none. */
export const clipsNote = (further: number): string => (further > 0 ? `${further + 1} clips` : '');
