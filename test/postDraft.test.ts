// What a coach typed and did not post (src/lib/postDraft.ts): when it is kept, how long, and what is offered.
import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { DRAFT_DAYS, DRAFT_FIELDS, draftKey, draftSaid, forgetDrafts, isDraftKey, readDrafts, sameFields, withDraft, withoutDraft, worthKeeping, type Draft, type DraftFields } from '../src/lib/postDraft';

const NOW = Date.parse('2026-12-27T01:00:00Z');
const start: DraftFields = { kind: 'move', date: '2026-12-26', title: '', body: '', pin_until: '', position: '', program: '', video_change: '' };
const draft = (tab: string, changes: Partial<DraftFields> = {}, more: Partial<Draft> = {}): Draft => ({
  tab,
  form: tab,
  tried: [],
  at: NOW,
  fields: { ...start, title: 'Knee cut', ...changes },
  version: '',
  videoSeen: '',
  video: '',
  ...more,
});

describe('what is worth keeping', () => {
  test('of a new post: a title, notes or a video, not a choice that was only tried', () => {
    const keeps = (changes: Partial<DraftFields>, video = '') => worthKeeping({ fields: { ...start, ...changes }, video }, start, true);
    assert.equal(keeps({}), false);
    assert.equal(keeps({ kind: 'class', date: '2026-12-25', position: 'guard' }), false);
    assert.equal(keeps({ title: '  ' }), false);
    assert.equal(keeps({ title: 'Knee' }), true);
    assert.equal(keeps({ body: 'Grips' }), true);
    assert.equal(keeps({}, 'upload-1'), true);
  });
  test('of a post that is being edited: any change, also one that empties a field', () => {
    const was = { ...start, title: 'Knee cut', body: 'Grips first.' };
    const keeps = (changes: Partial<DraftFields>) => worthKeeping({ fields: { ...was, ...changes }, video: '' }, was, false);
    assert.equal(keeps({}), false);
    assert.equal(keeps({ body: '' }), true);
    assert.equal(keeps({ position: 'guard' }), true);
  });
});

describe('what the browser kept', () => {
  test('comes back as it was, the newest first', () => {
    const list = withDraft([draft('a', {}, { at: NOW - 1000 })], draft('b', { body: 'Line one\nline "two"' }));
    assert.deepEqual(readDrafts(JSON.stringify(list), NOW).map((d) => d.tab), ['b', 'a']);
    assert.deepEqual(readDrafts(JSON.stringify([list[1], list[0]]), NOW), list);
  });
  test('for a week, and nothing that is broken', () => {
    const week = DRAFT_DAYS * 24 * 60 * 60 * 1000;
    assert.equal(readDrafts(JSON.stringify([draft('a')]), NOW + week - 1).length, 1);
    assert.equal(readDrafts(JSON.stringify([draft('a')]), NOW + week).length, 0);
    for (const kept of [null, '', 'x', '{}', '[null]', '[{"at":1}]', JSON.stringify([{ ...draft('a'), fields: { title: 'x' } }]), JSON.stringify([{ ...draft('a'), tried: 'x' }])]) {
      assert.deepEqual(readDrafts(kept, NOW), [], String(kept));
    }
  });
  test('each form keeps its own: two tabs do not write over each other', () => {
    const both = withDraft(withDraft([], draft('a')), draft('b', { title: 'Armbar' }));
    const typedOn = withDraft(both, draft('a', { title: 'Knee cut from half guard' }));
    assert.deepEqual(typedOn.map((d) => [d.tab, d.fields.title]), [['a', 'Knee cut from half guard'], ['b', 'Armbar']]);
    assert.deepEqual(withoutDraft(typedOn, 'a').map((d) => d.tab), ['b'], 'posting one leaves the other');
    assert.equal(['1', '2', '3', '4', '5', '6', '7'].reduce((list, form) => withDraft(list, draft(form)), [] as Draft[]).length, 5);
  });
  test('put back in another tab it is the same post, and still its own', () => {
    const moved = withDraft(withoutDraft([draft('a')], 'a'), draft('b', {}, { form: 'a', tried: ['try-1'] }));
    const typedOn = withDraft(moved, draft('a', { title: 'typed in the first tab since' }));
    assert.deepEqual(readDrafts(JSON.stringify(typedOn), NOW).map((d) => [d.tab, d.form, d.tried]), [['a', 'a', []], ['b', 'a', ['try-1']]]);
  });
  test('the new post and each edited one have a place of their own', () => {
    assert.notEqual(draftKey(''), draftKey('3f2b8c1e'));
    assert.ok(isDraftKey(draftKey('')) && isDraftKey(draftKey('3f2b8c1e')) && !isDraftKey('theme'));
  });
  test('every field of the form is compared', () => {
    for (const name of DRAFT_FIELDS) assert.equal(sameFields(start, { ...start, [name]: 'other' }), false, name);
    assert.equal(sameFields(start, { ...start }), true);
  });
});

test('signing out takes everything that was typed, and leaves what else the browser keeps', () => {
  const kept = new Map([[draftKey(''), '[]'], ['theme', 'dark'], [draftKey('3f2b8c1e'), '[]'], ['sa-loops', 'x'], [draftKey('4f2b8c1e'), '[]']]);
  forgetDrafts({
    get length() {
      return kept.size;
    },
    key: (i: number) => [...kept.keys()][i] ?? null,
    removeItem: (key: string) => void kept.delete(key),
  });
  assert.deepEqual([...kept.keys()], ['theme', 'sa-loops']);
});

test('the offer says what it was, when, and what has become of it', () => {
  const how = { isNew: true, when: '7:42pm', changed: false, video: '' as const };
  assert.equal(draftSaid(draft('a'), how), 'You were writing a post and did not post it: "Knee cut" (7:42pm).');
  assert.equal(
    draftSaid(draft('a'), { ...how, isNew: false, changed: true, when: 'Friday, 7:42pm' }),
    'You were changing this post and did not save it (Friday, 7:42pm). Someone else has changed the post since.',
  );
  const untitled = draft('a', { title: '' }, { video: 'v' });
  const said = (video: 'arrived' | 'waiting' | 'gone') => draftSaid(untitled, { ...how, video }).replace('You were writing a post and did not post it (7:42pm). ', '');
  assert.equal(said('arrived'), 'Its video has arrived.');
  assert.equal(said('waiting'), 'Its video had not finished sending: you will need to choose it again.');
  assert.equal(said('gone'), 'Its video is not here any more, because one that is not posted is kept for a day: you will need to choose it again.', 'it had arrived, and was cleaned up after a day');
  assert.equal(draftSaid(untitled, how), 'You were writing a post and did not post it (7:42pm).', 'while it is not known, nothing is claimed');
});
