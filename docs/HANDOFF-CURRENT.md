# Start here (updated 2026-12-25)

This is the newest handoff. Read it first, then `docs/HANDOFF-POLISH.md` section 0 ("How the owner
works" still applies) and `docs/HANDOFF.md` for background. Where they disagree with this file, this
file wins. `docs/LAUNCH.md` is the launch-day checklist.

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
| **Preview** (every edit goes here first) | `web-preview` (`65de2342-2799-432c-a4d9-44c966407b64`) | https://web-preview-production-8f752859.up.railway.app | branch `claude/vibrant-galileo-32whf9`, pinned to `3efab53` (since 12-25: the student section and the belt options removed); its own Railway Postgres and video bucket, a staff password since 12-25, no chat key, no email (its `ROUND_PREVIEW` variable no longer does anything) |
| **Belt-rebuild preview** (separate, undecided) | `web-interactive` (`ebb582dc-ccaf-4d7d-a68e-2d4e0dd3da6c`) | https://web-interactive-production.up.railway.app/?intro=untie | branch `claude/hopeful-shannon-5wfuuf`, pinned to `4f6868a` |

Since 2026-12-25 the preview is AHEAD of the live site: it has the student section and no longer has the belt screen options (see below).
**Do the January 1 jobs first if that day has passed** (see "Holidays" below). The real
domain markramosacademy.com is still the old Wix site; nothing is launched there.

### How to deploy (services are pinned; a push deploys nothing)

Use the Railway MCP tool `connect-service-source` with `repo: Mibrahim930/MarkRamosAcademy`, the
branch and the new `commitSha`; it builds at once (30 to 60 seconds). Then curl the site until a
string from the new version appears (some strings are in the linked CSS, not the HTML). Run
`npm run check` (type check, 224 tests, build) before every deploy.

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

- `main`: the live site's code. `claude/vibrant-galileo-32whf9`: the working branch of 12-25, ahead of
  `main` (student section, belt options removed); the preview runs it. `claude/trusting-cray-yrh8pr`:
  the working branch of 12-22 to 12-24, equal to `main` apart from handoff commits. `claude/live-site-comments`: the working branch before
  that, now behind `main`. Start new work from `main` and show it on `web-preview`.
- `claude/hopeful-shannon-5wfuuf`: the belt rebuild (GSAP ring-knot untie). Not merged, not
  approved, far behind `main`. Leave it alone unless he brings it up.
- `worktree-agent-*` local branches and `.claude/worktrees/` are finished agents' copies; all merged.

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
- `src/server/students.ts`: accounts, scrypt passwords, the signed session cookie (30 days, renewed in
  use for up to 180 days after the last real sign-in), visits. `src/server/auth.ts`: sign-in attempts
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
- One "TEST AUDIT" booking (test-audit-1@example.com) is still active in the preview database; the
  preview has no staff password, so it cannot be cancelled from the admin.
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
