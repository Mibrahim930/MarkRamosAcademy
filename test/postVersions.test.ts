// Two coaches on one post (src/server/studentPosts.ts, src/server/postConflict.ts):
// who may save over what, and what the other one is told. Nothing here touches the database.
import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { differences } from '../src/server/postConflict';
import { mayOverwrite, PostInput, type PostFields, type StudentPost } from '../src/server/studentPosts';

const TODAY = '2026-12-26';

describe('who may save over a post', () => {
  test('a form filled in from the version the post still has', () => {
    assert.equal(mayOverwrite('v1', { seen: 'v1', form: 'mine' }), true);
    assert.equal(mayOverwrite('', { seen: '', form: 'mine' }), true, 'a post from before there were versions');
  });
  test('not one that was filled in from an earlier version', () => {
    assert.equal(mayOverwrite('theirs', { seen: 'v1', form: 'mine' }), false);
    assert.equal(mayOverwrite('theirs', { seen: '', form: 'mine' }), false);
    assert.equal(mayOverwrite('theirs', { seen: 'shown-before', form: 'mine' }), false, 'a third save after the coach was shown the second');
  });
  test('the form that saved it last may save it again: its first answer may have got lost', () => {
    assert.equal(mayOverwrite('mine', { seen: 'v1', form: 'mine' }), true);
  });
});

describe('what the post says now, where the form says something else', () => {
  const post: StudentPost = {
    id: 'p',
    kind: 'move',
    date: '2026-12-24',
    title: 'Knee cut',
    body: 'Grips first.',
    video: { id: 'video-1', hasPoster: true, width: 640, height: 360 },
    createdAt: new Date(),
    pinUntil: null,
    updatedAt: new Date(),
    position: 'passing',
    program: null,
    version: 'theirs',
  };
  const typed = (changes: Partial<Record<keyof PostFields, string>> = {}) =>
    PostInput.parse({ kind: 'move', date: post.date, title: post.title, body: post.body, position: 'passing', program: '', ...changes });
  const same = { seen: 'video-1', goes: false };

  test('nothing where both say the same', () => {
    assert.deepEqual(differences(post, typed(), same, TODAY), []);
  });

  test('each field in the words of the page, in the order of the form', () => {
    assert.deepEqual(differences(post, typed({ kind: 'class', date: '2026-12-26', title: 'Knee slice', body: 'Mine', position: 'guard', program: 'no-gi' }), same, TODAY), [
      { label: 'What it is', now: 'Move of the day' },
      { label: 'Date', now: 'Thursday, December 24' },
      { label: 'Title', now: 'Knee cut' },
      { label: 'Position', now: 'Guard passing' },
      { label: 'Program', now: 'Not chosen' },
      { label: 'Notes', now: 'Grips first.' },
    ]);
  });

  test('a day at the top, unless it has passed', () => {
    const news: StudentPost = { ...post, kind: 'announcement', position: null, video: null, pinUntil: '2027-01-02' };
    const form = typed({ kind: 'announcement', position: '', pinUntil: '' });
    const none = { seen: '', goes: false };
    assert.deepEqual(differences(news, form, none, TODAY), [{ label: 'At the top until', now: 'Saturday, January 2, 2027' }]);
    assert.deepEqual(differences({ ...news, pinUntil: '2026-12-25' }, form, none, TODAY), []);
    assert.deepEqual(differences({ ...news, pinUntil: null }, typed({ kind: 'announcement', position: '', pinUntil: '2027-01-02' }), none, TODAY), [
      { label: 'At the top until', now: 'Not kept at the top' },
    ]);
  });

  test('a video that somebody else put there is named, with what saving does to it', () => {
    const said = (video: StudentPost['video'], form: { seen: string; goes: boolean }) => differences({ ...post, video }, typed(), form, TODAY).map((d) => d.now);
    const other = { ...post.video!, id: 'video-2' };
    assert.deepEqual(said(other, { seen: 'video-1', goes: false }), ['Another video was put on it. It stays if you save yours.']);
    assert.deepEqual(said(other, { seen: 'video-1', goes: true }), ['Another video was put on it. Saving yours deletes that one.']);
    assert.deepEqual(said(other, { seen: '', goes: true }), ['A video was put on it. Saving yours deletes that one.']);
    assert.deepEqual(said(null, { seen: 'video-1', goes: false }), ['The video was taken off. Saving yours does not bring it back.']);
  });
});
