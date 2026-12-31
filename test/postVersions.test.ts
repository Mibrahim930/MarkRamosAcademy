// Two coaches on one post (src/server/studentPosts.ts, src/server/postConflict.ts):
// who may save over what, and what the other one is told. Nothing here touches the database.
import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { differences, type FormVideo } from '../src/server/postConflict';
import { mayOverwrite, PostInput, type PostFields, type StudentPost } from '../src/server/studentPosts';

const TODAY = '2026-12-26';

describe('who may save over a post', () => {
  const form = { seen: 'v1', tried: [], save: 'mine' };
  test('a form filled in from the version the post still has', () => {
    assert.equal(mayOverwrite('v1', form), true);
    assert.equal(mayOverwrite('', { ...form, seen: '' }), true, 'a post from before there were versions');
  });
  test('not one that was filled in from an earlier version', () => {
    assert.equal(mayOverwrite('theirs', form), false);
    assert.equal(mayOverwrite('theirs', { ...form, seen: '' }), false);
    assert.equal(mayOverwrite('theirs', { ...form, seen: 'shown-before' }), false, 'a third save after the coach was shown the second');
  });
  test('a try whose answer got lost may be made again, with corrections or by itself', () => {
    assert.equal(mayOverwrite('lost', { ...form, tried: ['earlier', 'lost'] }), true);
    assert.equal(mayOverwrite('mine', form), true, 'the browser sent the same one twice');
  });
  test('another tab with the same text is somebody else', () => {
    // Tab 1 typed it and never sent it. Tab 2 put it back, wrote more, and posted it as "tab-2".
    assert.equal(mayOverwrite('tab-2', { seen: '', tried: [], save: 'tab-1' }), false);
    // Tab 1 sent it without an answer; tab 2 has that from the draft, and posted a better one since.
    assert.equal(mayOverwrite('tab-2', { seen: '', tried: ['tab-1'], save: 'tab-1-again' }), false);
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
    clips: [],
    createdAt: new Date(),
    pinUntil: null,
    updatedAt: new Date(),
    position: 'passing',
    program: null,
    version: 'theirs',
  };
  const typed = (changes: Partial<Record<keyof PostFields, string>> = {}) =>
    PostInput.parse({ kind: 'move', date: post.date, title: post.title, body: post.body, position: 'passing', program: '', ...changes });
  const same = { seen: 'video-1', mine: '', goes: false };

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
    const none = { seen: '', mine: '', goes: false };
    assert.deepEqual(differences(news, form, none, TODAY), [{ label: 'At the top until', now: 'Saturday, January 2, 2027' }]);
    assert.deepEqual(differences({ ...news, pinUntil: '2026-12-25' }, form, none, TODAY), []);
    assert.deepEqual(differences({ ...news, pinUntil: null }, typed({ kind: 'announcement', position: '', pinUntil: '2027-01-02' }), none, TODAY), [
      { label: 'At the top until', now: 'Not kept at the top' },
    ]);
  });

  test('a video that somebody else put there is named, with what saving does to it', () => {
    const said = (video: StudentPost['video'], form: FormVideo) => differences({ ...post, video }, typed(), form, TODAY).map((d) => d.now);
    const other = { ...post.video!, id: 'video-2' };
    assert.deepEqual(said(other, { seen: 'video-1', mine: '', goes: false }), ['Another video was put on it. It stays if you save yours.']);
    assert.deepEqual(said(other, { seen: 'video-1', mine: 'upload', goes: true }), ['Another video was put on it. Saving yours deletes that one.']);
    assert.deepEqual(said(other, { seen: '', mine: 'upload', goes: true }), ['A video was put on it. Saving yours deletes that one.']);
    assert.deepEqual(said(other, { seen: '', mine: 'video-2', goes: true }), [], 'their own upload, posted from another tab');
    assert.deepEqual(said(null, { seen: 'video-1', mine: '', goes: false }), ['The video was taken off. Saving yours does not bring it back.']);
  });

  test('and so is a change to the clips after the first', () => {
    const clip = (id: string) => ({ ...post.video!, id });
    const said = (clips: string[], furtherSeen: string[], furtherMine = furtherSeen) =>
      differences({ ...post, clips: clips.map(clip) }, typed(), { ...same, furtherSeen, furtherMine }, TODAY);
    assert.deepEqual(said(['b', 'c'], ['b', 'c']), []);
    assert.deepEqual(said(['b'], ['b', 'c'], ['b']), [], 'both took the same one off');
    assert.deepEqual(said(['b'], ['b', 'c']), [{ label: 'Clips', now: 'The post has 2 clips now.' }]);
    assert.deepEqual(said([], ['b']), [{ label: 'Clips', now: 'The clips after the first were taken off.' }]);
    // The first was taken off, so the next one leads: that is no other video, and saving does not delete it.
    const led = { ...post, video: clip('b'), clips: [clip('c')] };
    assert.deepEqual(differences(led, typed(), { ...same, goes: true, furtherSeen: ['b', 'c'], furtherMine: ['b', 'c'] }, TODAY), [
      { label: 'Video', now: 'The video was taken off. Saving yours does not bring it back.' },
    ]);
  });
});
