# Belt intro rebuilt in code: where it stands (2026-12-11, about 04:10 UTC)

**Read this first if you pick the belt intro up.** Work stopped here because the account was about
to run out of usage. Nothing is on `main`, nothing is deployed, no Higgsfield credits were spent.
Everything is on branch `claude/hopeful-shannon-5wfuuf`.

## Do not put the new animation on the live site (owner, 2026-12-11)

His words: "the new animation shouldn't be on the live site". On 2026-12-11 the lead misread "no i
want the live site" as a request to deploy there and pinned `web` to this branch; the new belt was
reachable at `/?intro=untie` on the live preview (the plain home page was unchanged) until it was put
back. `web` is again pinned to `main` at `9a1bd5a`, checked. **Never deploy this branch to `web`.**
The new belt is shown only on `web-interactive` and in videos until he says, in so many words, to
put it on the live site. When he says "the live site" he means the address
https://web-production-9284c9e4.up.railway.app as it is.

## Latest (2026-12-11, about 13:00 UTC)

- The belt fix round is done: `impl/guide.js` = `impl/guide-snap3.js` (shown to the owner as progress
  video 3; all five gates pass). `src/lib/belt-untie.js` holds that same belt.
- The page wiring is finished and checked in Chromium only (never on a real iPhone).
- **Private preview:** https://web-interactive-production.up.railway.app/?intro=untie (service
  `web-interactive`, pinned to commit `4f6868a` of this branch). The plain address there, and the
  live preview `web`, still show the current intro. Nothing is on `main`.
- Waiting for the owner's verdict on video 3 and the link. Known faults he was told about: the
  opening knot is a rounded lump from about p 0.02 to 0.06; for a moment the plain tail is wholly
  inside the ring; on a phone the freed end unrolls like a hook; the bar end moves little in the
  middle; the tails are rigid in the drop.

## What the owner asked (2026-12-10)

"Redo the belt intro in code using those skills, then send me a before and after comparison for me
to approve. The issue we are having now with the animation is, the belt cuts up, it doesn't
actually untie it just fuses open, and it isn't smooth and moving like a belt being untied. The
start of the knot needs to stay the same. Don't push anything to main until I approve."

## What he has seen and said

- Progress video 1 (`scripts/belt-lab/impl/guide-snap.js`): "the knot itself is the issue it cuts
  through, the belt on the right doesn't move". Then: "but this is better than what we have right
  now, i don't mind the stiffness as much as the belt just fuzeing and cutting off".
  **His priority: no fusing, no cutting through. Stiffness matters less.**
- Progress video 2 (`impl/guide-snap2.js`, after the knot rework): sent, **no answer yet**. Ask him
  whether the knot still fuses or cuts through anywhere.
- Open question never answered, now settled by the lead: the red bar stays on the right from first
  frame to last (as in all three agreed stage pictures).

## Where the code is

- `scripts/belt-lab/`: the bench. `README.md` is the brief, hard rules, contract and tools.
  `shoot.mjs` (frame sheets), `check.mjs` (gates), `compare.mjs` (side-by-side video against the
  current intro; this made the two progress videos, written to the repo root as
  `belt-intro-progress-video-*.mp4`, git-ignored).
- `impl/guide.js`: **the working file.** A fix agent had begun editing it after the review below
  and was stopped mid-way; it still passes the quick gates, but look at it before trusting it.
  `impl/guide-snap2.js` is the exact state the owner was last shown: go back to it if `guide.js`
  looks worse.
- `impl/poses.js`, `rope.js`, `layers.js`: three other approaches, abandoned early and unfinished.
  Delete them before any merge.
- Page side, **finished and checked in Chromium (2026-12-11), not yet reviewed by a second pair of
  eyes or tried on a real iPhone**: `src/components/BeltIntroUntie.astro` (BeltIntro's page logic
  with the drawing taken from `src/lib/belt-untie.js` through the lab's contract, and the scroll
  followed by GSAP ScrollTrigger, scrub 0.6), the switch in `src/pages/index.astro` and
  `src/server/config.ts` (`/?intro=untie`, `BELT_INTRO_STYLE=untie`; the page gives it 280 lvh of
  scroll against production's 150). `src/lib/belt-untie.js` holds a copy of `impl/guide-snap2.js`:
  to switch belts, replace its content with the chosen lab file. `scripts/belt-lab/check-page.mjs`
  compares the built page with production behaviour by behaviour (`--length 150` with the
  stand-in `impl/before.js` copied in gives a pixel comparison); `record-page.mjs` films both
  (`belt-intro-page-compare.mp4` in the repo root). Without the switch the home page's HTML is
  the same as at commit 47ba42d.
  Known differences from production, all on the new page only: the first belt frame waits for two
  cached files (GSAP and the drawing), so a first visit shows plain cloth a little longer; an
  arrival on `/#section` fetches those two files without using them; ScrollTrigger asks for every
  animation frame while the visitor is in or near the intro (it is switched off a screen and a
  half below it and when the intro is put away); a jump straight from far down the page to the
  top shows the closed jacket at once instead of playing it shut; `location.hash = '#reviews'`
  while the intro is up lands on the section (production lands a screen and a half below it).
- GSAP 3.15.1 was added to `package.json`.

## What is left

1. Get the owner's answer on video 2.
2. Finish the fix round on `impl/guide.js` from the review below (the kink in the ring around
   p 0.16, the flattened bight as the plain end comes free around p 0.33, the clipped tail tip,
   square corners where the ends leave the band), then run `node check.mjs --impl guide` in full.
3. Finish and review the page wiring, copy the approved belt file over `src/lib/belt-untie.js`,
   record the real page with `record-page.mjs`, deploy to the spare service `web-interactive`
   only, and send him the link and the final before/after video.
4. Only after he approves: merge to `main` and deploy `web`.

## Lessons from this session

- Six agents at once used up the account's 5-hour usage limit in about an hour. Run one or two.
- Builders told to "write the whole story first" thought for 25 minutes at a time and saved
  nothing. Tell them to work in small steps from a working copy (see the brief).
- Show the owner a video early. His two sentences redirected the work more than a review round.

## Reports from the last run

### Builder report after the rework

Story: Built in /home/user/MarkRamosAcademy/scripts/belt-lab/impl/guide.js (38.5 KB, only file changed; story comment at its top matches). A = bar strap from the left (id Q), B = plain strap from the right (id P). Nothing is drawn behind the band.
- Tied (p 0): pixel-identical. B's turn round A is folded flat inside the knot; the three art folds stand for A's rise, B's wrap (ring's right side) and B's way out (lower left).
- 0 to 0.13 LOOSEN: the folds relax onto their own stretches of strap (done by p 0.05) while B's turn opens into a round ring centred just above the band. A runs through it: over the left rim, under the lower right. The ring's length comes out of the plain tail (it slides up, about 4.9 down to about 2 belt widths) and about 2.2 belt widths from the belt slipping in at the right screen edge. Both tails swing toward hanging.
- 0.12 to 0.25 PULL THROUGH: the ring keeps growing (centre-line radius 0.85 to 1.3, top about 2.3 widths above the band); the rest of the plain tail runs up into it and the tip comes round last, back over A's tail (about p 0.21). A is tugged: hump lifts and shifts left, bar tail swings in to vertical and back.
- 0.22 to 0.29: B's ring, now free, slides off A to the right along the band; at p 0.29 (clear of A) all of B is restacked in front.
- 0.275 to 0.40 FALL: B topples over to the left and down in front of A; a fold rolls along it to the tip, which comes down last; the belt slips back out at the right edge. Leaves the X: A to the lower right, B over it to the lower left, with a swing past and back.
- 0.38 to 0.55 HANG: the crossing slides up onto the band (ends overlap there, B in front, soft bend where B leaves the band), both tails swing in to hang straight down, bar right of centre, plain left, with a settle. No side swap: bar is on the right throughout.
- 0.46 to 0.76 DROP: band slackens, sags from the middle and falls; tails splay up and outward behind it. 0.64 to 1 jacket opens.
Crossings: upper strap's edge line unbroken, plus a dark shade (0.17 width each side, clipped to the lower strap) under the upper strap that travels with it.

Scroll length: About 250vh of scroll track (production is 150vh). The untie itself uses p 0 to 0.55, so at 150vh it gets only about 80vh; at 250vh it gets about 135vh, which keeps the fast fall (p 0.275 to 0.40) from flashing past.

A to H: A: partly. The knot eases open into a round ring with A through it and no outlines cutting across each other in the close-ups. Missing: the ring is smaller than asked (centre-line radius 0.85 at p 0.12, outer about 1.35 widths, small hole) and the plain tail is only about 2 widths long at that stage, because the ring's length has to come from somewhere.
B: partly. Nothing goes behind the band; every crossing has an unbroken upper edge and a clipped travelling shade. Missing: on black the shade is subtle (it mostly shows as the lower strap's stitches stopping short); no lump at the foot any more.
C: done. Measured per 0.005 of p, neither strap is near-still for more than about 0.02 before the drop; A is tugged during the pull and sways after.
D: partly. Low (top about 2.3 widths above the band), round, tail feeds the ring, tip last. Missing: the bight grows all round rather than clearly up and to the left; before flopping left the ring first slides right off A; the flop is a fold rolling to the tip, not a single arc.
E: done. X after the pull-through, then both ends hang straight down, bar right, plain left, soft bend, no side swap. Note B (plain) is in front at the X; the stage 2 picture has the bar in front.
F: done at 320x568, 390x844, 820x1180, 1440x900 and 844x390 (both ends and the whole bar stay in view until the drop; narrow screens hang the freed strap steeper). It relies on the belt slipping at the right edge.
G: partly. The band sags from the middle and the tails splay up and outward as it falls. Missing: tips are not clearly last off screen; the splay is modest.
H: done. Moves overlap, first pixels of scroll move the knot; windows are close to the suggested ones (loosen 0 to 0.13, pull 0.12 to 0.25, fall and X 0.275 to 0.40, hang 0.38 to 0.55, drop 0.46 to 0.76, jacket 0.64 to 1).

Known issues:
- The belt slips about 2.2 belt widths in at the right screen edge during the loosen (p 0 to 0.13) and back out during the fall (p 0.25 to 0.35, then a little more to 0.52). That is more and faster than 'a little, slowly'; the stitch rows on the right-hand band visibly slide. Without it the plain tail would be almost entirely swallowed by the ring.
- At the ring stage the plain tail is about 2 belt widths long against the bar tail's 5: it does not match stage1-loosened.png, where both tails are long.
- The ring is smaller than specified (outer radius about 1.35 widths at p 0.12, 1.8 at the end of the pull) and its hole is small, so A fills most of it.
- The bight does not read as drawn up and to the left: the ring grows in place, then slides to the right off A (p 0.22 to 0.29) before it topples left.
- Around p 0.29 to 0.31 B's corner sits right against A's bend on the band, and for a moment it can read as one strap turning into the loop.
- Around p 0.17 to 0.20 the plain tip, A's hump and the ring's lower left overlap in three layers; edges are distinct but it is the busiest moment.
- The contact shade is hard to see on the near-black belt; crossings read mainly by the unbroken edge line.
- In the X and the hang the plain strap is in front of the bar strap (stage2-crossing.png shows the bar in front).
- The flop is fast: the plain strap's quickest point moves 0.34 belt widths per 1/1000 of scroll at p 0.336 (gate limit 0.4).
- In the drop the tails splay outward but the tips are not the last thing to leave the screen.
- Not checked: 2560x1440 or any size other than the five listed above; the page integration (check-page.mjs, video) was not run.

### Independent review of the reworked belt (stopped before the fix round)

Scores: {"overall": 5, "intact": 6.5, "reallyUnties": 6, "smoothness": 5.5, "knotReads": 4.5}

Owner's two points: 1. KNOT CUTS THROUGH: mostly fixed, not clean. Nothing goes behind the band any more, over and under are consistent frame to frame, upper edges are unbroken, and no strap passes through another. What is left: (a) p 0.008 to 0.02 is still a short jumble: the ring's round outline pokes out below and right of the wrap fold, a hard-edged flat black wedge sits on the band right of the knot, and the fold outlines dissolve by opacity; (b) p 0.025 to 0.09 the knot is a solid black ball with the bar strap ending square at a straight vertical line inside it (the hole only opens at about p 0.10), so the old "lump" is now the whole knot; (c) p 0.17 to 0.23 three layers with a sharp spike at the bar strap's inner corner. The contact shades exist but only read at 3x or more; at 1x crossings read by the edge line alone.
2. RIGHT (BAR) STRAP MOVES: yes, fixed. Measured every 0.005 of p at 390x844: it swings from 58 degrees to vertical (p 0.12 to 0.20, up to 0.31 belt widths per 0.005), back out (0.25 to 0.37), in again (0.40 to 0.50), then drops. Slowest stretches are p 0.105 to 0.125 and 0.49 to 0.51 (0.005 to 0.05 widths per step), both about 0.02 long, under the 0.04 limit. The plain strap is never still for more than one step (p 0.375, a swing reversal).

Summary: All five gates pass and the two things the owner named are largely answered: nothing goes behind the band or through another strap any more, and the bar strap now moves all through the untie (measured, no stretch near-still longer than about 0.02 of p). Code check is clean on the basics: one paused GSAP timeline, tl.time(p) drives a plain state object, no time or randomness, strands are sampled from the same centrelines that are drawn, bar is on the right from first frame to last, no side swap. The one fade is the fold outlines and creases (stroke-opacity, then display none on the knot group at p 0.05 once it coincides with the straps).

It is still not something to show the owner. Three things he would see at once: the loosened knot is a black ball, not an open ring like stage1 (p 0.025 to 0.10); the plain tail is reeled into that ball and vanishes as a tail (p 0.10 to 0.25); and the freed strap then stands as a full curl on the band with nothing holding it (p 0.20 to 0.32) before a hairpin fold rolls down it in a flash (p 0.33 to 0.37). The topology is a real untie (tip passes in front of the bar tail, then the plain strap slides out from behind the bar strap), but it moves like a reel and a party blower rather than a belt. Also: bar tip off the bottom on common laptop sizes at p 0.256 to 0.306, sharp pipe elbows, a jerk at p 0.05.

From the X onward (p 0.37 to 0.60) it is good: X, slide up, both ends hanging straight with a settle, band sagging into the drop.

Pictures: /home/user/MarkRamosAcademy/scripts/belt-lab/out/guide-rv1, guide-rv2, guide-rv3 (the three knot sheets), guide-rv6 (p 0.004 to 0.05 at scale 4), guide-rv5 and guide-rv9 (crossings), guide-rv7 (the fall), guide-rv8 (X and hang), guide-rvall, guide-rv1440, guide-rv844, guide-rv320 (each /sheet.png).

- **blocker** p 0.025-0.10 (all (seen at 390x844, scale 2 to 4)): The loosened knot is a solid black ball, not the tied knot grown larger and not stage1-loosened.png. The three folds turn into a disc within 0.02 of p; the bar strap runs in from the left and stops at a straight vertical line inside it (reads as a strap cut square into a lump). The hole first shows at about p 0.10 and is only about 0.35 belt widths in radius at p 0.13 against an outer radius of about 1.35. FIX: Open the hole from the first pixels: keep the ring's centre-line radius at or above about 1 belt width as soon as the folds relax (hole at least one belt width across by p 0.06), and give the bar strap a real curved run across the hole instead of a zero-radius dive, so its far edge is seen going under the ring's lower right.
- **blocker** p 0.10-0.25 (all): The plain tail is reeled into the donut and vanishes as a tail: hanging length about 4.9 widths at p 0, about 2 at p 0.13, a stub by 0.15, nothing hanging from about 0.17 to 0.30. The donut hardly looks bigger for it, so it reads as the owner's original complaint, a tail sucked up into the knot. Only the bar tail hangs for about 0.13 of p. FIX: Keep the plain tail long through the loosen (take the ring's length from a smaller, thinner-walled ring and less from the tail), then pull as an open bight up and to the left whose height visibly grows by what the tail loses, tip visible below the ring until the last moment.
- **blocker** p 0.20-0.32 (all): A free-standing coil: once the tip has come round, the plain strap is a full 360 degree curl (a '9') standing on the band to the right of the bar strap with nothing holding it, sliding right (0.22 to 0.29) before toppling left. A heavy belt cannot hold that shape; it is the least belt-like moment and breaks 'never a free-standing arch'. FIX: Do not let the ring close into a free coil. As the tip clears the bar tail, start unwinding at once (begin the c1/c2 and hb changes at about p 0.21, not 0.265 to 0.315): the bight opens into a wide arc that leans left and falls, tip trailing, with no slide to the right first.
- **major** p 0.33-0.375 (all): The fall is a tight hairpin fold rolling along the strap to the tip (teardrop at 0.33, flag with the cut end standing up at 0.34, J-hook 'walking stick' at 0.35 to 0.36), like a party blower, not a strap flopping in an arc. It covers about 9 belt widths in 0.03 of p (1.65 widths per 0.005 at p 0.34) and then stops dead in 0.015 (1.26, 0.85, 0.31, 0.02 widths per step). FIX: One arc swing about the point where the strap leaves the band, tip trailing, spread over about p 0.28 to 0.40 with an eased stop and a small overshoot; drop the 'leg' roll.
- **major** p 0.256-0.306 (1024x768, 1280x720, 1280x800, 1366x768, 1440x900, 1536x864): The bar strap's tip goes off the bottom of the screen by 0.17 to 0.28 belt widths while it hangs vertical (measured from the reported points). Fine at 320x568, 360x740, 390x844, 768x1024, 820x1180, 844x390, 667x375, 1920x1080, 2560x1440. FIX: On short landscape screens shorten the bar tail's hang during the pull (more of it lying along the band, or a smaller swing-in angle), tied to H as the narrow-screen rule already is.
- **major** p 0.17-0.31 (bar strap), 0.35-0.42 (plain strap at the X) (all): Tight pipe elbows: where the bar strap turns down off the band its inner edge collapses to a sharp point that pokes below the band (hr 0.6, less than half a width); the plain strap's bend at the X has the same pointed inner corner (rb 0.4 to 0.5). FIX: Bend radii of at least about 0.9 belt widths on the centre line (hr, rb) whenever the bend is visible.
- **major** p 0.008-0.02 (all): What remains of the jumble: the ring's outline shows below and right of the wrap fold while the fold art is still drawn, a hard-edged flat black wedge appears on the band right of the knot from p 0.004, and the fold outlines and creases are faded out with stroke-opacity (guide.js lines 619 and 644) while the shapes are point-morphed to strap outlines, leaving half-faded outline scraps at p 0.016 to 0.02. FIX: Hold the ring inside the folds' silhouette until the fold outlines have reached their strap outlines; soften or clip the shade so it never shows as a wedge on the band; let the creases thin with the fold rather than fade.
- **major** p 0.05 (all): A jerk: the plain strap's fastest point moves 0.40 then 0.46 belt widths per 0.005 up to p 0.05, then 0.13 in the next step. The keys for cx, rb, r1, r2, es, re ease in (power1.in) to p 0.05 and the next tweens start slow. FIX: One eased curve from 0 to 0.12 for those keys, or matching speeds either side of 0.05.
- **major** p 0-0.13 and 0.25-0.35 (all): The belt slips 2.2 belt widths in at the right edge during the loosen and 2.4 back out during the fall. That is not 'a little, slowly', and the waist tightening again as the end falls has no cause. FIX: Under about 0.8 widths, one way only; it follows from making the ring take less length.
- **minor** p 0.06-0.27 (scale 3 and up): A faint vertical seam at the top of the ring (12 o'clock): a darker tick in the inner-edge shadow and a break in the stitch phase where two pieces join. FIX: Carry the dash offset through the join and overlap the shadow strokes inside the strap.
- **minor** p 0.10-0.30 (all at 1x): Contact shades are right in principle (clipped, travelling, about 0.17 widths) but barely visible on the near-black belt at normal size. FIX: Slightly wider and stronger, or a thin lighter rim on the upper strap's edge.
- **minor** p 0.45-0.60 (all): In the hang the plain end lies exactly over the band, so the bar tail drops straight out from under a band-shaped edge with no visible bend; it reads as hanging from behind the band (as stage3-free.png does, so not wrong, but one end has an elbow and the other none). FIX: Let the bar strap's turn-down show a little left of or below the plain end, or offset the plain end slightly off the band line.
- **minor** p 0.62-0.74 (all): In the drop the tails swing from hanging to pointing up and outward as straight rigid sticks; the band's sag is good. FIX: Some curl along the tails (bk, ak rising earlier) so they trail as cloth.
- **minor** p 0.35-0.45 (all): Plain strap is in front at the X; stage2-crossing.png has the bar in front (README says not binding). FIX: 
- **minor** p whole (page): Builder asks for about 250vh of scroll; at production's 150vh the fall is about 40 px of scroll. check-page.mjs and the video were not run by anyone. An untracked impl/guide-snap2.js exists that the task did not mention (not mine; I edited no file, only wrote pictures and two measuring scripts under out/guide-rv*). FIX: 