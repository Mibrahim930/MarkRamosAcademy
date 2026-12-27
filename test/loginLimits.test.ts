// The counters behind both sign-ins (src/server/auth.ts): how many attempts,
// for whom, and that attempts sent together cannot get past the limit.
import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import {
  clearLoginAttempts,
  giveBackLoginAttempt,
  MAX_ATTEMPTS,
  staffLoginLimits,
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

describe('the staff sign-in', () => {
  const attempt = (ip: string, right = false, browser: string | null = null) => {
    const limits = staffLoginLimits(ip, browser);
    const wait = takeLoginAttempt([...limits.own, ...limits.shared], start);
    if (!wait && right) {
      limits.own.forEach(clearLoginAttempts);
      limits.shared.forEach(giveBackLoginAttempt);
    }
    return wait;
  };

  test('8 wrong attempts from one connection, 40 over all of them; a right one uses up none', () => {
    for (let i = 0; i < 100; i++) assert.equal(attempt('5.5.5.5', true), 0);
    for (let connection = 0; connection < 5; connection++) {
      for (let i = 0; i < 8; i++) assert.equal(attempt(`6.6.6.${connection}`), 0, `${connection}.${i}`);
      assert.ok(attempt(`6.6.6.${connection}`) > 0, 'its own 8 are used up');
    }
    assert.ok(attempt('7.7.7.7') > 0, 'the 41st guess, from a connection that has made none');
    assert.equal(takeLoginAttempt([studentLoginLimits('ana@example.com', '7.7.7.7').ip], start), 0, 'students sign in all the same');
  });

  // The 40 are used up by the test above.
  test('a browser that staff have signed in on before gets in all the same, and has 8 guesses of its own', () => {
    assert.ok(attempt('8.8.8.1') > 0, 'a new browser waits');
    assert.equal(attempt('8.8.8.1', true, 'kat'), 0, 'a known one does not');
    for (let i = 0; i < 8; i++) assert.equal(attempt(`8.8.9.${i}`, false, 'kat'), 0, 'each guess from another connection');
    assert.ok(attempt('8.8.9.9', true, 'kat') > 0, 'its own 8 are used up');
    assert.equal(attempt('8.8.9.9', true, 'mark'), 0, "which stops nobody else's");
    assert.ok(attempt('6.6.6.0', true, 'mark') > 0, 'the 8 of a connection hold for a known browser too');
  });

  test("a known browser's wrong guesses use up nothing that others share", () => {
    const later = start + 60 * MINUTE;
    for (let browser = 0; browser < 10; browser++) {
      for (let i = 0; i < 8; i++) assert.equal(takeLoginAttempt(staffLoginLimits(`9.9.${browser}.1`, `browser-${browser}`).own, later), 0);
    }
    const fresh = staffLoginLimits('9.9.99.1', null);
    assert.equal(takeLoginAttempt([...fresh.own, ...fresh.shared], later), 0);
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
