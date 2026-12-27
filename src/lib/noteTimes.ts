// A moment of the video in a student's note: "0:12", typed by hand or put in by
// a button. A note stays plain text; the times are found when it is shown.
// Pure functions only: no database, no Astro, no browser.
import { firstLines } from './studentCards';
import { formatTime } from './studyPlayer';

/** A piece of a note: words, or a moment of the video in whole seconds. */
export interface NotePart {
  text: string;
  time?: number;
}

// "0:12", "12:05", "1:02:03". Not a piece of a longer number, nor the time of
// day ("6:30 pm").
const TIME = /(?<![\d:.])(?:(\d{1,2}):)?(\d{1,3}):([0-5]\d)(?![\d:]|\s?[ap]\.?m\b)/gi;

/** "Class at 6:30": as the clock says it. "at 0:12" it never does. */
const ON_THE_CLOCK = /\bat\s+$/i;

/**
 * Splits a note into words and moments, in order. Nothing is ever dropped. A
 * time at the video's end or past it is only words. Where the length is not
 * known (NaN or undefined), so is one that reads like the time of day.
 */
export function noteParts(note: string, length = NaN): NotePart[] {
  const parts: NotePart[] = [];
  let at = 0;
  for (const match of note.matchAll(TIME)) {
    const [text, hours, minutes, seconds] = match;
    if (hours && !/^[0-5]\d$/.test(minutes)) continue; // "1:2:03" is no time
    const time = Number(hours ?? 0) * 3600 + Number(minutes) * 60 + Number(seconds);
    if (time >= length) continue;
    if (Number.isNaN(length) && !hours && Number(minutes) >= 1 && Number(minutes) <= 12 && ON_THE_CLOCK.test(note.slice(0, match.index))) continue;
    if (match.index > at) parts.push({ text: note.slice(at, match.index) });
    parts.push({ text, time });
    at = match.index + text.length;
  }
  if (at < note.length) parts.push({ text: note.slice(at) });
  return parts;
}

/** The moments in a note, each once, in the order they are written. */
export const noteTimes = (note: string, length?: number): number[] => [
  ...new Set(noteParts(note, length).flatMap(({ time }) => time ?? [])),
];

/**
 * What a press of "Add time" puts into the note between what stands before and
 * after the cursor: the time and a space, apart from the word before it.
 */
export function timeToAdd(seconds: number, before: string, after: string): string {
  return `${/\S$/.test(before) ? ' ' : ''}${formatTime(seconds)}${after.startsWith(' ') ? '' : ' '}`;
}

/** The address of a post that opens at a moment of its video. */
export const postAt = (id: string, time: number): string => `/students/post/${id}/?t=${time}`;

/** The moment an address asks for (?t=72), or null. */
export function timeAsked(search: string): number | null {
  const asked = new URLSearchParams(search).get('t');
  return asked && /^\d{1,5}$/.test(asked) ? Number(asked) : null;
}

/**
 * A note for a card: about four lines of it, as `firstLines` gives them. It is
 * cut here and not by the browser, so that no time in it is a link that the
 * keyboard finds and the eye does not.
 */
export function shortNote(note: string, lines = 4, width = 40): string {
  const all = firstLines(note).split('\n');
  const shown: string[] = [];
  let room = lines;
  for (const line of all) {
    if (room === 0) return `${shown.join('\n')} …`;
    const takes = Math.max(1, Math.ceil(line.length / width));
    if (takes > room) {
      const words = line.slice(0, room * width);
      return `${[...shown, words.slice(0, words.lastIndexOf(' ') > 0 ? words.lastIndexOf(' ') : undefined)].join('\n')} …`;
    }
    shown.push(line);
    room -= takes;
  }
  return shown.join('\n');
}
