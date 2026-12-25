// The next few classes from now, for the student home. Unlike the free-week
// booking (src/server/slots.ts) this keeps a class that is about to start or
// already running, and classes that are not part of the free week: a student
// can walk into all of them. All arithmetic is in academy time. Pure: the
// timetable, the closed days and the time are handed in.
import type { ClassSlot } from '../data/schedule';
import type { ClosedDay } from '../server/closures';
import { academyParts, academyToUtc, addDays, weekdayOf } from '../server/time';

/** How far to look past today, or past the last closed day if that is later: enough for a class held once a week. */
const LOOK_AHEAD_DAYS = 28;

export type NextClass =
  | {
      type: 'class';
      date: string; // 'YYYY-MM-DD', academy local
      start: string; // 'HH:MM'
      end: string;
      name: string;
      style: string;
      /** It has started and not finished. */
      now: boolean;
    }
  | {
      type: 'closed';
      date: string;
      /** The last day, when several closed days with the same reason follow each other. */
      until: string;
      reason: string | null;
    };

/**
 * The next `count` classes, soonest first, with any closed day that comes
 * before the last of them in its place. A closed day is listed only while it
 * would still have had a class, and does not count towards `count`.
 */
export function nextClasses(
  classes: readonly ClassSlot[],
  closed: Iterable<ClosedDay>,
  now: Date = new Date(),
  count = 3,
): NextClass[] {
  const today = academyParts(now).date;
  const closedOn = new Map([...closed].map((c) => [c.date, c]));
  const list: NextClass[] = [];
  if (classes.length === 0) return list;
  let found = 0;

  // From the last closed day, so that a long closure is followed to its end.
  const horizon = addDays([today, ...closedOn.keys()].reduce((a, b) => (a > b ? a : b)), LOOK_AHEAD_DAYS);
  for (let date = today; date <= horizon && found < count; date = addDays(date, 1)) {
    const weekday = weekdayOf(date);
    const ahead = classes
      .filter((c) => c.day === weekday && academyToUtc(date, c.end) > now)
      .sort((a, b) => a.start.localeCompare(b.start) || a.name.localeCompare(b.name));
    const closure = closedOn.get(date);
    if (closure) {
      const last = list.at(-1);
      // A day without classes inside a closure is part of it; on its own it is not worth a line.
      if (last?.type === 'closed' && last.reason === closure.reason) last.until = date;
      else if (ahead.length > 0) list.push({ type: 'closed', date, until: date, reason: closure.reason });
      continue;
    }
    for (const c of ahead.slice(0, count - found)) {
      found++;
      list.push({
        type: 'class',
        date,
        start: c.start,
        end: c.end,
        name: c.name,
        style: c.style,
        now: academyToUtc(date, c.start) <= now,
      });
    }
  }
  return list;
}
