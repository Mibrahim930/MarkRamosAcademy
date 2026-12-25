import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { programs } from '../src/data/programs';
import { beltWords, BELTS, cleanBelt, cleanStripes, promotedProblem, STRIPES_MAX } from '../src/lib/belts';
import {
  cleanPosition,
  cleanProgram,
  cleanSection,
  labelMatches,
  labelsIn,
  LIBRARY_PROGRAMS,
  LIBRARY_SECTIONS,
  libraryHref,
  POSITIONS,
  positionLabel,
  positionsIn,
  postLabels,
  programLabel,
  programsIn,
} from '../src/lib/library';
import { labelsFor, PostInput } from '../src/server/studentPosts';
import { cleanNote, NOTE_MAX, parseNote } from '../src/server/studentSaves';

const ID = '3f0e8a52-6f0e-4b7a-9d55-0f6c1d2e3a4b';

describe('how the library is sorted', () => {
  test('every program of the academy can be chosen, under a short name', () => {
    assert.deepEqual(LIBRARY_PROGRAMS.map((p) => p.id).sort(), programs.map((p) => p.slug).sort());
    assert.equal(programLabel('adults'), 'Gi');
    assert.equal(programLabel('no-gi'), 'No-Gi');
    assert.equal(positionLabel('passing'), 'Guard passing');
  });

  test('only what is on the lists is kept', () => {
    assert.equal(cleanPosition('guard'), 'guard');
    assert.equal(cleanPosition('Guard'), '');
    assert.equal(cleanPosition("guard' or 1=1"), '');
    assert.equal(cleanPosition(null), '');
    assert.equal(cleanProgram('kids'), 'kids');
    assert.equal(cleanProgram('constructor'), '');
    assert.equal(positionLabel('toString'), null);
    assert.equal(new Set(POSITIONS.map((p) => p.id)).size, POSITIONS.length);
  });

  test('a card says both, one or neither', () => {
    assert.equal(postLabels({ position: 'guard', program: 'no-gi' }), 'Guard · No-Gi');
    assert.equal(postLabels({ position: null, program: 'kids' }), 'Kids');
    assert.equal(postLabels({ position: 'removed-later', program: null }), '');
  });

  test('the address carries only what narrows the list', () => {
    assert.equal(libraryHref(), '/students/library/');
    assert.equal(libraryHref({ position: 'mount' }), '/students/library/?position=mount');
    assert.equal(libraryHref({ search: 'arm bar', program: 'adults', page: 2 }), '/students/library/?q=arm+bar&program=adults&page=2');
    assert.equal(libraryHref({ page: 1 }), '/students/library/');
  });

  test('the address carries the section, which the first one does not need', () => {
    assert.equal(libraryHref({ section: 'technique' }), '/students/library/');
    assert.equal(libraryHref({ section: 'competition' }), '/students/library/?show=competition');
    assert.equal(
      libraryHref({ section: 'competition', search: 'final', program: 'no-gi', page: 3 }),
      '/students/library/?show=competition&q=final&program=no-gi&page=3',
    );
  });

  test('the staff form keeps the two for a move or a class video, and drops what is not on the lists', () => {
    const base = { kind: 'move', date: '2026-12-25', title: 'Scissor sweep', body: '' };
    const chosen = PostInput.parse({ ...base, position: 'guard', program: 'adults' });
    assert.equal(chosen.position, 'guard');
    assert.equal(chosen.program, 'adults');
    const none = PostInput.parse(base);
    assert.equal(none.position, '');
    assert.equal(none.program, '');
    assert.equal(PostInput.parse({ ...base, position: 'flying', program: 'yoga' }).position, '');
  });
});

describe("the library's two sections", () => {
  test('by the names the owner gave them, moves first', () => {
    assert.deepEqual(LIBRARY_SECTIONS.map((s) => s.label), ['Move of the day', 'Competition videos']);
  });

  test('an address opens the section it names, and the first one for anything else', () => {
    assert.equal(cleanSection('competition'), 'competition');
    for (const asked of [null, undefined, '', 'technique', 'Competition', 'notes', 'constructor']) {
      assert.equal(cleanSection(asked), 'technique', String(asked));
    }
  });

  test('a competition video has a program but no position, and "Competition" is not one of its programs', () => {
    assert.deepEqual(positionsIn('technique'), POSITIONS);
    assert.deepEqual(programsIn('technique'), LIBRARY_PROGRAMS);
    assert.deepEqual(positionsIn('competition'), []);
    assert.deepEqual(programsIn('competition').map((p) => p.label), ['Gi', 'No-Gi', 'Kids', 'Judo & Wrestling']);
  });

  test('only the labels a section has count in it', () => {
    assert.deepEqual(labelsIn('technique', { position: 'guard', program: 'competition' }), { position: 'guard', program: 'competition' });
    assert.deepEqual(labelsIn('competition', { position: 'guard', program: 'kids' }), { position: '', program: 'kids' });
    assert.deepEqual(labelsIn('competition', { position: null, program: 'competition' }), { position: '', program: '' });
    assert.deepEqual(labelsIn('technique', { position: 'Guard', program: 'toString' }), { position: '', program: '' });
    assert.deepEqual(labelsIn('technique', {}), { position: '', program: '' });
  });

  test('what is stored with a post follows its kind, whatever the hidden fields of the form still hold', () => {
    const chosen = { position: 'back', program: 'competition' };
    assert.deepEqual(labelsFor({ kind: 'move', ...chosen }), { position: 'back', program: 'competition' });
    assert.deepEqual(labelsFor({ kind: 'class', ...chosen }), { position: 'back', program: 'competition' });
    assert.deepEqual(labelsFor({ kind: 'competition', ...chosen }), { position: null, program: null });
    assert.deepEqual(labelsFor({ kind: 'competition', position: 'back', program: 'no-gi' }), { position: null, program: 'no-gi' });
    assert.deepEqual(labelsFor({ kind: 'announcement', position: 'back', program: 'no-gi' }), { position: null, program: null });
    assert.deepEqual(labelsFor({ kind: 'move', position: '', program: '' }), { position: null, program: null });
  });
});

describe('belts', () => {
  test('said in words', () => {
    assert.equal(beltWords('blue', 2), 'Blue belt, 2 stripes');
    assert.equal(beltWords('white', 0), 'White belt');
    assert.equal(beltWords('purple', 1), 'Purple belt, 1 stripe');
    assert.equal(beltWords('black', 1), 'Black belt, 1 degree');
    assert.equal(beltWords(null, 3), null);
    assert.equal(beltWords('rainbow', 3), null);
  });

  test('only a belt on the list and stripes from none to four', () => {
    assert.equal(cleanBelt('brown'), 'brown');
    assert.equal(cleanBelt('Brown'), '');
    assert.equal(cleanBelt(''), '');
    assert.equal(cleanStripes('3'), 3);
    assert.equal(cleanStripes(String(STRIPES_MAX)), STRIPES_MAX);
    assert.equal(cleanStripes('5'), 0);
    assert.equal(cleanStripes('-1'), 0);
    assert.equal(cleanStripes('2.5'), 0);
    assert.equal(cleanStripes(''), 0);
    assert.equal(BELTS[0].id, 'white');
    assert.equal(BELTS.at(-1)?.id, 'black');
  });

  test('the date of the last promotion is a real day, not ahead', () => {
    const today = '2026-12-25';
    assert.equal(promotedProblem('', today), null);
    assert.equal(promotedProblem('2026-12-25', today), null);
    assert.equal(promotedProblem('2019-06-01', today), null);
    assert.match(promotedProblem('2026-12-26', today) ?? '', /future/);
    assert.match(promotedProblem('2026-13-40', today) ?? '', /real date/);
    assert.match(promotedProblem('2026-02-30', today) ?? '', /real date/);
    assert.match(promotedProblem('yesterday', today) ?? '', /real date/);
    assert.match(promotedProblem('1026-12-25', today) ?? '', /year/);
  });
});

describe("a student's own notes", () => {
  const form = (fields: Record<string, string>) => new URLSearchParams(fields);

  test('stored tidy: one character per line break, nothing around it', () => {
    assert.equal(cleanNote('  Grip first.\r\nThen hip out.\r\n\r\n'), 'Grip first.\nThen hip out.');
    assert.equal(cleanNote('a\0b'), 'ab');
  });

  test('the form names a post and carries the text; empty takes the note away', () => {
    assert.deepEqual(parseNote(form({ post_id: ID, note: ' Elbow in. ' })), { postId: ID, body: 'Elbow in.' });
    assert.deepEqual(parseNote(form({ post_id: ID, note: '' })), { postId: ID, body: '' });
    assert.equal(parseNote(form({ post_id: 'not-an-id', note: 'x' })), null);
    assert.equal(parseNote(form({ post_id: ID })), null);
  });

  test('no longer than the box allows, counted as the browser counts', () => {
    assert.notEqual(parseNote(form({ post_id: ID, note: 'é'.repeat(NOTE_MAX) })), null);
    assert.equal(parseNote(form({ post_id: ID, note: 'x'.repeat(NOTE_MAX + 1) })), null);
    // Line breaks arrive as two characters and count as one.
    assert.notEqual(parseNote(form({ post_id: ID, note: 'ab\r\n'.repeat(NOTE_MAX / 4).trimEnd() })), null);
  });
});

describe('a search also finds a post by what it is filed under', () => {
  test('a word in the name of a position or a program', () => {
    assert.deepEqual(labelMatches('takedown'), { positions: ['takedowns'], programs: [], kinds: [] });
    assert.deepEqual(labelMatches('GUARD').positions, ['guard', 'passing']);
    assert.deepEqual(labelMatches('gi').programs, ['adults', 'no-gi']);
    assert.deepEqual(labelMatches('xyz'), { positions: [], programs: [], kinds: [] });
    assert.deepEqual(labelMatches(''), { positions: [], programs: [], kinds: [] });
  });

  test("the name of their own section finds the competition videos, a piece from the middle of it does not", () => {
    for (const word of ['Competition', 'comp', 'videos', 'video']) assert.deepEqual(labelMatches(word).kinds, ['competition'], word);
    for (const word of ['petit', 'deo', 'move', 'class', 'tournament']) assert.deepEqual(labelMatches(word).kinds, [], word);
    assert.deepEqual(labelMatches('competition').programs, ['competition'], 'and the moves filed under the Competition program');
  });
});
