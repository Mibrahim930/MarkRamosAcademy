// Admin session cookies (src/server/auth.ts): signed, expiring, tied to the
// password and secret. Uses a stand-in for Astro's cookie jar.
import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, mock, test } from 'node:test';
import type { AstroCookies } from 'astro';
import { ADMIN_COOKIE, isAdminSession, isSameOrigin, passwordMatches, startSession } from '../src/server/auth';

function jar() {
  const values = new Map<string, string>();
  const cookies = {
    get: (name: string) => (values.has(name) ? { value: values.get(name)! } : undefined),
    set: (name: string, value: string) => void values.set(name, value),
    delete: (name: string) => void values.delete(name),
  };
  return { cookies: cookies as unknown as AstroCookies, values };
}

const DAY = 24 * 60 * 60 * 1000;

beforeEach(() => {
  process.env.ADMIN_PASSWORD = 'correct horse';
  process.env.SESSION_SECRET = 'test-secret-for-signing';
});
afterEach(() => {
  mock.timers.reset();
  delete process.env.ADMIN_PASSWORD;
  delete process.env.SESSION_SECRET;
});

describe('admin sessions', () => {
  test('a fresh session is valid; a tampered one is not', () => {
    const { cookies, values } = jar();
    startSession(cookies, true);
    assert.ok(isAdminSession(cookies));
    const [expires, sig] = values.get(ADMIN_COOKIE)!.split('.');
    values.set(ADMIN_COOKIE, `${Number(expires) + 1000}.${sig}`);
    assert.equal(isAdminSession(cookies), false, 'a longer expiry with the old signature');
    values.set(ADMIN_COOKIE, 'garbage');
    assert.equal(isAdminSession(cookies), false);
  });

  test('expires after 14 days', () => {
    mock.timers.enable({ apis: ['Date'], now: Date.UTC(2026, 11, 1) });
    const { cookies } = jar();
    startSession(cookies, true);
    mock.timers.tick(14 * DAY - 1000);
    assert.ok(isAdminSession(cookies));
    mock.timers.tick(2000);
    assert.equal(isAdminSession(cookies), false);
  });

  test('changing the password or the secret signs everyone out', () => {
    const { cookies } = jar();
    startSession(cookies, true);
    process.env.ADMIN_PASSWORD = 'new password';
    assert.equal(isAdminSession(cookies), false);
    process.env.ADMIN_PASSWORD = 'correct horse';
    process.env.SESSION_SECRET = 'another secret';
    assert.equal(isAdminSession(cookies), false);
  });

  test('admin is off without a password or secret', () => {
    const { cookies } = jar();
    startSession(cookies, true);
    delete process.env.SESSION_SECRET;
    assert.equal(isAdminSession(cookies), false);
    assert.equal(passwordMatches('correct horse'), false);
  });

  test('password check', () => {
    assert.ok(passwordMatches('correct horse'));
    assert.equal(passwordMatches('correct horse '), false);
  });
});

test('isSameOrigin', () => {
  const url = new URL('https://www.markramosacademy.com/admin/closed/');
  const req = (headers: Record<string, string>) => new Request(url, { method: 'POST', headers });
  assert.ok(isSameOrigin(req({ origin: 'https://www.markramosacademy.com' }), url));
  assert.ok(isSameOrigin(req({ referer: 'https://www.markramosacademy.com/admin/' }), url));
  assert.equal(isSameOrigin(req({ origin: 'https://evil.example' }), url), false);
  assert.equal(isSameOrigin(req({ origin: 'null' }), url), false);
  assert.equal(isSameOrigin(req({}), url), false);
});
