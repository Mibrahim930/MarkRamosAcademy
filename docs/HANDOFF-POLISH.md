# Handoff: site polish in progress (written 2026-12-10, about 15:50 UTC)

Read this first, then `docs/HANDOFF.md` (the long-standing project handoff; parts of it are now
out of date, see "Docs" below). This file is the state of the work that was under way when the
session that wrote it stopped. Nothing here has been confirmed by the owner unless it says so.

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
| Audit by six Opus agents (95 findings) | Done. All findings: `docs/audit/findings.json` |
| Lead's decisions on the findings | Done. See section 4 |
| Build stage 1, foundations (design system, data, server) | Done by agents, NOT reviewed, NOT built |
| Build stage 2, pages: programs and schedule | Done by agent, not reviewed |
| Build stage 2, pages: home | Was still running when this was written |
| Build stage 2, pages: booking | Was still running when this was written |
| Build stage 2, pages: info pages (coaches, first-class, contact, drop-in, privacy, 404, examples) | NOT STARTED |
| Build stage 3, integration (build it, screenshot every page, fix clashes, regression checks) | NOT STARTED |
| Lead's own review of the result | Not done |
| Owner's follow-ups (section 5) | Not applied |
| Deploy | NOT deployed. The live preview is pinned to commit `f70597b` (before any polish work) |

The reports of the agents that finished are in `docs/audit/build-reports.json` (what each did,
what it skipped and why, its notes for the others, and what it could not verify). The exact
briefs every agent was given, including the two stages that have not run, are in
`docs/audit/build-workflow.js`. A new session cannot resume that workflow run; use the briefs
in that file to start the remaining agents (or do the work directly).

**The working tree has NEVER been built since the polish work began.** The agents were not
allowed to build. Expect compile errors and loose ends between files. The commits named "Site
polish: work in progress snapshot" are raw agent output pushed only because a hook requires
uncommitted work to be pushed; none is a reviewed state.

### If the home or booking agent was cut off

Check `git status` and `git log` for what landed. Their files:
- home: `src/pages/index.astro`, `src/components/examples/VideoHero.astro`,
  `src/components/examples/LineageScroll.astro`, `src/components/Lineage.astro`,
  `src/components/Reviews.astro`, `src/components/MapEmbed.astro`, `src/components/home/*`
- booking: `src/pages/free-week.astro`, `src/pages/booking/[token].astro`, `src/pages/api/book.ts`,
  `src/server/bookingForm.ts`, `src/components/ChatWidget.astro` (styling and labels only),
  `src/lib/booking-rules.ts`

Their assigned finding ids are in `docs/audit/build-workflow.js`. The booking agent's key job
besides the form faults: `/free-week/` must read `?who=adult|child|both` and
`?slot=YYYY-MM-DDTHH:MM` (the slot value equals the radio value `${date}T${start}`), because the
schedule, program pages and the home page now link to it that way.

## 3. What to do next, in order

1. See what the home and booking agents finished (above); finish what they left.
2. Run the info-pages work (brief in `docs/audit/build-workflow.js`, key "info"), with the
   owner's follow-ups from section 5 folded in (they change coaches, drop-in, reviews).
3. Run the integration stage (same file, key "integrate"): `npm run build`, make `npm start`
   work (the start command is now `node ./server.mjs`, never yet run), apply the cross-file
   requests in the agents' notes, screenshot every route at 390x844, 820x1180 and 1440x900 and
   look at each, run the server engineer's checks, run the regression list in that brief.
4. Review the result yourself before showing the owner. He has been burned in this session by
   work shipped without the first frame being looked at: LOOK at every page, and compare
   against the last deployed build.
5. Show the owner pictures (or the preview link once deployed) and get his go-ahead to deploy.
6. Update `docs/HANDOFF.md`, `docs/LAUNCH.md` and `README.md` (see "Docs").

Rules that held throughout and still hold:
- **Never touch `src/components/BeltIntro.astro` as part of this work.** The owner is directing
  the belt intro himself. Its first frame must stay pixel-identical (apart from the bouncing
  hint arrow). Section 7 has its state.
- Do not invent facts about the gym. Anything needing the owner's answer is left out, with the
  page ready to take it.
- Visual language: square, hard-edged, poster-like (Anton + Barlow, 2px ink borders, hard offset
  shadows). No rounded soft-shadow styling.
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
  inline scripts. The server agent listed what must change to enforce it (in build-reports).
- A proper `favicon.ico` and a new `og.png`: nobody owned `public/`; still to do (standards-12,
  interaction-16c). The share image should follow the theme once chosen.
- The hero video re-encode: see the server agent's report for what it did and what markup
  change in `VideoHero.astro` it still needs (standards-08).

## 5. The owner's answers (2026-12-10), NOT yet applied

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

Still unanswered: who teaches which class (does Mark teach mornings; who runs Sunday open mat);
drop-in mat fee and waiver; which hours Google should show; whether Mark's honours are correct
(long-standing, see `docs/HANDOFF.md`); answers for the missing FAQs (loaner gis, showers,
minimum age); nearby towns to name; whether the domain goes behind Cloudflare; a `main` branch.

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
- **Check for notes at the start of the next session**: he may have left some.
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

## 8. Other things done this session (all deployed unless noted)

- iPhone framing fix: Safari sized photo boxes from the photo's height and zoomed the page out.
  Photos are now laid over their boxes (`.photo-box`), plus `overflow-x: clip` on html/body.
  **The owner has not confirmed it on his phone in words**, though his later screenshots show
  the page at the right width.
- Coach Darwin's photo: a centred, levelled crop of his podium picture
  (`src/assets/photos/coach-darwin.jpg`). The owner rejected an AI-upscaled version; do not
  use one. A better original would be needed for a sharper result.
- Phone number (201) 450-6274 and Call / Email on separate lines; in-chat free-week booking;
  booking emails with a Google Calendar link and `EMAIL_TEST_RECIPIENT` (from another session,
  merged from `feat/phase-1-site`).

## 9. How to work here

- Branch `claude/happy-hypatia-ws2d77`; push only there; no pull request unless asked. The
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

## 10. Docs that are out of date

`docs/HANDOFF.md`, `docs/LAUNCH.md` and `README.md` have not been updated for: the belt
intro's last three rewrites (section 7), comment mode, the polish work, the new start command
(`node ./server.mjs`), the new data fields and helpers, and the owner's answers. The audit's
findings `organisation-docs-stale`, `standards-10` and `pages-b-launch-doc` list specifics.
