# Pick up where you left off: builder's progress

Lab: database `mra_resume` on 127.0.0.1:5546, port 4730; scripts, seed and films in the session's scratch folder
`resume/` (`t1` to `t8`, `hundred`, `big`, `shots`; the tester's scripts pointed at this copy in `resume/test3/`), pictures for
the owner in `resume-shots/`.

## Done
- Rules (`src/lib/watching.ts`), table `student_progress`, `src/server/studentProgress.ts`, `POST /api/students/progress`.
- The player's part `src/lib/studentPages/watching.ts`; opening where it was left in `video.ts` and `study.ts`; the loop is
  kept for the browser tab (sessionStorage).
- Home: "Continue watching", the move of the day's place, what is new with a link each. The tick on every card.
- "New" until opened. Privacy words. `docs/STUDENT-DESIGN.md`.
- Merged with search and timed notes; `?t=` in the address wins over the stored place.

## The tester's findings (on `1bac7ea`) and what was done
1. A look at a time in a note moved the place: a moment from `?t=` or "Go to" is looking something up, nothing is told of it until
   the student watches on for 30 s without a jump (or half of a shorter video), or past the place by playing (`watchesOn`).
2. A second near the end counted as watched: the player keeps which hundredths were played (`played bit(100)`); the tick takes 60
   of them and an end reached by playing. After a jump to the end, that is no place until 5 s of it were played (`isPlace`).
   Old ticks had no record that supports them and are taken back when the schema is set up.
3. The number and the marks are one rule (`isNewTo`): not opened, came in the last 14 days, not before the account was made.
   Visits play no part in it any more; `previous_seen_at` is still written and no page reads it.
4. A `?t=` past the end is ignored where the length is known, which it is wherever there is a place to lose.
5. A loop is kept with whose it is; the sign-in pages clear `sa-loops`, `sa-places`, `sa-lens-trip`. Found on the way: notes that
   were typed and not saved came back for the next student with Back; signing out empties that box now.
6. The request for the next page brings the place along (`x-place`): one answer to wait for.
7. A new post drops only Home from the kept pages; the mark on a kept list goes in the browser.
8. No line begins with a dot; facts wrap in very narrow places; the picture takes at most 40% of a row.
9. "Class" on the cards of class videos.

## The second tester's findings (on `bf7d298`) and what was done
1. The pictures on "Your notes" had shrunk to 40x23 on every phone: the 40% of finding 8 above was of its own column there. Every list
   with the card, at seven widths, is the same picture as before that change (`lists` in the lab).
2. A finished video could stay without a tick: an end that is reached from a looked-up moment counts now (the place still does not
   move, unless that ticks the video), and the tick goes by what is kept, in any order. So that a look at the end is not kept as
   an end, it takes five seconds of it or its very last moment.
3. An old video that is put up today is not new: its date must be within the fourteen days too.
4. Announcements are seen in their list: marked on that visit, not new after it.
5. Very large text: "Announcements" and the switch on Saved fit; a second browser tab that shows a list keeps its marks until it
   asks the server again (left so).

What was said here before and was not true: that a jump is not watching (one second of play after it was enough), and that the
number on Home was honest (it led to a list with many more marks).

## Not proven
- Safari and any real phone: the jump on opening, `keepalive` as the page is closed, the page put aside, whether Safari puts typed
  words back after signing out.
