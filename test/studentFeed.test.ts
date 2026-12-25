// What students read (src/server/studentFeed.ts) and how cards word it
// (src/lib/studentCards.ts). Nothing here touches the database.
import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { isLongNote, shortDate } from '../src/lib/studentCards';
import { cleanSearch, SEARCH_MAX, searchPatterns } from '../src/server/studentFeed';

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
  });
});

describe('announcements on the home page', () => {
  test('a sentence or two is shown whole; a long one is cut', () => {
    assert.equal(isLongNote('Bring a clean gi. Sign up here: https://example.com/form'), false);
    assert.equal(isLongNote('x'.repeat(400)), true);
    assert.equal(isLongNote('one\ntwo\nthree\nfour\nfive\nsix\nseven'), true);
  });
});
