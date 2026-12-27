// Admin session cookies (src/server/auth.ts): signed, expiring, tied to the
// password and secret. Uses a stand-in for Astro's cookie jar.
import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, mock, test } from 'node:test';
import type { AstroCookies } from 'astro';
import {
  ADMIN_COOKIE,
  adminLoginPath,
  adminReturnPath,
  isAdminSession,
  isSameOrigin,
  knownStaffBrowser,
  passwordMatches,
  rememberStaffBrowser,
  STAFF_BROWSER_COOKIE,
  startSession,
} from '../src/server/auth';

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

describe('a browser that staff have signed in on before', () => {
  const now = Date.UTC(2026, 11, 27);

  test('is known for a year from the last sign-in, under one name', () => {
    const { cookies } = jar();
    assert.equal(knownStaffBrowser(cookies, now), null);
    rememberStaffBrowser(cookies, true, now);
    const name = knownStaffBrowser(cookies, now);
    assert.match(name ?? '', /^[A-Za-z0-9_-]{22}$/);
    assert.equal(knownStaffBrowser(cookies, now + 364 * DAY), name);
    assert.equal(knownStaffBrowser(cookies, now + 365 * DAY), null);
    rememberStaffBrowser(cookies, true, now + 300 * DAY);
    assert.equal(knownStaffBrowser(cookies, now + 600 * DAY), name, 'the same name, so its count goes on');

    const other = jar();
    rememberStaffBrowser(other.cookies, true, now);
    assert.notEqual(knownStaffBrowser(other.cookies, now), name);
  });

  test('the cookie is no session, and a session is no such cookie', () => {
    const { cookies, values } = jar();
    rememberStaffBrowser(cookies, true, now);
    assert.equal(isAdminSession(cookies), false);
    values.set(ADMIN_COOKIE, values.get(STAFF_BROWSER_COOKIE)!);
    assert.equal(isAdminSession(cookies), false, 'nor under the other name');
    values.set(ADMIN_COOKIE, values.get(STAFF_BROWSER_COOKIE)!.split('.').slice(1).join('.'));
    assert.equal(isAdminSession(cookies), false, 'nor cut to its shape');
    startSession(cookies, true);
    values.set(STAFF_BROWSER_COOKIE, values.get(ADMIN_COOKIE)!);
    assert.equal(knownStaffBrowser(cookies, now), null);
  });

  test('a forged or altered cookie, another secret and another staff password: not known', () => {
    const { cookies, values } = jar();
    rememberStaffBrowser(cookies, true, now);
    const value = values.get(STAFF_BROWSER_COOKIE)!;
    const [name, expires, signature] = value.split('.');
    const altered = [
      `${'A'.repeat(22)}.${expires}.${signature}`,
      `${name}.${Number(expires) + DAY}.${signature}`,
      `${name}.${expires}.${'A'.repeat(43)}`,
      `${name}.${expires}`,
      `${name}.${expires}.${signature}.`,
      'garbage',
      '',
    ];
    for (const bad of altered) {
      values.set(STAFF_BROWSER_COOKIE, bad);
      assert.equal(knownStaffBrowser(cookies, now), null, bad);
    }
    values.set(STAFF_BROWSER_COOKIE, value);
    assert.equal(knownStaffBrowser(cookies, now), name);
    process.env.SESSION_SECRET = 'another secret';
    assert.equal(knownStaffBrowser(cookies, now), null);
    process.env.SESSION_SECRET = 'test-secret-for-signing';
    process.env.ADMIN_PASSWORD = 'new password';
    assert.equal(knownStaffBrowser(cookies, now), null, 'whoever knew the old password starts anew');
  });
});

describe('the staff page to return to after signing in', () => {
  test('a staff page is kept, with its query', () => {
    for (const path of ['/admin/', '/admin/student-posts/', '/admin/students/?show=paused&q=ana%20silva', '/admin/closed/#add']) {
      assert.equal(adminReturnPath(path), path);
    }
  });

  test('anything else goes to the first staff page', () => {
    const refused = [
      undefined,
      null,
      '',
      7,
      '/',
      '/students/',
      '/adminfoo/',
      '/api/admin/logout',
      'admin/',
      'https://evil.example/admin/',
      'javascript:alert(1)',
      '//evil.example/admin/',
      '/admin//evil.example',
      '/admin/\\evil.example',
      '\\\\evil.example',
      '/admin/../students/',
      '/admin/%2e%2e/api/admin/logout',
      '/admin/..//evil.example',
      '/admin/\n/',
      '/admin/\t//evil.example',
      '/admin/login/',
      '/admin/login/?next=/admin/login/',
      `/admin/${'x'.repeat(300)}`,
    ];
    for (const next of refused) assert.equal(adminReturnPath(next), '/admin/', String(next));
  });

  test('the sign-in page is told which page that was, and reads the same one back', () => {
    assert.equal(adminLoginPath('/admin/'), '/admin/login/');
    assert.equal(adminLoginPath('/adminfoo/'), '/admin/login/');
    const asked = '/admin/students/?show=paused&q=ana%20silva';
    const login = new URL(adminLoginPath(asked), 'https://academy.test');
    assert.equal(login.pathname, '/admin/login/');
    assert.deepEqual([...login.searchParams.keys()], ['next'], 'the page asked for keeps its own query to itself');
    assert.equal(adminReturnPath(login.searchParams.get('next')), asked);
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

test('the two staff cookies about a browser do not share a name', async () => {
  const { BROWSER_COOKIE } = await import('../src/server/staffBrowser');
  assert.notEqual(STAFF_BROWSER_COOKIE, BROWSER_COOKIE);
});
