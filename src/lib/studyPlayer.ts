// The sums and words behind the study controls under a class video
// (src/components/students/StudyPlayer.astro). Pure functions only, so they
// can be tested without a browser. Times are in seconds, as a video gives them.

/** The shortest part that can be repeated. */
export const LOOP_MIN_SECONDS = 0.5;
export const BACK_SECONDS = 5;

/** A part of the video that repeats. */
export interface Loop {
  start: number;
  end: number;
}

/** A slow-speed button turns its speed on, and back to normal when pressed again. */
export const nextSpeed = (current: number, pressed: number): number => (current === pressed ? 1 : pressed);

/** The speed in words. The browser's own menu may set one we do not offer. */
export function speedLabel(speed: number): string {
  if (speed === 1) return 'Normal speed';
  if (speed === 0.5) return 'Half speed';
  if (speed === 0.25) return 'Quarter speed';
  return `${Number(speed.toFixed(2))} times normal speed`;
}

/** '0:07', '12:30', '1:02:03'. With `tenths`: '0:07.4'. */
export function formatTime(seconds: number, tenths = false): string {
  const whole = Number.isFinite(seconds) ? Math.max(0, seconds) : 0;
  // Cut, never rounded up, as the browser's own clock does it. The small
  // addition undoes binary fractions: 7.3 is stored a hair under 7.3.
  const cut = Math.floor(whole * 10 + 1e-6);
  const total = Math.floor(cut / 10);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = String(total % 60).padStart(2, '0');
  const clock = h > 0 ? `${h}:${String(m).padStart(2, '0')}:${s}` : `${m}:${s}`;
  return tenths ? `${clock}.${cut % 10}` : clock;
}

/** '0:12 to 0:19'; to the tenth when both ends fall in the same second. */
export function loopTimes(loop: Loop): string {
  const tenths = formatTime(loop.start) === formatTime(loop.end);
  return `${formatTime(loop.start, tenths)} to ${formatTime(loop.end, tenths)}`;
}

/** Keeps a moment inside the video. The length is not known (NaN) until it has loaded. */
export function clampTime(seconds: number, duration: number): number {
  const time = Number.isFinite(seconds) ? Math.max(0, seconds) : 0;
  return Number.isFinite(duration) && duration > 0 ? Math.min(time, duration) : time;
}

/** The part from start to end, or null when the end is not far enough after the start. */
export function makeLoop(start: number, end: number, duration: number): Loop | null {
  const loop = { start: clampTime(start, duration), end: clampTime(end, duration) };
  // A hair of slack, so that exactly half a second is never refused for a rounding error.
  return loop.end - loop.start >= LOOP_MIN_SECONDS - 1e-6 ? loop : null;
}

/**
 * Whether a moment the student went to by hand is past the part being
 * repeated. The loop then waits: pulling them back at once would make it
 * impossible to choose a later end.
 */
export const pastLoop = (time: number, loop: Loop | null): boolean => loop !== null && time > loop.end;

/** Where to go back to when a looped part has reached its end; null to play on. A waiting loop never pulls back. */
export const loopReturn = (time: number, loop: Loop | null, waiting = false): number | null =>
  loop && !waiting && time >= loop.end ? loop.start : null;

/**
 * What "Start here" does at this moment. While a part repeats it moves that
 * part's beginning; past the part's end it begins a new one. Null when it
 * would leave the part too short, or no room for one before the video ends.
 */
export function markStart(time: number, loop: Loop | null, duration: number): { start: number; loop: Loop | null } | null {
  const start = clampTime(time, duration);
  if (!loop || start >= loop.end) {
    const room = Number.isFinite(duration) && duration > 0 ? duration - start : Infinity;
    return room >= LOOP_MIN_SECONDS - 1e-6 ? { start, loop: null } : null;
  }
  const moved = makeLoop(start, loop.end, duration);
  return moved && { start: moved.start, loop: moved };
}

/** Five seconds back: never before the video, nor before the part being repeated. */
export function backTime(time: number, loop: Loop | null): number {
  const floor = loop && time >= loop.start ? loop.start : 0;
  return Math.max(floor, time - BACK_SECONDS);
}

/** How the study controls stand, for the line under them. */
export interface StudyState {
  /** Null until the student has changed it: normal speed needs no words. */
  speed: number | null;
  start: number | null;
  loop: Loop | null;
  /** The student has gone past the loop's end by hand (see pastLoop). */
  waiting: boolean;
}

/** The line under the study controls. `note` is a problem, or what just happened; it never replaces what is still set. */
export function statusLine({ speed, start, loop, waiting }: StudyState, note = ''): string {
  let marks = '';
  if (loop && waiting) marks = `The loop from ${loopTimes(loop)} is waiting. Press End here to make this its new end.`;
  else if (loop) marks = `Looping ${loopTimes(loop)}.`;
  else if (start !== null) marks = `Start marked at ${formatTime(start)}. Press End here where the part ends.`;
  return [speed === null ? '' : `${speedLabel(speed)}.`, marks, note].filter(Boolean).join(' ');
}
