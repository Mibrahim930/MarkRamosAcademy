// The rules behind /admin/student-posts/ (src/server/studentPosts.ts): dates,
// the day at the top, notes, titles from the timetable and the words shown
// to staff. Nothing here touches the database.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, test } from 'node:test';
import { defaultClasses, type ClassSlot } from '../src/data/schedule';
import { sameDayFirst, sameDaySaid } from '../src/lib/studentText';
import {
  asksAboutDay,
  classTitles,
  cleanKind,
  COMPETITION_DATE_MIN,
  cleanNotes,
  cleanTitle,
  formatPostDate,
  formatPostDay,
  KIND_LABELS,
  needsVideo,
  pinProblem,
  POST_BODY_MAX,
  POST_KINDS,
  postDateProblem,
  PostInput,
  sizeLabel,
  tooLargeMessage,
  videoPlan,
} from '../src/server/studentPosts';
import { sentLabel } from '../src/server/time';

const TODAY = '2026-12-25';

describe('the kinds of post', () => {
  test('the database takes every kind the site has, and no other', () => {
    // The last list in the schema is the one in force: it is put in place on every start.
    const schema = readFileSync(new URL('../src/server/db.ts', import.meta.url), 'utf8');
    const lists = [...schema.matchAll(/check \(kind in \(([^)]*)\)\)( not valid)?/g)];
    assert.deepEqual(lists.at(-1)?.[1].split(',').map((kind) => kind.replaceAll("'", '')), [...POST_KINDS]);
    assert.ok(lists.at(-1)?.[2], '"not valid": rows that are there already must never stop the schema');
    assert.match(schema, /drop constraint if exists student_posts_kind_check;\s*alter table student_posts add constraint student_posts_kind_check\b/);
  });

  test('the staff list is narrowed to a kind that there is, or to none', () => {
    for (const kind of POST_KINDS) assert.equal(cleanKind(kind), kind);
    for (const asked of [null, '', 'match', 'MOVE', "move' or 1=1"]) assert.equal(cleanKind(asked), null);
  });

  test('the form takes a competition video, and like a class video it needs a video', () => {
    assert.equal(PostInput.parse({ kind: 'competition', date: TODAY, title: 'Blue belt final', body: '' }).kind, 'competition');
    assert.equal(PostInput.safeParse({ kind: 'match', date: TODAY, title: 'Blue belt final', body: '' }).success, false);
    assert.deepEqual(POST_KINDS.filter(needsVideo), ['class', 'competition']);
    assert.equal(KIND_LABELS.competition, 'Competition video');
  });
});

describe('the date of a post', () => {
  test('a move, a class video or a competition video may be dated up to 30 days ahead', () => {
    for (const kind of ['move', 'class', 'competition'] as const) {
      assert.equal(postDateProblem(kind, TODAY, TODAY), null);
      assert.equal(postDateProblem(kind, '2027-01-24', TODAY), null, '30 days');
      assert.match(postDateProblem(kind, '2027-01-25', TODAY) ?? '', /up to 30 days ahead.*Sunday, January 24, 2027\.$/, '31 days');
      assert.ok(postDateProblem(kind, '2062-12-25', TODAY));
    }
    assert.match(postDateProblem('move', '2027-01-25', TODAY) ?? '', /^A move can/);
    assert.match(postDateProblem('competition', '2027-01-25', TODAY) ?? '', /^A competition video can/);
  });

  test('an announcement may be dated up to a year ahead', () => {
    assert.equal(postDateProblem('announcement', '2027-12-25', TODAY), null);
    assert.match(postDateProblem('announcement', '2027-12-26', TODAY) ?? '', /up to a year ahead/);
  });

  test('nothing is dated more than a year back, unless that is the date the post already has', () => {
    for (const kind of ['move', 'class', 'announcement'] as const) {
      const old = { kind, date: '2025-12-24' };
      assert.equal(postDateProblem(kind, '2025-12-25', TODAY), null);
      assert.match(postDateProblem(kind, '2025-12-24', TODAY) ?? '', /more than a year ago, and only a competition video/);
      assert.equal(postDateProblem(kind, '2025-12-24', TODAY, old), null, 'fixing a typo in an old post');
      assert.ok(postDateProblem(kind, '2025-12-23', TODAY, old));
    }
    assert.equal(postDateProblem('class', '2025-12-24', TODAY, { kind: 'move', date: '2025-12-24' }), null, 'an old move that was a class video');
    assert.ok(postDateProblem('move', '2062-01-01', TODAY, { kind: 'move', date: '2062-01-01' }), 'a date far ahead is refused even when it was there');
  });

  test('a competition video may be of an old match', () => {
    for (const date of ['2025-12-24', '2019-03-02', '2004-02-29', COMPETITION_DATE_MIN]) {
      assert.equal(postDateProblem('competition', date, TODAY), null, date);
    }
    for (const date of ['1989-12-31', '1919-03-02', '0202-01-01']) {
      assert.match(postDateProblem('competition', date, TODAY) ?? '', /dated back to 1990\. Check the year/, date);
    }
  });

  test('an old match does not become an old post of another kind', () => {
    const match = { kind: 'competition', date: '2019-03-02' } as const;
    for (const kind of ['move', 'class', 'announcement'] as const) {
      assert.match(postDateProblem(kind, match.date, TODAY, match) ?? '', /only a competition video can be that old/, kind);
      assert.equal(postDateProblem(kind, '2026-12-01', TODAY, match), null, 'with a date it may have, it does');
    }
    assert.equal(postDateProblem('competition', match.date, TODAY, match), null);
    assert.equal(postDateProblem('competition', '2025-12-24', TODAY, { kind: 'class', date: '2025-12-24' }), null, 'an old class video may');
  });

  test('a year typed with two digits is said to be that, not taken for no date', () => {
    const post = { kind: 'competition', title: 'Blue belt final', body: '' };
    const said = (date: string) => PostInput.safeParse({ ...post, date }).error?.issues[0].message;
    assert.equal(said('2019-03-02'), undefined);
    assert.equal(said('0019-03-02'), 'That is not a real date. Type the year with four digits.');
    assert.equal(said(''), 'Choose a date.');
  });

  test('February 29 is an ordinary day', () => {
    assert.equal(postDateProblem('announcement', '2029-02-28', '2028-02-29'), null);
    assert.ok(postDateProblem('announcement', '2029-03-01', '2028-02-29'));
    assert.equal(postDateProblem('move', '2027-03-01', '2028-02-29'), null);
    assert.ok(postDateProblem('move', '2027-02-28', '2028-02-29'));
  });

  test('the year is written only when it is not this year', () => {
    assert.equal(formatPostDate('2026-12-24', TODAY), 'Thursday, December 24');
    assert.equal(formatPostDate('2027-01-04', TODAY), 'Monday, January 4, 2027');
    assert.equal(formatPostDate('2019-03-02', TODAY), 'Saturday, March 2, 2019');
    assert.equal(formatPostDay('2027-01-09', TODAY), 'January 9, 2027');
    assert.equal(formatPostDay('2027-01-09', '2027-01-02'), 'January 9');
  });
});

describe('a second move on one day', () => {
  test('is asked about for a new move, and for one that is moved to another day or made of another kind', () => {
    const move = { kind: 'move', date: TODAY } as const;
    assert.equal(asksAboutDay(move), true);
    assert.equal(asksAboutDay(move, { kind: 'move', date: '2026-12-24' }), true);
    assert.equal(asksAboutDay(move, { kind: 'class', date: TODAY }), true);
  });
  test('not for a typing mistake put right in a move of that day, nor for anything but a move', () => {
    assert.equal(asksAboutDay({ kind: 'move', date: TODAY }, { kind: 'move', date: TODAY }), false);
    for (const kind of ['class', 'competition', 'announcement'] as const) assert.equal(asksAboutDay({ kind, date: TODAY }), false, kind);
  });
  test('names what is there', () => {
    assert.equal(sameDaySaid(['Knee cut']), 'There is already a move for this day: "Knee cut".');
    assert.equal(sameDaySaid(['Knee cut', 'Armbar']), 'There are already 2 moves for this day: "Knee cut", "Armbar".');
  });
  test('and says by its title which one students will see first', () => {
    assert.equal(sameDayFirst({ titles: ['Knee cut'], first: null }, 'Kimura'), 'Students will see yours, "Kimura", first on that day, and the other in the library.');
    assert.equal(sameDayFirst({ titles: ['Knee cut', 'Armbar'], first: null }, ' '), 'Students will see yours first on that day, and the others in the library.');
    assert.equal(
      sameDayFirst({ titles: ['Knee cut'], first: 'Knee cut' }, 'An old move, moved here'),
      'Students will see "Knee cut" first on that day, because it was posted later than this one. This one will be in the library.',
    );
  });
});

describe('an announcement at the top of the student home', () => {
  test('from today to 60 days ahead, or not at all', () => {
    assert.equal(pinProblem('', TODAY), null);
    assert.equal(pinProblem(TODAY, TODAY), null);
    assert.equal(pinProblem('2027-02-23', TODAY), null, '60 days');
    assert.match(pinProblem('2027-02-24', TODAY) ?? '', /up to 60 days.*February 23, 2027/);
    assert.match(pinProblem('2026-12-24', TODAY) ?? '', /already passed/);
  });

  test('the form takes an empty day or a real one', () => {
    const post = { kind: 'announcement', date: TODAY, title: 'Open mat', body: '' };
    assert.equal(PostInput.parse(post).pinUntil, '');
    assert.equal(PostInput.parse({ ...post, pinUntil: '2027-01-09' }).pinUntil, '2027-01-09');
    assert.equal(PostInput.safeParse({ ...post, pinUntil: '2027-02-30' }).success, false);
  });
});

describe('notes', () => {
  test('a line break counts once, as it does in the browser', () => {
    assert.equal(cleanNotes('Grips first.\r\n\r\nThen hips.\r\n'), 'Grips first.\n\nThen hips.');
    const post = { kind: 'move', date: TODAY, title: 'Scissor sweep' };
    const longest = `${'a\r\n'.repeat(POST_BODY_MAX / 2 - 1)}aa`;
    assert.ok(longest.length > POST_BODY_MAX);
    assert.equal(PostInput.parse({ ...post, body: longest }).body.length, POST_BODY_MAX);
    assert.equal(PostInput.safeParse({ ...post, body: `${longest}a` }).success, false);
  });
});

describe('null characters', () => {
  test('are taken out of the title and the notes: the database refuses them', () => {
    assert.equal(cleanTitle(' Arm\0bar '), 'Armbar');
    assert.equal(cleanNotes('Grips\0\r\nHips\0'), 'Grips\nHips');
    const post = PostInput.parse({ kind: 'move', date: TODAY, title: 'Arm\0bar', body: 'a\0b' });
    assert.deepEqual([post.title, post.body], ['Armbar', 'ab']);
    assert.equal(PostInput.safeParse({ kind: 'move', date: TODAY, title: '\0 ', body: '' }).success, false, 'nothing left is no title');
  });
});

describe('what saving does to the video of a post', () => {
  test('keep and remove mean that, whatever video came along', () => {
    assert.deepEqual(videoPlan('keep', 'new', 'old'), { video: 'old' });
    assert.deepEqual(videoPlan('remove', 'new', 'old'), { video: null });
    assert.deepEqual(videoPlan('remove', 'new', null), { video: null }, 'asked again after the first try had removed it');
  });

  test('replace needs a video, and can be asked twice', () => {
    assert.deepEqual(videoPlan('replace', 'new', 'old'), { video: 'new' });
    assert.deepEqual(videoPlan('replace', 'new', 'new'), { video: 'new' });
    assert.deepEqual(videoPlan('replace', '', 'old'), { problem: 'choose' });
  });

  test('a form that showed no video adds one, but never replaces one it did not show', () => {
    assert.deepEqual(videoPlan('', '', null), { video: null });
    assert.deepEqual(videoPlan('', 'new', null), { video: 'new' });
    assert.deepEqual(videoPlan('', 'new', 'new'), { video: 'new' });
    assert.deepEqual(videoPlan('', '', 'other'), { video: 'other' }, 'a text change leaves it alone');
    assert.deepEqual(videoPlan('', 'new', 'other'), { problem: 'changed' });
  });
});

describe('titles from the timetable', () => {
  const slot = (day: ClassSlot['day'], start: string, end: string, name: string): ClassSlot => ({
    day, start, end, name, program: 'adults', style: 'Gi', trial: true,
  });

  test('the class that finished most recently comes first', () => {
    assert.deepEqual(classTitles(defaultClasses, 'Mon', '19:35'), ['No-Gi (All Levels)', 'Kids Class']);
    assert.deepEqual(classTitles(defaultClasses, 'Mon', '18:00'), ['Kids Class', 'No-Gi (All Levels)']);
    assert.deepEqual(classTitles(defaultClasses, 'Mon', '08:00'), ['Kids Class', 'No-Gi (All Levels)'], 'none finished: as they start');
  });

  test('one button for a name used twice, and only today', () => {
    assert.deepEqual(classTitles(defaultClasses, 'Tue', '20:30'), ['BJJ (All Levels)', 'Kids Class']);
    const classes = [slot('Mon', '18:00', '19:00', 'B'), slot('Mon', '09:00', '10:00', 'A'), slot('Tue', '09:00', '10:00', 'C')];
    assert.deepEqual(classTitles(classes, 'Mon', '11:00'), ['A', 'B']);
    assert.deepEqual(classTitles(classes, 'Sun', '11:00'), []);
  });
});

describe('words about an upload', () => {
  test('when it was sent, in the academy\'s time', () => {
    const sent = new Date('2026-12-26T00:42:00Z');
    assert.equal(sentLabel(sent, new Date('2026-12-26T01:00:00Z')), '7:42pm');
    assert.equal(sentLabel(sent, new Date('2026-12-26T15:00:00Z')), 'Friday, 7:42pm');
    assert.equal(sentLabel(new Date('2026-12-25T05:05:00Z'), new Date('2026-12-25T15:00:00Z')), '12:05am');
    assert.equal(sentLabel(new Date('2026-12-25T17:05:00Z'), new Date('2026-12-25T17:06:00Z')), '12:05pm');
  });

  test('sizes, and a video that is too large', () => {
    const MB = 1024 ** 2;
    assert.equal(sizeLabel(1000), '1 MB');
    assert.equal(sizeLabel(412 * MB), '412 MB');
    assert.equal(sizeLabel(1023 * MB), '1 GB');
    assert.equal(sizeLabel(2048 * MB), '2 GB');
    assert.equal(
      tooLargeMessage(2460 * MB, 2048 * MB),
      'That video is too large: 2.4 GB, and the limit is 2 GB. Trim it in Photos, then choose it again.',
    );
  });
});
