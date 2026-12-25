// Student accounts for the student area (/students/). Staff add each student
// on /admin/students/; the student chooses their own password from a one-time
// set-up link that staff hand over (a text, or in person). The same kind of
// link replaces a forgotten password. No email is sent, so this works before
// the site can email customers.
//
// A password is stored only as a scrypt hash. A session is a signed cookie
// like the staff one (auth.ts), but it names the student and is tied to a
// per-student key: changing the password, pausing or removing the student
// replaces the key and so signs them out everywhere.
import { createHash, createHmac, randomBytes, scrypt as scryptCallback, timingSafeEqual } from 'node:crypto';
import type { AstroCookies } from 'astro';
import { z } from 'zod';
import { config } from './config';
import { ensureSchema, hasDb, sql } from './db';

export const STUDENT_COOKIE = 'mra_student';

const SESSION_DAYS = 30;
const SESSION_MS = SESSION_DAYS * 24 * 60 * 60 * 1000;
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
  /** The student's newest visit to the student area; null before the first. */
  lastSeenAt: Date | null;
  /**
   * Posts created after this moment are new to the student (the "New" mark):
   * the visit before the current one. Null on a first visit, when nothing is marked.
   */
  newSince: Date | null;
}

/** What staff type to add a student. The messages are written for staff. */
export const StudentInput = z.object({
  name: z.string().trim().min(1, 'Enter the student\'s name.').max(80, 'Keep the name to 80 characters or fewer.'),
  email: z
    .string()
    .trim()
    .toLowerCase()
    .max(200, 'That email address is too long.')
    .pipe(z.email('Enter a full email address, like name@example.com.')),
});

/** A new password, as the student types it twice. */
export function passwordProblem(password: string, again: string): string | null {
  if (password.length < PASSWORD_MIN) return `Use at least ${PASSWORD_MIN} characters.`;
  if (password.length > PASSWORD_MAX) return `Keep the password to ${PASSWORD_MAX} characters or fewer.`;
  if (password !== again) return 'The two passwords are not the same. Type them again.';
  return null;
}

/* ---------------------------------------------------------------
   Passwords: scrypt, stored as scrypt$N$r$p$salt$hash.
---------------------------------------------------------------- */
const SCRYPT = { N: 32768, r: 8, p: 1, keylen: 32 };

function scrypt(password: string, salt: Buffer, N: number, r: number, p: number, keylen: number): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    scryptCallback(password.normalize('NFKC'), salt, keylen, { N, r, p, maxmem: 256 * N * r }, (err, key) =>
      err ? reject(err) : resolve(key),
    );
  });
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
  last_seen_at: Date | null;
  previous_seen_at: Date | null;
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
  lastSeenAt: row.last_seen_at,
  newSince: row.previous_seen_at,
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
  'last_seen_at',
  'previous_seen_at',
];

export async function listStudents(): Promise<Student[]> {
  await ensureSchema();
  const rows = await sql()<Row[]>`select ${sql()(COLUMNS)} from students order by lower(name), created_at`;
  return rows.map((row) => toStudent(row));
}

/** Thrown when staff add an email address that already has an account. */
export class DuplicateStudentError extends Error {}

/** Adds a student and returns the token of their set-up link. */
export async function createStudent(input: { name: string; email: string }): Promise<{ student: Student; token: string }> {
  await ensureSchema();
  const token = newToken();
  try {
    const [row] = await sql()<Row[]>`
      insert into students (name, email, session_key, setup_token_hash, setup_expires_at)
      values (${input.name}, ${input.email}, ${newSessionKey()}, ${tokenHash(token)},
              now() + make_interval(days => ${SETUP_LINK_DAYS}))
      returning ${sql()(COLUMNS)}`;
    return { student: toStudent(row), token };
  } catch (err) {
    if ((err as { code?: string }).code === '23505') throw new DuplicateStudentError();
    throw err;
  }
}

/** A fresh set-up link for a student (a forgotten password, or a link that ran out). */
export async function newSetupLink(id: string): Promise<{ student: Student; token: string } | null> {
  await ensureSchema();
  const token = newToken();
  const [row] = await sql()<Row[]>`
    update students
    set setup_token_hash = ${tokenHash(token)}, setup_expires_at = now() + make_interval(days => ${SETUP_LINK_DAYS})
    where id = ${id}
    returning ${sql()(COLUMNS)}`;
  return row ? { student: toStudent(row), token } : null;
}

/** The student a set-up link belongs to, while the link still works. */
export async function studentForSetupToken(token: string): Promise<Student | null> {
  if (!isSetupToken(token)) return null;
  await ensureSchema();
  const [row] = await sql()<Row[]>`
    select ${sql()(COLUMNS)} from students
    where setup_token_hash = ${tokenHash(token)} and setup_expires_at > now() and active`;
  return row ? toStudent(row) : null;
}

/** Sets the password from a set-up link. The link works once; every older session ends. */
export async function completeSetup(token: string, password: string): Promise<SignedIn | null> {
  if (!isSetupToken(token)) return null;
  await ensureSchema();
  const hash = await hashPassword(password);
  const [row] = await sql()<Row[]>`
    update students
    set password_hash = ${hash}, session_key = ${newSessionKey()}, setup_token_hash = null, setup_expires_at = null,
        last_login_at = now()
    where setup_token_hash = ${tokenHash(token)} and setup_expires_at > now() and active
    returning ${sql()(COLUMNS)}`;
  return row ? { student: toStudent(row), sessionKey: row.session_key } : null;
}

/** A student who has just proved who they are, with the key their session is signed with. */
export interface SignedIn {
  student: Student;
  sessionKey: string;
}

/** Checks an email and password. The same answer (null) for every way of failing. */
export async function signIn(email: string, password: string): Promise<SignedIn | null> {
  await ensureSchema();
  const [row] = await sql()<Row[]>`select ${sql()(COLUMNS)} from students where lower(email) = ${email.trim().toLowerCase()}`;
  const ok = await verifyPassword(password, row?.active ? row.password_hash : null);
  if (!row || !ok) return null;
  await sql()`update students set last_login_at = now() where id = ${row.id}`;
  return { student: toStudent(row), sessionKey: row.session_key };
}

/** Changes a signed-in student's password. Ends their other sessions; returns the new key for this one. */
export async function changePassword(id: string, current: string, next: string): Promise<SignedIn | null> {
  await ensureSchema();
  const [row] = await sql()<Row[]>`select ${sql()(COLUMNS)} from students where id = ${id} and active`;
  if (!(await verifyPassword(current, row?.password_hash ?? null)) || !row) return null;
  const hash = await hashPassword(next);
  const [updated] = await sql()<Row[]>`
    update students set password_hash = ${hash}, session_key = ${newSessionKey()} where id = ${id}
    returning ${sql()(COLUMNS)}`;
  return updated ? { student: toStudent(updated), sessionKey: updated.session_key } : null;
}

/** Pauses or resumes a student. Pausing signs them out at once. */
export async function setStudentActive(id: string, active: boolean): Promise<boolean> {
  await ensureSchema();
  const rows = active
    ? await sql()`update students set active = true where id = ${id} returning id`
    : await sql()`update students set active = false, session_key = ${newSessionKey()} where id = ${id} returning id`;
  return rows.length > 0;
}

export async function removeStudent(id: string): Promise<boolean> {
  await ensureSchema();
  const rows = await sql()`delete from students where id = ${id} returning id`;
  return rows.length > 0;
}

export function startStudentSession(cookies: AstroCookies, signedIn: SignedIn, secure: boolean): void {
  const expires = Date.now() + SESSION_MS;
  cookies.set(STUDENT_COOKIE, sessionValue(signedIn.student.id, signedIn.sessionKey, expires), {
    ...cookieOptions(secure),
    maxAge: SESSION_MS / 1000,
  });
}

/** The signed-in student for this request, or null. One small query per page. */
export async function currentStudent(cookies: AstroCookies): Promise<Student | null> {
  if (!studentsEnabled()) return null;
  const session = parseSession(cookies.get(STUDENT_COOKIE)?.value);
  if (!session) return null;
  await ensureSchema();
  const [row] = await sql()<Row[]>`select ${sql()(COLUMNS)} from students where id = ${session.id} and active`;
  if (!row || !sessionMatches(session, row.session_key)) return null;
  return toStudent(row);
}
