// Where a student signs out. On a phone the button in the band sat just under
// the site's Menu and asked nothing, so a slip of the finger signed a student
// out; there it is on the account page instead. Wider screens keep the band's.
// No test here opens a browser: these read the two files, so that the two
// halves (hidden in one place, shown in the other) cannot drift apart.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const read = (file: string) => readFileSync(new URL(`../src/${file}`, import.meta.url), 'utf8').replace(/\s+/g, ' ');
const bar = read('components/students/StudentBar.astro');
const account = read('pages/students/account.astro');
const SIGN_OUT = 'action="/api/students/logout"';

test('the band keeps its Sign out, and hides it under 48rem', () => {
  assert.ok(bar.includes(`${SIGN_OUT} class="sb-way-out"`));
  assert.ok(bar.includes('@media (width < 48rem) { .sb-way-out { display: none; } }'));
});

test('the account page has a Sign out, shown only under 48rem', () => {
  assert.ok(account.includes(`${SIGN_OUT} class="ac-out"`));
  assert.match(account, /class="ac-out">\s*<button type="submit" class="btn btn-outline">Sign out<\/button>/);
  assert.ok(account.includes('@media (width >= 48rem) { .ac-out { display: none; } }'));
});

test('one width decides both, so there is always exactly one', () => {
  assert.equal(bar.match(/\.sb-way-out \{ display: none; \}/g)?.length, 1);
  assert.equal(account.match(/\.ac-out \{ display: none; \}/g)?.length, 1);
});
