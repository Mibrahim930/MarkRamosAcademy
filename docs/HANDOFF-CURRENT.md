# Start here (rewritten 2026-12-20)

This is the newest handoff. Read it first, then `docs/HANDOFF-POLISH.md` section 0 ("How the owner
works" still applies) and `docs/HANDOFF.md` for background. Where they disagree with this file, this
file wins. `docs/LAUNCH.md` is the launch-day checklist.

## Who you are working for

The user (GitHub `Mibrahim930`) trains at Mark Ramos Academy (Lodi, NJ) and builds the site for the
owner, Mark Ramos. He writes short messages, tests on an iPhone and a laptop whose browser window is
about 1156 x 576, and leaves notes through comment mode. He wants to SEE a change before it is live.

**Do what he asked and nothing more.** On 2026-12-19 he asked for the phone lineage to "stop
shaking"; it was redesigned instead and he was angry ("why did you change it I didn't tell you to do
that"). A fix keeps the design. If a fix seems to need a visible change, say so and ask first.

## The three places a version of the site runs (Railway project `mark-ramos-academy`, id `89d45b3a-612b-429b-bb69-de4630c376fa`)

| What | Service (id) | Address | Runs |
|---|---|---|---|
| **Live site** (his words: "the live site") | `web` (`47cc2c31-f33f-443b-9fbf-c863fdb20600`) | https://web-production-9284c9e4.up.railway.app | `main`, pinned to `e8b32a3` |
| **Preview** (every edit goes here first) | `web-preview` (`65de2342-2799-432c-a4d9-44c966407b64`) | https://web-preview-production-8f752859.up.railway.app | branch `claude/live-site-comments`, pinned to `e8b32a3`; its own Railway Postgres, no chat key, no email, no staff password, `ROUND_PREVIEW=true` |
| **Belt-rebuild preview** (separate, undecided) | `web-interactive` (`ebb582dc-ccaf-4d7d-a68e-2d4e0dd3da6c`) | https://web-interactive-production.up.railway.app/?intro=untie | branch `claude/hopeful-shannon-5wfuuf`, pinned to `4f6868a` |

Live and preview ran the same code when this was written (this file is one commit later). The real
domain markramosacademy.com is still the old Wix site; nothing is launched there.

### How to deploy (services are pinned; a push deploys nothing)

Use the Railway MCP tool `connect-service-source` with `repo: Mibrahim930/MarkRamosAcademy`, the
branch and the new `commitSha`; it builds at once (30 to 60 seconds). Then curl the site until a
string from the new version appears (some strings are in the linked CSS, not the HTML). Run
`npm run check` (type check, 91 tests, build) before every deploy.

**Rules he has set:**
- Preview first. Go live only when he says so in words ("publish it", "push it to the live site").
  Then: fast-forward `main` to the approved branch, pin `web` to that commit, check the live pages.
- **Never put the belt rebuild on the live site.** "The new animation shouldn't be on the live
  site"; "the preview with the new animation will stay separated because idk if I like it".
- **The rounded look stays off the live site** until Mark approves it (see below).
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

- `main`: the live site's code. `claude/live-site-comments`: the working branch; start work here
  and show it on `web-preview`. They are equal apart from handoff commits.
- `claude/hopeful-shannon-5wfuuf`: the belt rebuild (GSAP ring-knot untie). Not merged, not
  approved, far behind `main`. Leave it alone unless he brings it up.
- `worktree-agent-*` local branches and `.claude/worktrees/` are finished agents' copies; all merged.

## What the live site has (newest first)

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

## Built but switched OFF, waiting for a decision

All on both branches, none visible unless switched on by link. **Do not make any of them the
default without his word.**

| Option | Link (preview) | Waiting on |
|---|---|---|
| Belt screen A: headline and Book button on the first screen | `/?introv=a` | Him. Both agents and the lead recommend A. Asked several times, not answered. |
| Belt screen B: slim bottom bar with the name and Book button | `/?introv=b` | Him |
| Belt screen C: A, shown once per visitor | `/?introv=c` | Him |
| Shorter phone home page: a lineage teaser linking to /coaches/ | `/?lineage=teaser` | Him |
| **Rounded look** ("Apple.com as inspiration") | `/?round=1` on, `/?round=0` off | **Mark.** "Keep the rounded look saved but not live I still have to run it by mark." |

The rounded look is `src/styles/rounded-preview.css` plus a hook in `src/layouts/Base.astro`. It
only works where `ROUND_PREVIEW=true` (set on `web-preview` only), so the live site cannot switch it
on. If approved: fold the values into `global.css` and delete the file, the hook and the variable.
Comparison pictures were sent to him (local copies in `site-comments-preview/round2/`).

## Waiting on him or on Mark

Questions put to him on 2026-12-19, not yet answered:
1. Which belt screen (table above), and whether to switch on the lineage teaser.
2. Move the server from `sfo` to a US East region (about a minute of downtime)?
3. The open chat box covers the right side of his laptop window; leave it, or make it smaller?
4. When he is done reviewing, remove comment mode (`REVIEW_KEY`, `ReviewMode.astro`, `/api/review`).

For Mark:
5. **When is Judo & Wrestling taught?** The site sells the program; the schedule has no such class
   (the old site listed "Wrestling (Adults) Friday 6 to 7 PM").
6. Sunday open mat ends at 12 or 12:30? The site says 12:30; Google and the old site say 12.
7. Which days is the academy closed over the holidays? The form offered Dec 24, 25 and 31.
8. "2x Pan American Champion": keep, or name the No-Gi Pan (2010) and gi Pan (2011) separately?
   Should the other places that state his titles name the belts?
9. Content: kids age range, parking, a pricing line, bios and photos for Christopher and Jonas
   (profiles read "TBD" with a letter placeholder), a Judo & Wrestling photo (a grey mat now).
   Mark texted that he will look for pictures.
10. The rounded look.

The belt rebuild: verdict so far "idk if I like it". Do not chase.

## Launch blockers (need him or Mark; steps are in `docs/LAUNCH.md`)

- **Customers do not receive email yet.** `web` has no `EMAIL_FROM` (so the Resend sandbox sender)
  and has `EMAIL_TEST_RECIPIENT` set (every email goes to that one address). Needs a verified domain
  in Resend.
- No bot check on the booking form (Turnstile keys not set).
- Domain still on Wix. `SITE_URL` on `web` is the Railway address. `ALLOW_INDEXING` is off: turn it
  on LAST, after the domain works, or every visitor is redirected to the old site.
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
- **Check for new notes at the start of every session.**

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
