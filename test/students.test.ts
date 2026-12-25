// Student accounts (src/server/students.ts): passwords, session cookies and
// set-up links. Nothing here touches the database.
import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, test } from 'node:test';
import {
  hashPassword,
  isSetupToken,
  parseSession,
  passwordProblem,
  sessionMatches,
  sessionValue,
  StudentInput,
  tokenHash,
  verifyPassword,
} from '../src/server/students';
import { posterFromDataUrl, PostInput, VideoInput } from '../src/server/studentPosts';

const ID = '3f2b8c1e-4a5d-4e6f-8a9b-0c1d2e3f4a5b';
const DAY = 24 * 60 * 60 * 1000;

beforeEach(() => {
  process.env.SESSION_SECRET = 'test-secret-for-signing';
});
afterEach(() => {
  delete process.env.SESSION_SECRET;
});

describe('student passwords', () => {
  test('a password verifies against its own hash and no other', async () => {
    const hash = await hashPassword('armbar from guard');
    assert.match(hash, /^scrypt\$32768\$8\$1\$[A-Za-z0-9_-]+\$[A-Za-z0-9_-]+$/);
    assert.ok(await verifyPassword('armbar from guard', hash));
    assert.equal(await verifyPassword('armbar from Guard', hash), false);
    assert.notEqual(await hashPassword('armbar from guard'), hash, 'a fresh salt every time');
  });

  test('no stored password, or a damaged one, never verifies', async () => {
    assert.equal(await verifyPassword('anything', null), false);
    assert.equal(await verifyPassword('anything', ''), false);
    assert.equal(await verifyPassword('anything', 'scrypt$999999999$8$1$AAAA$AAAA'), false);
  });

  test('the rules for a new password', () => {
    assert.equal(passwordProblem('longenough', 'longenough'), null);
    assert.match(passwordProblem('short', 'short') ?? '', /at least 8/);
    assert.match(passwordProblem('longenough', 'different1') ?? '', /not the same/);
    assert.match(passwordProblem('x'.repeat(201), 'x'.repeat(201)) ?? '', /200 characters/);
  });
});

describe('student sessions', () => {
  test('a session is good for the key it was signed with, and only that', () => {
    const now = Date.now();
    const session = parseSession(sessionValue(ID, 'key-one', now + DAY), now);
    assert.ok(session);
    assert.equal(session.id, ID);
    assert.ok(sessionMatches(session, 'key-one'));
    assert.equal(sessionMatches(session, 'key-two'), false, 'a new key signs the student out');
  });

  test('an expired, tampered or malformed cookie is refused', () => {
    const now = Date.now();
    const value = sessionValue(ID, 'key-one', now + DAY);
    assert.equal(parseSession(value, now + DAY + 1), null, 'expired');
    assert.equal(parseSession('garbage', now), null);
    assert.equal(parseSession(undefined, now), null);

    const [id, expires, signature] = value.split('.');
    const longer = parseSession(`${id}.${Number(expires) + DAY}.${signature}`, now);
    assert.ok(longer);
    assert.equal(sessionMatches(longer, 'key-one'), false, 'a longer expiry with the old signature');

    const other = parseSession(`4f2b8c1e-4a5d-4e6f-8a9b-0c1d2e3f4a5b.${expires}.${signature}`, now);
    assert.ok(other);
    assert.equal(sessionMatches(other, 'key-one'), false, "another student's id with this signature");
  });

  test('changing the signing secret, or having none, ends every session', () => {
    const now = Date.now();
    const session = parseSession(sessionValue(ID, 'key-one', now + DAY), now)!;
    process.env.SESSION_SECRET = 'another secret';
    assert.equal(sessionMatches(session, 'key-one'), false);
    delete process.env.SESSION_SECRET;
    assert.equal(sessionMatches(session, 'key-one'), false);
  });
});

describe('set-up links', () => {
  test('only the hash of a token is kept, and it is stable', () => {
    const token = 'A'.repeat(43);
    assert.ok(isSetupToken(token));
    assert.match(tokenHash(token), /^[0-9a-f]{64}$/);
    assert.equal(tokenHash(token), tokenHash(token));
    assert.notEqual(tokenHash(token), tokenHash('B'.repeat(43)));
  });

  test('anything that is not a token is refused before the database is asked', () => {
    for (const bad of ['', 'short', 'A'.repeat(44), `${'A'.repeat(42)}/`, "' or 1=1 --"]) {
      assert.equal(isSetupToken(bad), false, bad);
    }
  });
});

describe('what staff type', () => {
  test('a student needs a name and a real email, which is stored in lower case', () => {
    const good = StudentInput.safeParse({ name: '  Ana Silva ', email: ' Ana@Example.COM ' });
    assert.ok(good.success);
    assert.deepEqual(good.data, { name: 'Ana Silva', email: 'ana@example.com' });
    assert.equal(StudentInput.safeParse({ name: '', email: 'ana@example.com' }).success, false);
    assert.equal(StudentInput.safeParse({ name: 'Ana', email: 'not-an-email' }).success, false);
  });

  test('a post needs a kind, a real date and a title', () => {
    const post = { kind: 'move', date: '2026-12-24', title: 'Scissor sweep', body: '' };
    assert.ok(PostInput.safeParse(post).success);
    assert.equal(PostInput.safeParse({ ...post, kind: 'other' }).success, false);
    assert.equal(PostInput.safeParse({ ...post, date: '2026-02-30' }).success, false);
    assert.equal(PostInput.safeParse({ ...post, title: '   ' }).success, false);
    assert.equal(PostInput.safeParse({ ...post, body: 'x'.repeat(2001) }).success, false);
  });

  test('only video files a browser can play are accepted', () => {
    assert.ok(VideoInput.safeParse({ type: 'video/mp4', size: 1000 }).success);
    assert.ok(VideoInput.safeParse({ type: 'video/quicktime', size: 1000 }).success);
    assert.equal(VideoInput.safeParse({ type: 'text/html', size: 1000 }).success, false);
    assert.equal(VideoInput.safeParse({ type: 'video/mp4', size: 0 }).success, false);
  });

  test('a still picture must be a small JPEG', () => {
    const jpeg = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(100)]);
    const url = `data:image/jpeg;base64,${jpeg.toString('base64')}`;
    assert.deepEqual(posterFromDataUrl(url), jpeg);
    assert.equal(posterFromDataUrl(undefined), null);
    assert.equal(posterFromDataUrl('data:image/png;base64,AAAA'), null);
    assert.equal(posterFromDataUrl(`data:image/jpeg;base64,${Buffer.from('<svg onload=1>').toString('base64')}`), null);
    const big = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff]), Buffer.alloc(90 * 1024)]);
    assert.equal(posterFromDataUrl(`data:image/jpeg;base64,${big.toString('base64')}`), null, 'over 80 KB');
  });
});
