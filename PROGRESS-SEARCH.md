# Search and timed notes: progress

Builder's log for the lead. Branch: this worktree's. Lab: database `mra_search` on 5546, the site on 4740; scripts in
`/tmp/claude-0/s/015569492912/scratchpad/search/` (`seed.mjs`, `bench.mjs`, `search.cjs`, `notes.cjs`, `leak.cjs`).

- [x] Search: words made alike, 147 groups of names, typing mistakes, offers on an empty search
- [x] Notes: "Add time", the row of times, links on Saved, `?t=`
- [x] Newer and Older stay in the search or filter (`?q=`, `?position=`, `?program=` on the post's address)
- [x] Browser lab at 390x700 (touch) and 1156x576, with and without scripts; 320, 280 and text at 200%
- [x] Timings at 1,000 posts, before and after
- [x] Design doc, `docs/SEARCH-NAMES.md`, screenshots

## For the merge with "pick up where you left off"
- An explicit `?t=` must win over the resume place. At set-up of `video.ts` / `study.ts` it is still in the address:
  `timeAsked(location.search) !== null` (from `src/lib/noteTimes.ts`) means: do not resume. `notes.ts` is set up after them,
  goes there and takes `t` off the address.
- `PostCard.astro` changed in two places: the `note ?` branch, and the optional prop `query` with its use in the link.
