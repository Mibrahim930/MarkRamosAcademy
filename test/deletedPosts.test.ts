// A post that staff delete is put away for a week (src/server/studentPosts.ts).
// Nothing here touches the database: that nobody is shown it in the meantime is
// checked by reading every query on posts.
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { PLAYBACK_TTL_SECONDS } from '../src/server/media.mjs';
import { goneOn, PLAYS_ON_HOURS, PLAYS_ON_WORDS, restorable, RESTORE_DAYS } from '../src/server/studentPosts';

const DAY = 24 * 60 * 60 * 1000;

test('a deleted post can be restored for seven days, to the minute', () => {
  const now = Date.parse('2027-01-02T20:00:00Z');
  assert.equal(RESTORE_DAYS, 7);
  assert.equal(restorable(new Date(now), now), true);
  assert.equal(restorable(new Date(now - 7 * DAY + 60_000), now), true);
  assert.equal(restorable(new Date(now - 7 * DAY), now), false);
});

test("the day it is gone for good is a day of the academy's calendar", () => {
  // Ten in the evening of December 26 in New Jersey, already the 27th in UTC.
  assert.equal(goneOn(new Date('2026-12-27T03:00:00Z')), '2027-01-02');
  assert.equal(goneOn(new Date('2026-12-27T17:00:00Z')), '2027-01-03');
});

/**
 * The statements on posts that are for deleted ones too, by how they begin.
 * Every other one has to ask whether the post stands (standsSql, or visibleSql
 * and `visible`, which have it in them).
 */
const FOR_ALL: Record<string, string> = {
  'select v.id from student_videos v where v.id = any(${videoIds as string[]}::uuid[]) and ${carriedSql(': 'a deleted post keeps its videos: no other post may take one',
  'select 1 from student_videos v where v.id = ${id} and ${carriedSql()}': 'nor may one be discarded',
  'insert into student_posts (id,': 'a new post',
  'insert into student_post_clips (post_id,': 'the clips of a new post, or of the one that updatePost has locked',
  'select video_id from student_post_clips where post_id =': 'inside updatePost, which has just locked a post that stands',
  'delete from student_post_clips where post_id =': 'the same',
  'select v.id, v.storage_key from student_videos v where ${carriedSql(sql()`p.id =': 'deleting for good: all of its files',
  'update student_posts set kind =': 'inside updatePost, which has just locked a post that stands',
  'update student_posts set deleted_at = coalesce(': 'deleting, also when the button is pressed twice',
  'update student_posts set deleted_at = least(': 'deleting for good',
  'delete from student_posts where id =': 'deleting for good',
  'update student_videos v set discarded_at = now()': 'deleting for good: no other post has the video',
  'select v.id, v.created_at, (v.poster is not null)': 'uploads that no post has, deleted or not',
  'select v.id from student_videos v where (v.created_at <': 'uploads that no post has, deleted or not',
  'select p.id from student_posts p where p.deleted_at is not null and not': 'the clean-up',
  'select ${postColumns()}, p.deleted_at from': 'the list of deleted posts',
  'select p.id from student_progress w join student_posts p': 'the ticks on posts that a list has already chosen',
  'select id, ${versionSql()}::text as version, kind': 'reads by id what the statement before it chose',
};

test('every query on posts asks whether the post stands', () => {
  const folder = new URL('../src/server/', import.meta.url);
  const unused = new Set(Object.keys(FOR_ALL));
  let looked = 0;
  for (const file of readdirSync(folder).filter((name) => name.endsWith('.ts') && name !== 'db.ts')) {
    const code = readFileSync(new URL(file, folder), 'utf8');
    // A statement is a template after sql(), sql()<...> or tx; the short ones it is put together from are inside it.
    for (const [, body] of code.matchAll(/(?:sql\(\)|\btx)(?:<[^`]*?>)?`((?:[^`$]|\$(?!\{)|\$\{(?:[^`}]|`[^`]*`)*\})*)`/g)) {
      const statement = body.replace(/\s+/g, ' ').trim();
      if (!/^(select|insert|update|delete|with|\$\{selectSql)/.test(statement)) continue;
      if (!/student_posts|student_post_clips|carriedSql|postsWithVideo|selectSql/.test(statement)) continue;
      looked++;
      const known = Object.keys(FOR_ALL).find((start) => statement.startsWith(start));
      if (known) unused.delete(known);
      else assert.match(statement, /standsSql\(\)|visibleSql\(|\$\{visible\(|\$\{selectSql\(/, `${file}: "${statement.slice(0, 120)}" does not say what happens to a deleted post`);
    }
  }
  assert.ok(looked >= 25, `only ${looked} statements were found: is this still reading the code?`);
  assert.deepEqual([...unused], [], 'these are not in the code any more');
});

test('whatever asks whether a post carries a video asks it of its further clips too', () => {
  const folder = new URL('../src/server/', import.meta.url);
  const code = Object.fromEntries(['studentPosts.ts', 'studentSaves.ts'].map((file) => [file, readFileSync(new URL(file, folder), 'utf8')]));
  // Said once, of both places a video can stand in. Without it the clean-up would delete the file of a clip that is up.
  const said = /export const carriedSql = [\s\S]*?`;/.exec(code['studentPosts.ts'])?.[0] ?? '';
  assert.match(said, /exists \(select 1 from student_posts p where p\.video_id = v\.id and \$\{which\}\)\s+or exists \(select 1 from student_post_clips c join student_posts p on p\.id = c\.post_id where c\.video_id = v\.id and \$\{which\}\)/);
  for (const file of readdirSync(folder).filter((name) => name.endsWith('.ts') && name !== 'db.ts')) {
    const rest = readFileSync(new URL(file, folder), 'utf8').replace(said, '');
    assert.doesNotMatch(rest, /exists \(select 1 from student_posts\b[^)]*video_id = v\.id/, `${file} asks of the first clip only`);
  }
  const bodyOf = (name: string) => new RegExp(`function ${name}\\b[\\s\\S]*?\\n\\}`).exec(code['studentPosts.ts'].replaceAll('\r\n', '\n'))?.[0] ?? '';
  for (const name of ['claimVideos', 'deletePostForGood', 'waitingVideos', 'discardVideo', 'pruneUnusedVideos']) assert.match(bodyOf(name), /\$\{carriedSql\(/, name);
  // A student is given a clip by exactly the rule that shows them its post.
  assert.match(code['studentSaves.ts'], /viewer === 'staff' \? sql\(\)`true` : carriedSql\(visibleSql\(\{ today \}\)\)/);
});

test('what the pages say of a video that is being played is what its address does', () => {
  // One hour (it was six): what a parent is told when a video has to come down.
  assert.equal(PLAYBACK_TTL_SECONDS, 60 * 60);
  assert.equal(PLAYS_ON_HOURS, PLAYBACK_TTL_SECONDS / 3600);
  assert.equal(PLAYS_ON_WORDS, '1 hour');
  const privacy = readFileSync(new URL('../src/pages/privacy.astro', import.meta.url), 'utf8').replace(/\s+/g, ' ');
  assert.ok(privacy.includes(`can go on for up to ${PLAYS_ON_WORDS}. Both are deleted for good ${RESTORE_DAYS} days later`), 'the privacy page says other numbers');
  const staff = readFileSync(new URL('../src/pages/admin/student-posts.astro', import.meta.url), 'utf8');
  assert.equal(staff.match(/PLAYS_ON_WORDS\}/g)?.length, 3, 'the staff page says how long in three places, in the same words');
  assert.doesNotMatch(staff, /PLAYS_ON_HOURS/);
});
