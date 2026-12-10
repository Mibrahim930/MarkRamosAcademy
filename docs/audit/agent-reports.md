# Polish build: every agent's full report

Generated 2026-12-10 16:36 UTC from the workflow journal. The same data as JSON: `docs/audit/build-reports.json`. Text is the agents' own words; nothing here has been checked by the lead unless `docs/HANDOFF-POLISH.md` says so.

## Design system (`build:design`)

### Done

- **interaction-01**: Added the motion and press tokens to a new theme-independent :root block in global.css: --dur-fast/--dur/--dur-slow, --ease-out, --lift (4px), --lift-card (6px) and --sink (2px). .btn, .pressable and .card-link now share one pressable pattern. Hover (inside @media (hover:hover) only) and :focus-visible raise the box up-left onto a hard square block in --press-shadow. :active lands it back onto the block. On touch (hover:none) :active sinks the box 2px and tints it with currentColor. The shadow is ink on light pages, hero-ink on .on-hero bands and dark-ink on .on-dark bands, set from ancestors so an .on-hero tile on a light page keeps ink. Disabled and aria-disabled boxes do not move. Under reduced motion nothing moves but the block still shows. While a box is lifted, the focus ring's offset grows by the lift so the ring goes round the box and its block, not through it. I dropped the old .btn-outline hover inversion: an ink fill plus an ink block merged into one blob. Base.astro gets an empty passive touchstart listener so iOS Safari applies :active.
- **pages-b-pressable-states**: Hover is limited to devices that can hover, so after a tap on a phone a button no longer stays lifted or filled (checked with touch emulation: Menu/Close is flat after the tap). .btn has a real press state. .choice gets a hover and press tint, the 3px ring on the whole box through :has(input:focus-visible) (the dot's own ring is removed), and a disabled style. I did not add the proposed inset brand bar on checked: the keep list says the ink fill stays as it is.
- **interaction-02**: Added .card-link: a whole-box link with a 2px ink border that rises 6px. .card-arrow nudges 6px right on hover and focus, and a PhotoSlot photo inside zooms to 1.04 (no zoom under reduced motion). A .btn inside a.card-link is decoration and rides with the card instead of lifting on its own. The rule is in the doc comment: a .card on its own is information and has no hover. Markup changes in index.astro are for the page owners (see notes).
- **pages-a-pressable-cards**: Built the .card-link class plus the stretched-link variant: .card-link on the container and .stretched-link on the main link. Its ::after covers the card, the card draws the ring and rises while that link has focus, and every other a, button, input, select, textarea, label or summary inside is lifted above the cover automatically. I tested it by injecting sample cards with Playwright: a click on the inner button goes to its own link, a click on the body text goes to the main link, and hover, focus and press behave in classic and electric. Using it on the home, program and /programs/ pages is for the page owners.
- **research-pressable-cards-system**: Same system as above (.card-link, the stretched variant, informational .card stays static). Which boxes become links (home steps, contact cards) is page work, left to the page owners.
- **interaction-03**: .chip, .choice and a new .tap class are the non-moving small controls. Hover tints the background with 9% of the text colour and a press with 18%, as an overlay layer, so it shows on light, hero and dark bands and on selected chips and checked choices. To make that layering work I changed .chip and .choice to set background-color instead of the background shorthand. FAQ rows use .tap with a 12px bleed. The marquee toggle is in index.astro: its owner can add .tap (see notes).
- **interaction-04**: The ring on .btn-primary is now --ink on light pages, --hero-ink on hero bands and --dark-ink on dark bands, so it no longer matches the button's own colour. Added .inset-focus: the ring is drawn inside in currentColor and the box does not move. Both phone-bar links use it.
- **interaction-07**: html scroll-padding-top is calc(var(--header-h) + 1rem). --header-h (4rem on phones, 5rem from sm) is now the one source for the header height, the phone menu panel and scroll-padding. I did not add scroll-margin to .field > div: the focus handler below covers it. Removing scroll-mt-28 from free-week.astro is left to its owner.
- **standards-04**: Set scroll-padding-bottom from what is on screen: about 5.5rem with the chat launcher, and on phones 5rem with the bar or 9.25rem with the bar plus the launcher. Chromium does not scroll for keyboard focus when the element is already inside the window, even under a fixed bar, so scroll-padding alone did not fix it. I added a small focusin handler in Base.astro that reads those scroll-padding values and scrolls a :focus-visible element clear of the header, bar and launcher. A tab walk over /, /first-class/, /schedule/, /contact/ and /coaches/ at 390, 820 and 1440 now reports zero covered focus stops; before, there were 17 to 43 per page at 390.
- **interaction-10**: The FAQ box no longer rotates. The plus inside it (now an SVG) rotates 45 degrees to a cross, and the box turns brand-coloured with brand-ink when open. Answers open smoothly where the browser supports ::details-content and interpolate-size; elsewhere they open instantly as before. The existing reduced-motion rule cuts the animation.
- **interaction-11**: Added --select and --select-ink tokens. They default to accent; electric overrides them with brand blue and white. Checked: in electric, selected text is rgb(0,44,254) on white.
- **interaction-13**: Phone menu rows: the current page is in brand-text with a 6px inset bar on the left, each row has a trailing arrow icon, and rows tint on hover and press (.tap) with a bleed to the screen edge. Below the list: a Drop-in visitors link, a full-width 'Book my free week' button and a 'Call (201) 450-6274' button with a phone icon.
- **pages-b-mobile-menu**: The menu is now a full-height fixed panel that starts where the header ends, so an announcement bar above it is allowed for. While it is open the page cannot scroll (html[data-scroll-lock]) and everything except the header is inert, so Tab cannot wander behind the panel. The header goes to the --z-menu layer so the panel covers the phone bar and the chat launcher. The menu closes on Escape (focus goes back to the button), when a link in it is clicked, when the screen widens to 48rem or more, and when the page comes back from the back/forward cache. A separate outside-click close is not needed because the panel covers the whole page below the header. The button keeps its width when its label switches between Menu and Close. Checked with Playwright touch emulation.
- **pages-b-footer**: Rewrote the footer. Mark's belt (BeltBar, black with 4 stripes) now sits at the top of the footer, aligned with the content, with a hairline outline so it shows on the dark band. A border-t in the new dark-line colour separates the footer from a CTA band above it. The button reads 'Book my free week', is a normal btn-primary (accent on dark bands), and stays on one line with grid columns 1.25fr/1.3fr/1fr/0.85fr. All footer links are at least 44px tall. On phones, class hours and links sit side by side through a wrapper that uses display:contents from sm up. The Anton wordmark is gone; the logo now carries the name as its accessible label.
- **pages-a-footer-details**: The belt is visible in every theme (fixed belt colours plus the outline on dark bands). The bottom rule moved to an inner element, so it runs only across the content width.
- **interaction-14**: Created src/components/ui/Icon.astro: arrow-right, external (the same box-and-arrow the chat uses), plus, chevron-right, phone, pin; square caps, 2.5px stroke, hidden from screen readers. Created ui/ExternalLink.astro, which adds target=_blank, rel=noopener, the external icon and a screen-reader-only '(opens in a new tab)'. The footer's Get directions, Instagram and Facebook links use it, and the FAQ and the phone menu use Icon. Other files with new-tab links are listed in notes.
- **interaction-16**: (a) Added <meta name=theme-color>. The inline theme script fills it from the active theme's --bg (on DOMContentLoaded and load), and the theme switcher calls window.mraSyncThemeColor() when the theme changes; checked: harbor gives #dbf2fc, then electric gives #fbf1e7. (b) Moved the quick-actions nav to straight after <Header/>, so it is now the 4th and 5th tab stop instead of the last. (c) og.png: not done, see skipped.
- **standards-12**: theme-color done as above. The favicon.ico part is skipped (see skipped).
- **organisation-style-tokens**: Added named layer tokens: --z-raise 1, --z-header 30, --z-mobile-bar 40, --z-preview 50, --z-chat-launcher 55, --z-menu 58, --z-chat-panel 60, --z-intro 70, --z-skip 100. Used them in my files: header z-(--z-header), mobile bar, skip link and theme switcher. Wrote down the phone breakpoint rule (below 48rem = Tailwind md; @media (width < 48rem) in CSS, matchMedia('(width < 48rem)') in scripts) and converted the one min-width: 48rem in global.css. Also added a --color-dark-line token for hairlines on dark bands and removed the raw #000 shadow in ThemeSwitcher.
- **organisation-belt-rendering**: Added fixed belt tokens (--belt-black, -red, -brown, -purple, -blue, -white) and src/components/ui/BeltBar.astro (rank, stripes 0-4, size sm/md/lg) with matching .belt-* CSS. The rank bar is red on a black belt and black on the others, and on dark bands the belt gets a hairline outline. The legacy empty <div class=belt> still draws Mark's belt, now in the fixed tokens instead of --ink; it is kept only until the pages switch. The footer uses BeltBar; coaches, index and Lineage are for their owners.

### Skipped or needs the owner

- **research-cta-verb-labels**: It conflicts with the brief, which says the tight header button and the phone bar read 'Free week' and every other button reads 'Book my free week'. So the header and phone bar keep 'Free week' / 'Call us'. Every other free-week button in my files now reads 'Book my free week' (the footer's 'Start your free week' changed, and the phone menu's button uses it). If the owner wants a verb on the header ('Book free week'), that is his call.
- **standards-12 (favicon.ico)**: public/ is not one of my files. Someone who owns public/ needs to generate a 16/32px favicon.ico from public/favicon.svg. site.webmanifest declares theme_color #0b0b0b while the header is white in classic; set it to the chosen theme's --bg once the owner picks a theme.
- **interaction-16 (c) og.png**: public/og.png is not one of my files, and redoing it is a design job that needs the owner's chosen theme and photo.

### Files changed

- `src/styles/global.css`
- `src/components/Header.astro`
- `src/components/Footer.astro`
- `src/components/Faq.astro`
- `src/components/ThemeSwitcher.astro`
- `src/layouts/Base.astro`
- `src/components/ui/Icon.astro`
- `src/components/ui/ExternalLink.astro`
- `src/components/ui/BeltBar.astro`

### notesForOthers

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

### unverified

- I could not check a real iPhone or Safari. Touch was checked only with Playwright's hasTouch/isMobile emulation in Chromium. That covers sticky hover and the menu; the iOS :active fix (the touchstart listener) and theme-color in Safari's bar are untested.
- The smooth FAQ opening needs ::details-content, which Firefox and Safari may not support; they fall back to opening instantly, and I did not test them.
- axe: 0 violations on /, /first-class/, /coaches/ (390 with the phone menu open) and /contact/, in all six themes at 390 and 1440. I did not run it on every route or at 820.
- The tab walk found zero covered focus stops on 5 routes at 390, 820 and 1440, but it only tests the centre point of each element.
- Focus and hover screenshots were looked at for the CTA band (all six themes), footer and FAQ (classic, electric, harbor), and the injected test cards (classic, electric). Sky, citrus and burgundy were not looked at on light pages.
- The legacy .belt on coaches and home now draws fixed black instead of the theme's ink; I did not take a screenshot of it on those pages.
- I did not run a production build, as instructed.

## Data and content (`build:data`)

### Done

- **organisation-kids-audience-field**: programs.ts: the kids `audience` is now an audience line, 'For kids. No experience needed.', so the /programs/ eyebrow, the kids hero and the chat brief's 'Who it is for' no longer show a coach credit. I did not invent an age range: there is a TODO comment at that line for the owner's range. Coach credit now comes from data: Coach.teaches (ProgramSlug[]) and coachesFor(program) in coaches.ts (kids gives Katherina). The page part (a 'Your coach' or 'Taught by' line on program pages) is in the notes. A shared CHILD_AGE constant belongs to organisation-booking-rules-shared, which is not mine.
- **organisation-coach-facts-source**: coaches.ts is now the one file for coach facts. Added slug (also used as the #anchor), firstName, stripes (Mark 4), rankLine ('4-stripe black belt in Jiu-Jitsu · Black belt in Judo', 'Brown belt', 'Purple belt'), headline (Mark's three stat counters), teaches and photo:PhotoId. `honours` is renamed to `honors`; `honours` is kept as a deprecated alias that holds the same array. Added headCoachCopy, which holds every prose sentence about Mark's record, worded exactly as before: tagline, siteDescription, coachesPageDescription, adultsIntro ('has won at the highest level' is also winning-record language), noGiIntro, judoIntro, competitionIntro and lineageStory. site.ts (tagline, description), programs.ts (four intros) and lineage.ts (Mark's story) now read from it. Rendered text is unchanged; I checked it by bundling and printing every string. Shared bullet-list markup: src/components/ui/InfoBulletList.astro (the honors list can use `columns`).
- **organisation-first-visit-copy**: New src/data/firstVisit.ts: arriveEarlyMinutes=15, arriveLine, wear, bringList (the four /first-class/ items, 'jewellery' changed to 'jewelry'), checklist (three sentences for the booking page and emails), oneLine (calendar invite) and showUpStep (home step, same text as today). faqs.ts 'What should I wear' is now built from `wear`. Its text changed a little: 'A T-shirt or rash guard, and shorts or leggings without zips or pockets. If you already own a gi, bring it. … bring sandals or slides …'. The kids program `bring` ('zips or buttons') is left as it is: it is gear for that program, and buttons matter for children.
- **organisation-photo-keys**: photos.ts keys are now the file names ('team-gi', 'coach-mark-ramos', 'nogi-rolling', …), declared with `satisfies Record<string, Photo>`, plus `export type PhotoId`. Program.photo and Coach.photo are typed as PhotoId. legacyPhotoLabels (deprecated) maps every old label to its id, and getPhoto(key) accepts either, so pages that still pass label="Open mat with visitors" keep their photo. PhotoSlot has a new `photo?: PhotoId` prop; `label` is kept but deprecated. The striped placeholder now shows only in dev. In production a missing key gives an empty aria-hidden box (the layout holds) and a console warning. Darwin's alt text is unchanged because it describes the banner in the photo; the conflict with his listed result is in the owner questions.
- **organisation-copy-consistency**: Data side only. site.ts now exports `cta` = { freeWeek: 'Book my free week', freeWeekShort: 'Free week', freeWeekHref: '/free-week/', call: 'Call us', firstClassGuide: 'First class guide', classTimes: 'Class times' }, plus fullAddress (one line) and addressLines (two lines). schedule.ts has formatTimeRange(start, end, 'dash' | 'compact' | 'words'), for one time format everywhere. Items (a) to (g) in pages and components are in the notes.
- **organisation-type-duplication**: New src/lib/contracts.ts, which imports nothing: WHO, EXPERIENCE and STYLES as const arrays with the derived types Who, Experience and Style, plus EXPERIENCE_OPTIONS (the visitor form labels 'Brand new' / 'Some training' / 'I hold a belt rank'). ClassSlot.style is now typed as Style. Changes needed in server and page files I do not own are in the notes.
- **pages-b-copy-us-english**: Data files: 'coloured belts' changed to 'colored belts' (Mark's bio), 'Children practise' to 'practice' (kids body), 'travelled' to 'traveled' (Maeda story), 'jewellery' to 'jewelry' (firstVisit.bringList), and the `honours` field to `honors` (alias kept). ContactLines comment: colour changed to color. No British spellings are left in src/data, src/lib or my components. The visible strings in pages, emails and API messages are listed in the notes.
- **research-class-hours-split**: schedule.ts: hoursFrom(classes, gap=60) now gives each day `blocks` [{opens, closes}]. Classes with 60 minutes or less between them merge (BLOCK_GAP_MINUTES), and blocksFrom() is exported. `opens` and `closes` are kept as deprecated fields, so the current footer, contact page and Base.astro still work. Also added formatDayHours(h), which gives 'Tue 9:30–10:30am · 4:30–5:30pm · 7–8:30pm' style text or 'Closed', and openingHoursSpecification(classes), one schema.org entry per block. New src/components/ui/InfoClassHours.astro reads the live schedule itself, with props short (Mon/Tue), dtClass, ddClass and class. Blocks are nowrap, so a day with several blocks wraps between them, and a screen-reader comma separates them. I checked the output through the Astro container: Mon 4:30–7:30pm; Tue 9:30–10:30am · 4:30–5:30pm · 7–8:30pm; Wed 4:30–5:30pm · 7–8:30pm; Thu 4:30–7:30pm; Fri 9:30–10:30am · 6:30–7:30pm; Sat 11:30am–1pm; Sun 11am–12:30pm.
- **standards-09**: JSON-LD data: openingHoursSpecification(classes) in schedule.ts gives 11 entries (Tuesday has 3, Wednesday and Friday have 2 each). The edit Base.astro needs is in the notes.
- **pages-a-photo-sizes**: PhotoSlot has a new `sizes` prop that defaults to the old value. New src/lib/photo-sizes.ts holds the measured presets: programCard, programRow, programAside, narrowColumn and halfColumn. I measured them on the dev server at 390, 820, 1024, 1280, 1440 and 1920 wide. Which call site gets which preset is in the notes. I skipped the optional per-photo tint colour: it would need raw hex values outside the token blocks.
- **standards-13**: Same as pages-a-photo-sizes: the prop and the measured presets are in place. Desktop home program cards measure 348px, so the programCard preset ('(min-width: 1024px) 350px, …') makes a DPR 1 desktop pick the 480w file once index.astro passes it. I could not re-measure after the change because the call sites are not mine.
- **pages-b-coaches-photos**: I re-cropped src/assets/photos/coach-mark-ramos.jpg with PIL from 1200x1600 to an 872x1090 (4:5) frame. It runs from just below the wall logo to his knees, x 164-1036, y 470-1560, saved at quality 92. The original is in git history and backed up at /tmp/claude-0/s/211289017676/scratchpad/build/data/coach-mark-ramos.original.jpg. Alt text is now 'Mark Ramos kneeling on the mats in a black gi' (the logo is no longer in frame). Position is 'center 45%', which keeps his face and belt in the 4:3 phone and tablet boxes. Screenshots on the dev server at 390, 820 and 1440 show him filling the frame; the before shots on :4520 show the logo filling it. The grid-column fix for Katherina's oversized box is in coaches.astro: see the notes.
- **pages-a-head-coach-tablet**: Data side: the new crop plus 'center 45%' fixes the tablet framing on its own. At 820 the full-width 4:3 box now shows Mark from head to hands, not a wall logo (home-coach-820-after.png). PhotoSlot also has a `position` override prop if a page wants a different crop. Switching the section to two columns from md is optional and is in the notes.
- **research-connect-coaches-programs-classes**: Data side. ClassSlot has an optional `coach?: CoachSlug` override. coaches.ts adds CoachSlug ('mark-ramos', 'katherina-conti', 'darwin'), getCoach, headCoach, coachFor(classSlot), classesTaughtBy(classes, slug) (sorted Mon to Sun, then by time), coachesFor(program), coachHref(slug) = /coaches/#slug and coachScheduleHref(slug) = /schedule/?coach=slug. coachFor applies the HANDOFF decision as a rule, so it also works on admin-edited timetables, whose zod schema strips unknown fields. Kids go to Katherina, weekday classes before noon to Darwin, other bookable adult classes to Mark, and the non-trial Open Mat to no one. Output checked: Mark Mon 6:30pm, Tue 7pm, Wed 7pm, Thu 6:30pm, Fri 6:30pm, Sat 11:30am; Katherina Mon to Thu 4:30pm; Darwin Tue and Fri 9:30am; adults and no-gi are Mark and Darwin; judo and competition are Mark.

### Skipped or needs the owner

- **organisation-kids-audience-field (age range)**: Owner question: what age range do the kids classes cover (the booking form accepts 3 to 17, and adult programs say 14 and up), and are the kids split into age groups? Until then the kids eyebrow reads 'For kids. No experience needed.'
- **research-connect-coaches-programs-classes (confirmation)**: Owner question (HANDOFF open item 8): does Mark also teach the weekday morning classes, does Darwin teach both Tuesday gi and Friday no-gi mornings, who teaches Saturday 11:30am BJJ (the rule gives Mark), and who runs the Sunday Open Mat (the rule gives no coach)? The helpers follow the recorded decision. The audit advises not showing coach names publicly until the owner confirms.
- **organisation-photo-keys (Darwin facts)**: Owner question: Darwin's podium photo banner says IBJJF New Jersey Fall International Open 2025, but his listed honor is 'Gold, Jiu Jitsu World League New Jersey Open (2024)'. Which results are right, should both be listed, and what is his surname? Both texts are unchanged.
- **standards-09 (which hours Google shows)**: Owner question: should Google show class blocks (what the data now produces), or staffed open hours? I also chose to merge classes 60 minutes or less apart (Monday and Thursday show 4:30–7:30pm). That is the `gap` argument of hoursFrom if the owner wants the exact class times.
- **organisation-coach-facts-source (wording)**: The unverified honors and claims stay exactly as worded, as instructed. They now all live in coaches.ts (honors, bio, headline, headCoachCopy) for the owner's correction.

### Files changed

- `src/data/coaches.ts`
- `src/data/programs.ts`
- `src/data/schedule.ts`
- `src/data/site.ts`
- `src/data/lineage.ts`
- `src/data/faqs.ts`
- `src/data/photos.ts`
- `src/data/firstVisit.ts`
- `src/assets/photos/coach-mark-ramos.jpg`
- `src/components/PhotoSlot.astro`
- `src/components/ContactLines.astro`
- `src/components/ui/InfoBulletList.astro`
- `src/components/ui/InfoAddress.astro`
- `src/components/ui/InfoClassHours.astro`
- `src/lib/contracts.ts`
- `src/lib/photo-sizes.ts`

### notesForOthers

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

### unverified

Pages do not use InfoClassHours, InfoAddress, InfoBulletList, the photoSizes presets or the coach helpers yet. I checked the components by rendering them through the Astro container API on the dev Vite config, not on a real page. I checked the data helpers by bundling them with esbuild and printing their output. Running `npx esbuild` downloaded esbuild 0.28.2 into the npx cache; package.json and node_modules are untouched. I could not run `astro check`, because typescript and @astrojs/check are not installed, so the new types (PhotoId, Style, CoachSlug, the satisfies clauses) are not machine-checked. All 15 public routes return 200 on :4540 and no placeholder is rendered. No axe run was needed: PhotoSlot's markup is unchanged for existing photos. While I was adding PhotoSlot's new import, the dev server could not load it and pages with photos returned 500 for about a minute; touching the file fixed it. The full-page look of the Mark crop at 1024 to 1280, and on a real iPhone, was not checked.

## Server and performance (`build:server`)

### Done

- **standards-01**: Compression is now done in the app. package.json `start` is now `node ./server.mjs`. That file loads dist/server/entry.mjs with ASTRO_NODE_AUTOSTART=disabled and serves the adapter's own standalone handler through src/server/nodeListener.mjs. The listener uses `compression` 1.8.2 (the one package I installed), with brotli or gzip and a 1 KB threshold. Its filter never compresses text/event-stream, so the chat stream is not buffered, and it skips no-transform responses and image/video types. The lock file was patched by hand so it only adds compression and its dependencies: local npm 10.9 had stripped the existing `libc` fields. A unit check with a stand-in handler passes: brotli and gzip work, Vary is set, the event stream is not compressed and its chunks arrive every 100 ms, video is not compressed. Server comes up on PORT/HOST the way the adapter resolves them and shuts down cleanly on SIGTERM, waiting up to 10 s for open requests.
- **standards-02**: /_image is guarded in src/middleware.ts using src/server/images.ts. Only these are accepted: href must be a photo under src/assets (the list comes from import.meta.glob metadata, so it covers both the build's /_astro/ paths and dev's /@fs/ paths); f=webp; params limited to href/w/h/f (no q); w in RENDER_WIDTHS [480,720,800,1200,1600] and smaller than the photo, or equal to the photo's own width (Astro's capped size); h within 1 px of the photo's proportions. Anything else gets 400 and a `[image] refused` log line. In production every accepted variant is resized once and kept in memory, and simultaneous requests for the same variant share one resize. Caching is off in dev, because dev paths don't change when a photo is replaced. Checked on dev: all 29 emitted URLs return 200, and an 83-request crawl at 3 sizes had zero failures. w=4000&f=png, q=100, w=999 and avif all return 400.
- **standards-03**: astro.config.mjs passes bodySizeLimit: MAX_REQUEST_BODY_BYTES (128 KB, defined in src/server/policy.mjs) to the adapter. It was 1 GiB, and the limit also covers chunked bodies. The middleware returns 413 early for any declared Content-Length above that, which also works in dev: a 200 KB POST to /api/book got 413 there. I added a shared bodyTooLarge(request, max) helper in src/server/http.ts for routes with smaller caps. book.ts is not mine, see notes.
- **standards-05**: (a) Slash: src/server/canonical.ts (no imports, tested with 17 cases) is called from the middleware. It sends 301 for GET/HEAD page paths without a trailing slash and keeps the query string. Not redirected: /api/*, /_*, /@*, paths with a file extension, /404 and /500 (Astro.rewrite('/404') runs the middleware again). I kept trailingSlash 'ignore' and wrote it out explicitly in astro.config, because 'always' would also redirect /api/* fetch calls. Checked on dev: /schedule -> /schedule/; /our-schedule -> /schedule/ in one hop; /api/health 200; robots.txt 200; /programs/nope/ still 404. (b) Host: when ALLOW_INDEXING=true, any host other than www (from site.url) gets 301 to https://www.markramosacademy.com + path. GET/HEAD only. Never applied to /api/*: the health check, and cron, whose Authorization header would be dropped across hosts. Never applied to localhost. (c) Every 404 now gets X-Robots-Tag: noindex in the middleware, whatever ALLOW_INDEXING says. The canonical tag and meta on the 404 page are not mine, see notes.
- **standards-06**: src/server/policy.mjs holds the header rules and is shared by the middleware and nodeListener.mjs. That listener covers static files, which never reach Astro's middleware. Headers on every response: X-Content-Type-Options, Referrer-Policy, X-Frame-Options SAMEORIGIN, Cross-Origin-Opener-Policy same-origin, Permissions-Policy (now also payment=() and usb=()), HSTS on https (in production, X-Forwarded-Proto https is trusted for this), and an enforced CSP with only frame-ancestors 'self', base-uri 'self' and object-src 'none', which cannot block any script. HTML also gets a full Content-Security-Policy-Report-Only: default-src 'self', script-src 'self' plus challenges.cloudflare.com, style-src 'self' 'unsafe-inline', img data:, frame-src www.google.com and challenges.cloudflare.com, form-action 'self', report-uri /api/csp-report. The new src/pages/api/csp-report.ts logs one `[csp]` line per violation. It is rate-limited, takes at most 8 KB, drops query strings and masks booking tokens (/booking/<token>). Checked on dev with curl, and a Playwright crawl confirmed the only report-only messages are the inline scripts listed in notes.
- **standards-07**: src/server/content.ts was rewritten. Both keys are read in one query, and simultaneous requests share that one read. After 30 s the stored copy is still served at once while a background refresh runs. Only the first read after startup waits, for at most 2 s (withTimeout plus a TimeoutError in db.ts), then falls back to the built-in content and retries every 5 s. When the database fails, the last good copy is kept. A generation counter stops a read that was already in flight from overwriting a fresh save. health.ts now uses the same withTimeout. An 11-case unit check with a fake database passes. Results: a slow database answers in 2004 ms instead of 15 s; 20 simultaneous stale requests make 1 query; with the database down, the staff timetable is kept; invalid rows fall back to the defaults; a save is not overwritten by an older read.
- **standards-08**: Cache headers: in production, /video/* gets public, max-age=86400, stale-while-revalidate=604800, and files named *.vN.* get a year, immutable. /og.png, favicon, icons and the webmanifest get a day plus SWR. These are applied only to 200, 206 and 304 responses, never to a 404. Fonts and hashed assets are under /_astro/ and the adapter already marks them immutable (checked on 4520). Video: re-encoding as H.264 at 720p saved only 10% (CRF 26: 5.0 MB vs 5.5 MB), so I did not replace the existing file. AV1 at the same 720x1280 (SVT-AV1 CRF 36) is 3.48 MB, 37% smaller, with SSIM 0.992 and PSNR 46.8 against the source; a frame-crop comparison looked identical and Chromium plays it ('probably', decodes). I added it as public/video/mra-reel.av1.v1.mp4. It is not used until VideoHero adds a <source>, see notes. I did not make a lower-resolution 480p phone version (2.9 MB): it is visibly softer on a full-screen 3x phone hero, so not the same visual quality.
- **organisation-api-boundaries**: (a) New src/server/http.ts with json(), fail() (same shape as book.ts), callUs, contactLine and bodyTooLarge(). slots.ts, health.ts, cron/run.ts, booking/[token]/cancel.ts and the middleware's 401 now use them. The cron 500 and the admin 401 bodies now also include ok:false. (c) New src/server/schemas.ts with ClassInput, ScheduleContent, AnnouncementInput, AnnouncementContent, isAllowedLink and ANNOUNCEMENT_MAX. content.ts safeParses each stored row and logs `[content] stored "schedule" is invalid, using defaults: <path: message>`. The built-in timetable passes the schema. (b) was skipped: review.ts is off limits.

### Skipped or needs the owner

- **organisation-api-boundaries (b)**: Adding try/catch to src/pages/api/review.ts: I was told never to touch that file.
- **organisation-api-boundaries (a) remainder**: book.ts, chat.ts and server/chat.ts are not mine. Their json/fail/callUs/contactLine copies still need replacing, see notes.
- **standards-05 (c) page part**: The noindex prop on Base.astro and the 404.astro description belong to other engineers. The header side (X-Robots-Tag noindex on every 404) is done.
- **standards-08 (1)(2) markup**: The <source> elements and the effectiveType skip in VideoHero.astro belong to another engineer. The AV1 file is ready; a 480p H.264 version was not made because it is visibly lower quality.

### Files changed

- `server.mjs`
- `package.json`
- `package-lock.json`
- `astro.config.mjs`
- `src/middleware.ts`
- `src/server/policy.mjs`
- `src/server/nodeListener.mjs`
- `src/server/canonical.ts`
- `src/server/images.ts`
- `src/server/http.ts`
- `src/server/schemas.ts`
- `src/server/content.ts`
- `src/server/db.ts`
- `src/pages/api/csp-report.ts`
- `src/pages/api/slots.ts`
- `src/pages/api/health.ts`
- `src/pages/api/cron/run.ts`
- `src/pages/api/booking/[token]/cancel.ts`
- `public/video/mra-reel.av1.v1.mp4`

### notesForOthers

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

### unverified

Nothing that only exists in production was run, because I could not build or start servers: compression and static-file headers in the real dist, the adapter's chunked-body limit, the in-memory /_image cache, and the /_astro href matching in the build (it matched in dev, and the hashed names on 4520 have the shape the glob metadata produces). Those are covered by check-production.sh, which has not been run. I could not see the dev server's console, so the `[csp]` and `[image]` log lines were not seen there. The CSP endpoint answered 204. The content.ts fallback was tested only with a fake database, not by breaking the local test DB, because direct DB access was denied. Turnstile under the report-only policy was not tested (it is not configured locally). AV1 playback was checked only in Chromium, not on Safari or iOS devices.

## Programs and schedule pages (`build:programs`)

### Done

- **pages-a-programs-index-uneven**: Each /programs/ row is now one pressable card ('card card-link', with a stretched link on the h2). The photo covers a box as tall as the text: aspect-[16/10] on phones, md:h-full md:min-h-[22rem] from md. photo-flow is no longer used. The text column is centred vertically. 'About X' became a decorative 'Program details →' (card-arrow). The 'Class times' button now only appears for programs that have classes. Measured at 1440: the rows are even, with no empty panels and no wrapped labels. I left photos.ts alone: the kids and competition crops already looked right.
- **pages-a-program-hero**: Built the program hero inside [slug].astro, because PageHero has no photo variant. Grid is lg:grid-cols-[1.1fr_0.9fr] with the eager program photo (4:3 on desktop, 16:9 under the buttons on phones), and the sidebar photo is gone. Eyebrows are now parallel, with no full stop, through programEyebrow() ('Ages 14 and up · No experience needed', 'For kids · No experience needed'). The instructor now appears in a new 'Taught by' card that links to /coaches/#slug.
- **pages-a-program-classtimes**: Class-time rows show day and compact time, then the class name, the style (only when it differs from the program's usual style) and 'with {coach}'. Rows that can be booked are pressable boxes to /free-week/?who=..&slot=.., with an arrow. Open Mat is a flat dashed box tagged 'Not in the free week'. On Judo and Competition (no classes) the hero shows a 'Call (201) 450-6274' button in place of 'Class times'; the card's phone number is a link, and /programs/ shows no 'Class times' button. Phone order is now intro, then the aside (class times, taught by, what to bring), then body and learn list, using lg:col-start-2 lg:row-span-2 lg:row-start-1 with lg:grid-rows-[auto_1fr]. The hero 'Class times' button jumps to #class-times. 'See the full week' links to /schedule/?program=slug.
- **pages-a-schedule-phone**: ScheduleTable has a new opt-in phoneView='day', used on /schedule/: below md there is a sticky Mon–Sun day picker under the header (aria-pressed buttons, today underlined and labelled '(today)' for screen readers). It shows only today's card and has a 'Show the whole week' / 'Show one day' toggle with a summary line ('Today: 2 classes'). With a program or coach filter, empty days are hidden below lg and dimmed in the picker. Chip clicks update the address with history.replaceState (?program=). Below lg the days are ordered from today, server-side, by CSS order. /schedule/ at 390 dropped from about 4,365px to 2,952px tall.
- **pages-a-schedule-desktop**: Times use formatTimeRange(...,'compact') with whitespace-nowrap ('4:30–5:30pm'). The bracketed level never breaks inside itself (splitClassName). The style tag became an audience tag ('Kids' / 'Adults & teens'), and the coach sits on its own line at lg. Item padding is lg:px-2.5. Chip hover and focus were already handled by the design engineer's .chip rules. I did not add a coloured kids marker or a legend: the text tag says the same thing without a colour key.
- **pages-a-schedule-copy**: The intro is now 'Press any class marked Book to make it the first class of your free week. No experience needed.' It is followed by a sentence built from the timetable naming the classes outside the free week ('Sunday's Open Mat is not part of the free week.'), so it stays true after admin edits. Open Mat is tagged 'Not in the free week'. The CtaBand gets its own text, so the phrase no longer repeats. The meta description no longer promises Judo or competition. The Instagram link uses ExternalLink.
- **research-bookable-schedule**: New src/server/classLinks.ts: classBookings(classes, now) links each weekly class to its NEXT bookable date using upcomingSlots (same lead time and 14-day window as the form and API). It also provides slotHref, whoFor and freeWeekHrefFor. Every trial class in ScheduleTable (new prop bookable, default true, so the home page gets it too) and in the program Class times box is now a .pressable link to /free-week/?who=adult|child&slot=YYYY-MM-DDTHH:MM. Each link starts with an sr-only 'Book your free class on Thursday, December 17:'. Classes outside the free week are flat and muted with no link. Program hero buttons go to /free-week/?who=child (kids) or ?who=adult. I did not do part 3 (free-week.astro): it belongs to the booking engineer.
- **interaction-09**: Done together with research-bookable-schedule: classes are pressable boxes with a visible 'Book →' footer, Open Mat is excluded, and times no longer break. The free-week form side belongs to the booking engineer.
- **research-phone-schedule-today-first**: /schedule/: on phones the page starts at today (day picker plus today-first order). For the home page I added an opt-in phoneView='next' to ScheduleTable. Below md it replaces the grid with 'Next classes you can book': the next 6 bookable slots as pressable rows ('Today / 4:30–5:30pm / Kids Class / Kids · with Katherina →'), then a 'See the full week' button. The desktop grid is unchanged. I checked it by switching /schedule/ to it temporarily, then switched back. index.astro has to pass the prop (see notes).
- **research-kids-page-for-parents**: The kids page now has: the hero button to ?who=child, a parallel eyebrow, Katherina's 'Taught by' card (photo, title, BeltBar, rank line, first bio sentence, link to /coaches/#katherina-conti), and a 'For parents · Your child's first class' section on the new ui/Timeline.astro component (same look as /first-class/). The five steps are written only from facts already in firstVisit.ts, the kids program text and the kids safety FAQ. There is also a parent FAQ section, with FAQPage JSON-LD, that shows FAQ entries tagged programs: ['kids']. It shows nothing until faqs.ts gets that field.
- **standards-11**: For my part (ScheduleTable): the filter chips, day picker and day summary are rendered with the hidden attribute and only unhidden by the script. With JavaScript off, the page shows all 7 days with working booking links (checked: chips and picker are not visible, 7 columns show). The Header, MapEmbed and free-week parts are other owners' files.

### Skipped or needs the owner

- **research-kids-page-for-parents (ages)**: Owner question: what age range do the kids classes take, and are they split into age groups (for example 4–6 and 7–13)? No age is shown until he answers. The data engineer should add an optional `ages?: string` to Program and leave it unused until then.
- **research-kids-page-for-parents (parent FAQ answers)**: Owner question: answers to parent FAQs such as the minimum starting age, a shy child and loaner gear. Only the existing 'Is jiu-jitsu safe for my child?' entry can be tagged now.
- **research-bookable-schedule part 3 / interaction-09 part 2**: The free-week.astro form reading ?who and ?slot belongs to the booking engineer. Today on 4540 the links land on /free-week/ with nothing preselected, so the booking still works but the visitor has to choose again.
- **pages-a-program-classtimes ('Ask in the chat' button)**: ChatWidget has no public way to open it (no hook or event), so I did not add a dead button. See notes.
- **pages-a-program-hero (programs.ts eyebrow split)**: programs.ts is not mine. I build the parallel eyebrow from `audience` with programEyebrow(), which needs no data change.

### Files changed

- `src/components/ScheduleTable.astro`
- `src/pages/schedule.astro`
- `src/pages/programs/index.astro`
- `src/pages/programs/[slug].astro`
- `src/server/classLinks.ts (new)`
- `src/lib/schedule-display.ts (new)`
- `src/components/ui/Timeline.astro (new)`

### notesForOthers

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

### unverified

I did not run npm run build or astro check, so there was no type check. The free-week preselection end to end is not checked: that form does not read the parameters yet. I did not test touch devices or a real screen reader; I checked aria and sr-only text in the DOM, and axe reports zero violations on /schedule/ (plus ?program=kids and ?coach=darwin), /programs/, adults, kids and judo at 390 and 1440. Themes other than the default were not screenshotted. I did not look at 820 for the program pages (only /schedule/ and /programs/ at 820). Reduced motion relies on the global pressable rules; I did not emulate it.

## Home page (`build:home`)

### Done

- **pages-a-hero-pause-overlap**: VideoHero.astro: the 'Pause video' button now sits in the hero's top-right corner at every size, so the chat launcher and phone bar never cover it. I went further than the proposal, which only moved it on phones. At 1440x900 the button at the foot of the hero also passed under the launcher while scrolling, and up top it is in view as soon as the hero is. Both pause buttons now share one glyph component (src/components/home/PlayPauseIcon.astro, driven by a data-paused attribute) and the same uppercase bordered style. Pause control, reduced-motion, Save-Data and data-bxi-covered behaviour are unchanged. Also, as the server engineer asked of the VideoHero owner (standards-08): the AV1 reel (mra-reel.av1.v1.mp4) loads when canPlayType says 'probably', and the player falls back to H.264 once if AV1 fails. Autoplay is skipped on slow-2g/2g/3g connections, the same way it already is for Save-Data. Raw hex values are gone (local --vxh-bg/--vxh-ink, since the footage is dark in every theme). Buttons get a white press-shadow on the dark video. The focus ring is :global, so the slotted rating link gets it too. Buttons go full width below 40rem.
- **interaction-08**: New src/components/home/ValuesMarquee.astro (markup, styles and script moved out of index.astro). The Pause button is now the first item at the left edge, not an absolute overlay on the right, so the launcher never covers it. It has the shared pause/play glyph, uppercase label, .tap and .inset-focus (the strip clips anything outside it), and keeps aria-pressed as the keep-list asks. Below 48rem, and with reduced motion, the strip stands still: one set of the six values, wrapped and centred, no toggle. That leaves the phone hero with one pause control. Screen-reader text lists the values once (they were all aria-hidden before).
- **pages-a-home-length-schedule**: New src/components/home/NextClasses.astro replaces the full <ScheduleTable/> on the home page. It is rendered on the server for every request from upcomingSlots(getSchedule().classes, now), the same slots the booking form offers, and shows the next 4. Each item is an a.card.card-link box: Today/Tomorrow/'Mon, Dec 14', time range (formatTimeRange), class name, 'Kids' or 'Adults and teens' · style · 'with <coachFor().firstName>', and 'Book this class' with a .card-arrow. On phones it is a compact row with only the arrow showing; 'Book this class' stays as screen-reader text. Links follow the booking format /free-week/?who=adult|child&slot=YYYY-MM-DDTHH:MM. I checked end to end: clicking the first box opens free-week with who=child and the slot already chosen. It has an empty state, and 'See the full week' (.btn-outline) sits under it. Classes less than an hour away and the Open Mat are left out on purpose, so every box can be booked. Phone page height went from 18,183 to 15,366 px, tablet from 18,693 to 16,532.
- **pages-a-home-programs-grid**: Program cards are now 'card card-link flex h-full flex-col', with a .card-arrow (Icon arrow-right), photo= ids and sizes=photoSizes.programCard. The 'Not sure where to start?' tile is a card-link, spans sm:col-span-2 lg:col-span-1 so the tablet grid closes evenly, and its button sits at the bottom with mt-auto in place of justify-between. Below 640px each card is a row: a 112px-wide photo that stretches to the row's height, with tighter text. About 150-180px per card instead of about 420px.
- **pages-a-stats-strip**: Figures come from [...headCoach.headline, {figure: site.founded, label: 'Academy founded'}]. I chose the audit's label over the data engineer's 'Teaching in New Jersey since' because it reads the right way round and matches coaches.ts (opened January 2012). Cells use 'flex-col-reverse justify-end', so every figure lines up at the top. Padding now follows the page column: pr-4, max-lg:even:pl-4, lg:px-6 lg:first:pl-0. The first figure now starts on the 176px content edge at 1440, as every heading does.
- **pages-a-map-card**: MapEmbed.astro is still click-to-load. The placeholder is now a drawn street grid made from the theme ink (decoration only, no map data), with a centred pin (Icon) and one 'Show interactive map' button (btn-outline on bg), plus a one-line privacy note at the foot of the box, joined to the button with aria-describedby. I removed the repeated address and the duplicate 'Open in Google Maps' button. The default size is 'min-h-72 sm:aspect-[4/3]', so content can no longer spill out. The box has a 2px ink border. The home page drops its 4:3 override. /contact/ still passes its own class and looks right. Clicking loads the iframe and moves focus to it (checked). Home 'Get directions' is now an ExternalLink.
- **pages-a-lineage-length**: LineageScroll.astro: each person now takes 55svh of scroll (section height 6,034 to 4,414 px at 1440, 7,742 to 5,618 at 820, 5,634 to 4,115 at 390). 100px wheel steps still land on all 6 people at all three sizes (measured). The .lxs-num kicker is hidden in the sticky mode and kept in the no-JS list. The story column is align-items: start, so it starts level with the name. Also: --belt-* tokens in place of the raw hex values, the stage's top padding reads var(--header-h) (the 640px media query is gone), transitions use the motion tokens, and the media query is written as (width >= 64rem). This also applies on /coaches/, which uses the same component.
- **pages-a-button-groups-phone**: Done in my files. The home button pairs (photo hero, three steps, next classes, find us) use one shared class string, 'flex flex-wrap gap-3 max-sm:*:w-full': side by side where they fit, one full-width button per row below 640px. Single buttons (Meet the coaches, First class guide, Read the reviews, the tile button) are full width on phones, and the VideoHero buttons go full width below 40rem. global.css (.btn-row, white-space: nowrap on .btn), CtaBand and the program pages belong to other engineers; see notesForOthers. The footer label was already changed to cta.freeWeek by the data engineer and fits at 1440.
- **research-reviews-above-lineage**: <Reviews/> now comes straight after the head-coach section, before the lineage. Reviews has id="reviews". Both heroes' rating lines are a link to #reviews (new src/components/home/RatingLink.astro, so the markup is written once). Reviews.astro: 'Read the reviews' is an ExternalLink; the boxes are informational .card with a brand top rule and no hover; and they now carry the visible label 'What members mention most, in our words', so the summaries can't be read as quotes. Nothing new was invented. The component has a typed, empty `quotes` array that renders <figure><blockquote> with stars, the member's name (first name and last initial) and a role line once the owner sends real quotes. To keep the bands alternating, Reviews is now on the page background. Lineage pin and --lxs-foot were checked after the move. Found and worked around a BeltIntro behaviour; see notesForOthers.
- **research-inside-the-academy-gallery**: New src/components/home/PhotoStrip.astro, placed after Programs as 'Inside the academy' (eyebrow 'The room'). It is a scroll-snap row that bleeds to the screen edge while its first tile lines up with the page content. Tiles are 80vw on phones and 360px from sm, 4:3. It uses PhotoSlot with real photos only, picking ones the page does not already show: team-with-kids, nogi-rolling, plus rashguard-back in the interactive variant, where that photo is not the hero. The visible caption is the photo's alt text, hidden from screen readers so it isn't read twice. The last tile is an on-hero card-link ExternalLink, 'See more on Instagram'. From lg there are Back/Next .tap buttons with aria-controls that scroll by one tile and disable at either end. The row takes keyboard focus (tabindex=0, role=region, aria-label). Smooth scrolling only without reduced motion.
- **organisation (handover items in my files)**: index.astro: headCoach instead of coaches[0]; rankLine; BeltBar (from headCoach.belt and stripes) in place of the legacy empty div.belt; InfoBulletList for honors; InfoAddress; showUpStep; cta.freeWeek, freeWeekHref and firstClassGuide; photo= ids with photoSizes; ExternalLink; site.tagline as both hero headlines (the photo hero highlights its last two words); head coach moved to md:grid-cols-2 with a 4:3 photo on phones and 4:5 from md; --lxs-foot media query written as (width < 48rem). Lineage.astro: reads lineage.ts and nextLink (it had its own copy of the facts), draws belts with BeltBar size lg, and its button reads 'Book my free week' (was 'Start free'). The BeltIntro wrapper and its props are untouched.

### Skipped or needs the owner

- **interaction-17**: The lead said to skip it: the owner wants things solid, and a scroll reveal can be added later if he asks.
- **pages-a-home-programs-grid (part 3: Judo photo)**: Needs the owner. The Judo card's empty-mats photo is set in programs.ts (data engineer's file), and no real Judo photo exists. Reusing another program's photo would repeat it in the same grid. Question for the owner: can you send a photo of a Judo class or throw practice? (Also still open, HANDOFF item 9: keep the Judo and Competition programs at all, given they have no classes on the timetable?)
- **pages-a-map-card (static map image)**: Needs the owner. A pre-rendered OpenStreetMap picture needs a tile export (no network route was set up for it) and an attribution decision, and the audit notes the owner may prefer no image. I drew a street grid as decoration instead. Question for the owner: do you want a real map picture (OpenStreetMap, with credit) in place of the drawn grid?
- **research-reviews-above-lineage (quotes, review URL)**: Needs the owner. Real quotes need the owner's permission and text (HANDOFF item 10), and pointing 'Read the reviews' at the Google review list (plus a 'Members: leave a review' writereview link) needs the Google Business Profile place ID. Questions: can you send 3 Google reviews we may quote (first name + last initial, and whether they are a parent or a member since a year)? What is the Google Business Profile place ID? Is 5.0 still the rating?

### Files changed

- `src/pages/index.astro`
- `src/components/examples/VideoHero.astro`
- `src/components/examples/LineageScroll.astro`
- `src/components/Lineage.astro`
- `src/components/Reviews.astro`
- `src/components/MapEmbed.astro`
- `src/components/home/NextClasses.astro`
- `src/components/home/ValuesMarquee.astro`
- `src/components/home/PlayPauseIcon.astro`
- `src/components/home/PhotoStrip.astro`
- `src/components/home/RatingLink.astro`

### notesForOthers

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

### unverified

I could not see the standard variant (SITE_VARIANT not 'interactive'): the dev server runs interactive and I may not restart it. That leaves unseen in a browser: the photo hero (tagline highlight, button row, RatingLink), the static Lineage.astro (BeltBar, lineage.ts data, and whether the full-width 'Book my free week' button wraps to two lines in its 1/6 column at lg), and the two-photo strip. They compile, because the dev server compiles the whole file, but they were not rendered. Not tested in real Safari/iOS or Firefox. The AV1 choice and the slow-connection rule were only exercised in Chromium (it picked AV1); the H.264 fallback path after an AV1 error was not triggered. The tick-by-tick wheel test was synthetic Playwright wheel events, not real trackpad momentum. axe was run on the home page only (0 violations in classic, sky and electric at 390 and 1440), not on /contact/ or /coaches/, which also use my changed components. I looked at /contact/ only at 1440 for the new map placeholder. The theme switcher (preview only) covers the hero rating line on phones; it is removed at launch.

## Booking (free week form, booking page, chat form) (`build:booking`)

### Done

- **pages-b-form-errors**: Wrong fields on /free-week/ now show a brand-red border plus a 4px bar down the left edge, so colour is not the only cue. This lives in a scoped <style> in free-week.astro because I do not own global.css. On steps 1 and 2, every option box gets the error border (data-invalid on the [data-choices] group). The step 3 summary now counts the problems ('Please fix the highlighted field.' / 'Please fix the 4 highlighted fields.'). Fixing a field clears its error straight away, and the count updates as each one is fixed. Server field errors get the same look. Checked on the dev server: computed border rgb(221,0,0) and an inset 4px shadow.
- **interaction-05**: Done as part of pages-b-form-errors: the inset left bar from interaction-05 plus the red border. The chat form's [aria-invalid] rule was changed to the same inset 4px bar so both booking forms look alike. The rule is scoped to the page, not added to global.css (not my file).
- **interaction-06**: Steps 1 and 2 now show only the message under the question. #err-who and #err-slot carry role=alert so they are still announced. The [data-error] summary is used only on step 3 and for server errors, so the 409/503 path is unchanged. The chat form had the same double message on stage 1; it now shows only the field messages there (who/slot errors role=alert).
- **pages-b-slot-labels**: Added classLabel() in src/lib/booking-rules.ts. It adds the style only when the name does not already say it, matching whole words only ('No-Gi (All Levels)', 'BJJ (All Levels) · Gi', 'Kids Class · Gi'). Step 2 boxes are now two lines: the time range with an en dash in tabular figures, then the label. The confirmation page uses classLabel too. bookingForm.ts sends a new `label` field that the chat's class list and its 'your first class' box use; the chat falls back to the name for older payloads.
- **pages-b-form-flow**: (a) On phones, step 2's Back / Continue row becomes a sticky bar at the bottom of the screen, 4rem high with an ink top rule. It shows the chosen day and start time ('Tomorrow 6:30pm', or 'Pick a class') between the buttons. It is pinned only on step 2, the long list, so it never sits over the step 3 keyboard. The page raises scroll-padding-bottom while it is pinned, and the chat launcher lifts over it (ChatWidget). #err-slot moved above the list so Continue-with-nothing shows its message next to the class it focuses. (b) Step 3 opens with a 'Your first class' box (label, day, time) and a Change button that goes back to step 2. (c) The legends are now uppercase Anton: computed uppercase, 48px, 0.01em. (d) For 'Both of us', step 2 shows: 'One booking is one class. Kids classes are for your child; the other classes are for you.' This is factual wording only; the owner question is under skipped. Also: day headings are h2 (axe heading-order), scroll-mt-28 dropped, and option labels, maxlengths and the age range come from shared constants.
- **pages-b-form-nodb**: free-week.astro checks hasDb(). Without a database it shows a 'Book by phone' card in place of the progress bar and form: 'Online booking is paused right now. Call us and we will book your first class.', a btn-primary tel: link, a schedule link and the same sidebar. The hero line says 'Call us to choose your first class.' Any server message containing the phone number now shows that number as a tel: link (setMessage reads data-phone-display / data-phone-href from the form; define:vars was not used because it would make the script inline, which CSP would flag).
- **pages-b-booking-page**: (a) A 'Google Calendar' button (ExternalLink, opens Google's event form). Its UTC times come from booking.startsAt and academyToUtc(classDate, classEnd): a 7pm ET class shows as 20261224T000000Z. The manage link is left out of the event on purpose, so the private token is not sent to Google; the details say to use the confirmation email instead. The .ics button is renamed 'Apple / Outlook (.ics)'. Both sit under a heading 'Add it to your calendar'. 'What to expect' became a 'Read the first class guide' text link (cta.firstClassGuide). (b) 'Before you come' uses InfoBulletList with arriveLine, then program.bring or checklist.slice(1). (c) The past state says 'Your free week ended on … Ready to keep training? Call us or come by to talk about membership.' once the week is over, worked out in academy time. (d) 'Keep my booking' is now btn-primary and comes first; 'Yes, cancel it' is btn-outline in text-brand-text. The confirm box gets a brand left border. Focus behaviour is unchanged. (e) Upcoming bookings get a 'What you get' card and MapEmbed in the sidebar. Also: US spelling ('canceled', 'Canceling…', 'afterward'), title-case <title> ('You're Booked', 'Booking Canceled'), fullAddress, and ExternalLink for directions. Tested keep, cancel and the canceled state.
- **interaction-15**: The legends use font-display, font-normal, text-4xl / sm:text-5xl, leading-[0.98] and tracking-[0.01em], and take uppercase from .field legend. The normal-case!/tracking-normal! overrides are gone, and the classes live once in a stepTitle constant. I did not add the legend to the global h1-h3 rule (global.css is not mine).
- **interaction-12**: ChatWidget (styles only): the panel now has the hard 6px 6px 0 ink shadow; the phone sheet still has none. The launcher stays round: it rises 2px on hover (hover devices only), scales to 0.92 when pressed, and does neither under reduced motion. .mrc-ask, .mrc-link-row and .mrc-tab tint to ink 12% when pressed; .mrc-chip goes to an ink 80% fill. Tap highlight is off and touch-action is manipulation. Also from the design engineer's notes: z-index uses var(--z-chat-launcher) / var(--z-chat-panel), and the media queries and matchMedia use (width < 48rem).
- **organisation-booking-rules-shared**: Created src/lib/booking-rules.ts (type-only imports, safe in the browser). It holds CHILD_AGE, NAME_MAX, EMAIL_MAX, PHONE_MAX, PHONE_DIGITS, PHONE_CHARS, isPhoneWellFormed, suitsAudience, whoForProgram, FIELD_MESSAGES (age message built from CHILD_AGE), fixFieldsMessage, SLOT_PARAM, slotValue, classLabel and FREE_WEEK_PERKS. These users now import it: the free-week markup and script, the ChatWidget template (maxlength, min/max, cta labels, EXPERIENCE_OPTIONS) and its script (FIELD_MESSAGES, isPhoneWellFormed, suitsAudience, fixFieldsMessage, all through one import line), bookingForm.ts (suitsAudience, classLabel, z.enum(WHO)), and book.ts (fixFieldsMessage). Checked the rendered messages: empty, bad phone and age 2 give the same text on both forms.
- **lead-note: ?who= / ?slot= links**: /free-week/ reads ?who=adult|child|both and ?slot=YYYY-MM-DDTHH:MM on the server, so the form opens on the right step with no flash of step 1. Valid who: opens on step 2, already filtered. A slot that is open and suits: that class is checked and the form opens on step 3 with the 'Your first class' box and Change. who is inferred from the program when missing. A slot for the wrong audience: step 2 with 'Kids classes are for children only. Pick another class below.' A slot that has gone or never existed: step 2 (or step 1 without who) with the notice 'That class is no longer open to book. Pick another below.'. The notice hides once a class is picked. Two matching classes at the same time are left for the visitor to choose. Garbage parameters are ignored. On a 409 'class gone' from /api/book, that class is taken off the list. Tested: adult, child and both bookings end to end (all reached /booking/<token>/?new=1), a bad phone and age 2 on step 3, empty step 1/2/3, a preselected slot, a stale slot with and without who, Change, and keep/cancel on the confirmation page. axe on /free-week/ (plain, stale, preselected) and the booking page with the cancel box open, at 390 and 1440: 0 violations after the h2 fix.
- **book.ts server helpers**: book.ts now imports json, fail, callUs and bodyTooLarge from server/http.ts and its local copies are gone. bodyTooLarge(request, MAX_BODY_BYTES) runs before request.text(). The owner alert spells 'recognize'.

### Skipped or needs the owner

- **pages-b-form-flow (d) wording**: Question for the owner: when 'Both of us' book, the booking holds one class. Does the free week cover both people, and should the other person book their own first class, or just come to any class that week? I used only factual wording ('One booking is one class. Kids classes are for your child; the other classes are for you.') and did not promise anything about the second person.
- **pages-b-booking-page (c) copy**: 'Call us or come by to talk about membership' follows the decision that memberships are handled in person. The owner may want different wording.

### Files changed

- `src/lib/booking-rules.ts`
- `src/pages/free-week.astro`
- `src/pages/booking/[token].astro`
- `src/pages/api/book.ts`
- `src/server/bookingForm.ts`
- `src/components/ChatWidget.astro`

### notesForOthers

STILL DUPLICATED (organisation-booking-rules-shared): (1) src/server/validation.ts still has its own literals: 60 max, the 3/17 age range, the phone regex with 10-15 digits, and messages such as 'Enter an age from 3 to 17.'. Its owner should build them from CHILD_AGE, NAME_MAX, EMAIL_MAX, PHONE_MAX, PHONE_CHARS, isPhoneWellFormed and FIELD_MESSAGES in src/lib/booking-rules.ts. (2) src/server/slots.ts still defines suitsAudience. Its owner should replace it with `export { suitsAudience } from '../lib/booking-rules'`; findSlot/upcomingSlots then use the shared one. bookingForm.ts already imports it from booking-rules. (3) The chat script keeps its own `type Who` and `WHO` array and the stage logic; I did not touch them, to avoid restructuring.
ThemeSwitcher owner (design engineer, preview only): on /free-week/ step 2 on phones, the theme switcher (bottom-3, because the page has hideMobileBar) covers the Back button of the new pinned bar. Please lift it when `body:has([data-booking-bar][data-pinned])` matches, the same way ChatWidget now does (bottom-20).
global.css owner: the [aria-invalid] field style lives scoped in free-week.astro and as :global in ChatWidget. If you want one rule in global.css (`.field :is(input,select)[aria-invalid='true'] { border-color: var(--brand-text); box-shadow: inset 4px 0 0 var(--brand-text); }`), tell me and I will drop both local copies. The pinned bar uses z-index var(--z-raise); there is no dedicated sticky-bar token.
classLabel() and FREE_WEEK_PERKS live in src/lib/booking-rules.ts. emailTemplates.ts, ics.ts and the admin views should use classLabel({name, style}) so every label matches. The data owner can move FREE_WEEK_PERKS into src/data if they prefer copy to live there.
FormSlot (bookingForm.ts, /api/slots, chat 'form' event) now has a `label` field.
/free-week/ reads ?who= and ?slot= exactly as classLinks.ts and NextClasses.astro build them; no change is needed on their side.
On the dev server I made three test bookings (mra-adult/child/both-<stamp>@example.com); the adult one was then canceled.

### unverified

No type check: `astro check` needs @astrojs/check, which is not installed, and I was not allowed to install it. The pages compiled and ran on the dev server with no page errors. The no-database 'Book by phone' view was not rendered, because the dev server has a database. Not tested: a real iPhone or iOS keyboard with the sticky bar; Turnstile; the Google Calendar link opening in a real Google account. The DST conversion uses academyToUtc, and I checked one EST date only. Six themes were not checked one by one; the new styles use only tokens. The chat's in-conversation form from an assistant reply was not tested, only the form opened from the Home tab.

## Info pages (`build:info`)

### Done

- **pages-b-coaches-photos**: coaches.astro: on odd rows the grid template now swaps to lg:grid-cols-[1.2fr_0.8fr] (with lg:order-2), so every portrait sits in the 0.8fr column. Measured at 1440: all three are the same size. PhotoSlot now uses photo={coach.photo} with sizes={photoSizes.narrowColumn}, aspect 4:3 below lg and 4:5 from lg. Mark's new crop came from the data engineer and looks right in both frames. The hand-drawn belt branches (bg-[#6b4226] / bg-[#6b2fa0] / bg-[#111]) are replaced by <BeltBar rank={coach.belt} stripes={coach.stripes}> plus coach.rankLine. Honors use InfoBulletList under 'Competition honors' and are hidden when the list is empty, ready for Darwin's to be emptied. The page now uses headCoach, the meta description is headCoachCopy.coachesPageDescription, and the JSON-LD has award=headCoach.honors with @id from coachHref. The lineage-pin media query now uses (width < 48rem).
- **research-connect-coaches-programs-classes**: Each coach <article> has id={coach.slug}. A new 'Teaches' block lists classesTaughtBy(getSchedule().classes, slug) through a new component, src/components/coach/ClassRows.astro: pressable rows that book the class's next date through classBookings / free-week ?who=&slot=, and a flat dashed row for a class outside the free week. Under it is a 'See {firstName}'s classes' btn-outline linking to coachScheduleHref(slug). The other parts of this finding were already done by others: ScheduleTable ?coach= and 'with X', and the 'Taught by' block on program pages.
- **pages-b-contact**: contact.astro: Call and Email are now two full-width card-link tiles (eyebrow label, large value, card-arrow). The value scales with container units so the long email never wraps, even at 390. Below them sits the 'coaches are on the mats' line. The Address card uses InfoAddress and has a single 'Get directions' (ExternalLink as btn-primary); the map no longer has a second directions button (the home agent's MapEmbed rewrite already removed 'Open in Google Maps' and the repeated address). The class-hours <dl> is replaced by <InfoClassHours dtClass='font-semibold'> under the heading cta.classTimes, plus a 'See the full schedule' link. Instagram and Facebook use ExternalLink. From lg the map is sticky beside the cards, with its height capped to the screen. The hero intro now adds information (12 miles from Manhattan, Routes 17/46/80) instead of only repeating the street. The title is 'Contact & Directions, Lodi NJ | Mark Ramos Academy'. The description uses fullAddress.
- **pages-b-dropin**: drop-in.astro: layout is lg:grid-cols-[1.4fr_1fr]. The four points are now a numbered list of rows (Anton 01-04 in a fixed-width column, 2px ink rules). The aside has an 'Adult class times' card built from getSchedule() (non-kids classes grouped by day, using splitClassName so '(All Levels)' never breaks), with a 'See the full schedule' link, then the photo (photo='nogi-rolling', sizes narrowColumn). The hero actions are Call (primary) and 'Message us on Instagram' (ExternalLink as btn-outline); this makes the 'call or message' copy true. The page closes with CtaBand 'See you on the mats' / 'Call ahead so a coach is expecting you.' 'Travelling' became 'Traveling'.
- **research-dropin-practical**: The class times visitors can ask about now come from the live timetable (see pages-b-dropin). The photo is real (nogi-rolling). For the fee and waiver I added an optional typed field in the page, visitPolicy { fee?, waiver? }. A 'Before you come' card renders only the answers that are filled in, so nothing shows today and no placeholder text appears. I did not claim visitors may join the Sunday Open Mat: it is listed only as a timetable fact under 'Call ahead and we will tell you which one to come to'.
- **pages-b-404**: 404.astro: below the hero is a light 'Try one of these' section with four card-link tiles from one data array: cta.freeWeek -> /free-week/, Class schedule, Programs, Contact & directions. Each has an Anton title, a muted line and a card-arrow; the grid is 1 column on phones, 2 from sm and 4 from lg. Under the tiles: 'Looking for your booking? Use the link in your confirmation email, or call (201) 450-6274.' The hero copy is unchanged; its duplicate 'See the schedule' button was dropped because a tile covers it. The title is now 'Page Not Found' with a description. I could not add the noindex prop because Base.astro is not mine (see notes).
- **pages-b-privacy**: privacy.astro: break-all is replaced by [overflow-wrap:anywhere], and phone links are whitespace-nowrap. h2 is now text-3xl/sm:text-4xl and spacing is space-y-10. New 'On this page' nav: one `sections` object supplies both the jump links and each <section id> heading, so they cannot drift. It is a sticky left column from lg (14rem, top from --header-h) and a 2-column list on smaller screens. No scroll-mt is needed: html scroll-padding uses --header-h. US spelling: recognize, color. The address uses fullAddress. Content checked against the code: booking fields match validation.ts and the bookings table, retention is 24 months (purgeOldBookings), and chat storage is unchanged. Comment mode is not mentioned, as instructed. lastUpdated is unchanged because the content is unchanged.
- **pages-b-first-class**: first-class.astro: the timeline now uses the shared ui/Timeline component, its first step is `${arriveEarlyMinutes} minutes before`, and 'practise' became 'practice'. After the timeline: btn-primary cta.freeWeek ('Book my free week', the site rule, not the proposal's 'Pick my first class') and a 'See the full schedule' link. Both aside cards now share 'card border-t-4 border-t-brand p-6', so they align. What to bring is <InfoBulletList items={bringList}> ('jewelry'). The photo is photo='team-with-kids' (the data engineer's mapping) with sizes narrowColumn. Eyebrow and breadcrumb use cta.firstClassGuide. The title is 'Your First Jiu-Jitsu Class | Mark Ramos Academy'.
- **pages-b-examples**: examples.astro: per the lead, nothing was moved or deleted. The header comment now says the page is PREVIEW ONLY, explains how it stays out of search (not in the sitemap, X-Robots-Tag noindex,nofollow on any setting), and that VideoHero and LineageScroll are used live and must not be deleted with the unchosen options. The page shows a brand-coloured 'Preview only · not part of the public site' badge, and the title and description say 'Preview Only'. The sticky jump bar uses top: var(--header-h) and z-(--z-header) instead of z-20, scroll-padding and --lxs-head are computed from --header-h, and the 767px/640px/768px queries are now (width < 48rem) / (width >= 48rem). Checked: X-Robots-Tag header present; sitemap.xml.ts does not list /examples/; the jump bar sits right under the header at 390 and 1440.
- **standards-14**: Titles on my pages: 'Jiu-Jitsu Coaches in Lodi, NJ | Mark Ramos Academy', 'Your First Jiu-Jitsu Class | Mark Ramos Academy', 'Contact & Directions, Lodi NJ | Mark Ramos Academy', 'Page Not Found | Mark Ramos Academy', 'Interactive Examples (Preview Only) | ...'. The schedule.astro title is not my file.
- **organisation-repeated-markup**: For my pages: bullet lists use InfoBulletList (coaches honors, first-class bring list), the two-line address uses InfoAddress (contact), class hours use InfoClassHours (contact), the one-line address uses fullAddress (privacy and the contact description), and the timeline uses ui/Timeline. The 404 tiles, the contact tiles, the drop-in points and the privacy TOC are each rendered from one array. The coach class rows are a component (ClassRows) rather than a fourth inline copy. Parts (d) SectionHeading and (e) PageHero title slot are in files I do not own.
- **research-getting-here**: Partly done, within what the data allows: the contact hero now carries the 'about 12 miles from Manhattan, close to Routes 17, 46 and 80' line from the drop-in page. The owner said (2026-12-10) not to mention parking or the entrance, so neither appears and no field was added for them. The MapEmbed placeholder was already redrawn by the home agent.

### Skipped or needs the owner

- **research-faq-gaps**: faqs.ts is not my file, and every answer needs the owner. Questions for the owner: (1) Is a loaner gi available? (2) Are there changing rooms and showers? (3) Is there a waiver, and when is it signed? (4) Can parents watch? This one is answered already, inside the kids safety FAQ. (5) Do women train here? (6) Does membership need a contract? (7) What happens if someone misses their booked first class? (8) Minimum age: the owner said 'not sure, state no age range', so leave it out. Data owner: optionally add `topic` and `home: true` fields to Faq; /first-class/ can then group the questions.
- **research-dropin-practical (fee/waiver content)**: Questions for the owner: Is there a mat fee for visitors, or none, or 'ask at the desk' (it is a price, so check it against the no-prices decision)? Is there a waiver (sign on arrival, or a link)? Can visitors join the Sunday Open Mat, and which adult classes are open to them? Any gi colour or patch rules? The page shows the answers as soon as visitPolicy in drop-in.astro (or site.ts) is filled in.
- **research-getting-here (nearby towns, storefront photo)**: Which nearby towns to name needs the owner (still an open question). A storefront photo also needs the owner. Parking and entrance: the owner said do not mention them.
- **research-connect (who teaches which class)**: Shipped using coachFor()'s rule (Katherina kids, Darwin weekday mornings, Mark the rest), which matches HANDOFF section 2. Still for the owner: does Mark also teach mornings, and who runs the Sunday Open Mat? (Today the Open Mat shows on no coach.)
- **pages-b-first-class (photo)**: Needs the owner: a photo of a coach welcoming one new adult student. I used team-with-kids, as the data engineer mapped it. kids-class shows a coach with one child, which fits 'welcomed' better but would read as a kids page.
- **pages-b-examples (gate behind a flag)**: Not my files: config.ts / middleware.ts. The lead said keep it working; it stays reachable but noindexed and clearly marked. Recommended to the config owner: a SHOW_EXAMPLES flag (default false) with `if (!config.showExamples) return Astro.rewrite('/404')`.
- **pages-b-contact (lowercase email)**: site.ts is the data engineer's. Setting site.email to 'markramosacademy@gmail.com' is a one-line change there.

### Files changed

- `src/pages/coaches.astro`
- `src/pages/contact.astro`
- `src/pages/first-class.astro`
- `src/pages/drop-in.astro`
- `src/pages/404.astro`
- `src/pages/privacy.astro`
- `src/pages/examples.astro`
- `src/components/coach/ClassRows.astro`

### notesForOthers

OWNER ANSWERS (docs/HANDOFF-POLISH.md section 5) that touch my pages but need other files:
- Darwin (coaches.ts, data owner): set honors to [] and replace his bio with the owner's sentence: "Darwin is a very active competitor and winning in some of the biggest tournaments in the world, like IBJJF Worlds, ADCC Trials, Pans, and other local tournaments." coaches.astro already hides 'Competition honors' when the list is empty.
- Combine drop-in into free week: needs free-week.astro (booking owner), a /drop-in/ -> /free-week/ redirect (astro.config.mjs), the footer 'Drop-in visitors' link, sitemap.xml.ts, and any other links. drop-in.astro is ready to lift: the numbered 'How to visit' list, the 'Adult class times' card from getSchedule(), and the optional visitPolicy {fee?, waiver?} card. Its header comment records the decision. Once the redirect exists, delete drop-in.astro.

FOR Base.astro OWNER (standards-05c): 404.astro now passes a description. Once Base has a `noindex` prop, add `noindex` to <Base> in 404.astro and examples.astro (examples already sends X-Robots-Tag).

FOR site.ts OWNER: (1) site.email in lowercase. (2) Move 'About 12 miles from Manhattan, close to Routes 17, 46 and 80.' into site.ts (e.g. site.gettingHere). It is duplicated in contact.astro (const gettingHere, with a TODO) and in the drop-in hero intro. (3) A home for the drop-in policy (site.dropIn?: { fee?: string; waiver?: string }) to replace visitPolicy in drop-in.astro.

FOR programs/[slug].astro OWNER: src/components/coach/ClassRows.astro renders the same pressable class rows as the program page's 'Class times' box (props: classes, showCoach, columns). The program page could use it instead of its inline copy; the lead may prefer to move it to src/components/ui/.

FOR config/middleware OWNER: optional SHOW_EXAMPLES gate for /examples/ (see skipped). robots.txt could also Disallow /examples/ once ALLOW_INDEXING=true.

PRE-EXISTING a11y: axe reports label-content-name-mismatch (best-practice, WCAG 2.5.3) on LineageExplore's Back/Next buttons (data-lxe-prev/next) on /examples/. It is identical on the pre-work build at 4520 and is in a component I do not own. Every other page I touched has zero axe violations at 390 and 1440.

Footer: InfoClassHours and the cta.classTimes heading are not adopted yet. The footer still shows the old first-to-last hours (e.g. Tue 9:30am - 8:30pm), while /contact/ now shows the split blocks, so the two disagree until the footer is switched.

### unverified

I did not run `npm run build` or a type check (not allowed). Pages compile and render in the dev server (all 200; 404 for /nope/), but TypeScript strictness was not checked: in particular the narrowing on policyRows and `class:list` passed to PhotoSlot. I did not check Safari or a real iPhone (the container-unit sizing on the contact tiles has the same no-cqi fallback risk as ContactLines, but no @supports fallback; on old browsers the value simply stays 1.75rem and could overflow a very narrow tile). Screens at 820 were checked for coaches, contact and drop-in only. 1440 and 390 were checked for every page. I did not test all six themes; only token classes are used. I checked keyboard focus only through axe and the shared classes, not by tabbing through each page. ClassRows booking links depend on the live date: they were correct at test time.

## build:integrate (`build:integrate`)

### Done

- **build**: The site builds with no errors or warnings. I built in a copy of the tree (/tmp/claude-0/s/211289017676/scratchpad/build/integrate/mirror) because the server on 4520 runs from the repo's own dist/, and building there would have broken it. Ran global tsc over every .ts file in src: one real error (src/middleware.ts route could return void) is fixed, and it is now clean. npm start (node ./server.mjs) runs on 4550.
- **server-checks**: check-listener.mjs: all pass. check-production.sh: all pass except 'chat response was compressed'. That is a false alarm: with no ANTHROPIC_API_KEY the chat route answers with an offline JSON message, not a stream. I tested streaming through the production stack with a local fake Messages API: text/event-stream, no Content-Encoding, chunks arriving at about 250ms intervals. A 300 KB chunked body was accepted (204) before my fix. A new readText() in src/server/http.ts is now used by book.ts, chat.ts and csp-report.ts, so a body over the limit answers 413 (it gave 500 on /api/book before). chat.ts now uses the shared json/contactLine/callUs and its local copies are gone.
- **cross-file**: Base.astro: JSON-LD opening hours now come from openingHoursSpecification (one entry per block of classes), plus a noindex prop (robots noindex, no canonical) that 404.astro and examples.astro now pass. Footer: InfoAddress, InfoClassHours, the cta.classTimes heading and cta.freeWeek. Header: cta labels. CtaBand: cta, plus .btn-row with lg:shrink-0 (the pair was stacking unevenly on /schedule/ at 1440). global.css: shared .btn-row, white-space:nowrap on .btn, the [aria-invalid] wrong-field rule moved in from free-week.astro (the chat keeps its own copy, explained in a comment), and the unused .photo-flow and legacy .belt:empty rules deleted. photo-sizes: halfColumn starts at 768px, programCard is 112px on phones, new stripTile (PhotoStrip uses it). validation.ts is built from booking-rules and contracts. slots.ts uses the shared suitsAudience. types.ts re-exports Who/Experience/Style, with Style typed and cast in the row mapper. admin/schedule and admin/announcement use server/schemas.ts, and the admin reset copy now says 'built-in timetable'. schemas.ts uses programSlugs. Emails and the .ics invite use firstVisit (arriveEarlyMinutes, checklist, oneLine), fullAddress, classLabel and formatTimeRange 'words'; BookingCard uses formatTimeRange. Chat brief: each class names its coach, each coach lists 'Teaches', it says Honors, uses fullAddress, and no longer links /drop-in/. ChatWidget uses WHO/Who from contracts. faqs.ts has a Faq.programs field (the kids safety question is tagged) and [slug].astro's wider-type workaround is gone. Program pages and /coaches/ share ui/ClassRows.astro (moved from coach/; it takes a new usualStyle prop). Home and /coaches/ share the new LineageSection.astro (its duplicate style block was in both pages). PlayPauseIcon moved to ui/. BeltBar accepts any number of stripes (capped at 4), so callers no longer cast. Examples: 768px queries written as (width >= 48rem), hex colours replaced by the --belt-* tokens. Admin skip link uses z-(--z-skip). ThemeSwitcher moves up above the pinned booking bar on /free-week/ step 2. US spelling: canceled in emails and the cancel API, and Color in the ThemeSwitcher and /examples/. Email address in lowercase; site.gettingHere added and contact.astro reads it.
- **dedupe**: Removed duplicate helpers: classLinks whoFor (it now uses booking-rules whoForProgram and slotValue), NextClasses' own booking-link builder (now uses slotHref, plus audienceTag in place of its 'Adults and teens' text), chat.ts's local json and contactLine, the admin pages' local zod schemas, and emailTemplates' addressLine and whatToBring. Removed deprecated fields now that nothing uses them: Coach.honours, hoursFrom().opens/.closes, PhotoSlot label= and legacyPhotoLabels.
- **drop-in-merge**: Owner decision 4, done. New components/VisitingSection.astro sits at the foot of /free-week/ (#visiting): the four how-to-visit points, adult class times from the live timetable, Call and Instagram buttons, and a 'Before you come' card filled from site.dropIn. /drop-in and /drop-in/ return 301 to /free-week/#visiting (astro.config redirects). drop-in.astro is deleted, /drop-in/ is out of the sitemap, the header and footer 'Drop-in visitors' links point to the new section, and the chat brief and chat linker are updated.
- **owner-answers-2**: Applied the owner's second set of answers, which the lead had left for after integration. coachFor(): Mark only takes classes from 4pm, so the Saturday 11:30am class and the Open Mat show no coach. Mark's bio and lineage line now say 'evening adult classes'. The free-week 'Both of us' note says the free week covers both. site.dropIn.waiver is set to the owner's words.
- **a11y-fix**: Fixed the pre-existing axe label-content-name-mismatch on LineageExplore's Back/Next buttons by removing the aria-labels that did not match the visible text. axe now reports 0 violations on all 16 routes at 390 and 1440.
- **screens**: Took full-page screenshots of every route at 390, 820 and 1440 on the built server and looked at them (tiled sheets). Also looked at all six themes (home at 1440, /programs/kids/ at 390) and at the standard SITE_VARIANT (home and /coaches/: photo hero, static Lineage with BeltBar; its button fits on one line). For 4520 I only compared the belt-intro first frame and the hero pause button, not the other pages.
- **regressions**: Results on the built server. Page and console errors: none on any route at 390/820/1440, apart from the 404 status of /nope/ itself. Horizontal overflow: 0 at 320, 390, 820 and 1440 on every route. Belt intro: stage is block at the top, none after 1.6 screens, block again back at the top, on both builds. First frame differs from 4520 only in the hint-arrow box (17x12px at 1440; identical at 390 in the last run). Hero Pause video button: reachable on phones at 390 and 320 (on 4520 it was covered at 320). Keyboard: Tab through 10 pages at 390 and 1440, with reduced motion and with full motion (700ms waits): every stop has a visible ring, and nothing is covered by the phone bar or chat launcher. The only cover is the preview-only theme switcher over two /privacy/ contents links at 1440. Widgets: phone menu opens and Esc closes it, FAQ opens, the schedule Kids filter updates ?program=kids, the day picker works. Without JavaScript: nav links, FAQ summaries and the schedule's bookable rows (12) all show, and the free-week noscript message appears. Booking end to end on 4550 with @example.com: adult, child (only kids classes offered) and a preselected slot from /schedule/ and from the home Next classes box, all reaching /booking/<token>/?new=1. Email and invite text rendered via jiti and read. h1: exactly one per page.
- **docs**: HANDOFF.md now covers: server.mjs as the start entry, RENDER_WIDTHS, /api/csp-report, the ALLOW_INDEXING domain redirects, photos.ts, firstVisit, reviews, contracts and booking-rules, and free-week #visiting. LAUNCH.md: the photos, drop-in policy and photo checklist lines. README: Railway start command is now npm start (it said node ./dist/server/entry.mjs, which would skip server.mjs). HANDOFF-POLISH.md section 11 has a new Integration log entry.

### Skipped or needs the owner

- **child-age-range**: Owner question: the booking form accepts a child's age of 3 to 17 only (CHILD_AGE in src/lib/booking-rules.ts), and its error message states that range. The owner said to state no kids age range. Keep it as a loose check with a neutral message ('Enter the child's age.'), or what is the real range?
- **saturday-coach**: Owner question: who teaches the Saturday 11:30am BJJ class? Mark only teaches night classes, so it now shows no coach.
- **drop-in-fee**: Owner question: is there a mat fee for drop-in visitors? Fill in site.dropIn.fee and its row appears.
- **beltintro-hash-scroll**: BeltIntro.astro is off limits (owner-directed). The RatingLink.astro workaround for #reviews stays until endNow() scrolls to location.hash.
- **phoneView-next**: Optional: home already has the NextClasses list, so ScheduleTable phoneView="next" was not needed.
- **open-chat-hook**: Optional suggestion (window.mraOpenChat for program pages without class times); not needed now, since every program page has class times or a Call button.
- **csp-enforcement**: Lead decision: CSP stays report-only. The [csp] log lines on 4550 confirm that inline scripts would be blocked if it were enforced.
- **example-hex-videos**: VideoLetters #000/#fff and VideoReveal #808080 are blend-mode mask colours that must not follow the theme, so I left them.

### Files changed

- `src/middleware.ts`
- `src/server/http.ts`
- `src/pages/api/book.ts`
- `src/pages/api/chat.ts`
- `src/pages/api/csp-report.ts`
- `src/pages/api/booking/[token]/cancel.ts`
- `src/server/classLinks.ts`
- `src/components/home/NextClasses.astro`
- `src/layouts/Base.astro`
- `src/layouts/Admin.astro`
- `src/pages/404.astro`
- `src/pages/examples.astro`
- `src/components/Footer.astro`
- `src/components/Header.astro`
- `src/components/CtaBand.astro`
- `src/components/VisitingSection.astro (new)`
- `src/components/LineageSection.astro (new)`
- `src/components/ui/ClassRows.astro (moved from components/coach/)`
- `src/components/ui/PlayPauseIcon.astro (moved from components/home/)`
- `src/pages/drop-in.astro (deleted)`
- `src/pages/free-week.astro`
- `src/pages/sitemap.xml.ts`
- `astro.config.mjs`
- `src/server/chat.ts`
- `src/components/ChatWidget.astro`
- `src/data/site.ts`
- `src/data/coaches.ts`
- `src/data/photos.ts`
- `src/data/schedule.ts`
- `src/data/faqs.ts`
- `src/pages/contact.astro`
- `src/pages/coaches.astro`
- `src/pages/index.astro`
- `src/pages/programs/[slug].astro`
- `src/pages/booking/[token].astro`
- `src/styles/global.css`
- `src/lib/photo-sizes.ts`
- `src/components/home/PhotoStrip.astro`
- `src/components/home/ValuesMarquee.astro`
- `src/components/examples/VideoHero.astro`
- `src/components/examples/LineageExplore.astro`
- `src/components/examples/LineageCards.astro`
- `src/components/examples/VideoLetters.astro`
- `src/components/examples/VideoReveal.astro`
- `src/components/Lineage.astro`
- `src/components/ui/BeltBar.astro`
- `src/components/PhotoSlot.astro`
- `src/components/ThemeSwitcher.astro`
- `src/components/admin/BookingCard.astro`
- `src/server/validation.ts`
- `src/server/slots.ts`
- `src/server/types.ts`
- `src/server/bookings.ts`
- `src/server/schemas.ts`
- `src/server/emailTemplates.ts`
- `src/server/ics.ts`
- `src/pages/admin/schedule.astro`
- `src/pages/admin/announcement.astro`
- `docs/HANDOFF.md`
- `docs/HANDOFF-POLISH.md`
- `docs/LAUNCH.md`
- `README.md`

### notesForOthers

Most of these edits were already committed by the lead's snapshot hook (7645e1b). Still uncommitted: README.md, the three docs, CtaBand.astro, coaches.ts, site.ts and free-week.astro.

I built in a mirror copy (/tmp/claude-0/s/211289017676/scratchpad/build/integrate/mirror), not in the repo, so the 4520 pre-work server kept its dist/. The repo's own dist/ is therefore still the pre-work build. Run 'npm run build' in the repo once 4520 is no longer needed (and before any local npm start).

The 4550 server is stopped (killed by its own PID). The 4520 and 4540 servers were not touched; 4540 still serves every page (200, /drop-in/ 301).

New shared pieces: components/VisitingSection.astro (#visiting on /free-week/), components/LineageSection.astro, ui/ClassRows.astro (new usualStyle prop), ui/PlayPauseIcon.astro, readText() in server/http.ts, Base noindex prop, .btn-row and the .field wrong-field rule in global.css, site.gettingHere, site.dropIn {fee?, waiver?}, photoSizes.stripTile.

Test data in the LOCAL database only: three new bookings, mra-int-adult/child/sched-mxhrteaq@example.com.

Deploy note: Railway must use npm start (server.mjs). README said node ./dist/server/entry.mjs; fixed. HANDOFF says no start command is overridden on Railway, but check that before deploying.

Lead: the chat brief now tells the model who teaches each class, and the pages already show it. It follows the owner's 'Mark only teaches night classes' answer, with Saturday 11:30am left unassigned.

### unverified

No type check of .astro files (@astrojs/check is not installed); only the .ts files passed tsc. Only Chromium was used: no Safari, iOS or Firefox, and no real touch or trackpad. No real screen reader (axe and DOM checks only). Live Anthropic streaming was checked against a local fake API, not the real one. Turnstile, real email sending (dry run only) and the Google Calendar link in a real account were not checked. I looked at the screenshots as tiled sheets (fullPage shots show the fixed phone bar, chat launcher and theme switcher mid-page, and the pinned lineage stage as blank space). Before/after against 4520 was compared for the belt-intro first frame and the hero pause button, not page by page. The standard SITE_VARIANT was viewed for the home page and /coaches/ only, and its regression checks (axe, keyboard) were not run. Six themes were checked on home (1440) and /programs/kids/ (390) only. The tab check covered 10 routes, not /examples/ or the program pages other than kids. Keyboard reachability through the BeltIntro (not intro=0) was not re-tested.
