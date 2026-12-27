// The ranks students were given: every one is kept, with its date
// (student_promotions). The newest is the student's rank, which also stands on
// the student's own row (students.belt, stripes, promoted_on), where every page
// reads it. Whatever changes one changes the other, in one transaction.
import type postgres from 'postgres';
import { promotionTo, sameRank, type Rank, type Step } from '../lib/belts';
import { ensureSchema, sql } from './db';
import type { BeltFields } from './students';

export interface Promotion extends Rank {
  id: string;
  /** 'YYYY-MM-DD'; null when the coach did not say. */
  promotedOn: string | null;
  /** When it was written down here. */
  recordedAt: Date;
}

const rankOf = (row: { belt: string | null; stripes: number }): Rank | null => (row.belt ? { belt: row.belt, stripes: row.stripes } : null);

/** A student's promotions, the newest first. */
export async function promotionsOf(studentId: string): Promise<Promotion[]> {
  await ensureSchema();
  const rows = await sql()<{ id: string; belt: string; stripes: number; promoted_on: string | null; recorded_at: Date }[]>`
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
export type Outcome = 'promote' | 'done' | 'changed';

/**
 * Whether a student is promoted, now that it is their turn. 'done': they have
 * this very promotion already, because the form came twice or another coach
 * was quicker. 'changed': their rank is not the one the coach saw; one
 * more stripe on that would be one too many.
 */
export function outcomeFor(now: Rank | null, promotedOn: string | null, from: Rank | null, step: Step, date: string): Outcome {
  const next = promotionTo(from, step);
  if (!('to' in next)) return 'changed';
  if (sameRank(now, from)) return 'promote';
  return sameRank(now, next.to) && promotedOn === date ? 'done' : 'changed';
}

/**
 * Promotes students, all by the same step, dated `date`. All of them in one
 * transaction, with those left out whose rank somebody changed meanwhile
 * (their names). The caller has checked the date and the step.
 */
export async function promote(candidates: readonly Candidate[], step: Step, date: string): Promise<{ promoted: number; changed: string[] }> {
  await ensureSchema();
  const from = new Map(candidates.map((one) => [one.id, one.from]));
  return sql().begin(async (tx) => {
    const rows = await tx<{ id: string; name: string; belt: string | null; stripes: number; promoted_on: string | null }[]>`
      select id, name, belt, stripes, to_char(promoted_on, 'YYYY-MM-DD') as promoted_on
      from students where id = any(${[...from.keys()]}::uuid[]) order by id for update`;
    const outcomes = rows.map((row) => ({ row, outcome: outcomeFor(rankOf(row), row.promoted_on, from.get(row.id) ?? null, step, date) }));
    const ids = outcomes.filter(({ outcome }) => outcome === 'promote').map(({ row }) => row.id);
    if (ids.length > 0) {
      await tx`
        update students set ${step === 'stripe' ? tx`stripes = stripes + 1` : tx`belt = ${step}, stripes = 0`}, promoted_on = ${date}
        where id = any(${ids}::uuid[])`;
      await tx`
        insert into student_promotions (student_id, belt, stripes, promoted_on)
        select id, belt, stripes, promoted_on from students where id = any(${ids}::uuid[])`;
    }
    const changed = outcomes.filter(({ outcome }) => outcome === 'changed').map(({ row }) => row.name);
    return { promoted: rows.length - changed.length, changed };
  });
}

/**
 * Takes a student's last promotion back: they have the rank before it again, or
 * none if it was the first. False when it is not their last one any more.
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

/**
 * Keeps the history in step with a rank that staff put right on the edit form,
 * in the transaction that saves it: the last promotion says the same, or is
 * the first one written down. No belt takes the last one away.
 */
export async function correctLast(tx: postgres.TransactionSql, studentId: string, { belt, stripes, promotedOn }: BeltFields): Promise<void> {
  const last = tx`select id from student_promotions where student_id = ${studentId} order by id desc limit 1`;
  if (!belt) {
    await tx`delete from student_promotions where id = (${last})`;
    return;
  }
  const rows = await tx`
    update student_promotions set belt = ${belt}, stripes = ${stripes}, promoted_on = ${promotedOn} where id = (${last}) returning 1`;
  if (rows.length === 0) {
    await tx`
      insert into student_promotions (student_id, belt, stripes, promoted_on) values (${studentId}, ${belt}, ${stripes}, ${promotedOn})`;
  }
}
