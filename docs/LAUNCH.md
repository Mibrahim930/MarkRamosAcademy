# Launch checklist

Everything that has to happen before the new website replaces the old Wix site at markramosacademy.com. Work through it in order. Items marked **(developer)** need someone comfortable with Railway and DNS; everything else the academy can do.

## 1. Decide and supply content

- [ ] **Choose a colour theme.** Open the preview site, use the colour picker in the bottom corner to compare the six sets, and tell the developer which one you want. The picker is removed at launch.
- [x] **Confirm the phone number.** Confirmed on 2026-12-09: (201) 450-6274. The site and its emails now use it. Old listings still show (201) 294-0556 or (201) 562-8966, so update the number on Google Business Profile, Instagram, Facebook, the AJP listing and anywhere else the academy is listed.
- [ ] **Send the real class schedule.** The site currently shows sample times, with a "Sample timetable" note. Once you can sign in to the admin, you can enter the schedule yourself at `/admin/schedule/`; saving it removes the note.
- [ ] **Send better photos where you have them.** Every box now shows a real photo (`src/data/photos.ts`); the Judo program's mats photo is the weakest. Landscape photos from a phone are fine; good light matters more than the camera.
- [ ] **Check the coach details.** Confirm Mark's current black belt degree and team affiliation, Katherina Conti's rank, and whether any other coaches should be listed.
- [ ] **Check the answers in the FAQ**, especially loaner gis, the youngest age for kids classes and changing facilities.
- [ ] **Confirm the drop-in policy** for visitors from other academies (mat fee, waiver). Fill in `site.dropIn` in `src/data/site.ts` and it appears in the visitors' section of `/free-week/`.
- [ ] **Confirm the Google rating** shown on the home page (currently "5.0"), and if you like, pick two or three Google reviews you have permission to quote.
- [ ] **Read the privacy policy** at `/privacy/`. Have someone qualified review it, and tell us about anything that does not match how the academy actually works.

## 2. Set up email (Resend)

Booking confirmations, reminders and your alerts are sent by Resend, an email delivery service.

- [ ] Create a free account at [resend.com](https://resend.com) using the academy's email address.
- [ ] In Resend, go to **Domains**, add `markramosacademy.com`, and choose the US region.
- [ ] Resend shows a few DNS records (an MX record and TXT records for SPF and DKIM). Add each one, exactly as shown, wherever the domain's DNS is managed (see step 4). Then click **Verify** in Resend. It can take from a few minutes to a few hours.
- [ ] Also add a DMARC record so Gmail and Yahoo trust the emails: a TXT record named `_dmarc` with the value `v=DMARC1; p=none;`.
- [ ] In Resend, create an **API key** with "Sending access" only, and give it to the developer through a password manager or in person, not by email or text.

## 2b. Turn on the chat assistant (Anthropic)

The chat button in the corner of the site answers visitors' questions using Claude, an AI service from Anthropic. Until a key is added, the button still works but tells visitors the assistant is offline and offers your phone number and email.

- [ ] Sign in to the [Anthropic Console](https://console.anthropic.com) with the academy's account, and add a payment method under **Billing**.
- [ ] **Set a monthly spend limit** on the workspace the key will belong to, in the Console's settings for that workspace. This step is required. Start low and raise it later if the chat is busy; when it is reached the assistant stops answering and visitors are pointed to the phone and email until the next month. The site has its own message limits too, but they reset whenever the site restarts, so this is the only cap on cost you can rely on.
- [ ] Under **API keys**, create a key in that workspace, named something like "Website chat". It is shown only once.
- [ ] In Railway, open the website service, go to **Variables**, and add `ANTHROPIC_API_KEY` with the key as its value. Paste it straight from the Console into Railway; do not send it by email or text. Railway redeploys the site when the variable is saved.
- [ ] Open the site, click the round button in the bottom-right corner, and ask a question such as "What time are adult classes?" to check that a reply comes back.
- [ ] Optional: the assistant uses Claude Sonnet by default. To spend less, set `CHAT_MODEL=claude-haiku-5-5` on Railway; it costs much less per message, though its answers may be less polished, so try a few questions after switching. To remove the chat button altogether, set `CHAT_ENABLED=false`.

## 3. Configure the live site on Railway (developer)

Set these service variables on Railway:

- [ ] `DATABASE_URL`: the Postgres connection string.
- [ ] `SITE_URL`: `https://www.markramosacademy.com`
- [ ] `RESEND_API_KEY`: from step 2.
- [ ] `EMAIL_FROM`: `Mark Ramos Academy <hello@markramosacademy.com>` (any address on the verified domain).
- [ ] `OWNER_EMAIL`: where booking alerts and the morning list of visitors go. Separate several addresses with commas.
- [ ] `ADMIN_PASSWORD`: the password staff use at `/admin`. Make it long, and share it only with staff who need it.
- [ ] `SESSION_SECRET`: a long random value (for example the output of `openssl rand -hex 32`). Nobody needs to remember it.
- [ ] **Strongly recommended: turn on Cloudflare Turnstile** (free). Create a widget for the site's domain at [dash.cloudflare.com](https://dash.cloudflare.com) under **Turnstile**, then set `TURNSTILE_SITE_KEY` and `TURNSTILE_SECRET_KEY`. Every booking sends a confirmation email to whatever address is typed in, so without a check that a real person is booking, a script could use the form to send our emails to strangers; the site's own limits (3 bookings per email address in 30 days, 50 bookings a day in total) contain the damage but do not stop it.
- [ ] `ANTHROPIC_API_KEY`: for the chat assistant, from the step below.
- [ ] `SHOW_THEME_SWITCHER=false`, once the theme is chosen and set as the default.
- [ ] Leave `ALLOW_INDEXING=false` until step 6.
- [ ] Deploy with `railway up` and check that `https://<railway address>/api/health` shows `"ok":true` and `"database":"ok"`.

## 4. Move the domain from Wix to Railway (developer, with the owner)

- [ ] Find out where the domain is registered. If it was bought through Wix, Wix also manages its DNS. You can either keep it registered at Wix and change the DNS records there, or transfer it to another registrar (Cloudflare, Namecheap, Porkbun) first. Keeping it at Wix is quicker; transferring takes up to a week and is best done before launch day.
- [ ] Before changing anything, write down the existing DNS records, especially any **MX** records. If the academy receives email at an `@markramosacademy.com` address, those records must stay or email will stop.
- [ ] In Railway, open the service, go to **Settings > Networking > Custom Domain**, and add `www.markramosacademy.com`. Railway shows a CNAME record (and a TXT record to prove ownership). Add them in the DNS settings.
- [ ] Add `markramosacademy.com` (without www) as well, so both addresses work. If your DNS provider cannot point the bare domain at Railway, set a redirect from `markramosacademy.com` to `https://www.markramosacademy.com` at the DNS provider instead.
- [ ] Wait until Railway shows both domains as active with a certificate, then open the site at the new address.
- [ ] **What happens to the old site:** as soon as the DNS records point to Railway, visitors see the new site. The Wix site still exists in your Wix account but is no longer reachable at your address. Keep it, unpublished, for a month in case you need to copy anything from it.
- [ ] **The Wix subscription:** once the new site has been live for a few weeks and nothing is missing, cancel the Wix Premium plan in Wix under **Subscriptions**, and turn off auto-renewal. If the domain is still registered with Wix, do not cancel the domain itself, only the site plan; or transfer the domain away first.

## 5. Old links keep working

These addresses from the Wix site redirect automatically to the new pages, so old bookmarks and search results still work:

| Old address | Goes to |
| --- | --- |
| `/our-schedule` | `/schedule/` |
| `/plans-pricing` | `/free-week/` |

If you know of other old links that people use (in Instagram bios, flyers, QR codes), send them to the developer so they can be added.

## 6. Let Google and others find the site

- [ ] Set `ALLOW_INDEXING=true` on Railway and redeploy. This removes the "do not index" signals and publishes the sitemap at `/sitemap.xml`.
- [ ] Add the site to [Google Search Console](https://search.google.com/search-console), verify ownership with a DNS TXT record, and submit `https://www.markramosacademy.com/sitemap.xml`.
- [ ] **Google Business Profile:** claim or sign in to the academy's profile at [business.google.com](https://business.google.com). Check the name, address, phone number (the one confirmed in step 1), website (`https://www.markramosacademy.com`), category (Martial arts school or Jiu-jitsu school), and opening hours, and make sure they match the website. Add the new photos.
- [ ] **Yelp:** claim the listing at [biz.yelp.com](https://biz.yelp.com) and update the same details.
- [ ] Update the website link in the Instagram and Facebook profiles, and anywhere else the academy is listed.
- [ ] Paste a page address into a Facebook or iMessage chat to check that the share preview shows the academy's image and title.

## 7. Test before announcing

- [ ] **Book a free week end to end** on your phone, using your own email: pick "My child" once and "Me" once.
- [ ] Check that the confirmation email arrives (look in spam too), the calendar invite opens, and the "manage your booking" link works.
- [ ] Check that the owner alert arrives at every `OWNER_EMAIL` address.
- [ ] Cancel one of the test bookings from the link in the email and confirm both emails about the cancellation arrive.
- [ ] Sign in at `/admin`, find the test bookings, and mark them as cancelled.
- [ ] The next morning, check that the daily visitor list arrived; the day before a booked class, check that the reminder arrived.
- [ ] Turn on the announcement bar from the admin, check it appears, then turn it off.
- [ ] Open the site on a phone and a computer and click through every page.

## 8. Final switches

- [ ] Theme switcher off: `SHOW_THEME_SWITCHER=false`.
- [ ] Indexing on: `ALLOW_INDEXING=true`.
- [ ] Sample schedule replaced with the real one (the "Sample timetable" note is gone).
- [ ] Photos checked by the owner (every box has one; swap any he dislikes in `src/data/photos.ts`).
