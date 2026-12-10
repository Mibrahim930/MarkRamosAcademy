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
