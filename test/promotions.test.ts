// Promotions (src/lib/belts.ts, src/server/promotions.ts): what a step leads to,
// the date, and who in a batch is promoted. Nothing here touches the database.
import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import {
  BELTS,
  beltKey,
  beltsAfter,
  cleanStep,
  leftOutByDate,
  nextBelt,
  parseRank,
  promotedProblem,
  promotionDateProblem,
  promotionTo,
  rankKey,
  rankPhrase,
  sameRank,
  STRIPES_MAX,
} from '../src/lib/belts';
import { correctionFor, inStep, outcomeFor, type Promotion } from '../src/server/promotions';

const TODAY = '2026-12-26';

describe('the belt after this one', () => {
  test('follows the order the belts are earned in, for the children and for the adults', () => {
    const next = Object.fromEntries(BELTS.map(({ id }) => [id, nextBelt(id)]));
    assert.deepEqual(next, {
      white: null,
      grey: 'yellow',
      yellow: 'orange',
      orange: 'green',
      green: 'blue',
      blue: 'purple',
      purple: 'brown',
      brown: 'black',
      black: null,
    });
  });
  test('is for a coach to choose where that order does not say: no belt yet, and white, which is a child’s and an adult’s', () => {
    assert.equal(nextBelt(null), null);
    assert.equal(nextBelt('white'), null);
    assert.equal(beltsAfter(null).length, BELTS.length);
    assert.deepEqual(beltsAfter('white').map(({ id }) => id), BELTS.slice(1).map(({ id }) => id));
    assert.deepEqual(beltsAfter('brown').map(({ id }) => id), ['black']);
    assert.deepEqual(beltsAfter('black'), []);
  });
});

describe('a promotion', () => {
  test('adds a stripe, up to four', () => {
    assert.deepEqual(promotionTo({ belt: 'blue', stripes: 2 }, 'stripe'), { to: { belt: 'blue', stripes: 3 } });
    assert.deepEqual(promotionTo({ belt: 'blue', stripes: STRIPES_MAX }, 'stripe'), { problem: 'already has 4 stripes. Choose the next belt.' });
    assert.deepEqual(promotionTo({ belt: 'black', stripes: 4 }, 'stripe'), { problem: 'already has 4 degrees, the most that can be kept here.' });
    assert.deepEqual(promotionTo(null, 'stripe'), { problem: 'has no belt yet. Choose a belt.' });
  });
  test('gives a later belt, without stripes', () => {
    assert.deepEqual(promotionTo({ belt: 'blue', stripes: 4 }, 'purple'), { to: { belt: 'purple', stripes: 0 } });
    assert.deepEqual(promotionTo({ belt: 'white', stripes: 1 }, 'grey'), { to: { belt: 'grey', stripes: 0 } });
    assert.deepEqual(promotionTo({ belt: 'yellow', stripes: 1 }, 'blue'), { to: { belt: 'blue', stripes: 0 } }, 'a child who has turned sixteen');
    assert.deepEqual(promotionTo(null, 'white'), { to: { belt: 'white', stripes: 0 } });
  });
  test('is never a step back, nor the belt they have', () => {
    assert.deepEqual(promotionTo({ belt: 'purple', stripes: 0 }, 'blue'), { problem: 'already has a purple belt, which comes after blue.' });
    assert.deepEqual(promotionTo({ belt: 'blue', stripes: 3 }, 'blue'), { problem: 'already has a blue belt.' });
  });
  test('is dated today or before, and not before the last one', () => {
    assert.equal(promotionDateProblem(TODAY, TODAY, null), null);
    assert.equal(promotionDateProblem('2026-12-20', TODAY, '2026-12-20'), null);
    assert.equal(promotionDateProblem('2026-12-19', TODAY, '2026-12-20'), 'An earlier promotion was on December 20, 2026. Choose that day or a later one.');
    assert.match(promotionDateProblem('2026-12-27', TODAY, null) ?? '', /future/);
    for (const date of ['', '2026-02-30', 'today']) assert.match(promotionDateProblem(date, TODAY, null) ?? '', /^Choose the date/, date);
  });
  test('on belt day, says of each student why the date leaves them out', () => {
    assert.equal(leftOutByDate('2026-12-20', null), null);
    assert.equal(leftOutByDate('2026-12-20', '2026-12-20'), null);
    assert.equal(leftOutByDate('2026-12-19', '2026-12-20'), 'has a promotion of December 20, 2026, which is after the date you chose.');
  });
  test('put right later, it does not get older than the one before it', () => {
    assert.equal(promotedProblem('', TODAY, '2026-01-10'), null);
    assert.equal(promotedProblem('2026-01-10', TODAY, '2026-01-10'), null);
    assert.equal(promotedProblem('2026-01-09', TODAY, '2026-01-10'), 'An earlier promotion was on January 10, 2026. Choose that day or a later one.');
  });
});

describe('a rank in a sentence', () => {
  test('has the article it needs, and its stripes or degrees', () => {
    assert.equal(rankPhrase({ belt: 'white', stripes: 0 }), 'a white belt');
    assert.equal(rankPhrase({ belt: 'orange', stripes: 2 }), 'an orange belt with 2 stripes');
    assert.equal(rankPhrase({ belt: 'black', stripes: 1 }), 'a black belt with 1 degree');
    assert.equal(rankPhrase(null), 'no belt');
  });
});

describe('what a form carries', () => {
  test('a rank comes back as it went', () => {
    for (const rank of [null, { belt: 'white', stripes: 0 }, { belt: 'black', stripes: 4 }]) {
      const back = parseRank(rankKey(rank));
      assert.ok(back !== undefined && sameRank(back, rank));
    }
  });
  test('and anything else is no rank', () => {
    for (const key of ['blue', 'blue.', 'blue.5', 'blue.-1', 'pink.1', 'blue.1.2', '.1', 'blue.1 ']) assert.equal(parseRank(key), undefined, key);
    assert.equal(cleanStep('stripe'), 'stripe');
    assert.equal(cleanStep('grey'), 'grey');
    for (const step of ['', 'other', 'pink']) assert.equal(cleanStep(step), '');
  });
  test('the belt with its stripes and date is one word, and no belt is one too', () => {
    assert.equal(beltKey({ belt: 'blue', stripes: 2, promotedOn: '2026-05-02' }), 'blue.2.2026-05-02');
    assert.equal(beltKey({ belt: 'blue', stripes: 2, promotedOn: null }), 'blue.2.');
    assert.equal(beltKey({ belt: '', stripes: 3, promotedOn: '2026-05-02' }), beltKey({ belt: null, stripes: 0, promotedOn: null }));
  });
});

describe('a batch, when it is each one’s turn', () => {
  const blue = (stripes: number) => ({ belt: 'blue', stripes });
  test('whoever still has the rank the coach saw is promoted', () => {
    assert.equal(outcomeFor(blue(2), '2026-03-01', blue(2), 'stripe', TODAY, null), 'promote');
    assert.equal(outcomeFor(null, null, null, 'white', TODAY, null), 'promote');
  });
  test('the same form twice, or two coaches with the same list, promote once', () => {
    assert.equal(outcomeFor(blue(3), TODAY, blue(2), 'stripe', TODAY, null), 'done');
    assert.equal(outcomeFor({ belt: 'purple', stripes: 0 }, TODAY, blue(4), 'purple', TODAY, null), 'done');
  });
  test('nobody is promoted on a day before a promotion they have', () => {
    assert.equal(outcomeFor(blue(2), null, blue(2), 'stripe', '2020-01-01', '2026-02-02'), 'early', 'their last one has no date, the one before it has');
    assert.equal(outcomeFor(blue(2), '2026-02-02', blue(2), 'stripe', '2026-02-02', '2026-02-02'), 'promote');
  });
  test('whoever was changed to anything else is left out', () => {
    assert.equal(outcomeFor(blue(3), '2026-12-01', blue(2), 'stripe', TODAY, null), 'changed', 'a stripe of another day');
    assert.equal(outcomeFor({ belt: 'purple', stripes: 0 }, TODAY, blue(2), 'stripe', TODAY, null), 'changed');
    assert.equal(outcomeFor(null, null, blue(2), 'stripe', TODAY, null), 'changed', 'the belt was taken off');
    assert.equal(outcomeFor(blue(4), TODAY, blue(4), 'stripe', TODAY, null), 'changed', 'and nobody gets a fifth stripe');
  });
});

describe('a rank that a coach puts right', () => {
  const one = (id: string, belt: string, stripes: number, promotedOn: string | null): Promotion => ({ id, belt, stripes, promotedOn, recordedAt: new Date() });
  const history = [one('3', 'purple', 1, '2026-02-02'), one('2', 'purple', 0, '2026-01-01'), one('1', 'blue', 4, '2025-06-01')];
  const own = { belt: 'purple', stripes: 1 };
  const put = (belt: string, stripes: number, promotedOn: string | null = '2026-02-02', agreed = '') => correctionFor({ belt, stripes, promotedOn }, own, history, TODAY, agreed);

  test('takes the place of the last promotion', () => {
    assert.deepEqual(put('purple', 2), { replaces: history[0] });
    assert.deepEqual(put('brown', 0), { replaces: history[0] });
  });
  test('is asked about once where it goes back behind the one before it, or repeats it', () => {
    assert.deepEqual(put('white', 1), { question: 'This is lower than the promotion before it, a purple belt. Save it as a correction?', agree: 'white.1 2' });
    assert.deepEqual(put('purple', 0), { question: 'This is the same as the promotion before it, a purple belt. Save it as a correction?', agree: 'purple.0 2' });
    assert.deepEqual(put('white', 1, '2026-02-02', 'white.1 2'), { replaces: history[0] });
    assert.ok('question' in put('white', 2, '2026-02-02', 'white.1 2'), 'a yes is for one rank only');
    assert.ok('question' in put('white', 1, '2026-02-02', 'white.1 1'), 'and over one promotion only');
  });
  test('keeps the dates in order, past one that has none', () => {
    assert.deepEqual(put('purple', 1, '2025-12-31'), { problem: 'An earlier promotion was on January 1, 2026. Choose that day or a later one.' });
    const gap = [history[0], one('2', 'purple', 0, null), history[2]];
    assert.deepEqual(correctionFor({ ...own, promotedOn: '2020-01-01' }, own, gap, TODAY, ''), { problem: 'An earlier promotion was on June 1, 2025. Choose that day or a later one.' });
    assert.deepEqual(put('purple', 1, null), { replaces: history[0] }, 'a date may be left empty');
  });
  test('no belt takes the only promotion away, and never several', () => {
    assert.deepEqual(correctionFor({ belt: '', stripes: 0, promotedOn: null }, own, history.slice(0, 1), TODAY, ''), { replaces: history[0] });
    assert.ok('problem' in correctionFor({ belt: '', stripes: 0, promotedOn: null }, own, history, TODAY, ''));
  });
  test('where the rank and the history disagree, the history is made to match what is saved', () => {
    const older = [one('1', 'blue', 2, '2026-01-01')];
    const set = { belt: 'purple', stripes: 0 };
    assert.equal(inStep({ ...set, promotedOn: null }, older[0]), false);
    assert.equal(inStep({ belt: 'blue', stripes: 2, promotedOn: '2026-06-06' }, older[0]), false, 'only the date');
    assert.equal(inStep({ belt: 'blue', stripes: 2, promotedOn: '2026-01-01' }, older[0]), true);
    assert.equal(inStep({ belt: null, stripes: 0, promotedOn: null }, undefined), true);
    assert.equal(inStep({ belt: null, stripes: 0, promotedOn: null }, older[0]), false);
    // The belt was right: Blue stays under it. The list was right: nothing is added to it.
    assert.deepEqual(correctionFor({ belt: 'purple', stripes: 1, promotedOn: null }, set, older, TODAY, ''), { replaces: undefined });
    assert.deepEqual(correctionFor({ belt: 'blue', stripes: 2, promotedOn: '2026-01-01' }, set, older, TODAY, ''), { replaces: older[0] });
  });
});
