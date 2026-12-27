# Search and timed notes: progress

Builder's log for the lead. Branch: this worktree's. Lab: database `mra_search` on 5546, the site on 4740; scripts in
`/tmp/claude-0/s/015569492912/scratchpad/search/` (`seed.mjs`, `bench.mjs`, `search.cjs`, `notes.cjs`, `leak.cjs`). The independent
tester's scripts, pointed at a database of my own (`mra_search3`) and port 4741, in `.../scratchpad/search2/`.

- [x] Search: words made alike, 150 groups of names, typing mistakes, offers on an empty search
- [x] Notes: "Add time", the row of times, links on Saved, `?t=`
- [x] A post opened from a search or filter stays in it (`?q=`, `?position=`, `?program=` on its address)
- [x] Browser lab at 390x700 (touch) and 1156x576, with and without scripts; 320, 280 and text at 200%
- [x] Design doc, `docs/SEARCH-NAMES.md`, screenshots

## The tester's findings, all fixed
1. **"heal hook", "sack pass".** Mistyped words are put right together, so that posts have all of them, and what makes a name on the
   list comes first (`meantBy`). Of random slips, 167 in 2,900 found nothing or something else at first; now 25 in 2,960.
2. **"gi" and no-gi** are apart, in every spelling.
3. **A clock time on Saved:** `listNoted` gives the video's length from `student_progress` once the student has played that video; a time
   at its end or past it is no link. Before that, "at 6:30" is not linked (1 to 12 o'clock after the word "at"); "end 9:59" still is.
4. **The posts under a result** follow the list's own order (`orderSql`, one for both) and are called Previous and Next after a search.
5. **Whole words, whole names.** A name inside a longer one of another group does not count. Eight plain words of the mat (guard, mount,
   sweep ...) are found wherever they stand; the list marks them (`anywhere`).
6. **Corrections that went too far:** shown is only what makes a name on the list and was no real word, or one slip in a name of several
   words. Anything else is asked: "Did you mean mount?". The real words are in `src/data/realWords.ts` (from SCOWL).
7. **The names:** kosoto gake apart; "meia nove", "de quatro" and "passagem de bandeja" marked for the head coach; K guard and 93 guard added.

## The second tester's findings, all fixed
1. **Every offer leads to posts.** What was meant is looked for among the posts under the chosen position and program first; if it is
   only elsewhere, the link leaves them out and the words say so. 356 offers followed in all lists and the staff list: none empty.
2. **A name nobody wrote** ("butterfly sweep") is taken word by word when it finds nothing; "mounted" is "mount", "take down" is
   "takedown"; "head and arm" is on the list; posts filed under Back are found by "back control".
3. **Offers** are names on the list or what a position is called, first of all one that begins as typed ("armb": armbar). Another word
   of the posts is offered only for what is no word at all ("chrismas").

## What was said here or in the first report and was not true
- "Newer and Older stay in the search" was true, but not in the order of its list.
- "An arm triangle is not taken for a triangle" held for the other names of the triangle only, not for the word itself.
- "The tester's findings, all fixed" was said while an offer could still lead to an empty page when a list was chosen.
- The clean-up of near words was called safe because the page says what it shows; it showed "guard" for "k guard".

## For the merge with "pick up where you left off"
- Done there: an explicit `?t=` wins over the place where the student left off.
- `listNoted` reads `student_progress.length_s`; nothing else of that work was touched.
