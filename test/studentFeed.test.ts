// What students read (src/server/studentFeed.ts) and how cards word it
// (src/lib/studentCards.ts). Nothing here touches the database.
import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { firstLines, fullDate, shortDate } from '../src/lib/studentCards';
import { visibleToStudents } from '../src/lib/studentText';
import { resumeFrom } from '../src/lib/watching';
import { bannerRows, cameAfter, cleanSearch, HOME_FEEDS, isNewSql, isNewTo, kindsIn, NEW_DAYS, readerFor, SEARCH_MAX, startedSql, visibleSql } from '../src/server/studentFeed';
import { POST_KINDS } from '../src/server/studentPosts';

describe('the search box', () => {
  test('what was typed is trimmed and cut to length', () => {
    assert.equal(cleanSearch(null), '');
    assert.equal(cleanSearch('   '), '');
    assert.equal(cleanSearch('  knee \n\t cut '), 'knee cut');
    assert.equal(cleanSearch('x'.repeat(200)).length, SEARCH_MAX);
  });

  test('characters Postgres or a web address cannot carry do not get through', () => {
    assert.equal(cleanSearch('arm\u0000bar'), 'arm bar');
    // An emoji on the 80-character line is kept whole or left out, never halved.
    assert.ok(cleanSearch(`${'x'.repeat(79)}🥋🥋`).isWellFormed());
  });
});

describe('which posts a list holds', () => {
  test('every kind is in one list: a section of the library, or the announcements', () => {
    assert.deepEqual(kindsIn('technique'), ['move', 'class']);
    assert.deepEqual(kindsIn('competition'), ['competition']);
    assert.deepEqual(kindsIn('announcement'), ['announcement']);
    const all = (['technique', 'competition', 'announcement'] as const).flatMap(kindsIn);
    assert.deepEqual([...all].sort(), [...POST_KINDS].sort());
  });

  test('the student home shows and counts everything but the competition videos', () => {
    assert.deepEqual(HOME_FEEDS.flatMap(kindsIn), POST_KINDS.filter((kind) => kind !== 'competition'));
    assert.deepEqual(kindsIn('move'), ['move'], 'the move of the day is never a match');
  });
});

describe('the announcements banner on the home', () => {
  const [a, b, c, d] = ['a', 'b', 'c', 'd'].map((id) => ({ id }));

  test('the pinned one comes first, then the newest, and none stands there twice', () => {
    assert.deepEqual(bannerRows(c, [a, b, c], 3), [c, a, b]);
    assert.deepEqual(bannerRows(d, [a, b, c], 3), [d, a, b], 'pinned, and older than the newest three');
    assert.deepEqual(bannerRows(null, [a, b], 3), [a, b]);
  });

  test('never more than there is room for, and nothing without announcements', () => {
    assert.deepEqual(bannerRows(null, [a, b, c, d], 3), [a, b, c]);
    assert.deepEqual(bannerRows(a, [a], 3), [a]);
    assert.deepEqual(bannerRows(null, [], 3), []);
  });
});

describe('what students may see', () => {
  type Query = { strings: string[]; args: (string | Query)[] };
  /** A condition with the ones it is made of written into it. */
  const whole = ({ strings, args }: Query): string =>
    strings.map((part, i) => part + (i < args.length ? (typeof args[i] === 'string' ? 'today' : whole(args[i])) : '')).join('');

  test('the SQL and visibleToStudents give the same answer, and a deleted post is never seen', () => {
    // Writing a query needs an address but never connects to it.
    process.env.DATABASE_URL = 'postgres://nobody@127.0.0.1:1/none';
    const today = '2026-12-25';
    const js = whole(visibleSql({ today }) as unknown as Query)
      .replace('::date', '')
      .replace(' = ', ' === ')
      .replace(' or ', ' || ')
      .replace(' and ', ' && ')
      .replace(' is null', ' === null');
    delete process.env.DATABASE_URL;
    // The condition is simple enough to read as JavaScript.
    assert.match(js, /^\(p\.deleted_at === null && \(p\.kind === '\w+' \|\| p\.post_date [<>=]+ today\)\)$/, 'the SQL changed: check it against visibleToStudents');
    const inSql = new Function('p', 'today', `return ${js}`) as (p: { kind: string; post_date: string; deleted_at: Date | null }, today: string) => boolean;
    for (const kind of POST_KINDS) {
      for (const date of ['2026-12-24', today, '2026-12-26', '2027-01-01']) {
        assert.equal(inSql({ kind, post_date: date, deleted_at: null }, today), visibleToStudents(kind, date, today), `${kind} ${date}`);
        assert.equal(inSql({ kind, post_date: date, deleted_at: new Date() }, today), false, `${kind} ${date}, deleted`);
      }
    }
  });
});

describe('what is new to a student', () => {
  const now = Date.parse('2026-12-25T17:00:00Z');
  const ago = (days: number) => new Date(now - days * 24 * 60 * 60 * 1000);
  const dayOf = (at: Date) => at.toISOString().slice(0, 10);
  const post = (kind: (typeof POST_KINDS)[number], days: number) => ({ kind, createdAt: ago(days), date: dayOf(ago(days)) });
  /** Has had an account for so many days. */
  const student = (made = 200) => readerFor({ id: 'ana', createdAt: ago(made) }, '2026-12-25', now);

  test('one rule for every kind: it came in the last two weeks, and the student has not opened it', () => {
    for (const kind of POST_KINDS) {
      assert.equal(isNewTo(student(), post(kind, 3), false), true, kind);
      assert.equal(isNewTo(student(), post(kind, NEW_DAYS - 1), false), true, kind);
      assert.equal(isNewTo(student(), post(kind, 3), true), false, `${kind}, opened`);
      assert.equal(isNewTo(student(), post(kind, NEW_DAYS + 1), false), false, `${kind}, never opened: not for ever`);
    }
  });
  test('how often the student comes makes no difference: a mark cannot vanish unseen', () => {
    // The reader knows of no visits, so neither do the marks or the number on the home.
    assert.deepEqual(Object.keys(student()).sort(), ['newFrom', 'studentId', 'today']);
  });
  test('what was there before the account was made is not new', () => {
    assert.equal(isNewTo(student(2), post('move', 3), false), false);
    assert.equal(isNewTo(student(2), post('move', 1), false), true);
    assert.equal(isNewTo(student(2), post('announcement', 3), false), false);
  });
  test('an old video that is put up today is not new, one from last week is', () => {
    const putUp = (date: string) => isNewTo(student(), { kind: 'class', createdAt: ago(0.1), date }, false);
    assert.equal(putUp('2026-12-25'), true);
    assert.equal(putUp('2026-12-18'), true, 'filmed a week ago');
    assert.equal(putUp('2026-12-11'), true, 'fourteen days');
    assert.equal(putUp('2026-12-10'), false);
    assert.equal(putUp('2026-03-14'), false, 'filmed in March');
    assert.equal(isNewTo(student(), { kind: 'competition', createdAt: ago(0.1), date: '1998-05-02' }, false), false);
  });
  test('an announcement of a day to come is new as soon as it is up', () => {
    assert.equal(isNewTo(student(), { kind: 'announcement', createdAt: ago(1), date: '2027-01-20' }, false), true);
    assert.equal(isNewTo(student(), { kind: 'announcement', createdAt: ago(20), date: '2027-01-20' }, false), false);
  });
  test('nothing is new to staff or to a visitor', () => {
    const reader = readerFor(null, '2026-12-25', now);
    assert.deepEqual(reader, { today: '2026-12-25', studentId: null, newFrom: null });
    for (const kind of POST_KINDS) assert.equal(isNewTo(reader, post(kind, 0), false), false);
  });
  test('a move dated ahead is new from its day, whenever it was posted', () => {
    const ahead = { kind: 'move' as const, createdAt: ago(20), date: '2026-12-25' };
    assert.equal(cameAfter(ago(2), ahead), true);
    assert.equal(cameAfter(ago(2), { ...ahead, kind: 'announcement' as const }), false, 'an announcement showed at once');
    assert.equal(cameAfter(ago(2), { ...ahead, date: '2026-12-20' }), false);
  });

  /** A condition from studentFeed.ts, read as JavaScript. Writing a query needs an address but never connects to it. */
  const asJs = (write: () => unknown) => {
    process.env.DATABASE_URL = 'postgres://nobody@127.0.0.1:1/none';
    const { strings, args } = write() as { strings: string[]; args: unknown[] };
    delete process.env.DATABASE_URL;
    const js = strings
      .map((part, i) => part + (i < args.length ? `args[${i}]` : ''))
      .join('')
      .replaceAll(/::\w+/g, '')
      .replaceAll('<>', '!==')
      .replaceAll(' or ', ' || ')
      .replaceAll(' and ', ' && ')
      .replaceAll('least(', 'Math.min(')
      .replaceAll(/\s+/g, ' ')
      .trim();
    return { js, run: (names: string[], values: unknown[]) => new Function('args', ...names, `return ${js}`)(args, ...values) as boolean };
  };
  test('the SQL that counts them gives the same answer as isNewTo', () => {
    for (const reader of [student(), student(2)]) {
      const { js, run } = asJs(() => isNewSql(reader.newFrom!, reader.today));
      const known = /^\(p\.created_at > args\[0\] \|\| \(p\.kind !== 'announcement' && p\.post_date > args\[1\]\)\) && p\.post_date >= args\[2\]$/;
      assert.match(js, known, 'the SQL changed: check it against isNewTo');
      for (const kind of POST_KINDS) {
        for (const made of [0.1, 1, 2.5, 13.9, 14.1, 20]) {
          for (const date of ['2025-12-25', '2026-12-10', '2026-12-11', '2026-12-12', '2026-12-22', '2026-12-23', '2026-12-24', '2026-12-25', '2027-01-05']) {
            const inJs = isNewTo(reader, { kind, createdAt: ago(made), date }, false);
            assert.equal(run(['p'], [{ kind, created_at: ago(made), post_date: date }]), inJs, `${kind} ${made} ${date}`);
          }
        }
      }
    }
  });
  test('the SQL that finds the videos to go on with gives the same answer as resumeFrom', () => {
    const { js, run } = asJs(startedSql);
    assert.match(js, /^\(w\.stopped_s >= args\[0\] && w\.length_s - w\.stopped_s > Math\.min\(w\.length_s \* args\[1\], args\[2\]\)\)$/, 'the SQL changed: check it against resumeFrom');
    for (const length of [4, 6, 60, 340, 1800]) {
      for (const at of [0, 4.9, 5, 5.5, 53, 54, 55, 305, 307, 1739, 1741, length]) {
        if (at > length) continue;
        assert.equal(run(['w'], [{ stopped_s: at, length_s: length }]), resumeFrom({ at, length }) !== null, `${at} of ${length}`);
      }
    }
  });
});

describe('dates on cards', () => {
  test('today, yesterday, and the short date for the rest', () => {
    assert.equal(shortDate('2026-12-25', '2026-12-25'), 'Today');
    assert.equal(shortDate('2026-12-24', '2026-12-25'), 'Yesterday');
    assert.equal(shortDate('2026-12-21', '2026-12-25'), 'Mon, Dec 21');
  });

  test('the year is said when it is not this year', () => {
    assert.equal(shortDate('2025-12-31', '2026-12-25'), 'Wed, Dec 31, 2025');
    assert.equal(shortDate('2027-01-09', '2026-12-25'), 'Sat, Jan 9, 2027');
    assert.equal(shortDate('2026-12-31', '2027-01-01'), 'Yesterday');
    assert.equal(shortDate('2019-03-02', '2026-12-25'), 'Sat, Mar 2, 2019');
    assert.equal(shortDate('1998-12-24', '2026-12-25'), 'Thu, Dec 24, 1998');
  });
});

describe('dates and notes in full', () => {
  test('the same words on the home page and on the post page', () => {
    assert.equal(fullDate('2026-12-25', '2026-12-25'), 'Today · Friday, December 25');
    assert.equal(fullDate('2026-12-24', '2026-12-25'), 'Yesterday · Thursday, December 24');
    assert.equal(fullDate('2026-12-21', '2026-12-25'), 'Monday, December 21');
    assert.equal(fullDate('2025-12-26', '2026-12-25'), 'Friday, December 26, 2025');
    assert.equal(fullDate('2019-03-02', '2026-12-25'), 'Saturday, March 2, 2019');
    assert.equal(fullDate('2026-12-31', '2027-01-01'), 'Yesterday · Thursday, December 31, 2026');
  });

  test('notes that are cut to their first lines lose their empty lines', () => {
    assert.equal(firstLines('Grip the collar.\n\nDrill it 10 times.\n \n\nThen roll.'), 'Grip the collar.\nDrill it 10 times.\nThen roll.');
    assert.equal(firstLines('One line only'), 'One line only');
    assert.equal(firstLines('\n\nLeading and trailing\n\n'), 'Leading and trailing');
  });
});
