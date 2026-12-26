// Which requests count as a student opening a page (src/server/students.ts): only
// those write a visit down, and "new since your last visit" is counted from it.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { AHEAD_HEADER, fetchesAhead } from '../src/lib/studentPages/rules';
import { opensAPage } from '../src/server/students';

const request = (method: string, headers: Record<string, string> = {}) => new Request('https://academy.test/students/', { method, headers });

test('a page that is opened is a visit; one that is fetched ahead is not', () => {
  assert.equal(opensAPage(request('GET')), true);
  assert.equal(opensAPage(request('GET', { accept: 'text/html' })), true);
  assert.equal(opensAPage(request('GET', { [AHEAD_HEADER]: '1' })), false);
  assert.equal(opensAPage(request('GET', { 'X-Fetch-Ahead': '1' })), false);
  assert.equal(opensAPage(request('HEAD')), false);
  assert.equal(opensAPage(request('POST')), false);
});

test('the middleware asks before it lets a visit be written', () => {
  const middleware = readFileSync(new URL('../src/middleware.ts', import.meta.url), 'utf8');
  assert.match(middleware, /const visit = asksForPage && opensAPage\(request\) \?/);
});

test('after a rest nothing is fetched ahead, so the first page opened writes the visit', () => {
  // A visit is due 4 hours after the last one: a rest that long is always followed by a real opening.
  assert.equal(fetchesAhead({ sinceOpened: 4 * 3600_000, hidden: false, saveData: false, connection: undefined }), false);
});
