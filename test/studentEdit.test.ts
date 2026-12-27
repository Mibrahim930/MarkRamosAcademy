// Two coaches on one student (src/lib/studentEdit.ts): what a save writes, and
// when it asks first. Nothing here touches the database.
import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { editOf, shownKey, type Shown } from '../src/lib/studentEdit';

const was: Shown = { name: 'Cara Diaz', email: 'cara@x.test', belt: 'white.1.' };

describe('a save from a page that somebody else has overtaken', () => {
  test('writes only what this coach changed, whatever the other one did', () => {
    const now = { ...was, email: 'cara.new@x.test' };
    assert.deepEqual(editOf(was, { ...was, belt: 'white.2.' }, now), { changed: ['belt'], clashes: [], others: ['email'] });
    for (const part of ['name', 'email', 'belt'] as const) {
      const others = { ...now, [part]: was[part] };
      assert.deepEqual(editOf(was, { ...was, [part]: 'mine' }, others).changed, [part], part);
      assert.deepEqual(editOf(was, { ...was, [part]: 'mine' }, others).clashes, [], part);
    }
  });
  test('asks where both changed the same thing', () => {
    for (const part of ['name', 'email', 'belt'] as const) {
      assert.deepEqual(editOf(was, { ...was, [part]: 'mine' }, { ...was, [part]: 'theirs' }), { changed: [part], clashes: [part], others: [] }, part);
      assert.deepEqual(editOf(was, { ...was, [part]: 'same' }, { ...was, [part]: 'same' }).clashes, [], `${part}: both typed the same`);
    }
  });
  test('and a save that changes nothing changes nothing', () => {
    assert.deepEqual(editOf(was, was, { name: 'A', email: 'b', belt: 'c' }), { changed: [], clashes: [], others: ['name', 'email', 'belt'] });
  });
  test('a form that does not say what it showed is asked about whatever differs', () => {
    const none = { name: '', email: '', belt: '' };
    assert.deepEqual(editOf(none, was, was).clashes, []);
    assert.deepEqual(editOf(none, was, { ...was, email: 'cara.new@x.test' }).clashes, ['email']);
  });
});

test('"Save mine anyway" is for the student as they were shown, and for no later one', () => {
  assert.equal(shownKey(was), shownKey({ ...was }));
  for (const part of ['name', 'email', 'belt'] as const) assert.notEqual(shownKey(was), shownKey({ ...was, [part]: 'later' }), part);
  assert.notEqual(shownKey({ name: 'a', email: 'b","c', belt: 'd' }), shownKey({ name: 'a', email: 'b', belt: 'c","d' }));
});
