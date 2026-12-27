// The ranks students were given: every one is kept, with its date
// (student_promotions). The newest is the student's rank, which also stands on
// the student's own row (students.belt, stripes, promoted_on), where every page
// reads it. Whatever changes one changes the other, in one transaction.
import type postgres from 'postgres';
import { promotedProblem, promotionTo, sameRank, type BeltFields, type Rank, type Step } from '../lib/belts';
import { ensureSchema, sql } from './db';

export interface Promotion extends Rank {
  id: string;
  /** 'YYYY-MM-DD'; null when the coach did not say. */
  promotedOn: string | null;
  /** When it was written down here. */
  recordedAt: Date;
}

const rankOf = (row: { belt: string | null; stripes: number }): Rank | null => (row.belt ? { belt: row.belt, stripes: row.stripes } : null);

/** A student's promotions, the newest first: `db` is the transaction that has locked the student, when something hangs on them. */
export async function promotionsOf(studentId: string, db?: postgres.TransactionSql): Promise<Promotion[]> {
  await ensureSchema();
  const rows = await (db ?? sql())<{ id: string; belt: string; stripes: number; promoted_on: string | null; recorded_at: Date }[]>`
    select id, belt, stripes, to_char(promoted_on, 'YYYY-MM-DD') as promoted_on, recorded_at
    from student_promotions where student_id = ${studentId} order by id desc`;
  return rows.map((row) => ({ id: row.id, belt: row.belt, stripes: row.stripes, promotedOn: row.promoted_on, recordedAt: row.recorded_at }));
}

/** A student as the coach saw them when they chose to promote them. */
export interface Candidate {
  id: string;
  from: Rank | null;
}

/** What becomes of each when the promotion is done. */
export type Outcome = 'promote' | 'done' | 'changed' | 'early';

/**
 * Whether a student is promoted, now that it is their turn. 'done': they have
 * this very promotion already, because the form came twice or another coach
 * was quicker. 'changed': their rank is not the one the coach saw; one
 * more stripe on that would be one too many. 'early': the date lies before
 * `last`, the latest of their promotions that has one.
 */
export function outcomeFor(now: Rank | null, promotedOn: string | null, from: Rank | null, step: Step, date: string, last: string | null): Outcome {
  const next = promotionTo(from, step);
  if (!('to' in next)) return 'changed';
  if (sameRank(now, from)) return last && date < last ? 'early' : 'promote';
  return sameRank(now, next.to) && promotedOn === date ? 'done' : 'changed';
}

/** The latest date that is known of each student's promotions. One without a date says nothing of when it was. */
export async function lastDates(ids: readonly string[], db?: postgres.TransactionSql): Promise<Map<string, string>> {
  await ensureSchema();
  const rows = await (db ?? sql())<{ id: string; last: string }[]>`
    select student_id as id, to_char(max(promoted_on), 'YYYY-MM-DD') as last from student_promotions
    where student_id = any(${[...ids]}::uuid[]) and promoted_on is not null group by student_id`;
  return new Map(rows.map(({ id, last }) => [id, last]));
}

/** Who was not promoted after all, and why. */
export interface LeftOut {
  id: string;
  name: string;
  outcome: 'changed' | 'early';
  /** Their rank now, and the date that is known of their last promotion. */
  now: Rank | null;
  last: string | null;
}

/**
 * Promotes students, all by the same step, dated `date`. The students are locked
 * first and each is looked at then, so whatever happens to them at the same
 * moment comes before or after, never in between. All of them in one transaction,
 * without those whose turn it is not any more (outcomeFor). The caller has
 * checked that the date is a day, and not one ahead.
 */
export async function promote(candidates: readonly Candidate[], step: Step, date: string): Promise<{ promoted: number; left: LeftOut[] }> {
  await ensureSchema();
  const from = new Map(candidates.map((one) => [one.id, one.from]));
  return sql().begin(async (tx) => {
    const rows = await tx<{ id: string; name: string; belt: string | null; stripes: number; promoted_on: string | null }[]>`
      select id, name, belt, stripes, to_char(promoted_on, 'YYYY-MM-DD') as promoted_on
      from students where id = any(${[...from.keys()]}::uuid[]) order by id for update`;
    const dates = await lastDates([...from.keys()], tx);
    const all = rows.map((row) => {
      const [now, last] = [rankOf(row), dates.get(row.id) ?? null];
      return { id: row.id, name: row.name, now, last, outcome: outcomeFor(now, row.promoted_on, from.get(row.id) ?? null, step, date, last) };
    });
    const ids = all.filter(({ outcome }) => outcome === 'promote').map(({ id }) => id);
    if (ids.length > 0) {
      await tx`
        update students set ${step === 'stripe' ? tx`stripes = stripes + 1` : tx`belt = ${step}, stripes = 0`}, promoted_on = ${date}
        where id = any(${ids}::uuid[])`;
      await tx`
        insert into student_promotions (student_id, belt, stripes, promoted_on)
        select id, belt, stripes, promoted_on from students where id = any(${ids}::uuid[])`;
    }
    const left = all.filter((one): one is LeftOut => one.outcome === 'changed' || one.outcome === 'early');
    return { promoted: rows.length - left.length, left };
  });
}

/**
 * Takes a student's last promotion back: they have the rank before it again, or
 * none if it was the first. False when the one that is named is not the last
 * any more, or was put right since (correctLast gives it another id).
 */
export async function takeBack(studentId: string, promotionId: string): Promise<boolean> {
  await ensureSchema();
  return sql().begin(async (tx) => {
    await tx`select 1 from students where id = ${studentId} for update`;
    const [last, before] = await tx<{ id: string }[]>`
      select id from student_promotions where student_id = ${studentId} order by id desc limit 2`;
    if (last?.id !== promotionId) return false;
    await tx`delete from student_promotions where id = ${last.id}`;
    if (before) {
      await tx`
        update students s set belt = p.belt, stripes = p.stripes, promoted_on = p.promoted_on
        from student_promotions p where p.id = ${before.id} and s.id = ${studentId}`;
    } else {
      await tx`update students set belt = null, stripes = 0, promoted_on = null where id = ${studentId}`;
    }
    return true;
  });
}

/** What is wrong with a rank that a coach puts right, in words for staff, or null. `history` is what the student has now. */
export function correctionProblem(typed: BeltFields, history: readonly Promotion[], today: string): string | null {
  const [, before] = history;
  if (!typed.belt) {
    return before ? 'This student has more than one promotion. Take them back one by one below, the last one first.' : null;
  }
  return promotedProblem(typed.promotedOn ?? '', today, before?.promotedOn);
}

/**
 * Puts the last promotion right, or writes the first one down; no belt takes it
 * away. In the transaction that changes the student's own row, which is locked.
 * The corrected one gets a new id: an "Undo" from before is for a promotion that
 * is not there any more, and must not take this one.
 */
export async function correctLast(tx: postgres.TransactionSql, studentId: string, { belt, stripes, promotedOn }: BeltFields, last: Promotion | undefined): Promise<void> {
  if (last) await tx`delete from student_promotions where id = ${last.id}`;
  if (!belt) return;
  await tx`
    insert into student_promotions (student_id, belt, stripes, promoted_on, recorded_at)
    values (${studentId}, ${belt}, ${stripes}, ${promotedOn}, ${last?.recordedAt ?? new Date()})`;
}
