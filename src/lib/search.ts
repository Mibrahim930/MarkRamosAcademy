// How the search over the library and the announcements reads words: what is
// typed and what is searched are made alike (accents, apostrophes, hyphens, a
// plural "s"), other names for the same thing count (src/data/searchNames.ts),
// and a word with a typing mistake is guessed. Pure functions only: no
// database, no Astro. The posts come from src/server/studentSearch.ts.
import { REAL_WORDS } from '../data/realWords';
import { SEARCH_NAMES, type NameGroup } from '../data/searchNames';
import { POSITIONS } from './library';

/* ---------------------------------------------------------------
   Words made alike.
---------------------------------------------------------------- */

const QUOTES = /['‘’‚‛“”„"`´ʹʻʼʽˈ′″＇]/g;

/**
 * Text as it is compared: small letters without accents, apostrophes gone
 * ("D’Arce" is "darce"), and one space for everything that is not a letter or
 * a digit ("No-Gi" is "no gi").
 */
export const plain = (text: string): string =>
  text
    .toLowerCase()
    .replace(QUOTES, '')
    .normalize('NFKD')
    .replace(/\p{M}+/gu, '')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();
const wordsOf = (text: string): string[] => plain(text).split(' ').filter(Boolean);

/** A plain word without its plural ending: "armbars", "passes", "entries". Only the simple ones, and nothing that is short. */
export function single(word: string): string {
  if (word.length < 4 || /(ss|us|is)$/.test(word)) return word;
  if (word.length > 4 && word.endsWith('ies')) return `${word.slice(0, -3)}y`;
  return /(ss|sh|ch|x)es$/.test(word) ? word.slice(0, -2) : word.replace(/s$/, '');
}

/**
 * What one word is compared by: "pass", "passes", "passed" and "passing" are the
 * same word, and so are "control" and "controlling". Not a word to show.
 */
export function stem(word: string): string {
  let one = single(word);
  if (/[aeiouy].*ing$/.test(one) && one.length > 5) one = one.slice(0, -3);
  else if (/[aeiouy].*[^e]ed$/.test(one) && one.length > 4) one = one.slice(0, -2);
  return one.length > 3 ? one.replace(/e$/, '').replace(/([b-df-hj-np-tv-z])\1$/, '$1') : one;
}

/** Plain words written as one, each without its plural ending: how names are compared, so that spaces and hyphens do not count. */
const joined = (words: string[]): string => words.map(single).join('');

/* ---------------------------------------------------------------
   Names for the same thing.
---------------------------------------------------------------- */

const GROUPS: readonly NameGroup[] = SEARCH_NAMES.flatMap(({ groups }) => groups);
const byFirstName = new Map(GROUPS.map((group) => [group.names[0], group]));
/** Every name, joined, with the group it is in; and how each of them begins, to stop looking early. */
const byName = new Map<string, NameGroup>();
const beginnings = new Set<string>();
for (const group of GROUPS) {
  for (const name of group.names) {
    const key = joined(wordsOf(name));
    byName.set(key, group);
    for (let i = 1; i <= key.length; i++) beginnings.add(key.slice(0, i));
  }
}

/** A name in a row of words: from which word to which. */
interface Named {
  from: number;
  to: number;
  group: NameGroup;
}

/** The names of things in a text. Inside a longer name a shorter one does not count: an arm triangle is no triangle. */
function namesIn(words: string[]): Named[] {
  const found: Named[] = [];
  for (let from = 0; from < words.length; from++) {
    let key = '';
    let longest: Named | undefined;
    for (let to = from; to < words.length; to++) {
      key += single(words[to]);
      if (!beginnings.has(key)) break;
      const group = byName.get(key);
      if (group) longest = { from, to, group };
    }
    if (!longest) continue;
    found.push(longest);
    from = longest.to;
  }
  return found;
}

/** What the group is called, and the wider groups it belongs to. */
function called(group: NameGroup, names = new Set<string>()): Set<string> {
  if (names.has(group.names[0])) return names;
  names.add(group.names[0]);
  for (const wider of [group.kindOf ?? []].flat()) called(byFirstName.get(wider)!, names);
  return names;
}

/** The groups with a longer name that a name sits in, and that are something else: a single leg X for "single leg". */
const longerThan = new Map<string, string[]>();
for (const group of GROUPS) {
  const wider = called(group);
  for (const name of group.names) {
    const words = wordsOf(name);
    for (let from = 0; from < words.length; from++) {
      for (let to = from; to < words.length; to++) {
        const inside = byName.get(joined(words.slice(from, to + 1)))?.names[0];
        if (inside && !wider.has(inside)) longerThan.set(inside, [...(longerThan.get(inside) ?? []), group.names[0]]);
      }
    }
  }
}

/* ---------------------------------------------------------------
   What is searched.
---------------------------------------------------------------- */

/** Words made ready to be searched. */
interface Read {
  /** The plain words, a space round each. */
  text: string;
  /** The same, each by what it is compared by. */
  words: ReadonlySet<string>;
  /** What the things named in it are called. */
  names: ReadonlySet<string>;
}
/** A post made ready to be searched: its title, and its title, what it is filed under and its notes together. */
export interface SearchText {
  title: Read;
  all: Read;
}

export function searchText(title: string, ...others: (string | null)[]): SearchText {
  // Each read by itself: a name never begins in the title and ends in the notes.
  const read = [title, ...others].map((text): Read => {
    const words = wordsOf(text ?? '');
    return { text: ` ${words.join(' ')} `, words: new Set(words.map(stem)), names: new Set(namesIn(words).flatMap(({ group }) => [...called(group)])) };
  });
  return {
    title: read[0],
    all: {
      text: read.map(({ text }) => text).join('\n'),
      words: new Set(read.flatMap(({ words }) => [...words])),
      names: new Set(read.flatMap(({ names }) => [...names])),
    },
  };
}

/* ---------------------------------------------------------------
   What is searched for.
---------------------------------------------------------------- */

/** One thing that is searched for, a name or a word, and what counts as finding it. */
export interface Wanted {
  /** Which words of the search it is. */
  from: number;
  to: number;
  /** What the thing is called, when it is a name on the list. */
  name?: string;
  /** Any of these words, wherever it stands. A name is found by its name alone, unless it is one of the plain words of the mat. */
  words: string[];
  /** The word written as several: "crossface" for "cross face". */
  apart?: RegExp;
  /** Not in a post that names one of these. */
  not?: string[];
}

/** Whole words, with or without a space between any two letters, and one or many. */
const apartIn = (word: string) => (word.length > 3 ? new RegExp(` ${[...single(word)].join(' ?')}(?:e?s)? `) : undefined);

/**
 * The things in a search. Empty for one that has no letters or digits in it.
 * `loosely`: a name of several words is taken word by word, for when nobody
 * wrote it that way ("butterfly sweep" for "Butterfly guard sweep").
 */
export function readSearch(search: string, loosely = false): Wanted[] {
  const words = wordsOf(search);
  const wanted: Wanted[] = [];
  const whole = namesIn(words);
  const names = loosely ? words.flatMap((_, i) => namesIn([words[i]]).map(({ group }) => ({ from: i, to: i, group }))) : whole;
  for (let i = 0; i < words.length; i++) {
    const named = names.find(({ from }) => from === i);
    if (named) {
      const { from, to, group } = named;
      const asOne = words.slice(from, to + 1).join('');
      wanted.push({ from, to, name: group.names[0], words: group.anywhere ? [stem(asOne)] : [], apart: group.anywhere ? apartIn(asOne) : undefined });
      i = to;
      continue;
    }
    const isFree = (at: number) => words[at] !== undefined && (loosely || !names.some(({ from, to }) => from <= at && at <= to));
    // Written as one with the word before or after it: "cross face" for "crossface".
    const pairs = [i - 1, i].filter((at) => isFree(at) && isFree(at + 1)).map((at) => stem(words[at] + words[at + 1]));
    wanted.push({ from: i, to: i, words: [stem(words[i]), ...pairs.filter((pair) => pair.length > 3)], apart: apartIn(words[i]) });
  }
  // Its words also stand in the longer name of something else, which is still not what is searched for.
  const not = loosely ? whole.flatMap(({ group }) => longerThan.get(group.names[0]) ?? []) : [];
  return not.length > 0 ? wanted.map((one) => ({ ...one, not })) : wanted;
}

const holds = ({ name, words, apart, not }: Wanted, read: Read): boolean =>
  !not?.some((other) => read.names.has(other)) &&
  ((name !== undefined && read.names.has(name)) || words.some((word) => read.words.has(word)) || (apart?.test(read.text) ?? false));

/** Whether a post has everything that is searched for: in its title, or in its title, notes and labels together. */
export function finds(wanted: Wanted[], text: SearchText): 'title' | 'text' | null {
  if (wanted.length === 0 || !wanted.every((one) => holds(one, text.all))) return null;
  return wanted.every((one) => holds(one, text.title)) ? 'title' : 'text';
}

/* ---------------------------------------------------------------
   Typing mistakes.
---------------------------------------------------------------- */

/** How many slips a word of this length may have: none under four letters, one under seven, two from there. */
export const slips = (length: number): number => (length < 4 ? 0 : length < 7 ? 1 : 2);

/**
 * How many letters have to be added, left out, changed, or swapped with the one
 * beside them to make one word of the other. `most + 1` for any more than `most`.
 */
export function distance(a: string, b: string, most: number): number {
  if (Math.abs(a.length - b.length) > most) return most + 1;
  let before: number[] = [];
  let last = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const row = [i];
    for (let j = 1; j <= b.length; j++) {
      const change = a[i - 1] === b[j - 1] ? 0 : 1;
      row[j] = Math.min(last[j] + 1, row[j - 1] + 1, last[j - 1] + change);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) row[j] = Math.min(row[j], before[j - 2] + 1);
    }
    if (Math.min(...row) > most) return most + 1;
    [before, last] = [last, row];
  }
  return Math.min(last[b.length], most + 1);
}

/** Words that a mistyped one may stand for, by how each is compared: how it is shown. */
export type Known = ReadonlyMap<string, string>;

function addWords(known: Map<string, string>, text: string) {
  // Read from the text itself, so that each is shown with its accents: "leão".
  for (const word of text.toLowerCase().split(/[\s/-]+/)) {
    const key = joined(wordsOf(word));
    if (key.length >= 3 && !known.has(key)) known.set(key, word.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, ''));
  }
}
/** The names on the list, whole; and those with the words in them. */
const NAMES: Known = new Map(GROUPS.flatMap(({ names }) => names.map((name) => [joined(wordsOf(name)), name.toLowerCase()] as const)));
const LISTED = new Map(NAMES);
for (const { names } of GROUPS) for (const name of names) addWords(LISTED, name);
/** What a technique is called, or where it is filed. */
const isTechnique = (key: string): boolean => NAMES.has(key) || FILED.has(key);
const FILED = new Set(POSITIONS.map(({ label }) => joined(wordsOf(label))));
/** Words that nobody searches for. */
const SMALL = new Set(
  'the and for from with into onto your you yours his her him she they them then than that this these those there here not but are was were has had have can will when what which who how why all any one two its our out off over very just more most some such only also take taking get getting make making com para das dos'.split(' '),
);

/** The names on the list and the words in them, with those of the titles. */
export function knownWords(titles: string[]): Known {
  const known = new Map(LISTED);
  for (const title of titles) addWords(known, title);
  return known;
}

/** The known words that are within so many slips, the closest first. */
export function closeTo(word: string, known: Known, most = slips(word.length)): { shown: string; slips: number }[] {
  const close: { shown: string; slips: number }[] = [];
  if (most === 0) return close;
  for (const [key, shown] of known) {
    const slipped = distance(word, key, most);
    // Two slips and another first letter is another word.
    if (slipped <= most && slipped > 0 && (slipped < 2 || key[0] === word[0])) close.push({ shown, slips: slipped });
  }
  return close.sort((a, b) => a.slips - b.slips);
}

/** What a search that found nothing was probably meant to be. */
export interface Guess {
  words: string;
  /** Sure enough to show what it finds; else it is only offered. */
  sure: boolean;
}

/** One or more words of the search that give way to others. */
interface Change {
  from: number;
  to: number;
  shown: string;
  slips: number;
  /** It has no slip: what was typed is only its beginning. */
  begun?: boolean;
}
/** More words than this that are nowhere, and it is no slip of the keyboard. This and the next two keep the longest search short. */
const MISSING_MOST = 4;
const CHANGES_MOST = 8;
const TRIES_MOST = 60;

/**
 * What a search that found nothing was probably meant to be: a word that is in
 * none of these posts gives way to a close one, or several words together to a
 * close name ("heal hook"), so that posts have all of it. A name on the list
 * comes before words that only happen to stand in one post. Null when there is
 * nothing to put right.
 *
 * Sure is only a guess that makes a name on the list: of what is no word at all
 * ("kimora"), or of a real word when one slip makes a name of several words of
 * it ("heal hook"). A real word alone ("count") may be meant: "mount" is only
 * offered then, and so is any other word, one that the typed one begins, and
 * one name in place of another ("kosoto gari" is no slip of "osoto gari").
 *
 * Offered is a name on the list, or what a position is called; for what is no
 * word at all ("chrismas") also another word of the posts.
 */
export function meantBy(search: string, texts: SearchText[], known: Known): Guess | null {
  const typed = wordsOf(search);
  const names = namesIn(typed);
  const count = (words: string): number => {
    const wanted = readSearch(words).map((one) => ({ ...one, apart: undefined }));
    return texts.reduce((n, text) => n + (finds(wanted, text) ? 1 : 0), 0);
  };
  const missing = typed.map(() => false);
  for (const one of readSearch(search)) if (!texts.some((text) => holds(one, text.all))) missing.fill(true, one.from, one.to + 1);
  if (typed.length === 0 || missing.filter(Boolean).length > MISSING_MOST) return null;

  const changes: Change[] = [];
  const anyMissing = missing.includes(true);
  for (let from = 0; from < typed.length; from++) {
    for (let to = from; to < Math.min(typed.length, from + 4); to++) {
      const run = typed.slice(from, to + 1);
      const isAll = run.length === typed.length;
      if (!(anyMissing ? missing.slice(from, to + 1).includes(true) : to > from)) continue;
      const key = joined(run);
      // A word by itself, or several as one name: when each of them stands somewhere, only for one slip.
      const close = closeTo(key, to > from ? NAMES : known, Math.min(slips(key.length), anyMissing ? 2 : 1)).filter(({ shown }) => {
        // A letter or two that are nowhere are not a slip of something else ("t guard").
        const own = wordsOf(shown);
        return run.every((word, i) => !missing[from + i] || word.length > 2 || own.includes(word));
      });
      // Only half typed: "armb", "heel ho".
      const begun =
        key.length > 3 && !close.some(({ shown }) => isTechnique(joined(wordsOf(shown))))
          ? [...(to > from ? NAMES : known)].filter(([whole, shown]) => whole.length > key.length && whole.startsWith(key) && (isAll || !shown.includes(' ')))
          : [];
      const there = [...begun.map(([whole, shown]) => ({ shown, slips: isTechnique(whole) ? 0.5 : 1.5, begun: true })), ...close].filter(({ shown }) => count(shown) > 0);
      changes.push(...there.slice(0, CHANGES_MOST).map((one) => ({ from, to, ...one })));
    }
  }

  const inPosts = (word: string) => texts.some(({ all }) => all.text.includes(` ${word} `));
  const tries: (Guess & { score: number })[] = [];
  const attempt = (chosen: Change[]) => {
    const said: string[] = [];
    const put: { change: Change; at: number; own: string[] }[] = [];
    for (let i = 0; i < typed.length; i++) {
      const change = chosen.find(({ from }) => from === i);
      if (!change) said.push(typed[i]);
      else {
        const own = wordsOf(change.shown);
        put.push({ change, at: said.length, own });
        said.push(...own);
        i = change.to;
      }
    }
    const isOtherForm = said.map(stem).join() === typed.map(stem).join();
    // The names of several words that the search now has.
    const long = namesIn(said).filter(({ from, to }) => to > from);
    let score = 0;
    let sure = true;
    let allNamed = true;
    let isShort = false;
    for (const { change, at, own } of put) {
      const whole = joined(own);
      const written = joined(typed.slice(change.from, change.to + 1));
      const inName = long.some(({ from, to }) => from < at + own.length && at <= to);
      // Of several words, one that stays as it is ("arn bar") says nothing against it.
      const gone = typed.slice(change.from, change.to + 1).filter((word, i) => missing[change.from + i] && !(change.to > change.from && whole.includes(single(word))));
      const wasReal = gone.some((word) => REAL_WORDS.has(single(word)) || LISTED.has(single(word)));
      const wasName = names.some(({ from, to }) => change.from <= from && to <= change.to && !whole.includes(joined(typed.slice(from, to + 1))));
      if (!inName && !isTechnique(whole) && (isOtherForm || wasReal || SMALL.has(whole) || !own.every(inPosts))) return;
      // Between two that are as close: a first letter is seldom the wrong one, and a letter is more often left out than changed.
      score += change.slips + (whole[0] === written[0] ? 0 : 0.25) + (whole.length > written.length ? 0 : 0.125);
      sure &&= !change.begun && !wasName && (inName || (NAMES.has(whole) && !wasReal)) && (!wasReal || change.slips < 2);
      allNamed &&= inName || NAMES.has(whole);
      isShort ||= whole.length < written.length - 1;
    }
    if (isShort && !sure) return;
    const shown = typed.flatMap((word, i) => {
      const change = chosen.find(({ from, to }) => from <= i && i <= to);
      return change ? (change.from === i ? change.shown : []) : word;
    });
    tries.push({ words: shown.join(' '), score: score - (allNamed ? 1.5 : 0), sure });
  };
  const choose = (at: number, chosen: Change[]) => {
    if (tries.length > 1000) return;
    if (at === typed.length) {
      if (chosen.length > 0) attempt(chosen);
      return;
    }
    for (const change of changes) if (change.from === at) choose(change.to + 1, [...chosen, change]);
    if (!missing[at]) choose(at + 1, chosen);
  };
  choose(0, []);

  tries.sort((a, b) => a.score - b.score);
  let best: { posts: number; guess: Guess; score: number } | undefined;
  for (const { words, score, sure } of tries.slice(0, TRIES_MOST)) {
    if (best && score > best.score) break;
    const posts = count(words);
    if (posts > (best?.posts ?? 0)) best = { posts, score, guess: { words, sure } };
  }
  return best?.guess ?? null;
}
