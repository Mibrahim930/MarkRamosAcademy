// The search over the library and the announcements (src/lib/search.ts) and the
// list of names it knows (src/data/searchNames.ts). Nothing here touches the database.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, test } from 'node:test';
import { SEARCH_NAMES } from '../src/data/searchNames';
import { LIBRARY_PROGRAMS, POSITIONS } from '../src/lib/library';
import { closeTo, distance, finds, knownWords, meantBy, plain, readSearch, searchText, single, slips } from '../src/lib/search';
import { TABLE, table } from './searchNames.table';

/** Where a search finds a post: its title, its text, or null. */
const find = (search: string, title: string, ...others: string[]) => finds(readSearch(search), searchText(title, ...others));

describe('words made alike', () => {
  test('apostrophes of every kind, accents, hyphens and capitals make no difference', () => {
    for (const written of ["D'Arce", 'D’Arce', 'D‘Arce', 'DʼArce', 'D´Arce', 'D`Arce', 'd′arcé', 'DARCE']) assert.equal(plain(written), 'darce', written);
    assert.equal(plain('No-Gi / Half–guard'), 'no gi half guard');
    assert.equal(plain('Mata Leão, Triângulo & Ezequiel!'), 'mata leao triangulo ezequiel');
    // The same letter, written as one character or as two.
    assert.equal(plain('leão'.normalize('NFD')), plain('leão'.normalize('NFC')));
    assert.equal(plain('  "100%" '), '100');
    assert.equal(plain('🥋 ... %'), '');
  });

  test('simple plurals', () => {
    const plurals = { armbars: 'armbar', chokes: 'choke', passes: 'pass', entries: 'entry', triangles: 'triangle', knees: 'knee', crashes: 'crash' };
    for (const [many, one] of Object.entries(plurals)) assert.equal(single(many), one);
    for (const word of ['pass', 'cross', 'focus', 'this', 'abs', 'gi', 'x', '']) assert.equal(single(word), word);
  });
});

describe('a search', () => {
  test('finds what the review of 2026-12-27 saw failing', () => {
    assert.equal(find('juji gatame', 'Armbar from mount'), 'title');
    assert.equal(find('rnc', 'Rear naked choke from the back'), 'title');
    assert.equal(find('knee cut', 'Knee slice pass'), 'title');
    assert.equal(find('armbars', 'Armbar from mount'), 'title');
    assert.equal(find('nogi', 'No-Gi class: leg drags'), 'title');
    assert.equal(find('nogi', 'Leg drags', 'No-Gi'), 'text');
    for (const typed of ['darce', "d'arce", 'd’arce', 'd arce', 'DARCE']) {
      for (const title of ["D'Arce from front headlock", 'D’Arce from front headlock', 'Darce from front headlock']) assert.equal(find(typed, title), 'title', `${typed}: ${title}`);
    }
  });

  test('spaces and hyphens do not count, in either direction', () => {
    for (const typed of ['half guard', 'half-guard', 'halfguard', 'Half Guards']) {
      for (const title of ['Half guard sweep', 'Half-guard sweep', 'Halfguard sweep']) assert.equal(find(typed, title), 'title', `${typed}: ${title}`);
    }
    // Also for words that are on no list.
    assert.equal(find('crossface', 'Cross-face drill'), 'title');
    assert.equal(find('cross face', 'Crossface drill'), 'title');
    assert.equal(find('no gi', 'Nogi round'), 'title');
    assert.equal(find('nogi', 'No give in the grip'), null);
  });

  test('wants every word, in any order, in the title, the notes or the labels', () => {
    assert.equal(find('mount armbar', 'Armbar from mount'), 'title');
    assert.equal(find('rnc back', 'Rear naked choke', 'Take the back first.'), 'text');
    assert.equal(find('rnc mount', 'Rear naked choke', 'Take the back first.'), null);
    assert.equal(find('takedown', 'Three grips to know', 'Takedowns'), 'text');
    assert.equal(find('takedown', 'Osoto gari with cross grip'), 'title', 'a throw is one');
    assert.equal(find('sweep', 'Sweeping from the knees'), 'title', 'also inside a longer word');
  });

  test('one or two letters are a word of their own, not a piece of one', () => {
    assert.equal(find('x guard', 'X-guard from butterfly'), 'title');
    assert.equal(find('x guard', 'Guard retention: the next step'), null);
    assert.equal(find('gi', 'Beginning again'), null);
    assert.equal(find('gi', 'Gi class'), 'title');
  });

  test('does not take a name for a shorter one inside it', () => {
    assert.equal(find('sankaku', 'Triangle from closed guard'), 'title');
    assert.equal(find('sankaku', 'Arm triangle from mount'), null);
    assert.equal(find('munhequeira', 'Double wristlock'), null);
    assert.equal(find('double wristlock', 'Kimura'), 'title');
    assert.equal(find('hadaka jime', 'Mata leão no pé'), null, 'that is the toe hold');
    assert.equal(find('arm triangle', 'Kata gatame'), 'title');
  });

  test('for a wider thing finds the narrower one, and not the other way round', () => {
    assert.equal(find('leg lock', 'Heel hook defense'), 'title');
    assert.equal(find('meia guarda', 'Deep half entry'), 'title');
    assert.equal(find('guarda', 'Deep half entry'), 'title', 'two steps up');
    assert.equal(find('heel hook', 'Leg lock class'), null);
  });

  test('does not run from the title into the notes', () => {
    assert.equal(find('nogi', 'Say no', 'Gi on Friday'), null);
    assert.equal(find('rnc', 'Rear naked', 'Choke'), null);
  });

  test('without a letter or a digit finds nothing', () => {
    for (const typed of ['', '%', '...', '🥋']) assert.equal(find(typed, 'Anything 🥋 100%'), null, typed);
  });

  test('a word typed by hand cannot be anything but a word', () => {
    for (const typed of ['.*', '(a+)+$', '[a-z]', '\\', "' or 1=1"]) assert.equal(find(typed, 'Zebra'), null, typed);
  });

  test('every position and program is found by its own name', () => {
    for (const { label } of [...POSITIONS, ...LIBRARY_PROGRAMS]) assert.equal(find(label, 'Round one', label), 'text', label);
    assert.equal(find('gi', 'Round one', 'No-Gi'), 'text', 'as before: "gi" is in both');
    for (const word of ['video', 'videos', 'move', 'match', 'tournament']) {
      for (const { label } of [...POSITIONS, ...LIBRARY_PROGRAMS]) assert.equal(find(word, 'Round one', label), null, `${word}: ${label}`);
    }
  });
});

describe('the names for the same thing', () => {
  const groups = SEARCH_NAMES.flatMap((part) => part.groups);
  const key = (name: string) => plain(name).split(' ').map(single).join('');

  test('no name is in two groups', () => {
    const where = new Map<string, string>();
    for (const { names } of groups) {
      for (const name of names) {
        const other = where.get(key(name));
        assert.ok(other === undefined || other === names[0], `"${name}" is in "${names[0]}" and in "${other}"`);
        where.set(key(name), names[0]);
      }
    }
  });

  test('any name in a group finds a post with any other name of it, both ways', () => {
    for (const { names } of groups) {
      for (const typed of names) for (const written of names) assert.equal(find(typed, `${written} details`), 'title', `${typed}: ${written}`);
    }
  });

  test('a group has two names, or a wider group; and a wider group is on the list, not in a circle', () => {
    const first = new Map(groups.map((group) => [group.names[0], group]));
    assert.equal(first.size, groups.length);
    for (const group of groups) {
      assert.ok(group.names.length > 1 || group.kindOf, group.names[0]);
      const seen = new Set<string>();
      for (let one = group; one.kindOf; one = first.get(one.kindOf)!) {
        assert.ok(first.has(one.kindOf), `"${one.kindOf}" is not the first name of a group`);
        assert.ok(!seen.has(one.names[0]), `"${one.names[0]}" is a kind of itself`);
        seen.add(one.names[0]);
      }
    }
  });

  test('the table for the head coach says the same', () => {
    assert.equal(readFileSync(TABLE, 'utf8'), table(), 'run: node --import tsx test/searchNames.table.ts');
  });
});

describe('typing mistakes', () => {
  test('counted as letters added, left out, changed or swapped', () => {
    assert.equal(distance('kimora', 'kimura', 2), 1);
    assert.equal(distance('triangel', 'triangle', 2), 1);
    assert.equal(distance('gilotine', 'guillotine', 2), 2);
    assert.equal(distance('kimura', 'kimura', 2), 0);
    assert.equal(distance('', 'ab', 2), 2);
    assert.equal(distance('armbar', 'omoplata', 2), 3, 'more than two is not counted further');
    for (const [a, b] of [['darce', 'dacre'], ['sweep', 'swep'], ['guard', 'gaurd']]) assert.equal(distance(a, b, 2), distance(b, a, 2));
  });

  test('none in a short word, one in a middling one, two in a long one', () => {
    assert.deepEqual([2, 3, 4, 6, 7, 12].map(slips), [0, 0, 1, 1, 2, 2]);
    const known = knownWords(['Newark Open final']);
    assert.equal(closeTo('newrak', known)[0].shown, 'newark', 'also words from the titles');
    assert.deepEqual(closeTo('rcn', known), []);
    assert.deepEqual(closeTo('kimura', known).filter(({ slips }) => slips === 0), [], 'the word itself is no correction');
  });

  const titles = ['Kimura from closed guard', 'Triangle from closed guard', 'Mata leão details', 'Armbar from mount', 'Knee slice pass', 'D’Arce from front headlock', 'Guillotine: high elbow finish'];
  const meant = (search: string, among = titles) => meantBy(search, among.map((title) => searchText(title)), knownWords(among));

  test('a word that is nowhere gives way to the close one that is', () => {
    assert.equal(meant('kimora'), 'kimura');
    assert.equal(meant('triangel'), 'triangle');
    assert.equal(meant('kimora closed'), 'kimura closed', 'the other words stay');
    assert.equal(meant('gilotine'), 'guillotine');
    assert.equal(meant('omaplata', ['Omoplata from guard']), 'omoplata');
    assert.equal(meant('jiju gatame'), 'juji gatame', 'found by another name');
    assert.equal(meant('kneeslise'), 'knee slice');
  });

  test('a short word is told with the one beside it, and shown as it is written', () => {
    assert.equal(meant('mata leo'), 'mata leão');
    assert.equal(meant('arn bar'), 'armbar');
  });

  test('nothing is guessed when every word is somewhere, or nothing close is', () => {
    assert.equal(meant('kimura'), null);
    assert.equal(meant('kimura mount'), null, 'both are there, in different posts');
    assert.equal(meant('zebra'), null);
    assert.equal(meant('zebra kimora'), null);
    assert.equal(meant('omaplata'), null, 'a guess that finds nothing helps nobody');
    assert.equal(meant('kimora', []), null);
  });
});
