// docs/SEARCH-NAMES.md, made from src/data/searchNames.ts. Run this file to
// write it anew: node --import tsx test/searchNames.table.ts
import { writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { SEARCH_NAMES } from '../src/data/searchNames';

export const TABLE = new URL('../docs/SEARCH-NAMES.md', import.meta.url);

const ANYWHERE = new Intl.ListFormat('en-US').format(
  SEARCH_NAMES.flatMap(({ groups }) => groups.filter((group) => group.anywhere).map((group) => `"${group.names[0].toLowerCase()}"`)),
);
const cell = (text: string) => text.replaceAll('|', '\\|');

export function table(): string {
  const groups = SEARCH_NAMES.flatMap((part) => part.groups);
  const unsure = groups.filter((group) => group.check).length;
  return `${[
    '# Names the student search treats as the same',
    '',
    'For the head coach to read through once. A student who searches for any name in a row also finds the videos and',
    'posts that use another name in that row: "rnc" finds "Rear naked choke". Capitals, accents, hyphens, spaces and a',
    'plural "s" make no difference, so those spellings are not listed.',
    '',
    `There are ${groups.length} rows. The ${unsure} with something in the last column are the ones we are not sure of: please look at those first.`,
    'For the rest, tell us about any name that is wrong, missing, or in the wrong row.',
    '',
    '"Also found by" is a wider thing: a search for "leg lock" also finds a heel hook, but a search for "heel hook" does not',
    'find every leg lock.',
    '',
    `The plain words ${ANYWHERE} are found wherever they stand: "mount" also finds "Side mount escape". Every other name counts`,
    'only on its own: "triangle" does not find a post about the arm triangle.',
    '',
    'This table is made from `src/data/searchNames.ts`. Change the names there, then run',
    '`node --import tsx test/searchNames.table.ts`.',
    ...SEARCH_NAMES.flatMap(({ title, groups }) => [
      '',
      `## ${title}`,
      '',
      '| Called | Other names for it | Also found by | Please check |',
      '|---|---|---|---|',
      ...groups.map(({ names: [first, ...others], kindOf = '', check = '' }) => `| **${cell(first)}** | ${cell(others.join(', '))} | ${cell([kindOf].flat().join(', '))} | ${cell(check)} |`),
    ]),
  ].join('\n')}\n`;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) writeFileSync(TABLE, table());
