// Booking storage: every read and write of the `bookings` table.
// Other modules (email, scheduler, admin) import from here.
import { randomBytes } from 'node:crypto';
import type postgres from 'postgres';
import type { ProgramSlug } from '../data/programs';
import { ensureSchema, sql } from './db';
import { academyParts, addDays } from './time';
import type { Booking, BookingStatus, Experience, NewBookingInput, Slot, Style, Who } from './types';

interface BookingRow {
  id: string;
  token: string;
  created_at: Date;
  who: Who;
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
  child_name: string | null;
  child_age: number | null;
  experience: Experience;
  class_date: string;
  class_start: string;
  class_end: string;
  class_name: string;
  program: ProgramSlug;
  style: string;
  starts_at: Date;
  status: BookingStatus;
  notes: string | null;
  confirmation_sent_at: Date | null;
  owner_notified_at: Date | null;
  reminder_sent_at: Date | null;
  followup_sent_at: Date | null;
  confirmation_failed_at: Date | null;
}

const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;

/** Bookings one email address may make (cancelled ones included) in any rolling window. */
export const EMAIL_BOOKING_LIMIT = 3;
export const EMAIL_BOOKING_WINDOW_DAYS = 30;
/** New bookings the whole site accepts in any rolling 24 hours before asking people to call. */
export const SITE_BOOKING_LIMIT = 50;

// Advisory lock taken by every booking insert so the site-wide count cannot be
// overrun by simultaneous requests. The two-key form keeps it apart from the
// single-key per-email locks.
const SITE_LOCK = [0x4d5241, 1] as const; // 'MRA', bookings

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
/** Stands in for personal data removed from email_log rows. */
const REDACTED = '[deleted]';

const emailColumn = {
  confirmation: 'confirmation_sent_at',
  owner: 'owner_notified_at',
  reminder: 'reminder_sent_at',
  followup: 'followup_sent_at',
} as const;

// class_date is cast to text so it stays a plain academy-local date and never
// passes through a JavaScript Date (which would shift it by the server's zone).
const columns = (db: postgres.ISql = sql()) => db`
  id, token, created_at, who, first_name, last_name, email, phone, child_name, child_age,
  experience, class_date::text as class_date, class_start, class_end, class_name, program, style,
  starts_at, status, notes, confirmation_sent_at, owner_notified_at, reminder_sent_at, followup_sent_at,
  confirmation_failed_at
`;

function toBooking(r: BookingRow): Booking {
  return {
    id: r.id,
    token: r.token,
    createdAt: r.created_at,
    who: r.who,
    firstName: r.first_name,
    lastName: r.last_name,
    email: r.email,
    phone: r.phone,
    childName: r.child_name,
    childAge: r.child_age,
    experience: r.experience,
    classDate: r.class_date,
    classStart: r.class_start,
    classEnd: r.class_end,
    className: r.class_name,
    program: r.program,
    // The column is plain text; only the timetable's styles are ever written to it.
    style: r.style as Style,
    startsAt: r.starts_at,
    status: r.status,
    notes: r.notes,
    confirmationSentAt: r.confirmation_sent_at,
    ownerNotifiedAt: r.owner_notified_at,
    reminderSentAt: r.reminder_sent_at,
    followupSentAt: r.followup_sent_at,
    confirmationFailedAt: r.confirmation_failed_at,
  };
}

const first = (rows: readonly BookingRow[]): Booking | null => (rows.length ? toBooking(rows[0]) : null);

async function insertBooking(db: postgres.ISql, input: NewBookingInput, slot: Slot): Promise<Booking> {
  const token = randomBytes(24).toString('base64url'); // 32 url-safe characters
  const rows = await db<BookingRow[]>`
    insert into bookings (
      token, who, first_name, last_name, email, phone, child_name, child_age, experience,
      class_date, class_start, class_end, class_name, program, style, starts_at
    ) values (
      ${token}, ${input.who}, ${input.firstName}, ${input.lastName}, ${input.email}, ${input.phone},
      ${input.childName}, ${input.childAge}, ${input.experience},
      ${slot.date}::date, ${slot.start}, ${slot.end}, ${slot.name}, ${slot.program}, ${slot.style}, ${slot.startsAt}
    )
    returning ${columns(db)}
  `;
  return toBooking(rows[0]);
}

export type CreateBookingResult =
  | { status: 'created'; booking: Booking }
  /** The email already has an upcoming class; that booking is returned and nothing is stored. */
  | { status: 'duplicate'; booking: Booking }
  /** The email has made EMAIL_BOOKING_LIMIT bookings in the window. */
  | { status: 'email_limit' }
  /** The site has taken SITE_BOOKING_LIMIT bookings in the last 24 hours. */
  | { status: 'site_limit' };

/**
 * Book the slot unless the email already has an upcoming class or a limit is
 * reached. The checks and the insert run in one transaction holding a lock on
 * the lower-cased email (then one site-wide lock for the daily count), so
 * simultaneous requests are handled one after another and at most one of
 * them can create a booking.
 */
export async function createBookingIfNone(
  input: NewBookingInput,
  slot: Slot,
  now: Date = new Date(),
): Promise<CreateBookingResult> {
  await ensureSchema();
  return sql().begin(async (tx): Promise<CreateBookingResult> => {
    await tx`select pg_advisory_xact_lock(hashtext(lower(${input.email})))`;

    const existing = first(
      await tx<BookingRow[]>`
        select ${columns(tx)} from bookings
        where lower(email) = lower(${input.email}) and status <> 'cancelled' and starts_at > ${now}
        order by starts_at
        limit 1
      `,
    );
    if (existing) return { status: 'duplicate', booking: existing };

    const since = new Date(now.getTime() - EMAIL_BOOKING_WINDOW_DAYS * DAY);
    const [{ count: byEmail }] = await tx<{ count: number }[]>`
      select count(*)::int as count from bookings
      where lower(email) = lower(${input.email}) and created_at > ${since}
    `;
    if (byEmail >= EMAIL_BOOKING_LIMIT) return { status: 'email_limit' };

    await tx`select pg_advisory_xact_lock(${SITE_LOCK[0]}::int, ${SITE_LOCK[1]}::int)`;
    const [{ count: recent }] = await tx<{ count: number }[]>`
      select count(*)::int as count from bookings where created_at > ${new Date(now.getTime() - DAY)}
    `;
    if (recent >= SITE_BOOKING_LIMIT) return { status: 'site_limit' };

    return { status: 'created', booking: await insertBooking(tx, input, slot) };
  });
}

export async function getBookingByToken(token: string): Promise<Booking | null> {
  await ensureSchema();
  return first(await sql()<BookingRow[]>`select ${columns()} from bookings where token = ${token}`);
}

export async function getBookingById(id: string): Promise<Booking | null> {
  if (!UUID.test(id)) return null;
  await ensureSchema();
  return first(await sql()<BookingRow[]>`select ${columns()} from bookings where id = ${id}`);
}

/**
 * Mark a booking cancelled. Returns the updated booking, or null if the token is unknown.
 * Only a 'booked' booking changes; one already cancelled, attended or marked a
 * no-show is returned as it is.
 */
export async function cancelBooking(token: string): Promise<Booking | null> {
  await ensureSchema();
  const updated = first(
    await sql()<BookingRow[]>`
      update bookings set status = 'cancelled'
      where token = ${token} and status = 'booked'
      returning ${columns()}
    `,
  );
  return updated ?? getBookingByToken(token);
}

/** Bookings ordered by class start (ascending). All filters optional. */
export async function listBookings(opts: {
  from?: Date;
  to?: Date;
  status?: BookingStatus;
  limit?: number;
}): Promise<Booking[]> {
  await ensureSchema();
  const db = sql();
  const rows = await db<BookingRow[]>`
    select ${columns()} from bookings
    where true
      ${opts.from ? db`and starts_at >= ${opts.from}` : db``}
      ${opts.to ? db`and starts_at < ${opts.to}` : db``}
      ${opts.status ? db`and status = ${opts.status}` : db``}
    order by starts_at, created_at
    ${opts.limit ? db`limit ${opts.limit}` : db``}
  `;
  return rows.map(toBooking);
}

/** Bookings with status 'booked' whose class is on this academy-local date ('YYYY-MM-DD'), by start time. */
export async function bookingsOnDate(date: string): Promise<Booking[]> {
  await ensureSchema();
  const rows = await sql()<BookingRow[]>`
    select ${columns()} from bookings
    where class_date = ${date}::date and status = 'booked'
    order by starts_at, created_at
  `;
  return rows.map(toBooking);
}

/**
 * Bookings with status 'booked' on any of these academy-local dates, by start
 * time: for the closed-days page, which lists who to call when a day is
 * closed after people booked it.
 */
export async function bookedOnDates(dates: string[]): Promise<Booking[]> {
  if (!dates.length) return [];
  await ensureSchema();
  const db = sql();
  const rows = await db<BookingRow[]>`
    select ${columns()} from bookings
    where class_date::text in ${db(dates)} and status = 'booked'
    order by starts_at, created_at
  `;
  return rows.map(toBooking);
}

/** Staff update of status and/or notes. Returns null if the id is unknown. */
export async function updateBooking(
  id: string,
  patch: { status?: BookingStatus; notes?: string | null },
): Promise<Booking | null> {
  if (!UUID.test(id)) return null;
  const changes: { status?: BookingStatus; notes?: string | null } = {};
  if (patch.status !== undefined) changes.status = patch.status;
  if (patch.notes !== undefined) changes.notes = patch.notes;
  const keys = Object.keys(changes) as (keyof typeof changes)[];
  if (!keys.length) return getBookingById(id);

  await ensureSchema();
  const db = sql();
  return first(
    await db<BookingRow[]>`
      update bookings set ${db(changes, keys)}
      where id = ${id}
      returning ${columns()}
    `,
  );
}

/**
 * Permanently delete a booking, for when someone asks for their details to be
 * removed. Its email_log rows stay as history (the foreign key sets their
 * booking_id to null) but lose the address and subject line, which can carry
 * the visitor's name. Returns false if the id is unknown.
 */
export async function deleteBooking(id: string): Promise<boolean> {
  if (!UUID.test(id)) return false;
  await ensureSchema();
  return sql().begin(async (tx) => {
    await tx`
      update email_log set to_email = ${REDACTED}, subject = ${REDACTED}, error = null
      where booking_id = ${id}
    `;
    const deleted = await tx`delete from bookings where id = ${id} returning id`;
    return deleted.length > 0;
  });
}

/**
 * Retention: delete bookings whose class started more than `months` months
 * before `now` (anonymising their email_log rows as deleteBooking does), and
 * email_log rows older than the same cutoff. Returns the number of bookings deleted.
 */
export async function purgeOldBookings(now: Date, months = 24): Promise<number> {
  if (!Number.isInteger(months) || months < 1) throw new RangeError('months must be a whole number of at least 1');
  if (Number.isNaN(now.getTime())) throw new RangeError('now must be a valid date');
  await ensureSchema();
  return sql().begin(async (tx) => {
    const [{ cutoff }] = await tx<{ cutoff: Date }[]>`
      select ${now}::timestamptz - make_interval(months => ${months}::int) as cutoff
    `;
    await tx`
      update email_log set to_email = ${REDACTED}, subject = ${REDACTED}, error = null
      where booking_id in (select id from bookings where starts_at < ${cutoff})
    `;
    const deleted = await tx`delete from bookings where starts_at < ${cutoff} returning id`;
    await tx`delete from email_log where created_at < ${cutoff}`;
    return deleted.length;
  });
}

/**
 * Record that the visitor's confirmation email could not be sent, so the
 * admin list can flag the booking. A later successful send clears it.
 */
export async function markConfirmationFailed(id: string): Promise<void> {
  if (!UUID.test(id)) return;
  await ensureSchema();
  await sql()`update bookings set confirmation_failed_at = now() where id = ${id}`;
}

/** Record that an email of this kind went out for the booking. */
export async function markEmailSent(
  id: string,
  kind: 'confirmation' | 'owner' | 'reminder' | 'followup',
): Promise<void> {
  if (!UUID.test(id)) return;
  await ensureSchema();
  const db = sql();
  if (kind === 'confirmation') {
    await db`update bookings set confirmation_sent_at = now(), confirmation_failed_at = null where id = ${id}`;
  } else {
    await db`update bookings set ${db(emailColumn[kind])} = now() where id = ${id}`;
  }
}

/**
 * Bookings due a "see you tomorrow" reminder: status 'booked', no reminder
 * sent, class starts between 1 and 24 hours after `now`, and the booking was
 * made at least 30 hours before the class (a later booking's confirmation
 * already serves as the reminder).
 */
export async function dueReminders(now: Date): Promise<Booking[]> {
  await ensureSchema();
  const rows = await sql()<BookingRow[]>`
    select ${columns()} from bookings
    where status = 'booked'
      and reminder_sent_at is null
      and starts_at >= ${new Date(now.getTime() + HOUR)}
      and starts_at <= ${new Date(now.getTime() + 24 * HOUR)}
      and created_at <= starts_at - interval '30 hours'
    order by starts_at
  `;
  return rows.map(toBooking);
}

/** Follow-ups go between these academy-local times, never at night. */
export const FOLLOWUP_FROM = '10:00';
export const FOLLOWUP_UNTIL = '21:00';
/** No follow-up once the class started this long ago. */
const FOLLOWUP_WINDOW_HOURS = 72;

/**
 * True when the "how was it?" follow-up may go at `now`: on the day after the
 * class or later, between 10am and 9pm academy time, and within 72 hours of
 * the class starting. The first scheduler run from 10am the next day sends it.
 */
export function followupDue(b: Pick<Booking, 'classDate' | 'startsAt'>, now: Date): boolean {
  const { date, time } = academyParts(now);
  const started = b.startsAt.getTime();
  return (
    date >= addDays(b.classDate, 1) &&
    time >= FOLLOWUP_FROM &&
    time < FOLLOWUP_UNTIL &&
    started <= now.getTime() &&
    started >= now.getTime() - FOLLOWUP_WINDOW_HOURS * HOUR
  );
}

/**
 * Bookings due a "how was it?" follow-up: status 'booked' or 'attended' (staff
 * often do not mark attendance; the email's wording allows for a no-show), no
 * follow-up sent, and followupDue at `now`.
 */
export async function dueFollowups(now: Date): Promise<Booking[]> {
  await ensureSchema();
  const rows = await sql()<BookingRow[]>`
    select ${columns()} from bookings
    where status in ('booked', 'attended')
      and followup_sent_at is null
      and starts_at >= ${new Date(now.getTime() - FOLLOWUP_WINDOW_HOURS * HOUR)}
      and starts_at <= ${now}
    order by starts_at
  `;
  return rows.map(toBooking).filter((b) => followupDue(b, now));
}
