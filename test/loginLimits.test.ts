// The counters behind both sign-ins (src/server/auth.ts): how many attempts,
// for whom, and that attempts sent together cannot get past the limit.
import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import {
  clearLoginAttempts,
  giveBackLoginAttempt,
  MAX_ATTEMPTS,
  studentLoginLimits,
  takeLoginAttempt,
} from '../src/server/auth';

const MINUTE = 60_000;
const start = 1_800_000_000_000;

describe('counting attempts', () => {
  test('the limit holds, then opens again 15 minutes after the first attempt', () => {
    const limit = { key: 'test-window', max: MAX_ATTEMPTS };
    for (let i = 0; i < MAX_ATTEMPTS; i++) assert.equal(takeLoginAttempt([limit], start + i), 0);
    assert.equal(takeLoginAttempt([limit], start + MINUTE), 14);
    assert.equal(takeLoginAttempt([limit], start + 15 * MINUTE - 1), 1);
    assert.equal(takeLoginAttempt([limit], start + 15 * MINUTE), 0);
  });

  test('guesses sent together: only as many as the limit are let through', async () => {
    const limit = { key: 'test-parallel', max: MAX_ATTEMPTS };
    let checked = 0;
    await Promise.all(
      Array.from({ length: 150 }, async () => {
        if (takeLoginAttempt([limit], start)) return;
        await new Promise((resolve) => setTimeout(resolve, 5)); // the password check
        checked += 1;
      }),
    );
    assert.equal(checked, MAX_ATTEMPTS);
  });

  test('a refused attempt is not counted against the other limits', () => {
    const strict = { key: 'test-strict', max: 1 };
    const shared = { key: 'test-shared', max: 2 };
    assert.equal(takeLoginAttempt([strict, shared], start), 0);
    assert.ok(takeLoginAttempt([strict, shared], start) > 0);
    assert.equal(takeLoginAttempt([shared], start), 0, 'one of the two is still free');
    assert.ok(takeLoginAttempt([shared], start) > 0);
  });

  test('clearing forgets everything, giving back forgets one', () => {
    const limit = { key: 'test-clear', max: 2 };
    takeLoginAttempt([limit], start);
    takeLoginAttempt([limit], start);
    assert.ok(takeLoginAttempt([limit], start) > 0);
    giveBackLoginAttempt(limit);
    assert.equal(takeLoginAttempt([limit], start), 0);
    assert.ok(takeLoginAttempt([limit], start) > 0);
    clearLoginAttempts(limit);
    assert.equal(takeLoginAttempt([limit], start), 0);
    assert.equal(takeLoginAttempt([limit], start), 0);
    giveBackLoginAttempt({ key: 'test-never-counted', max: 2 });
  });
});

describe('the student sign-in', () => {
  const attempt = (email: string, ip: string) => {
    const limits = studentLoginLimits(email, ip);
    return takeLoginAttempt([limits.pair, limits.ip, limits.email], start);
  };

  test('one account from one connection: 8, and nobody else is locked out by it', () => {
    for (let i = 0; i < 8; i++) assert.equal(attempt('ana@example.com', '1.1.1.1'), 0);
    assert.ok(attempt(' ANA@example.com', '1.1.1.1') > 0, 'however the email is typed');
    assert.equal(attempt('ana@example.com', '2.2.2.2'), 0, 'Ana herself, from her own phone');
    assert.equal(attempt('bruno@example.com', '1.1.1.1'), 0, 'a classmate on the same Wi-Fi');
  });

  test('one connection: 60 wrong attempts over all accounts', () => {
    for (let i = 0; i < 60; i++) assert.equal(attempt(`class${i}@example.com`, '3.3.3.3'), 0);
    assert.ok(attempt('one-more@example.com', '3.3.3.3') > 0);
  });

  test('one account: 40 wrong attempts over all connections', () => {
    for (let i = 0; i < 40; i++) assert.equal(attempt('target@example.com', `4.4.4.${i}`), 0);
    assert.ok(attempt('target@example.com', '4.4.5.1') > 0);
  });
});
