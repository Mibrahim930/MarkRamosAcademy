# Start here (updated 2026-12-31)

This is the newest handoff. Read it first, then `docs/HANDOFF-POLISH.md` section 0 ("How the owner
works" still applies) and `docs/HANDOFF.md` for background. Where they disagree with this file, this
file wins. `docs/LAUNCH.md` is the launch-day checklist.

## 2026-12-31, 07:06 UTC: everything went live

His words: "push everything to the live site".
- `main` was fast-forwarded from `498266c` to `752156d` (the preview branch; nothing was on `main` that the branch
  lacked), and `web` is pinned to `main` `752156d`. To go back: pin `web` to `498266c`, which knows none of the
  new tables and leaves them alone.
- Checked on live after the build: health `"database":"ok"`; every public page 200; `/students/` and `/admin/`
  send to their sign-in pages; a wrong student sign-in answers 401 (so the student tables were made);
  `/api/slots/` lists classes; the page cache answers; `robots.txt` still disallows everything.
- NOT seen: the signed-in staff and student pages on live (nobody typed a password there).
- Live starts EMPTY: no students, posts or shop items (those are in the database of the preview).
- Video storage for live, 07:11 UTC, on his word "Set it up": a second bucket, **`LiveVideos`** (region `iad`,
  id `4216a7dd-1c6e-478b-89d4-6e49580ab4a2`), apart from the preview bucket `PreviewVideos`. `web` has
  `VIDEO_BUCKET`, `_ENDPOINT`, `_ACCESS_KEY_ID`, `_SECRET_ACCESS_KEY` and `_REGION` as references to it, so no key
  was copied. `web` restarted healthy. NOT tested: an upload on live (it needs the staff password); the site sets
  the CORS rule of the bucket itself at the first upload.
- That restart built `main` at `227d78a` (this file only differs from `752156d`), so `web` may now follow `main`
  again and not a pinned commit: look at the source of `web` before trusting that a push deploys nothing.
- `.github/workflows/uptime.yml` is on `main` now and runs every half hour.
- `EMAIL_TEST_RECIPIENT` on `web`: he was asked to check it is not the address of Mark Ramos. Nothing new emails Mark.
- Still open before real students are added: the boxes under "The student area" in `docs/LAUNCH.md`, and backups
  for `Postgres-live`.

## 2026-12-31: the live site has its own Railway database, and is back

His words: "Set it up", then "I added it, point live at Postgres-live".
- A second Postgres service, **`Postgres-live`** (Postgres 18, id `b6ce0e4a-f1d7-4e03-ad7f-9de732e08452`), was made in
  the Railway project. `web` has `DATABASE_URL = ${{Postgres-live.DATABASE_URL}}`. The preview still uses the
  service named `Postgres`. Never point both sites at one database: they would share bookings and the job table.
- The address of the old, outside database is kept on `web` as **`OLD_DATABASE_URL`** (he pasted it in; nobody
  else can read it). Nothing uses it. Whatever was in that database (trial bookings, staff changes to the
  timetable, closed days, the announcement bar) was NOT copied: it started empty. To copy it, that provider has
  to let connections in again first.
- Checked after the switch, 07:02 UTC: `/api/health/?strict=1` on live says `"database":"ok"`; home, schedule,
  free-week, the staff sign-in and `/api/slots/` answer 200. `web` is still pinned to `main` `498266c`.
- Still his to do: turn on backups for `Postgres-live`, and look at `/admin/` on live (the timetable there is the
  built-in one again). The section below is kept for the record; it is over.
- A go-live review of the preview at `2a6af87` on this day said: the code is ready; before live is pinned to it,
  he should know that nothing posted on the preview comes along (separate databases), live has no `VIDEO_BUCKET*`
  settings so it cannot take videos, merging to `main` switches on the uptime workflow, and the open boxes under
  "The student area" in `docs/LAUNCH.md` come before real students are added.

## Over since 2026-12-31 (was URGENT), found 2026-12-28 about 04:50 UTC: the LIVE site cannot reach its database

`https://web-production-9284c9e4.up.railway.app/api/health/` answers `{"ok":false,"database":"unreachable"}`.
The log of `web` says, on every query since about 23:00 UTC on 12-27: **"Your account or project has
exceeded the quota. Upgrade your plan to increase limits."** That is the wording of a hosted database
provider (it reads like Neon's), not of Railway's Postgres. Public pages still open (the timetable is
built in); booking, the staff pages, reminders and the daily digest do not work until it is back.
- **Nothing done in this session caused it**: `web` has not been deployed since 12-25, and it started
  hours before the branch clean-up and the deleting of `web-interactive`. Nothing was changed to fix it.
- **It settles open question 2**: the live site's `DATABASE_URL` is NOT the project's Railway Postgres, so
  live and preview do not share a database. The preview's is fine.
- **Only he can fix it**: sign in to that database provider (the address is the `DATABASE_URL` of `web` in
  Railway), see which limit was reached, and raise the plan or wait for the limit to reset. A guess, not
  checked: the site's scheduler asks the database something every five minutes, which keeps a
  sleep-when-idle database awake all month. He was told on 12-28. Ask him first thing whether it is back.

## 2026-12-31: do not pin a service back past "several videos in one post"

A post can now have several clips. The first is still `student_posts.video_id`; the ones after it are in a new
table, `student_post_clips`. **Once a post with further clips exists on a database, never pin the service that
uses it to a commit from before this feature** (the last one without it is `b881986`). The older clean-up does not
know that table: when anyone opens the staff posts page it takes further clips older than a day for uploads that
nobody posted, and **deletes their video files**. They cannot be got back.
- If a rollback cannot be avoided: roll back to a commit that has `src/lib/postClips.ts`, or fix forward.
- To see whether a database has such posts: `select count(*) from student_post_clips;` (no such table, or 0: safe).
- Live and preview use separate databases (see the section above), so each is judged by its own.

## 2026-12-28: what breaks under a crowd, measured, and what was done about it

His questions: "What are the biggest signs that this whole website was vibe coded? What are issues we can
run into when it's live and 1000 people visit the site at once?" Then "Yes" to a real load test of the
preview, "so from your findings what do we need to implement", and **"go through them all in the order
you recommend"**. The list he was given, and where each stands:

| # | What | State |
|---|---|---|
| 1 | The live database back, on a plan that does not run out | **Waiting on him** (the section above) |
| 2 | Told when the live site is down | Built: `.github/workflows/uptime.yml`. **Inert until it is on `main`**: GitHub runs timers from the default branch only. Needs his word to put that one file on `main` (no deploy follows: `web` is pinned). It opens one issue, assigned to the owner, and closes it when the site is back. Never run for real. The day it reaches `main` it opens an issue at once if the database is still down. |
| 3 | Database backups, one restore tried | **Waiting on him**: a plan that has them, at whichever provider the live database is with. |
| 4 | Bot check on the booking form | The code is there (Turnstile); **waiting on him** for the two free Cloudflare keys, set as `TURNSTILE_SITE_KEY` and `TURNSTILE_SECRET_KEY`. Without it about 50 fake bookings close booking for a day (`SITE_BOOKING_LIMIT`). |
| 5 | Real email to customers | **Waiting on him or Mark**: a sending domain verified at Resend, `EMAIL_FROM`, and `EMAIL_TEST_RECIPIENT` taken off `web`. |
| 6 | Public pages kept for half a minute | **Done, on the preview at `7b18180`**: `src/server/pageCache.ts`, used by `src/middleware.ts`. Numbers below. |
| 7 | A caching service in front (Cloudflare) | Not started: needs his account and goes with the domain move in `docs/LAUNCH.md`. |
| 8 | Is the memory a leak? | **Checked: no.** Locally with forced collection, 75,000 home pages left the heap at 21 MB. The 2.4 GB seen on Railway is Node keeping what it was given. Only page rendering was covered, without a database. |
| 9 | The cap of 50 bookings a day | His decision; not asked yet as a choice. |
| 10 | Limits that survive a restart or a second server | Left out on purpose: not worth it at this size. |

**The page cache (6).** A public page asked for with GET, no cookie and no query is made once in 30 s
and handed to everyone who asks meanwhile; requests that arrive while it is being made wait for that one.
Never the staff area, the student area, a booking or an API; never with a cookie (the menu says "Students"
to whoever is signed in; comment mode has one) or a query (`?intro=0`, `?review=`, `?lineage=teaser`). A
save by signed-in staff empties it. An answer says `x-page-cache: hit` or `miss`. Not in `astro dev`.
A public page that ever answers two cookie-less visitors differently must send `Cache-Control: private`.
What a visitor could notice: "Today" and a class past its cut-off are up to 30 s old (booking checks again
on the server); if the first read of the timetable after a deploy takes over 2 s, the built-in timetable
stands for 30 s. Two reviewers (security; a gate) read it: nothing critical or high, their lists fixed.

**The numbers** (home page of the preview, from his PC, one address, pages only, no pictures or video):

| | before (`75b26fb`) | after (`7b18180`) |
|---|---|---|
| 50 at a time | 142 a second, half within 0.34 s | 537 a second, half within 0.09 s |
| 200 at a time | 145 a second, half within 1.0 s | 633 a second, half within 0.24 s |
| 500 at a time | 82 a second, half within 5.7 s | 708 a second, half within 0.30 s |
| 1000 at a time | 55 of 3,057 failed, half within 3.4 s, slowest 5% 33 s | none of 13,401 failed, half within 0.37 s, slowest 5% 11 s |
| 1000 in one instant | half within 17.6 s | half within 2.5 s (2.4 s of that is the PC opening 1000 connections) |

After the change the PC and its line were likely the limit (about 15 MB a second came down), so the
real ceiling is higher than the right-hand column. The script was in the session's scratch folder
(`mra-load.mjs`: plain Node, GET only, "burst N" and "steady C SECONDS") and is gone with it. The
booking lookup `/api/slots/` answers 429 after about 30 requests from one address, so one PC cannot load it.

**Signs he was given of how the site was built**, for what they are worth to the next session: nobody
watches it (the outage above); launch basics open (items 3 to 5, the report-only security policy, the
`railway.app` address); 142 commits in under three weeks on `main`; more handoff than tests, and no test
touches a database; one file of 2,935 lines (`ChatWidget.astro`); live components in a folder called
`examples`; comment mode still deployed; everything hand-built. Clean-up offered and NOT done, each for
a reason: comment mode is his tool for leaving notes (ask first); enforcing the security policy would
break the inline scripts; the `SHOW_THEME_SWITCHER` variable is harmless and removing it redeploys `web`.

## 2026-12-27, later, from his Windows PC: the shop in the student section

His words: "My goal is to add a shop section to the website in the student section, where students can
order any merch and clothing mra sells." Asked three things, he chose the recommended one each time:
**"Order now, pay at the gym"** (nothing is paid on the site), **"Staff add items in the admin"**,
**"Staff orders page"** (no email). An earlier handoff had left a shop and payments out on purpose; this
is his later word and wins.

**What is built** (the lead built it in this session, no agents; reviewers and a gate after):
- **Students:** `/students/shop/` (the items, two across on a phone), `/students/shop/<id>/` (photo,
  price, size and "How many", "Add to order"), `/students/shop/order/` ("Your order": what is gathered,
  a note for the coach, "Send order", and under it "Your orders" with where each stands and "Cancel
  order" while it is new). No script on any of them: links and forms, so the in-place page change
  needs nothing new. The band says "Shop" / "Your order" and all three mark the Shop tab.
- **The way in is a tab, "Shop"**, between News and Saved (his word after seeing the first version,
  which had a section at the foot of Home: **"make it a tab"**; that section is gone). The bar now has
  six tabs for a student and four for staff or a visitor looking around. On a 375 px phone a tab is
  55 px wide and its word 12.2 px (it was 15 px with five): the size follows from the bar's own sum.
  From 40rem the tabs are 7rem and 8rem wide as before where the row has the room, and share it where
  six do not fit (windows of about 640 to 700 px and 768 to 840 px); five look as they did. Seen by the
  lead in Chromium at 375, 700, 800 and 1156 px wide, with the lens on Shop after a tap. Under 290 px
  wide (a phone zoomed in very far) six tabs in one row are under 44 px each: the rows of three start
  at 244 px as before, in three files, and were left alone.
- **Staff:** two new tabs. "Shop items" (`/admin/shop-items/`): name, price in dollars, sizes with
  commas, description, photo, "Sold out right now" per size, Hide/Show, "Delete for good" (only once
  hidden). "Shop orders" (`/admin/shop/`): To get ready, Ready, and done in the last 30 days;
  "Ready for pickup", "Picked up and paid", "Not ready after all", "Cancel order". **The site tells
  the student nothing**: they see "Ready to pick up" on their order page, and the staff page says to
  tell them in class.
- **There is no email to the owner for a new order.** It was built on 2026-12-28 at his word ("add an
  email to Mark for each new order"), held when he said **"dont send anything to mark ramos email
  yet"**, backed up on a branch of its own, and that branch was deleted the same day when he had every
  branch but two removed ("Delete both"). Nothing was ever sent to anyone. So an order still waits
  until somebody opens "Shop orders". If he asks for the email again it is built anew: an owner alert
  (`sendOwnerAlert` in `email.ts`) sent once per order from `order.astro` after `placeOrder`, with who,
  what, the total and the note; and before it goes near `web`, find out whose address
  `EMAIL_TEST_RECIPIENT` is there, and offer a switch that keeps it off until he turns it on.
- **Rules** (`src/lib/shop.ts`, all tested in `test/shop.test.ts`): up to 5 of one thing in one size,
  20 different things in an order, 5 orders waiting per student and 10 sent in a day (cancelled ones
  counted), a note of 300 characters, prices up to $1,000 kept in cents. An order keeps each thing's name and price as they were that day. Removing a
  student removes their orders (the privacy page says so).
- **Database** (`[shop]` at the end of `db.ts`): `shop_items`, `shop_cart_lines`, `shop_orders`,
  `shop_order_lines`. Only `create ... if not exists`; nothing that is there is changed. Older code
  runs against a database that has them.
- **Photos** are small JPEGs (80 KB at most) made in the staff's browser and kept in the item's row,
  the way a video's still is; served at `/api/students/shop-photo/<id>?v=<n>` to signed-in students
  and staff only. No bucket is needed, so the shop works on `web` too once published.
- **The privacy page** has a new line in the student section (what is kept of an order; no payment
  details) and "its shop orders" in the sentence on removing an account. For him and Mark to read.

**On the preview at `7b18180`** (the shop went up as `4aaf163` on 2026-12-27, the tab as `75b26fb` and the page cache as `7b18180` on 12-28, each from his Windows PC after the GitHub check passed on Linux;
`f3dbbc5` is the one to pin again to undo it, and the four tables then stay behind and harm nothing).
The tables were made on the preview's Postgres 18 at the first request (its index space grew by the
seven new indexes; health answers ok). Nobody has signed in there since: he has the staff password,
so the shop is empty until he or Mark adds an item at `/admin/shop-items/`. Two reviewers (code,
security) and a gate read it before it went: no critical or high finding; a limit of 10 orders a day,
NUL characters, the way in for a student with an order when every item is hidden, and a form sent
twice were fixed from their lists.

**How far it is tested.** 473 tests (27 new) and the type check pass on Windows. Every database
function was run against a local Postgres (sold out while gathered, a form sent twice makes one order,
limits, each status move, cancel, a removed student). The lead clicked through all of it in Chromium
at 375x812 and 1156x576: add an item with a photo as staff, order as a student, mark it ready, see it
on the student's page. **Nothing in Safari or on a phone; no VoiceOver; no independent tester.**

**Open with him.** Sales tax (New Jersey does not tax clothing, but patches, bags and
gear are taxed: the site shows the price staff type and says nothing of tax); who keeps the shop
current. The local way to run it on his PC: Docker has a Postgres image
(`public.ecr.aws/supabase/postgres`), a container on port 55446 with a database `mra` worked; the
settings and a seed script were in the session's scratch folder and are gone.

## Start here: where everything stands (2026-12-27, about 07:00 UTC)

He asked: "update the handoff when you are done". This section is the whole picture; the sections
under it are the same days told in order, kept for their detail and his exact words.

**Branch and sites.** Working branch `claude/modest-carson-nybwh6`, pushed. The preview
(`web-preview`) is pinned to it at `8e9d9c1` (443 tests pass; type
check and build clean). The
live site is untouched: `main` at `414c3b0`, no student section there (`/students/` answers 404).
Nothing goes live without "publish it" from him.

All four builders have sent their closing reports; no agent is running.

**The preview's settings changed:** the student sign-in is ON (`STUDENT_AREA_OPEN=false`), at his
word "add the login for the student section". A session from this side cannot sign in there (no
staff password, no student account), so everything signed-in is tested locally; see "The lab" below.

**What the student section has now, beyond the build of 12-25** (each asked for in his words):
1. Pages change in place for the tabs, links, Back and Forward; other tabs fetched ahead and kept a
   minute ("take on the next steps"). His iPhone: "Feels better", later "Feels good".
2. "Student Login" in the top menu from 1024 px and in the phone menu ("Add the student login");
   it reads "Students" for someone signed in.
3. The page's own switches (`.sa-tabs`) look like the glass tab bar, with the red line and a lens
   that slides ("Looks good", then "add the red line and the sliding lens", "Feels good").
4. Pick up where you left off: table `student_progress`, "Continue watching" on Home, a watched
   tick, "New" until opened, "N new in the library" / "N new announcements" as links.
5. Notes with times ("Add time 0:12", "Go to" buttons, time links on Saved, `?t=`).
6. Search that knows other names and slips: `src/data/searchNames.ts` (150 groups),
   `docs/SEARCH-NAMES.md` for Mark to check (33 marked unsure), "Did you mean".
7. Signing in: 90 days from the last visit; the academy's number on the sign-in page; a paused
   student told so; common and name-based passwords refused; set-up links that say what happened.
8. Staff side: a save refused when the post or student changed meanwhile ("Save mine anyway");
   uploads tied to the browser that sent them; deleted posts kept 7 days with Restore; Promote,
   "Promote several" for belt day, promotion history; search in the staff list; typed text kept if
   a tab closes; siblings by `parent+sam@gmail.com` (his choice, "Go with yours").
9. Class videos say "Class" on their cards; the section keeps its name "Move of the day" (his choice).

**How 4 to 9 came about.** "Check on the full student section and see what is missing, have Opus
agents look into similar products for inspiration first then examine our current product": the
review is in `docs/audit/student-review-2026-12-27/` (`0-summary.md` first). He chose "The three
additions" (4, 5, 6), "then fixes for all" (section A of the review: 7, 8, 9). Then "run the tester
first": two independent Opus testers went over all of it at `8608dca`; their findings were fixed by
the four builders and are in `d7f4b69`. The builders' own accounts, with every decision and proof:
`PROGRESS-RESUME.md`, `PROGRESS-SEARCH.md`, `PROGRESS-FIX-ACCOUNTS.md`, `PROGRESS-FIX-STAFF.md`,
and `PROGRESS.md` (the in-place page changes) at the repo root.

**How far it is tested.** Three rounds of builder and independent tester today, all in Chromium at
390x700 with touch and 1156x576, against a local database and a local folder for videos. **The
fixes for the last testers' findings (the merges after `bf7d298`) have only their builders' proof.**
Nothing at all in Safari, on a real iPhone or Android phone, with VoiceOver, or against the real
video bucket. His own iPhone answers are the only real-device evidence, and they cover items 1 to 6
as they stood before the last two rounds of fixes. On the finished build `8e9d9c1` he said **"Feels good"** (2026-12-27).

**Open with him (ask; do not decide).** The first four were put to him as a numbered list on
2026-12-27 after his "Feels good" on `8e9d9c1`, and he said: **"Add these to the handoff and update
it"**. He has answered none of them yet; bring them up again when he next asks what is left.
1. **One real class clip** from the phone that will be used for filming, posted on the preview at
   `/admin/student-posts/`, and how it plays for him on mobile data. Videos play as the full uploaded
   file (a 91 MB test clip stuttered on a slow line); smaller copies are NOT built. His choice was
   "Go with yours": measure a real clip first, build the smaller copies only if it stutters. The
   lead cannot sign in on the preview, so only he or Mark can do this.
2. **Whether `web` and `web-preview` share one `DATABASE_URL`** in Railway. Must be answered before
   anything goes live: the site's clean-up removes deleted posts and abandoned uploads from whatever
   database it is given, and the preview's TEST posts would show on the live site if they share one.
   Railway gives this session variable names only, so he has to look (Railway, each service,
   Variables).
3. **To read, with Mark:** the student section of the privacy page (`/privacy/`, "The student
   area"), which changed in every round on 12-27 (what is recorded of watching, "which posts a
   student has seen", 90 days signed in, promotions kept with their dates, deleted posts and the 6
   hours); and `docs/SEARCH-NAMES.md`, the 150 groups of move names the search treats as the same,
   33 marked unsure, "Meia nove" and "De quatro" marked as crude slang for him to keep or drop.
4. **Answered 2026-12-27, from his Windows PC: "Build both", then "Put it on preview".** In `f3dbbc5`,
   which the preview runs (the GitHub check passed on Linux first). He has not yet said how it feels:
   - A video address works for **1 hour** (was 6): `PLAYBACK_TTL_SECONDS` in `media.mjs`; the staff
     page and the privacy page say "1 hour" through `PLAYS_ON_WORDS` (`studentPosts.ts`). A student
     who leaves a video paused for longer gets the "Reload the page" message. The privacy page's
     sentence changed again: one more thing for him and Mark to read.
   - Under 48rem wide "Sign out" is gone from the band and is the last thing on the Account page
     (`.ac-out` in `account.astro`, `.sb-way-out` hidden in `StudentBar.astro`); wider screens are
     as they were. Seen by the lead in Chromium at 375x812 and 1156x576 against a local database,
     and the button signs out. Nothing on an iPhone.
   - Two tests that failed only on Windows (line ends in `docs/SEARCH-NAMES.md`, a drive letter in
     the video folder) pass there now; the second went in after the preview was set, in a
     tests-only commit that needs no new build.

Also open, not on that list:
- He said "I dont see tit" of the additions once and never said which; later answers were "Feels
  good". If it comes up: staff looking around have no place, ticks, notes or "Add time"; he needs a
  student account (`/admin/students/`, "Send set-up link").
- Children's half belts and black belt past 4 degrees are not in the belt list; Mark's call (what
  adding them takes is in `PROGRESS-FIX-STAFF.md`).
- Leftovers at 200% text on a narrow phone: the pinned announcement's title on Home breaks a word,
  one button on a post runs past the edge.
- Kept from before: he chose "Keep the gap" (a kept page can open for up to a minute after a
  session ends elsewhere); the Competition section is empty on the preview until staff post one.

**Before going live** (also in `docs/LAUNCH.md`, "The student area"):
- Database backups, with one restore tried. None exist.
- Confirm the live site and the preview use separate databases. The preview's scheduler now prunes
  deleted posts and abandoned uploads in whatever database it is given.
- Domain first or students first: moving the domain later signs every student out, and a set-up
  text with an `up.railway.app` address looks like a scam.
- `STUDENT_AREA_OPEN` never `true` on `web`.
- The staff password: who holds it, and what happens when a coach leaves.
- A second video bucket in the East for `web`; one real iPhone clip tried on Windows and Android;
  Mark's decision on filming children.
- **Before any rollback** to code older than `14a85d0`: press "Delete now" on every post under
  "Recently deleted" that must not reappear. Older code does not know `deleted_at` and shows them
  to students again (confirmed by a tester).

**Next, if he says nothing else.** The review's list C still has: classes in the phone's calendar,
"Not here in 30 days" for staff, "Played by N students" on a post, a home-screen icon and install
guide, emailed set-up links and password reset (needs email set up), "This week in class", focus of
the week, a name for each coach, one parent sign-in for several children. None is approved. A third
independent tester on `d7f4b69` would close the gap named under "How far it is tested".

**The lab** (gone with the container; rebuild from this). Postgres 16 binaries are in
`/usr/lib/postgresql/16/bin`; a cluster owned by `postgres` under `/var/lib/postgresql/lab/data` on
port 5546 worked (`/tmp` paths are refused to that user). `.env` in the repo root (ignored by git):
`DATABASE_URL`, `SESSION_SECRET`, `ADMIN_PASSWORD`, `VIDEO_DIR`, `SITE_URL`. A seed script that
makes students (`ana@x.test` / `password1`) and about 65 posts with small mp4s was kept in the
session's scratch folder as `seed-main.mjs`; write one again from `src/server/db.ts` if it is gone.
Each agent gets a database and a port of its own. Playwright with Chromium is preinstalled.

**The preview runs `f3dbbc5`** (set 2026-12-27 from his Windows PC; before that `8e9d9c1`, which is the one to
pin again to undo it; a later handoff-only commit does not need a new build). Where this file says
the preview is at `8e9d9c1` further up, that was true until then. **Pushing from his PC:** his secret-scan
hook reads more than the new commits when `git push` is chained with other commands, and then stops at
Amazon's example key in `test/media.test.ts`; `git push` run by itself went through.

**How the day was run** (it suited him): for each piece of work a builder and then an independent
tester, both `model: "opus", effort: "xhigh", isolation: "worktree"`; the tester's report goes back
to the SAME builder (SendMessage to its id resumes it); builders working at once get separate file
lists and are told of each other; the lead merges, runs `npm run check`, puts each finished piece on
the preview with screenshots and says plainly what no tester has seen. Check-ins every 15 to 20
minutes in a few lines. He answers a look with one line ("Looks good", "Feels good") and picks from
short lists ("Go with yours"). **Watch for two builders naming things alike:** two staff cookies
were both called `mra_staff_browser`; the lead renamed one (`mra_staff_known`) and a test guards it.
A mod he asked for ("agent-watch", a band above the message box listing the agents at work) lives
in the session's own mods folder, not in this repository, and goes with the container.

## 2026-12-26, later session: the approved next steps are built and on the preview

He said: "take on the next steps". Working branch **`claude/modest-carson-nybwh6`** (it continues
`claude/dazzling-hopper-wiufwb`); the preview (`web-preview`) is pinned to it (first at `2d30dc4`, now `0e8f5e9`). The live
site is untouched (`main` at `414c3b0`).

**What was built** (one Opus builder at extra-high effort; its numbers are in `PROGRESS.md` at the
repo root, how it works in `docs/STUDENT-DESIGN.md` sections 9 and 10):
- A slow answer is waited for and asked for once (given up only after 8 s of silence; was asked twice).
- Tabs kept in memory: `src/lib/studentPages/pages.ts` (asks and keeps a page for one minute, in the
  document's memory only) and `ahead.ts` (fetches the other tabs 0.3 s after a page opens and as a
  finger lands on a tab). Dropped at every Save, note, sign-in or sign-out, and when the page is put
  aside. Not with Save-Data, on 2g, or more than 10 minutes after the page was opened.
- Posts, links, Back and Forward change the page in place (`swap.ts`, `places.ts`). Still full loads:
  the library's search box and its two lists, sign-in and sign-out, the password form, `#` links.
- The first tester's eight findings on the earlier swap (last press wins, Back upon Back, a
  style-only new version, a finger down as the page changes, the same tab pressed again, Forward
  refused, Skip to content after `?welcome`). `.sa` now carries `data-build` and `data-address`.
- "Start here" in the last half second of a video is refused (`src/lib/studyPlayer.ts`, `4755ef4`),
  at his word: "Fix Start here".

**His iPhone, on this build: "Feels better".** It was put on the preview before its tester had
finished, and he was told so.

**Not done, not proven.** Everything was proven in Chromium only: nothing in Safari, no VoiceOver,
no page restored from the back-forward cache. On Safari before 26.2 a tab pressed just as the browser
goes Back to another document can still lose. iPhones do not tell a page about Low Data Mode. A 12 s
answer is still asked for twice. See the end of `PROGRESS.md`.

**The second tester (on `2d30dc4`) and what was done about it.** Its six findings are fixed by the
same builder and merged; the preview runs **`0e8f5e9`** (270 tests pass). Each is written up in
`PROGRESS.md` under "The second tester's findings":
1. Back and Forward lost the place on the page wherever nothing had been focused by a pointer (the
   focus on the `h1` set off Base.astro's scroll clear of the header). Fixed; the lead reproduced it
   on the preview before (600 became 32 on a phone, 0 on a laptop) and saw 600 kept after.
2. A session ended elsewhere (paused by staff, password changed on another device): the first answer
   that is not a page now empties what is kept, in every window. **Decided by him: "Keep the gap".** Until something is asked of the server, a kept
   page can still be opened for up to a minute (the student's own pages; a video always asks the
   server). Leave it unless he or Mark asks for a paused student to be cut off at once.
3. "Stay" with unsaved notes after an overtaken Back; 4. a page that keeps arriving slowly is waited
   for; 5. a page fetched ahead carries `x-fetch-ahead` and the server writes no visit for it
   (`opensAPage` in `src/server/students.ts`, used by `src/middleware.ts`); 6. two minor ones.

**Not seen by a tester:** these six fixes (only the builder's own runs and the lead's check of
finding 1 and of the tabs, a post and Back on the preview). Still nothing in Safari.
The preview pins in the table further down are out of date: it runs this branch at `0e8f5e9`.

**"Add the student login"** (2026-12-27): "Student Login" is in the menu too (`Header.astro`): a row
in the phone menu, and beside Contact from 1024 px up. Between 768 and 1023 px the row has no room
for it (the Free Week button was pushed off the side), so there the footer link is the way in; he
was told. The footer link stays. On the preview at `e2fec68`.

**"add the login for the student section"** (2026-12-27): the sign-in is back ON on the preview.
`STUDENT_AREA_OPEN` on `web-preview` is now `false` (Railway's tool cannot remove a variable; only
`true` opens the area). `/students/` sends a visitor to the sign-in page. The section further down
that says the sign-in is switched off is out of date. He has the staff password and makes accounts at
`/admin/students/`; this session cannot sign in, so its own checks of the student pages on the
preview stop at the sign-in page from here on (test locally).

**"Can we have all the tabs in the student section be the same as the tab with the liquid glass
look"** (2026-12-27): read as the page's own switches (`.sa-tabs`: the library's Move of the day /
Competition videos, Saved / Your notes, the study player's three speeds) taking the tab bar's light
frosted glass and white lens. CSS only (`students.css` 6); the red line under the word stays the
bar's alone, and the switches do not move a lens as the bar does. He was shown before and after.
His answer: **"Looks good"**. On the preview at `f335b91`.
Then **"add the red line and the sliding lens"**: done in `src/lib/studentPages/switches.ts` (a part
of the content, set up and cleared with it) and `students.css` 6. Seen by the lead on a local copy
at both sizes: the slide runs on across the in-place change of the library's and Saved's views, the
speeds slide, 60 changes leave listeners and nodes flat, without scripts the chosen one still shows
lens and line. No tester has seen it; nothing in Safari. On the preview at `d7a0257`. His iPhone: **"Feels good"**.

**The review of 2026-12-27** ("Check on the full student section and see what is missing, have Opus
agents look into similar products for inspiration first then examine our current product"): done,
nothing built. `docs/audit/student-review-2026-12-27/0-summary.md` is the merged list (faults in
what exists, what must be in place before real students, 19 things worth adding in order, what not
to build); the four agents' reports are beside it. He was given the summary and asked what to build.

**"The three additions", "then fixes for all"** (2026-12-27): the review's C1, C2 and C3 are built by
two Opus builders, merged, and on the preview at `1bac7ea` (324 tests): pick up where you left off
(table `student_progress`, `PROGRESS-RESUME.md`), notes tied to a moment and search that knows other
names and slips (`PROGRESS-SEARCH.md`, `docs/SEARCH-NAMES.md` for Mark to check: 147 groups, 30
marked unsure). An independent tester was started on all three; its findings were not in when this
was written. His iPhone on `1bac7ea`: **"Feels good"**. The privacy page has new words about what is
recorded of watching: he and Mark must read them. After this: fixes for all of the review's
section A (A2, A3, A4 and part of A10 are done by these additions; A5 smaller copies of videos and
A9 siblings on one email are large and need his choices first).

**The fixes round** ("then fixes for all"), started 2026-12-27 about 04:00 UTC: two Opus builders,
one on signing in and accounts (90 days signed in, paused message, common passwords refused, the
set-up text's dead end, the menu word, staff sign-in's return), one on the staff side (a save
refused when the post changed meanwhile, uploads tied to the browser that made them, deleted posts
kept 7 days with Restore, Promote and promotion history, search in the staff list, the form kept
when a tab closes, the second-move warning). On three he said **"Go with yours"** to the lead's
recommendations: (1) videos stuttering on slow lines: no smaller copies built yet; first measure one
real class clip from Mark's phone (he must post one on the preview and say how it plays; the lead
cannot sign in there); (2) siblings on one email: no family accounts; a hint on the staff page that
`parent+sam@gmail.com` works as a sign-in name (the staff builder has it); (3) the library's first
section keeps its name "Move of the day" and class videos get a mark on their cards (not built yet:
do it after the tester on the three additions reports, since it is the same card).

**The fixes round, state at 04:50 UTC on 12-27.** Merged and on the preview at `14a85d0` (380 tests):
the sign-in and account fixes (`PROGRESS-FIX-ACCOUNTS.md`) and the staff-side fixes
(`PROGRESS-FIX-STAFF.md`: `deleted_at`, `version`, `browser_id` columns, table `student_promotions`;
belt day for 20 is 23 taps). Neither has been seen by an independent tester. Still running when this
was written: the two builders of the three additions, each on the tester's findings on `1bac7ea`
(a look at a time in a note wiping the place; one second near the end counting as watched; "New"
and the count disagreeing; search slips of two words, "gi" finding No-Gi, matches inside longer
words; a loop surviving sign-out), plus the class-video mark on cards. The privacy page has new
sentences from all three rounds: he and Mark must read the whole student section again.
**Before publishing:** confirm live and preview do not share a database (the staff builder's
warning: the scheduler's clean-up of deleted posts acts on whatever database it is given), and note
that code older than this does not know `deleted_at` and would show deleted posts again.

**State at 05:25 UTC on 12-27: everything of this day is merged and on the preview at `8608dca`**
(404 tests). No agent is running. On top of what is listed above: the tester's findings on the three
additions are fixed by their builders (search: whole names, slips corrected together, "gi" apart
from No-Gi, 150 name groups with 33 marked for Mark; watching: a look-up by `?t=` or "Go to" stores
nothing, "watched" needs 60 of 100 parts played and the end reached by playing (column `played
bit(100)`; old ticks were cleared), one rule for "New" (unopened, posted in the last 14 days, not
before the account; `NEW_DAYS` in `studentFeed.ts`), Home's band says "4 new in the library" and
"3 new announcements" as links, the place travels in the `x-place` header of the next page's
request, loops and unsaved notes no longer pass to the next student in one browser tab), and class
videos say "Class" on their cards. **None of these fixes, nor the sign-in and staff-side fixes, has
been seen by an independent tester**; nothing in Safari. His answers so far: the three additions on
`1bac7ea` "Feels good"; nothing yet on the fixes. He said "I dont see tit" of the additions once and
has not said which: the likely cause is that he looks around as staff (staff have no place, ticks or
notes); ask. Open with him: one real class clip posted on the preview to judge slow-line playback;
whether `web` and `web-preview` share a `DATABASE_URL`; the privacy page's student section to read
with Mark; `docs/SEARCH-NAMES.md` for Mark; "Sign out" moved to Account on phones (a builder's
suggestion, not built).

**Next.** Ask him how Back feels on his iPhone (scroll the Library, open a post, Back); a third tester on `0e8f5e9` if he wants one before publishing; then
items 5 to 9 of the list in the section below, which still stand. Publishing needs "publish it".

## Paused here on 2026-12-26 (about 02:40 UTC): the goal, where it stands, what comes next

He said: "Pause here and update the handoff to continue the next steps". Nothing is running; the one
builder that was still at work was told to commit and stop. Start from this section.

**The goal, in his words.** "the goal is to build Mark Ramos Academy's website and now we are
building a student portal". The portal's first brief: "add a student login section where students can
go in and see the move of the day, videos from the class, and other announcements."

**What this session did, in his words and his answers.**
1. "Build the bottom tab bar, with Opus 5.6 agents on Extra effort. Add in the library tab and
   separate two sections where you can choose from move of the day and Competition videos." Built,
   tested, on the preview. His iPhone: **"looks good"**. ("Fifth round" below.)
2. "but its very laggy and isn't smooth. Look over all the code we just added and make it all 100x
   better"; what lags: "switching between tabs and just clicking into anything". The servers moved
   to US East at his word; then a speed round. His iPhone: "Still laggy" after the move, **"Feels
   better"** after the first speed build. ("Speed round" below.)
3. The proposal to change pages in place: **"Build the swap"**. The five tabs now change the page
   in place. His iPhone: **"Much better"**.
4. Asked whether to go on to posts and Back without a reload and tabs kept in memory:
   **"Build the next steps"**, and then the pause. So that work is approved and not started.

**Where it stands.**
- Working branch `claude/dazzling-hopper-wiufwb`, pushed. It continues `claude/vibrant-galileo-32whf9`.
  **`main` does not have this file's newer versions**: its copy is the handoff of 12-24, so a session
  that starts from `main` must fetch this branch and read the handoff here first. Beyond what the
  preview runs, the branch holds only handoff and design-document commits.
- **The preview** (`web-preview`) runs `598f7a4` (258 tests pass): the student section with the
  bottom bar, the library's two sections, the speed round, the second tester's four fixes, and the
  five tabs changing the page in place. The **live site is untouched** (`main` at `414c3b0`). Asked
  nothing about publishing this session; it needs "publish it" from him, in words.
- Everything runs in US East since 12-25. One Postgres for live and preview, **no backups**.
- **The in-place tabs have not been seen by an independent tester.** The lead's own runs passed (51
  tab taps at phone size with no document load, the home page after them the same as a fresh one,
  video, search, Back and the off switch working; 15 clicks at laptop size; 12 taps against the
  preview). The builder's own proof was cut short by the pause: what it had and had not done is
  under "The swap, as built" below.
- The second tester's four fixes (`4e1e13f`) have not been re-tested by a tester either.

**Next steps, in this order.**
1. **An independent tester on the swap as it is on the preview**, before anything is built on it
   (resume the tester that knows the area if the session still has it; otherwise a fresh Opus agent
   at extra-high effort in a worktree, told not to fix anything). What to go after: every fallback
   one by one (a redirect, an ended session in the middle of a swap, an error page, a slow answer
   past `LIMIT_MS`, another set of tabs after signing in or out in another browser tab, a new
   version of the site, comment mode); sign-out; a paused student; the staff strip and the "Preview:
   open without signing in" strip after a swap; unsaved notes on every way out (a tab, Back, a
   link, closing the tab); Back and Forward through swapped pages and the place the reader is put
   back at; a video playing when a tab is tapped; fifty swaps round the tabs and then every
   interaction on every page; listeners, nodes and memory staying flat; each page reached by a swap
   against the same page loaded in full, in its HTML and to the pixel, at 390x700 and 1156x576,
   signed in, as a visitor, as staff; `?swap=0` and `?swap=1`; JavaScript off; visits and "N new
   since your last visit" counted as before; and the four second-pass fixes. **One fault is already
   known and not fixed: an answer slower than `LIMIT_MS` is asked for twice** ("Found, not fixed"
   below); fix it first.
2. **Tabs kept in memory** (step 4 of the proposal, approved): the other tabs' pages fetched ahead
   so a tap does not wait for the server. In the trial: 114 ms to 70 ms at full speed, 168 to 140 at
   CPU 4x. The rules already agreed in the proposal: kept in the page's own memory only, so
   `no-store` stays; sign-out is a full load and wipes it; older than a minute is fetched again; a
   redirect or an error falls back to a full load; a visit is written at most once in 4 hours on
   opening a page, so fetching ahead just after a page opens cannot clear "N new", but never fetch
   ahead when a phone wakes after a long rest; video files keep their own check. Decide by
   measurement when to fetch (on load after an idle moment, or as the finger lands) and what it
   costs the server and a phone on mobile data.
3. **Posts and Back without a reload** (step 5, approved): a tap on a card opens its post in place,
   and Back and Forward change the page in place too, the reader put back where they were. This is
   where he still feels a wait ("just clicking into anything"). The risks named in the proposal:
   Back and scroll position, screen-reader focus and titles, a video still playing after a swap,
   listeners piling up; and a post page's own parts (the study player, notes, Save, Newer/Older).
   Unsaved notes must still ask on every way out.
4. One builder for 2 and 3 (they are the same files), then a tester, then the preview, then ask him
   how it feels. **"put it on the preview when it's done"** (said six times): finished, tested,
   reviewed work goes there unasked; putting a build there before its tester had finished was fine
   with him when he was told so plainly.
5. **Still to try on his iPhone** (lists at the end of "Fifth round" and "Speed round"): a tall
   video played to its end and then "Start here"; a double tap on a tab; a note typed, saved, the
   keyboard closed; a fast flick to the end of a page; Safari's own toolbar shrinking and growing
   under the bar; a long press on a tab.
6. **"Im also only seeing 3 options."** Still open from before: signed out he sees Home, Library and
   News only (the bar's three tabs are as wide as five). Ask him which he wants (he signs in on each
   device / the preview shows all five to a visitor / sign-in back on).
7. The Competition section is **empty on the preview**: nobody here can sign in as staff (Railway
   gives variable names only). He can post one at `/admin/student-posts/`.
8. **Before the portal can go live** (see "To go live" and "Not done, told to him" below): he and
   Mark read the privacy page (it still says only "videos from class"; a match also shows opponents
   from other academies); Mark decides on filming children; one real iPhone clip is tried on a
   Windows PC and an Android phone; a second video bucket for the live service, **in the East**
   (the preview's is in San Jose, so pressing play still crosses the country); **database backups**
   (none exist; Railway allows them only on its Pro plan).
9. **Ideas he was offered and did not pick**, in case he asks: a beginner's first-month course, an
   email when something new is posted, events with "I'm coming", check-in with a class count.

**The swap, as built** (`src/lib/studentPages/`, read `swap.ts` first).
- `index.ts` is the one script of the student pages, loaded by `src/layouts/Student.astro`. What
  belongs to the document is set up once (`bar.ts` the tab bar, `pressed.ts`, `swap.ts`,
  `places.ts`); what belongs to the content on screen is set up by `content.ts`, which gives every
  part (`video`, `study`, `find`, `notes`, `save`, `password`, and `aside` for the bar's stepping
  aside) the area and an AbortSignal; aborting it clears the content up. A new part must hang every
  listener, observer, timer and video on that signal.
- `pressed.ts`: a tapped card or link gets `data-held` as the finger lands and keeps it until the
  next page is there (tinted 37 ms after the finger at CPU 4x, was 86).
- `swap.ts`: a tab of the bar asks it to open the page. It fetches the address as the browser
  would (`cache: 'no-store'`, the session's cookie, `redirect: 'manual'`), reads it with DOMParser
  (what is inside `<noscript>` is made harmless first: `hushed` in `rules.ts`), brings in any
  stylesheet the page has and this document has not, in that page's order, and waits for it, then
  in one step replaces what stands in `.sa` before and after the bar, sets the title and address,
  scrolls to the top, focuses the `h1` and sets the content up. **It throws, and the browser loads
  the page in full, whenever anything is not as expected**: `isPage` (status 200, same origin, not
  redirected, HTML), no `#main > .sa` with the bar in it, other tabs than here, a script this
  document does not have (a new version of the site), comment mode, unsaved notes, an answer slower
  than `LIMIT_MS` (4000 ms; it was to be set by measurement and may not have been). Nothing is kept
  of a page that is gone. A second tap on the tab being opened does nothing; another tab aborts
  the first.
- `places.ts`: each place in the history gets a name in `history.state.sa`, and how far down the
  reader was is kept in sessionStorage (`sa-places`). Back and Forward **reload the page in full**
  and put the reader back (a few lines in `Student.astro` do it before the first paint). With
  unsaved notes they ask "Leave this page? Your notes are not saved yet." (new words: the browser
  does not ask there).
- `?swap=0` on any student address turns the swap off for that browser session (sessionStorage
  `sa-swap`), `?swap=1` on again. Use it to compare, and to rule the swap out when something looks
  wrong.
- On a computer the tabs now change without the 180 ms cross-fade as well (links that are not tabs
  keep it). He was told.
- `docs/STUDENT-DESIGN.md` says how pages change (the builder's last commit, `b067c9f`).

**The builder's proof of the swap when it was paused** (its words, not re-checked by a tester):
- Done. Fallbacks: 14 kinds of wrong answer, a slow answer, a session that ended, a paused student,
  comment mode, unsaved notes, modifier keys, `?swap=0/1` and no JavaScript each end as a full load
  does; a card, a search or Back during the wait wins. Visits: written once, and the same "13 new
  since your last visit" with the swap off and on. Over 100 swaps listeners, nodes and documents
  stay flat after the first five and memory rises 0.3 MB (a leak of one read page per round of the
  tabs was found and fixed, `bb78f7d`, which is on the preview). After 50 swaps the behaviour
  scripts, the forms and the tester's cases pass. Only tab pages are reached by a swap; a post is
  always a full load.
- Done once, before the second-pass fixes and the leak fix, **to be repeated**: the HTML in `.sa`
  was the same on every route swapped or loaded; outside the bar the pixels were identical but for
  7 on Home in three phone routes, off by 1 in 255; inside the bar the lens's edge can differ
  slightly.
- Timing, four of six moves, CPU 4x, 35 ms to the server, finger down to the whole page, full load
  against swap: Home to Library 286 to 226 ms, Library to News 327 to 167, News to Saved 250 to
  191, Saved to Account 221 to 193. The swap never showed a half-made page.
- **Not done:** the rest of that table and all of it at full speed; `LIMIT_MS` by measurement (4 s
  is an estimate); the two films, so "the lens never stops" under CPU 6x is unproven; what bringing
  a page's styles in with the fetched page costs a first visit.
- **Found, not fixed:** (1) an answer slower than the limit is asked for twice, once by the swap and
  again by the full load that follows: a 5.2 s answer took 10.4 s. Fix before anything else on a
  slow connection matters: hand the page that is already on its way to the browser, or give up
  sooner. (2) After a swipe back on an iPhone the page just left may show for a blink (read from
  WebKit's source, not seen). (3) With an empty (204) answer the lens still waits up to 10 s, as it
  did before the swap. (4) Focus on the `h1` is untested with VoiceOver.
- Its test tools and data were in the session's scratch folder and `/tmp` (`/tmp/pg-tabbar`,
  `/tmp/videos-tabbar`) and are gone with the container: the next builder writes its own.

**How he has been working.**
- He asks for agents by model and effort: "Opus 5.6 on Extra" is `model: "opus"` with
  `effort: "xhigh"`. Effort cannot be changed on a running agent. A builder that is resumed with a
  reviewer's findings (SendMessage to its id) works better than a new one: it knows the code. A
  new session has no such builder: brief a fresh one from this file and the design doc.
- "continue to coordinate the agents and check on them while you review their work": a check on the
  worktrees every ten minutes or so (commits, `PROGRESS.md`), told to him in a few lines. A builder
  that goes 45 minutes without a commit needs to be told to checkpoint. He asks "what are they
  working on" and "how much do they have left": answer from the worktree, and say when a time is
  only a guess.
- Two builders with separate file lists and one tester between rounds worked well; each agent used
  between 350 and 850 thousand tokens, so more than three at once will reach the usage limit.
- He answers a look with a phone screenshot and one line, and a question with a choice from a short
  list. Take the screenshot as the truth over any reviewer. Asked for a screen recording of the lag
  he said "Not right now".
- He wants checkpoints, check-ins on running agents, and to be able to pause at any point.
- What made the difference to him was always what he could feel on his iPhone within minutes: an
  early build on the preview, said plainly to be untested, beat a finished one an hour later.

## Who you are working for

The user (GitHub `Mibrahim930`) trains at Mark Ramos Academy (Lodi, NJ) and builds the site for the
owner, Mark Ramos. He writes short messages, tests on an iPhone and a laptop whose browser window is
about 1156 x 576 (since 12-23 also on a Windows PC in Chrome, window about 1757 wide), and leaves
notes through comment mode. He wants to SEE a change before it is live.

**Do what he asked and nothing more.** On 2026-12-19 he asked for the phone lineage to "stop
shaking"; it was redesigned instead and he was angry ("why did you change it I didn't tell you to do
that"). A fix keeps the design. If a fix seems to need a visible change, say so and ask first.

## The three places a version of the site runs (Railway project `mark-ramos-academy`, id `89d45b3a-612b-429b-bb69-de4630c376fa`)

| What | Service (id) | Address | Runs |
|---|---|---|---|
| **Live site** (his words: "the live site") | `web` (`47cc2c31-f33f-443b-9fbf-c863fdb20600`) | https://web-production-9284c9e4.up.railway.app | `main`, pinned to `414c3b0` |
| **Preview** (every edit goes here first) | `web-preview` (`65de2342-2799-432c-a4d9-44c966407b64`) | https://web-preview-production-8f752859.up.railway.app | branch `claude/dazzling-hopper-wiufwb`, pinned to `598f7a4` (the student section after its fifth round, the speed round and the in-place tabs, the belt options removed); a video bucket (`PreviewVideos`, still in `sjc`), a staff password since 12-25, no chat key, no email (its `ROUND_PREVIEW` variable no longer does anything) |
| **Belt-rebuild preview** (separate, undecided) | `web-interactive` (`ebb582dc-ccaf-4d7d-a68e-2d4e0dd3da6c`) | https://web-interactive-production.up.railway.app/?intro=untie | branch `claude/hopeful-shannon-5wfuuf`, pinned to `4f6868a` |

Since 2026-12-25 the preview is AHEAD of the live site: it has the student section and no longer has the belt screen options (see below).
**All four services run in US East** (`us-east4-eqdc4a`) since 12-25, moved from `sfo` at his word.
**There is one Postgres service in the project** (`Postgres`, `06ef6e23-33eb-4da9-9d64-ac7ce8d412a5`,
one 5 GB volume), not one each as earlier handoffs said: the live site and the preview both get their
`DATABASE_URL` from it. Its default database holds the student tables and no comment-mode notes, so it
is the preview's; where exactly the live site's tables are (another database in the same server is
the likely answer) has not been checked, because Railway gives variable names only. **It has no
backups and no backup schedule**, and Railway allows them only on its Pro plan (he was told).
**Do the January 1 jobs first if that day has passed** (see "Holidays" below). The real
domain markramosacademy.com is still the old Wix site; nothing is launched there.

### How to deploy (services are pinned; a push deploys nothing)

Use the Railway MCP tool `connect-service-source` with `repo: Mibrahim930/MarkRamosAcademy`, the
branch and the new `commitSha`; it builds at once (30 to 60 seconds). Then curl the site until a
string from the new version appears (some strings are in the linked CSS, not the HTML). Run
`npm run check` (type check, 258 tests, build) before every deploy.

**Rules he has set:**
- Preview first. Go live only when he says so in words ("publish it", "push it to the live site").
  Then: fast-forward `main` to the approved branch, pin `web` to that commit, check the live pages.
- **Never put the belt rebuild on the live site.** "The new animation shouldn't be on the live
  site"; "the preview with the new animation will stay separated because idk if I like it".
- Ask before spending Higgsfield credits (none are needed for anything current).
- He asks for work to be done by "Opus 5.5 agents": the Agent tool with `model: "opus"` and
  `isolation: "worktree"`, a narrow file ownership list each, branches merged by the lead, who
  "coordinates all their tasks and reviews everything". A builder plus an independent reviewer per
  group worked well. Normally two or three at once (six at once has used up the 5-hour usage limit);
  he may ask for six when his limit is about to reset.
  - Agent worktrees start from `main`, not from the working branch: tell each agent to merge the
    branch it should build on first.
  - Launching an agent without `isolation: "worktree"` failed every time in the 2026-12-18 session.

## Branches

**Two branches since 2026-12-28, at his word** ("Save what we have for now that is on preview and isn't
live on one branch, then delete all the other ones other than live one", then "Delete both" for the two
that held work of their own):
- `main`: the live site's code (`web` is pinned to `414c3b0`).
- `claude/modest-carson-nybwh6`: everything that is on the preview and not live (the student section,
  the shop, the Shop tab) and this handoff. `web-preview` is pinned to its `75b26fb`.

**Deleted on GitHub that day.** Fully inside the branch above, so nothing went with them:
`claude/dazzling-hopper-wiufwb` (`ddba4ac`), `claude/vibrant-galileo-32whf9` (`657957d`),
`claude/trusting-cray-yrh8pr` (`498266c`), `claude/live-site-comments` (`1c59e61`); `feat/phase-1-site`
was gone already. **Deleted with work found nowhere else, after he was told what each held:**
- `claude/hopeful-shannon-5wfuuf` (tip `5660ad0`, 19 commits): the belt rebuild (GSAP ring-knot untie).
  The Railway service `web-interactive`, which ran its `4f6868a`, was deleted too, at his word the same day ("delete the web-interactive service on Railway"): the project now has `web`, `web-preview` and `Postgres`. Where this file lists three places a version of the site runs, there are two. Do not offer the belt rebuild again; if he asks for it, say it
  was deleted on his word and would be rebuilt from nothing.
- `hold/shop-order-email` (`f272055`): the email to the owner for each new order (see the shop section
  above). Gone from GitHub and from the branch list on his PC.
A deleted commit may still be found for a while by its number in the git store of his Windows PC
(`C:\Users\ibrah\MarkRamosAcademy`), until git clears it out; do not count on it.

Other sections of this file that name the deleted branches describe how things were.

## What the live site has (newest first)

**2026-12-22 to 12-24** (each part was shown on the preview or asked for, and published on the user's word)
- **Holidays.** Closed December 24 and 25; January 1 is an open mat, time not yet given. Two places,
  both in the code:
  - `builtInClosedDays` in `src/data/schedule.ts` blocks booking on 12-24, 12-25 and 01-01, joined
    with the staff's own list (`withBuiltInClosures` in `closures.ts`). It exists because nobody
    could sign in to `/admin/closed/` in time. Staff see these days there but cannot open them.
  - `holidayUpdates` in `src/data/site.ts` is the text behind the "Holiday Schedule" button.
  - **To do:** put the open mat time in both when Mark gives it; after January 1 empty
    `holidayUpdates` (it does not expire by itself). Past built-in days are ignored; delete them too.
  - Closing the regular January 1 classes was our reading of "Jan 1 Open mat Time TBD"; the user was
    told and published it. December 31 runs as normal.
- **Rounded look is the site's look** (the user's word on 12-23: "make it live"). `src/styles/rounded.css`,
  through `<html data-round>` in `Base.astro`; the `?round` link, cookie and setting are gone. Back,
  Next and Skip intro are rounded too. Belts, the header line and the phone bar stay straight.
  Removing the attribute brings the square look back. We do not know whether Mark has seen it.
- **Lineage is one screen** on phones and computers ("can we make this one page with even spacing"):
  the script moves the heading block into the pinned stage (`data-lxs-one`) and the space left over
  is shared equally above, between and below the three groups.
  - Too short for that: `data-lxs-compact` (smaller type, no scroll hint), then the old layout with
    the heading above the stage (iPhone SE, 320 px phones, a very short PC window).
  - When Safari's bars hide, `--lxs-spare` is set once and the groups ease down (transforms only).
    Nothing is written while the page scrolls. On computers a change of window height re-decides it.
  - The chat button hides on phones while the lineage is up. "Skip the lineage" sits top right.
  - Not confirmed on the user's iPhone since this change: ask how it scrolls.
- **Hero video** `public/video/mra-reel.v4.mp4`: 9.4 s of plain rolling cut from the academy's
  Instagram edit, H.264 level 4.0 with 4 reference frames (v3 used 16; keep it light). It fills the
  full width on every screen; a version set to the right with black on the left was rejected ("why is
  black on the left"). If the browser refuses autoplay (iPhone Low Power Mode) it starts at the first
  tap. It stays a still photo with reduced motion (on Windows: Animation effects off), Save-Data or a
  3G-class link. The footage is a portrait phone clip, so it looks soft on wide screens: a sideways
  clip of 10 to 20 seconds was asked for. New video, new file name (cached for a year).
- Phones: wider program photos on the home page; the Menu button no longer runs off the right edge
  (Safari gave the logo SVG 300 px; its width is now explicit); a smaller chat button that fades
  while scrolling down; no white line above the bottom bar.
- Coach pages without a bio show nothing instead of "TBD".

**2026-12-19 and 12-20**
- **Lineage on touch screens** (`src/components/examples/LineageScroll.astro`), after his iPhone
  recording showed the pinned block wobbling, names overlapping and a flick passing all six people
  in four seconds. Same pinned design. On touch the script runs in "steps": it writes nothing while
  the page scrolls, and a person change flips attributes once. The belt follows the finger through a
  CSS scroll-driven animation (`@supports (animation-timeline: view())`, Safari 26+ and Chrome);
  older phones fill each link by a CSS transition when its person appears. People advance one at a
  time with a 300 ms pause, a touch screen gets a full screen of scrolling per person, and the
  outgoing name fades out before the incoming one fades in (this last part on laptops too). He
  confirmed on his iPhone: "it's not shaking", then "its smooth now".
  - Do not reintroduce per-frame style writes inside the pinned stage on touch, or overflow clipping
    around it: those are what shook.
  - `animation-timeline` must stay in a rule of its own: the CSS minifier folds it into the
    `animation` shorthand and browsers then drop the whole declaration.
  - If the shake returns on an iPhone on iOS 26.0 to 26.3, that is the cause to suspect: Safari
    moved scroll-driven animations off the main thread in 26.4.
- **Link preview cover** is the MRA logo, black on white (`public/og-mra.png`), served from
  `SITE_URL` so it works before and after the domain move. iMessage caches old previews per thread.
- **Coach names**: "Coach Darwin Recalde", "Coach Jonas Inacay" (full names on profiles and
  "Taught by" boxes; class labels stay "Coach Darwin", "Coach Jonas").

**2026-12-19, launch-readiness round** (three perspectives reviewed, then built by Opus agents)
- Theme is `classic` (red, black, white), his choice. The switcher, the other five themes and
  `/examples/` are gone.
- Closed days: staff close a day or a range at `/admin/closed/` (table `closed_dates`); a closed
  day is not bookable anywhere, and a booking made before the day was closed says so on its page.
- `/api/health/` is honest (`ok:false` when the database is down; `?strict=1` answers 503). The
  owner is emailed when a booking email fails. The scheduler starts at server boot.
- Emails reworded (follow-up that is true whether or not they came, sent at 10am the next day;
  "cancel", not "change"; the same what-to-bring list as the booking page; child names; a cancelling
  calendar invite). Exact strings are in `test/emails.test.ts`.
- Accessibility: Escape closes the chat from the page; nothing clips at 320 px; booking steps and
  schedule days are announced; staff sign-in error tied to the field.
- Old Wix addresses redirect (`astro.config.mjs`). All five coaches are in the coaches page's
  structured data.
- Copy: Mark "teaches most of the evening adult classes"; Kat "most of the kids classes"; Judo &
  Wrestling "A gi is needed for Judo, not for wrestling"; site description says "led by", not
  "taught by" (reviewer's change, he has not objected).
- Checks: `npm run typecheck`, `npm test`, `npm run check`, and `.github/workflows/check.yml`.

**2026-12-15 to 12-17** (unchanged since; details in git history)
- His comments of 12-10 and 12-11; the sizing pass; his hero layout; Wrestling added; Saturday
  10 to 11:30am; coaches Christopher Torres and Jonas; Instagram photos for Kids and Competition;
  footer without class times; belt notes on two title stats ("Purple & Brown Belt", "Brown Belt");
  the two program one-liners.

## Student section (built and polished 2026-12-25; on the PREVIEW, not on the live site)

The user: "add a student login section where students can go in and see the move of the day, videos
from the class, and other announcements". His choices: **each student has an account**, **videos are
uploaded to the site**, **the way in is a footer link only** ("Student login", bottom of every page).
He said "Deploy to preview" and, after trying it, "Works on my iPhone". Asked whether to publish it he
said **"Not yet"**: the live site does not have it and needs his word.

Later the same day he asked for a polish round: "have opus 5.6 agents go through the dashboard and
come up with premium and useful features and work together to make this section polished and ready to
go live", up to six agents, the lead orchestrating; then "switch the agents effort to high",
"continuously check on the agents", "give them check points so that at any point we can pause them",
and "review everything and fix anything you would change when they are done". How it was run: three
scouts (student experience, staff workflow, testing and security), four builders on branches
`polish/accounts|posts|home|player` with separate file lists, an independent reviewer per branch whose
findings went back to the builder, two final testers on the merged result (end to end; design, wording
and accessibility), then the lead's own review and fixes. Agents were started with
`model: "opus", effort: "high", isolation: "worktree"`; effort cannot be changed on a running agent
(stop it and start again). Every builder committed checkpoints and kept a PROGRESS.md.

### What students have (`/students/`, `src/pages/students/`, `src/components/students/`)
- Sign in with email and password. A band at the top of every page: the title, Sign out, and five
  links (Home, Library, Announcements, Saved, Account; "News" on phones).
- **Home**: a pinned announcement as one short strip, then the **move of the day** (the one inline
  player; "Latest move" when it is not today's), "Latest in the library" (six newest), the next
  classes (from the timetable and closed days), announcements. Everything but the move of the day is
  a still picture that opens the post's page, so a phone loads no video until play is pressed.
  "N new since your last visit" and "New" marks come from `students.previous_seen_at`.
- **The library** (`/students/library/`): every move of the day and class video in one list, with a
  search and two filters, Position and Program. See "Second round" below.
- **A page per post** (`/students/post/<id>/`) with a study player: Half speed, Quarter speed, Back 5
  seconds, loop a part. **Save**, **Your notes** (private), and a Saved page with both lists.
- The announcements list with search and paging; an account page with the student's **belt** and the
  form to change the password.
- A move or class video **dated ahead is hidden from students everywhere** (pages, lists, counts,
  search, its video file and still) until its day in New Jersey. The rule is `visibleToStudents` in
  `src/lib/studentText.ts`, written once in SQL as `visibleSql` in `src/server/studentFeed.ts`.

### What staff have (`/admin/students/`, `/admin/student-posts/`, one shared staff password)
- **Students**: add one, or paste many (a check screen first); search and filters; edit a name or
  email; pause, resume, remove. **Set-up links are made by a button** ("Send set-up link": Share or
  Copy a ready text; the site sends no email). A link dies when it is used, when the password changes,
  on pause or resume, when the email is corrected, when a new one is made.
- **Posts**: move of the day, class video (needs a video), announcement. The video starts uploading
  when it is chosen; each step is retried by itself; a finished upload that was never posted is
  offered again for a day. **Edit** a post (keep, replace or remove its video). Date a move or class
  video up to 30 days ahead and it goes up on its day; pin an announcement for up to 60 days.
- Staff signed in to `/admin` can open the student area (a line says so, with the way back).

### How it holds together (read before changing it)
- `src/server/students.ts`: accounts, scrypt passwords, the signed session cookie (since 2026-12-27: 90 days
  from its last renewal, renewed when a page is opened and it is over a day old; no limit counted from the last typed
  password), visits. `src/server/auth.ts`: sign-in attempts
  are counted BEFORE the password is checked (8 per email and connection, 60 per connection, 40 per
  email, per 15 minutes). Password checks: 2 at once site-wide with 20 waiting; one connection gets 4
  at once and 16 waiting (`passwordWorkFor`), so a class on the gym's Wi-Fi all get in and one
  connection hammering the sign-in cannot shut others out. Railway overwrites `X-Real-IP`, so the
  address cannot be faked there (checked on the preview).
- `src/server/studentPosts.ts`: what staff write; `postColumns`, `postsWithVideo` and `toPost` are the
  one definition of a post and its video, used by `studentFeed.ts` (lists) and `studentSaves.ts` (one
  post, saves) too. A video is a post's video only when it is finished and not discarded.
- **Videos must never be left in the store without a record.** Deleting removes the stored file first
  and keeps the post if the store refuses. A discarded upload keeps its row (`discarded_at`) for a day,
  because a file can land late; the clean-up (`pruneUnusedVideos`) runs when staff open the posts page.
  A press of Post never sends the form without the video that was chosen.
- `src/server/media.mjs`: the bucket (signed PUT from the browser, signed GET for playback, the
  cross-origin rule set by the site itself) or a folder locally. Unchanged in the polish round.
- `src/server/db.ts`: later columns go in the three marked blocks with `add column if not exists`. The
  unique index on `student_posts.video_id` is preceded by a statement that clears a duplicate, so the
  schema can never fail on old data (that would take the bookings and timetable with it).
- The privacy page has a section "The student area" and corrected sentences. **He and Mark have not
  read the wording.** It makes no claim about parents' permission for filming.

### Second round, 2026-12-25: one library, belts, notes
His words: "I feel like the moves and videos section is the samething. go through other student
portals and think of ideas we can really add useful features". I read the member features of five
jiu-jitsu academy products (BJJLink, Gradr, BJJ-US, MatGoat, Gymdesk) and gave him seven ideas; he
answered **"Build your top three"**, then "use as many agents as you need to help you" (I built it and
had two Opus agents at high effort review it independently: one the code, one by hand in a browser).
- **One library.** A post keeps its kind (`move`, `class`), which only decides whether it is the move
  of the day on the home page. Both are listed together and sorted by two labels staff choose on the
  post form: `position` (what it teaches) and `program` (who it is for), both optional, never on an
  announcement. The lists of labels are in `src/lib/library.ts`; the programs come from
  `src/data/programs.ts` under short names. `/students/moves/` and `/students/videos/` redirect.
  The Newer and Older links on a post's page run through the whole library.
- **Belts.** `students.belt`, `stripes`, `promoted_on`, set on the student's Edit form on
  `/admin/students/` (`src/lib/belts.ts`: nine belts, the children's colours included, 0 to 4
  stripes). The student sees it drawn under the greeting on the home page and on the account page.
  There is no history, only the last promotion. One account holds one belt: a family that shares an
  account has one belt on it (told to him).
- **Notes.** `student_notes`, one per student and post, up to 2000 characters, saved by
  `/api/students/note`. Only that student is ever shown them: no staff page reads the table. An
  empty note removes it. Listed under "Your notes" on the Saved page (`?show=notes`).
- The four ideas he did not pick, in case he asks: a beginner's first-month course with "watched"
  ticks; an email when something new is posted; events with "I'm coming"; check-in and a class
  count since the last stripe (needs coaches to confirm attendance at every class: Mark's call).
  Left out on purpose: payments and a shop, chat between students, a round timer, a glossary.
- The reviews found no privacy or database fault. They did find the notes box drawn without a
  border (a `textarea` inside `.field` had no style outside the staff pages; `global.css` has it
  now), and the smaller things listed in the two commits after the feature commit.
- On the preview: ten posts titled "TEST · ..." with positions and programs (their videos are clips
  cut from the academy's own public reel), and one student: the owner's own account (white belt, one
  stripe), which he asked for. The earlier "Test Student" was removed at his word. Belts and notes
  need a signed-in student: the no-sign-in visitor sees neither.
- Something to ask Mark: a move **of the day** means a coach posts daily. Two of the five products
  use a weekly focus instead.

### Third round, 2026-12-25: the look ("premium polish")
His words: "go through it with the goal of making it look as premium and as polished as possible, almost
as if this was an Apple or Google product." It changed how the student area looks and feels, not what
it does. Run with Opus agents at high effort: a design lead (audit, the visual system, the band, the
cards and the home page), then three builders from the lead's commit (library/saved/account/sign-in;
the post page with the study player, notes and Save; the two staff pages), then a design critic and a
regression tester on the merged result, then one fixer for the critic's list.
- **The system is written down in `docs/STUDENT-DESIGN.md`. Read it before changing a student page.**
  In short: a light grey page, white surfaces, hairlines, one black band, one red; Anton capitals for
  titles only; controls 48 px high and still native.
- Every student page is wrapped in `src/layouts/Student.astro`, which puts it inside `<div class="sa">`
  and loads `src/styles/students.css`. That stylesheet is scoped under `.sa` and is not in a cascade
  layer, so it beats Tailwind utilities on the same element (the trap is explained in the design doc).
- **The public site was not to change, and did not**: 14 pictures of 7 public pages at phone and
  desktop size were byte-identical before and after. Nothing in `global.css`, `Base.astro`,
  `Admin.astro`, `src/server`, `src/lib` or the tests was edited for the look.
- The staff pages keep the plain staff style of the other tabs, only tidier.
- Small things that came with it: a "Normal" speed button beside Half and Quarter; one large play mark
  on every video until play is pressed; a still of the chosen clip beside a staff upload; a short
  cross-fade between student pages in browsers that can (only with scripting on and motion allowed).
- Shown to him on the preview (commit `dd22037`) with before-and-after pictures; his answer to "How does
  the new look feel on your iPhone?" was **"Looks good"**. That is his word on the look, not on
  publishing: the live site still needs "publish it" from him.
- Left as it was on purpose, his call: the phone link says "News" where the page says "Announcements";
  the three "see all" links are worded three ways ("The whole library", "Full schedule",
  "All announcements").

### Fourth round, 2026-12-25: the glass tab bar
His words: "can we work on the tab at the top, give this task to Opus 5.6 on Extra. I want it to be
like the liquid glass tabs and more interactive". "The tab at the top" is the row of links in the
student band (Home, Library, News on phones / Announcements on desktop, Saved, Account). One Opus
builder at extra-high effort, then a design-and-motion critic and an input tester, both the same.

**What is on the preview (`b3234b1`).**
- Code: `src/components/students/StudentNav.astro` (markup, style and the script),
  `StudentBar.astro`, `src/lib/tabLens.ts` with `test/tabLens.test.ts` (the lens's springs and
  poses, pure and tested), the nav and motion parts of `src/styles/students.css`.
  `docs/STUDENT-DESIGN.md` describes it.
- One glass capsule holds the tabs. **At rest it sits wholly inside the black band**, as its last
  row. While the page scrolls it pins 8 px under the site header.
- **The glass takes its tone from what is behind it**: clear with white labels on the band, light and
  frosted with dark labels over the page, changing gradually with the scroll position. Contrast was
  measured at every step of the change (worst 4.8:1). Solid versions exist for no backdrop-filter,
  reduced transparency and forced colours.
- **The lens** marks the open tab. It slides with round ends (its real width and height are
  animated; scaling made it a pointed ellipse), leans toward the mouse, lights the hovered tab,
  squashes on press, rises under a finger and follows a drag along the bar; letting go on a tab
  opens it. Its trip is stored in sessionStorage so the next page finishes it, with or without view
  transitions. Arrow keys move between tabs. Plain links with JavaScript off; nothing moves with
  reduced motion.
- The bar unpins by itself on a phone held sideways, while a field has focus, and on video posts in
  windows under 768 px high (his laptop), where the video needs the height.
- The band on a phone is 149 px high (133 before the glass). The home page's move-of-the-day video
  still ends at 499 px (wide) or 581 px (tall) of the 664 visible on an iPhone 13.

**What he said about it.**
- First version (the bar lay across the band's lower edge, dark glass): "i don't like how it is half
  on the white and black, is there a way to make it more natural". Fixed as above; his screenshot
  also showed Safari's own glass toolbar, which is the look he means by "liquid glass".
- Then: "can we put it at the bottom maybe for the phone". Built in the fifth round (below).
- He has not yet said anything about the version that is on the preview now.

**The bar at the bottom on phones was built in the fifth round (below).** What was asked of the builder:
1. Phones only (narrower than 48rem, the site's own breakpoint); laptop and desktop unchanged.
2. A floating capsule fixed at the bottom with side margins, safe above the home indicator and
   Safari's own bottom toolbar, which collapses and grows while scrolling.
3. The same glass, with contrast measured down whole pages, including over the black footer.
4. Every interaction kept; the raised lens must not leave the screen.
5. The band on phones loses the tabs and gets shorter.
6. Nothing covered: bottom padding, `scroll-padding-bottom`, focused elements, the footer's last links.
7. Out of the way while the keyboard is up; under the site's phone menu.
8. The post page: a tall video and its study controls already take 595 of 606 px, so decide by
   measuring whether the bar hides while a video plays or while scrolling down.
9. JavaScript off, reduced motion, reduced transparency, 320 px.
10. Three tabs must look deliberate too.

What the builder's research found (read, not tested on a phone):
- iOS Safari keeps a `bottom: 0` fixed element above its own toolbar on purpose
  (https://bugs.webkit.org/show_bug.cgi?id=297779). iOS 26.0 shifted fixed bars by 24 px after the
  keyboard closed; 26.1 improved it, with some later reports.
- `env(safe-area-inset-bottom)` is reported as 0 in Safari even with `viewport-fit=cover`; it has a
  value only in Home Screen apps (from a search excerpt only:
  https://www.webmobilefirst.com/blog/ios-safari-floating-address-bar/).
- A fixed bar that touches the screen edge tints Safari's toolbar; floating about 12 px clear
  avoids it (https://1ar.io/updates/safari-26-liquid-glass-web/).
- `Base.astro` has no `viewport-fit=cover`; the bar's position should work without it.
- The plan: `position: fixed; bottom: calc(12px + env(safe-area-inset-bottom, 0px))`, no `vh`
  units, no script that positions the bar; keep the bar light throughout at the bottom (dark labels
  measured 5.7:1 even over pure black); rework the tone script in `StudentNav.astro`, which reads
  the band's edge and means nothing at the bottom; try hiding on scroll down and while a video plays.

**To look at on his real iPhone** (everything here was tested in Chromium only):
1. Is the page behind the pinned bar blurred, and does the dark-to-light change look right while scrolling?
2. Dragging along the bar and a long press: no link preview should pop up.
3. A swipe up or down that starts on the bar should scroll the page.
4. The bar leaving when the notes keyboard opens, and coming back after.

**The tester's findings** (an Opus tester at extra-high effort, stopped part-way when he paused).
It tested commit `d68550c`, the version BEFORE the bar moved inside the band, in Chromium only:
nothing broken; the list below is what it found. Re-test each against the current code before
fixing, and redo its "pinned bar" checks, because the bar's place and look changed after it ran.
- Said to be fixed since by the builder, not re-tested: Shift+Tab could put focus on a tab hidden
  under the site header where the bar is not pinned (WCAG 2.4.11); tab words shrank at 200% text
  (sizes are in px now). Still check page zoom on a phone: at 195 px wide the tabs were 32.6 px
  wide, under the 44 px minimum (the `100vw` formula in `.sn-tab` font-size).
- Open, small, all in the script of `StudentNav.astro`:
  1. After Back with a mouse (page restored from memory) the lens stays 12 px too wide until the
     bar is hovered: `hovered` is not reset in `pageshow`.
  2. Unsaved notes, choose Leave, slow page: the lens goes back to the old tab after 0.4 s and
     travels again on arrival (the 400 ms `beforeunload` timer cannot tell Leave from Stay).
  3. A drag released far to the side of the bar still opens the last tab: only vertical distance
     cancels (`stray`).
  4. A click within 350 ms of a cancelled drag is ignored (`echo`).
  5. A lost mouse release leaves the lens following the mouse; `pointermove` does not check `buttons`.
  6. After a navigation that fails or is stopped, hover and drag are dead for up to 10 s (clicks work).
  7. With reduced motion the word still grows 7% during a drag.
  8. The phone label "News" is not part of the spoken name "Announcements", so voice control may
     miss "tap News" (WCAG 2.5.3).
- Not settled: a second click 150 to 250 ms after the first was mostly ignored (may be the page
  fade, not the bar); one uncaught "ViewTransition opt-in disabled" error during interrupted
  navigations.
- Not reached: delayed CSS or script, layout shift, scroll performance with the bar pinned, leaks,
  and a regression pass over sign-out, filters, Save, notes and the player with the bar in place.

### Fifth round, 2026-12-25: the bar at the bottom on phones, and the library's two sections
His words: "Build the bottom tab bar, with Opus 5.6 agents on Extra effort. Add in the library tab and
separate two sections where you can choose from move of the day and Competition videos." Two Opus
builders at extra-high effort in worktrees, an independent tester for each, findings back to the
builder, then the lead's review and merge. On the preview since 12-25 (first as `94e6c92`).

**The library's two sections.** Asked what he meant, he chose: competition videos are a **new kind of
post** ("Competition video": matches, tournaments), and class videos stay with the moves. Then: "keep
the competition filter, old matches, but only in the library tab", and, asked what "only in the
library tab" covers: **all competition videos stay off the Home page**.
- A switch at the top of `/students/library/` (`sa-tabs`, plain links): "Move of the day" (kinds
  `move` and `class`, the plain address) and "Competition videos" (`?show=competition`, kind
  `competition`). Search, filters, paging and "Show everything" stay inside the section. The first
  section keeps Position and Program (with "Competition", his word); the second has Program only,
  without "Competition". `src/lib/library.ts` (`LIBRARY_SECTIONS`, `positionsIn`, `programsIn`,
  `labelsIn`, `libraryHref`), `sectionOf` and `needsVideo` in `studentPosts.ts`, `kindsIn`/`feedSql`
  in `studentFeed.ts`. Newer and Older under a post stay inside its section.
- **The database.** `student_posts.kind` is checked by `student_posts_kind_check`, which the
  `[posts]` block of `db.ts` drops and adds again `not valid` on every start (rows there are never
  examined, new writes are checked). A new kind goes into `POST_KINDS` and that one line; a test
  holds the two together. Proved on a database made by the old code: no row changed. The old code
  still runs against a database that holds competition videos, but cannot show them (a rollback).
- **Old matches.** A competition video may be dated back to 1990-01-01 (`COMPETITION_DATE_MIN`);
  every other kind keeps the one-year limit, and an old match cannot be turned into another kind
  without a recent date. Cards and pages show the year. An old match sorts by its own date, so a
  newly uploaded one can land on a later page of the section and of the staff's "Posted" list (told
  to him).
- **Home shows and counts none**: "Latest in the library" lists moves and class videos only, and
  `countNew(HOME_FEEDS, ...)` leaves competition videos out of "N new since your last visit". Saved
  and Your notes still list what a student saved; there the card says "Competition video".
- Staff: a third video choice on the post form with the class video's upload flow. Passing over a
  choice loses nothing (the "Competition" program comes back). Known and left: after choosing the
  Competition program, switching to "Competition video", leaving the page and pressing Back, the
  program is empty.
- Left as they were on purpose: "The whole library" (home, and under a move or class video) keeps
  its words and opens the first section; search does not hint at matches in the other section; a
  card's meta line can end a line with a dot when it wraps (every card did before); with JavaScript
  off a "Competition" program chosen for a competition video is dropped without a message.
- The sign-in page (`login.astro` 109) and the privacy page still say only "videos from class".

**The bar at the bottom on phones** (`StudentNav.astro`, `StudentBar.astro`, `tabLens.ts`,
`students.css` section 9; `docs/STUDENT-DESIGN.md` 6 and 9 describe it). His iPhone: **"looks good"**,
then the lag (top of this file).
- Phones only (`width >= 244px and < 48rem and height >= 26rem`, the same three conditions in three
  files): `position: fixed`, 12 px above the bottom plus the safe area, as wide as the cards, three
  tabs as wide as five. No script and no `vh` in its position. Laptop and desktop are unchanged
  (44 pictures byte-identical).
- Light glass over the page, **dark over the black footer** (a departure from the plan of light
  throughout, which looked muddy on black). Worst contrast measured 4.64:1.
- It steps aside while a field has the focus and while a video plays in view (back half a second
  after a pause), and while a study control's answer line would be behind it. A phone held sideways
  or a window under 26rem high keeps the tabs in the band; under 244 px wide they stand in rows of
  three.
- The black band on an iPhone 13 is 91 px high (149 before); every page starts 58 px higher, which
  more than pays for the library's switch (62 px).
- The earlier tester's findings 1 to 7 were fixed in this round (6 remains only when the server
  answers nothing at all). Finding 8 ("News" is not in the spoken name) is his call, untouched.
- For new phone pictures do not use Playwright's emulated `deviceScaleFactor` (this Chromium then
  blurs only the top half of the glass): a real window with `--force-device-scale-factor=2`.
- **Still to try on his iPhone** (Chromium only so far): the bar staying above Safari's toolbar as
  it shrinks and grows; the first tap with the toolbar shrunk; blur behind the bar and the turn to
  dark over the footer; a slide and a long press (no link preview); a swipe that starts on the bar
  scrolls the page; the bar going for the notes box and the library search and coming back at the
  same height (iOS 26.0 is reported to shift such bars by about 24 px); a tall video playing, full
  screen and picture in picture; the phone held sideways.

### Speed round, 2026-12-25 and 26: "very laggy and isn't smooth"
His words on the bottom bar: "looks good, but its very laggy and isn't smooth. Look over all the code
we just added and make it all 100x better"; what lags: "switching between tabs and just clicking into
anything". Both builders were resumed, each on its own files, with one tester. Everything below was
measured in Chromium (`devices['iPhone 13']`, CPU slowed 4x or 6x); **no iPhone measurement exists**.

**1. The servers moved to US East** (`us-east4-eqdc4a`) at his word; see the services section above.
A student page starts answering about 35 ms after the connection is open (was about 140). He tried
again: "Still laggy". So it was not the distance.

**2. What was found and changed** (on the preview, `7c6d21d`):
- **The cross-fade between student pages is off under 48rem wide** (`@view-transition` in
  `students.css` 9 now needs `width >= 48rem`). It delayed the first paint by about 65 ms and then
  ran for 180 ms, and the bar vanished or blurred for about a quarter of a second in 9 of 14 page
  changes. Computers keep it.
- **On a touch screen (`(hover: none)`) the lens is only moved and scaled** (`glide` in
  `src/lib/tabLens.ts`), never resized: WebKit runs no transform off the main thread when a width
  or height animates on the same element. At most 15% of stretch, a third quicker. With a mouse the
  box still really changes size (`pose`), exactly as before.
- **Nothing listens while a phone's page scrolls.** The turn to dark over the footer is two states
  told by IntersectionObservers (`data-edge`, `data-dark` on the `nav`), faded in 100 ms through a
  solid layer (`.sn-tone.is-solid`); never half and half. Worst contrast 5.83:1 at rest, 4.85:1
  during the turn.
- **A tap opens the tab as the finger lifts** (WebKit holds a link's click for at least 32 ms).
  Listeners on `window` exist only while a finger is down. No `:has()` rule that changes under a
  finger or at a focus change (they made a tap restyle every link on the page); the script sets
  `data-away`, `data-keys` instead.
- **The bar steps aside** (`data-away`) for a started video, playing or paused, until the page is
  scrolled on 16 px, the video ends or leaves the screen; for an on-screen keyboard that is really
  up (the visual viewport at least 120 px shorter), not for a field merely having the focus; and
  for an answer line that would be behind it. It never returns under a finger or within a second
  of a touch. (The first tester's worst finding: pause, tap "Start here", and the finger hit
  "Library".) It does not print (`screen` in the three phone media queries). A card focused with
  the Tab key clears it as a whole (in the bar's script). As wide as the cards on every phone.
- **A `<video>` has no `controls` until play is pressed** (`PostVideo.astro`; a `<noscript>` copy
  carries the plain player): Safari builds its whole control panel for a video that has them, on
  Home and on every post page as it opens. The study controls are in the page from the first paint.
- The play marks in a phone's rows stand on a softened copy of the still (`.pt-soft` in
  `PostThumb.astro`) instead of a live `backdrop-filter`, which was worked out for every row in
  every frame of a scroll. The first pictures of a page are not lazy. Date formatters are reused.
- **A still and a video's address take one query**, which also decides whether the viewer may have
  it: `stillFor` and `fileFor` in `studentSaves.ts` replace `mayFetchVideo` with `videoKey` and
  `videoPoster`. The rule itself (staff: any finished video; a student: only one on a post they may
  see) is unchanged.
- Leaving a post asks only when notes are unsaved.
- On a computer the bar no longer turns light inside the black band: it happened only with reduced
  motion set (the site's reduced-motion rule gives every property a 0.01 ms transition, and the
  script measured the bar 74 px too low). 4 of 120 loads before, 0 of 240 after.
- Tried and taken out again: laying the footer out late (`content-visibility`) saved nothing and
  moved the footer's words by a pixel.

**3. What it bought, and what did not move.** Finger to the whole next page, CPU 4x, 35 ms from the
server: Home to Library 469 to 260 ms, Library to News 393 to 295, News to Home 425 to 246, Library
to a post 481 to 349. Main-thread work for a tap at 6x: 46 layouts and 212 ms of painting before,
3 and 19 ms now. The server was never the cost: 3 to 16 ms a page with 3,000 posts, every query
under 2 ms but a text search (7 ms), no index missing, no schema change; a repeat tap is one request
of about 10 KB. Not measurable: the font preloads, the structured data, one stylesheet instead of
five (up to 20 ms; student pages use 60 of the 117 KB of CSS they load).

**4. The proposal he has been asked about: taps that answer like an app.** What is left of a tap is
leaving one document for the next. Trials outside the site's code (focus, Back and page scripts not
handled), finger down to the whole page, at CPU 4x and at full speed:

| | 4x | full speed |
|---|---|---|
| Full page, as built | 265 ms | 139 ms |
| Astro's `ClientRouter`, fetched on tap | 501 ms | 367 ms |
| Our own swap of what is inside `.sa`, fetched on tap | 168 ms | 114 ms |
| Our own swap, the page already in memory | 140 ms | 70 ms |

- **Astro's `ClientRouter`: no** (read from its source in our 7.4.14 and its guide): it always runs
  a view transition where the browser has one; it replaces the whole body while bundled scripts run
  once, so the public header's Menu would go dead; a link to a public page is fetched and then
  loaded again; its prefetch does nothing in Safari without cache headers, and our pages are
  `no-store`.
- **Our own swap: the recommendation.** Replace only what is inside `.sa`; header, footer and bar
  stay, so the lens never stops. These scripts become "set up this content" and "clear up": the
  library's form, notes, Save, the password field, the video, the study player, and the bar's
  knowledge of the open page. `Base.astro` and `Header.astro` stay as they are. All student styles
  load up front. Public links, sign-in, sign-out and comment mode stay full loads. Leaving unsaved
  notes needs our own question, because the browser no longer asks. Other tabs' HTML may be kept in
  the page's own memory (so `no-store` stays; sign-out is a full load and wipes it; older than a
  minute is fetched again; a redirect or an error falls back to a full load). A visit is written at
  most once in 4 hours, on opening a page, so fetching ahead just after a page opens cannot clear
  "N new"; never fetch ahead when a phone wakes after a long rest. Video files keep their own check.
- On his iOS 26: cross-document view transitions yes (from 18.2), speculation rules no (from
  27.3), link prefetch not at all; Safari never keeps an https `no-store` page for Back, so the swap
  would speed up Back too.
- Risks: Back and scroll position, screen-reader focus and titles, a video still playing after a
  swap, listeners piling up. Tests: the existing suites after 50 swaps, and Playwright's WebKit
  (not installed in the cloud session).
- **Order of work:** 1 cards stay pressed until the next page comes; 2 make the scripts re-runnable,
  with full pages still on; 3 swap the five tabs, fetching on tap; 4 keep the tabs in memory;
  5 posts and Back. **Stop after 3 and let him feel it.**

**5. For his iPhone, not yet tried:** tap between tabs (the page should change at once and the bar
should not blink); slide a finger along the bar (it should stick to the finger); stop scrolling
right at the footer's edge (light or dark, never mixed); pause a video, then tap "Start here"; save
notes and read the answer; and the older list under "Fifth round".

### On the preview
Bucket `PreviewVideos` (id `6d575f87-fb56-4313-b2d4-3ef2a5cf014b`, region sjc), wired to `web-preview`
by variable references; `web-preview` has `ADMIN_PASSWORD` and `SESSION_SECRET` (he was given the
password in chat; it can be read or changed in Railway). The preview database may hold the student and
posts he made while trying it: do not clear it.

### The sign-in is switched OFF on the preview (2026-12-25, his words: "get rid of the login for right now")
Asked what he meant, he chose "Open it without signing in" (on the preview only). `web-preview` has
`STUDENT_AREA_OPEN=true`: anyone with the preview address opens `/students/` as a visitor with no
account. A visitor sees what a student sees (posts dated ahead stay hidden), cannot save or change
anything (only reading is let through, `src/middleware.ts`), and a line under the band says it is a
preview, with a Sign in link; accounts and the staff pages still work as before. **To put the sign-in
back: remove that variable from `web-preview`.** Never set it on `web`: class videos would be public.
The code ignores it when `ALLOW_INDEXING` is `true`. While it is open, no real class video belongs on
the preview.

### To go live (his word first)
A second bucket for `web` and the same four `VIDEO_BUCKET*` variables as references to it (`web`
already has `SESSION_SECRET` and a staff password), fast-forward `main`, pin `web`.

### Not done, told to him
- **Real iPhone checks still open** for the polish round: the Share sheet for set-up links, uploading
  from Photos with the new upload page, the study controls in Safari (sound at slow speed, the loop,
  Apple's full-screen player), the row of links.
- **Videos are stored as uploaded.** An iPhone HEVC .mov may not play in some Android or Windows
  browsers; try one real iPhone clip on his Windows PC and an Android phone before launch.
- A drop in the middle of a file sends the whole file again (resumable uploads were left out).
- The site sends no email to students. A public sign-up form (a join link staff approve) was proposed
  by a scout and left out: it changes "staff add each student", which he chose.
- A playback address works for 6 hours for whoever has it, also after a pause.
- The "next classes" strip shows January 1 as "Closed: Open mat only, time TBD" (the holiday entry's
  own words): it needs the real time from Mark.
- Mark should decide on parents' permission for filming children.

### Working on it
- Local run: Postgres 16 from `/usr/lib/postgresql/16/bin`, run as the `postgres` user, with its data
  in a folder that user can always reach (`/tmp/<name>` owned by postgres: NOT under the session's
  scratch folder, whose parent is reset to root-only and makes Postgres panic). Then
  `DATABASE_URL=... ADMIN_PASSWORD=... SESSION_SECRET=... VIDEO_DIR=/tmp/... SITE_VARIANT=interactive
  node server.mjs`.
- No test touches a database, so the queries are only covered by running the site: after a change to
  `studentPosts.ts`, `studentFeed.ts`, `studentSaves.ts` or `students.ts`, walk through it in a browser.
- Agents' worktrees live in `.claude/worktrees/` (add it to `.git/info/exclude` on a fresh clone, or
  `git add -A` will commit them as links).

## Built but switched OFF, waiting for a decision

All on `main`, none visible unless switched on by link. **Do not make any of them the
default without his word.**

| Option | Link (preview) | Waiting on |
|---|---|---|
| Shorter phone home page: a lineage teaser linking to /coaches/ | `/?lineage=teaser` | Him |

**The belt screen choice is dropped** (the user, 2026-12-25: "get rid of the belt screen decision").
The belt intro's first screen stays as it is; do not ask about options A, B or C again. At his word
("Delete options code") their code was removed the same day: `home/IntroOverlay.astro`,
`home/IntroReplay.astro`, the `?introv=` switch in `index.astro` and the overlay hooks in
`BeltIntro.astro` (nothing else in that file changed; the home page without `?introv=` is served
the same apart from the removed script lines). This is on branch `claude/vibrant-galileo-32whf9`
and on the preview (12-25, deployed with the student section); the live site still has the options
until the branch is published.

## Waiting on him or on Mark

Questions put to the user on 2026-12-19, not yet answered:
1. Whether to switch on the lineage teaser (table above).
2. Move the server from `sfo` to a US East region (about a minute of downtime)?
3. The open chat box covers the right side of his laptop window; leave it, or make it smaller?
4. When he is done reviewing, remove comment mode (`REVIEW_KEY`, `ReviewMode.astro`, `/api/review`).

For Mark:
5. **When is Judo & Wrestling taught?** The site sells the program; the schedule has no such class
   (the old site listed "Wrestling (Adults) Friday 6 to 7 PM").
6. Sunday open mat ends at 12 or 12:30? The site says 12:30; Google and the old site say 12.
7. What time is the January 1 open mat? And did Mark call anyone who had booked 12-24, 12-25 or
   01-01 before those days were closed? (The user said "Mark will check" on 12-23; no answer yet.
   Those bookings were not cancelled and show on `/admin/closed/`.)
8. "2x Pan American Champion": keep, or name the No-Gi Pan (2010) and gi Pan (2011) separately?
   Should the other places that state his titles name the belts?
9. Content: kids age range, parking, a pricing line, bios and photos for Christopher and Jonas
   (no bio, and a letter placeholder for the photo), a Judo & Wrestling photo (a grey mat now).
   Mark texted that he will look for pictures.
10. Has Mark seen the rounded look that is now live?
11. Who has the Wix login and the staff password? The user opened the staff page on 12-23 but did
    not sign in.

The belt rebuild: verdict so far "idk if I like it". Do not chase.

## Launch blockers (need him or Mark; steps are in `docs/LAUNCH.md`)

- **Customers do not receive email yet.** `web` has no `EMAIL_FROM` (so the Resend sandbox sender)
  and has `EMAIL_TEST_RECIPIENT` set (every email goes to that one address). Needs a verified domain
  in Resend.
- No bot check on the booking form (Turnstile keys not set).
- **Domain.** The user believes markramosacademy.com is at GoDaddy; the public registry says it is
  registered at **Wix** (paid to 2027-03-10, Wix nameservers, no email records on it, checked
  2026-12-23). No transfer is needed. The plan explained to the user, who answered "Not yet" to the
  first step, so do not start it unasked ("add the domain" is the signal):
  1. Add `markramosacademy.com` and `www.markramosacademy.com` to `web` in Railway; note the CNAME
     and TXT records it gives.
  2. The user or Mark makes a free Cloudflare account, adds the domain and enters those records.
     (Railway cannot serve the bare domain from Wix's or GoDaddy's own DNS; Cloudflare can.)
  3. The Wix account owner unassigns the domain from the old site, then Manage DNS records, Use
     custom nameservers, Cloudflare's two. Up to 48 hours; "Reset to Wix" undoes it.
  4. Then the launch-day switches in `docs/LAUNCH.md`. Nobody cancels the domain at Wix.
  `SITE_URL` on `web` is the Railway address. `ALLOW_INDEXING` is off: turn it on LAST, after the
  domain works, or every visitor is redirected to the old site.
- Google Business Profile shows wrong hours and an `http://` link; old phone numbers remain on AJP
  (club 11059) and a "closed" Yelp listing in Rochelle Park. Correct number: (201) 450-6274.
- Privacy policy not reviewed by anyone qualified. Database backups on Railway not confirmed.

## Comment mode

- Live: `https://web-production-9284c9e4.up.railway.app/?review=<key>`; preview:
  `https://web-preview-production-8f752859.up.railway.app/?review=<key>` (separate databases, so
  separate notes). The keys are the `REVIEW_KEY` variable on each service. **This repository is
  public: never write a key in it.** Railway returns variable names only. He has both links and
  gives them at the start of a session.
- Read notes with `GET <site>/api/review/?key=<key>`; mark done with `PATCH {id, done}`.
- All 23 live notes are applied and marked done (2026-12-19); the preview has none.
- **Check for new notes at the start of every session.** Not checked 12-22 to 12-24 (no key given).

## Left over, small

- Accessibility: clicking "Skip intro" drops focus to `<body>` (`BeltIntro.astro`); the pinned
  lineage's live region announces only "2 of 6".
- Staff admin: the booking buttons on `/admin/closed/` return to `/admin/`; `Notice.astro` reads
  "Problem: Problem" to screen readers.
- The hero video and values marquee cannot be paused (his choice; fails WCAG 2.2.2).
- Five moderate npm advisories in build tooling (css-what through Astro). The CSP is still
  report-only (inline scripts remain).
- "martial arts" and nearby town names appear nowhere on the site (search suggestion, not done).
- One "TEST AUDIT" booking (test-audit-1@example.com) is still active in the preview database (the
  preview has had a staff password since 12-25; he has it, this session does not).
- There is no iPhone Safari in the cloud session: say so, and ask the user to check scrolling and video
  on the phone after any change to the lineage or the hero.
- On 320 px phones the hero is slightly taller than the screen.
- A project settings file to stop permission prompts was asked for; auto mode refused to let the
  session write `.claude/settings.json` for itself. He can add it or use Auto mode.
- `web-preview` adds a Railway service and a Postgres to the bill; he was told.

## Working here

- Cloud sessions have Node 22, Playwright, Chromium, ffmpeg and a local Postgres 16 binary
  (`/usr/lib/postgresql/*/bin`; its data directory must live under `/tmp`). No `.env`: `npm ci`,
  `npm run build`, then `SITE_VARIANT=interactive HOST=127.0.0.1 PORT=46xx node server.mjs` runs the
  site with no database (built-in timetable; the booking form says "book by phone").
- The preview has a real (throwaway) database and sends no email: test bookings go there, named
  "TEST AUDIT", cancelled afterwards. **Never submit bookings or chat messages on the live site.**
- `/?intro=0` skips the belt intro. Emulate a phone with Playwright's `devices['iPhone 13']` to get
  touch behaviour (the lineage's steps mode keys on `(hover: none) and (pointer: coarse)`).
- A screen recording he uploads can be read by pulling frames with ffmpeg
  (`-vf "fps=5,scale=300:-1,tile=8x4"` for an overview; every frame to see jitter).
- Instagram share links open in Playwright with a desktop user agent; plain curl gets a shell.
- Pictures for him go in `site-comments-preview/` (ignored locally through `.git/info/exclude`, as
  are `.claude/worktrees/` and the belt lab folders; re-add those lines on a fresh clone if a hook
  complains). Send before and after at his laptop size (1156 x 576) and phone size (390 x 700).
- A stop hook asks for uncommitted work to be committed and pushed: commit to the working branch,
  never to `main` without his word. Handoff-only commits have been fast-forwarded to `main` when he
  asked for the handoff to be updated, without redeploying.
