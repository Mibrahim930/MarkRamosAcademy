# Student pages, next round: progress

Builder's log for the lead. Branch: this worktree's. Lab: a local Postgres on 5545, the site on 4620, and a proxy on 4621 that
adds 35 ms to every request and can answer slowly or wrongly. "Before" is `claude/modest-carson-nybwh6`, built once and kept, on 4622/4623.

## The second tester's findings (on `2d30dc4`)
Each was reproduced first with the tester's own script, then fixed, then run again with that script and with a suite of its own.
1. **Back and Forward lost the place** wherever nothing had been focused by a pointer (an iPhone never focuses a tapped link). The
   focus on the heading set off the site's own "bring what has the focus clear of the header" (Base.astro), which scrolled the page, and
   the wrong place was then written down. The heading now keeps that event to itself, also when the window is left and looked at again.
   Proven: `d3` (public site, reload, another page; both sizes), `d4`, `a13` A and B, `a3` (four histories of 15 steps and back against
   `?swap=0`, now with the scroll: 174 of 174); 16 moves of Back and Forward with the focus refused, keyboard only, after a reload, after
   the public site, both sizes, the same with the swap off. A new page opens at its top with its heading where a full load has it.
   *And the first Tab key* goes to "Skip to content" as after a full load; twelve Tabs in a row are the same, and after a press on the
   heading the keyboard goes on from there, as after a full load.
2. **A session that ended elsewhere** (paused, password changed on another device): the first answer that is not a page, or shows other tabs,
   empties what is kept in every window at once, before the sign-in page is there. It did not before (6 of 8 checks failed). What is
   left: until something is asked, a kept page can still be opened, for up to a minute after it was fetched.
3. **"Stay" after a Back that was overtaken** left the address on another page. A new place is now numbered from where the browser is, and
   when something else is pressed before Back's page is there, the browser first returns to the page that is shown: the history is as if
   Back had not been pressed, as with full loads. `a5`, `a15`; 18 pairs compared with full loads, the same. (Six more, Back twice from a
   script, cannot be compared: there Chromium drops the press after them. In place it counts.)
4. **A page that keeps coming** is waited for, each piece counts: in ten pieces over 12 s it is there after 12.1 s and asked for once
   (was 20.1 and twice); 30 pieces over 18 s too; one that stops half way is given up 8 s after its last piece.
5. **What is fetched ahead writes no visit down**: the request carries `x-fetch-ahead`, and the server (`opensAPage` in
   `src/server/students.ts`, used by `src/middleware.ts`) counts only pages that are opened. Proven with the database, the 4 hours running out while
   a page is open: a finger that lands and slides off and a round after Save write nothing; a tab after 11 minutes' rest and a card
   after 5 hours do, and "new" counts from the visit before. While a student goes on without a rest of 10 minutes no new visit begins, so
   something can stay "new" a little longer, never shorter.
6. **"Leave" on a slow Back**: the post works on until the next page is there (video, Save), and what is typed after "leave" is asked
   about again. **An empty answer to Back** changes nothing: address, page and notes stay, and Back works again. Also: Back overtaken by a link to
   the public site, then Back, leads to the post.

## Job 1: an answer slower than the limit was asked for twice. DONE
- The request that is on its way is kept and its answer used when it comes (`pages.ts`). Given up is only what falls silent for
  `LIMIT_MS`, now 8 s. (Said here before, and not true until the second tester's finding 4: the clock did not start afresh with each
  piece of the page. Now it does.)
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
  comment mode; with `?swap=0`; after the first answer that is not a plain page (one failure ends the round, and empties what is kept).
- The open tab tapped again always asks the server.
- "N new since your last visit" (`src/server/students.ts`): `previous_seen_at` moves only when a page is opened more than 4 hours after
  `last_seen_at`. What is fetched ahead now says so to the server and never moves it (second tester's finding 5; before, it could when the
  4 hours ended while the page was open). The first page opened after a rest of more than 10 minutes is never one that was fetched ahead,
  and that writes the visit.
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

## The tester's findings (on the swap as it was at `ddba4ac`)
Its own scripts were run again against this build, and each finding has a run of its own (phone and laptop size where it matters).
1. **What was pressed last opens.** While the browser loads a page in full, whatever is chosen next is left to it too, which ends the
   load before. Proven for eight kinds of load under way, a tab pressed 150 ms into each: a search, a list chosen in the library,
   signing out, a link to a public page, a card and a tab whose answer was an error, a tab that fell silent for 8 s, Back to another
   document. Each time the tab's page comes and stays, one place more in the history, and Back leads to the page before; a card and
   Back pressed during a search too. The tester's `t6` and `t22 A` pass. *Limit: Safari before 26.2 does not tell a page that the
   browser is going Back to another document; there a tab pressed in that moment can still lose.*
2. Slow answers: Job 1. (Styles are waited for with the page; the limit counts silence, not the whole.)
3. **Back upon Back.** 210 runs (three combinations of Back and Forward, seven spacings from 0 to 420 ms, five answer times from 0 to
   400 ms, pages kept and not) and 28 on a document that is still loading, in 22 of which the event came before the script: address,
   title, lit tab and content agree in every one. The page says which address it answers (`data-address` on `.sa`); if the address
   has moved on when the script starts, the right page is brought in.
4. **A new version that changes only styles** is loaded in full. Two signs: the page carries the time its build was made (`data-build`,
   covers everything), and a style file of the same name with another content. A page that brings a file this document has not at all
   is not a new version. Proven both ways.
5. **A finger that is down as the page changes** opens nothing (tab, Back and a post arriving under it, finger and mouse).
6. **The same tab pressed again** after 2 s asks once more beside the first request, and what comes first is shown: a lost request is
   made good 0.3 s after the second press, a slow answer is not started over. Three quick taps still make one request.
7. **Refusing to leave on Forward** goes back to the place instead of adding one: history as before, Back leads to the library.
8. **Skip to content** on the first page after signing in: no reload, the message stands.

## Job 3: posts, links, Back and Forward in place. DONE
- In place now: every plain link inside the student area to another student page (cards, the move's title, "See all", the two views of
  the library and of Saved, chips, Newer/Older, "Clear search"), Back and Forward.
- Still full loads: the search and the two lists of the library (forms: the box keeps the keyboard and says what it found as a new page;
  not worth the risk now), signing in and out, a new password, links with `#`, `?swap=` or `?review=`, everything outside the area, and
  whatever is not exactly as expected.
- HTML of `.sa` and pixels, 18 pages reached by links and again by Back, against the same page loaded in full: 178 comparisons
  (student, staff, visitor; 390x700 at 3x and 1156x576): no difference, not one pixel, title and meta the same.
- 100 mixed moves (tabs, cards, links, Back, Forward, videos started on the way), one document all the way, nothing wrong on the way:
  | | listeners | nodes | documents | heap |
  |---|---|---|---|---|
  | phone, after 0 / 20 / 100 | 92 / 92 / 92 | 1324 / 1404 / 1408 | 2 / 12 / 12 | 2.09 / 2.58 / 2.67 MB |
  | laptop, after 0 / 20 / 100 | 97 / 97 / 97 | 1335 / 1412 / 1419 | 2 / 11 / 12 | 2.04 / 2.58 / 2.65 MB |
- The fade on a computer (180 ms, links and Back) is kept as it was, now within the document: films of a card, of Back and of Back from far
  down a post, before and after, show the same pictures, the bar gliding from under the header too. Tabs have none, as before.
- **The place on Back was not proven as I had written.** My runs tapped links in a way that gave them the focus, and that hid that the page
  opened at 32 px or 0 when nothing had the focus: see the second tester's finding 1.
- Proven besides, at phone and laptop size (about 270 checks, all pass): ten steps and ten back with a reload in the middle; `#your-notes` and Back from it; title and focus; Enter on a card; a video that plays stops, gives up its file and leaves the page,
  and plays again after Forward; speed, repeating part, Save and notes on a post arrived at in place and on one come back to; unsaved
  notes ask on a tab, a link, Back, Forward, a reload, signing out and closing the tab, in the words there were; typing while Back is on its way;
  404, 503 and a redirect on a card and on Back; comment mode; modifier keys, middle and right click, `target`, `download`; `?swap=0/1`; no
  JavaScript; no storage; reduced motion; a session renewed while signing out does not come back; the site built and started anew under an
  open page (first tab in full, the next in place).
- As an older Safari would run it (no Navigation API, in Chromium): the same checks pass but one, see finding 1. After the browser's own
  question about unsaved notes was answered "stay", the next page is loaded in full there.

### Finger down to whole page, before and after
Median of five, 35 ms added to the server, the finger's own 70 ms included (Back: from the press of Back, no finger). "Whole": parsed to
its end, in its place, painted. "Before" is the preview's build: tabs in place without fetching ahead, cards and Back loaded in full.
| ms, before > after | phone | phone, CPU 4x | laptop | laptop, CPU 4x |
|---|---|---|---|---|
| Home to Library | 158 > 115 | 244 > 173 | 137 > 88 | 212 > 157 |
| Library to News | 143 > 107 | 201 > 151 | 134 > 86 | 180 > 142 |
| News to Saved | 146 > 111 | 201 > 156 | 135 > 86 | 194 > 144 |
| Saved to Account | 151 > 111 | 195 > 137 | 133 > 84 | 182 > 131 |
| Account to Home | 158 > 112 | 240 > 155 | 136 > 87 | 205 > 157 |
| Library, a card to its post | 171 > 147 | 329 > 206 | 175 > 114 | 355 > 227 |
| Home, a card to its post | 178 > 145 | 335 > 182 | 175 > 114 | 339 > 212 |
| Back from a post to the Library | 69 > 12 | 204 > 60 | 89 > 38 | 230 > 110 |
| Back from a post to Home | 78 > 15 | 192 > 57 | 91 > 50 | 210 > 133 |

On the laptop the fade of a card and of Back begins there and takes its 180 ms, as before. Chrome's own slow presets, first visit to each tab
(finger to page): "3G" 4.2 and 2.2 s without all this, 0.1 s with it; "Slow 4G" 1.2 and 0.7 s, 0.1 s with it.

## Not done, not proven
- Nothing was seen on a real iPhone, in Safari or with VoiceOver; only Chromium is here. The code that runs when a browser brings a page back
  from its own store (`pageshow`) has not run: Chromium never kept one.
- A post is not fetched ahead: a finger that lands on a card may only be about to scroll. Its page is asked for as the finger lifts
  (a mouse: as the button goes down). Asking as the finger lands would save about 40 ms more on a card and cost a page (10 KB) for many a scroll.
- The very first post a phone ever opens brings its stylesheet with it, one more trip to the server (about 45 ms); from then on the browser has it.
- After Back to a page left more than a minute ago the server is asked, and the old page stands until it answers (as before, but shorter).
- That the lens never stops while a page is put in was not filmed with the CPU slowed 6x.
- The page's build time is read from the built file. If a host ever sets all files to one date, a new version shows by its scripts and style files alone.
