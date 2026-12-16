# Handoff: site polish (written 2026-12-10 15:50 UTC, checked against the whole conversation and closed 18:50 UTC)

> **Newer: read `docs/HANDOFF-CURRENT.md` first (2026-12-16).** It overrides this file where they differ.


Read section 0 first; it is the current state. Sections 1 to 11 are the record of how it got
there, kept in the order things happened, so some early paragraphs describe states that have
since passed (each says so). Then `docs/HANDOFF.md` for the long-standing project background.

## 0. Current state at a glance

### Newest: owner's comment round went live (2026-12-15)

The owner said "push everything to the live site". `main` now holds branch `claude/live-site-comments`:
his eight comments of 2026-12-11 (pause buttons gone, photo strip gone with the Instagram link under
Find us, home schedule boxes grouped by day, always-on Google map, collapsible theme switcher, chat box
that fills to the bottom and can be resized, header and menu polish), the clean-up and safe fixes from
an audit, a site-wide sizing pass ("too zoomed in"), and his hero layout (disciplines line and a bigger
headline at the top, buttons and reviews at the bottom, lower right on laptops, no intro sentence).

- **Preview first:** service `web-preview` (https://web-preview-production-8f752859.up.railway.app,
  its own Postgres, comment mode on with its own key) is where every edit is shown before it goes live.
  It does not deploy on push: re-pin it with `connect-service-source` and the new commit.
- **The belt rebuild is NOT part of this** and stays on `claude/hopeful-shannon-5wfuuf` and the service
  `web-interactive`. The owner: "idk if I like it". Never deploy it to `web`. See
  `docs/BELT-UNTIE-REBUILD.md` on that branch.
- The live comment key was replaced on 2026-12-11 (the owner has the new link).
- Decided: keep the live Google map; keep Judo and Competition as they are; the belt intro plays every
  visit; phone number (201) 450-6274 is right.
- Left over: the chat's copy of the booking form still says "First name" when booking for a child;
  `docs/LAUNCH.md` still mentions a "5.0" rating; nothing was tested on a real iPhone by Claude.

### Read this first: where the last session stopped (2026-12-10, about 20:45 UTC)

The user is starting a new session to carry on with the **belt intro**, using two skills he has
just added: `web-animation-skills` (github.com/iart-ai/web-animation-skills) and `gsap-skills`
(github.com/greensock/gsap-skills). They were not visible in the last session, which had started
before he added them. First thing: check they are there (ListSkills, or the skill list). If they
are not, tell him; they must show as enabled in his Claude skill settings. He also has a set of
Remotion skills and `ui-ux-pro-max` (which has GSAP presets).

- **The Higgsfield belt trial is paused and saved, not approved.** Full record:
  `docs/BELT-FILM-TRIAL.md` (in this folder). Short version: he asked to see the belt-untying
  intro made better with Higgsfield. About 620 credits later the best take passes through the
  right stages but, in his words, "the belt just fuses open and doesn't actually untie. Save it
  and don't generate anything else, we will revisit this." What he wants is a belt that visibly
  goes through the motions of being untied.
- **Do not generate anything on Higgsfield, or spend credits anywhere, unless he asks, and say
  the cost before each generation.** He was unhappy that 13 clips were made before he was told
  the cost ("you are using so many credits", "why would you need to generate more than 8
  videos"). Start with the cheapest thing that answers the question, one at a time.
- **The trial's code is on branch `claude/hopeful-shannon-5wfuuf`, not on `main`.** Do not ask
  him to delete that branch. It holds `src/components/BeltIntroFilm.astro` (shown only at
  `/?intro=film`), the frames in `public/belt-film/p/`, `scripts/belt-film/` with the source
  stills and clip, and the same notes. To continue that work, start from that branch or merge it
  into the new session's branch. If the belt is redone in code (GSAP, SVG) instead, the three
  stage stills in `scripts/belt-film/source/` on that branch are still the agreed picture of the
  stages: knot loosened into a loop, one end pulled out leaving a single crossing, both ends
  hanging free, then the belt drops.
- **`src/components/BeltIntro.astro` is still frozen and untouched**, and it is what the live
  preview shows. Any new version is a separate component behind a switch until he and the owner
  approve it. He wants to see a video or a private link before anything goes to the live site.
- **A private place to show him work:** the spare Railway service `web-interactive`
  (`ebb582dc-ccaf-4d7d-a68e-2d4e0dd3da6c`), https://web-interactive-production.up.railway.app.
  It is pinned to commit `30e8ceb` of `claude/hopeful-shannon-5wfuuf` and shows the trial at
  `/?intro=film`. It has no database or chat key. Deploy trial work there with
  `connect-service-source`, never to `web`, until he approves.
- **What he means by "live site":** his new site on Railway,
  https://web-production-9284c9e4.up.railway.app (service `web`), not markramosacademy.com,
  which is still the old Wix site. `web` is pinned to `main` at commit `9a1bd5a`; later commits
  on `main` change only these notes.
- **Comment mode was not checked in the last session.** The Railway tool returned variable names
  only, so `REVIEW_KEY` could not be read and the owner's notes could not be fetched. Ask the
  user for the comments link or the key value, then check for new notes (section 6).
- **How he likes to work:** short plain explanations ("break down the issue to me"); to be
  shown things before they go live; and to be asked before money is spent. Recordings for him go
  in the repository folder as `belt-intro-*` files, which git ignores on the trial branch.
- Still open from before, not raised again: whether Mark's listed honours are right (the site
  says "Train with a World Champion" and "2x Pan American Champion"), the colour theme, and the
  owner's Google listing link.

### Branches (changed 2026-12-10, about 19:15 UTC; this overrides every older branch name below)

- **`main` is the one true copy.** It holds the newest approved
  code, and the preview (Railway `web`) deploys from it, pinned to a commit. At launch the real
  domain deploys from it too.
- **Start every session from `main`.** A cloud session works on its own `claude/...` branch;
  when the user approves the work, merge it into `main`, deploy `main`, and delete the work
  branch. Pushing to `main` needs the user's yes.
- `main` is the GitHub default branch, and the user deleted `feat/phase-1-site` and
  `claude/happy-hypatia-ws2d77` (2026-12-10; all their commits are in `main`). Wherever this file
  or `docs/HANDOFF.md` names them, read `main`. Cloud sessions cannot change repository settings
  or delete branches, so ask the user to delete a finished `claude/...` branch on github.com.
  `claude/hopeful-shannon-5wfuuf` must be KEPT: it holds the paused belt trial (see above).
- Why: a session on 2026-12-10 was started from the stale `feat/phase-1-site` (then the default
  branch), read an out-of-date handoff, and nearly deployed day-old code over the polished
  preview. It checked `describe-service` first and stopped. Always check what is live before a
  deploy.
- That session added three small fixes, now in `main` and live on the preview: an empty
  `messages` array to `/api/chat` gets a 400 instead of a 500; a visitor at the per-IP daily
  chat cap is told so (the 429 used to say "sending quickly"); `CHAT_MODEL` now defaults to
  `claude-sonnet-5-5` in `config.ts`, `README.md`, `.env.example` and `docs/LAUNCH.md`. The user
  approved deploying them although the owner had said to leave the site as is; no page changed.
- The user's picks, restated 2026-12-10: lineage A (scroll) and the full-screen video hero stay;
  the phone number is (201) 450-6274, as the site shows (the owner confirmed it again on
  2026-12-11; an earlier version of this line wrongly said (201) 294-0556); the colour theme is
  still undecided.

**The polish work is finished, integrated, reviewed by the lead, and LIVE** on the preview,
https://web-production-9284c9e4.up.railway.app, deployed from branch `main`. Railway's `web` service is pinned to a commit: check
`describe-service` for the one that is live and compare it with `git log -1`. Nothing is
uncommitted or unpushed.

### The owner's last word (2026-12-10, about 18:50 UTC)

"Leave the site as is and finish the handoff, the video plays now."

- **The site is to be left exactly as it is live.** Make no change to it until he asks for one.
- **The hero video plays on his iPhone again** (H.264 only; confirmed by him). Keep AV1 off.
- He was asked whether "2012 / Academy founded" (home figures strip), "since 2012" (footer) and
  "founder of the academy in 2012" (lineage) should stay, given he had removed "opened the
  academy the following January" from Mark's bio. His answer was "leave the site as is", so they
  stay.
- Live commit when he said this: `f1a969c` (plus later commits that change only this file).

### Waiting on the owner (none of these blocks anything; do not chase unless he brings them up)

1. **Link to the gym's Google listing**, for the "Read more on Google" button (it goes to a Maps
   search now). Asked three times, not answered.
2. **Belt intro verdict.** He has never said whether the version live since commit `cf75a27` is
   what he wants (section 7).
3. **iPhone framing fix** (page zoomed out in Safari): never confirmed in words; his later
   screenshots show the right width.
4. **Theme choice.** Six colour themes are still offered by the switcher; none chosen. Until then
   the switcher, both home variants and `/examples/` stay (section 5, answer 6).
5. From the agents' reports, never asked or never answered: which nearby towns to name; a Judo
   photo (the Judo card shows empty mats) and whether to keep the Judo and Competition programs
   at all given they have no classes on the timetable; a first-class photo of a coach welcoming an
   adult; a storefront photo; whether Mark's listed honours are right (long-standing, see
   `docs/HANDOFF.md`); which hours Google should show; whether the domain goes behind
   Cloudflare; a `main` branch. Showers: he said only "changing rooms", so showers are not
   mentioned.

### Work still open (nobody is on it)

- **Comment mode: check for new notes at the start of every session** (section 6). All 12 notes
  left so far are applied and marked done.
- Holiday updates are typed into `site.holidayUpdates` in `src/data/site.ts`. Offered to the
  owner: a field in the admin pages so Mark can do it himself. Not answered, not built.
- `BeltIntro.astro` (frozen; ask the owner before touching): a click on an in-page `#` link while
  the intro is active lands near the top instead of on the target. `home/RatingLink.astro` carries
  a workaround for `#reviews` only. Real fix: after `endNow()`, scroll to the hash target.
- Done 2026-12-11: the unused AV1 file `public/video/mra-reel.av1.v1.mp4` and its dead code in
  `VideoHero.astro` were deleted. Test AV1 on a real iPhone before ever adding it back.
- Done 2026-12-11: the unconfirmed `site.rating` (5.0, 34 reviews), shown nowhere, was removed
  from `site.ts`.
- The lineage text says Mark "teaches the evening adult classes"; he also teaches Saturday
  11:30am. Harmless, but reword if the owner notices.
- Not done on purpose (section 4): splitting `ChatWidget.astro`; enforcing the CSP (report-only
  now); tests and `astro check` (`@astrojs/check` is not installed; only `.ts` files were
  type-checked); removing preview-only code (theme switcher, comment mode, `/examples/`, second
  home variant) before launch.
- Never checked by anyone: a real iPhone or Safari beyond the owner's screenshots; Firefox; a
  real screen reader; a live chat conversation on the polished build (no API key locally);
  Turnstile; real email sending; the Google Calendar link in a real account; the standard home
  variant beyond one look at `/` and `/coaches/`; all six themes on every page.
- Launch checklist: `docs/LAUNCH.md`.

### How the owner works (learned the hard way in this session)

- He reports by iPhone screenshot and by comment mode. Chromium here never reproduces Safari
  bugs, so say plainly what was not tested on a real phone.
- **Show him pictures before deploying anything visual.** Twice something went live that he had
  not seen (a changed belt-intro first frame; Darwin's first crop) and he objected strongly.
- He wants words kept exactly when quoting people, no invented facts, no AI-upscaled photos.
- He answers in short lists; unanswered items stay unanswered until asked again plainly.
- He asked for Opus agents to do the polish and for the lead to have the final say. Agents made
  two changes he disliked and noticed at once (static values strip on phones, the video format);
  when an agent's report says it changed how something he approved behaves, check it with him.

## 1. What the owner asked for (his words)

"Let's go through the entire site page by page, find where we can improve the site to where it
can look like a team of the best Senior Software Engineers created it. Have Opus 5.5 agents go
through the site, research what other sites have that we can implement, research all the rules a
professional and polished site follow, and work to finish the website to be ready to run live. I
am looking for the UI to be polished, boxes that we can press into, and attention to detail. But
most importantly is to keep it organized. After they come back with their findings I want you to
look over and give your final say, then coordinate the agents to complete the tasks with them."

## 2. Where things stand

| Step | State |
|---|---|
| Audit by six Opus agents (95 findings) | Done. The findings file was deleted in the 2026-12-11 clean-up; read it with `git show 01d4920:docs/audit/findings.json` |
| Lead's decisions on the findings | Done. See section 4 |
| Build stage 1, foundations (design system, data, server) | Done by agents; integrated, built and reviewed later (rows below) |
| Build stage 2, pages: programs and schedule | Done by agent |
| Build stage 2, pages: home | Done by agent (about 15:52 UTC) |
| Build stage 2, pages: booking | Done by agent (about 16:05 UTC) |
| Build stage 2, pages: info pages (coaches, first-class, contact, drop-in, privacy, 404, examples) | Done by agent (about 16:15 UTC) |
| Build stage 3, integration (build it, screenshot every page, fix clashes, regression checks) | Done by agent (about 17:05 UTC): builds clean, 0 axe violations on 16 routes, booking tested end to end. |
| Support agent A: owner's data answers + favicon.ico | Done 16:00 UTC |
| Support agent B: the four Google reviews | Done 16:14 UTC; live; the owner has seen the pictures |
| Lead's own review of the result | Done about 17:40 UTC, see "Lead review" just below this table |
| Owner's follow-ups (section 5) | All applied and live |
| Deploy | DEPLOYED about 17:55 UTC and verified live; four small follow-up deploys since (owner comments, renames and holiday note, video and values strip, three more comments). See below |

### Lead review (about 17:40 UTC)

Built in the repo (`npm run build`: complete, no errors) and run with `node server.mjs` on port
4560 against the local test database, `SITE_VARIANT=interactive`, theme switcher off. Looked at
screen-by-screen pictures of `/`, `/programs/`, `/programs/kids/`, `/schedule/`, `/coaches/`,
`/first-class/`, `/free-week/`, `/contact/` and the 404 page at 390x844 (touch) and 1440x900.
Routes: all 200, `/drop-in/` 301, `/nope/` 404. No page errors. Belt intro: `BeltIntro.astro` is
byte-identical to commit `cf75a27`; stage shows at the top, is gone after scrolling, returns at
the top, at both sizes.

Found and fixed by the lead:
- Phone hero: the "Five-star reviews on Google" line ran under the chat button. `RatingLink.astro`
  now has right padding on phones so it wraps clear.
- Booking form child-age message now neutral: "Enter your child's age." (`booking-rules.ts`).

Looked right: pressable boxes with arrows on program cards, class rows, contact cards, 404
tiles; next-classes boxes on home; four reviews; coaches page with each coach's classes; Darwin's
short bio and no honours; free week page with the visiting section, waiver card and "covers
both" note; footer with belt bar; schedule grid on desktop and day picker on phone.

Not done by the lead: real iPhone/Safari check (the owner should open the preview on his phone
after deploy); the standard variant; all six themes on every page; a live chat conversation
(no API key locally).

Known small things left at that time (see section 0 for the current list): Saturday 11:30am class showed no coach (since answered: Mark); the lineage
section on phones has tall blank areas while it is pinned (by design of the scroll effect, the
owner asked to keep it); "Read more on Google" goes to a Maps search until the owner sends the
listing link; drop-in mat fee (since answered: never mention fees).

Railway has no start-command override, so it runs `npm start` (`server.mjs`).

### Deployed (about 17:55 UTC) and the owner's nine comments

The owner said "Mark teaches Saturday, push it live". Saturday 11:30am now shows Mark
(`coachFor()`). The polished site was deployed to the live preview with the Railway MCP, pinned to
the branch head, and checked live: every route 200 (`/drop-in/` 301, `/nope/` 404), health ok,
security headers present, 7 pages opened at phone size with 0 errors, 0 broken images, 0 sideways
scroll.

The owner had left 9 notes through comment mode (read with `/api/review?key=`), written against
the pre-polish site:

| Note | Where | Status |
|---|---|---|
| "Adult GI BJJ", "NO-GI BJJ", "Kids Class" | schedule filter buttons | Done: `filterLabels` in `ScheduleTable.astro` (filter buttons only; program names elsewhere unchanged) |
| Have another filter labeled "Holiday Schedule" | schedule filters | Done: see "Owner's follow-up" below |
| Remove "opened the academy the following January," | Mark's bio | Done (`coaches.ts`) |
| Can we display some real 5 star reviews here | home reviews | Done earlier (four Google reviews) |
| Remove the barefoot/sandals sentence; add "preferably" before "without zips or pockets" | FAQ "What should I wear" | Done (`faqs.ts`, `firstVisit.ts` `wear` and `oneLine`, so emails and the first-class page match). Sandals line in "What to bring" also removed |
| "I'd remove this section" (class hours block) | `/first-class/` | Already gone in the polished page |
| "Remove this as the logo is there" ("MARK RAMOS ACADEMY" wordmark) | footer | Already gone in the new footer |

### Owner's follow-up (about 18:15 UTC), applied and deployed

Owner's words: "yes remove the sandals and change the names everywhere, just created the holiday
schedule filter and have it say no updates currently, whenever a holiday comes up we will add
updates. Don't mention matt fees."

- Sandals removed from `bringList` and `checklist` in `firstVisit.ts` (first class page, booking
  page, emails).
- Program names changed in `programs.ts`, so everywhere: "Adult Gi BJJ", "Kids Class",
  "No-Gi BJJ" (slugs and URLs unchanged). The generic phrase "No-Gi grappling" stays in two
  descriptions (`programs/index.astro` meta, `coaches.astro` knowsAbout); it is not a program name.
- "Holiday Schedule" button next to the schedule filters (`ScheduleTable.astro`) opens a note
  under them. Text comes from `site.holidayUpdates` in `site.ts`: add one short line per update
  there; while empty it says "No updates currently." The timetable itself does not change. (A
  later improvement: let the owner edit these lines in the admin pages.)
- Mat fee: `site.dropIn.fee` and its row in `VisitingSection.astro` removed. Never mention fees.

### Owner's iPhone report (about 18:35 UTC): video not playing, values strip not scrolling

The owner's iPhone screenshot showed the hero poster instead of the reel, and the values strip
standing still. Both were changes the home agent made:
- Values strip: the agent had made it static below 48rem. Now it scrolls on phones again
  (`ValuesMarquee.astro`; static only for reduced motion). The Pause button shows on phones too.
- Hero video: the agent had made it pick the AV1 file when `canPlayType` says "probably". It
  played in Chromium; on the owner's iPhone only the poster showed. Cause not proven (no Safari
  here); AV1 is the only change to playback on iPhone, so `VideoHero.astro` now always uses the
  H.264 file, as before the polish. `public/video/mra-reel.av1.v1.mp4` was unused (deleted 2026-12-11). Do not switch
  AV1 back on without a real iPhone test. The owner confirmed at about 18:50 UTC that the video
  plays again.
  Deployed as commit `6c090cf` and checked live in Chromium at phone size (H.264 playing, strip
  moving).

### Three more comments from the owner (left 18:20 to 18:26 UTC, applied about 18:40 UTC)

| Note | Where | What was done |
|---|---|---|
| "They are all included in the full week" (on Open Mat) | `/schedule/` | Open Mat is now part of the free week: `trial: true` in `src/data/schedule.ts`. The "Not in the free week" tag and the hero sentence about it disappear by themselves, and the Open Mat becomes bookable as a first class like the others. It still shows no coach. Note: if the timetable has been saved from the admin page, the database copy wins over `schedule.ts`; check the live page |
| Remove "He teaches the way he trained: details first, then pressure." and "Mark teaches the evening adult classes himself, gi and no-gi, so adult students learn directly from the head instructor." | Mark's bio, `/coaches/` | Removed (`coaches.ts`) |
| "There is a big gap between the accomplishments and programs" | home | Top padding of the Programs section cut from 96px to 56px (`index.astro`) |

**Section 11 at the end of this file is the running log: one detailed entry per agent, updated
each time an agent finishes.** The two support agents' reports are in
`docs/audit/support-reports.md`. Every build agent's complete report (`agent-reports.md`,
`build-reports.json`) and the exact briefs they were given, including the stages that have not
run (`build-workflow.js`), were deleted from `docs/audit/` in the 2026-12-11 clean-up; read them
with `git show 01d4920:docs/audit/<file>`. A new session cannot resume that workflow run; use those briefs to start the
remaining agents (or do the work directly).

(History: until the integration stage, about 17:05 UTC, the tree had never been built, and the
commits named "Site polish: work in progress snapshot" are raw agent output pushed only because
a hook requires uncommitted work to be pushed. From commit `37e9272` on, every commit was built
and looked at.)

### Cross-agent items collected from the reports (ALL CLOSED by the integration agent or the lead, except the three marked OPEN)

- `src/server/validation.ts` still has its own copies of the name/phone/age limits and messages;
  build them from `src/lib/booking-rules.ts`. `src/server/slots.ts` still defines its own
  `suitsAudience`; re-export the shared one.
- `emailTemplates.ts`, `ics.ts` and the admin views should use `classLabel({name, style})` from
  `booking-rules.ts` so class labels match everywhere.
- `global.css`: add `.btn-row` and `white-space: nowrap` on `.btn` (home uses a local class
  string marked TODO; `CtaBand.astro`, `programs/[slug].astro`, `programs/index.astro` should use
  it); decide whether the `[aria-invalid]` field style moves to `global.css` (now scoped in
  `free-week.astro` and `:global` in `ChatWidget.astro`).
- `src/lib/photo-sizes`: `halfColumn` min-width to 768px; `programCard` phone value about 112px;
  add `stripTile: '(min-width: 640px) 360px, 80vw'` (local const in `home/PhotoStrip.astro`).
- `ThemeSwitcher` (preview only) covers the Back button of the new pinned bar on `/free-week/`
  step 2 on phones; lift it when `body:has([data-booking-bar][data-pinned])`.
- OPEN. BeltIntro (frozen, owner-directed; ask before touching): clicking an in-page `#` link while
  the intro is active lands near the top, not on the target. `RatingLink.astro` carries a
  workaround for `#reviews` only. Real fix is in BeltIntro `endNow()`: scroll to the hash target.
- Child age 3 to 17 in the booking form: closed by the lead (neutral message, see Lead review).
- Standard variant: the integration agent looked at `/` and `/coaches/` only.
- OPEN. No type check of `.astro` files (`@astrojs/check` is not installed); `.ts` files pass `tsc`.
- Three test bookings (`mra-adult/child/both-<stamp>@example.com`) exist in the LOCAL test
  database only (OPEN but harmless; the local database does not survive the session).

## 3. What to do next

Steps 1 to 6 of the original plan (finish the agents' work, integrate, review, show the owner,
deploy, update the docs) are DONE. What is next is section 0: the owner's open questions and
the open work list. Whatever comes next, keep to the order that worked: build, LOOK at every
changed page at phone and desktop size, show the owner pictures, deploy on his word, verify
live, mark his comments done, update this file.

Rules that held throughout and still hold:
- **Never touch `src/components/BeltIntro.astro` as part of this work.** The owner is directing
  the belt intro himself. Its first frame must stay pixel-identical (apart from the bouncing
  hint arrow). Section 7 has its state.
- Do not invent facts about the gym. Anything needing the owner's answer is left out, with the
  page ready to take it.
- Visual language: square, hard-edged, poster-like (Anton + Barlow, 2px ink borders, hard offset
  shadows). No rounded soft-shadow styling.
- Program names are the owner's: "Adult Gi BJJ", "Kids Class", "No-Gi BJJ". Never mention mat
  fees, parking, the entrance, a kids age range, showers or Darwin's individual results.
- US spelling in visible copy. The button reads "Book my free week" everywhere except the tight
  header button and the phone bar, which read "Free week".
- Keep both home-page variants (`SITE_VARIANT`), the colour switcher and `/examples/` working:
  the owner has not chosen a theme (see section 5, answer 6).

## 4. The lead's decisions on the audit

Being built (about 75 of 95 findings): the pressable-box system and its adoption everywhere;
every bookable class linking into the booking form with the class preselected; the booking
form's faults; phone fixes (chat button over the video's pause button, schedule length and
start day, menu); page polish (program cards, page heroes, 404, footer, contact); server
hardening (compression in the app, `/_image` allow-list and cache, body limit, security headers
with CSP in report-only mode, canonical URLs, database timeout, cache headers); single-sourcing
of coach facts, first-visit advice, booking rules, hours; copy consistency.

Deliberately NOT done, and why:
- Splitting `ChatWidget.astro` (2,541 lines): pure risk, nothing the owner would see. Later.
- A scroll-reveal animation (interaction-17): the lead prefers the pages solid.
- Removing the theme switcher, `/examples/`, the second home variant: waits on the owner.
- Tests and type-check tooling (organisation-tooling-and-tests): not started; worth doing
  after the polish lands (`astro check`, a few vitest unit tests for slots/booking rules, one
  Playwright smoke test).
- Enforcing the Content-Security-Policy: report-only for now, because several components use
  inline scripts. The server agent listed what must change to enforce it (in its report in `build-reports.json`,
  now only in git history: `git show 01d4920:docs/audit/build-reports.json`).
- `favicon.ico`: done by support agent A (`public/favicon.ico`). `og.png` exists at 1200x630 and looks right; a new share image should follow the theme once chosen.
- The hero video: the server agent made an AV1 file and the home agent wired it in; it broke playback on the owner's iPhone and was reverted to H.264 only (section 2, "Owner's iPhone report").

## 5. The owner's answers (2026-12-10)

Status of each answer (all applied and live):

| Answer | Status |
|---|---|
| 1. No kids age range | Data and copy: done (support agent A). Booking form: message is now the neutral "Enter your child's age." (3 to 17 stays only as a hidden sanity check) |
| 2. Darwin: no accomplishments, short bio | Done in `coaches.ts` (support agent A); photo alt fixed by the lead. Live |
| 3. No parking mention | Checked: none anywhere |
| 4. Combine drop-in into the free week page | Done by the integration agent: `/free-week/#visiting`, `/drop-in/` redirects there (301) |
| 5. Four Google reviews, full names, trimmed | Done (home page, and Dayana Jovel's on the kids page). Exact text in `docs/audit/support-reports.md` |
| 6. Keep lineage, video and colour switcher | Kept (nothing to do) |

Full text, including the four Google reviews transcribed exactly: `docs/audit/owner-answers.md`.

1. **Kids ages:** he is not sure. State no age range anywhere.
2. **Darwin:** remove his listed accomplishments. Short biography instead, in his words:
   "Darwin is a very active competitor and winning in some of the biggest tournaments in the
   world, like IBJJF Worlds, ADCC Trials, Pans, and other local tournaments." (These are the
   owner's facts; nobody has checked them.) The data agent renamed `honours` to `honors` in
   `src/data/coaches.ts`; Darwin's should end up empty and the coaches page must cope with that.
3. **Parking and entrance:** do not mention.
4. **Combine drop-in and free week.** The lead's plan, told to the owner and not objected to:
   one page. `/free-week/` gains a "Visiting from another academy?" section, `/drop-in/` goes
   away and redirects there; fix the nav, footer, sitemap and any links.
5. **Reviews:** use all four that he sent, FULL names (Wilbert Batista, Mina Ibrahim, Dayana
   Jovel, Jansel Zamora), trimmed to their strongest sentences without changing any words
   (typos stay). The last name was partly cut off in his screenshot; he was asked to correct
   it if misread and has not replied on that. Dayana's is the only one from a parent: use it
   on the kids page too. The old `Reviews.astro` showed no real quotes.
6. **Keep** the current lineage style and video style, and **keep the colour switcher**: no
   theme chosen yet. So the "remove preview-only code" work stays parked.

Since answered (see below and section 2): who teaches which class, the waiver, loaner gi,
changing rooms, mat fee (never mention). What is still unanswered is listed once, in section 0.

### Second set of owner answers (about 16:25 UTC)

Loaner gi: yes. Changing rooms: yes. Waiver: yes, signed before the first class. Open Mat: run by
different people (name no coach). Mark teaches night classes only. The free week covers both
people when a parent and child book together. Exact words, what is applied (`faqs.ts`) and what
is still to apply after integration: `docs/audit/owner-answers.md`, last section. (All of it has
since been applied by the integration agent: FAQ, the "Both of us" note on `/free-week/`, the
waiver card in the visiting section, the chat assistant's brief.)

### Third and later answers

- 16:53 UTC: "Mark teaches Saturday, push it live and send me the link".
- 17:02 UTC: remove the sandals; change the program names everywhere; a Holiday Schedule filter
  that says no updates currently ("whenever a holiday comes up we will add updates"); do not
  mention mat fees.
- 17:57 UTC: iPhone screenshot, "what happened to the video, and the scrolling words under?"
- 18:20 to 18:26 UTC, by comment mode: Open Mat is included in the free week; two sentences out
  of Mark's bio; the gap above Programs.
Each is written up in section 2.

## 6. Comment mode (new, live on the preview)

The owner asked for a way to leave comments on the site like in Claude's design tool. Built
and deployed (commit `f70597b`): `src/components/ReviewMode.astro`, `src/server/review.ts`,
`src/pages/api/review.ts`, table `review_notes`, hook in `src/layouts/Base.astro`.

- It turns on for a browser that opens any page with `?review=<REVIEW_KEY>` (`?review=off`
  turns it off). The key is the `REVIEW_KEY` variable on the Railway `web` service. **Do not
  write the key in this public repository.** The owner has the link.
- A yellow "Comment" tab at the left edge; tap it, tap a spot, type, save. Pins show per page.
- To read his notes: `GET https://web-production-9284c9e4.up.railway.app/api/review?key=<key>`
  (read the key with the Railway tool `list-variables`). Each note has the path, position,
  viewport size, what was tapped, the theme and the text. `PATCH` with `{id, done}` marks one
  done; `DELETE` with `{id}` removes it.
- **Check for notes at the start of every session and before ending one**: he uses it. He has left
  12 so far (9 before the polish, 3 at 18:20 UTC); all are applied and marked done. The lead
  found the last three only by chance, an hour after he wrote them.
- The key was also kept in the session's scratchpad, which does not survive; the Railway variable
  is the source.
- Preview-only. Remove before launch (the file header in `review.ts` lists what to delete).

## 7. Belt intro (frozen for this work)

State at commit `cf75a27`, deployed: the first frame is the knot the owner approved (three
puffy folds drawn from his photo). On the first scroll the knot loosens: each fold's outline
and stitching morphs into the plain stretch of strap it stands for. After that only the square,
outlined ends of the two straps move, each travelling back along its own path (plain end first,
then the bar end, the red bar riding with it); then the belt falls and the jacket opens. It
runs both ways with scroll and on every load of the home page.

What the owner said along the way, which any further work must respect: the belt must be
"intact the entire time" (no cut-offs, nothing fading in, no knot "just showing up"); he does
not want it to look like real cloth, just "the movements to be realistic but animated"; and
the first frame must not change. He had not given a verdict on this last version when the
polish work began. An independent frame-by-frame check for cut-offs was started and stopped
to save usage, so that version has only the lead's own review behind it.

## 8. Everything else from this session, oldest first (all deployed)

- **Belt intro** on the home page (owner's idea, 2026-12-09): a tied black belt that unties as
  you scroll and leads into the video hero. He asked that the tie be accurate to how a BJJ belt
  is really tied (looked up and followed). Then: the knot must look "just like the knot in this
  screenshot" (his photo) with nothing else about the look changed; and it must not be one-time
  per link: it unties scrolling down and ties again scrolling up. Then a long run of rejected
  versions; the full story and the rules it left are in section 7.
- **Booking inside the chat**: the site's AI assistant can show the free-week form in the chat
  and book a first class (built by an Opus agent at his request).
- **Phone number (201) 450-6274** everywhere, and Call / Email on separate lines.
- From another session, merged from `feat/phase-1-site`: booking emails with a Google Calendar
  link and `EMAIL_TEST_RECIPIENT`.
- **iPhone framing fix** (commit `d023d1f`): Safari sized photo boxes from the photo's height and
  zoomed the page out. Photos are now laid over their boxes (`.photo-box > img` absolute), plus
  `overflow-x: clip` on html/body. Never reproduced in Chromium; not confirmed by him in words.
- **Coach Darwin's photo** (commit `31de28a`): he sent a podium picture and asked to "crop it
  and make it look professional", then "showcase him winning, but just overall be better quality
  and straight on". A Higgsfield AI upscale was tried (2 credits) and he rejected it: "Just use
  the cropped before photo". So it is a centred, levelled crop with a light sharpen
  (`src/assets/photos/coach-darwin.jpg`, 1200x1500). Do not use an AI-upscaled photo. A sharper
  result needs a better original. Its alt text names no event or medal (his later answer).
- **Google reviews**: the lead could not read Google Maps, Yelp or Facebook from here and
  refused to use anonymous aggregator snippets; he sent four screenshots, transcribed exactly in
  `docs/audit/owner-answers.md`.
- **Comment mode** (section 6), then the polish work (everything above).

## 9. How to work here

- Work on the session's own `claude/...` branch and merge into `main` when the user approves (see section 0); no pull request unless asked. The
  repository is PUBLIC: never commit keys.
- Deploy from a cloud session (no Railway CLI): push, then the Railway tool
  `connect-service-source` on service `web` (`47cc2c31-f33f-443b-9fbf-c863fdb20600`, project
  `89d45b3a-612b-429b-bb69-de4630c376fa`) with repo `Mibrahim930/MarkRamosAcademy`, the branch
  and the new `commitSha`; wait until the page source shows the change (about 40 seconds).
  Check `list-deployments` first: if the newest deployment is from another branch, another
  session deployed in between, so merge it first.
- Only Chromium is available for testing. Anything about Safari or a real iPhone needs the
  owner's eyes, and he reports by screenshot.
- Local test database: `pg_ctlcluster 16 main start`, database `mra_review_test`, user
  `postgres` with a throwaway local password set in this session (reset it with
  `su postgres -c "psql -c \"alter user postgres password '...'\""` if it is gone). Use only
  `@example.com` addresses in bookings.
- During the build a dev server ran on port 4540 (`npx astro dev`) and the pre-polish build on
  4520, for before/after comparison. Neither survives a new session; to compare against the
  pre-polish site, build commit `f70597b` in a separate worktree.
- A stop hook asks for uncommitted changes to be committed and pushed each time a turn ends.

## 10. Other docs

The integration agent updated `docs/HANDOFF.md`, `docs/LAUNCH.md` and `README.md` at about
17:00 UTC (start command `npm start` / `server.mjs`, the new data files and helpers, the merged
drop-in section). They do NOT yet cover what came after: the program renames, the Holiday
Schedule note, Open Mat in the free week, the video going back to H.264, Mark's shorter bio, or
the belt intro's last rewrites and comment mode in any detail. This file is the source for
those until they are folded in.

<!-- AGENT-LOG-START (generated; rerun scratchpad handoff/log.py or edit by hand) -->
## 11. Agent log (updated 2026-12-10 16:01 UTC)

One entry per agent, added as each finishes. Each agent's complete report, item by item in its own words, was in `docs/audit/agent-reports.md` (JSON: `docs/audit/build-reports.json`); both were deleted in the 2026-12-11 clean-up and are in git history (`git show 01d4920:docs/audit/<file>`). Below: what it finished (ids match the deleted `docs/audit/findings.json`), every file it changed, what it left for the owner, its notes for other agents, and what it could not verify. None of this has been built or reviewed by the lead unless section 2 says so.

### Design system (`build:design`): finished

**Finished items:** `interaction-01`, `pages-b-pressable-states`, `interaction-02`, `pages-a-pressable-cards`, `research-pressable-cards-system`, `interaction-03`, `interaction-04`, `interaction-07`, `standards-04`, `interaction-10`, `interaction-11`, `interaction-13`, `pages-b-mobile-menu`, `pages-b-footer`, `pages-a-footer-details`, `interaction-14`, `interaction-16`, `standards-12`, `organisation-style-tokens`, `organisation-belt-rendering`

**Files changed:** `src/styles/global.css`, `src/components/Header.astro`, `src/components/Footer.astro`, `src/components/Faq.astro`, `src/components/ThemeSwitcher.astro`, `src/layouts/Base.astro`, `src/components/ui/Icon.astro`, `src/components/ui/ExternalLink.astro`, `src/components/ui/BeltBar.astro`

**Skipped / waiting on the owner:**

- `research-cta-verb-labels`: It conflicts with the brief, which says the tight header button and the phone bar read 'Free week' and every other button reads 'Book my free week'. So the header and phone bar keep 'Free week' / 'Call us'. Every other free-week button in my files now reads 'Book my free week' (the footer's 'Start your free week' changed, and the phone menu's button uses it). If the owner wants a verb on the header ('Book free week'), that is his call.
- `standards-12 (favicon.ico)`: public/ is not one of my files. Someone who owns public/ needs to generate a 16/32px favicon.ico from public/favicon.svg. site.webmanifest declares theme_color #0b0b0b while the header is white in classic; set it to the chosen theme's --bg once the owner picks a theme.
- `interaction-16 (c) og.png`: public/og.png is not one of my files, and redoing it is a design job that needs the owner's chosen theme and photo.

**Notes for the other agents (not all acted on; the integration agent must go through them):**

PRESSABLE SYSTEM (global.css, documented in the comment at the top of the 'Pressable boxes' section). Pick ONE per control:
- .btn (+ .btn-primary / .btn-outline): buttons, already pressable. On .on-hero and .on-dark bands, .btn-primary uses the accent colour.
- .pressable: behaviour only (rise, press, sink), for a non-card box with its own colours.
- .card-link: a whole box that is ONE link. Put it on the <a>. It brings a 2px ink border, a 6px rise, a pointer cursor and no underline; keep .card if you want the surface background. Optional children: <span class="card-arrow" aria-hidden="true">...</span> nudges right on hover and focus, and a PhotoSlot photo zooms slightly. A <span class="btn ..."> inside an a.card-link is decoration and rides with the card. Home program cards: replace 'card group flex ...' with 'card card-link flex h-full flex-col', and replace the arrow span's 'inline-block transition-transform group-hover:translate-x-1.5' with 'card-arrow'. 'Not sure where to start?' tile: add 'card-link' (it keeps on-hero bg-hero; its block stays page ink).
- .card-link + .stretched-link: for a card with a main link AND another control (the /programs/ articles). Put class="card card-link" on the <article> and class="stretched-link" on the h2's <a>. Every other a, button, input, select, textarea, label or summary inside is lifted above the cover automatically: no z-10 needed. The card draws the focus ring and rises when the main link has focus.
- .tap: small non-moving controls (icon buttons, toggles, rows). Hover and press tint with the text colour, so it works on any band. The marquee Pause/Play button in index.astro should get 'tap cursor-pointer'. .chip and .choice already behave this way (hover and press tint, ring on the whole .choice box, disabled style): do not add .tap to them.
- .inset-focus: for controls flush with the screen edge; the ring is drawn inside and the box does not move.
- Informational boxes (.card alone) must have no hover.

SHARED COMPONENTS in src/components/ui/:
- Icon.astro name='arrow-right|external|plus|chevron-right|phone|pin' (size from class, default 1em, aria-hidden).
- ExternalLink.astro: <ExternalLink href={...} class="link">Label</ExternalLink> for EVERY target=_blank link; it adds the icon and '(opens in a new tab)' for screen readers. Still to convert: index.astro, Reviews.astro, MapEmbed.astro, contact.astro.
- BeltBar.astro: <BeltBar rank="black" stripes={4} class="mt-5 max-w-sm" />; rank is white|blue|purple|brown|black, size is sm|md|lg (lg = 18px, like Lineage). coaches.astro should drive it from coach.belt (brown and purple, no stripes, replacing the bg-[#6b4226] / bg-[#6b2fa0] / bg-[#111] branches). index.astro:194 and Lineage.astro's .lineage-belt should switch to it; the legacy empty <div class='belt'> still draws Mark's belt until then. Logo.astro and the examples (LineageScroll, LineageExplore, LineageCards) can use var(--belt-red) / var(--belt-black) instead of #c8102e / #111.

TOKENS:
- Layers: --z-raise, --z-header, --z-mobile-bar, --z-preview, --z-chat-launcher (55), --z-menu (58), --z-chat-panel (60), --z-intro (70), --z-skip (100). The ChatWidget owner should use z-index: var(--z-chat-launcher) and var(--z-chat-panel) in place of 55 and 60, and replace max-width: 767.98px with (width < 48rem). In markup write z-(--z-header).
- Breakpoint: phone = below 48rem. Write md: in markup, @media (width < 48rem) in CSS and matchMedia('(width < 48rem)') in JS (index.astro:280, coaches.astro:117, examples.astro:172 and the examples' 768px queries should change).
- Motion: --dur-fast, --dur, --dur-slow, --ease-out. Also --lift, --lift-card, --sink, --header-h (sticky header height; scroll-padding and the phone menu read it), --select / --select-ink, and the dark-line colour (border-dark-line).

PAGE OWNERS:
- free-week.astro:70 can drop scroll-mt-28: html scroll-padding-top plus the focus handler in Base.astro now keep fields clear of the header.
- The phone bar now has data-quick-actions and sits right after <Header/> in the page.
- The header gets data-site-header and data-open while the phone menu is open, and html gets data-scroll-lock.
- window.mraSyncThemeColor() updates the theme-color meta; call it if anything else changes the theme.
- Anyone who opens a full-screen layer should avoid putting inert on the header while the phone menu is open.

**Could not verify:**

- I could not check a real iPhone or Safari. Touch was checked only with Playwright's hasTouch/isMobile emulation in Chromium. That covers sticky hover and the menu; the iOS :active fix (the touchstart listener) and theme-color in Safari's bar are untested.
- The smooth FAQ opening needs ::details-content, which Firefox and Safari may not support; they fall back to opening instantly, and I did not test them.
- axe: 0 violations on /, /first-class/, /coaches/ (390 with the phone menu open) and /contact/, in all six themes at 390 and 1440. I did not run it on every route or at 820.
- The tab walk found zero covered focus stops on 5 routes at 390, 820 and 1440, but it only tests the centre point of each element.
- Focus and hover screenshots were looked at for the CTA band (all six themes), footer and FAQ (classic, electric, harbor), and the injected test cards (classic, electric). Sky, citrus and burgundy were not looked at on light pages.
- The legacy .belt on coaches and home now draws fixed black instead of the theme's ink; I did not take a screenshot of it on those pages.
- I did not run a production build, as instructed.

### Data and content (`build:data`): finished

**Finished items:** `organisation-kids-audience-field`, `organisation-coach-facts-source`, `organisation-first-visit-copy`, `organisation-photo-keys`, `organisation-copy-consistency`, `organisation-type-duplication`, `pages-b-copy-us-english`, `research-class-hours-split`, `standards-09`, `pages-a-photo-sizes`, `standards-13`, `pages-b-coaches-photos`, `pages-a-head-coach-tablet`, `research-connect-coaches-programs-classes`

**Files changed:** `src/data/coaches.ts`, `src/data/programs.ts`, `src/data/schedule.ts`, `src/data/site.ts`, `src/data/lineage.ts`, `src/data/faqs.ts`, `src/data/photos.ts`, `src/data/firstVisit.ts`, `src/assets/photos/coach-mark-ramos.jpg`, `src/components/PhotoSlot.astro`, `src/components/ContactLines.astro`, `src/components/ui/InfoBulletList.astro`, `src/components/ui/InfoAddress.astro`, `src/components/ui/InfoClassHours.astro`, `src/lib/contracts.ts`, `src/lib/photo-sizes.ts`

**Skipped / waiting on the owner:**

- `organisation-kids-audience-field (age range)`: Owner question: what age range do the kids classes cover (the booking form accepts 3 to 17, and adult programs say 14 and up), and are the kids split into age groups? Until then the kids eyebrow reads 'For kids. No experience needed.'
- `research-connect-coaches-programs-classes (confirmation)`: Owner question (HANDOFF open item 8): does Mark also teach the weekday morning classes, does Darwin teach both Tuesday gi and Friday no-gi mornings, who teaches Saturday 11:30am BJJ (the rule gives Mark), and who runs the Sunday Open Mat (the rule gives no coach)? The helpers follow the recorded decision. The audit advises not showing coach names publicly until the owner confirms.
- `organisation-photo-keys (Darwin facts)`: Owner question: Darwin's podium photo banner says IBJJF New Jersey Fall International Open 2025, but his listed honor is 'Gold, Jiu Jitsu World League New Jersey Open (2024)'. Which results are right, should both be listed, and what is his surname? Both texts are unchanged.
- `standards-09 (which hours Google shows)`: Owner question: should Google show class blocks (what the data now produces), or staffed open hours? I also chose to merge classes 60 minutes or less apart (Monday and Thursday show 4:30–7:30pm). That is the `gap` argument of hoursFrom if the owner wants the exact class times.
- `organisation-coach-facts-source (wording)`: The unverified honors and claims stay exactly as worded, as instructed. They now all live in coaches.ts (honors, bio, headline, headCoachCopy) for the owner's correction.

**Notes for the other agents (not all acted on; the integration agent must go through them):**

Data is ready. No page shows anything different yet, apart from these: the kids eyebrow, the 'colored', 'practice' and 'traveled' spellings, the FAQ wear answer, and Mark's new photo crop.

DEPRECATED but still working (move off them, then they can be deleted):
- Coach.honours: use Coach.honors.
- PhotoSlot `label=`: use `photo="<id>"`.
- legacyPhotoLabels in photos.ts.
- hoursFrom()[].opens and .closes: use .blocks.

PHOTOS (any page with PhotoSlot):
- Use `<PhotoSlot photo="..." sizes={photoSizes.X} />` with `import { photoSizes } from '../lib/photo-sizes'`. Ids:
  - index hero: rashguard-back
  - first-class: team-with-kids
  - drop-in: nogi-rolling
  - coaches and programs: keep passing coach.photo or p.photo
- Presets:
  - index program grid (index.astro ~119): programCard
  - programs/index.astro:26: programRow
  - programs/[slug].astro:56: programAside
  - coaches.astro:44 and first-class.astro:73: narrowColumn
  - index head coach (~190) and drop-in.astro:57: halfColumn. If index moves the head-coach section to md:grid-cols-2, change halfColumn's min-width to 768px in photo-sizes.ts, or tell me.
- coaches.astro (pages-b-coaches-photos): every photo should sit in the 0.8fr column. Swap the template on odd rows: `i % 2 === 1 ? 'lg:grid-cols-[1.2fr_0.8fr]' : 'lg:grid-cols-[0.8fr_1.2fr]'`.
- Head-coach tablet: the new crop already frames Mark well at 4:3, so 'md:grid-cols-2' plus aspect-[4/5] from md is optional polish.

COACH FACTS (index.astro, coaches.astro):
- index.astro:22-27: `const credentials = [...headCoach.headline!, { figure: String(site.founded), label: 'Teaching in New Jersey since' }]`.
- index.astro:195 and coaches.astro:50-75: render `coach.rankLine`.
- Belt bar: `coach.belt` and `coach.stripes` (feeds BeltBar if the belt workstream builds it).
- Honors lists (index.astro:197-206, coaches.astro:83-90): `<InfoBulletList items={coach.honors} columns />` from src/components/ui/InfoBulletList.astro.
- coaches.astro:29 meta description: `description={headCoachCopy.coachesPageDescription}`.
- coaches.astro:22 JSON-LD award: `head.honors`.
- coaches.astro:82 heading: 'Competition honours' becomes 'Competition honors'.
- Hero h1 (index.astro ~44 and ~59) is site.tagline with highlight spans. Keep it in step with headCoachCopy.tagline.
- Use `import { headCoach } from '../data/coaches'` instead of coaches[0].

CONNECT COACHES / PROGRAMS / CLASSES (research-connect):
- coaches.astro: put `id={coach.slug}` on each <article>. Add 'Teaches' using `classesTaughtBy((await getSchedule()).classes, coach.slug)`, each row shown as `${dayNames[c.day]} ${formatTimeRange(c.start, c.end)} ${c.name}`. Add a button `See ${coach.firstName}'s classes` linking to coachScheduleHref(coach.slug).
- ScheduleTable.astro:110: also read `?coach=` and filter rows where `coachFor(c)?.slug === preset`. For each row, add the muted line `with ${coachFor(c)?.firstName}` (skip when undefined).
- programs/[slug].astro aside: add 'Taught by' from `coachesFor(program.slug)`, showing title, name and rankLine, linking to coachHref(c.slug). This replaces the old kids audience credit.
- server/chat.ts: add the coach to each schedule line via coachFor(c), and 'Teaches: …' per coach.
- Owner confirmation is still pending; see skipped.

HOURS (footer, contact page, Base.astro):
- Footer.astro:37-46 and contact.astro:41-50: replace the <dl> with `<InfoClassHours short ddClass="dark-muted" />` (footer) and `<InfoClassHours dtClass="font-semibold" />` (contact) from src/components/ui/InfoClassHours.astro. Drop their hoursFrom/getSchedule imports. Rename both headings to `cta.classTimes` ('Class times').
- Base.astro (standards-09):
  - line 16: `import { openingHoursSpecification } from '../data/schedule';`
  - line 40: `const schedule = await getSchedule();`
  - lines 69-76: `openingHoursSpecification: openingHoursSpecification(schedule.classes),`
  - dayNames is then unused there.

ADDRESS (organisation-repeated-markup):
- Two-line address (index ~246, contact ~60, Footer ~27): `<InfoAddress />`.
- One-line address (ChatWidget:24, server/chat.ts:98, emailTemplates.ts:68, MapEmbed:18, privacy:36, booking/[token]:21): `fullAddress` from site.ts.

FIRST VISIT (organisation-first-visit-copy):
- index.astro:30: showUpStep.
- first-class.astro:36-41: bringList, with InfoBulletList; the timeline 'when' can use `${arriveEarlyMinutes} minutes before`.
- booking/[token].astro:98-99: arriveLine. The fallback becomes checklist.slice(1).join(' ').
- emailTemplates.ts:94 and 286-288: arriveLine and checklist.
- ics.ts:80: oneLine.
- Check the dry-run email output afterwards.

CTA LABELS AND COPY CONSISTENCY:
- Use `cta.freeWeek` for every 'Book my free week'. Footer.astro:20 'Start your free week', Lineage.astro:47 'Start free' and the chat form title 'Book your free week' all become cta.freeWeek.
- Header button and phone bar: cta.freeWeekShort and cta.call.
- First-class eyebrow, buttons and breadcrumb: cta.firstClassGuide.
- Time ranges: formatTimeRange(start, end) gives '6:30pm – 7:30pm' (tables: ScheduleTable:55, programs/[slug]:74, BookingCard:45, admin/schedule:219). formatTimeRange(start, end, 'words') gives '6:30pm to 7:30pm' (free-week:108, bookingForm.ts:63, emailTemplates.ts:65, booking/[token]:19, chat.ts:128).
- Still to do in pages:
  - schedule.astro:11 meta description promises Judo and competition training, which are not on the timetable.
  - admin/schedule.astro:52 and 275-287 still say 'sample'; it should be 'built-in timetable'.
  - Footer.astro:17 should use site.name.
  - Title-case rule for <title> elements.

TYPES (organisation-type-duplication):
- server/types.ts:5-6: `export type { Who, Experience } from '../lib/contracts'`. Type Slot.style and Booking.style as Style (cast at the DB row mapper).
- validation.ts:24 and :46, and bookingForm.ts:70: z.enum(WHO) and z.enum(EXPERIENCE).
- admin/schedule.astro:27: z.enum(STYLES). programs.ts now exports programSlugs for its line 15.
- free-week.astro:169-171 and ChatWidget.astro:296-298: render the options from EXPERIENCE_OPTIONS.

US SPELLING (pages-b-copy-us-english), visible strings still in other files:
- first-class.astro:23 'practise' and :40 'jewellery' (gone if it switches to bringList).
- drop-in.astro:37 'Travelling'.
- privacy.astro:150 and :158 'recognise' and 'colour'.
- coaches.astro:82 'honours'.
- 'Cancelled' and 'Cancelling' in booking/[token].astro, emailTemplates.ts and api/booking/[token]/cancel.ts (display text only; the DB status value stays 'cancelled').
- ThemeSwitcher 'Colours:' label (preview-only).

DOCS: docs/HANDOFF.md section 4 and LAUNCH.md still describe photos.ts as a 'label → image map' with striped placeholders. Whoever owns the docs should update that.

**Could not verify:**

Pages do not use InfoClassHours, InfoAddress, InfoBulletList, the photoSizes presets or the coach helpers yet. I checked the components by rendering them through the Astro container API on the dev Vite config, not on a real page. I checked the data helpers by bundling them with esbuild and printing their output. Running `npx esbuild` downloaded esbuild 0.28.2 into the npx cache; package.json and node_modules are untouched. I could not run `astro check`, because typescript and @astrojs/check are not installed, so the new types (PhotoId, Style, CoachSlug, the satisfies clauses) are not machine-checked. All 15 public routes return 200 on :4540 and no placeholder is rendered. No axe run was needed: PhotoSlot's markup is unchanged for existing photos. While I was adding PhotoSlot's new import, the dev server could not load it and pages with photos returned 500 for about a minute; touching the file fixed it. The full-page look of the Mark crop at 1024 to 1280, and on a real iPhone, was not checked.

### Server and performance (`build:server`): finished

**Finished items:** `standards-01`, `standards-02`, `standards-03`, `standards-05`, `standards-06`, `standards-07`, `standards-08`, `organisation-api-boundaries`

**Files changed:** `server.mjs`, `package.json`, `package-lock.json`, `astro.config.mjs`, `src/middleware.ts`, `src/server/policy.mjs`, `src/server/nodeListener.mjs`, `src/server/canonical.ts`, `src/server/images.ts`, `src/server/http.ts`, `src/server/schemas.ts`, `src/server/content.ts`, `src/server/db.ts`, `src/pages/api/csp-report.ts`, `src/pages/api/slots.ts`, `src/pages/api/health.ts`, `src/pages/api/cron/run.ts`, `src/pages/api/booking/[token]/cancel.ts`, `public/video/mra-reel.av1.v1.mp4`

**Skipped / waiting on the owner:**

- `organisation-api-boundaries (b)`: Adding try/catch to src/pages/api/review.ts: I was told never to touch that file.
- `organisation-api-boundaries (a) remainder`: book.ts, chat.ts and server/chat.ts are not mine. Their json/fail/callUs/contactLine copies still need replacing, see notes.
- `standards-05 (c) page part`: The noindex prop on Base.astro and the 404.astro description belong to other engineers. The header side (X-Robots-Tag noindex on every 404) is done.
- `standards-08 (1)(2) markup`: The <source> elements and the effectiveType skip in VideoHero.astro belong to another engineer. The AV1 file is ready; a 480p H.264 version was not made because it is visibly lower quality.

**Notes for the other agents (not all acted on; the integration agent must go through them):**

START COMMAND: package.json `start` is now `node ./server.mjs`. It needs dist/ (from npm run build) and reads src/server/nodeListener.mjs and src/server/policy.mjs at runtime, both of which are in any checkout. `compression` is now a dependency, so it is installed by npm ci on Railway. `npm start` after `npm run build` on a fresh checkout should work but has NOT been run (I was not allowed to build). `npm run preview` is unchanged. Known limitation: the exported adapter handler builds its fallback request origin with the config port (4321) rather than the runtime PORT. That only matters for Host headers that are not in allowedDomains.

INTEGRATOR CHECKS after `npm run build`:
1. `node /tmp/claude-0/s/211289017676/scratchpad/build/server/check-listener.mjs` (no build or DB needed)
2. `PORT=4399 HOST=127.0.0.1 npm start` (or `PORT=4399 HOST=127.0.0.1 node server.mjs`)
3. `bash /tmp/claude-0/s/211289017676/scratchpad/build/server/check-production.sh http://127.0.0.1:4399`
check-production.sh covers: br/gzip on HTML, CSS, JS and JSON; immutable /_astro; security headers on static files; CSP headers; HSTS via X-Forwarded-Proto; video and og cache lifetimes, with no cache lifetime on a /video 404; video Range 206 and no compression; slash and Wix redirects; 404 noindex; every emitted /_image returns 200, while oversized, avif and q= requests return 400; a 300 KB chunked body is refused; the chat response is not compressed.
Also check by eye that chat replies still stream token by token in production.

FOR book.ts OWNER: import { json, fail, callUs, bodyTooLarge } from '../../server/http' and delete the local copies. Before request.text(), add `const tooLarge = bodyTooLarge(request, MAX_BODY_BYTES); if (tooLarge) return tooLarge;`. The adapter now caps every body at 128 KB, so the 10 KB check no longer buffers unbounded input.

FOR chat.ts / server/chat.ts OWNER: use json and contactLine from src/server/http.ts. Its NO_FORM_REPLY can use callUs.

FOR admin pages OWNER: import ClassInput from src/server/schemas.ts in admin/schedule.astro, and AnnouncementInput (plus ANNOUNCEMENT_MAX) in admin/announcement.astro, instead of their local copies. content.ts now validates stored rows with the same schemas, so the copies must not drift.

FOR review.ts (owner): its handlers have no try/catch (organisation-api-boundaries b).

FOR Base.astro / 404.astro OWNER (standards-05c): add a `noindex` prop. When it is true, render <meta name=robots content=noindex> and omit the canonical tag. Pass it from 404.astro along with its own description. The X-Robots-Tag noindex header is already sent on every 404.

FOR [slug].astro and booking/[token].astro: they use Astro.rewrite('/404'). canonical.ts exempts /404, so no change is needed.

FOR VideoHero.astro OWNER (standards-08): put `<source src="/video/mra-reel.av1.v1.mp4" type='video/mp4; codecs="av01.0.05M.08"'>` before the existing H.264 source. It is 3.5 MB vs 5.5 MB at the same 720x1280 quality. Browsers without AV1 (older iPhones) skip it and fall back to H.264. Also consider skipping autoplay when navigator.connection?.effectiveType is slow-2g, 2g or 3g. If the H.264 file is renamed to mra-reel.v1.mp4, the server caches it for a year (any *.vN.* under /video/ is treated as immutable); unversioned names get one day.

IMAGES: when a component asks <Image>/getImage for a new width, add it to RENDER_WIDTHS in src/server/images.ts, or /_image returns 400 (logged as `[image] refused`). Only WebP output is allowed. Photos must live in src/assets.

CSP ENFORCEMENT (what must change first): the inline scripts in production HTML, measured on 4520, are:
- Base.astro theme bootstrap (every page)
- the hero 'decided before layout' classic script (home)
- BeltIntro's 43 KB classic script (home)
- the Astro-inlined module scripts: Header menu, VideoHero, ScheduleTable, LineageScroll, MapEmbed, ThemeSwitcher, marquee
JSON-LD is not executed and needs no change. Options: enable Astro's security.csp (it hashes the scripts it renders and emits a <meta> policy; keep our header for frame-ancestors and report-uri), or move each script to an external module. style= attributes (29 on home) keep 'unsafe-inline' for style-src. Turnstile and the Google map iframe are already allowed. Then copy contentSecurityPolicy into the enforced header in src/server/policy.mjs. Watch the `[csp]` lines in the Railway log for a few days first.

HANDOFF.md should mention: server.mjs is the start entry; the /api/csp-report endpoint; RENDER_WIDTHS; ALLOW_INDEXING=true now also redirects markramosacademy.com and *.up.railway.app to www (not /api/*), so set up the bare domain on Railway as a second domain as LAUNCH.md says, and it will 301.

**Could not verify:**

Nothing that only exists in production was run, because I could not build or start servers: compression and static-file headers in the real dist, the adapter's chunked-body limit, the in-memory /_image cache, and the /_astro href matching in the build (it matched in dev, and the hashed names on 4520 have the shape the glob metadata produces). Those are covered by check-production.sh, which has not been run. I could not see the dev server's console, so the `[csp]` and `[image]` log lines were not seen there. The CSP endpoint answered 204. The content.ts fallback was tested only with a fake database, not by breaking the local test DB, because direct DB access was denied. Turnstile under the report-only policy was not tested (it is not configured locally). AV1 playback was checked only in Chromium, not on Safari or iOS devices.

### Programs and schedule pages (`build:programs`): finished

**Finished items:** `pages-a-programs-index-uneven`, `pages-a-program-hero`, `pages-a-program-classtimes`, `pages-a-schedule-phone`, `pages-a-schedule-desktop`, `pages-a-schedule-copy`, `research-bookable-schedule`, `interaction-09`, `research-phone-schedule-today-first`, `research-kids-page-for-parents`, `standards-11`

**Files changed:** `src/components/ScheduleTable.astro`, `src/pages/schedule.astro`, `src/pages/programs/index.astro`, `src/pages/programs/[slug].astro`, `src/server/classLinks.ts (new)`, `src/lib/schedule-display.ts (new)`, `src/components/ui/Timeline.astro (new)`

**Skipped / waiting on the owner:**

- `research-kids-page-for-parents (ages)`: Owner question: what age range do the kids classes take, and are they split into age groups (for example 4–6 and 7–13)? No age is shown until he answers. The data engineer should add an optional `ages?: string` to Program and leave it unused until then.
- `research-kids-page-for-parents (parent FAQ answers)`: Owner question: answers to parent FAQs such as the minimum starting age, a shy child and loaner gear. Only the existing 'Is jiu-jitsu safe for my child?' entry can be tagged now.
- `research-bookable-schedule part 3 / interaction-09 part 2`: The free-week.astro form reading ?who and ?slot belongs to the booking engineer. Today on 4540 the links land on /free-week/ with nothing preselected, so the booking still works but the visitor has to choose again.
- `pages-a-program-classtimes ('Ask in the chat' button)`: ChatWidget has no public way to open it (no hook or event), so I did not add a dead button. See notes.
- `pages-a-program-hero (programs.ts eyebrow split)`: programs.ts is not mine. I build the parallel eyebrow from `audience` with programEyebrow(), which needs no data change.

**Notes for the other agents (not all acted on; the integration agent must go through them):**

NEW FILES (I created them; they are not in anyone's owned list):
- src/server/classLinks.ts: classBookings(classes, now) returns c => {href, date, when} | undefined. Also slotHref(slot), whoFor(program) and freeWeekHrefFor(program) ('/free-week/?who=child|adult').
- src/lib/schedule-display.ts: audienceTag, splitClassName, programEyebrow, usualStyle.
- src/components/ui/Timeline.astro: steps [{when?, title, text}].

BOOKING ENGINEER: links are /free-week/?who=adult|child&slot=YYYY-MM-DDTHH:MM, where the slot value matches the radio value `${date}T${start}` exactly. Program heroes send only ?who=. Today on 4540 nothing is preselected yet.

HOME PAGE (index.astro) OWNER: ScheduleTable keeps working with no props. It now has pressable bookable classes, Monday-first columns on desktop, today-first order below lg, and controls hidden without JS. For the 'Next classes' phone list from research-phone-schedule-today-first, use <ScheduleTable phoneView="next" />. Below md it shows the next 6 bookable classes plus a 'See the full week' button, and hides the grid and chips. The existing 'Open the full schedule' link then repeats that button on phones; consider md-only for it.

DESIGN ENGINEER (global.css): the .photo-box.photo-flow rule is now unused anywhere and can be deleted. The sticky day picker uses z-(--z-raise) so it sits over the pressable class boxes. If you would rather have a named --z-sticky token, add it and I will switch.

DATA ENGINEER:
- Add `programs?: ProgramSlug[]` to Faq and tag 'Is jiu-jitsu safe for my child?' with ['kids']. [slug].astro already renders tagged entries with FAQPage JSON-LD.
- Add `ages?: string` to Program, left unused until the owner gives the range.
- Consider moving the kids first-class steps (in [slug].astro frontmatter, built from firstVisit and programs data) into firstVisit.ts.

FIRST-CLASS OWNER: ui/Timeline.astro is the same markup as the /first-class/ 'What happens' list. Switch to <Timeline steps={timeline} class="mt-8" /> to drop the duplicate.

CHATWIDGET OWNER: if you expose a way to open the chat (for example window.mraOpenChat() or a [data-open-chat] button hook), program pages with no class times could offer 'Ask in the chat'.

COACHES PAGE OWNER: ?coach=<slug> now works on /schedule/. It filters to that coach's classes and shows 'Showing Darwin's classes.' with a 'Show all classes' button. Each class row also says 'with {firstName}'. /programs/<slug>/ 'Taught by' links to /coaches/#<slug>, so the articles need id={coach.slug}.

**Could not verify:**

I did not run npm run build or astro check, so there was no type check. The free-week preselection end to end is not checked: that form does not read the parameters yet. I did not test touch devices or a real screen reader; I checked aria and sr-only text in the DOM, and axe reports zero violations on /schedule/ (plus ?program=kids and ?coach=darwin), /programs/, adults, kids and judo at 390 and 1440. Themes other than the default were not screenshotted. I did not look at 820 for the program pages (only /schedule/ and /programs/ at 820). Reduced motion relies on the global pressable rules; I did not emulate it.

### Home page (`build:home`): finished

**Finished items:** `pages-a-hero-pause-overlap`, `interaction-08`, `pages-a-home-length-schedule`, `pages-a-home-programs-grid`, `pages-a-stats-strip`, `pages-a-map-card`, `pages-a-lineage-length`, `pages-a-button-groups-phone`, `research-reviews-above-lineage`, `research-inside-the-academy-gallery`, `organisation (handover items in my files)`

**Files changed:** `src/pages/index.astro`, `src/components/examples/VideoHero.astro`, `src/components/examples/LineageScroll.astro`, `src/components/Lineage.astro`, `src/components/Reviews.astro`, `src/components/MapEmbed.astro`, `src/components/home/NextClasses.astro`, `src/components/home/ValuesMarquee.astro`, `src/components/home/PlayPauseIcon.astro`, `src/components/home/PhotoStrip.astro`, `src/components/home/RatingLink.astro`

**Skipped / waiting on the owner:**

- `interaction-17`: The lead said to skip it: the owner wants things solid, and a scroll reveal can be added later if he asks.
- `pages-a-home-programs-grid (part 3: Judo photo)`: Needs the owner. The Judo card's empty-mats photo is set in programs.ts (data engineer's file), and no real Judo photo exists. Reusing another program's photo would repeat it in the same grid. Question for the owner: can you send a photo of a Judo class or throw practice? (Also still open, HANDOFF item 9: keep the Judo and Competition programs at all, given they have no classes on the timetable?)
- `pages-a-map-card (static map image)`: Needs the owner. A pre-rendered OpenStreetMap picture needs a tile export (no network route was set up for it) and an attribution decision, and the audit notes the owner may prefer no image. I drew a street grid as decoration instead. Question for the owner: do you want a real map picture (OpenStreetMap, with credit) in place of the drawn grid?
- `research-reviews-above-lineage (quotes, review URL)`: Needs the owner. Real quotes need the owner's permission and text (HANDOFF item 10), and pointing 'Read the reviews' at the Google review list (plus a 'Members: leave a review' writereview link) needs the Google Business Profile place ID. Questions: can you send 3 Google reviews we may quote (first name + last initial, and whether they are a parent or a member since a year)? What is the Google Business Profile place ID? Is 5.0 still the rating?

**Notes for the other agents (not all acted on; the integration agent must go through them):**

BELTINTRO (owner-directed, lead please pass on): when an in-page # link is clicked while the intro is active, endNow() (hashchange) does an instant scrollTo(y - cut), and that cancels the browser's smooth scroll to the target. The page then lands near the top, not on the section. Measured: a mouse click on the hero's rating link ended at scrollY 128 with #reviews still 5,214px below. Keyboard use was fine, because Tab had already ended the intro. I worked around it only for my link: RatingLink.astro adds a one-time hashchange listener that runs after BeltIntro's and calls scrollIntoView on #reviews. The real fix belongs in BeltIntro: after endNow(), scroll to document.getElementById(location.hash.slice(1)). Then my workaround can be deleted.

DESIGN ENGINEER (global.css):
(1) Please add a shared .btn-row: flex, wrap, gap .75rem, and below 40rem each .btn becomes full width (flex 1 1 100%). Also add white-space: nowrap to .btn. index.astro uses the class string 'flex flex-wrap gap-3 max-sm:*:w-full' (const btnRow, marked TODO) until then. CtaBand.astro:20, programs/[slug].astro:26 and programs/index.astro:30 should use .btn-row; CtaBand's pair is still ragged on phones.
(2) The global reduced-motion rule '.marquee [data-marquee-toggle]{display:none}' sits in a layer, so a component's own unlayered display rule beats it. ValuesMarquee hides its toggle itself for reduced motion. Worth knowing for any other component that styles [data-marquee-toggle].
(3) A 'pause'/'play' pair in ui/Icon.astro could replace home/PlayPauseIcon.astro later. It is in home/ only because I may not edit ui/.

DATA ENGINEER (photo-sizes.ts):
(a) index.astro's head-coach section is now md:grid-cols-2, so halfColumn's min-width should become 768px (its comment says so). Measure at 820: about 370px.
(b) Below 640px programCard is now a 112px thumbnail (the row layout), so its last value should be about 112px, not 100vw. As it is, phones download the 1200w file.
(c) Please add stripTile: '(min-width: 640px) 360px, 80vw' for home/PhotoStrip.astro. It is a local const there, marked TODO.
(d) programs.ts judo photo ('mats') is the weakest image. Swap it if the owner sends a better one.

BOOKING ENGINEER: home links are /free-week/?who=child|adult&slot=YYYY-MM-DDTHH:MM, built from upcomingSlots. Kids classes give who=child, everything else who=adult. I checked that the slot is preselected.

LEAD: home section order is now hero, values strip, credentials, programs, Inside the academy, three steps, next classes, head coach, reviews, lineage, FAQ, find us, CTA. Same-colour neighbours are separated by border-t lines (strip, lineage, FAQ). MapEmbed's default class changed to 'min-h-72 sm:aspect-[4/3]', and it no longer shows the address or an 'Open in Google Maps' button, because both pages that use it (home, /contact/) show those next to it. /contact/ was checked at 1440. LineageScroll's shorter track also applies on /coaches/. The lead's snapshot commit d152daf already contains most of my files. Only the last LineageScroll media-query tweak (min-width: 1024px written as width >= 64rem) is uncommitted.

**Could not verify:**

I could not see the standard variant (SITE_VARIANT not 'interactive'): the dev server runs interactive and I may not restart it. That leaves unseen in a browser: the photo hero (tagline highlight, button row, RatingLink), the static Lineage.astro (BeltBar, lineage.ts data, and whether the full-width 'Book my free week' button wraps to two lines in its 1/6 column at lg), and the two-photo strip. They compile, because the dev server compiles the whole file, but they were not rendered. Not tested in real Safari/iOS or Firefox. The AV1 choice and the slow-connection rule were only exercised in Chromium (it picked AV1); the H.264 fallback path after an AV1 error was not triggered. The tick-by-tick wheel test was synthetic Playwright wheel events, not real trackpad momentum. axe was run on the home page only (0 violations in classic, sky and electric at 390 and 1440), not on /contact/ or /coaches/, which also use my changed components. I looked at /contact/ only at 1440 for the new map placeholder. The theme switcher (preview only) covers the hero rating line on phones; it is removed at launch.

### Booking (`build:booking`): finished

**Finished items:** `pages-b-form-errors`, `interaction-05`, `interaction-06`, `pages-b-slot-labels`, `pages-b-form-flow`, `pages-b-form-nodb`, `pages-b-booking-page`, `interaction-15`, `interaction-12`, `organisation-booking-rules-shared`, `lead-note: ?who= / ?slot= links`, `book.ts server helpers`

**Files changed:** `src/lib/booking-rules.ts`, `src/pages/free-week.astro`, `src/pages/booking/[token].astro`, `src/pages/api/book.ts`, `src/server/bookingForm.ts`, `src/components/ChatWidget.astro`

**Skipped / waiting on the owner:**

- `pages-b-form-flow (d) wording`: Question for the owner: when 'Both of us' book, the booking holds one class. Does the free week cover both people, and should the other person book their own first class, or just come to any class that week? I used only factual wording ('One booking is one class. Kids classes are for your child; the other classes are for you.') and did not promise anything about the second person.
- `pages-b-booking-page (c) copy`: 'Call us or come by to talk about membership' follows the decision that memberships are handled in person. The owner may want different wording.

**Notes for the other agents (not all acted on; the integration agent must go through them):**

STILL DUPLICATED (organisation-booking-rules-shared): (1) src/server/validation.ts still has its own literals: 60 max, the 3/17 age range, the phone regex with 10-15 digits, and messages such as 'Enter an age from 3 to 17.'. Its owner should build them from CHILD_AGE, NAME_MAX, EMAIL_MAX, PHONE_MAX, PHONE_CHARS, isPhoneWellFormed and FIELD_MESSAGES in src/lib/booking-rules.ts. (2) src/server/slots.ts still defines suitsAudience. Its owner should replace it with `export { suitsAudience } from '../lib/booking-rules'`; findSlot/upcomingSlots then use the shared one. bookingForm.ts already imports it from booking-rules. (3) The chat script keeps its own `type Who` and `WHO` array and the stage logic; I did not touch them, to avoid restructuring.
ThemeSwitcher owner (design engineer, preview only): on /free-week/ step 2 on phones, the theme switcher (bottom-3, because the page has hideMobileBar) covers the Back button of the new pinned bar. Please lift it when `body:has([data-booking-bar][data-pinned])` matches, the same way ChatWidget now does (bottom-20).
global.css owner: the [aria-invalid] field style lives scoped in free-week.astro and as :global in ChatWidget. If you want one rule in global.css (`.field :is(input,select)[aria-invalid='true'] { border-color: var(--brand-text); box-shadow: inset 4px 0 0 var(--brand-text); }`), tell me and I will drop both local copies. The pinned bar uses z-index var(--z-raise); there is no dedicated sticky-bar token.
classLabel() and FREE_WEEK_PERKS live in src/lib/booking-rules.ts. emailTemplates.ts, ics.ts and the admin views should use classLabel({name, style}) so every label matches. The data owner can move FREE_WEEK_PERKS into src/data if they prefer copy to live there.
FormSlot (bookingForm.ts, /api/slots, chat 'form' event) now has a `label` field.
/free-week/ reads ?who= and ?slot= exactly as classLinks.ts and NextClasses.astro build them; no change is needed on their side.
On the dev server I made three test bookings (mra-adult/child/both-<stamp>@example.com); the adult one was then canceled.

**Could not verify:**

No type check: `astro check` needs @astrojs/check, which is not installed, and I was not allowed to install it. The pages compiled and ran on the dev server with no page errors. The no-database 'Book by phone' view was not rendered, because the dev server has a database. Not tested: a real iPhone or iOS keyboard with the sticky bar; Turnstile; the Google Calendar link opening in a real Google account. The DST conversion uses academyToUtc, and I checked one EST date only. Six themes were not checked one by one; the new styles use only tokens. The chat's in-conversation form from an assistant reply was not tested, only the form opened from the Home tab.

### Info pages (`build:info`): finished

**Finished items:** `pages-b-coaches-photos`, `research-connect-coaches-programs-classes`, `pages-b-contact`, `pages-b-dropin`, `research-dropin-practical`, `pages-b-404`, `pages-b-privacy`, `pages-b-first-class`, `pages-b-examples`, `standards-14`, `organisation-repeated-markup`, `research-getting-here`

**Files changed:** `src/pages/coaches.astro`, `src/pages/contact.astro`, `src/pages/first-class.astro`, `src/pages/drop-in.astro`, `src/pages/404.astro`, `src/pages/privacy.astro`, `src/pages/examples.astro`, `src/components/coach/ClassRows.astro`

**Skipped / waiting on the owner:**

- `research-faq-gaps`: faqs.ts is not my file, and every answer needs the owner. Questions for the owner: (1) Is a loaner gi available? (2) Are there changing rooms and showers? (3) Is there a waiver, and when is it signed? (4) Can parents watch? This one is answered already, inside the kids safety FAQ. (5) Do women train here? (6) Does membership need a contract? (7) What happens if someone misses their booked first class? (8) Minimum age: the owner said 'not sure, state no age range', so leave it out. Data owner: optionally add `topic` and `home: true` fields to Faq; /first-class/ can then group the questions.
- `research-dropin-practical (fee/waiver content)`: Questions for the owner: Is there a mat fee for visitors, or none, or 'ask at the desk' (it is a price, so check it against the no-prices decision)? Is there a waiver (sign on arrival, or a link)? Can visitors join the Sunday Open Mat, and which adult classes are open to them? Any gi colour or patch rules? The page shows the answers as soon as visitPolicy in drop-in.astro (or site.ts) is filled in.
- `research-getting-here (nearby towns, storefront photo)`: Which nearby towns to name needs the owner (still an open question). A storefront photo also needs the owner. Parking and entrance: the owner said do not mention them.
- `research-connect (who teaches which class)`: Shipped using coachFor()'s rule (Katherina kids, Darwin weekday mornings, Mark the rest), which matches HANDOFF section 2. Still for the owner: does Mark also teach mornings, and who runs the Sunday Open Mat? (Today the Open Mat shows on no coach.)
- `pages-b-first-class (photo)`: Needs the owner: a photo of a coach welcoming one new adult student. I used team-with-kids, as the data engineer mapped it. kids-class shows a coach with one child, which fits 'welcomed' better but would read as a kids page.
- `pages-b-examples (gate behind a flag)`: Not my files: config.ts / middleware.ts. The lead said keep it working; it stays reachable but noindexed and clearly marked. Recommended to the config owner: a SHOW_EXAMPLES flag (default false) with `if (!config.showExamples) return Astro.rewrite('/404')`.
- `pages-b-contact (lowercase email)`: site.ts is the data engineer's. Setting site.email to 'markramosacademy@gmail.com' is a one-line change there.

**Notes for the other agents (not all acted on; the integration agent must go through them):**

OWNER ANSWERS (docs/HANDOFF-POLISH.md section 5) that touch my pages but need other files:
- Darwin (coaches.ts, data owner): set honors to [] and replace his bio with the owner's sentence: "Darwin is a very active competitor and winning in some of the biggest tournaments in the world, like IBJJF Worlds, ADCC Trials, Pans, and other local tournaments." coaches.astro already hides 'Competition honors' when the list is empty.
- Combine drop-in into free week: needs free-week.astro (booking owner), a /drop-in/ -> /free-week/ redirect (astro.config.mjs), the footer 'Drop-in visitors' link, sitemap.xml.ts, and any other links. drop-in.astro is ready to lift: the numbered 'How to visit' list, the 'Adult class times' card from getSchedule(), and the optional visitPolicy {fee?, waiver?} card. Its header comment records the decision. Once the redirect exists, delete drop-in.astro.

FOR Base.astro OWNER (standards-05c): 404.astro now passes a description. Once Base has a `noindex` prop, add `noindex` to <Base> in 404.astro and examples.astro (examples already sends X-Robots-Tag).

FOR site.ts OWNER: (1) site.email in lowercase. (2) Move 'About 12 miles from Manhattan, close to Routes 17, 46 and 80.' into site.ts (e.g. site.gettingHere). It is duplicated in contact.astro (const gettingHere, with a TODO) and in the drop-in hero intro. (3) A home for the drop-in policy (site.dropIn?: { fee?: string; waiver?: string }) to replace visitPolicy in drop-in.astro.

FOR programs/[slug].astro OWNER: src/components/coach/ClassRows.astro renders the same pressable class rows as the program page's 'Class times' box (props: classes, showCoach, columns). The program page could use it instead of its inline copy; the lead may prefer to move it to src/components/ui/.

FOR config/middleware OWNER: optional SHOW_EXAMPLES gate for /examples/ (see skipped). robots.txt could also Disallow /examples/ once ALLOW_INDEXING=true.

PRE-EXISTING a11y: axe reports label-content-name-mismatch (best-practice, WCAG 2.5.3) on LineageExplore's Back/Next buttons (data-lxe-prev/next) on /examples/. It is identical on the pre-work build at 4520 and is in a component I do not own. Every other page I touched has zero axe violations at 390 and 1440.

Footer: InfoClassHours and the cta.classTimes heading are not adopted yet. The footer still shows the old first-to-last hours (e.g. Tue 9:30am - 8:30pm), while /contact/ now shows the split blocks, so the two disagree until the footer is switched.

**Could not verify:**

I did not run `npm run build` or a type check (not allowed). Pages compile and render in the dev server (all 200; 404 for /nope/), but TypeScript strictness was not checked: in particular the narrowing on policyRows and `class:list` passed to PhotoSlot. I did not check Safari or a real iPhone (the container-unit sizing on the contact tiles has the same no-cqi fallback risk as ContactLines, but no @supports fallback; on old browsers the value simply stays 1.75rem and could overflow a very narrow tile). Screens at 820 were checked for coaches, contact and drop-in only. 1440 and 390 were checked for every page. I did not test all six themes; only token classes are used. I checked keyboard focus only through axe and the shared classes, not by tabbing through each page. ClassRows booking links depend on the live date: they were correct at test time.

### Integration (`integrate`): finished (2026-12-10)

Built with `npm run build` (in a copy of the tree, so the pre-work server on 4520 kept its
`dist/`): no errors or warnings. `tsc` over every `.ts` file (global TypeScript, node types) is
clean; `.astro` files are still not type-checked (`@astrojs/check` not installed). `npm start`
(`node ./server.mjs`) runs and passes the server agent's listener and production checks; live
chat streaming was checked through the production stack against a local fake Messages API.

Cross-file work done: Base.astro JSON-LD opening hours from blocks, `noindex` prop (404,
/examples/); footer on `InfoClassHours`/`InfoAddress`/`cta`; drop-in folded into /free-week/
(`components/VisitingSection.astro`, `#visiting`; `/drop-in` 301s there; sitemap, header,
footer and chat brief updated; `site.gettingHere`, `site.dropIn`); shared `.btn-row` and
nowrap `.btn`; shared wrong-field style; `photo-sizes` (halfColumn md, programCard 112px,
stripTile); `ui/ClassRows.astro` used by coaches and program pages; `LineageSection.astro`
(home and coaches); `ui/PlayPauseIcon.astro`; validation.ts and slots.ts on
`booking-rules.ts`; types from `contracts.ts`; admin pages on `server/schemas.ts`; emails and
invite on `firstVisit.ts`, `fullAddress`, `classLabel`, `formatTimeRange`; chat brief names
each class's coach and each coach's classes; deprecated `honours`, `opens/closes`, PhotoSlot
`label=` and `legacyPhotoLabels` removed; duplicate `whoFor`/booking-link builders removed;
`readText` in `server/http.ts` so a chunked body over the limit answers 413; US spelling
(canceled, color); docs (HANDOFF sections 3-4, LAUNCH, README start command).

Second owner answers applied: `coachFor()` gives Mark only classes from 4pm (the Saturday
11:30am class and the Open Mat now show no coach), Mark's bio and lineage line say "evening
adult classes", the "Both of us" note says the free week covers both, `site.dropIn.waiver` is
set (shows "Before you come" in the visitors' section). The FAQ (on /first-class/ and in the
chat brief) already carries the loaner gi, changing rooms and waiver.

Still open: CHILD_AGE 3-17 (owner); who teaches the Saturday 11:30am class (owner); drop-in
mat fee (owner); BeltIntro hash-link scroll (owner-directed file; RatingLink workaround stays);
theme switcher (preview only) covers two /privacy/ contents links at 1440 when tabbing.

### Support agents (started 15:58 UTC to take unowned work)

Two extra Opus agents were started at 15:58 UTC, at the owner's request, on work no build agent owned.

#### Support agent A: owner's data answers and icons — finished 16:00 UTC

Files changed:
- `src/data/coaches.ts`: Darwin's `honors` is now `[]` (the field and the `Coach` type are unchanged). His bio is one paragraph in the owner's words only: "Darwin is a very active competitor, winning at some of the biggest tournaments in the world, such as IBJJF Worlds, the ADCC Trials and the Pans, as well as local tournaments." The old bio's "purple belt" and "teaches the morning classes" were dropped from the bio; both still show through his rank line and role. Stale header comment and podium-photo comment updated; a note says the owner gave no surname.
- `src/data/programs.ts`: only the kids program comment (it used "Ages 4 to 13" as a fill-in example; now says the site states no age range). Visible text was already "For kids. No experience needed."
- `src/data/faqs.ts`: "minimum ages" removed from the TODO; note added to state no kids age range.
- `public/favicon.ico` (new, 960 bytes): 16/32/48 px PNG-in-ICO made from `favicon.svg` with sharp from existing `node_modules`. Script (scratchpad, not kept): `support/icons/make-ico.mjs`.
- `site.ts`, `firstVisit.ts`, `site.webmanifest`: checked, no change needed.

Checked by the agent:
- `src/pages/coaches.astro:84` wraps the "Competition honors" heading in `coach.honors.length > 0`; on the dev server the heading appears once (Mark's) and "World League" is gone.
- `src/server/chat.ts:152` adds the honours line only when the list is non-empty, so the chat assistant gets the new bio and no results. The /coaches/ JSON-LD `award` uses Mark's honours only.
- No parking or entrance mention anywhere in `src` or `public` (`first-class.astro:21` "A coach will meet you at the door" is a welcome, left as is).
- Icons: `og.png` 1200x630, `apple-touch-icon.png` 180, `icon-192.png`, `icon-512.png` correct and look right; `site.webmanifest` valid and its icons exist; `Base.astro:110-112` links svg icon, apple-touch icon and manifest; `og:image` set with sizes.

Left open by the agent, with the lead's action:
1. `src/data/photos.ts` Darwin alt text named the event, year and gold medal. FIXED by the lead after the report: alt is now "Darwin on the top step of a competition podium".
2. STILL OPEN: the booking form accepts a child's age from 3 to 17 only (`src/lib/booking-rules.ts:13` `CHILD_AGE = { min: 3, max: 17 }`, message at `:59`, `src/server/validation.ts:63-66` "Enter an age from 3 to 17.", min/max on the age field in `ChatWidget.astro:292` and `free-week.astro`). That is a stated kids range, which the owner said he is not sure of, and it overlaps the adult "Ages 14 and up". Needs a decision: keep as a loose sanity check with a neutral message ("Enter the child's age."), or ask the owner for the real range. Booking logic; do it after the booking agent's files are settled.
3. OPTIONAL: add `<link rel="icon" href="/favicon.ico" sizes="32x32" />` just before `Base.astro:110`. Browsers fetch `/favicon.ico` on their own, so not required.
4. Cosmetic: the red on `og.png`'s belt bar is slightly darker than the icon red (#e10600).

Not verified by the agent: no `astro check`/`tsc`; chat replies not tested live (only read the code path).

#### Support agent B: the four Google reviews — finished 16:14 UTC; the lead looked at the phone and desktop pictures (classic theme) and they are clean

Files changed:
- `src/data/reviews.ts` (new): the single typed source. Each review: `id`, `name`, `stars: 5`, `quote` (whole sentences, original order), optional `context`. Exports `reviewSource = 'Google'` and `reviewsById()`.
- `src/components/Reviews.astro` (rewritten; the home agent's "What members mention most, in our words" summary boxes are gone). Two variants: `section` (default; home page `#reviews`: eyebrow "Google reviews", heading "What members say", "Read more on Google" outline button, four cards, one column on phones, 2x2 on desktop) and `quote` (one card with a brand left border, for the kids page). Each review is a `figure` with stars plus sr-only "Rated 5 out of 5 stars", a `blockquote`, and a `figcaption` with the name and "Google review" ("Parent of a student" added for Dayana, taken from "My son" in her review). Uses only `.card`, `.btn btn-outline`, `.eyebrow`, `font-display` and theme tokens.
- `src/components/home/RatingLink.astro`: the hero line "Rated 5.0 on Google" (from `site.rating`, which carries a "TODO: confirm" note) now reads "★★★★★ Five-star reviews on Google".
- `src/pages/programs/[slug].astro`: import plus `<Reviews variant="quote" ids={['dayana-jovel']} class="mt-8 bg-bg" />` in the kids-only "For parents / Your child's first class" band, between the intro line and the "Book my free week" button.
- `src/pages/index.astro`: no change (already renders `<Reviews />`).

Exact text shown (whole sentences cut, no word changed; a script confirmed each sentence is an exact substring of `docs/audit/owner-answers.md`):
- Wilbert Batista: "Training at Mark Ramos Academy has been an amazing experience. The instructors are knowledgeable, supportive, and truly care about helping everyone improve. Whether you’re a beginner or experienced, this is a great place to train."
- Mina Ibrahim: "I wish I can give this gym more than 5 stars, honestly the best experience I’ve had at any MMA gym. Coach Mark is extremely helpful with developing students that are new to the sport while also maintaining development for more experienced athletes. He goes above and beyond with staying after class to share any knowledge and showing up to all his students competitions to help out in any way."
- Dayana Jovel: "My son has been going to Marks Ramos Academy since day one and it has been phenomenal. At marks you have to earn those promotional belts. Teaches the kids discipline and patience."
- Jansel Zamora: "I just want to say this is not your regular bjj gym it’s a family. Out of the 2 1/2 years that i’ve been at MRA my experiences have been nothing short of stellar. The best decision Ive ever made."

Checked by the agent: `tsc --strict` on `reviews.ts`; Playwright against the dev server at 390x844 and 1280x800 on `/#reviews` and `/programs/kids/`: 200, no console or page errors, 4 figures / 4 blockquotes / 4 star labels on home, no sideways scroll; screenshots in all six themes looked at. Screenshots (scratchpad, ephemeral): `support/reviews/home-390-<theme>.png`, `home-1280-classic.png`, `kids-390-<theme>.png`, `kids-1280-<theme>.png`.

Open, for the owner or the lead:
1. "Read more on Google" links to `site.mapsUrl` (a Google Maps search for the gym), because `site.ts` has no direct reviews URL. Better: the Google Business Profile link, if the owner can send it.
2. The owner has not yet seen the trimmed quotes or the new hero line "Five-star reviews on Google". Two reviews keep the reviewer's own slips ("Marks Ramos Academy", "At marks", "Ive"); the owner said not to change words, so they stay unless he says otherwise.
3. `site.rating` (5.0, count 34, unconfirmed) is no longer shown anywhere; still in `site.ts`. Check JSON-LD does not emit it as an aggregateRating without confirmation.
4. Cosmetic: at 390px "2 1/2" can break across lines; on desktop the shorter card has empty space above the name. CLS not measured (plain server-rendered text).
5. Only the interactive hero variant was seen with the new rating line.


<!-- AGENT-LOG-END -->
