// Postgres access. One shared connection pool, and a schema that is created
// on first use so a fresh database needs no manual setup.
import postgres from 'postgres';
import { config } from './config';

let client: postgres.Sql | undefined;
let schemaReady: Promise<void> | undefined;

export const hasDb = () => Boolean(config.databaseUrl);

/** The shared SQL client. Throws if DATABASE_URL is not configured. */
export function sql(): postgres.Sql {
  if (!config.databaseUrl) throw new Error('DATABASE_URL is not set');
  client ??= postgres(config.databaseUrl, {
    max: 5,
    idle_timeout: 20,
    connect_timeout: 15,
    onnotice: () => {},
  });
  return client;
}

/** Thrown by withTimeout when the wait runs out. */
export class TimeoutError extends Error {}

/**
 * Resolves with `work`, or rejects with a TimeoutError if it has not settled
 * within `ms`. For reads that a page or health check waits on: a slow or unreachable
 * database must not hold a response for the pool's 15 s connect timeout.
 * The query itself keeps running; only the wait is cut short.
 */
export function withTimeout<T>(work: Promise<T>, ms: number, what = 'database query'): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const deadline = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new TimeoutError(`${what} took longer than ${ms} ms`)), ms);
  });
  return Promise.race([work, deadline]).finally(() => clearTimeout(timer));
}

const SCHEMA = `
create table if not exists bookings (
  id uuid primary key default gen_random_uuid(),
  token text not null unique,
  created_at timestamptz not null default now(),
  who text not null check (who in ('adult','child','both')),
  first_name text not null,
  last_name text not null,
  email text not null,
  phone text not null,
  child_name text,
  child_age int,
  experience text not null default 'none' check (experience in ('none','some','belt')),
  class_date date not null,
  class_start text not null,
  class_end text not null,
  class_name text not null,
  program text not null,
  style text not null,
  starts_at timestamptz not null,
  status text not null default 'booked' check (status in ('booked','cancelled','attended','no_show')),
  notes text,
  confirmation_sent_at timestamptz,
  owner_notified_at timestamptz,
  reminder_sent_at timestamptz,
  followup_sent_at timestamptz,
  -- When the visitor's confirmation email failed to send (the owner was alerted to call).
  confirmation_failed_at timestamptz
);
-- Added after launch: tables created before it get the column here.
alter table bookings add column if not exists confirmation_failed_at timestamptz;
create index if not exists bookings_starts_at_idx on bookings (starts_at);
create index if not exists bookings_email_idx on bookings (lower(email));

-- Staff-editable content (class schedule, announcement bar), one JSON value per key.
create table if not exists content (
  key text primary key,
  value jsonb not null,
  updated_at timestamptz not null default now()
);

-- Days the academy is closed (holidays), entered on /admin/closed/. No class
-- on these academy-local dates is offered or booked (src/server/closures.ts).
create table if not exists closed_dates (
  date date primary key,
  reason text,
  created_at timestamptz not null default now()
);

-- Markers for once-only scheduled work, e.g. key 'digest:2026-12-09'.
create table if not exists jobs (
  key text primary key,
  ran_at timestamptz not null default now()
);

-- Every email attempted, for troubleshooting.
create table if not exists email_log (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  booking_id uuid references bookings(id) on delete set null,
  kind text not null,
  to_email text not null,
  subject text not null,
  status text not null, -- 'sent' | 'dry_run' | 'failed'
  error text
);

-- Preview-only: notes the owner pins to pages in comment mode (src/server/review.ts).
create table if not exists review_notes (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  path text not null,
  x real not null,            -- 0..1 across the page
  y int not null,             -- px from the top of the page
  scroll_y int not null,
  viewport_w int not null,
  viewport_h int not null,
  target text not null,       -- what was tapped, in words
  theme text,
  note text not null,
  done boolean not null default false
);
`;

/** Create tables if they do not exist. Safe to call on every request; runs once. */
export function ensureSchema(): Promise<void> {
  schemaReady ??= sql()
    .unsafe(SCHEMA)
    .then(() => undefined)
    .catch((err) => {
      schemaReady = undefined; // allow a retry on the next call
      throw err;
    });
  return schemaReady;
}
