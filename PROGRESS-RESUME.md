# Pick up where you left off: builder's progress

Lab: database `mra_resume` on 127.0.0.1:5546, port 4730; scripts, seed and films in the session's scratch folder
`resume/` (`t1` to `t5`, `hundred`, `same`, `shots`), pictures for the owner in `resume-shots/`.

## Done
- Rules (`src/lib/watching.ts`), table `student_progress`, `src/server/studentProgress.ts`, `POST /api/students/progress`.
- The player's part `src/lib/studentPages/watching.ts`; opening where it was left in `video.ts` and `study.ts`; the loop is
  kept for the browser tab (sessionStorage).
- Home: "Continue watching", the move of the day's place, an honest count that leads on. The tick on every card.
- "New" until opened. Privacy words. `docs/STUDENT-DESIGN.md`.
- Merged with search and timed notes (`2a4b2e2`); `?t=` in the address wins over the stored place.

## Proven (Chromium, 390x700 touch and 1156x576)
- `npm run check`: types, 324 tests, build.
- Watch, leave by tab, Back, closing, putting aside, a full load; come back in place and in full; `?swap=0`; JavaScript off.
- Two devices, a watched video, another video in its place, a place past the file's end, post deleted, student removed.
- The endpoint: 401 signed out, paused and visitor; 403 staff and cross-site; 404 dated ahead, other video, no such post; 429.
- A hundred moves in place with videos playing: listeners, nodes, documents, memory flat.
- Pages that should not change are the same picture before and after (login, competition, announcements, saved, account, posts).

## Not proven
- Safari and any real phone: the jump on opening, `keepalive` as the page is closed, the page put aside.
