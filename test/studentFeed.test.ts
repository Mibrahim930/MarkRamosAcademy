// What students read (src/server/studentFeed.ts) and how cards word it
// (src/lib/studentCards.ts). Nothing here touches the database.
import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { firstLines, fullDate, shortDate } from '../src/lib/studentCards';
import { visibleToStudents } from '../src/lib/studentText';
import { cleanSearch, HOME_FEEDS, kindsIn, SEARCH_MAX, searchPatterns, visibleSql } from '../src/server/studentFeed';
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

  test('one pattern for each word', () => {
    assert.deepEqual(searchPatterns('mount armbar'), ['%mount%', '%armbar%']);
    assert.deepEqual(searchPatterns(''), []);
  });

  test('the characters ilike treats specially stand for themselves', () => {
    assert.deepEqual(searchPatterns('100% a_b c\\d'), ['%100\\%%', '%a\\_b%', '%c\\\\d%']);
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

describe('posts dated ahead', () => {
  test('the SQL and visibleToStudents give the same answer', () => {
    // Writing a query needs an address but never connects to it.
    process.env.DATABASE_URL = 'postgres://nobody@127.0.0.1:1/none';
    const today = '2026-12-25';
    const query = visibleSql({ today }) as unknown as { strings: string[]; args: string[] };
    delete process.env.DATABASE_URL;
    assert.deepEqual(query.args, [today]);
    // The condition is simple enough to read as JavaScript.
    const js = query.strings.join('today').replace('::date', '').replace(' = ', ' === ').replace(' or ', ' || ');
    assert.match(js, /^\(p\.kind === '\w+' \|\| p\.post_date [<>=]+ today\)$/, 'the SQL changed: check it against visibleToStudents');
    const inSql = new Function('p', 'today', `return ${js}`) as (p: { kind: string; post_date: string }, today: string) => boolean;
    for (const kind of POST_KINDS) {
      for (const date of ['2026-12-24', today, '2026-12-26', '2027-01-01']) {
        assert.equal(inSql({ kind, post_date: date }, today), visibleToStudents(kind, date, today), `${kind} ${date}`);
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
