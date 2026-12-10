# Support agents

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

#### Support agent B: the four Google reviews — STILL RUNNING at the time of this update

Brief: new `src/data/reviews.ts`; rework `src/components/Reviews.astro`; all four reviews (Wilbert Batista, Mina Ibrahim, Dayana Jovel, Jansel Zamora; full names; whole sentences only, no word changed) on the home page; Dayana Jovel's on the kids program page. May edit only: `src/data/reviews.ts`, `src/components/Reviews.astro`, `src/components/home/RatingLink.astro`, the reviews section of `src/pages/index.astro`, the kids program page.
