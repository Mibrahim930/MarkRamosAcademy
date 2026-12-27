# Launch checklist

Everything that has to happen before the new website replaces the old Wix site at markramosacademy.com. Items marked **(developer)** need someone comfortable with Railway and DNS; everything else the academy can do.

## Launch-day switches

These are settings ("variables") on the live website service in Railway. A change takes effect when Railway restarts the site. If Railway shows the change as staged, press **Deploy**.

Do these in order, on the day the domain moves (step 4).

- [ ] Wait until `https://www.markramosacademy.com` opens the new site (step 4).
- [ ] Set `SITE_URL` to `https://www.markramosacademy.com`. The links in emails and calendar invites use it.
- [ ] Set `EMAIL_FROM` to an address on the verified domain, for example `Mark Ramos Academy <hello@markramosacademy.com>`.
- [ ] **Remove** the `EMAIL_TEST_RECIPIENT` variable. While it is set, every email (confirmations, reminders, staff alerts) goes to that one address instead of the customer.
- [ ] Set the Turnstile keys, `TURNSTILE_SITE_KEY` and `TURNSTILE_SECRET_KEY` (see step 3).
- [ ] Remove `REVIEW_KEY`. This turns comment mode off.
- [ ] Set `ALLOW_INDEXING=true`, so Google can list the site (see step 6). Do this last. From then on, every other address of the site, including the `up.railway.app` one, permanently redirects to `https://www.markramosacademy.com`. Browsers remember that redirect, so never set it before the domain works.
- [ ] Update the Google Business Profile with the new website address (see step 6).

**How the site is deployed (developer).** Each Railway service runs one fixed commit. Pushing to GitHub does not change the site. To put a new version live, use the Railway `connect-service-source` tool with the branch and the commit, as described in `docs/HANDOFF-CURRENT.md`. Do not use `railway up`.

## 1. Content

- [x] **Colour theme.** Chosen: black, red and white. The colour picker has been removed.
- [x] **Phone number.** Confirmed on 2026-12-09: (201) 450-6274. The site and its emails use it. Old listings still show (201) 294-0556 or (201) 562-8966, so update the number on Google Business Profile, Instagram, Facebook, the AJP listing and anywhere else the academy is listed.
- [x] **Class schedule.** The real schedule is on the site. Staff can change it at `/admin/schedule/`.
- [ ] **Coach details.** Bios and photos for Coach Christopher Torres and Coach Jonas (they show "TBD" now). Check Mark's listed titles.
- [ ] **Better photos where you have them.** Landscape photos from a phone are fine; good light matters more than the camera. The owner can ask for any photo to be swapped.
- [ ] **Check the FAQ answers.** One question is still open: the youngest age for kids classes. The site does not state one yet.
- [x] **Drop-in policy** for visitors from other academies. The waiver line is on `/free-week/` (from `site.dropIn` in `src/data/site.ts`). The owner chose not to mention mat fees.
- [ ] **Read the privacy policy** at `/privacy/`. Have someone qualified review it, and say if anything does not match how the academy works.

## 2. Set up email (Resend)

Booking confirmations, reminders and staff alerts are sent by Resend, an email service.

- [ ] Create a free account at [resend.com](https://resend.com) with the academy's email address.
- [ ] In Resend, go to **Domains**, add `markramosacademy.com`, and choose the US region.
- [ ] Resend shows a few DNS records (an MX record and TXT records). Add each one, exactly as shown, wherever the domain's DNS is managed (see step 4). Then click **Verify** in Resend. It can take a few minutes to a few hours.
- [ ] Also add a DMARC record so Gmail and Yahoo trust the emails: a TXT record named `_dmarc` with the value `v=DMARC1; p=none;`.
- [ ] Create an **API key** with "Sending access" only. Hand it over through a password manager or in person, never by email or text.

## 2b. The chat assistant (Anthropic)

The chat button in the corner answers visitors' questions using Claude, an AI service from Anthropic. Without a key, the button still works but says the assistant is offline and offers the phone number and email.

- [ ] In the [Anthropic Console](https://console.anthropic.com), add a payment method under **Billing**.
- [ ] **Set a monthly spend limit** on the workspace the key belongs to. This is required: it is the only cost cap you can rely on. When it is reached, the chat points visitors to the phone and email until the next month.
- [ ] Under **API keys**, create a key named something like "Website chat". It is shown only once.
- [ ] In Railway, add it as `ANTHROPIC_API_KEY`. Paste it straight from the Console into Railway.
- [ ] Open the site, click the round button in the bottom-right corner, and ask "What time are adult classes?" to check that a reply comes back.
- [ ] Optional: `CHAT_MODEL=claude-haiku-5-5` costs much less per message (answers may be less polished). `CHAT_ENABLED=false` removes the chat button.

## 3. Railway settings (developer)

Check that the live service has these variables:

- [ ] `DATABASE_URL`: the Postgres connection string.
- [ ] `RESEND_API_KEY`: from step 2.
- [ ] `OWNER_EMAIL`: where booking alerts and the morning list of visitors go. Separate several addresses with commas.
- [ ] `ADMIN_PASSWORD`: the staff password for `/admin`. Make it long and share it only with staff who need it.
- [ ] `SESSION_SECRET` and `CRON_SECRET`: long random values (for example from `openssl rand -hex 32`). Nobody needs to remember them.
- [ ] `SITE_VARIANT=interactive`: keeps the home page as it looks now (video hero and scrolling lineage).
- [ ] **Student area videos.** Add a storage bucket to the Railway project, give the live service its credentials as `VIDEO_BUCKET`, `VIDEO_BUCKET_ENDPOINT`, `VIDEO_BUCKET_ACCESS_KEY_ID` and `VIDEO_BUCKET_SECRET_ACCESS_KEY` (variable references to the bucket, so no key is copied). Staff upload from the browser straight to the bucket; the site tells the bucket to allow that from its own address the first time a video is uploaded, also after the domain moves. Without a bucket the student area still works, with text posts only.
- [ ] **Turnstile** (free, strongly recommended). Create a widget at [dash.cloudflare.com](https://dash.cloudflare.com) under **Turnstile**. Add both `www.markramosacademy.com` and `markramosacademy.com` as its hostnames. Then set `TURNSTILE_SITE_KEY` and `TURNSTILE_SECRET_KEY`. Without it, a script could use the booking form to send our confirmation emails to strangers.
- [ ] After deploying, check that `https://<site address>/api/health` shows `"ok":true` and `"database":"ok"`.

## 4. Move the domain from Wix to Railway (developer, with the owner)

- [ ] Find out where the domain is registered. If it was bought through Wix, Wix also manages its DNS. Keeping it at Wix and changing the records there is quickest; moving it to another registrar takes up to a week and is best done before launch day.
- [ ] Before changing anything, write down the existing DNS records, especially any **MX** records. If the academy receives email at an `@markramosacademy.com` address, those records must stay or email will stop.
- [ ] In Railway, open the service, go to **Settings > Networking > Custom Domain**, and add `www.markramosacademy.com`. Add the CNAME and TXT records Railway shows.
- [ ] Add `markramosacademy.com` (without www) too. If the DNS provider cannot point it at Railway, redirect it to `https://www.markramosacademy.com` there instead.
- [ ] Wait until Railway shows both domains as active with a certificate, then open the site at the new address.
- [ ] **The old site:** once DNS points to Railway, visitors see the new site. Keep the Wix site, unpublished, for a month in case anything needs copying from it.
- [ ] **The Wix plan:** after a few weeks with nothing missing, cancel the Wix Premium plan under **Subscriptions**. If the domain is still registered with Wix, cancel only the site plan, not the domain.

## 5. Old links keep working

These Wix addresses redirect to the new pages automatically:

| Old address | Goes to |
| --- | --- |
| `/our-schedule` | `/schedule/` |
| `/plans-pricing` | `/free-week/` |

Send the developer any other old links people use (Instagram bio, flyers, QR codes) so they can be added. **(developer)** The list is `redirects` in `astro.config.mjs`.

## 6. Let Google and others find the site

- [ ] `ALLOW_INDEXING=true` (in the launch-day switches). This also publishes the sitemap at `/sitemap.xml`.
- [ ] Add the site to [Google Search Console](https://search.google.com/search-console), verify it with a DNS TXT record, and submit `https://www.markramosacademy.com/sitemap.xml`.
- [ ] **Google Business Profile** at [business.google.com](https://business.google.com): check the name, address, phone number, website (`https://www.markramosacademy.com`), category (Martial arts school or Jiu-jitsu school) and opening hours, so they match the website. Add new photos.
- [ ] **Yelp:** claim the listing at [biz.yelp.com](https://biz.yelp.com) and update the same details.
- [ ] Update the website link on Instagram, Facebook and anywhere else the academy is listed.
- [ ] Paste a page address into a Facebook or iMessage chat and check that the preview shows the academy's image and title.

## 7. Test before announcing

- [ ] **Book a free week end to end** on a phone with your own email: once as "My child" and once as "Me". Pick a class two or more days away for at least one of them.
- [ ] Check that the confirmation email arrives (look in spam too), the calendar invite opens, and the "manage your booking" link works.
- [ ] Check that the staff alert arrives at every `OWNER_EMAIL` address.
- [ ] Cancel one test booking from the link in the email. Check that both cancellation emails arrive: one to you, one to staff.
- [ ] Keep the other booking until its class day. In the 24 hours before the class, the reminder should arrive. (A class booked less than 30 hours ahead gets no reminder.) Shortly after 7am on the class day, the staff list of that day's visitors should arrive at the `OWNER_EMAIL` addresses.
- [ ] Then sign in at `/admin/`, find the test bookings, and mark them as cancelled.
- [ ] Turn the announcement bar on from the admin, check it shows, then turn it off.
- [ ] Click through every page on a phone and on a computer.

## The student area (added 2026-12-27; not live yet)

The student section runs on the preview only. Before it is switched on for real students:

- [ ] **(developer)** Database backups are running, and one restore has been tried. There are none today.
- [ ] **(developer)** The live site and the preview use separate databases. Check that `web` and `web-preview` do not have the same `DATABASE_URL` in Railway. The site's own clean-up removes deleted posts and abandoned uploads from whatever database it is given.
- [ ] **(developer)** `STUDENT_AREA_OPEN` is not set to `true` on the live service. It opens every class video to anyone.
- [ ] **(developer)** A second video bucket for the live service, in the East, with the four `VIDEO_BUCKET*` variables pointing at it.
- [ ] Decide the order: move the domain first, then add students. If students are added first, moving the domain signs every one of them out, and their set-up text shows a `railway.app` address.
- [ ] Decide who holds the staff password and what happens when a coach leaves. It also opens the trial bookings.
- [ ] Mark has decided about filming children.
- [ ] Mark and the developer have read the student section of the privacy page.
- [ ] Mark has checked the list of move names the search treats as the same (`docs/SEARCH-NAMES.md`).
- [ ] One real class clip from the phone used for filming has been played on an iPhone, an Android phone and a Windows PC, on mobile data.

**Before going back to an older version of the site (developer).** Open Student posts, then "Recently deleted", and press **Delete now** on every post that must not come back. A version of the site from before deleted posts were kept for 7 days does not know they are deleted and shows them to students again.
