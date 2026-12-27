// Brothers and sisters on one parent's email: parent+sam@gmail.com is an
// address of its own (src/server/students.ts). Nothing here touches the database.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { parseStudentLines, SAME_EMAIL, setupMessage, StudentInput } from '../src/server/students';

test('an address with a plus part is taken as it is, one student at a time', () => {
  assert.equal(StudentInput.parse({ name: 'Sam Reis', email: ' Parent+Sam@Gmail.com ' }).email, 'parent+sam@gmail.com');
});

test('and in a pasted list, each as a different one', () => {
  const { ready, problems } = parseStudentLines(
    'Pat Reis, parent@gmail.com\nSam Reis, parent+sam@gmail.com\nAna Reis\tparent+ana@gmail.com\nLia Reis <parent+lia@gmail.com>',
  );
  assert.deepEqual(problems, []);
  assert.deepEqual(ready.map((s) => s.email), ['parent@gmail.com', 'parent+sam@gmail.com', 'parent+ana@gmail.com', 'parent+lia@gmail.com']);
});

test('the same address twice is still refused, and that is when the page says what to do', () => {
  const { ready, problems } = parseStudentLines('Sam Reis, parent+sam@gmail.com\nAna Reis, PARENT+sam@gmail.com');
  assert.equal(ready.length, 1);
  assert.equal(problems.length, 1);
  assert.ok(problems[0].problem.endsWith(SAME_EMAIL));
});

test('the text that goes with a set-up link names the whole address', () => {
  const text = setupMessage({ name: 'Sam Reis', email: 'parent+sam@gmail.com', hasPassword: false }, 'https://x.test/w');
  assert.match(text, /You sign in with parent\+sam@gmail\.com\./);
});
