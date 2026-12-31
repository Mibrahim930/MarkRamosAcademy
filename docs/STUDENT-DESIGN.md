# The student area: visual system

How the signed-in student pages look, and why. Written by the design lead of the 2026-12-25 polish round as the
rule for everyone who built the pages; kept here for whoever changes them next. The reference is the student home
(`src/pages/students/index.astro`), the band (`StudentBar.astro`, `StudentNav.astro`) and `PostCard.astro`.
When this file and the code disagree, the code wins.

**The idea.** A light grey page, white things on it, hairlines, one black band on top, one bar of glass, one red. The
poster typeface (Anton capitals) is for titles only; everything else is Barlow in sentence case. Red is a signal, never decoration.

## 1. How a page gets the look
- Every page under `src/pages/students/` is wrapped in `src/layouts/Student.astro` (imported as `StudentLayout`). It wraps
  Base, puts the page inside `<div class="sa">`, and loads `src/styles/students.css`. 
- Everything in `students.css` is scoped under `.sa` and is **not in a cascade layer**: it beats Tailwind utilities on
  the same element. `class="btn px-2"` or `class="sa-meta mt-4"` will NOT do what it says if students.css sets that
  property. Put spacing on a wrapper or on the next element, or write a rule in the component's own `<style>`:
  `.x-row .btn { ... }` there wins (three classes with Astro's scoping).
- `html[data-round]` (rounded.css) sets radius and side padding on `.btn`, `.card`, `.field` controls. To override those
  two inside students.css start the selector with `.sa.sa`.
- Inside `.sa` these site tokens already have calmer values, so old markup using them is right: `--section-y`,
  `--space-head` (24px), `--card-p`, `--btn-h` (48px), `--r-card` (18px), `--r-inner` (12px); nothing lifts on hover.

## 2. Page skeleton
```astro
<StudentLayout title="...">
  <StudentBar title="Library" student={student} current="library" />
  <div class="wrap sa-main">            <!-- replaces <section class="section section-snug"><div class="wrap"> -->
    ...first thing, no heading if the band already names it...
    <section class="sa-section" aria-labelledby="x">
      <div class="sa-head"><h2 class="sa-title" id="x">Change your password</h2><a class="sa-more" href="...">See all</a></div>
      ...
    </section>
  </div>
</StudentLayout>
```
`StudentBar` is the band and the glass tab bar: at the band's foot on a computer, at the foot of the screen on a phone (section 6). `.sa-main` gives the space under the band (16 to 32px) and 64px at the foot. `.sa-section` gives 36 to 56px above.
A form or a page of settings is at most 28rem to 36rem wide; reading text at most 38rem.

## 3. Space
Only these: `--sa-1` 4, `--sa-2` 8, `--sa-3` 12, `--sa-4` 16, `--sa-5` 24, `--sa-6` 32, `--sa-7` 48, `--sa-8` 64 px.
| Between | Use |
|---|---|
| A label and its field; a title and its meta line | 4 to 6 |
| Things that belong together (buttons in a row, chips) | 8 |
| Icon and text; two surfaces that are one group on a phone | 12 |
| Fields in a form; a notice and what follows; two surfaces on a desktop | 16 to 20 |
| Cards in a grid; blocks inside a surface | 24 |
| Two sections | `--sa-section` |
Inside a card or row: `--sa-pad` (16 on a phone, 20 from 640px). A larger panel (a form): 16 on a phone, 24 from 640px.

The band on a computer: the title 10 to 18 above the tab bar, 14 to 20 under it (`--sa-bar-foot`). Pinned, the bar stands 8
under the site's header (`--sa-bar-gap`). On a phone the band is the title with 14 to 20 under it (91px high on an iPhone 13)
and the bar floats 12 above the foot of the screen (`--sa-bar-off`). `--sa-bar-h` is its height, 48; these four are in px, so
that large browser text does not blow the bar up.

## 4. Type (no other sizes)
| What | Class / token | Size | Face |
|---|---|---|---|
| Page title (h1, one a page) | `sa-page-title` | 28 to 44 | Anton capitals |
| Section title (h2) | `sa-title` | 22 to 28 | Anton capitals |
| Card, row and small-panel title | `sa-card-title` | 17, 18 on a grid card | Barlow 600, sentence case |
| Coach's notes, opening sentence | `sa-lead` | 18 / 1.55 | Barlow 400 |
| Body | none | 16 / 1.5 | Barlow 400 |
| Card text, `.sa-more`, `.btn-sm` | (built in) | 15 | |
| Date, facts, status | `sa-meta` | 14, muted, even-width figures | Barlow 400 |
| Help under a field | `sa-help` | 14, muted | Barlow 400 |
| Field label | `.field label` | 14, ink | Barlow 600, sentence case |
| Eyebrow | `eyebrow` + `text-muted` | 12 tracked capitals | above a page or feature title only |
- Meta line order: `New` or the watched tick (never both), date, "Class" on a video from class (the library's first section is
  called "Move of the day" and holds both; a move needs no word), then facts, joined with ` · `: "Yesterday · Class · Submissions ·
  Gi". Title first, meta under it. The dot ends a line and never begins one: it goes with what stands before it, after a
  no-break space. Each fact is an `inline-block`: in one piece, and still whole in a very narrow place.
- Very large text (200% on a phone): no word is broken for want of room beside it. The page's and a section's title are at most 11.5%
  of the window's width high, a section's link goes under a title that needs the line, the picture of a row takes 40% of it at the most (on
  "Your notes" that is the grid's first column: a percentage on the picture itself would be of that column). After a change to a card
  look at every list that has it, "Your notes" too: it is the one with a layout of its own.
- Coach's notes are `<div class="sa-lead sa-paras">` with one `<p>` per paragraph:
  `text.trim().split(/\n\s*\n/).map((t) => <p><LinkedText text={t} /></p>)`. Never a whole empty line.
- An `h2` that should not be Anton needs `sa-card-title`: the site's base style makes every h1 to h3 Anton.

## 5. Surfaces, corners, depth
- Page `--sa-page` #f5f5f5. White surface: `sa-surface` (white, radius 18, `--sa-rest`: a 1px ring and a breath of
  shadow). You set its padding. Quiet block inside a white surface: `sa-inset` (5% ink, radius 12).
- Hairline: 1px `--sa-hair`; on a control `--sa-hair-strong`. Never a 2px border, never `border-l-4`.
- Radii: surface 18 (`--sa-r-card`), field, notice and inset 12 (`--sa-r-inner`), small picture 8 (`--sa-r-thumb`),
  buttons, tabs and chips pill. Something 12px inside a surface takes the 12px radius, so the curves run parallel.
- Two shadows only: `--sa-rest`, and `--sa-lift` on a grid card under the mouse. No surface inside a surface.
- Do not put a lone line of text on the grey page where a surface is expected (see empty states). Exceptions that sit
  directly on the page: titles, the search form, the tabs, one line of help under a form.

## 6. Controls
| | Class | Rest | Hover | Press | Other |
|---|---|---|---|---|---|
| Primary, one a screen | `btn btn-primary` | red, white words | darker | darker, 98% size | |
| Secondary | `btn btn-outline` | white, hairline | 5% ink | 10% ink, 98% | `aria-pressed="true"`: black, white words |
| Quiet | `btn btn-quiet` | words only | 5% tint | 10% tint | |
| Compact | add `btn-sm` | 44px high, 15px | | | for a set of tools (study controls) |
- 48px high; sentence case; pill. Busy: `aria-busy="true"` on the button (dims after 120 ms; remove any other busy
  style and never change the button's width). Disabled: `disabled`, grey.
- On a phone a form's one button is full width; pairs share the row equally. From 640px buttons take their own width.
- Red belongs to: the primary button, the short line under the open page's word in the tab bar, the "Move of the day"
  eyebrow, `New`, errors.
  "Save notes", "Search", "Older" are secondary.
- Fields: keep `<div class="field"><label><input|select|textarea>`; they are done (48px, 1px grey edge, 12px corners,
  own arrow on a select, magnifier in `type="search"`, black focus, red edge for `aria-invalid="true"`). Help goes
  under the field as `<p class="sa-help">`. Fields 16 to 20px apart. A field and a button side by side are both 48px.
- A button inside a field (Show on a password): 14px 600 words, no underline, muted, ink on hover, at least 44px wide
  and as high as the field, ring inside the field's corners.
- **The tab bar** (`StudentNav.astro`): glass. Since 2026-12-27 the page's own switches (`.sa-tabs`, below) are the same light
  frosted glass with the same white lens, at the owner's word; nothing else gets a blurred, see-through background. A
  capsule with a brighter lens on the open page's tab. On black it is clear glass with white words; over the page it is
  light frosted glass with black words and a white lens, like the switch below. One number, `--sn-tone` (0 on black, 1 over
  the page), follows the scroll position and every colour follows from it, so there is no second set of rules to keep.
  Change a tint and measure again: every word at least 4.5:1 over pure black, pure white and at each step of the change
  (now 4.6 at the least). Under the mouse a tab lights up by 9%. Solid colours stand in where glass cannot be had or is not
  wanted.
  - **On a computer** (from 768px) it rests in the black band, clear, and turns light as the page takes the band's place.
    Tabs 8rem wide.
  - **On a phone** (under 768px) it is fixed at the foot of the screen, 12px clear of it and of the browser's own bar, and
    as wide as the cards, with six tabs (five until the shop became one, 2026-12-28) and with four (a visitor on the preview): a shorter capsule would leave the ends of
    the lines behind it sticking out. From 640px a tab is never wider than 8rem, and the bar stands in the middle.
  - **There it has two states and no scale between them**: light, and dark over the site's black footer (`data-dark`). An
    observer on the footer tells it, never a scroll listener. While the footer's edge is behind the bar the glass is closed
    (`data-edge`, `.is-solid`: the colour the light glass has over the page anyway), so it cannot come to rest half black and
    half white. It turns once there is nothing but black behind it and 24px above. The dark glass is smoked, because of the
    red button and the white logo in the footer. Without a script it stays light: 5.9:1 over the footer.
  - **Without the height for that** (under 416px: a phone held sideways, a page zoomed in far) it stays in the band and
    scrolls away with it. Narrower than 244px, where five tabs in a row would be under 44px, they stand in rows of three.
  - The query for the phone's bar is the same in `students.css` 9, `StudentNav.astro` (style and script) and
    `StudentBar.astro`. It says `screen`: paper is narrower than 768px too.
- Tabs (two or three views of one page): `<nav class="sa-tabs"><a aria-current="page">Saved</a><a>Your notes</a></nav>`.
  They look like the tab bar over the page: its light glass and its lens, copied in `students.css` 6 (change both together);
  with its short red line under the chosen word. Also the three speeds of the study player. The lens slides to the one
  chosen (`src/lib/studentPages/switches.ts`: one lens and one line for the whole switch, 260 ms, not the bar's spring; none with
  reduced motion); a switch of links carries the slide on into the page that comes in place. Without scripts the chosen one
  shows the lens and the line where it stands.
  Plain links with the view in the address (`?show=notes`, `?show=competition`); the first view has the plain address. On
  a phone the full width, one half each. The library's switch comes first, then the search and its lists, 12px apart. From
  70rem the three stand in one row over the three columns of cards, so the switch costs the laptop no height.
- Chips (what a post is sorted as): `<a class="sa-chip">Guard</a>`, 8px apart. Also as buttons: the moments of the video that a
  student's note names ("Go to" and one chip each, `NoteBox.astro`).
- **A moment of the video in a note** is plain text, "0:12". "Add time 0:12" (compact, secondary) stands at the right end of the
  line "Your notes", once the video is loaded; its room is kept before that. On a card the time is a `link` in the
  sentence, 600, with a finger's room round it (`NoteText.astro`); its name is "Go to 0:12" everywhere.
- Links: in a sentence `link` (thin grey underline). A link that leads on: `sa-more` (words and a chevron). The title of
  the one feature on a page: `sa-go` on the link (chevron after the last word; see `.hm-title` in index.astro).
- Focus ring: the site's 3px ring, always visible; do not remove it. Fields use black (red would read as an error).
  Where the parent hides overflow draw it inside (`outline-offset: -3px`).
- Icons: inline SVG, 24 box, no fill, stroke 2 to 2.5, round caps, 18 to 24px, `aria-hidden="true"`, always with words.

## 7. Lists and cards
- **Posts:** `<ul class="sa-cards" role="list"><li><PostCard .../></li></ul>` and no grid classes. Phone: rows on one white
  surface with hairlines, picture 100px on the left. From 640px cards two across, from 1024px three, picture on top.
  This replaces `grid gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3`.
- **Text posts (announcements), or a narrow column:** `sa-cards is-list`: rows at every width, chevron at the end. On a
  full page keep it to about 46rem wide.
- **Facts (account):** `<ul class="sa-list" role="list"><li class="sa-row">`; label in a first column
  of 7rem, value in the second. See `account.astro` (`.ac-row`). For a `<dl>` use the same look with `<div>`s as rows.
- **Promotions** (`account.astro`, `.ac-history`): a row "History" under the belt, once there is more than one: the rank in 600, its
  date as a meta line under it, newest first, 12px apart. No belt is drawn there: the one above it is the student's belt.
- The whole card is the link: `stretched-link` on the title's `<a>`; the ring goes round the card.
- **Watched** (`Watched.astro`, `.sa-seen`): a tick in a circle, 18px, in the meta line's own grey, where `New` stands
  before the post is opened. No word beside it (the one icon without: there is a tick on many cards at once); a screen reader
  hears "Watched". On every card with a video, on Home's move of the day, nowhere else. It says that most of the video was really
  played, sixty of its hundred parts, and its end, in any order (`src/lib/watching.ts`): never for a look at the last seconds. It
  cannot be undone, and a video that has it is not under "Continue watching" again, whatever is played of it later.
- **How far** (`PlaceBar.astro`, `.sa-far`): the thin line under the loop of the study player, filled in black from the start,
  8px under the meta line that says it in words, "Thu, Dec 24 · 2:10 of 5:40". Only for a video that was begun and not
  finished, and only where the student goes on with it: "Continue watching" on Home and the move of the day. Not red, not on
  the picture. `<PostCard place={...}>` makes that card: the date and the place, no labels and no words of the coach.
- **Several clips in one post** (`src/lib/postClips.ts`): cards and Home show the first one and say "3 clips" in the meta line, after "Class".
  On the post's page the first has the study player as always; each of the others stands under it on a surface of its own, "Clip 2 of
  3" over a plain player. The student's place, the tick and the times in the notes are the first one's. Beside several clips the
  video does not stay in view while the page scrolls.
- **New** has one rule (`isNewTo` in `studentFeed.ts`): it came in the last fourteen days, its own date is no older than that, and
  the student has not opened it, whatever it is and however often they come. An announcement is read in its list: the marks show
  there once, and the next time they are gone. The numbers in Home's band are of the same rule, and each leads to the list that marks
  exactly those.
- **Home's order:** the announcements banner, the move of the day, "Continue watching" (up to three, the one played last
  first; no section when there is nothing), "Latest in the library". A post stands on the page once.
- **The announcements banner** (`.hm-news` in `index.astro`): one surface with one megaphone and one title, then a row to each
  announcement, the pinned one first and then the newest. Three rows at the most (`BANNER_ROWS`), so that the move of the day
  still begins on a phone's first screen; the link beside the title says how many more there are. No announcements, no banner.
- Pictures always have their box (16:9) before they load. Tall videos sit on a blurred copy of themselves (PostThumb).
- Newer / Older posts under a post: two rows of one `sa-surface` or `sa-cards is-list` look, not big grey boxes. Opened from a search
  or a filter they stay in it, and their heading says so: More for "kimura", with "All results" at its end.

## 8. Messages and states
- Happened: `<p class="sa-notice is-done" role="status">`. Wrong: `<p class="sa-notice is-error" role="alert">`. News or
  "not up yet": `<p class="sa-notice">`. They replace every `border-l-4 ...` paragraph. The icon comes with the class.
  Keep id, role, tabindex, autofocus and the words. Place 16px above what they are about.
- A notice's content must be ONE element or plain text (it is a flex row): wrap mixed text and links in a `<span>`.
- What is wrong with a new password stands under its field, in the place of the help line: 14px 600 in `--brand-text`
  (`<PasswordField problem=...>`). On the account page, where that field can be below a phone's first screen, the notice says it too.
- A set-up link that no longer works says why and leads to "Student login". Opened where another student is signed in, it leads to
  Home with one notice: what became of the link, who is signed in here, and "Sign out" (under the words on a phone). Never whose link it was.
- Where only a coach can help, the academy's number stands in the sentence, once a page: a `link` with a finger's room round it.
- Empty: `<div class="sa-empty"><p class="sa-empty-title">No posts found for "zebra".</p><p>...</p><a class="btn
  btn-outline">Show everything</a></div>`. One plain sentence as today; a button only if a way on exists today.
- A search that found nothing says so, then offers one thing: where the same search finds something, one sentence and "Show it" or
  "Show them" ("1 competition video was found for it."), with "Clear search" quiet beside it. If there is no such place: "Look
  through a position instead:" and the positions as chips, "Clear search" under them.
- A typing mistake that was put right: "Showing results for **"kimura"**. 2 posts found.", then the links `Search for "kimora"
  instead` and "Clear search". The box keeps what was typed. Where it is not that clear, nothing is shown in its place: "No posts found
  for "count"." and "Did you mean **mount**?", the word a link; ", in all positions and programs?" when the lists that are chosen have to go
  for it. Whatever is offered leads to posts. After a search it is "Previous" and "Next", not "Newer" and "Older",
  for the pages and under a post: posts with the words in their title come first.
- A small empty place in a column: `<p class="sa-surface sa-row text-muted">No announcements yet.</p>`.
- Result of a small action (saved, notes kept): a line of 14px 600 beside the button in space that is already there;
  errors in `--brand-text`. Nothing under it may move: reserve the line (`min-height: 1.45em`).
- **Where a video opens:** the line under the study controls says it, in the room that is there: "You left off at 2:10, at
  half speed. **Start from the beginning**" (`.sp-left` in `StudyPlayer.astro`; a `link`, with a finger's height around it).
  What was just done takes its place, as it takes the hint's.
  A video that a note's time or `?t=` has opened at a moment shows no such line: that is looking something up, and where the
  student left off stays as it was until they watch on from there for half a minute (`watchesOn`).
- What is new stands in Home's band as one or two links side by side, "4 new in the library" and "2 new announcements": words in
  the band's grey and a chevron, underlined under the mouse. Nothing new, no line.
- Loading: no spinners. The button dims; pictures have a grey box.

## 9. Motion
- Hover and press colours `--dur` 160 ms; card shadow and anything that appears 200 ms (`--sa-dur`); `--ease-out`.
  Only opacity, transform, translate, scale and colours. Something that appears: opacity 0 to 1 with 4px of rise.
- **On a touch screen a rule holds that keeps all of it smooth: what moves, moves by `transform`, `translate`, `scale` and
  `opacity` alone.** Those a phone runs by itself, also while the page is busy (Safari runs them outside the page's own
  thread, and at the screen's full rate). Three things quietly take that away: a width or a height animated on the
  same element, `linear()` or `steps()`, and before Safari 27.3 an easing that swings past its end (`cubic-bezier` with a
  value above 1). A swing is written as keyframes instead (`tabLens.ts`). And nothing listens while the page scrolls;
  what needs to know is told by an `IntersectionObserver`, or listens only while it waits for one thing.
- **No `:has()` for a state that changes under a finger** (pressed, lit, focused): the browser looks the whole page over for
  it, every link and button. The script sets an attribute on the bar.
- **The lens** is the one thing that moves for its own sake. It leans a little towards the tab under the mouse, gives when
  pressed, rises out of the bar under a finger that slides along it, and travels to the tab that was chosen on two springs,
  one for each edge (`src/lib/tabLens.ts`): one tab in 0.15 s, four in 0.2 s. With a mouse it really changes width and height,
  so its ends stay round however long it grows (`pose`). On a touch screen the same trip is one capsule moved and stretched by
  a seventh at most (`glide`; more, and its ends would show it), and a third quicker: over before the next page is there. Under a finger it is where the finger is, in the same frame.
  Letting go on a tab opens it; moving it and putting it back opens nothing. A tap opens the page as the finger lifts, by
  script: an iPhone gives the click itself only 32 ms later at the least.
- Behind a card or any other link, and on the way back from it, a computer cross-fades (180 ms), whether the page is loaded in full or changed in place (section 10); the tabs change at once. A phone does not fade: there the fade cost 65 ms before the next page was
  seen at all and 180 ms until it was whole, and a phone's own tabs do not fade either. The tab bar takes no part in the fade:
  the next page carries on with the same trip of the lens, with or without view transitions. On a computer the bar glides back
  to its place in the band while its glass clears; on a phone it does not move (`students.css` 9). Give nothing else a `view-transition-name`.
- On a computer the bar stays under the site's header while the page scrolls, except where the room is worth more: beside a
  sticky video in a short window. On a phone it stays where it is while the page scrolls (it takes no more of the screen than
  it did under the header) and slides out below for two things (`data-away`):
  - an on-screen keyboard that is really up. A field with the focus is not enough: that is so with a hardware keyboard, in a
    narrow window and after a wrong password too. The keyboard shows in the visual viewport, which it makes shorter;
  - a video: while it plays in view, and once it was started for as long as the player or its study controls stand where the
    bar would be, playing, paused or ended. It goes by where things are, not by what the video did last (`aside.ts`; the
    browser tells, nothing listens to the scroll). The line that answers "Save notes" keeps it away too when it stands behind it.
  It is back when none of that is so any more: but never while a finger is down, nor within a second of one. The Tab key
  always brings it back.
- Nothing ends up under it: an anchor or a focused control lands clear of it (`scroll-padding` on `html`; a card as a whole,
  by the bar's script), and the footer has room for it under its last links.
- Hover styles only inside `@media (hover: hover)`. With `prefers-reduced-motion: reduce` nothing moves; the global rule
  does not reach `::before` and `::after`, so switch those off yourself.

## 10. How a page changes
- **A card, a tab or a link answers in the frame it is touched and stays pressed until the next page is there**
  (`data-held`, `src/lib/studentPages/pressed.ts`; the look is the same as `:active`). It is the only sign of waiting: no
  spinner, no grey boxes, no fade. Style a new kind of link for both: `:is(:active, [data-held])`.
- **The page changes in place** (`swap.ts`): with a tab, with a card or any other link to a page of the student area, with Back
  and with Forward. Everything in `.sa` above and below the bar is replaced in one step; the header, the footer and the bar
  stay. The old page stands until then. The address, the title and the bar follow, and the focus goes to the page's `h1`, so
  that a screen reader says which page it is; the first Tab goes to "Skip to content", as on any new page. A new page starts at its top; Back and Forward
  put the reader exactly where they were (`places.ts`), after a reload in the middle too.
- **It is a shortcut, never the only way.** Signed out, an error, other tabs, a new version of the site, 8 s without a word from
  the server, comment mode, notes that are not saved: the browser opens the page as any link. The browser always does it for a form
  (the search and the lists of the library, signing in and out, a new password), a link with `#`, `target` or `download`, a click
  with a modifier key, and every page outside the student area. While it loads one, whatever is pressed next is left to it too:
  what was pressed last is what opens.
- **The other tabs' pages are fetched ahead** (`ahead.ts`), a moment after a page has opened and as a finger lands on a tab, so that a
  tap does not wait for the server. A page is kept for one minute from when it was asked for (`pages.ts`), in the document's own
  memory and nowhere else; it is gone when the page is left or put aside, and in every tab of the browser when the student saves
  something, signs in or out, or an answer shows that the session is over. Not with Save-Data or on 2g. **And only for a student who has just opened a page**: the
  request says that nobody has opened this one (`x-fetch-ahead`), so the server writes no visit down for it and takes no "New" away.
  The visit is written by the first page opened after a rest, which is never one that was fetched ahead.
- **So a script on a student page never looks the document over once at load.** It is a part in `content.ts`: it gets the
  content and a `signal`, adds its listeners with that signal, and ends whatever else it starts (an observer, a timer, a
  video) when the signal says so. No `<script>` in a page or a component of the area; the bar stands directly in `.sa`.
- **A script that changes something another page shows** sends it through `changing()` (`pages.ts`, as `save.ts` and `notes.ts` do),
  or the student may see the page as it was for up to a minute.
- **A video's place is the one thing that is told quietly** (`watching.ts`): told every ten seconds, it would leave nothing of
  what was fetched ahead. Nothing is thrown away for it but at the first time and as the student goes on: a finger that lands
  on a link asks for the next page, and that request brings the place along (`settle`, the header `x-place`); the server keeps it and
  then makes the page, which so shows it. After a video was played a tab therefore takes one answer of the server; everywhere else
  it is there at once, as before.
- **"New" goes when the post is opened** (an announcement: when its list is), and a page that is only fetched ahead is not opened: it
  says so in `data-first-time`, and its script tells the server when it is on the screen. Of the kept pages only Home is dropped for it (its
  numbers); the mark on a kept list is taken away in the browser, so that opening a new post costs one more page request, not six.
- **What a browser tab remembers of a student is that student's**: a loop is kept with whose it is, and a page for signing in, where
  signing out leads too, clears all of it (`index.ts`). Keep nothing new in sessionStorage without adding it there.
- Styles need nothing special: a page's own come in with it, at the place in the order they have there. A style file that is here
  already under the same name with other content is a new version of the site, so no two pages of the area may bring files of the
  same name (their names come from the page files: `index`, `[section]`, `[id]`).
- `.sa` carries the address the page answers and the time its build was made (`Student.astro`), for the script alone.
- `?t=72` in the address of a post opens it at 1:12 of its video, once: the script takes it off the address again (`times.ts`).
- `?swap=0` in the address of a student page turns all of it off for that browser session, `?swap=1` on again: to compare, and to
  rule it out when something looks wrong.

## 11. Do / do not
| Do | Do not |
|---|---|
| "Save notes" | "SAVE NOTES" in tracked capitals |
| One red button for the page's one job | Red for a second button, a border or a heading |
| White surface on the grey page, 1px ring | Grey card with border and shadow on white |
| Rows of one surface on a phone | A stack of separate rounded boxes on a phone |
| Title, then one grey meta line | Capitals meta over a shouting title |
| Two columns from 1024px when one would leave half the window empty | A 28rem column stuck to the left of a desktop |
| Left edges of titles, cards and text on the `.wrap` line | Indenting or centring single items (except `sa-empty`) |
| `sa-more` at the right end of the section's head | A big outlined "see all" button under a list |
