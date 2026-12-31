// Several videos for one post, or a post for each (src/lib/postClips.ts, and the
// parts in src/server/studentPosts.ts). Nothing here touches the database.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, test } from 'node:test';
import { cleanClipsAs, clipLabel, CLIPS_AS, CLIPS_MAX, clipsInOrder, clipsNote, moveClip, partTitle, partTitleProblem, tooManyClips } from '../src/lib/postClips';
import { draftSaid, readDrafts, worthKeeping, type Draft } from '../src/lib/postDraft';
import { clipsPlan, idsOf, partId, partsOf, POST_TITLE_MAX, PostInput, videosOf } from '../src/server/studentPosts';
import { isUuid } from '../src/server/students';

const FORM = '3f2b8c1e-0000-4000-8000-000000000001';
const input = PostInput.parse({ kind: 'move', date: '2026-12-31', title: 'Gi Guard', body: 'Grips first.', position: 'guard', program: 'no-gi' });

describe('together or separate', () => {
  test('one of the two, and nothing else, is an answer', () => {
    for (const as of CLIPS_AS) assert.equal(cleanClipsAs(as), as);
    for (const asked of ['', 'Together', 'both']) assert.equal(cleanClipsAs(asked), null);
  });
});

describe('the clips of a post', () => {
  test('stand in order, the first one first, each once', () => {
    assert.deepEqual(clipsInOrder('a', ['b', 'c']), ['a', 'b', 'c']);
    assert.deepEqual(clipsInOrder('a', []), ['a']);
    assert.deepEqual(clipsInOrder(null, []), []);
    assert.deepEqual(clipsInOrder('a', ['b', 'a', '', 'b']), ['a', 'b']);
  });
  test('without the first, the next one takes its place', () => {
    assert.deepEqual(clipsInOrder(null, ['b', 'c']), ['b', 'c']);
  });
  test('are the video and those after it', () => {
    const clip = (id: string) => ({ id, hasPoster: false, width: null, height: null });
    assert.deepEqual(videosOf({ video: clip('a'), clips: [clip('b'), clip('c')] }), ['a', 'b', 'c']);
    assert.deepEqual(videosOf({ video: null, clips: [] }), []);
  });
  test('move one place up or down, and not past an end', () => {
    const list = ['a', 'b', 'c'];
    assert.deepEqual(moveClip(list, 2, -1), ['a', 'c', 'b']);
    assert.deepEqual(moveClip(list, 0, 1), ['b', 'a', 'c']);
    assert.equal(moveClip(list, 0, -1), list);
    assert.equal(moveClip(list, 2, 1), list);
    assert.equal(moveClip(list, -1, 1), list);
    assert.deepEqual(list, ['a', 'b', 'c'], 'the list itself is left alone');
  });
  test('are named and counted in words', () => {
    assert.equal(clipLabel(1, 3), 'Clip 2 of 3');
    assert.equal(clipsNote(0), '', 'nothing is said of one video, or of none');
    assert.equal(clipsNote(2), '3 clips');
    assert.equal(tooManyClips, `Up to ${CLIPS_MAX} videos can go up together.`);
  });
});

describe('a post for each clip', () => {
  test('has the title with its part after it, and all else the same', () => {
    const parts = partsOf(input, ['a', 'b'], FORM);
    assert.deepEqual(parts.map((part) => [part.input.title, part.video]), [['Gi Guard · Part 1', 'a'], ['Gi Guard · Part 2', 'b']]);
    for (const part of parts) assert.deepEqual({ ...part.input, title: input.title }, input);
  });
  test('has an id that the same form always gives, so that a form sent twice makes them once', () => {
    const ids = partsOf(input, Array.from({ length: CLIPS_MAX }, (_, i) => `v${i}`), FORM).map(({ id }) => id);
    assert.equal(ids[0], FORM, 'the first has the id a single post would have');
    assert.equal(new Set(ids).size, CLIPS_MAX);
    assert.ok(ids.every(isUuid));
    assert.equal(partId(FORM, 2), ids[1]);
    assert.notEqual(partId(FORM.replace('1', '2'), 2), ids[1]);
  });
  test('is not another post to its own form: a second try asks nothing about the parts the first one made', () => {
    assert.deepEqual(idsOf(FORM), Array.from({ length: CLIPS_MAX }, (_, i) => partId(FORM, i + 1)));
    const page = readFileSync(new URL('../src/pages/admin/student-posts.astro', import.meta.url), 'utf8');
    assert.equal(page.match(/movesFrom\([^\n]*editing \? \[editing\.id\] : idsOf\(values\.formId\)/g)?.length, 2);
  });
  test('needs a title with room for the part', () => {
    const longest = 'x'.repeat(POST_TITLE_MAX - ' · Part 3'.length);
    assert.equal(partTitleProblem(longest, 3, POST_TITLE_MAX), null);
    assert.equal(partTitle(longest, 3).length, POST_TITLE_MAX);
    assert.equal(partTitleProblem(`${longest}x`, 3, POST_TITLE_MAX), '"Part 3" goes after the title of separate posts: keep the title to 91 characters or fewer.');
    assert.ok(partTitleProblem(longest, 10, POST_TITLE_MAX), 'a tenth part takes one more');
  });
});

describe('what saving an edited post does to its clips', () => {
  const form = { change: 'keep', videoId: '', furtherSeen: ['b', 'c'], dropped: [] as string[] };
  const save = (now: string[], asked: Partial<typeof form>) => clipsPlan(now, { ...form, ...asked }).videos;
  /** The browser sends a save again when its answer got lost, up to three times: the post has changed by then, and the form has not. */
  const threeTimes = (asked: Partial<typeof form>) => [1, 2, 3].reduce<string[]>((now) => save(now, asked), ['a', 'b', 'c']);

  test('the same save sent again takes nothing more off', () => {
    assert.deepEqual(threeTimes({ change: 'remove' }), ['b', 'c'], 'the first clip, and only that one');
    assert.deepEqual(threeTimes({ dropped: ['b'] }), ['a', 'c']);
    assert.deepEqual(threeTimes({ change: 'remove', dropped: ['b'] }), ['c']);
    assert.deepEqual(threeTimes({ change: 'remove', dropped: ['b', 'c'] }), []);
    assert.deepEqual(threeTimes({ change: 'replace', videoId: 'n' }), ['n', 'b', 'c']);
    assert.deepEqual(threeTimes({}), ['a', 'b', 'c']);
  });
  test('a clip that was shown as a further one is never taken for the first', () => {
    // The first was removed, the answer got lost, and the coach then chose something else.
    assert.deepEqual(save(['b', 'c'], { change: 'replace', videoId: 'n' }), ['n', 'b', 'c']);
    assert.deepEqual(save(['b', 'c'], { change: 'keep' }), ['b', 'c']);
    assert.deepEqual(save(['b', 'c'], { change: 'keep', dropped: ['b'] }), ['c']);
    assert.equal(clipsPlan(['b', 'c'], form).current, null);
  });
  test('a post with one video, or none, is as it was', () => {
    const one = { furtherSeen: [] };
    assert.deepEqual(save(['a'], { ...one, change: 'remove' }), []);
    assert.deepEqual(save([], { ...one, change: 'remove' }), []);
    assert.deepEqual(save(['a'], { ...one, change: 'replace', videoId: 'n' }), ['n']);
    // Their own first try put another one on it: the new choice is about that one.
    assert.deepEqual(save(['n'], { ...one, change: 'remove' }), []);
    assert.deepEqual(clipsPlan(['a'], { ...form, ...one, change: 'replace' }), { current: 'a', videos: [], problem: 'choose' });
    assert.equal(clipsPlan(['x'], { ...form, ...one, change: '', videoId: 'n' }).problem, 'changed');
  });
  test('is asked of this rule by the page', () => {
    const page = readFileSync(new URL('../src/pages/admin/student-posts.astro', import.meta.url), 'utf8');
    assert.match(page, /clipsPlan\(/);
    assert.doesNotMatch(page, /videoPlan\(/);
  });
});

describe('the staff form', () => {
  const page = readFileSync(new URL('../src/pages/admin/student-posts.astro', import.meta.url), 'utf8');
  test('sends nothing of several videos until there are two', () => {
    assert.match(page, /<fieldset class="clips-as" hidden disabled data-clips-as>/);
    assert.match(page, /clipsAs\.hidden = clipsAs\.disabled = !many/);
    assert.match(page, /for \(const \{ id \} of clips\.slice\(1\)\) fields\.append\('clip_id', id\)/);
  });
  test('takes several files for a new post only, and goes up together unless told otherwise', () => {
    // Not `={!editing}`: Astro writes that as multiple="false", which a browser takes for yes.
    assert.match(page, /multiple=\{editing \? undefined : true\}/);
    assert.match(page, /name="clips_as" value="together" checked required/);
  });
});

describe('what was typed with several videos', () => {
  const draft = { tab: 't', form: 'f', tried: [], at: 1000, fields: { kind: 'move', date: '', title: 'Gi Guard', body: '', pin_until: '', position: '', program: '', video_change: '' }, version: '', videoSeen: '', video: 'a' } satisfies Draft;
  test('comes back with all of them, and one from before there were several still does', () => {
    const several: Draft = { ...draft, clips: ['b', 'c'], clipsAs: 'separate' };
    assert.deepEqual(readDrafts(JSON.stringify([several]), 2000), [several]);
    assert.deepEqual(readDrafts(JSON.stringify([draft]), 2000), [draft]);
    assert.deepEqual(readDrafts(JSON.stringify([{ ...draft, clips: [1] }, { ...draft, clips: 'b' }]), 2000), []);
  });
  test('keeps the place of one that had not begun to send', () => {
    const queued: Draft = { ...draft, clips: ['b', '', ''], clipsAs: 'together' };
    assert.deepEqual(readDrafts(JSON.stringify([queued]), 2000)[0].clips, ['b', '', '']);
    const nothing = { ...draft.fields, title: '' };
    assert.equal(worthKeeping({ fields: nothing, video: '', clips: [''] }, nothing, true), true, 'none had begun, and nothing was typed');
    const page = readFileSync(new URL('../src/pages/admin/student-posts.astro', import.meta.url), 'utf8');
    assert.match(page, /wantsVideo\(\) \? clips\.map\(\(\{ upload, id \}\) => upload\?\.id \|\| id\) : \[\]/, 'no place is left out');
  });
  test('keeps the clips that were ticked to go, and that alone is worth keeping', () => {
    const ticked: Draft = { ...draft, video: '', clipsSeen: 'b c', dropped: ['b'] };
    assert.deepEqual(readDrafts(JSON.stringify([ticked]), 2000), [ticked]);
    assert.equal(worthKeeping(ticked, ticked.fields, false), true);
    assert.equal(worthKeeping({ ...ticked, dropped: [] }, ticked.fields, false), false);
    assert.deepEqual(readDrafts(JSON.stringify([{ ...ticked, dropped: 'b' }, { ...ticked, clipsSeen: 1 }]), 2000), []);
  });
  test('says how many', () => {
    const said = (one: Draft) => draftSaid(one, { isNew: true, when: '7:42pm', changed: false, video: 'arrived' });
    assert.match(said({ ...draft, clips: ['b', 'c'] }), /It has 3 videos: those that had arrived come back with it, and it says which are missing\.$/);
    assert.match(said(draft), /Its video has arrived\.$/);
  });
});

test('a further clip goes with its post, and stands on one post only', () => {
  const schema = readFileSync(new URL('../src/server/db.ts', import.meta.url), 'utf8').replaceAll('\r\n', '\n');
  const table = /create table if not exists student_post_clips \([\s\S]*?\n\);/.exec(schema)?.[0] ?? '';
  assert.match(table, /post_id uuid not null references student_posts\(id\) on delete cascade/);
  assert.match(table, /video_id uuid not null unique references student_videos\(id\)/);
  assert.match(table, /primary key \(post_id, position\)/);
});
