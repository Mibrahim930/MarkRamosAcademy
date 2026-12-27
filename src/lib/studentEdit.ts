// Two coaches on one student (/admin/students/, "Edit"). The form says what it
// showed when it was opened. Only what this coach changed is saved, so a page
// left open puts nothing back that somebody else has put right since; and where
// both changed the same thing, nothing is saved before the coach has been shown
// what it says now. Pure rules: no database.

/** What the edit form shows, each in one word. The belt goes with its stripes and date (beltKey in belts.ts). */
export interface Shown {
  name: string;
  email: string;
  belt: string;
}
export type Part = keyof Shown;
const PARTS = ['name', 'email', 'belt'] as const satisfies readonly Part[];

/** What the coach changed in the form; what of that somebody else has changed too; and what else somebody has changed. */
export function editOf(was: Shown, typed: Shown, now: Shown): { changed: Part[]; clashes: Part[]; others: Part[] } {
  const changed = PARTS.filter((part) => typed[part] !== was[part]);
  const moved = PARTS.filter((part) => now[part] !== was[part]);
  return {
    changed,
    // Both typed the same: there is nothing to choose between.
    clashes: changed.filter((part) => moved.includes(part) && now[part] !== typed[part]),
    others: moved.filter((part) => !changed.includes(part)),
  };
}

/** A student as they are, in one word: "Save mine anyway" says which one it saves over, and saves over no later one. */
export const shownKey = ({ name, email, belt }: Shown): string => JSON.stringify([name, email, belt]);
