// Postgres access. One shared connection pool, and a schema that is created
// on first use so a fresh database needs no manual setup.
import postgres from 'postgres';
import { config } from './config';
import { addMissingRanks, putDatesRight } from './ranksInStep';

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

-- Student accounts for the student area (src/server/students.ts). Staff add
-- each one on /admin/students/; the student sets the password from a one-time
-- link, of which only the hash is kept.
create table if not exists students (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  name text not null,
  email text not null,
  password_hash text,
  -- Part of every session cookie's signature; replaced to sign the student out everywhere.
  session_key text not null,
  active boolean not null default true,
  setup_token_hash text,
  setup_expires_at timestamptz,
  last_login_at timestamptz
);
create unique index if not exists students_email_idx on students (lower(email));

-- A video uploaded for the student area. The file itself is in the video
-- store (src/server/media.mjs) under storage_key; 'pending' until the upload
-- has been checked.
create table if not exists student_videos (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  storage_key text not null unique,
  content_type text not null,
  size_bytes bigint not null,
  status text not null default 'pending' check (status in ('pending','ready')),
  width int,
  height int,
  -- A small JPEG still of the video, made in the uploader's browser.
  poster bytea
);

-- What staff post to the student area on /admin/student-posts/. The kinds it
-- may hold are in the "[posts]" block below.
create table if not exists student_posts (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  kind text not null check (kind in ('move','class','announcement')),
  post_date date not null,
  title text not null,
  body text not null default '',
  video_id uuid references student_videos(id) on delete set null
);
create index if not exists student_posts_date_idx on student_posts (post_date desc, created_at desc);

-- Added after the first version. The tables above may already exist, so a new
-- column goes in with "add column if not exists", never into the create
-- statements. Four blocks, kept apart on purpose: add to your own.

-- [accounts] src/server/students.ts
-- The newest visit to the student area (written at most a few times a day),
-- and the visit before it (written down, and read by no page: what is new goes
-- by what the student has opened, in "[watching]" below).
alter table students add column if not exists last_seen_at timestamptz;
alter table students add column if not exists previous_seen_at timestamptz;
-- When staff last made a set-up link for this student.
alter table students add column if not exists link_sent_at timestamptz;
-- The student's belt as a coach set it (src/lib/belts.ts): null until one is
-- chosen; the stripes on it; the day of the last promotion, if the coach said.
alter table students add column if not exists belt text;
alter table students add column if not exists stripes smallint not null default 0;
alter table students add column if not exists promoted_on date;



-- [posts] src/server/studentPosts.ts
-- An announcement shown at the top of the student home through this day.
alter table student_posts add column if not exists pin_until date;
alter table student_posts add column if not exists updated_at timestamptz;
-- One video belongs to one post: deleting a post deletes its video. The first
-- version let a form sent twice put one video on two posts. Such a pair would
-- make the index below fail, and with it everything here (the bookings and
-- the timetable too): the later post gives the video up first.
update student_posts p set video_id = null
where p.video_id is not null and exists (
  select 1 from student_posts q
  where q.video_id = p.video_id and (q.created_at, q.id) < (p.created_at, p.id)
);
create unique index if not exists student_posts_video_idx on student_posts (video_id) where video_id is not null;
-- Staff no longer want this video, but the store has not deleted the file yet: never shown, tried again.
alter table student_videos add column if not exists discarded_at timestamptz;
-- How a move or a video is sorted in the library (src/lib/library.ts): what
-- it teaches and who it is for. Null for none, and on every announcement.
alter table student_posts add column if not exists position text;
alter table student_posts add column if not exists program text;
-- The kinds of post (POST_KINDS). The table is created with the first three
-- only, so the list is put in place here, on every start: a new kind is added
-- to this one. "not valid": the rows that are there are not looked at, so this
-- can never fail on them (a later version may have stored a kind this one does
-- not know). Whatever is written from now on is checked as usual. Everything
-- here is sent as one transaction, so the table is never without a check.
alter table student_posts drop constraint if exists student_posts_kind_check;
alter table student_posts add constraint student_posts_kind_check
  check (kind in ('move','class','competition','announcement')) not valid;
-- When staff deleted the post; null while it stands. No student sees it or its
-- video from then on, and staff can restore it for a week; after that it is
-- deleted for good. Whatever reads posts says so with standsSql() (studentPosts.ts).
alter table student_posts add column if not exists deleted_at timestamptz;
-- The id of the save that wrote the post last (mayOverwrite in studentPosts.ts):
-- a form that was filled in from another version does not overwrite this one.
alter table student_posts add column if not exists version uuid;
-- The browser that sent the video (src/server/staffBrowser.ts): until it is posted, only that one is offered it.
alter table student_videos add column if not exists browser_id uuid;
-- The clips of a post after its first, in their order. The first stays
-- student_posts.video_id, so that whatever reads one video goes on as it is.
-- A video that is here is as much in use as one there: whatever asks whether a
-- post carries a video asks both, with carriedSql() (studentPosts.ts).
create table if not exists student_post_clips (
  post_id uuid not null references student_posts(id) on delete cascade,
  video_id uuid not null unique references student_videos(id) on delete cascade,
  position smallint not null,
  primary key (post_id, position)
);



-- [student pages] src/server/studentSaves.ts
-- Posts a student has saved for later. Private to that student.
create table if not exists student_saves (
  student_id uuid not null references students(id) on delete cascade,
  post_id uuid not null references student_posts(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (student_id, post_id)
);
-- What a student wrote for themselves under a post. Private to that student:
-- no page shows it to anyone else, staff included.
create table if not exists student_notes (
  student_id uuid not null references students(id) on delete cascade,
  post_id uuid not null references student_posts(id) on delete cascade,
  body text not null,
  updated_at timestamptz not null default now(),
  primary key (student_id, post_id)
);



-- [watching] src/server/studentProgress.ts
-- What a student has opened and how far they got in its video: for their own
-- place, the "watched" tick and the "New" mark. Shown to that student alone.
-- A row is there from the first time the student opens the post's page, plays its
-- video or sees it in the list (an announcement). The rest is about the video named in it, and empty until that
-- was played: once staff put another video on the post, it says nothing.
create table if not exists student_progress (
  student_id uuid not null references students(id) on delete cascade,
  post_id uuid not null references student_posts(id) on delete cascade,
  opened_at timestamptz not null default now(),
  video_id uuid,
  length_s real,          -- how long the video is, as the player says
  stopped_s real,         -- where the student stopped
  furthest_s real,        -- the furthest moment they played
  speed real,             -- the speed they had set
  watched_at timestamptz, -- when it first counted as watched (src/lib/watching.ts)
  played_at timestamptz,  -- when it was last played
  primary key (student_id, post_id)
);
-- Which hundredths of the video were played, a 1 for each: "watched" takes most
-- of them (src/lib/watching.ts). The first version ticked a video off for a
-- second played near its end and kept nothing that shows more, so its ticks go.
alter table student_progress add column if not exists played bit(100);
update student_progress set watched_at = null where watched_at is not null and played is null;



-- [promotions] src/server/promotions.ts
-- Every rank a student was given, one row each, in the order they were
-- recorded. The newest is the rank on the student's own row (students.belt,
-- stripes, promoted_on): the two are only ever changed together.
create table if not exists student_promotions (
  id bigint generated always as identity primary key,
  student_id uuid not null references students(id) on delete cascade,
  belt text not null,
  stripes smallint not null default 0,
  promoted_on date, -- null when the coach did not say
  recorded_at timestamptz not null default now()
);
create index if not exists student_promotions_student_idx on student_promotions (student_id, id desc);
-- Whatever an older version of the site set meanwhile (ranksInStep.ts).
${addMissingRanks()};
${putDatesRight()};



-- [shop] src/server/shop.ts
-- The two checks below (the quantity, the states of an order) are only put on
-- when a table is first made. Changing QUANTITY_MAX or ORDER_STATUSES in
-- src/lib/shop.ts takes an "alter table ... drop constraint / add constraint
-- ... not valid" here as well, as the kinds of post have above: the test that
-- compares the two reads this text, not a database.
-- What the academy sells to its students (/admin/shop-items/). The sizes an
-- item comes in and the ones there are none of right now are lists of names;
-- the photo is a small JPEG made in the staff's browser (shopPhoto.ts), and
-- photo_version goes up with every new one, so that a browser asks again.
create table if not exists shop_items (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  name text not null,
  description text not null default '',
  price_cents int not null check (price_cents > 0),
  sizes jsonb not null,
  sold_out jsonb not null default '[]',
  active boolean not null default true,
  photo bytea,
  photo_version int not null default 0
);
-- What a student has gathered and not sent yet. It goes with the student and with the item.
create table if not exists shop_cart_lines (
  student_id uuid not null references students(id) on delete cascade,
  item_id uuid not null references shop_items(id) on delete cascade,
  size text not null,
  quantity smallint not null check (quantity between 1 and 5),
  added_at timestamptz not null default now(),
  primary key (student_id, item_id, size)
);
-- An order a student sent. Nothing is paid on the site: it is paid for at the
-- academy when it is picked up. Its number is what the student says at the desk.
-- It goes with the student's account, like everything else of theirs.
create table if not exists shop_orders (
  id bigint generated always as identity primary key,
  student_id uuid not null references students(id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  status text not null default 'new' check (status in ('new','ready','picked_up','cancelled')),
  note text not null default ''
);
create index if not exists shop_orders_student_idx on shop_orders (student_id, id desc);
create index if not exists shop_orders_status_idx on shop_orders (status, id desc);
-- What was ordered, as it was called and priced on that day: an item that is
-- changed or deleted later leaves the order as it was.
create table if not exists shop_order_lines (
  id bigint generated always as identity primary key,
  order_id bigint not null references shop_orders(id) on delete cascade,
  item_id uuid references shop_items(id) on delete set null,
  name text not null,
  size text not null,
  quantity smallint not null,
  price_cents int not null
);
create index if not exists shop_order_lines_order_idx on shop_order_lines (order_id);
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
