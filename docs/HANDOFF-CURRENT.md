# Start here (written 2026-12-16)

This is the newest handoff. Read it first, then `docs/HANDOFF-POLISH.md` section 0 ("How the owner
works" still applies) and `docs/HANDOFF.md` for background. Where they disagree with this file, this
file wins.

## Who you are working for

The user (GitHub `Mibrahim930`) trains at Mark Ramos Academy (Lodi, NJ) and builds the site for the
owner, Mark Ramos. He writes short messages, tests on an iPhone and a laptop whose browser window is
about 1156 x 576, and leaves notes through comment mode. He wants to SEE a change before it is live.

## The three places a version of the site runs (Railway project `mark-ramos-academy`, id `89d45b3a-612b-429b-bb69-de4630c376fa`)

| What | Service (id) | Address | Runs |
|---|---|---|---|
| **Live site** (his words: "the live site") | `web` (`47cc2c31-f33f-443b-9fbf-c863fdb20600`) | https://web-production-9284c9e4.up.railway.app | `main`, pinned to commit `6ff0f33` (see "Update 2026-12-17" below) |
| **Preview** (every edit goes here first) | `web-preview` (`65de2342-2799-432c-a4d9-44c966407b64`) | https://web-preview-production-8f752859.up.railway.app | branch `claude/live-site-comments`, pinned to a commit; its own Railway Postgres (service `Postgres`), no chat key, no email |
| **Belt-rebuild preview** (separate, undecided) | `web-interactive` (`ebb582dc-ccaf-4d7d-a68e-2d4e0dd3da6c`) | https://web-interactive-production.up.railway.app/?intro=untie | branch `claude/hopeful-shannon-5wfuuf`, pinned to `4f6868a` |

The real domain markramosacademy.com is still the old Wix site; nothing is launched there.

### How to deploy (services are pinned; a push deploys nothing)

Use the Railway MCP tool `connect-service-source` with `repo: Mibrahim930/MarkRamosAcademy`, the
branch and the new `commitSha`; it builds at once (about a minute). Check `describe-service` first to
see what is running. Then curl the site until a string from the new version appears.

**Rules he has set:**
- Preview first. Go live only when he says so in words ("push everything to the live site",
  "publish live"). Then: fast-forward `main` to the approved branch, pin `web` to that commit, and
  check the live pages.
- **Never put the belt rebuild on the live site.** His words: "the new animation shouldn't be on
  the live site" and "the preview with the new animation will stay separated because idk if I like
  it". A misreading of "no i want the live site" once deployed it there; it was reverted. When he
  says "the live site" he means the address above as it is.
- Ask before spending Higgsfield credits (none are needed for anything current).
- He asks for work to be done by "Opus 5.5 agents": use the Agent tool with `model: "opus"`, each in
  its own worktree (`isolation: "worktree"`), with a narrow file ownership list, and merge their
  branches yourself. Run at most two or three at once: six at once used up the account's 5-hour
  usage limit. Tell builders to work in small steps and save early.

## Branches

- `main`: the live site's code (now `bef3c87`).
- `claude/live-site-comments`: the working branch for live-site edits; equal to `main` right now.
  Start new work here (or on a fresh `claude/...` branch from `main`), show it on `web-preview`.
- `claude/hopeful-shannon-5wfuuf`: the belt rebuild (GSAP, a ring-knot untie) and its bench
  `scripts/belt-lab/`. Not merged, not approved. Its own notes: `docs/BELT-UNTIE-REBUILD.md` on that
  branch. Leave it alone unless he brings it up. It is behind `main` by everything below.
- `worktree-agent-*` local branches and `.claude/worktrees/` are finished agents' copies; all merged.

## What went live on 2026-12-15 and 12-16 (all on `main`)

1. His eight comments of 2026-12-11: both pause buttons removed (he was told this fails WCAG 2.2.2
   and chose it); the home photo strip removed, Instagram link under Find us; home "next classes"
   boxes are one box per day with every class stacked; the Google map loads without a click (he
   chose the live map over a static picture); collapsible theme switcher; the chat launcher as
   before, the open chat box flush to the bottom with a size button and drag-to-resize on desktop;
   header and phone menu polish.
2. Clean-up and safe fixes from an audit: unused AV1 video and other dead code removed; the hero
   video re-encoded (`public/video/mra-reel.v2.mp4`, 2.5 MB; the next one must be `.v3`); font
   fallbacks so text does not shift; CSP `report-uri` removed from the report-only policy; booking
   form wording; schedule title names Lodi.
3. A sizing pass ("the site is so zoomed in... each section should fit comfortably on one screen"):
   type and spacing tokens in `src/styles/global.css` now follow viewport height as well as width.
4. His hero layout (`src/components/examples/VideoHero.astro`): the disciplines line on one row at
   the very top, a larger headline under it, no intro sentence on the home page, buttons and the
   reviews line at the bottom (lower right on wide screens, pulled in to clear the chat button).
5. Wrestling: the hero line reads "Brazilian Jiu-Jitsu · No-Gi · Judo · Wrestling · Lodi, NJ"; the
   Judo program is "Judo & Wrestling" (slug still `judo`).
6. Schedule and coaches: Saturday class 10:00 to 11:30am; new coaches "Coach Christopher Torres"
   (purple belt) and "Coach Jonas" (4-stripe blue belt) with "TBD" bios and a letter placeholder for
   the portrait; Monday kids with Coach Jonas; Thursday evening adult Gi with Coach Christopher;
   classes read "Professor Mark" / "Professor Kat" / "Coach ...". The rule lives in
   `src/data/coaches.ts` (`coachFor()`, `teacherLabel()`).
7. Smoothness work by the lead: `LineageScroll.astro` (eased follow, six transforms per frame, no
   layout re-decision on a phone's address-bar resize, 75svh per person) and `BeltIntro.astro` (the
   two jacket panels are separate SVG layers moved by CSS transforms; the hero video starts at
   p > 0.56 instead of 0.2). `BeltIntro.astro` is no longer "frozen" for performance work, but the
   drawing and its first frame must not change.

Checked after the last deploy: every main page answers, health and database ok, the live schedule
shows Saturday 10 to 11:30 (so no saved admin timetable was overriding the code), the free-week page
shows the form, and the belt rebuild is not on the live site.

## Update 2026-12-17: what went live after this file was written

Live (`web`) and preview (`web-preview`) both run `6ff0f33`; `main` and `claude/live-site-comments`
were equal at that commit (this note is one commit later, on the working branch only).

1. Kids Class and Competition Training photos are his Instagram picks (`kids-medals.jpg`,
   `competition-gold.jpg` in `src/assets/photos/`). Instagram share links open in Playwright with a
   desktop user agent; plain curl gets an empty shell.
2. Footer: the class-times block is gone; Explore links flow in two rows on a laptop.
3. Home titles strip: "No-Gi World Champion" has a second line "Purple & Brown Belt", "Pan American
   Champion" has "Brown Belt" (`note` on `headline` in `src/data/coaches.ts`).
4. Program one-liners (`short` in `src/data/programs.ts`): No-Gi "Fast-paced submission grappling
   without the kimono."; Judo & Wrestling "Learn takedowns from a Judo black belt with a wrestling
   background." (his idea; the wrestling background is his statement).
5. Every comment on both sites is marked done, including the eight of 2026-12-11. He has both
   comment links and gives them at the start of a session.

Asked and not yet answered: whether "2x Pan American Champion" should be reworded (an older note
says one No-Gi Pan 2010 and one gi Pan 2011, both at brown belt); whether the other places that
state Mark's titles should name the belts (the `honors` list, `siteDescription` "black belt and
No-Gi World Champion", `coachesPageDescription`, `noGiIntro`).

## Update 2026-12-19: launch-readiness round (live and preview both run `60faea3`)

Built by Opus agents (builder plus reviewer per group), merged and checked by the lead; `npm run check`
(typecheck, 91 tests, build) passes and runs in GitHub Actions.

- Theme is `classic` (red, black, white), his choice; the switcher, the other five themes and
  `/examples/` are gone. Comment mode stays until he has finished reviewing.
- Closed days: `/admin/closed/` (table `closed_dates`); closed days are not bookable anywhere.
- `/api/health/` is honest (`ok:false` when the database is down; `?strict=1` gives 503). The owner is
  emailed when a booking email fails. The scheduler starts at server boot.
- Emails reworded (follow-up, "cancel" not "change", shared what-to-bring list, child names, cancel
  .ics); see `test/emails.test.ts` for the exact strings.
- Accessibility: Escape closes the chat from the page; nothing clips at 320px; step and day announcements.
- Old Wix addresses redirect (`astro.config.mjs`). `docs/LAUNCH.md` is rewritten: set `ALLOW_INDEXING`
  LAST, after the domain works, or every visitor is redirected to the old site.
- OPTIONS built but OFF, waiting for his choice: `/?introv=a|b|c` (headline and Book button on the belt
  screen) and `/?lineage=teaser` (short lineage on phones). The default must not change until he picks.
- Agent worktrees start from `main`, not from the working branch: have agents merge the branch first.
- Not done: belt "Skip intro" focus and the lineage live-region wording (accessibility, small); the
  server is still in the sfo region; a leftover "TEST AUDIT" booking sits in the preview database.

## Rounded look (2026-12-19): saved, NOT approved, not on live

He asked how the site would look with rounded edges "like Apple.com". It is built as an opt-in:
`src/styles/rounded-preview.css` plus a hook in `src/layouts/Base.astro` (`?round=1` sets a cookie and
puts `data-round` on `<html>`; `?round=0` turns it off). Default pages are unchanged. He is showing it
to Mark first: "keep the rounded look saved but not live". It is on the working branch and the preview
(`8f8f11a`), not on `main`. Publishing the branch would carry the opt-in to live (still off by default);
do not make it the default without his word. Comparison pictures: `site-comments-preview/round2/`
(local only). Also live since the last note: the link cover is the MRA logo (`public/og-mra.png`, served
from `SITE_URL`), and the coaches are "Darwin Recalde" and "Jonas Inacay".

## Waiting on him

- **Does the lineage and the belt intro feel smooth on his iPhone now?** Nothing can be tested in
  Safari from here. If the belt intro is still laggy, the next step is simplifying the belt drawing
  itself (fewer stitch rows, no soft shadow), which he would see: show him first.
- Should Mark show as teaching on the "Judo & Wrestling" page (it now implies he teaches wrestling)?
- Should "A gi is needed for Judo" change now that wrestling is on that page?
- The line above each new coach's name ("Thursday Night Adult Gi", "Monday Kids Class") was the
  agent's wording; Kat's profile heading still says "Professor Katherina Conti".
- Mark's lineage text says he "teaches the evening adult classes"; Thursday is now Coach Christopher.
- Anyone already booked into a Saturday 11:30 class keeps that time in the reminder email: he was
  told to check the admin for upcoming Saturday trials.
- Bios and photos for the two new coaches.
- The belt rebuild: he has seen three progress videos and the private link; verdict "idk if I like
  it". Do not chase.
- Older open items still stand: colour theme not chosen (so the switcher, six themes, `/examples/`
  and the standard home variant stay); the Google listing link; Mark's listed honours unverified.

## Comment mode

- Live: `https://web-production-9284c9e4.up.railway.app/?review=<key>`; preview:
  `https://web-preview-production-8f752859.up.railway.app/?review=<key>` (separate database, so
  separate notes). The keys are the `REVIEW_KEY` variable on each service. **This repository is
  public: never write a key in it.** Railway returns variable names only, so you cannot read them.
  Ask him for the link he has, or (with his yes) set a new `REVIEW_KEY` with `set-variables` and
  give him the new link (that restarts the service).
- Read notes with `GET <site>/api/review/?key=<key>`; mark done with `PATCH {id, done}`.
- All notes left so far are applied and marked done (as of 2026-12-17).
- **Check for new notes at the start of every session.** The comment tab now folds to a small
  yellow tab at the left edge.

## Left over, small

- The chat's own copy of the booking form (`ChatWidget.astro`) still says "First name" / "Last
  name" when booking for a child (the page form says "Your first name").
- `docs/LAUNCH.md` still mentions a "5.0" rating the site no longer shows.
- The health check answers `ok: true` even when the database is unreachable; failed booking emails
  are only logged (audit item 7, not done).
- On 320 px wide phones the hero is slightly taller than the screen and the disciplines line is
  about 9 px.
- No type checker is installed; `npm run build` is the only automated check. There are no tests.
- `web-preview` adds a Railway service and a Postgres to the bill; he was told.

## Working here

- Cloud sessions have Node 22, Playwright and Chromium. No `.env`: `npm ci`, `npm run build`, then
  `SITE_VARIANT=interactive HOST=127.0.0.1 PORT=46xx node server.mjs` runs the site with no
  database (the built-in timetable is used; the booking form says "book by phone").
- `/?intro=0` skips the belt intro for screenshots. Local preview pictures go in
  `site-comments-preview/` (ignored locally through `.git/info/exclude`, as are `belt-intro-*`,
  `scripts/belt-lab/`, `scripts/belt-film/` and `.claude/worktrees/`: that file does not travel
  with a fresh clone, so re-add those lines if a hook complains about untracked files).
- A stop hook asks for uncommitted work to be committed and pushed: commit to the working branch,
  never to `main` without his word.
- Never submit real bookings or chat messages on the live site (real database, real email, costs).
- Send him pictures with before and after, at his laptop size (1156 x 576) and phone size
  (390 x 844; use about 390 x 700 to stand in for Safari with its bars).
