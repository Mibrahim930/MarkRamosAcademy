// Student accounts for the student area (/students/). Staff add each student
// on /admin/students/, one at a time or a pasted list; the student chooses
// their own password from a one-time set-up link that staff make there and hand
// over (a text, or in person). The same kind of link replaces a forgotten
// password. No email is sent, so this works before
// the site can email customers.
//
// A password is stored only as a scrypt hash. A session is a signed cookie
// like the staff one (auth.ts), but it names the student and is tied to a
// per-student key: changing the password, pausing or removing the student
// replaces the key and so signs them out everywhere.
import { createHash, createHmac, randomBytes, scrypt as scryptCallback, timingSafeEqual } from 'node:crypto';
import type { AstroCookies } from 'astro';
import { z } from 'zod';
import { safeReturnPath } from './auth';
import { config } from './config';
import { ensureSchema, hasDb, sql } from './db';
import { bringInStep, correctionFor, promotionsOf, rankOf, writeCorrection } from './promotions';
import { ACADEMY_TZ } from './time';
import { coaches } from '../data/coaches';
import { COMMON_PASSWORDS, COMMON_WORDS, OUR_SPORT } from '../data/commonPasswords';
import { site } from '../data/site';
import { beltKey, type BeltFields } from '../lib/belts';
import { editOf, shownKey, type Part, type Shown } from '../lib/studentEdit';
import { AHEAD_HEADER } from '../lib/studentPages/rules';

export const STUDENT_COOKIE = 'mra_student';

const DAY_MS = 24 * 60 * 60 * 1000;
/** How long a student stays signed in after opening the student area: the cookie is made anew as they visit. */
const SESSION_DAYS = 90;
const SESSION_MS = SESSION_DAYS * DAY_MS;
/** A cookie younger than this is left as it is: at most one new one a day. */
const RENEW_AFTER_MS = DAY_MS;
/** A visit to the student area this long after the last one counts as a new visit. */
const VISIT_GAP_HOURS = 4;
/** How long a set-up link works. */
export const SETUP_LINK_DAYS = 7;

export const PASSWORD_MIN = 8;
export const PASSWORD_MAX = 200;

/** The student area needs the database (accounts) and the cookie-signing secret. */
export const studentsEnabled = (): boolean => hasDb() && Boolean(config.sessionSecret);

export interface Student {
  id: string;
  name: string;
  email: string;
  active: boolean;
  /** False until the student has chosen a password from a set-up link. */
  hasPassword: boolean;
  createdAt: Date;
  lastLoginAt: Date | null;
  /** When the unused set-up link stops working; null when there is none. */
  setupExpiresAt: Date | null;
  /** When staff last made a set-up link; null when they never have. */
  linkSentAt: Date | null;
  /** The student's newest visit to the student area; null before the first. */
  lastSeenAt: Date | null;
  /** The belt a coach set (an id from src/lib/belts.ts); null until one is chosen. */
  belt: string | null;
  /** The stripes on that belt, 0 to 4. */
  stripes: number;
  /** The day of the last promotion ('YYYY-MM-DD'); null when the coach did not say. */
  promotedOn: string | null;
}

// Characters nobody can see that come along with text copied from a spreadsheet
// or a chat: control characters (Postgres refuses a null character outright),
// zero-width spaces and text-direction marks.
const INVISIBLE = /[\u0000-\u001f\u007f-\u009f\u200b\u200e\u200f\u202a-\u202e\u2066-\u2069\ufeff]/g;
const tidy = (value: string) => value.replace(INVISIBLE, ' ').replace(/\s+/g, ' ').trim();

/** What staff type to add a student. The messages are written for staff. */
export const StudentInput = z.object({
  name: z
    .string()
    .transform(tidy)
    .pipe(z.string().min(1, 'Enter the student\'s name.').max(80, 'Keep the name to 80 characters or fewer.')),
  email: z
    .string()
    .trim()
    .toLowerCase()
    .max(200, 'That email address is too long.')
    .pipe(z.email('Enter a full email address, like name@example.com.')),
});

/* ---------------------------------------------------------------
   Adding several students: one per line, as staff paste them.
---------------------------------------------------------------- */
export const MAX_STUDENT_LINES = 300;
/** Far longer than any name and email. Reading a line takes time that grows with the square of its length. */
const MAX_LINE_LENGTH = 500;

/** How the problem ends for a line whose email an earlier line has. */
export const SAME_EMAIL = 'has the same email address.';

export interface StudentLine {
  /** The line's number in the text box, counting from 1 and counting empty lines. */
  line: number;
  name: string;
  email: string;
}
export interface LineProblem {
  line: number;
  text: string;
  problem: string;
}

/**
 * Reads a pasted list of students: "Name, email", the same split by a tab
 * (copied from a spreadsheet), or "Name <email>". The email is whatever holds
 * the @; the name is what stands before it, or after it when nothing does.
 * `lines` is how many lines had anything on them; the caller holds that against
 * MAX_STUDENT_LINES.
 */
export function parseStudentLines(text: string): { lines: number; ready: StudentLine[]; problems: LineProblem[] } {
  const ready: StudentLine[] = [];
  const problems: LineProblem[] = [];
  const firstLineFor = new Map<string, number>();
  let lines = 0;
  // A tab separates columns, so it must survive until the columns are read.
  const nameFrom = (part: string) => tidy(part).replace(/^[\s,;<>"]+|[\s,;<>"]+$/g, '');

  text.split(/\r\n|\r|\n/).forEach((raw, index) => {
    const shown = tidy(raw);
    if (!shown) return;
    lines += 1;
    const line = index + 1;
    const refuse = (problem: string) => problems.push({ line, text: shown.slice(0, 120), problem });
    const typedLine = raw.trim();
    if (typedLine.length > MAX_LINE_LENGTH) return refuse('This line is too long. Put one student on each line.');

    const source = typedLine.replace(/[\u200b\u200e\u200f\u202a-\u202e\u2066-\u2069\ufeff]/g, '');
    const found = [...source.matchAll(/[^\s,;<>"()]*@[^\s,;<>"()]*/g)];
    if (found.length === 0) return refuse('There is no email address on this line.');
    if (found.length > 1) return refuse('There is more than one email address on this line.');

    const at = found[0].index;
    // Only the next column after the email: the ones behind it are phone numbers and the like.
    const after = source.slice(at + found[0][0].length).split('\t').find((cell) => nameFrom(cell)) ?? '';
    const name = nameFrom(source.slice(0, at)) || nameFrom(after);
    if (!name) return refuse('There is no name on this line.');

    const typed = found[0][0].replace(/\.+$/, '');
    const parsed = StudentInput.safeParse({ name, email: typed });
    if (!parsed.success) {
      const issue = parsed.error.issues[0];
      return refuse(issue?.path[0] === 'email' ? `"${tidy(typed)}" is not a full email address.` : (issue?.message ?? 'This line cannot be read.'));
    }
    const earlier = firstLineFor.get(parsed.data.email);
    if (earlier) return refuse(`Line ${earlier} ${SAME_EMAIL}`);
    firstLineFor.set(parsed.data.email, line);
    ready.push({ line, ...parsed.data });
  });
  return { lines, ready, problems };
}

// Small letters without accents: "Zoë O'Neil" is "zoe oneil".
const plainLetters = (text: string) => text.normalize('NFKD').toLowerCase().replace(/[\p{M}'\u2019]/gu, '');
/** The words of a name or an email address, without single letters. */
const wordsOf = (text: string) => plainLetters(text).split(/\P{L}+/u).filter((word) => word.length > 1);

/** Whether the text is these words and nothing else, in any order and number. */
function isMadeOf(text: string, words: string[]): boolean {
  const reached = [true];
  for (let end = 1; end <= text.length; end += 1) {
    reached[end] = words.some((word) => reached[end - word.length] && text.endsWith(word, end));
  }
  return text !== '' && reached[text.length];
}

/** A common word, or one said twice or more. */
const isCommon = (word: string) => COMMON_WORDS.has(word) || COMMON_WORDS.has(/^(.+?)\1*$/u.exec(word)?.[1] ?? '');

// The letter that a digit or a sign in a word is typed for. A 1 is an i or an l.
const LOOK_ALIKES: Record<string, string> = { '@': 'a', '4': 'a', '3': 'e', '!': 'i', '0': 'o', $: 's', '5': 's', '7': 't' };

/**
 * What a password can be read as, in letters alone. The digits and signs around it
 * are taken off at both ends, at one of them or at neither, since one may stand for
 * a letter ("$ummer26"); look-alikes in what is left are read as letters. A word of
 * fewer than five letters must stand there in one piece: picked out from between
 * the digits of "4b1j!7j9" it is chance.
 */
function readingsOf(password: string): string[] {
  const text = plainLetters(password);
  if (!/\p{L}/u.test(text)) return [];
  const readings = [text];
  for (const around of [/^\P{L}+|\P{L}+$/gu, /\P{L}+$/u, /^\P{L}+/u, /^$/]) {
    for (const one of ['i', 'l']) {
      readings.push(text.replace(around, '').replace(/[@43!0$571]/g, (sign) => LOOK_ALIKES[sign] ?? one));
    }
  }
  const words = readings.map((reading) => [reading, reading.replace(/\P{L}/gu, '')]);
  return [...new Set(words.filter(([reading, word]) => word.length > 4 || reading.includes(word)).map(([, word]) => word))];
}

/**
 * A new password, as the student types it twice. The first thing that is wrong
 * with it, or null. Digits and signs do not make a common word or a name hard to
 * guess: "Summer 2026!" and "ana.silva1" are refused as "summer" and "Ana Silva" are.
 */
export function passwordProblem(password: string, again: string, student: Pick<Student, 'name' | 'email'>): string | null {
  if (password.length < PASSWORD_MIN) return `Use at least ${PASSWORD_MIN} characters.`;
  if (password.length > PASSWORD_MAX) return `Keep the password to ${PASSWORD_MAX} characters or fewer.`;
  const readings = readingsOf(password);
  const names = [student.name, student.email, site.name, ...coaches.map((coach) => coach.name)].flatMap(wordsOf);
  const ofNames = 'That is easy to guess: it is made of your name, your email, or the name of the academy or a coach. Choose another one.';
  if (readings.some((word) => isMadeOf(word, names))) return ofNames;
  if (
    COMMON_PASSWORDS.has(password.normalize('NFKC').toLowerCase().replace(/\s/g, '')) ||
    readings.some((word) => isCommon(word) || isMadeOf(word, OUR_SPORT))
  ) {
    return 'That is easy to guess: many people use it. Choose another one.';
  }
  if (readings.some((word) => isMadeOf(word, [...names, ...OUR_SPORT]))) return ofNames;
  if (password !== again) return 'The two passwords are not the same. Type them again.';
  return null;
}

/* ---------------------------------------------------------------
   Passwords: scrypt, stored as scrypt$N$r$p$salt$hash.
---------------------------------------------------------------- */
const SCRYPT = { N: 32768, r: 8, p: 1, keylen: 32 };

/** Thrown at once when too many passwords are already being checked: nothing was checked. */
export class BusyError extends Error {}

/**
 * Runs at most `running` pieces of work at a time and keeps at most `waiting`
 * more in line, first come first served. Anything beyond that gets a BusyError.
 */
export function limitConcurrency(running: number, waiting: number) {
  let active = 0;
  const line: (() => void)[] = [];
  return async function run<T>(work: () => Promise<T>): Promise<T> {
    if (active >= running) {
      if (line.length >= waiting) throw new BusyError('Too many password checks at once');
      await new Promise<void>((go) => line.push(go));
      // Whoever finished handed over its place, so `active` already counts this one.
    } else {
      active += 1;
    }
    try {
      return await work();
    } finally {
      const next = line.shift();
      if (next) next();
      else active -= 1;
    }
  };
}

/**
 * Lets each source have at most `max` pieces of work going at once. Up to
 * `waiting` more from the same source wait their turn, first come first
 * served; beyond that they get a BusyError. Give every source a piece of work
 * counts for: it needs room with all of them.
 */
export function limitPerSource(max: number, waiting = 0) {
  const going = new Map<string, number>();
  const lines = new Map<string, (() => void)[]>();
  const take = async (source: string) => {
    const now = going.get(source) ?? 0;
    if (now < max) return void going.set(source, now + 1);
    const line = lines.get(source) ?? [];
    if (line.length >= waiting) throw new BusyError('Too many password checks from one source');
    lines.set(source, line);
    // Whoever finishes hands over its place, so `going` already counts this one.
    await new Promise<void>((go) => line.push(go));
  };
  const release = (source: string) => {
    const next = lines.get(source)?.shift();
    if (next) return next();
    lines.delete(source);
    const left = (going.get(source) ?? 1) - 1;
    if (left > 0) going.set(source, left);
    else going.delete(source);
  };
  return async function run<T>(sources: string[], work: () => Promise<T>): Promise<T> {
    const held: string[] = [];
    try {
      // Always in the same order, so two pieces of work can never each hold what the other waits for.
      for (const source of [...new Set(sources)].sort()) {
        await take(source);
        held.push(source);
      }
      return await work();
    } finally {
      held.forEach(release);
    }
  };
}

/**
 * Wrap everything that checks or sets a password for a request in this, naming
 * the connection ("ip:...") and the student when one is signed in. The line for
 * password checks below is shared by everybody; without this, one connection
 * signing in over and over (rightly, so no limit on wrong guesses stops it)
 * would keep it full and everyone else out.
 *
 * Four at a time from one connection, and sixteen more wait their turn: a
 * class on the gym's Wi-Fi is one connection, and twenty students pressing
 * Sign in in the same second all get in, a moment apart. Whoever waits here
 * takes no place in the shared line, so a connection hammering the sign-in
 * still holds only four of its places.
 */
export const passwordWorkFor = limitPerSource(4, 16);

// Each check takes 32 MB and most of a tenth of a second on one of Node's four
// worker threads, which files and the rest of the site need too. Two at a time
// leaves them room; the 20 in line wait about a second at most.
const oneOfAFew = limitConcurrency(2, 20);

function scrypt(password: string, salt: Buffer, N: number, r: number, p: number, keylen: number): Promise<Buffer> {
  return oneOfAFew(
    () =>
      new Promise((resolve, reject) => {
        scryptCallback(password.normalize('NFKC'), salt, keylen, { N, r, p, maxmem: 256 * N * r }, (err, key) =>
          err ? reject(err) : resolve(key),
        );
      }),
  );
}

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16);
  const key = await scrypt(password, salt, SCRYPT.N, SCRYPT.r, SCRYPT.p, SCRYPT.keylen);
  return ['scrypt', SCRYPT.N, SCRYPT.r, SCRYPT.p, salt.toString('base64url'), key.toString('base64url')].join('$');
}

export async function verifyPassword(password: string, stored: string | null): Promise<boolean> {
  const parts = (stored ?? '').split('$');
  if (parts.length !== 6 || parts[0] !== 'scrypt') {
    // Unknown email or no password yet: do the same work, so the answer takes as long.
    await scrypt(password, Buffer.alloc(16), SCRYPT.N, SCRYPT.r, SCRYPT.p, SCRYPT.keylen);
    return false;
  }
  const [N, r, p] = parts.slice(1, 4).map(Number);
  if (![N, r, p].every(Number.isSafeInteger) || N > 2 ** 20 || r > 32 || p > 16) return false;
  const expected = Buffer.from(parts[5], 'base64url');
  const actual = await scrypt(password, Buffer.from(parts[4], 'base64url'), N, r, p, expected.length);
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

/* ---------------------------------------------------------------
   Session cookie: <student id>.<expiry ms>.<signature>
---------------------------------------------------------------- */
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
export const isUuid = (value: string): boolean => UUID.test(value);

function sessionSignature(id: string, expires: number, sessionKey: string): Buffer {
  const message = `mra-student.v1.${id}.${expires}.${sessionKey}`;
  return createHmac('sha256', config.sessionSecret ?? '').update(message, 'utf8').digest();
}

/** The cookie value for a session that ends at `expires`. */
export function sessionValue(id: string, sessionKey: string, expires: number): string {
  return `${id}.${expires}.${sessionSignature(id, expires, sessionKey).toString('base64url')}`;
}

/** The student a cookie value names and its expiry, if it is well formed and not expired. Not yet verified. */
export function parseSession(value: string | undefined, now = Date.now()): { id: string; expires: number; signature: string } | null {
  const match = /^([0-9a-f-]{36})\.(\d{10,16})\.([A-Za-z0-9_-]{43})$/.exec(value ?? '');
  if (!match || !isUuid(match[1])) return null;
  const expires = Number(match[2]);
  if (!Number.isSafeInteger(expires) || expires <= now) return null;
  return { id: match[1], expires, signature: match[3] };
}

/** True when the parsed cookie was signed for this student's current session key. */
export function sessionMatches(session: { id: string; expires: number; signature: string }, sessionKey: string): boolean {
  if (!config.sessionSecret) return false;
  const expected = sessionSignature(session.id, session.expires, sessionKey);
  const given = Buffer.from(session.signature, 'base64url');
  return given.length === expected.length && timingSafeEqual(given, expected);
}

/**
 * True when it is time to issue a fresh cookie: the one the student has was
 * made more than a day ago (its age is what is gone of its life). So a student
 * who comes back within 90 days stays signed in, however long ago they last
 * typed their password: only a coach can replace a lost one. The other side of
 * that: signing out deletes the cookie in that one browser, and a copy of it
 * lives on until the student's session key is replaced (a new password, a pause).
 */
export const sessionNeedsRenewal = (expires: number, now = Date.now()): boolean =>
  SESSION_MS - (expires - now) > RENEW_AFTER_MS;

/**
 * Where to go after signing in: the page the student asked for, if it is a page
 * of the student area on this site, and the student home for anything else.
 */
export const studentReturnPath = (next: unknown): string =>
  safeReturnPath(next, '/students/', /^\/students\/(login|welcome)(\/|$)/);

/**
 * Whether a student is signed in, as far as the cookie alone can tell: no query,
 * so the public pages can ask too. A session that a coach has ended still
 * counts here until its cookie runs out, so use it for the wording of a link and
 * for nothing that needs a signed-in student (currentStudent).
 */
export const looksSignedIn = (cookies: AstroCookies, now = Date.now()): boolean =>
  studentsEnabled() && parseSession(cookies.get(STUDENT_COOKIE)?.value, now) !== null;

const cookieOptions = (secure: boolean) => ({ httpOnly: true, sameSite: 'lax' as const, secure, path: '/' });

export function endStudentSession(cookies: AstroCookies, secure: boolean): void {
  cookies.delete(STUDENT_COOKIE, cookieOptions(secure));
}

/* ---------------------------------------------------------------
   Set-up links: a random token; only its hash is stored.
---------------------------------------------------------------- */
const newToken = () => randomBytes(32).toString('base64url');
export const tokenHash = (token: string): string => createHash('sha256').update(token, 'utf8').digest('hex');
export const isSetupToken = (token: string): boolean => /^[A-Za-z0-9_-]{43}$/.test(token);
const newSessionKey = () => randomBytes(18).toString('base64url');

/* ---------------------------------------------------------------
   The students table.
---------------------------------------------------------------- */
interface Row {
  id: string;
  name: string;
  email: string;
  active: boolean;
  password_hash: string | null;
  session_key: string;
  created_at: Date;
  last_login_at: Date | null;
  setup_expires_at: Date | null;
  link_sent_at: Date | null;
  last_seen_at: Date | null;
  belt: string | null;
  stripes: number;
  /** A date column arrives as midnight UTC of its day. */
  promoted_on: Date | null;
}

const toStudent = (row: Row, now = Date.now()): Student => ({
  id: row.id,
  name: row.name,
  email: row.email,
  active: row.active,
  hasPassword: Boolean(row.password_hash),
  createdAt: row.created_at,
  lastLoginAt: row.last_login_at,
  setupExpiresAt: row.setup_expires_at && row.setup_expires_at.getTime() > now ? row.setup_expires_at : null,
  linkSentAt: row.link_sent_at,
  lastSeenAt: row.last_seen_at,
  belt: row.belt,
  stripes: row.stripes,
  promotedOn: row.promoted_on ? row.promoted_on.toISOString().slice(0, 10) : null,
});

const COLUMNS = [
  'id',
  'name',
  'email',
  'active',
  'password_hash',
  'session_key',
  'created_at',
  'last_login_at',
  'setup_expires_at',
  'link_sent_at',
  'last_seen_at',
  'belt',
  'stripes',
  'promoted_on',
];

export async function listStudents(): Promise<Student[]> {
  await ensureSchema();
  const rows = await sql()<Row[]>`select ${sql()(COLUMNS)} from students order by lower(name), created_at`;
  return rows.map((row) => toStudent(row));
}

export type StudentState = 'paused' | 'needs-link' | 'waiting' | 'ready';

/** Where a student is on the way to being able to sign in. */
export function studentState(s: Pick<Student, 'active' | 'hasPassword' | 'setupExpiresAt'>): StudentState {
  if (!s.active) return 'paused';
  if (s.hasPassword) return 'ready';
  return s.setupExpiresAt ? 'waiting' : 'needs-link';
}

const thisYear = new Intl.DateTimeFormat('en-US', { timeZone: ACADEMY_TZ, month: 'long', day: 'numeric' });
const otherYear = new Intl.DateTimeFormat('en-US', { timeZone: ACADEMY_TZ, month: 'long', day: 'numeric', year: 'numeric' });
const yearOf = new Intl.DateTimeFormat('en-US', { timeZone: ACADEMY_TZ, year: 'numeric' });
/** "December 26" on the academy's calendar, with the year when it is not this one. */
const dayOf = (date: Date, now: Date) => (yearOf.format(date) === yearOf.format(now) ? thisYear : otherYear).format(date);

/** The day the set-up link that still works was made. */
const linkMadeOn = (expires: Date, now: Date) =>
  dayOf(new Date(expires.getTime() - SETUP_LINK_DAYS * DAY_MS), now);

/** The line under a student's name on /admin/students/. */
export function studentStatus(s: Student, now = new Date()): string {
  const state = studentState(s);
  if (state === 'paused') return 'Paused';
  if (state === 'needs-link') return s.linkSentAt ? 'Needs a link: the last one no longer works' : 'Needs a link';
  if (state === 'waiting') {
    return `Waiting for them to choose a password. Link made ${linkMadeOn(s.setupExpiresAt!, now)}, works until ${dayOf(s.setupExpiresAt!, now)}`;
  }
  // Someone who last signed in before visits were written down has no lastSeenAt yet.
  const seen = s.lastSeenAt ?? s.lastLoginAt;
  const here = seen ? `Last here ${dayOf(seen, now)}` : 'Has a password, not here yet';
  return s.setupExpiresAt ? `${here}. New link made ${linkMadeOn(s.setupExpiresAt, now)}, not used yet` : here;
}

/** What staff are asked before a new link replaces something that still works; null when nothing does. */
export function replaceQuestion(s: Student, now = new Date()): string | null {
  const cancels = s.setupExpiresAt ? `This cancels the link made on ${linkMadeOn(s.setupExpiresAt, now)}.` : '';
  if (s.hasPassword) {
    return `${s.name} already has a password. A new link lets them choose a new one and signs them out when they do. ${cancels}`.trim();
  }
  return cancels || null;
}

/** The text staff send with a set-up link. */
export function setupMessage(s: Pick<Student, 'name' | 'email' | 'hasPassword'>, url: string): string {
  const what = s.hasPassword
    ? 'here is your link to choose a new password for the Mark Ramos Academy student area.'
    : 'you now have an account for the Mark Ramos Academy student area. Open this link to choose your password.';
  const first = s.name.split(' ')[0].replace(/,$/, '');
  return `Hi ${first}, ${what} You sign in with ${s.email}. The link works once and for ${SETUP_LINK_DAYS} days.\n${url}`;
}

/** Thrown when an email address already belongs to another account; `owner` is that account's name. */
export class DuplicateStudentError extends Error {
  constructor(readonly owner: string | null) {
    super('That email address already has an account');
  }
}

/** Does something that saves a student's email, turning one that is taken into a DuplicateStudentError. */
async function savingEmail<T>(email: string, save: () => Promise<T>): Promise<T> {
  try {
    return await save();
  } catch (err) {
    if ((err as { code?: string }).code !== '23505') throw err;
    const [owner] = await sql()<{ name: string }[]>`select name from students where lower(email) = ${email.toLowerCase()}`;
    throw new DuplicateStudentError(owner?.name ?? null);
  }
}

/** Adds a student. They cannot sign in until staff send them a set-up link (newSetupLink). */
export async function createStudent(input: { name: string; email: string }): Promise<Student> {
  await ensureSchema();
  const [row] = await savingEmail(
    input.email,
    () => sql()<Row[]>`
      insert into students (name, email, session_key) values (${input.name}, ${input.email}, ${newSessionKey()})
      returning ${sql()(COLUMNS)}`,
  );
  return toStudent(row);
}

/** Adds many students in one statement: all of them, or none if it fails. Emails that already have an account are left out. Returns how many were added. */
export async function createStudents(list: { name: string; email: string }[]): Promise<number> {
  if (!list.length) return 0;
  await ensureSchema();
  const rows = list.map(({ name, email }) => ({ name, email, session_key: newSessionKey() }));
  const added = await sql()`
    insert into students ${sql()(rows, 'name', 'email', 'session_key')}
    on conflict (lower(email)) do nothing
    returning id`;
  return added.length;
}

/** What the edit form sends. */
export interface StudentEdit {
  /** What it showed when it was opened. */
  was: Shown;
  typed: { name: string; email: string; belt: BeltFields };
  /** The student the coach was shown when they chose "Save mine anyway" (shownKey); '' when they were not asked. */
  over: string;
  /** The rank that goes back, or repeats, and that they said yes to (correctionFor); '' when they were not asked. */
  agreed: string;
}
export type EditOutcome =
  /** `others`: what somebody else changed since the form was opened, and which stays. */
  | { is: 'saved'; student: Student; linkCancelled: boolean; others: Part[] }
  /** Somebody else has changed the same things meanwhile: nothing was saved. */
  | { is: 'clash'; student: Student; clashes: Part[] }
  | { is: 'problem'; problem: string }
  /** The rank goes back behind the one before it, or repeats it: nothing was saved yet. */
  | { is: 'question'; question: string; agree: string }
  | { is: 'missing' };

const shownOf = (s: Student): Shown => ({ name: s.name, email: s.email, belt: beltKey(s) });

/**
 * Puts right what a coach changed on the edit form, and nothing else (editOf).
 * The student is locked first and everything is decided on what is read then, so
 * a promotion, an undo or another edit at the same moment waits, and sees the
 * outcome. For a promotion there is promote in promotions.ts.
 *
 * The email is what they sign in with; their password and sessions stay. A new
 * email cancels a set-up link that has not been used: the usual reason for the
 * correction is that the link went to the wrong person.
 */
export async function editStudent(id: string, { was, typed, over, agreed }: StudentEdit, today: string): Promise<EditOutcome> {
  await ensureSchema();
  // "Not set" takes a belt off. On a student who has none it means the belt was
  // forgotten: stripes or a date without one would be dropped without a word.
  if (!typed.belt.belt && was.belt === beltKey({ belt: null, stripes: 0, promotedOn: null }) && (typed.belt.stripes > 0 || typed.belt.promotedOn)) {
    return { is: 'problem', problem: 'Choose a belt first. Stripes and a promotion date are kept with a belt.' };
  }
  return savingEmail(typed.email, () =>
    sql().begin(async (tx): Promise<EditOutcome> => {
      const [row] = await tx<Row[]>`select ${sql()(COLUMNS)} from students where id = ${id} for update`;
      if (!row) return { is: 'missing' };
      const student = toStudent(row);
      const now = shownOf(student);
      const { changed, clashes, others } = editOf(was, { ...typed, belt: beltKey(typed.belt) }, now);
      if (clashes.length > 0 && over !== shownKey(now)) return { is: 'clash', student, clashes };

      if (changed.includes('belt')) {
        const history = await promotionsOf(id, tx);
        const correction = correctionFor(typed.belt, rankOf(student), history, today, agreed);
        if ('problem' in correction) return { is: 'problem', ...correction };
        if ('question' in correction) return { is: 'question', ...correction };
        // No belt, no stripes and no promotion: the three go together.
        const { belt, stripes, promotedOn } = typed.belt.belt ? typed.belt : { belt: null, stripes: 0, promotedOn: null };
        await tx`update students set belt = ${belt}, stripes = ${stripes}, promoted_on = ${promotedOn} where id = ${id}`;
        await writeCorrection(tx, id, typed.belt, correction.replaces);
      } else {
        await bringInStep(tx, [id]);
      }
      if (changed.includes('name')) await tx`update students set name = ${typed.name} where id = ${id}`;
      const newEmail = changed.includes('email') && typed.email.toLowerCase() !== student.email.toLowerCase();
      if (changed.includes('email')) await tx`update students set email = ${typed.email} where id = ${id}`;
      if (newEmail) await tx`update students set setup_token_hash = null, setup_expires_at = null where id = ${id}`;
      const [saved] = await tx<Row[]>`select ${sql()(COLUMNS)} from students where id = ${id}`;
      return { is: 'saved', student: toStudent(saved), linkCancelled: newEmail && student.setupExpiresAt !== null, others };
    }),
  );
}

export type SetupLink =
  | { ok: true; student: Student; token: string }
  | { ok: false; reason: 'missing' }
  | { ok: false; reason: 'paused'; student: Student }
  /** The student has a password or a link that still works: ask staff, then call again with `replace`. */
  | { ok: false; reason: 'ask'; student: Student };

/**
 * A fresh set-up link for a student, new or with a forgotten password. The
 * check for something it would replace is part of the update itself, so it holds
 * when two people work on the list at once.
 */
export async function newSetupLink(id: string, replace: boolean): Promise<SetupLink> {
  await ensureSchema();
  const token = newToken();
  const [row] = await sql()<Row[]>`
    update students
    set setup_token_hash = ${tokenHash(token)}, setup_expires_at = now() + make_interval(days => ${SETUP_LINK_DAYS}),
        link_sent_at = now()
    where id = ${id} and active
      and (${replace} or (password_hash is null and (setup_expires_at is null or setup_expires_at <= now())))
    returning ${sql()(COLUMNS)}`;
  if (row) return { ok: true, student: toStudent(row), token };
  const [now] = await sql()<Row[]>`select ${sql()(COLUMNS)} from students where id = ${id}`;
  if (!now) return { ok: false, reason: 'missing' };
  return { ok: false, reason: now.active ? 'ask' : 'paused', student: toStudent(now) };
}

export type SetupLinkState = 'open' | 'used' | 'expired' | 'unknown';

/**
 * What a set-up link is good for. 'open': it still works. 'used': it does not,
 * but its student has a password, so signing in is the way on (most often it is
 * the text they chose the password with, tapped again). 'expired': it was for
 * replacing a password and ran out before it was used. 'unknown': it never
 * existed, was replaced by a newer one, was sent to the wrong address, or ran out
 * before a first password was chosen. For the last two only a coach can help.
 * `ends` is null once a link was used, or cancelled by a change of the password or a pause.
 */
export function setupLinkState(owner: { active: boolean; hasPassword: boolean; ends: Date | null } | null, now = Date.now()): SetupLinkState {
  if (!owner) return 'unknown';
  if (owner.active && owner.ends && owner.ends.getTime() > now) return 'open';
  if (!owner.hasPassword) return 'unknown';
  return owner.ends ? 'expired' : 'used';
}

/**
 * Looks a set-up link up. A link stops working when its end is taken away or has
 * passed (setup_expires_at); its hash stays until another link takes the place, so
 * that a used one can be told from an unknown one. Only correcting the email takes
 * the hash away too: that link may have gone to the wrong person. The student comes
 * with an open link only; for the others `owner` says whose it was, which nobody
 * who opens it may be told.
 */
export async function openSetupLink(token: string): Promise<{ state: SetupLinkState; student: Student | null; owner: string | null }> {
  if (!isSetupToken(token)) return { state: 'unknown', student: null, owner: null };
  await ensureSchema();
  const [row] = await sql()<Row[]>`select ${sql()(COLUMNS)} from students where setup_token_hash = ${tokenHash(token)}`;
  const state = setupLinkState(row ? { active: row.active, hasPassword: Boolean(row.password_hash), ends: row.setup_expires_at } : null);
  return { state, student: state === 'open' ? toStudent(row) : null, owner: row?.id ?? null };
}

/**
 * Where a used or expired link leads when somebody is signed in on the device:
 * its own student straight home, anybody else (a family's tablet) home with a word
 * about it (src/pages/students/index.astro). Null when the link's own page has to say it.
 */
export function deadLinkLeadsTo(state: SetupLinkState, owner: string | null, signedIn: string | null): string | null {
  if (!signedIn || (state !== 'used' && state !== 'expired')) return null;
  return signedIn === owner ? '/students/' : `/students/?link=${state}`;
}

/** Sets the password from a set-up link. The link works once; every older session ends. */
export async function completeSetup(token: string, password: string): Promise<SignedIn | null> {
  if (!isSetupToken(token)) return null;
  await ensureSchema();
  const hash = await hashPassword(password);
  const [row] = await sql()<Row[]>`
    update students
    set password_hash = ${hash}, session_key = ${newSessionKey()}, setup_expires_at = null, last_login_at = now()
    where setup_token_hash = ${tokenHash(token)} and setup_expires_at > now() and active
    returning ${sql()(COLUMNS)}`;
  return row ? { student: toStudent(row), sessionKey: row.session_key } : null;
}

/** A student who has just proved who they are, with the key their session is signed with. */
export interface SignedIn {
  student: Student;
  sessionKey: string;
}

/** What a sign-in comes to. That an account is there and paused is told to nobody who does not know its password. */
export const signInOutcome = (account: { active: boolean } | undefined, passwordRight: boolean): 'in' | 'paused' | 'wrong' =>
  !account || !passwordRight ? 'wrong' : account.active ? 'in' : 'paused';

/**
 * Checks an email and password. 'paused' when they are right but a coach has
 * paused the account; the same answer (null) for every other way of failing.
 */
export async function signIn(email: string, password: string): Promise<SignedIn | 'paused' | null> {
  await ensureSchema();
  const address = email.trim().toLowerCase();
  // Postgres refuses a null character with an error. No account has one, so it
  // is a wrong sign-in like any other and takes as long.
  const [row] = address.includes('\0')
    ? []
    : await sql()<Row[]>`select ${sql()(COLUMNS)} from students where lower(email) = ${address}`;
  const outcome = signInOutcome(row, await verifyPassword(password, row?.password_hash ?? null));
  if (outcome !== 'in') return outcome === 'paused' ? outcome : null;
  await sql()`update students set last_login_at = now() where id = ${row.id}`;
  return { student: toStudent(row), sessionKey: row.session_key };
}

/** Changes a signed-in student's password. Ends their other sessions and any set-up link; returns the new key for this one. */
export async function changePassword(id: string, current: string, next: string): Promise<SignedIn | null> {
  await ensureSchema();
  const [row] = await sql()<Row[]>`select ${sql()(COLUMNS)} from students where id = ${id} and active`;
  if (!(await verifyPassword(current, row?.password_hash ?? null)) || !row) return null;
  const hash = await hashPassword(next);
  // The checks above take a moment. If the student was paused meanwhile, or the
  // password was replaced through a set-up link, that later change stands.
  const [updated] = await sql()<Row[]>`
    update students
    set password_hash = ${hash}, session_key = ${newSessionKey()}, setup_expires_at = null
    where id = ${id} and active and password_hash = ${row.password_hash}
    returning ${sql()(COLUMNS)}`;
  return updated ? { student: toStudent(updated), sessionKey: updated.session_key } : null;
}

/**
 * Pauses or resumes a student. Pausing signs them out at once. Either way an unused set-up link stops working.
 * One who is that already is left alone: the button was pressed on a page from before, and somebody may have sent a link since.
 */
export async function setStudentActive(id: string, active: boolean): Promise<Student | null> {
  await ensureSchema();
  const [row] = active
    ? await sql()<Row[]>`
        update students set active = true, setup_expires_at = case when active then setup_expires_at end
        where id = ${id} returning ${sql()(COLUMNS)}`
    : await sql()<Row[]>`
        update students set active = false, session_key = case when active then ${newSessionKey()} else session_key end, setup_expires_at = null
        where id = ${id} returning ${sql()(COLUMNS)}`;
  return row ? toStudent(row) : null;
}

/** Deletes a student's account. Returns the student who was removed. */
export async function removeStudent(id: string): Promise<Student | null> {
  await ensureSchema();
  const [row] = await sql()<Row[]>`delete from students where id = ${id} returning ${sql()(COLUMNS)}`;
  return row ? toStudent(row) : null;
}

export function startStudentSession(cookies: AstroCookies, signedIn: SignedIn, secure: boolean, now = Date.now()): void {
  const expires = now + SESSION_MS;
  cookies.set(STUDENT_COOKIE, sessionValue(signedIn.student.id, signedIn.sessionKey, expires), {
    ...cookieOptions(secure),
    maxAge: SESSION_MS / 1000,
  });
}

/**
 * Whether a request for a page is a student opening it. Not one that the page
 * before fetches ahead (src/lib/studentPages/ahead.ts): nobody may ever look at
 * that one. It is no visit, and what it shows is not opened.
 */
export const opensAPage = (request: Pick<Request, 'method' | 'headers'>): boolean =>
  request.method === 'GET' && !request.headers.has(AHEAD_HEADER);

/**
 * The signed-in student for this request, or null. One small query.
 *
 * Pass `visit` when the student is opening a page (src/middleware.ts). That
 * keeps the session going while it is in use (a new cookie, at most once a day),
 * and writes the visit down, at most once every few hours. Not for videos, pictures and form posts: their
 * answer can arrive after the student has signed out or changed the password
 * in the meantime, and a renewed cookie would undo that.
 */
export async function currentStudent(cookies: AstroCookies, visit?: { secure: boolean }, now = Date.now()): Promise<Student | null> {
  if (!studentsEnabled()) return null;
  const session = parseSession(cookies.get(STUDENT_COOKIE)?.value, now);
  if (!session) return null;
  await ensureSchema();
  const [row] = await sql()<Row[]>`select ${sql()(COLUMNS)} from students where id = ${session.id} and active`;
  if (!row || !sessionMatches(session, row.session_key)) return null;
  if (!visit) return toStudent(row);
  const student = toStudent(await recordVisit(row));
  if (sessionNeedsRenewal(session.expires, now)) {
    startStudentSession(cookies, { student, sessionKey: row.session_key }, visit.secure, now);
  }
  return student;
}

/** Writes a new visit down when the last one is long enough ago. Returns the student's row as it is afterwards. */
async function recordVisit(row: Row): Promise<Row> {
  const due = !row.last_seen_at || Date.now() - row.last_seen_at.getTime() > VISIT_GAP_HOURS * 60 * 60 * 1000;
  if (!due) return row;
  try {
    const [updated] = await sql()<Row[]>`
      update students set previous_seen_at = last_seen_at, last_seen_at = now()
      where id = ${row.id}
        and (last_seen_at is null or last_seen_at < now() - make_interval(hours => ${VISIT_GAP_HOURS}))
      returning ${sql()(COLUMNS)}`;
    if (updated) return updated;
    // Another page opened at the same moment wrote it first: use what it wrote.
    const [current] = await sql()<Row[]>`select ${sql()(COLUMNS)} from students where id = ${row.id}`;
    return current ?? row;
  } catch (err) {
    // The page matters more than the note that it was opened.
    console.error('[students] could not record a visit:', err instanceof Error ? err.message : err);
    return row;
  }
}
