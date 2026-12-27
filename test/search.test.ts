// The search over the library and the announcements (src/lib/search.ts) and the
// list of names it knows (src/data/searchNames.ts). Nothing here touches the database.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, test } from 'node:test';
import { SEARCH_NAMES } from '../src/data/searchNames';
import { LIBRARY_PROGRAMS, POSITIONS } from '../src/lib/library';
import { REAL_WORDS } from '../src/data/realWords';
import { closeTo, distance, finds, knownWords, meantBy, plain, readSearch, searchText, single, slips, stem } from '../src/lib/search';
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

  test('one word in its simple forms', () => {
    for (const [a, b] of [['pass', 'passing'], ['passes', 'passing'], ['choke', 'choking'], ['escape', 'escaping'], ['grip', 'gripping'], ['roll', 'rolling'], ['wrestle', 'wrestling'], ['mount', 'mounted'], ['close', 'closed'], ['control', 'controlling'], ['trap', 'trapped'], ['pass', 'passed']]) {
      assert.equal(stem(a), stem(b), `${a}: ${b}`);
    }
    for (const word of ['spring', 'string', 'king', 'ring', 'speed', 'bed', 'gi', 'x', '100']) assert.equal(stem(word), word);
    for (const [a, b] of [['mount', 'count'], ['osoto', 'kosoto'], ['ouchi', 'kouchi'], ['arm', 'armbar']]) assert.notEqual(stem(a), stem(b));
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
    assert.equal(find('sweep', 'Sweeping from the knees'), 'title');
    assert.equal(find('pass', 'Toreando', 'Guard passing'), 'text');
  });

  test('a word is found as a word, never inside another', () => {
    assert.equal(find('osoto gari', 'Kosoto gari'), null);
    assert.equal(find('ouchi gari', 'Kouchi gari'), null);
    assert.equal(find('ouchi gari', 'Kouchi gari to ouchi gari'), 'title');
    assert.equal(find('arm', 'Armbar from mount'), null);
    assert.equal(find('x guard', 'X-guard from butterfly'), 'title');
    assert.equal(find('x guard', 'Guard retention: the next step'), null);
    assert.equal(find('gi', 'Beginning again'), null);
  });

  test('"gi" is the gi, and "no gi" in any spelling is no-gi', () => {
    for (const written of ['Gi class', 'Bring a clean kimono']) {
      assert.equal(find('gi', written), 'title', written);
      for (const typed of ['no gi', 'nogi', 'no-gi']) assert.equal(find(typed, written), null, `${typed}: ${written}`);
    }
    for (const written of ['No-Gi class', 'Nogi round', 'No gi: leg drags']) {
      assert.equal(find('gi', written), null, written);
      for (const typed of ['no gi', 'nogi', 'no-gi']) assert.equal(find(typed, written), 'title', `${typed}: ${written}`);
    }
    assert.equal(find('gi', 'Gi and no-gi'), 'title', 'both are in it');
  });

  test('each lettered guard is its own', () => {
    const guards = ['K guard', 'X guard', 'Z guard', '50/50 guard', '93 guard', 'De la Riva guard'];
    for (const typed of guards) for (const written of guards) assert.equal(find(typed, `${written} entry`), typed === written ? 'title' : null, `${typed}: ${written}`);
    for (const written of guards) assert.equal(find('guard', written), 'title', written);
  });

  test('does not take a name for a shorter one inside it', () => {
    assert.equal(find('sankaku', 'Triangle from closed guard'), 'title');
    assert.equal(find('sankaku', 'Arm triangle from mount'), null);
    assert.equal(find('munhequeira', 'Double wristlock'), null);
    assert.equal(find('double wristlock', 'Kimura'), 'title');
    assert.equal(find('hadaka jime', 'Mata leão no pé'), null, 'that is the toe hold');
    assert.equal(find('arm triangle', 'Kata gatame'), 'title');
    for (const [typed, written] of [['triangle', 'Arm triangle from mount'], ['triangle', 'Body triangle'], ['single leg', 'Single leg X entry'], ['x guard', 'Single leg X guard']]) {
      assert.equal(find(typed, written), null, `${typed}: ${written}`);
    }
    assert.equal(find('triangle', 'Arm triangle, then the triangle'), 'title', 'it has both');
    assert.equal(find('kosoto gari', 'Kosoto gake'), null, 'two throws');
  });

  test('a plain word of the mat is found wherever it stands', () => {
    for (const written of ['Side mount escape', 'Knee mount', 'Technical mount', 'Escape from mount: bridge and roll', 'Choke from the mount']) assert.equal(find('mount', written), 'title', written);
    assert.equal(find('guard', 'Toreando', 'Guard passing'), 'text');
    assert.equal(find('takedown', 'Takedown defense'), 'title');
    // And a word that is no name at all.
    assert.equal(find('leg', 'Single leg X entry'), 'title');
  });

  test('for a wider thing finds the narrower one, and not the other way round', () => {
    assert.equal(find('leg lock', 'Heel hook defense'), 'title');
    assert.equal(find('meia guarda', 'Deep half entry'), 'title');
    assert.equal(find('guarda', 'Deep half entry'), 'title', 'two steps up');
    assert.equal(find('heel hook', 'Leg lock class'), null);
  });

  test('a name nobody wrote is looked for word by word', () => {
    const loosely = (search: string, title: string, ...others: string[]) => finds(readSearch(search, true), searchText(title, ...others));
    for (const written of ['Butterfly guard sweep', 'Sweep from butterfly guard']) {
      assert.equal(find('butterfly sweep', written), null);
      assert.equal(loosely('butterfly sweep', written), 'title', written);
    }
    assert.equal(loosely('back control', 'Controlling the back'), 'title');
    // But not in the longer name of something else.
    assert.equal(loosely('triangle', 'Body triangle from the back'), null);
    assert.equal(loosely('single leg', 'Single leg X entry'), null);
    assert.equal(loosely('x guard', 'Single leg X guard'), null);
  });

  test('one word or two, in any form', () => {
    assert.equal(find('take down', 'Takedown defense'), 'title');
    assert.equal(find('takedown', 'Take down defense'), 'title');
    assert.equal(find('mount', 'Mounted triangle'), 'title');
    assert.equal(find('mounted', 'Armbar from mount'), 'title');
    assert.equal(find('head and arm', 'Arm triangle from side control'), 'title');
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
    const climb = (name: string, below: string[]) => {
      assert.ok(first.has(name), `"${name}" is not the first name of a group`);
      assert.ok(!below.includes(name), `"${name}" is a kind of itself`);
      for (const wider of [first.get(name)!.kindOf ?? []].flat()) climb(wider, [...below, name]);
    };
    for (const group of groups) {
      assert.ok(group.names.length > 1 || group.kindOf, group.names[0]);
      climb(group.names[0], []);
    }
  });

  test('a name finds only its own group and the narrower ones, unless it is a plain word of the mat', () => {
    const up = (name: string): string[] => [name, ...[groups.find(({ names }) => names[0] === name)!.kindOf ?? []].flat().flatMap(up)];
    for (const { names, anywhere } of groups) {
      if (anywhere) continue;
      for (const other of groups) {
        const expected = up(other.names[0]).includes(names[0]) ? 'title' : null;
        for (const typed of names) for (const written of other.names) assert.equal(find(typed, `${written} details`), expected, `${typed}: ${written}`);
      }
    }
  });

  test('the table for the head coach says the same', () => {
    // Git on Windows may check the file out with CRLF line ends; the words are what is compared.
    assert.equal(readFileSync(TABLE, 'utf8').replaceAll('\r\n', '\n'), table(), 'run: node --import tsx test/searchNames.table.ts');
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
  const guess = (search: string, among = titles) => meantBy(search, among.map((title) => searchText(title)), knownWords(among));
  /** What is shown in place of the search; null when nothing is. */
  const meant = (search: string, among?: string[]) => {
    const one = guess(search, among);
    return one?.sure ? one.words : null;
  };
  /** What is only offered. */
  const offered = (search: string, among?: string[]) => {
    const one = guess(search, among);
    return one && !one.sure ? one.words : null;
  };

  test('what is no word gives way to the close name that is there', () => {
    assert.equal(meant('kimora'), 'kimura');
    assert.equal(meant('triangel'), 'triangle');
    assert.equal(meant('kimora closed guard'), 'kimura closed guard', 'the other words stay');
    assert.equal(meant('gilotine'), 'guillotine');
    assert.equal(meant('omaplata', ['Omoplata from guard']), 'omoplata');
    assert.equal(meant('jiju gatame'), 'juji gatame', 'found by another name');
    assert.equal(meant('kneeslise'), 'knee slice');
    assert.equal(meant('monut armber'), 'mount armbar', 'both');
  });

  test('words are put right together, so that posts have all of them, and a name comes first', () => {
    const more = ['Heel hook defense', 'Inside heel hook from the saddle', 'Overhook control: head up', 'Hook your foot, head up', 'Head position', 'Stack pass', 'Back take', 'Pass the back foot', 'Back step pass'];
    assert.equal(meant('heal hook', more), 'heel hook', 'not "head hook", which stands in more posts');
    assert.equal(meant('sack pass', more), 'stack pass', 'not "back pass"');
    assert.equal(meant('heal hook', ['Heel hook defense']), 'heel hook');
    assert.equal(meant('heel huk', more), 'heel hook', 'too short to tell alone');
    assert.equal(meant('mata leo'), 'mata leão', 'shown as it is written');
    assert.equal(meant('arn bar'), 'armbar');
    assert.equal(meant('juji gatami'), 'juji gatame', 'the name in it stays');
    assert.equal(meant('rear nakid choke', ['Rear naked choke']), 'rear naked choke');
    // Also when each word stands somewhere, only not together.
    assert.equal(meant('heal hook', [...more, 'Let it heal']), 'heel hook');
  });

  test('between two as close: the same first letter, then the one with a letter more', () => {
    const throws = ['Osoto gari', 'Kosoto gari', 'Ouchi gari', 'Kouchi gari', 'Tani otoshi', 'Tai otoshi'];
    assert.equal(meant('ksoto gari', throws), 'kosoto gari');
    assert.equal(meant('kuchi gari', throws), 'kouchi gari');
    assert.equal(meant('tan otoshi', throws), 'tani otoshi');
  });

  test('a real word is not taken for a slip: the other is only offered', () => {
    const more = [...titles, 'Back take', 'Bridge and roll', 'Osoto gari'];
    assert.equal(offered('count', more), 'mount');
    assert.equal(offered('black', more), 'back');
    assert.equal(offered('ridge', more), 'bridge');
    assert.equal(offered('kosoto gari', more), 'osoto gari', 'nor is one throw a slip of another');
    assert.equal(offered('newrak', ['Newark Open final']), 'newark', 'no name on the list');
    assert.equal(offered('omop', ['Omoplata from guard']), 'omoplata', 'only its beginning');
    for (const word of ['count', 'black', 'heal', 'sack', 'weep']) assert.ok(REAL_WORDS.has(word), word);
    for (const word of ['kimora', 'triangel', 'gaurd', 'mount', 'heel']) assert.ok(!REAL_WORDS.has(word), word);
  });

  test('what is only begun leads to a name that begins so', () => {
    assert.equal(offered('armb'), 'armbar', 'not "arm"');
    assert.equal(offered('kimu'), 'kimura');
    assert.equal(offered('knee sl'), 'knee slice');
    assert.equal(meant('kimur'), 'kimura', 'one letter short is a slip');
  });

  test('only what is worth opening is offered', () => {
    const more = ['Knee ride', 'Side control', 'Leg drag to side control', 'Head up, elbow in', 'Hand fighting', 'Sweeping hip throw', 'Butterfly hooks and a sweep'];
    for (const word of ['leg ride', 'hands', 'heed', 'sides', 'thta']) assert.equal(guess(word, more), null, word);
    assert.equal(guess('butterfly sweeep', ['Butterfly guard', 'Sweeping hip throw'])?.words ?? null, null);
    for (const [typed, among] of [['chrismas', 'Closed at Christmas'], ['holliday', 'Holiday hours']]) {
      assert.equal(offered(typed, [among]), typed === 'chrismas' ? 'christmas' : 'holiday', 'any word of a title, for what is no word');
    }
    assert.equal(guess('christmasses', ['Closed at Christmas: a chrism']), null, 'never much shorter than what was typed');
  });

  test('nothing is guessed when nothing close is there', () => {
    assert.equal(guess('kimura mount'), null, 'both are there, in different posts');
    assert.equal(guess('zebra'), null);
    assert.equal(guess('zebra kimora'), null);
    assert.equal(guess('omaplata'), null, 'a guess that finds nothing helps nobody');
    assert.equal(guess('k guard'), null, 'a guard of its own');
    assert.equal(guess('t guard'), null);
    assert.equal(guess('kimora', []), null);
    assert.equal(guess('', titles), null);
  });

  test('a long row of mistakes is given up, not worked through', () => {
    const many = Array.from({ length: 300 }, (_, i) => `${titles[i % titles.length]} ${i}`);
    const texts = many.map((title) => searchText(title));
    const known = knownWords(many);
    const start = performance.now();
    assert.equal(meantBy('sada bact mout reat lest gard pasr hoop leot knae gari nags kask mats garu goso', texts, known), null);
    assert.ok(performance.now() - start < 500);
  });
});
