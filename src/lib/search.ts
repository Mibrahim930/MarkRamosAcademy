// How the search over the library and the announcements reads words: what is
// typed and what is searched are made alike (accents, apostrophes, hyphens, a
// plural "s"), other names for the same thing count (src/data/searchNames.ts),
// and a word with a typing mistake is guessed. Pure functions only: no
// database, no Astro. The posts come from src/server/studentSearch.ts.
import { SEARCH_NAMES, type NameGroup } from '../data/searchNames';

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

/** A plain word without its plural ending: "armbars", "passes", "entries". Only the simple ones, and nothing that is short. */
export function single(word: string): string {
  if (word.length < 4 || /(ss|us|is)$/.test(word)) return word;
  if (word.length > 4 && word.endsWith('ies')) return `${word.slice(0, -3)}y`;
  return /(ss|sh|ch|x)es$/.test(word) ? word.slice(0, -2) : word.replace(/s$/, '');
}

/** Plain words written as one, each without its plural ending: how names are compared, so that spaces and hyphens do not count. */
const joined = (words: string[]): string => words.map(single).join('');
const wordsOf = (text: string): string[] => plain(text).split(' ').filter(Boolean);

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

/** The names of things in a text, by where they stand. Inside a longer name a shorter one does not count: an arm triangle is no triangle. */
function namesIn(words: string[]): { from: number; to: number; group: NameGroup }[] {
  const found: { from: number; to: number; group: NameGroup }[] = [];
  let past = 0;
  for (let from = 0; from < words.length; from++) {
    let key = '';
    let longest: (typeof found)[number] | undefined;
    for (let to = from; to < words.length; to++) {
      key += single(words[to]);
      if (!beginnings.has(key)) break;
      const group = byName.get(key);
      if (group) longest = { from, to, group };
    }
    if (longest && longest.to >= past) {
      found.push(longest);
      past = longest.to + 1;
    }
  }
  return found;
}

/** What the group is called, and the wider groups it belongs to. */
function called(group: NameGroup): string[] {
  const names: string[] = [];
  for (let one: NameGroup | undefined = group; one && !names.includes(one.names[0]); one = one.kindOf ? byFirstName.get(one.kindOf) : undefined) {
    names.push(one.names[0]);
  }
  return names;
}

/* ---------------------------------------------------------------
   What is searched.
---------------------------------------------------------------- */

/** A post made ready to be searched. */
export interface SearchText {
  /** The plain words, a space round each. */
  title: string;
  /** The same for the title, what the post is filed under and the notes. A search never runs from one into the next. */
  all: string;
  titleNames: ReadonlySet<string>;
  allNames: ReadonlySet<string>;
}

export function searchText(title: string, ...others: (string | null)[]): SearchText {
  const texts = [title, ...others].map((text) => plain(text ?? ''));
  const names = texts.map((text) => namesIn(text.split(' ')).flatMap(({ group }) => called(group)));
  return {
    title: ` ${texts[0]} `,
    all: texts.map((text) => ` ${text} `).join('\n'),
    titleNames: new Set(names[0]),
    allNames: new Set(names.flat()),
  };
}

/* ---------------------------------------------------------------
   What is searched for.
---------------------------------------------------------------- */

/** One word of a search, and everything that counts as finding it. */
interface Wanted {
  /** As it was typed, but plain. */
  word: string;
  /** Anywhere in the text, also inside a longer word. */
  parts: string[];
  /** Written in more words, or fewer, than the text has it: "nogi", "half guard" for "halfguard". */
  spaced: RegExp[];
  /** The groups of names that it belongs to, alone or with the words beside it. */
  names: string[];
}

/** Whole words, with or without a space between any two letters, and one or many. */
const spaced = (letters: string, anywhere: boolean) => new RegExp(` ${[...letters].join(anywhere ? ' ?' : '')}(?:e?s)? `);

/** The words of a search. Empty for one that has no letters or digits in it. */
export function readSearch(search: string): Wanted[] {
  const words = wordsOf(search);
  const names = namesIn(words);
  return words.map((word, i) => {
    const one = single(word);
    // One or two letters are found as a word of their own: "x" is in half of all notes.
    const parts = word.length < 3 ? [` ${word} `] : [...new Set([word, one])];
    const forms = word.length < 4 ? [] : [spaced(one, true)];
    // Two or three words that the text has as one.
    for (const length of [2, 3]) {
      for (let from = Math.max(0, i - length + 1); from <= i && from + length <= words.length; from++) {
        const letters = joined(words.slice(from, from + length));
        if (letters.length > 3) forms.push(spaced(letters, false));
      }
    }
    return { word, parts, spaced: forms, names: names.filter(({ from, to }) => from <= i && i <= to).map(({ group }) => group.names[0]) };
  });
}

const holds = ({ parts, spaced, names }: Wanted, text: string, has: ReadonlySet<string>): boolean =>
  parts.some((part) => text.includes(part)) || names.some((name) => has.has(name)) || spaced.some((form) => form.test(text));

/** Whether a post has every word of the search: in its title, or in its title, notes and labels together. */
export function finds(wanted: Wanted[], text: SearchText): 'title' | 'text' | null {
  if (wanted.length === 0 || !wanted.every((one) => holds(one, text.all, text.allNames))) return null;
  return wanted.every((one) => holds(one, text.title, text.titleNames)) ? 'title' : 'text';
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

/** Words that a mistyped one may stand for: how each is compared, and how it is shown. */
export type Known = Map<string, string>;

const add = (known: Known, text: string) => {
  // Read from the text itself, so that it is shown with its accents: "leão".
  for (const word of text.toLowerCase().split(/[\s/]+/)) {
    const key = joined(wordsOf(word));
    if (key.length >= 3 && !known.has(key)) known.set(key, word.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, ''));
  }
};
const LISTED: Known = new Map();
for (const { names } of GROUPS) {
  for (const name of names) {
    add(LISTED, name);
    LISTED.set(joined(wordsOf(name)), name.toLowerCase());
  }
}
/** The names on the list and the words in them, with those of the titles. */
export function knownWords(titles: string[]): Known {
  const known: Known = new Map(LISTED);
  for (const title of titles) add(known, title);
  return known;
}

/** The known words that are as close as a slip or two, the closest first. */
export function closeTo(word: string, known: Known): { shown: string; slips: number }[] {
  const most = slips(word.length);
  const close: { shown: string; slips: number }[] = [];
  if (most === 0) return close;
  for (const [key, shown] of known) {
    const slipped = distance(word, key, most);
    // Two slips and another first letter is another word.
    if (slipped <= most && slipped > 0 && (slipped < 2 || key[0] === word[0])) close.push({ shown, slips: slipped });
  }
  return close.sort((a, b) => a.slips - b.slips);
}

/**
 * The search as it was probably meant: a word that is in none of these posts
 * and is close to a known one gives way to it. Null when there is nothing to
 * put right, or when it would still find nothing.
 */
export function meantBy(search: string, texts: SearchText[], known: Known): string | null {
  const words = wordsOf(search);
  const count = (words: string) => {
    const wanted = readSearch(words);
    return texts.reduce((n, text) => n + (finds(wanted, text) ? 1 : 0), 0);
  };
  /** The closest known word that is in a post, the one in most posts if there are several. */
  const closest = (word: string): string | null => {
    const found = closeTo(word, known)
      .map((one) => ({ ...one, posts: count(one.shown) }))
      .filter((one) => one.posts > 0)
      .sort((a, b) => a.slips - b.slips || b.posts - a.posts);
    return found[0]?.shown ?? null;
  };

  const wanted = readSearch(search);
  const missing = wanted.map((one) => !texts.some((text) => holds(one, text.all, text.allNames)));
  if (!missing.includes(true)) return null;
  const meant: string[] = [];
  for (let i = 0; i < words.length; i++) {
    if (!missing[i]) {
      meant.push(words[i]);
      continue;
    }
    const alone = closest(single(words[i]));
    if (alone) {
      meant.push(alone);
      continue;
    }
    // "arn bar", "mata leo": too short to tell alone, clear with the word beside it.
    const before = meant.length > 0 && i > 0 ? closest(joined([words[i - 1], words[i]])) : null;
    const after = !before && i + 1 < words.length ? closest(joined([words[i], words[i + 1]])) : null;
    if (before) meant.splice(-1, 1, before);
    else if (after) {
      meant.push(after);
      i++;
    } else return null;
  }
  const said = meant.join(' ');
  return count(said) > 0 ? said : null;
}
