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

/** A video counts as watched once the furthest moment that was played is its end, or as good as its end. */
export const isWatched = (furthest: number, length: number): boolean => isAtEnd({ at: furthest, length });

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

/** Whether a moment was played, and not only jumped to: at least a second has run since the last jump. */
export const isPlayed = (landed: number, at: number): boolean => at - landed >= 1;

/* ---------------------------------------------------------------
   When the player tells the server. Seldom, and never without a reason.
---------------------------------------------------------------- */

/** The first time so long after play began (when a video played from its start counts as started), and then at most this often while it plays. */
export const FIRST_MS = 6_000;
export const EVERY_MS = 10_000;
/** Whether a playing video is to be told of now. */
export const isDue = (sinceLast: number, toldBefore: boolean): boolean => sinceLast >= (toldBefore ? EVERY_MS : FIRST_MS);

/** What the player tells: where it is, the furthest moment played, and the speed (null where there is none to choose). */
export interface Told {
  at: number;
  furthest: number;
  speed: number | null;
}
/** Whether anything has changed since the last time: a second either way, or the speed. */
export const isNews = (told: Told | undefined, now: Told): boolean =>
  !told || Math.abs(now.at - told.at) >= 1 || now.furthest - told.furthest >= 1 || now.speed !== told.speed;
