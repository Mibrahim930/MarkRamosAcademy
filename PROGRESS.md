# Student pages, next round: progress

Builder's log for the lead. Branch: this worktree's. Lab: a local Postgres on 5545, the site on 4620, and a proxy on 4621 that
adds 35 ms to every request and can answer slowly or wrongly. "Before" is `claude/modest-carson-nybwh6`, built once and kept, on 4622/4623.

## Job 1: an answer slower than the limit was asked for twice. DONE
- The request that is on its way is kept and its answer used when it comes (`pages.ts`). Given up is only what falls silent for
  `LIMIT_MS`, now 8 s: before the first word of the answer, between its head and its end, or while its styles come.
- Why 8 s. Longest honest silence measured: 2.2 s before the answer and 2.6 s for a stylesheet (slow-2g: 2 s there and back,
  50 kbit/s); the server gives a page up itself after 5 s. 5 + 2.2 is under 8, and 8 is under the 10 s after which the bar shows
  the open page's tab again.
- An empty answer (204, 205) ends the wait at once and is not asked for again.

| Answer to a tapped tab | Before: page there / asked | After |
|---|---|---|
| after 1 s | 1.2 s / once | 1.2 s / once |
| after 3.8 s | 4.0 s / once | 4.1 s / once |
| after 5.2 s | 9.4 s / twice | 5.4 s / once |
| after 7.5 s | 11.7 s / twice | 7.7 s / once |
| starts at once, second half 5 s later | 4.2 s / twice | 5.3 s / once |
| after 12 s (the server never takes this long) | 16.2 s / twice | 20.2 s / twice |
| never (dead), well again for the next request | 4.2 s / twice | 8.2 s / twice |
| empty 204 | lens back after 10.2 s / twice | at once / once |

The price: a connection that died is noticed after 8 s instead of 4.

## Job 2: tabs kept in memory. DONE
- `pages.ts` asks for pages and keeps them for one minute from the moment they were asked for, in a `Map` of the document and
  nowhere else. `ahead.ts` fetches the other tabs' pages: 0.3 s after a page has loaded or has come in place, one after the other,
  low priority; and once more as a finger (or the mouse button) lands on a tab whose page is not kept. The stylesheet a tab's page
  brings goes into the browser's own cache with it (it is public and kept there for good anyway).
- Dropped at once: when the page is left or put aside (another app, another browser tab), at every Save and every "Save notes"
  (before and after, and nothing asked for meanwhile is kept), when any form is sent the browser's way (sign out, sign in, a new
  password), and when any of that happens in another tab or window of the browser (BroadcastChannel). After a Save the tabs are
  fetched afresh.
- Not fetched ahead: more than 10 minutes after the page on the screen was opened, by the clock on the wall (so: never as a phone wakes,
  never after a page came back from the browser's own store); while the page is not in view; with Save-Data; on 2g and slow-2g; in
  comment mode; with `?swap=0`; after the first answer that is not a plain page (one failure ends the round).
- The open tab tapped again always asks the server.
- "N new since your last visit" (`src/server/students.ts`): `previous_seen_at` moves only when a page is opened more than 4 hours after
  `last_seen_at`. Opening the page has just moved it if it was due, so what is fetched ahead finds nothing due. Proven with the
  database: a visit due, page opened, round of four: the row the same before and after the round; the same "10 new" on Home from memory;
  a page that sleeps 5 hours and wakes writes nothing, and a finger that lands on a tab and leaves it neither.
- Video: a kept page holds `/api/students/video/<id>`, never a signed address; those (6 h) are made when play is pressed.
- iPhones do not tell a page about Low Data Mode, so there it is not respected (Safari has neither `navigator.connection` nor the
  media query).

When to fetch, finger down to whole page (70 ms of it the finger), phone size, full CPU speed, median of the five moves:
| | no fetching ahead | finger only | after load and finger |
|---|---|---|---|
| 35 ms to the server | 155 ms | 130 | 109 |
| 120 ms to the server | 244 | 161 | 114 |

What it costs:
- Bytes for one round of the four other tabs: 37.7 KB compressed (Home 10.8, Library 10.0, News 8.9, Saved 10.1, Account 8.7).
- Requests: worked out for visits of 12 pages, a student who stays 15 s on a page causes 1.4 extra pages for each page opened (about
  14 KB), 40 s: 2.3 extra (23 KB); 75% and 51% of the taps on a tab are then answered from memory, the rest by the finger.
  Fetching afresh after 30 s instead of 60 would cost half as much again for 11 to 14 points more: not done.
- Server: 2.2 to 7.3 ms of CPU a page, so about 20 ms for a round.
- Phone, CPU slowed 4x: 7 ms of script for a round, no long task, 0.13 MB.
