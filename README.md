# Mark Ramos Academy website

The public website for Mark Ramos Academy, a Brazilian Jiu-Jitsu, No-Gi, Judo and Wrestling academy at 79 S Main St, Lodi, NJ. It replaces the old Wix site at markramosacademy.com and adds online free-week booking with confirmation emails, reminders and a small staff admin area.

Owner-facing launch steps are in [docs/LAUNCH.md](docs/LAUNCH.md).

## Stack

- [Astro 7](https://astro.build) with `output: 'server'`. Every page renders on request, so schedule and announcement edits made in the admin appear without a redeploy.
- `@astrojs/node` in standalone mode: `npm run build` produces `dist/server/entry.mjs`, a self-contained Node server.
- Tailwind CSS 4 through `@tailwindcss/vite`. Colours are CSS custom properties in `src/styles/global.css`.
- Postgres (Neon) through the `postgres` package. Tables are created automatically on first use.
- [Resend](https://resend.com) for email, called over its HTTP API.
- Hosted on [Railway](https://railway.com).

Node 22 or newer is required (`process.loadEnvFile` is used to read `.env`).

## Local setup

```sh
npm install
cp .env.example .env   # then fill in what you need
npm run dev            # http://localhost:4321
```

The site runs with an empty `.env`. Without `DATABASE_URL` it shows the built-in sample content and online booking is turned off. Without `RESEND_API_KEY` emails are written to the server log instead of being sent.

Other scripts: `npm run build` and `npm start` (runs the built server).

### Checks

- `npm run typecheck`: `astro check` (TypeScript across `.ts` and `.astro` files, tests included).
- `npm test`: unit tests in `test/` with Node's built-in runner (`node --test`, TypeScript through `tsx`). They cover the pure rules: which classes can be booked (audience, lead time, the two-week window, closed days, daylight-saving changes, midnight), booking form validation, closed-day input, the rate limiter, canonical redirects, admin sessions, calendar invites, the health check's answer, the failed-email alert, which reminders and follow-ups the scheduler sends around closed days and when, the wording of every email, calendar cancellations and the email setup warning. They need no database and no network; `test/setup.ts` empties `DATABASE_URL`, `RESEND_API_KEY` and the like so a local `.env` cannot change that.
- `npm run check`: all three of the above plus `npm run build`. GitHub Actions runs it on every push and pull request (`.github/workflows/check.yml`).

## Environment variables

Set these in `.env` locally and as service variables on Railway. `.env.example` lists them with comments.

| Variable | Needed for | Notes |
| --- | --- | --- |
| `DATABASE_URL` | Booking, admin edits | Postgres connection string. Without it the site is read-only on built-in content. |
| `SITE_URL` | Emails, calendar invites | Public address, no trailing slash, e.g. `https://www.markramosacademy.com`. |
| `RESEND_API_KEY` | Sending email | Without it emails are logged (dry run). |
| `EMAIL_FROM` | Sending email | Sender name and address on a domain verified in Resend. |
| `OWNER_EMAIL` | Booking alerts, morning digest | Comma-separated for several people. |
| `ADMIN_PASSWORD`, `SESSION_SECRET` | Staff admin at `/admin` | Admin stays disabled until both are set. Use a long random `SESSION_SECRET`. The student area at `/students` needs `SESSION_SECRET` and the database. |
| `CRON_SECRET` | Optional | Lets an external scheduler trigger jobs over HTTP. |
| `VIDEO_BUCKET`, `VIDEO_BUCKET_ENDPOINT`, `VIDEO_BUCKET_ACCESS_KEY_ID`, `VIDEO_BUCKET_SECRET_ACCESS_KEY` | Student area videos | A Railway storage bucket (or any S3-compatible one). Staff upload straight to it and students play straight from it through signed addresses. Optional: `VIDEO_BUCKET_REGION` (default `auto`), `VIDEO_BUCKET_PATH_STYLE=true` for an older bucket. The site sets the bucket's CORS rule itself (uploads from its own address) the first time staff upload. Without a bucket, posts are text only. |
| `VIDEO_DIR` | Development | A folder to keep student area videos in when there is no bucket. Needs `SESSION_SECRET`. |
| `VIDEO_MAX_MB` | Optional | Largest video staff may upload, in MB. Default 2048. |
| `STUDENT_AREA_OPEN` | Preview only | `true` opens the student area to anyone with no sign-in, for looking around. Never on the live site: class videos would be public. Ignored when `ALLOW_INDEXING` is `true`. |
| `TURNSTILE_SITE_KEY`, `TURNSTILE_SECRET_KEY` | Optional | Cloudflare Turnstile spam check on the booking form. |
| `ALLOW_INDEXING` | Search engines | `false` until launch. While false, every page has `noindex`, `robots.txt` disallows everything and `/sitemap.xml` returns 404. |
| `ANTHROPIC_API_KEY` | Chat assistant | Claude API key. Without it the chat button still opens, with quick links and FAQs, and says the assistant is offline. |
| `CHAT_MODEL` | Optional | Claude model for the chat assistant. Defaults to `claude-sonnet-5-5`. |
| `CHAT_ENABLED` | Optional | Set to `false` to remove the chat button from the site. |

## Project layout

```
astro.config.mjs        Astro config, old Wix URL redirects
public/                 Static files: favicon, share image (og-mra.png), app icons, web manifest
src/
  data/                 Built-in content: site details, programs, coaches, FAQs, default schedule
  layouts/Base.astro    Page shell: meta and share tags, structured data, header, footer
  layouts/Admin.astro   Shell for the staff admin
  components/           Public components (header, footer, schedule table, FAQ, map, ...)
  components/admin/     Admin components
  pages/                Public pages, plus:
    admin/              Staff admin (password protected by src/middleware.ts)
    api/                JSON endpoints: booking, cancellation, admin actions, cron, health
    booking/[token]     A visitor's page for managing their booking, and its calendar invite
    robots.txt.ts       Generated per request from ALLOW_INDEXING
    sitemap.xml.ts      Lists every public page
  server/               Server-only code: config, database, content, bookings, email, scheduler
  middleware.ts         Admin sign-in check, security headers, starts the scheduler
  styles/global.css     Colours and shared component styles
```

## Editing content

- **Academy details** (name, address, phone, email, social links): `src/data/site.ts`.
- **Programs, coaches, FAQs**: `src/data/programs.ts`, `src/data/coaches.ts`, `src/data/faqs.ts`. These need a code change and a deploy.
- **Closed days** (holidays): staff close a day or a range of days, with an optional reason, at `/admin/closed/` (table `closed_dates`). No class on a closed day can be booked: the booking form lists the day as "Closed", the home page's next classes and every booking link skip it, `/schedule/` lists closed days in the next 30 days above the timetable, and `POST /api/book` checks the table afresh. Bookings made before a day was closed are not cancelled: the admin page lists them so staff can call, they get no reminder or follow-up for that day, and the morning digest says the day is closed.
- **Class schedule and announcement bar**: staff edit these in the admin at `/admin`. Values are saved in the `content` table and appear straight away (each server instance re-reads them at most every 30 seconds). `src/data/schedule.ts` holds the built-in timetable used until the first save, or when the database is unreachable. The admin can restore it.
- **Opening hours** shown in the footer, on the contact page and in search-engine data are worked out from the schedule (first class start to last class end each day), so they never need editing separately.

## Colours

`src/styles/global.css` defines the site's colours (red, black and white, chosen by the owner on 2026-12-18) as tokens under `:root`. The three owner-chosen colours must stay exactly as given; the other tokens (`--muted`, `--line`, the `-ink` colours, `--brand-text`, `--hero-focus`) are derived so every text and focus pairing meets WCAG 2.2 AA. Components only use tokens (`bg-brand`, `text-muted`, `text-brand-text`, ...), never raw colours. Use `text-brand-text`, not `text-brand`, for brand-coloured text.

## Emails and scheduled jobs

- **On booking** (`src/pages/api/book.ts`): the visitor gets a confirmation with a calendar invite and a link to their booking page, where they can cancel (there is no "change": to move a class they cancel and book again, and the emails say so); the owner gets an alert. The "Before you come" list in the confirmation, the reminder and on the booking page comes from one helper, `beforeYouCome()` in `src/data/firstVisit.ts` (arrive early, the program's own `bring`, nails and jewelry).
- **On cancelling**: the visitor's email carries a cancelling calendar file (`METHOD:CANCEL`, same UID), so a calendar app that has the class removes it; the owner gets a notice.
- **Scheduled jobs** (`src/server/scheduler.ts`): a reminder about a day before class, a follow-up the day after, and a morning digest (from 7am) to the owner listing the day's trial visitors. The follow-up goes from 10am academy time on the day after the class (never after 9pm, never more than 72 hours after it); a booking staff marked as attended is thanked for coming, one left unmarked is asked how it went and offered another class, since it may be a no-show. The timer starts at server boot (`server.mjs` requests `/api/health/` once it is listening; the middleware's call starts the scheduler, and in `astro dev` the first request does) and runs every five minutes. Each job records what it has done, so repeated runs never send twice.
- **Half-done email setup**: with `RESEND_API_KEY` set but `EMAIL_FROM` left at Resend's sandbox sender, or `SITE_URL` still localhost, the server logs one warning at startup naming the variable. Sending is not blocked.
- **External trigger**: if the service sleeps or you want a backup, an outside cron can `POST /api/cron/run` with `Authorization: Bearer $CRON_SECRET`.
- Every email attempt is logged in the `email_log` table and visible in the admin.
- **A failed visitor email**: if a visitor's confirmation or reminder cannot be sent (not a dry run), the owner gets an alert, once per booking, with the person's name, class, phone and email, so someone can call them. A failed confirmation also shows on that booking in the admin ("Confirmation email not sent"). Neither ever fails or delays the booking itself (the alert is sent in the background); if the alert cannot be sent either, it is logged.

## Chat assistant

A round button in the bottom-right corner of every public page opens a small messenger with Home, Messages and Help tabs. The staff admin does not show it.

- **Widget** (`src/components/ChatWidget.astro`, rendered by `Base.astro`): vanilla JS, no framework. It sends the visible conversation to `POST /api/chat` and streams the reply in. Paths, the academy's phone number and Google Maps links in a reply become links; nothing is rendered as HTML. The conversation is kept in the visitor's `sessionStorage` (last 24 items) and is never stored on the server.
- **Route** (`src/pages/api/chat.ts`): same-origin only, rejects bodies over 64 KB from the declared length before reading them, validates the conversation (up to 25 turns, 1,000 typed characters per visitor message plus room for the booking notes below), passes the model only the last 10 turns within 6,000 characters, and answers with server-sent events (`delta`, `form`, `done`, `error`). Before the stream starts, failures are JSON: 400, 403, 429 with `retry-after`, or 503 with `offline: true`.
- **Model call** (`src/server/chat.ts`): the system prompt is built from the site data and the live schedule, so the assistant answers only from what the academy has published. That brief is prompt-cached (in two fixed versions: booking in the chat available or not); a second, uncached block carries the current New York date and time and, when booking is available, the open classes for the next 14 days.
- **In-chat booking**: when booking is available (database configured and at least one open class), the model has one client-side tool, `show_booking_form` (optional `who`, `class_date`, `class_start`, `class_name`). Calling it only asks the site to show the booking form; it never books and never sees personal details. `/api/chat` checks the suggestion against the real open classes (`src/server/bookingForm.ts`), drops anything that does not match, and sends a `form` event with the open classes, the checked prefill, the Turnstile site key (if on) and a server `renderedAt`. The widget draws the form in the conversation; the visitor's details go straight to `POST /api/book`, the same endpoint and protections as `/free-week/`. The Home tab's "Book my free week" opens the same form without the model, from `GET /api/slots` (rate-limited, `no-store`), so it also works while the assistant is offline. Without a database the links go to `/free-week/` as before. What happened in a form reaches the model only as short bracketed notes in front of the visitor's next message (`[The booking form was shown in the chat]`, `[The visitor booked <class> on <day> at <time> through the form]`), never the details typed into it. If the assistant opens the form again while one is open, the open form takes the new suggestion and keeps what was typed. The saved conversation in the tab never holds typed details, the class list or the manage-booking link.
- **Rate limits** (in memory, reset on restart): 12 messages per 5 minutes and 60 per day for each visitor IP, and 300 per rolling 24 hours for the whole site, after which the chat says it is taking a break. Replies are capped at 1,200 output tokens. If the API reports a spend limit, the chat goes offline for an hour before trying again. Because these limits live in memory, the hard backstop on cost is the monthly spend limit set on the Anthropic Console workspace; set it low.
- **Model choice**: the default is `claude-sonnet-5-5`. `claude-haiku-5-5` is a much cheaper option for short questions like these; the owner can switch by setting `CHAT_MODEL=claude-haiku-5-5` on Railway and redeploying.

## Deploying to Railway

1. Install the [Railway CLI](https://docs.railway.com/guides/cli), then `railway login` and `railway link` to the project.
2. Add a Postgres database (or use Neon) and set the environment variables above on the service.
3. Service settings (dashboard, Settings tab):
   - Build command: `npm run build` (Railpack, Railway's default builder, detects Node and runs this).
   - Start command: `npm start` (runs `node ./server.mjs`, which serves `dist/` with compression and caching headers)
   - Healthcheck path: `/api/health`
   - Restart policy: on failure
4. Deploy the current directory with `railway up`.

The server listens on the `PORT` Railway provides and on all interfaces (`server.host` in `astro.config.mjs`).

Health check, two forms:

- `/api/health/` (Railway's deploy health check) always answers 200, because public pages keep working on built-in content without a database. The body is honest: `{"ok":true,"database":"ok"}` normally, `{"ok":false,"database":"unreachable"}` when `DATABASE_URL` is set but the database does not answer within 3 seconds (bookings are failing), and `{"ok":true,"database":"not_configured"}` when there is no database at all.
- `/api/health/?strict=1` answers 503 in the unreachable case (200 otherwise). Point an uptime monitor at this one so someone is told when bookings stop working.

Settings are kept in the dashboard rather than a `railway.json`: Railway has deprecated config-as-code files in favour of Infrastructure as Code (`.railway/railway.ts`), new services cannot opt into `railway.json`, and existing files stop being read on 1 January 2027. To manage the service as code, add the `railway` package as a dev dependency and describe the service in `.railway/railway.ts` (see [Railway's Infrastructure as Code docs](https://docs.railway.com/infrastructure-as-code)), then `railway config plan` and `railway config apply`.

Hashed build assets under `/_astro/` are served with a one-year immutable cache header by the Node adapter. Pages are rendered per request and not cached.
