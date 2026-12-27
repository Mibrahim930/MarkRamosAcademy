// How far a student has got in a video and what follows from it: where it opens
// the next time, whether it counts as watched, and when the player tells the
// server (src/server/studentProgress.ts keeps it). Pure functions only, for the
// server and the browser alike. Times are in seconds, as a video gives them.
import { formatTime, speedLabel } from './studyPlayer';

/** A moment in a video, and how long the video is. */
export interface Place {
  at: number;
  length: number;
}

/** Fewer seconds in than this and a video was only looked at: it was not started. */
export const STARTED_SECONDS = 5;
/**
 * What may be left of a video that was seen to its end: a tenth of it, and no
 * more than a minute. (Without the minute, half an hour of class would count
 * as watched with three minutes to go, and lose the student's place.)
 */
export const LEFT_SHARE = 0.1;
export const LEFT_MAX_SECONDS = 60;

/** Whether this moment is the end of the video, or as good as the end. (A hair of slack for rounding.) */
export const isAtEnd = ({ at, length }: Place): boolean =>
  length > 0 && length - at <= Math.min(length * LEFT_SHARE, LEFT_MAX_SECONDS) + 1e-6;

/* ---------------------------------------------------------------
   Watched. What was really played is kept in a hundred equal parts of the
   video, '1' for each that was played: so a part that is played ten times
   counts once, and what two devices tell adds up in any order.
---------------------------------------------------------------- */
export const PARTS = 100;
export const NO_PARTS = '0'.repeat(PARTS);
/** So many of them make "most of it": a student who skips the talk at the beginning has watched the move. */
export const WATCHED_PARTS = 60;

/** Adds what was played from one moment to another without a jump: the parts whose middle was passed. */
export function addPlayed(parts: string, from: number, to: number, length: number): string {
  if (!(length > 0 && to > from)) return parts;
  // The first part whose middle is after this moment.
  const next = (at: number) => Math.min(PARTS, Math.max(0, Math.floor((at / length) * PARTS - 0.5 + 1e-9) + 1));
  const [first, end] = [next(from), next(to)];
  return parts.slice(0, first) + '1'.repeat(end - first) + parts.slice(end);
}
export const countPlayed = (parts: string): number => parts.replaceAll('0', '').length;

/**
 * Whether a video counts as watched: its end was reached by playing, and most of
 * it was played, in any order and in as many sittings as it took.
 */
export const isWatched = ({ furthest, length, played }: { furthest: number; length: number; played: number }): boolean =>
  isAtEnd({ at: furthest, length }) && played >= WATCHED_PARTS;

/** Where a video that was left at this place opens: there, or (null) from its start, when it was hardly begun or is over. */
export const resumeFrom = (place: Place | null): number | null =>
  place && place.at >= STARTED_SECONDS && !isAtEnd(place) ? place.at : null;

/** '2:10 of 5:40' */
export const placeWords = ({ at, length }: Place): string => `${formatTime(at)} of ${formatTime(length)}`;
/** How much of the video that is, from 0 to 1. */
export const placeShare = ({ at, length }: Place): number => (length > 0 ? Math.min(1, Math.max(0, at / length)) : 0);

/** The line under the study controls when a video opens where it was left. */
export const resumeLine = (at: number, speed: number | null): string =>
  `You left off at ${formatTime(at)}${speed === null || speed === 1 ? '' : `, at ${speedLabel(speed).toLowerCase()}`}.`;

/* ---------------------------------------------------------------
   Whether where the video is now is the student's place. Not every moment of it
   is: who looks at the end for a second has not left off there.
---------------------------------------------------------------- */

/** What is played without a jump in between, up to now. */
export interface Run {
  from: number;
  to: number;
}
const runs = ({ from, to }: Run): number => to - from;

/** Whether a moment was played, and not only jumped to: at least a second has run since the last jump. */
export const isPlayed = (run: Run): boolean => runs(run) >= 1;

/** After a jump to the end so much of it must be played before that is where the student is. */
const END_SECONDS = 5;
export const isPlace = (run: Run, length: number): boolean => !isAtEnd({ at: run.from, length }) || runs(run) >= END_SECONDS;
/** Whether it was played to its very last moment. (Half a second of slack: browsers stop a hair before it.) */
export const isFinished = (run: Run, length: number): boolean => length - run.to <= 0.5 && isPlayed(run);

/**
 * A student who went to a moment that is named in a note ("0:12") is looking
 * something up: where they left off stays as it was, and its speed. Until they
 * watch on from there: so long without a jump (or half of a shorter video), or
 * past the place where they had left off. (What they play to the very end
 * counts for "watched" all the same: isFinished.)
 */
export const LOOK_SECONDS = 30;
export const watchesOn = (run: Run, length: number, left: number | null): boolean =>
  runs(run) >= Math.min(LOOK_SECONDS, length / 2) || (left !== null && run.from < left && run.to >= left);
/** Whether an address that asks for a moment (?t=72) is to be followed. The end or past it was no moment of this video: "class at 6:30". */
export const isInVideo = (asked: number | null, length: number | undefined): asked is number =>
  asked !== null && !(length !== undefined && asked >= length);

/* ---------------------------------------------------------------
   When the player tells the server. Seldom, and never without a reason.
---------------------------------------------------------------- */

/** The first time so long after play began (when a video played from its start counts as started), and then at most this often while it plays. */
export const FIRST_MS = 6_000;
export const EVERY_MS = 10_000;
/** Whether a playing video is to be told of now. */
export const isDue = (sinceLast: number, toldBefore: boolean): boolean => sinceLast >= (toldBefore ? EVERY_MS : FIRST_MS);

/** What the player tells. */
export interface Told {
  /** Where the video is; null while that is not the student's place. */
  at: number | null;
  /** The speed; null where there is none to choose. */
  speed: number | null;
  /** The parts that were played on this page. */
  parts: string;
  /** The furthest moment that was played since the last time it told (a look at the end is not one). */
  furthest: number;
}
/** Whether there is anything to tell: a second either way, another speed, a part that was not played before, or the end. */
export function isNews(told: Told | undefined, now: Told, length: number): boolean {
  const ends = ({ furthest }: Told) => isAtEnd({ at: furthest, length });
  if (!told) return now.at !== null || now.parts !== NO_PARTS;
  if (now.parts !== told.parts || (ends(now) && !ends(told))) return true;
  return now.at !== null && (told.at === null || Math.abs(now.at - told.at) >= 1 || now.speed !== told.speed);
}
