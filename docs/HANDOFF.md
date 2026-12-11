# Handoff: Mark Ramos Academy website

> **Read `docs/HANDOFF-POLISH.md` first.** It is the current state of work in progress (the
> site-wide polish, the owner's latest answers, comment mode). Parts of this file are out of date.


Written 2026-12-09 at the end of the first build session, for the session that takes over.
Read this whole file before doing anything. It records the goal, every decision the user has
made, what is built and deployed, what is unverified, and what is still open.

Companion docs in the repo: `README.md` (developer setup, env vars, how things work) and
`docs/LAUNCH.md` (owner-facing launch checklist). This file does not repeat their detail.

---

## 1. Who and what

- **The user** (GitHub `Mibrahim930`) trains at the gym and is building the site for the owner.
  The user relays decisions from the owner and talks to him in person. The user does not have
  access to the local `.env` file and expects Claude to do deploys and Railway settings.
- **The owner** is **Mark Ramos**, head instructor. He approved replacing the current site.
- **The gym**: Mark Ramos Academy, 79 S Main St, Lodi, NJ 07644. Brazilian Jiu-Jitsu, No-Gi
  and Judo, adults and kids. Founded 3 Jan 2012 in Rochelle Park, later moved to Lodi.
  Email Markramosacademy@gmail.com. Instagram `@markramosacademy_legit`, Facebook
  `MarkRamosJiuJitsu`.
- **Current live site**: https://www.markramosacademy.com — a Wix site (Wix Bookings and
  Pricing Plans installed but nobody pays through it). The schedule there is an image dated
  March 2024. It blocks plain HTTP downloads with a bot check ("Checking Your Request"); open it
  in a browser tool instead.

### The goal

Build a professional, modern website that replaces the Wix site on markramosacademy.com, with:
a free-week trial booking flow where the visitor picks a specific class (the owner wants to
know who is coming in and when), automatic emails, a staff admin, an AI chat assistant, real
photos and schedule, and interactive touches (lineage, background video). The owner is still
choosing between several design options; nothing is launched on the real domain yet.

---

## 2. Decisions the user has made (do not re-ask these)

| Topic | Decision |
|---|---|
| Replace Wix | Yes, take over the domain. No online payments, memberships stay in person. |
| Trial offer | **One free week**, starting from a first class the visitor picks. |
| Owner notifications | Instant email per booking **and** a morning digest **and** a calendar invite. |
| Visitor communication | Email confirmation + reminder (no SMS). |
| Pricing | **No prices on the site.** Membership options are discussed in person. |
| Extras at launch | Google reviews section and a drop-in / visitor page. (No blog, no events page.) |
| Content editing | "Both": Claude edits via the repo now; a staff admin screen also exists (built). |
| Hosting | Railway "for now"; the owner is willing to pay for whatever is best. |
| Colour themes | Build all of them and let the owner choose (see section 5). |
| Coach facts | Mark = 4-stripe black belt, teaches the **adult** classes. Katherina Conti = **brown belt**, teaches the **kids** classes. Darwin = **purple belt**, teaches the **morning** classes. |
| Photos and schedule | Use the old site's photos, the academy's Instagram, and the schedule posted there. |
| Darwin's photo | His first-place podium photo from https://www.instagram.com/p/C_o10O5PlbD/ |
| Logo | Use the existing MRA logo. |
| Lineage design | Make it interactive; three examples were built; **Option A (scroll)** chosen to try live. |
| Video | A greyed-out Instagram montage behind content; **Option A (full-screen hero)** chosen to try live. |
| Main preview | Switched to the video hero + scroll lineage (`SITE_VARIANT=interactive`); **keep the examples page separately** for Mark to compare. |
| Chat assistant | Corner chat circle like Intercom (Home / Messages / Help), tailored to the gym. |
| Chat model | **Claude Sonnet 5.5** (`claude-sonnet-5-5`), effort **medium**. |
| API key | The user created it and added `ANTHROPIC_API_KEY` to the Railway `web` service themselves. |

The owner is discussing the design options with the user "tonight" (2026-12-09): which colour
theme, which lineage option and which video option. Expect those answers next.

---

## 3. Where everything lives

### Repo and branches

- Local folder: `C:\Users\ibrah\MarkRamosAcademy` (Windows; Git Bash and PowerShell both available).
- GitHub: https://github.com/Mibrahim930/MarkRamosAcademy, branch **`main`** (the default
  branch since 2026-12-10; `feat/phase-1-site` was deleted, see `docs/HANDOFF-POLISH.md`
  section 0). The repo is **PUBLIC**: anything pushed is world-readable, so never commit keys.
- Commits so far: `42fd635` (phase 1 pages and themes), `a11d55e` (booking, admin, chat, real
  content, interactive options), `7b2dd18` (chat effort medium + class audience labels).
- `docs/HANDOFF.md` (this file) is not committed yet.
- Git prints LF→CRLF warnings on every add; harmless.

### Outside the repo

- `C:\Users\ibrah\MarkRamosAcademy-assets\` — downloaded originals, not part of the site:
  `raw\` (17 images from the Wix site, named by Wix media id), `ig\` (schedule post
  `schedule-2026-06.jpg` + `schedule-crop.png`, podium photos `comp-oct.jpg` and `comp-nov.jpg`,
  Darwin's `darwin-podium.jpg`, and `pair.jpg`), `video\` (`come-train.mp4` = the reel in use,
  same size, 5,543,535 bytes, as the old `public/video/mra-reel.mp4`, the source of today's
  re-encoded `mra-reel.v2.mp4`; `reel-never-dull-720.mp4`
  = rejected), `contact.jpg` (contact sheet of the Wix photos), `logo-compare.png`.

### Secrets and settings

- `.env` in the repo root (git-ignored, never commit it): `DATABASE_URL`, `SITE_URL`,
  `ADMIN_PASSWORD`, `SESSION_SECRET`, `CRON_SECRET`, `OWNER_EMAIL` (placeholder
  `owner@example.com`). It has **no** `ANTHROPIC_API_KEY` and **no** `RESEND_API_KEY`.
- The staff admin password is the `ADMIN_PASSWORD` value in `.env` and on Railway. Never print it.
- `.env.example` documents every variable. `src/server/config.ts` reads them.
- **The local `.env` `DATABASE_URL` is the same live Neon database the Railway `web` service
  uses** (hash comparison, values not printed). Running the site locally (dev or built server)
  reads and writes production bookings, and the middleware (`src/middleware.ts` →
  `startScheduler()`) starts the in-process scheduler against it: reminders, follow-ups, the
  digest claim and the retention purge. Blank or swap `DATABASE_URL` for local experiments.
- Code defaults differ from the chosen settings: `CHAT_MODEL` now defaults to
  `claude-sonnet-5-5` in the code and the docs (changed 2026-12-10), the same as the value set on
  Railway.
  `CHAT_ENABLED=false` removes the chat button. `EMAIL_FROM` defaults to
  `Mark Ramos Academy <onboarding@resend.dev>`. `OWNER_EMAIL` accepts a comma-separated list.
  `SHOW_THEME_SWITCHER` shows the switcher unless it is exactly `false` (unset = shown; the
  comment in `config.ts` says the opposite).

### Railway (project `mark-ramos-academy`, id `89d45b3a-612b-429b-bb69-de4630c376fa`)

The local folder is linked with the Railway CLI (`railway status` shows the project). Deploys
are **not** linked to GitHub (`source.repo` is null): deploy by uploading from the folder.

- **The CLI link points at the service `web-interactive`, not `web`** (service id
  `ebb582dc-ccaf-4d7d-a68e-2d4e0dd3da6c`). Any `railway up` / `variables` / `logs` / `redeploy`
  run without `--service web` acts on web-interactive. Always pass `--service web` for the main
  preview.
- `railway up` uploads the folder; `.env` and `dist/` are excluded through `.gitignore` (there
  is no `.railwayignore`). Railway builds with Railpack: `npm run build`, then `npm start`
  (`node ./server.mjs`, which wraps `dist/server/entry.mjs` with compression, security headers
  and cache lifetimes; see `src/server/nodeListener.mjs`); no start command is overridden. `package.json` engines
  requires node >=22.
- Both services run in region `sfo` (US West), 1 replica each, Railpack builder, no healthcheck
  path, app sleeping off. Neon is in `aws-us-east-1`, so every database query from `web` crosses
  the country: consider moving the service to a US-East region (or Neon to US-West) before
  launch, and setting `/api/health` as the Railway healthcheck path.
- Live deployments at handoff: `web` = `6c9c721b-1257-4b3b-92da-be1a4ec82faf` (SUCCESS,
  2026-12-09 13:38 -05:00); `web-interactive` = `a6df7127-96ee-42a0-aa62-c348fa34100d` (SUCCESS,
  13:30:32 -05:00). Both were uploaded from the working folder after the `chat.ts` effort edit
  and before it was committed as `7b2dd18`, so both run the code in `7b2dd18`. (`web` was
  redeployed again at 13:38 only because `SITE_VARIANT` was set, which restarts it.)

| Service | URL | Variables set | Notes |
|---|---|---|---|
| `web` (main preview) | https://web-production-9284c9e4.up.railway.app | `DATABASE_URL`, `ADMIN_PASSWORD`, `SESSION_SECRET`, `CRON_SECRET`, `SITE_URL` (this URL), `HOST=0.0.0.0`, `ALLOW_INDEXING=false`, `SHOW_THEME_SWITCHER=true`, `SITE_VARIANT=interactive`, `CHAT_MODEL=claude-sonnet-5-5`, `ANTHROPIC_API_KEY` (added by the user) | Booking, admin, chat all work. Examples page at `/examples/`. |
| `web-interactive` | https://web-interactive-production.up.railway.app | `HOST`, `SITE_VARIANT=interactive`, `ALLOW_INDEXING=false`, `SHOW_THEME_SWITCHER=true`, `SITE_URL`, `CHAT_MODEL=claude-sonnet-5-5` | Now a duplicate of `web` minus database and API key (booking says "call us", chat offline). Kept only because the user hasn't said to remove it. Offer to delete it (needs the user's yes). |

Not set anywhere yet: `OWNER_EMAIL` (so owner alerts and the digest are skipped),
`RESEND_API_KEY` and `EMAIL_FROM` (so every email is a dry run: logged in `email_log`, not sent),
`TURNSTILE_SITE_KEY` / `TURNSTILE_SECRET_KEY` (spam check skipped).

**Since 2026-12-09 evening `web` is connected to GitHub** (`Mibrahim930/MarkRamosAcademy`,
branch `main` since 2026-12-10, pinned to one commit), because cloud sessions have no
Railway CLI. Pushes do not deploy by themselves while it is pinned. To deploy from a cloud
session: push, then call the Railway MCP tool `connect-service-source` on service `web`
(id `47cc2c31-f33f-443b-9fbf-c863fdb20600`) with the repo, the branch and the new `commitSha`,
and poll `list-deployments` until SUCCESS (about 40 seconds; the page source changes when it
is live). Check `list-deployments` first: if the newest deployment is from another branch,
another session deployed in between, so merge that branch before deploying.

Deploy commands with the CLI (from the repo root, on a machine that has it):

```
npm run build                                   # check it compiles first
railway up --service web --detach               # upload and deploy
railway service status --service web            # poll until SUCCESS
railway variables --service web --kv            # read settings (prints values: don't echo secrets)
railway variables --service web --set "KEY=value"   # changing a variable redeploys by itself
```

To set variables from `.env` without printing them, read the file in a shell loop and pass
`--set "$line"` (this is how `DATABASE_URL`, `ADMIN_PASSWORD`, `SESSION_SECRET`, `CRON_SECRET`
were copied). Claude must not type or paste live API keys itself; the user adds those.

### Neon (database)

- Project `mark-ramos-academy`, id `dawn-mud-28869294`, org `org-wild-shape-95882737`, region
  `aws-us-east-1`, Postgres 18. Created with the `neon` CLI (signed in on this machine).
  Use `--org-id org-wild-shape-95882737` and `< /dev/null` with `neon` commands or they hang.
- Tables are created automatically on first use (`src/server/db.ts` `ensureSchema()`):
  `bookings`, `content` (schedule and announcement overrides as JSON), `jobs` (once-only
  markers like `digest:YYYY-MM-DD`, `purge:YYYY-MM-DD`, `alert:booking-cap:YYYY-MM-DD`),
  `email_log`.
- The database currently holds no bookings (all test rows were deleted). `email_log` has some
  dry-run rows; `jobs` has a few date keys.
- The `plugin:neon` MCP server in Claude Code needs `/mcp` authorisation; the `neon` CLI works
  without it.

### Anthropic

- The key on Railway is the user's. There is **no key on this machine**; the `ant` CLI is not
  installed. Test the live chat by POSTing to the deployed `/api/chat` (see section 7).

---

## 4. Stack and architecture

- **Astro 7.4** with `output: 'server'` and `@astrojs/node` standalone; **Tailwind 4.3**;
  TypeScript; vanilla JS in components (no React). Node 26 locally.
- `postgres` 4.3 (Neon), `zod` 4.6, `@anthropic-ai/sdk` 1.18, `sharp` (from Astro) for images.
  Installed exactly: astro 7.4.14, @astrojs/node 11.1.15, tailwindcss 4.3.5, postgres 4.3.0,
  zod 4.6.7, @anthropic-ai/sdk 1.18.0, sharp 0.35.6. `package.json` engines: node >=22.
- **No tests.** `npm run check` (`astro check`) does not work as installed: neither
  `@astrojs/check` nor `typescript` is in `node_modules` or `package.json`. `npm run build` is the
  only automated check.
- Every page renders on the server so admin edits (schedule, announcement) show without a
  redeploy. Built output: `dist/server/entry.mjs`; the start entry is `server.mjs` (adds
  compression, security headers on static files and cache lifetimes). Start locally with
  `PORT=4399 HOST=127.0.0.1 npm start` (reads `.env` itself). Images: `/_image` only serves the
  widths in `RENDER_WIDTHS` (`src/server/images.ts`) as WebP; a component that asks for a new
  width must add it there, or the request answers 400 (`[image] refused` in the log). CSP is
  report-only, with reporting switched off for now (the inline scripts made every page view post
  4 to 10 known reports); `src/server/policy.mjs` says how to restore `report-uri /api/csp-report`
  when the policy is made enforceable.
  `ALLOW_INDEXING=true` also 301-redirects `markramosacademy.com` and `*.up.railway.app` to www
  (not `/api/*`), so add the bare domain on Railway as a second domain.
- `astro.config.mjs`: `compressHTML: true` (Astro 7's default dropped spaces between text and
  links), `server.host: true`, `security.allowedDomains` lists markramosacademy.com, www,
  `**.up.railway.app`, localhost and 127.0.0.1 (**without this, every form POST behind Railway's
  proxy is rejected as cross-site**; add any new domain here), and redirects from the old Wix
  paths `/our-schedule` → `/schedule/`, `/plans-pricing` → `/free-week/`.

### Layout of `src/`

- `data/` — the content: `site.ts` (name, address, phone, email, socials, theme list,
  nav), `schedule.ts` (built-in timetable + helpers), `programs.ts` (5 programs), `coaches.ts`
  (3 coaches), `faqs.ts`, `lineage.ts` (the lineage facts; feeds the three example lineages
  Scroll, Explore, Cards and the chat brief), `photos.ts` (photo id → image and alt text; `<PhotoSlot photo="id" sizes={photoSizes.X} />`,
  presets in `src/lib/photo-sizes.ts`), `firstVisit.ts` (arrival time, what to wear and bring:
  used by the first-class page, booking page, emails and invite), `reviews.ts` (the four Google
  reviews). Fixed value lists shared by forms and server: `src/lib/contracts.ts`; booking rules
  and messages: `src/lib/booking-rules.ts`.
  The static `components/Lineage.astro` imports `lineage.ts` too (`lineage` and `nextLink`), so
  `lineage.ts` is the one place to edit lineage facts.
- `site.url` in `site.ts` (`https://www.markramosacademy.com`, also `site` in
  `astro.config.mjs`) is hard-coded and drives canonical URLs, `og:url` / `og:image`, JSON-LD
  `@id` / `url`, robots' `Sitemap:` line and sitemap `<loc>`s. The previews already declare
  www.markramosacademy.com as canonical. `SITE_URL` only sets links in emails and calendar
  invites (manage booking, schedule, free week, admin). Launching on a different host means
  editing `site.ts` and `astro.config.mjs`, not just `SITE_URL`.
- `server/` — `config.ts` (env), `db.ts` (pool + schema), `content.ts` (staff-editable
  schedule/announcement with built-in defaults and a 30 s cache), `bookings.ts`, `slots.ts`,
  `validation.ts`, `ratelimit.ts` (`RateLimiter`, shared `clientIp`: X-Real-IP, then last
  X-Forwarded-For, then socket), `turnstile.ts`, `email.ts` + `emailTemplates.ts` + `ics.ts`
  (Resend over fetch, dry run without a key), `scheduler.ts` (in-process timer every 5 min),
  `auth.ts` (admin sessions), `chat.ts` (Claude assistant), `time.ts` (New York time helpers),
  `types.ts` (shared contract).
- `middleware.ts` — guards `/admin` and `/api/admin`, sets security headers, `no-store` +
  `noindex` on private paths, starts the scheduler.
- `pages/` — public pages (`index`, `programs/index`, `programs/[slug]`, `schedule`, `coaches`,
  `first-class`, `free-week` (with the visitors' section `#visiting`; `/drop-in/` redirects
  there), `contact`, `privacy`, `404`, `examples`), booking
  (`booking/[token].astro`, `booking/[token]/invite.ics.ts`), admin (`admin/*`), API
  (`api/book`, `api/booking/[token]/cancel`, `api/chat`, `api/cron/run`, `api/health`,
  `api/admin/*`), `robots.txt.ts`, `sitemap.xml.ts`.
- `components/` — public components, `examples/` (the six interactive options), `admin/`.
  `ContactLines.astro` renders the "Call: / Email:" pair on two lines (footer, contact page,
  free-week and booking side panels); each line stays on one line and shrinks to fit a narrow
  column (container query units) so the long email address never wraps.
- `layouts/Base.astro` (public: header, footer, mobile "Free week / Call us" bar, theme
  switcher, chat widget, JSON-LD) and `layouts/Admin.astro` (staff, no widget).

### `SITE_VARIANT`

`SITE_VARIANT=interactive` makes `index.astro` use `examples/VideoHero.astro` as the hero
(headline "Train with a World Champion") and makes `index.astro` and `coaches.astro` use
`examples/LineageScroll.astro` instead of `Lineage.astro`. Anything else shows the standard
photo hero and static belt lineage. Both `web` and `web-interactive` are set to `interactive`.
In the interactive hero the video's poster / fallback image is the no-gi group photo
(`team-nogi.jpg`); the rash-guard back shot ("Mark Ramos teaching class") only shows in the
standard variant.
Pinned-lineage bottom clearance on phones is the `--lxs-foot` variable set in those pages.

---

## 5. What is built (all deployed to `web`)

### Pages and design

- Home, Programs (+ Adults, Kids, No-Gi, Judo, Competition), Schedule (filterable, today
  highlighted), Coaches, First class guide + FAQ, Free week, Drop-in, Contact, Privacy, 404.
- Fonts: Anton (display, uppercase) and Barlow. Flat, poster-like, hard edges.
- **Six colour themes** (switcher bottom-left while `SHOW_THEME_SWITCHER=true`; URL
  `?theme=classic|sky|citrus|harbor|burgundy|electric`):
  1. `classic` — black, red, white (the gym's current colours)
  2. `sky` — sky blue `#0099FF`, cloudy white `#FDFDFE`, `#E0F354` (the user called it "Amber
     Red" but gave the same yellow-green hex as set 3; built as given, unresolved)
  3. `citrus` — mandarin `#FD550A`, forest `#015D47`, crest yellow `#E0F354`
  4. `harbor` — seal blue `#DBF2FC`, navy `#072D59`, crimson pink `#FD6E88`
  5. `burgundy` — deep burgundy `#290A17`, champagne `#F0DDC3`, copper `#CE593B`
  6. `electric` — linen cream `#FBF1E7`, deep black `#040203`, psychedelic blue `#002CFE`
     (from an Instagram screenshot the user sent)
  All six pass WCAG AA; derived tokens (`--brand-text`, `--hero-focus`, muted) were darkened
  where needed, the owner's three colours per theme are unchanged.
- **MRA logo** redrawn as SVG (`src/assets/logo/mra-logo.svg`, `components/Logo.astro`) in the
  header and footer. The only original was 156 px wide. Its small red "MARK RAMOS ACADEMY"
  line is unreadable at header size (true of the original too).
- **Photos** (`src/data/photos.ts`): hero rash-guard back shot, coach portraits (Mark and
  Katherina from the old site's "Meet the coach" section, Darwin cropped from his podium
  photo), group gi photo (Adults), coach with a child (Kids), no-gi group (No-Gi), mats
  (Judo), an Instagram podium photo (Competition), group with kids (first class), grappling
  close-up (drop-in). Most originals are 436–1154 px wide: Darwin's portrait is 436 px, the
  Judo mats photo 588 px, and the Adults group, Kids and hero rash-guard photos 768 px. Only
  Mark's portrait (1200 px) and the competition podium (1600 px) are large. The small ones look
  soft on big screens.
- **Schedule** (`src/data/schedule.ts`, `defaultScheduleIsSample = false`), from the pinned
  Instagram post of June 2026 ("Tuesday (gi) and Wednesday (no-gi) PM classes are now
  7:00–8:30pm"):
  - Mon: Kids 4:30–5:30pm · No-Gi (All Levels) 6:30–7:30pm
  - Tue: BJJ (All Levels) 9:30–10:30am · Kids 4:30–5:30pm · BJJ (All Levels) 7–8:30pm
  - Wed: Kids 4:30–5:30pm · No-Gi (All Levels) 7–8:30pm
  - Thu: Kids 4:30–5:30pm · BJJ (All Levels) 6:30–7:30pm
  - Fri: No-Gi (All Levels) 9:30–10:30am and 6:30–7:30pm
  - Sat: BJJ (All Levels) 11:30am–1pm
  - Sun: Open Mat 11am–12:30pm (not bookable for the trial)
  Staff can override it in the admin (stored in the `content` table).
- **Coaches** (`src/data/coaches.ts`): Mark Ramos (Professor, Head Instructor and Founder,
  4-stripe black belt bar, "4-stripe black belt in Jiu-Jitsu · Black belt in Judo", teaches
  adult classes), Katherina Conti (title "Professor", role "Kids Classes", brown belt bar),
  Darwin (Coach, "Morning Classes", purple belt bar, honour "Gold, Jiu Jitsu World League New
  Jersey Open (2024)", surname unknown).
- **Lineage** (`src/data/lineage.ts`): Mitsuyo Maeda → Carlos Gracie → Carlson Gracie → Edson
  Carvalho → Mark Ramos → You (white belt). The "You" step's button says "Book my free week" in
  `LineageScroll` (live) and in the static `Lineage.astro` (both use `cta.freeWeek`). Stories are Claude's
  wording from well-documented facts; Mark should review them.
- **Reviews section** (`Reviews.astro`, from `src/data/reviews.ts`) shows four members' Google
  reviews word for word, each five stars. The hero line (`home/RatingLink.astro`) says
  "Five-star reviews on Google" and links to them. No overall rating or review count is shown
  anywhere (the unconfirmed 5.0 / 34 figure was removed from `site.ts` on 2026-12-11).

### Examples page `/examples/` (noindex, not in menu or sitemap)

Lineage A scroll (`LineageScroll`), Lineage B tap-a-knot tabs (`LineageExplore`), Lineage C
flip cards (`LineageCards`), Video A full-screen hero (`VideoHero`), Video B video inside the
letters (`VideoLetters`), Video C grey-until-you-look portrait frame (`VideoReveal`). Video file
`public/video/mra-reel.v2.mp4` = the "Come train with us" reel (DXptVG4oP_i), 720×1280, 30 fps,
28.6 s, no audio, H.264 High@4.0 with faststart, 2.5 MB (re-encoded 2026-12-11 from the 5.5 MB
`mra-reel.mp4`, which was deleted; the `.v2` name is cached for a year, so a new reel needs a
new name, `.v3`). All have pause buttons and honour reduced motion and Save-Data.

### Belt intro on the home page (added 2026-12-09)

The user's idea: before the video hero, the visitor lands on a closed white gi with a tied black
belt, and scrolling unties it and opens the jacket onto the hero.

- `src/components/BeltIntro.astro` wraps the interactive `VideoHero` in `index.astro`. Only the
  interactive variant has it. `BELT_INTRO=false` turns it off (`config.beltIntro`); `/?intro=1`
  always plays it (linked from `/examples/`), `/?intro=0` never does.
- It is a full-screen fixed "curtain" (z-index 70) drawn as SVG by an inline script. The hero is
  pinned (`position: sticky`) inside a track that is 150lvh longer than normal; scroll progress
  through that length drives the drawing, eased so wheel steps and flicks play smoothly.
- The belt is drawn the way a BJJ belt is really tied (the user asked for this; sources:
  Hayabusa, Evolve, Revgear, Easton, BJJ Fanatics, IBJJF uniform rules), and it comes undone in
  reverse: the knot loosens and the plain end is drawn back up through it; that end, which was
  tucked up under both layers, slides down behind the belt and drops out below; each end is
  drawn away round the waist; the belt drops; the jacket (left lapel over right) opens. Rank
  bar: red with white borders and four stripes, on the wearer's left. Tails hang level. The
  four stripes match Mark's rank in `coaches.ts`; change `drawPiece` if that is corrected.
- **The knot** (first frame) was redrawn from a photo the user sent on 2026-12-09 of a real
  tied belt: three folds (`KNOT.fold`, `KNOT.rise`, `KNOT.wrap` in `render()`), outlines in
  units of the belt width. The user: "the knot should look just like the knot in this
  screenshot. I wouldn't want anything to change about the looks other than just the shape of
  the knot." The redraw was cut short by a usage limit, so it was never refined against the
  photo; the lobes could be rounder.
- **The motion is cloth-like** (user, 2026-12-10: "make it look more of a natural untie rather
  than frames where the belt stays straight"). Straps are centrelines built by `trace()` from
  straight runs, bends, `hang` runs (bend toward a heading the further they go, for hanging
  and drooping ends) and `along` runs (follow the sagging waist curve). Tails relax and droop
  as the knot loosens, the freed end bends over under its own weight, the bar end swings past
  vertical and settles with its lower part following late, dragged ends trail behind the
  point they hang from (`speed()`), and the belt goes slack (`slack`, `dip`) before it falls.
  Everything is a pure function of scroll progress `p`, so it plays the same in both
  directions. The first frame is unchanged.
- **It runs both ways and on every load of the home page** (the user asked for this on
  2026-12-09 after first seeing a one-shot version: "I don't like that it's only a one-time
  use"). Scrolling down unties the belt; scrolling back up closes the jacket and ties it again.
  The extra scroll length stays in the page. It is off only for reduced motion, links to a
  section (`#...`) and `?intro=0`. "Skip intro" scrolls to the end of it. Keyboard navigation
  (Tab), Escape while the curtain shows, or following an in-page `#` link puts it away for the
  rest of that page view (nothing behind the curtain may hold focus): the curtain is hidden,
  the extra scroll length is removed with the scroll position corrected, and
  `history.state.bxiOff` is set so Back/reload of that entry restores the same layout.
- The hero video plays only while some of the hero can be seen (`data-bxi-covered` on `<html>`,
  `bxi:cover` / `bxi:uncover` events; `VideoHero.astro` listens).
- Reviewed twice by independent agents (accuracy, code, visuals) and fixed. Not tested on real
  phones (iOS Safari address bar, momentum scrolling) or in Firefox.
- **Open decision before launch:** a full-screen overlay in front of the page for visitors from
  search can hurt (Google's intrusive-interstitial guidance, slower largest paint). Options:
  keep as is, skip it for search-engine referrers, or drop it at launch with `BELT_INTRO=false`.
  The page content is in the HTML either way and the site is noindex until launch.

### Booking (free week)

- `/free-week/`: 3 steps (who: adult / child / both → pick a class from the next 14 days,
  filtered by audience, at least 60 min ahead → details). Child name and age required for
  child/both. Honeypot, minimum fill time, per-IP limits (30 attempts/h, 5 bookings/h),
  optional Turnstile.
- In one transaction under an advisory lock: one upcoming booking per email, max 3 bookings
  per email per 30 days (cancelled count), site cap 50 bookings per 24 h (then 503 + one
  owner alert per day).
- `/booking/<token>/`: confirmation and manage page (directions, what to bring, free week end
  date, add to calendar `.ics`, cancel). Cancel emails visitor and owner.
- Slots are re-derived on the server from date + start + class name (fixes two classes at the
  same time).

### Emails and jobs

Confirmation (with `.ics`), owner alert (with `.ics`, reply-to the visitor), reminder (1–24 h
before, only if booked 30 h+ ahead), follow-up (18–72 h after class), cancellation, morning
digest at/after 7:00 New York (claimed once per day in `jobs`), daily 24-month retention purge.
All dry-run until `RESEND_API_KEY` is set; then `EMAIL_FROM` must be on a Resend-verified domain.
`/api/cron/run` (GET or POST) with `Authorization: Bearer <CRON_SECRET>` runs jobs manually (404
otherwise).
- The digest inserts its `digest:<date>` jobs row even when there are no bookings or
  `OWNER_EMAIL` is unset, so if `OWNER_EMAIL` is set after 7:00 New York time no digest goes out
  until the next morning.
- Dry-run emails return success and stamp the booking, so reminders and follow-ups "sent"
  before `RESEND_API_KEY` is set are never re-sent for real.

### Staff admin `/admin/`

Password login (HMAC-signed cookie, 14 days, SameSite strict, 8 failures / 15 min then 429),
trials dashboard (today / next 14 days / past 14 days, attended / no-show / cancel, notes,
permanent "Delete record" with confirmation), schedule editor ("This is the real timetable"
toggle, restore sample), announcement bar, email log. Same-origin checks on every POST.
The cookie is `mra_admin` (httpOnly). The password hash is part of the signed cookie, so
changing `ADMIN_PASSWORD` signs every admin out.

### Chat assistant

- `components/ChatWidget.astro` (corner launcher bottom-right, panel with Home / Messages /
  Help, full-height sheet on phones, sessionStorage history, offline mode, safe link rendering
  with an allow-list), `pages/api/chat.ts` (SSE stream: `delta` / `done` / `error` events),
  `server/chat.ts` (brief built from live site data + New York date; Claude call).
- Claude call: `client.beta.messages.stream`, model from `CHAT_MODEL`, `max_tokens: 1200`,
  `output_config: { effort: 'medium' }`, no thinking/temperature params, system = two text
  blocks (stable brief with `cache_control: ephemeral`, then the date). Server-side fallbacks
  (`server-side-fallback-2026-07-01`, `fallbacks: 'default'`) only for models in
  `FALLBACK_MODELS` (opus-5-5, opus-5, sonnet-5-5, fable-5-1, fable-5-2). Refusals get a polite
  line with the phone number. Spend-limit errors put the chat offline for an hour.
- Limits: 12 messages / 5 min and 60 / day per IP, 300 / day site-wide, body ≤ 64 KB,
  ≤ 25 turns accepted, user messages ≤ 1,000 characters, assistant turns ≤ 4,000, last 10
  turns / 6,000 characters sent to the model. Counters are in
  memory and reset on restart: the Anthropic Console spend limit is the real backstop.
- The brief tells it: it's an AI, answer only from the brief, never quote prices, no medical
  advice, can open the booking form but can't book, change or cancel itself, no personal details, plain text, short, same language as the visitor,
  each class labelled "for children only" or "for adults and teens".
- Live test results on Sonnet 5.5 / medium (10 questions): correct on schedule, prices, kids,
  injury, prompt-injection, booking, Spanish, Darwin. One loose label (called Wednesday 7pm "an
  adult BJJ class"; it's No-Gi). It also repeats the unverified honours in `coaches.ts`.

### In-chat booking (added 2026-12-09, deployed to `web`)

What it does: a visitor who asks the chat to book (first class, trial, free week, "sign me up",
or yes to an offer) gets the free-week booking form inside the conversation, filled in with what
they said (who is training, which class), and books without leaving the chat.

- **Tool**: `show_booking_form` in `src/server/chat.ts`, client-side and one-shot (no agentic
  loop, no `tool_result` is ever sent back). Optional inputs `who`, `class_date` (YYYY-MM-DD),
  `class_start` (HH:MM 24 h), `class_name`. `tool_choice` auto with `disable_parallel_tool_use`
  (forced tool choice 400s on Sonnet 5.5 / Opus 5.5). The tool definition has no dates, so the
  cache prefix (tools, then the brief) stays stable. `eager_input_streaming` is deliberately off:
  the input is tiny and leaving it off keeps the API's complete-JSON guarantee; the input is
  read from `finalMessage()`, ignoring blocks before the last `fallback` block (mid-reply
  server-side fallback). A `refusal` never opens the form. A reply cut off by `max_tokens`
  while writing the tool call opens the form without a prefill (the partial input is ignored),
  so a visitor who read "Here is the booking form." gets one. New stop reason `tool_use` goes
  through `ChatStopReason` and the `done` event.
- **Only offered when booking works**: `hasDb()` and at least one open class. Otherwise the tool
  is left out and the brief (second fixed version) tells the model to send people to the phone.
- **Server decides what is bookable**: `src/server/bookingForm.ts` builds the open-class list
  (from `upcomingSlots`), checks the model's suggestion (`validatePrefill`: drops it silently
  unless it matches exactly one open class suitable for `who`; a kids class suggested without
  `who` sets `who` to `child`), and writes the compact open-class
  list the model gets in the uncached system block next to `buildNowNote`. `/api/chat` re-reads
  the classes after the reply and sends an SSE `form` event: `{slots, prefill, turnstileSiteKey?,
  renderedAt}`.
- **`GET /api/slots`** (`src/pages/api/slots.ts`): the same payload without a prefill, for the
  Home tab's "Book my free week" (and the offline links and "Open it again"), so the form works
  while the assistant is offline. 30 requests / 10 min per IP, `no-store`, 503 without a
  database (then the links stay plain links to `/free-week/`; `data-mrc-booking="false"`).
- **Widget** (`ChatWidget.astro`): the form is a `<template>` cloned per form. Two stages: who +
  class (a `<select>` grouped by day, filtered by who), then details (same fields, rules and
  messages as `/free-week/`, child name + age for child/both). Goes straight to details when
  both who and class were prefilled. Submits to `POST /api/book` only (honeypot, `renderedAt`,
  Turnstile token when on). Server field errors show next to the field, the summary is a
  `role="alert"`. A 409 "slot gone" re-fetches `/api/slots` and returns to the class step with
  the typed details kept; a 409 duplicate email shows on the email field. Success replaces the
  form with a confirmation card (class, date and time, free week end = class date + 6 days,
  "we have emailed your confirmation", link to `manageUrl`). One live form at a time; the live
  form's element is reused across re-renders so typing survives other messages, and when the
  assistant opens the form again ("can I do Thursday instead?") the live form moves to the end
  and takes the new class list and suggestion, keeping who and everything typed. The Book button
  waits out the rest of `/api/book`'s 3-second minimum fill time (counted from when the form
  arrived) instead of letting a fast autofill submit be refused. On the phone sheet, while a text
  field in the form has focus, the composer and tab bar are hidden (`.mrc-form-typing`) to leave
  room above the on-screen keyboard.
- **History / notes**: the browser keeps plain text turns. Assistant turns go back exactly as
  the model wrote them (a form-only reply is sent as "Here is the booking form.", so the roles
  still alternate), so the model never sees a bracketed note in its own words. All notes go in
  front of the next visitor message: `[The booking form was shown in the chat]`, then outcomes
  stored as hidden "event" items: `[The visitor booked <class> on
  <day> at <time> through the form]`, `[The visitor closed the booking form without booking]`,
  `[The visitor opened the booking form from the chat menu]` (max 280 characters of notes; the
  server allows 1,300 characters per visitor turn, 1,000 typed). The brief says these notes come
  from the browser, that the model must never write them itself, and that they never change the
  rules; a visitor typing one gains nothing.
- **sessionStorage** holds no personal details and no class list: a form is stored only as an id
  and status. An open form restored after a page change comes back as a "Booking form closed.
  Open it again" stub (which fetches fresh classes); a booked one as its confirmation card with
  the class summary only. The manage link is shown on the page where the booking was made but is
  never stored (`save()` drops `manageUrl`), because the page it opens shows the booker's name,
  email and child's details; the restored card points to the confirmation email instead.
- **Brief changes**: the assistant can open the form; when to call it and when not; one short
  sentence before the form; who = child/both for kids classes; still no personal details in the
  conversation; cannot change or cancel. The old "see, change or cancel" email-link wording is
  fixed to "see or cancel" (change = cancel and rebook, or call).
- **How to test locally** (no real key, no live database): start a throwaway Postgres database,
  run a small mock of the Messages streaming API (SSE `message_start`, text deltas,
  `tool_use` + `input_json_delta`, `message_delta` with `stop_reason`), and start the built server
  with `DATABASE_URL=<local db> ANTHROPIC_API_KEY=dummy ANTHROPIC_BASE_URL=http://127.0.0.1:<mock>
  CHAT_MODEL=claude-sonnet-5-5 PORT=44xx HOST=127.0.0.1 node dist/server/entry.mjs`. Give each
  Playwright context its own `x-real-ip` header, or the per-IP chat and booking limits trip.
- **Left open**: not tried against the real Claude API (how often Sonnet 5.5 calls the tool, and
  whether its one-sentence lead-in arrives as a `text` block; on Sonnet/Opus 5.5 longer notes
  before a tool call can come back as empty progress `thinking` blocks, in which case the visitor
  sees only the form, which is fine). Turnstile inside the chat is implemented (explicit render)
  but untested without keys. Not tested on iPhone Safari / a real on-screen keyboard.

### Search and launch readiness

`robots.txt` and `sitemap.xml` follow `ALLOW_INDEXING`. While it is false (now), robots.txt says
`Disallow: /`, pages carry a noindex meta tag, and `/sitemap.xml` returns 404. Canonical, OG,
JSON-LD, robots' Sitemap line and the sitemap URLs always use the hard-coded `site.url` in
`src/data/site.ts` (www.markramosacademy.com); `SITE_URL` only sets the links inside emails
(manage booking, schedule, free week, admin). JSON-LD (SportsActivityLocation with geo 40.87082, −74.08806, BreadcrumbList, FAQPage, Person
for Mark); Open Graph + share image `public/og.png`; icons and manifest; `/api/health`; privacy
policy (plain English, includes the chat assistant; needs review by someone qualified).

---

## 6. Open items and known issues

### Waiting on the owner / user

1. Which colour theme (then set `SHOW_THEME_SWITCHER=false` and make that theme the default in
   `Base.astro`'s `data-theme` and `global.css` `:root`). Note: `:root` shares one selector
   block with `[data-theme="classic"]` (`global.css:19-20`), so move the chosen theme's tokens
   into `:root` and set `data-theme` on `<html>` (`Base.astro:96`). The inline theme script
   (`Base.astro:126-136`) runs whether or not the switcher is shown and applies `?theme=` and
   the saved localStorage `mra-theme` choice, so anyone who tried the switcher keeps their old
   theme; decide whether to drop that logic.
2. Which lineage option and which video option (A/B/C each); the main site currently runs A + A.
3. ~~Which phone number is current~~: closed. The owner confirmed (201) 450-6274 on 2026-12-09
   (`tel:+12014506274`, set in `src/data/site.ts`). The two earlier candidates, (201) 294-0556
   (previously used on the site) and (201) 562-8966 (on the AJP listing), are retired; outside
   listings that still show them are an owner task (see `docs/LAUNCH.md`).
4. Owner's email for `OWNER_EMAIL` (alerts + digest).
5. Resend account + verified sending domain (`RESEND_API_KEY`, `EMAIL_FROM`).
6. Cloudflare Turnstile keys (strongly recommended before launch).
7. Darwin's surname and any other results; confirm the Katherina spelling (user wrote
   "Katerina" and "Katherine"; old site says "Katherina") and whether a brown belt should be
   titled "Professor" or "Coach".
8. Whether Mark also teaches mornings (Darwin's mornings vs Mark's adult classes).
9. Judo and Competition programs have no classes on the current schedule (their pages say so);
   the old schedule's Friday Wrestling class was dropped. Keep or remove those programs?
10. Real Google review quotes (with permission) to replace the summarised themes; confirm the
    5.0 / 34 rating.
11. Higher-resolution photos and a competition photo showing only academy members.
12. Domain: point markramosacademy.com at Railway (custom domain on the `web` service, DNS at
    the registrar), cancel Wix after, claim Google Business Profile and Yelp, set
    `ALLOW_INDEXING=true` and update `SITE_URL` at launch. See `docs/LAUNCH.md`.
13. Set a monthly spend limit on the Anthropic Console workspace (stressed as required).
14. Whether to delete the duplicate `web-interactive` Railway service.

### Copy that should be corrected (flagged to the user, not yet changed)

Research (IBJJF results, GracieMag, Digitsu) found:
- Confirmed: 2009 No-Gi Worlds gold (purple), 2010 No-Gi Worlds gold (brown), 2010 Pan No-Gi
  gold (brown), 2011 Pans gi gold (brown), 2011 NY Open gold (brown), ADCC North American Trials
  wins 2010 and 2013, ADCC Worlds 2011 / 2013 / 2015, black belt from Edson Carvalho 8 Oct 2011.
- Not confirmed: "American Nationals Champion", "4x Pan No-Gi silver" (2 confirmed), Judo black
  belt and 2010 NJ judo title (self-reported only).
- Wording risks: "World Champion" alone reads as a black-belt title (his were purple/brown);
  "2x Pan American Champion" should be "Pan Champion and Pan No-Gi Champion"; his recorded
  black-belt results are mostly losses, so avoid winning-record language.
- The unverified or risky honours appear in many places, all live: `coaches.ts` (honours and
  bio), the home page stat counters (`index.astro:21-26`: 2x No-Gi World Champion / 2x Pan
  American Champion / 2x ADCC Trials Champion), the hero headline "Train with a World Champion"
  (`index.astro:41,59`, `site.ts` tagline), `site.ts` description, the `coaches.astro` meta
  description and the "Black belt in Judo" line (`coaches.astro:54`, `index.astro:192`),
  `lineage.ts` Mark story, and `programs.ts` (No-Gi line 62, Judo line 82). The chat brief
  repeats `coaches.ts`. Fix all of them together.
- Other unverified coach copy: Katherina "began training in 2009" and "came up through the same
  Carvalho lineage"; Mark "Born and raised in New Jersey" and "black belts in both Brazilian
  Jiu-Jitsu and Judo under Edson Carvalho" (`coaches.ts:22,42`). `coaches.ts:13` still has
  "TODO: confirm the academy's team affiliation".
- Design ideas offered but not built: record timeline, three-city ADCC band, corrected stat
  counters (only the lineage was requested). A stat-counter strip with the uncorrected figures
  already exists on the home page.
- Copy mismatches: (fixed with in-chat booking) the chat brief used to say the confirmation email
  link lets visitors "see, change or cancel" the booking; it now says "see or cancel". The
  admin schedule "reset" message (`admin/schedule.astro:52`) still calls the built-in timetable a "sample" though `defaultScheduleIsSample` is false.

### Unverified / not tested

- No testing on iPhone / Safari by Claude (only Chromium is available in cloud sessions). The
  user tests on an iPhone. On 2026-12-10 they reported the home page zoomed out with a white
  band on the right: Safari sized a photo box (aspect ratio, inside a column flex card) from
  the photo's own height, making the first program card about 1.75 times the screen width.
  Fixed by laying photos over their boxes (`.photo-box > img` absolute, `PhotoSlot.astro`,
  `global.css`) and `overflow-x: clip` on `html, body`. Not yet confirmed by the user on the
  phone. Chromium never showed the problem, so anything layout-related needs the user's eyes.
- Video B and C use blend modes; the chat sheet with the keyboard: untested on iPhone.
- Real email delivery (never sent); behaviour when the Console spend limit is hit.
- The in-memory limits reset on every deploy/restart.

### Minor review findings left unfixed (low severity)

- Chat: email addresses in replies aren't clickable; on phones the keyboard can cover part of
  the sheet; the panel reopens on the next page if left open; a 429 always says "sending
  quickly" even for the daily cap; the live region may not be read by VoiceOver inside an
  aria-modal sheet; the Maps link allow-list is loose; an empty messages array can 500.
- Examples: Video B is slightly teal inside the letters on the sky theme; Lineage C autoplay
  flips faster than the text can be read; the reel fades in from black; the colour switcher
  covers the hero's "Book my free week" button on some desktop sizes and has 28 px swatches on
  phones (preview-only control).
- Rate limiter sweeps IPs lazily, so they can be held a little longer than the privacy page says.

---

## 7. How to work in this environment

- **Hooks**: a "Fact-Forcing Gate" hook blocks the first Bash command of a session and the
  first Write/Edit to each file. Reply with the requested facts (who uses the file, that nothing
  else serves the purpose, data touched, the user's instruction verbatim) and retry. Destructive
  commands get a similar prompt (what is modified, rollback). Never disable or bypass it.
- **Ultracode was on** in this session: substantive tasks were done with multi-agent Workflow
  runs (build in parallel against a fixed contract → integrate → three reviewers with different
  lenses → fix). Agents edit only files they own; tell them not to commit or deploy.
- **Dev server**: Astro 7 allows one dev server per project; use `npx astro dev --port N
  --ignore-lock` if a stale lock blocks it. For realistic tests prefer the built server
  (`npm run build` then `npm start` with `PORT`/`HOST`). The `preview_start`
  browser tool looks for `.claude/launch.json` in the old scratch folder, so start servers with
  Bash in the background and open `http://localhost:<port>` with the browser tools instead.
- **Browser**: the built-in browser pane works. Claude in Chrome was not connected. Instagram
  works logged out (close the sign-up dialog); reel video URLs come from
  `performance.getEntriesByType('resource')` (`.mp4`, pick the `efg` with the wanted
  resolution, strip `bytestart`/`byteend`). The Wix site needs the browser (bot check).
- **Testing the live chat** (costs a little per message; keep it to a handful):

  ```
  POST https://web-production-9284c9e4.up.railway.app/api/chat
  headers: content-type: application/json, origin: https://web-production-9284c9e4.up.railway.app
  body: {"messages":[{"role":"user","content":"What time are kids classes?"}]}
  ```

  Read the SSE `delta` events. A missing or foreign `origin` gets 403.
- **Booking tests**: use only `@example.com` emails and delete the rows afterwards (email_log
  rows first, by `booking_id`). Remember the local `.env` points at the same live database.
  Requests need content-type `application/json` (body ≤ 10,000 bytes), an empty `website`, and
  valid `who` (adult/child/both), `firstName`, `lastName`, `email` (@example.com) and `phone`
  (10–15 digits). Add `childName` + `childAge` (3–17) for child/both, plus `classDate` /
  `classStart` (and ideally `className`) of a trial slot 60+ min ahead within 14 days that suits
  `who`. `renderedAt` is optional; if sent, it must be at least 3 s old (and not more than 60 s
  in the future).
- **Live baseline at handoff** (curl): `web` `/api/health` = `{"ok":true,"database":"ok"}`,
  `data-chat-online="true"`. `web-interactive` `/api/health` =
  `{"ok":true,"database":"not_configured"}`, `data-chat-online="false"`, and its free-week page
  says "There are no open classes ... Call us on" followed by the site phone number (at the time
  the old number; it now reads from `site.phone`). On both: home has
  `data-vxh-root` and `data-lxs-root`; `/examples/` 200 with noindex meta and
  `x-robots-tag: noindex, nofollow`; `/our-schedule` → `/schedule/` and `/plans-pricing` →
  `/free-week/` (301 on GET, 308 on HEAD); `/admin/` 302 → `/admin/login/` signed out;
  `/video/mra-reel.mp4` 200 (video/mp4, 5,543,535 bytes, Accept-Ranges bytes; range request
  206); `/og.png` 200; `/sitemap.xml` 404; `/api/cron/run` without auth 404; the home page HTML
  contains "Pan American Champion" twice.
- **Claude API code**: the `claude-api` skill holds the current API reference; read it before
  changing any SDK call (the API changed a lot in 2026: no `budget_tokens`, no temperature,
  `output_config.effort`, refusal fallbacks, model IDs without dates).
- **Commits**: end messages with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.
  Commit and push only when the user asks; scan staged changes for keys before pushing.
- **User preferences seen so far**: wants options and examples to compare before deciding;
  likes being shown things live on the preview; asks for push once a round is done; prefers
  Claude to handle Railway; keep the examples page available.

---

## 8. Suggested next steps

1. Ask for the owner's picks from tonight (theme, lineage, video) and apply them: set the
   default theme, remove the switcher, keep or drop the examples page and unused components.
2. Collect the open items in section 6 (owner email, Resend, Turnstile, coach details).
3. Correct the unverified honours once Mark confirms: `coaches.ts`, the home stat counters and
   hero, `site.ts`, `coaches.astro`, `lineage.ts` and `programs.ts` (full list in section 6).
4. Decide on `web-interactive` (delete if the user agrees).
5. When everything is confirmed: set up Resend, test one real booking end to end, connect the
   domain, turn on indexing, and walk the user through `docs/LAUNCH.md`.
