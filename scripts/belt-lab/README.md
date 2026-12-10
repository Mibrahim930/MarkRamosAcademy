# Belt lab: rebuilding the belt-untying intro in code

A bench for building and checking a new belt for the home page intro, away from the site.
The production intro (`src/components/BeltIntro.astro`) is frozen: nothing here touches it.

## What the owner asked for (2026-12-10)

"Redo the belt intro in code using those skills [web-animation-skills, gsap-skills, motion-design],
then send me a before and after comparison for me to approve. The issue we are having now with the
animation is, the belt cuts up, it doesn't actually untie it just fuses open, and it isn't smooth
and moving like a belt being untied. The start of the knot needs to stay the same."

Earlier words that still apply: the belt must be "intact the entire time" (no cut-offs, nothing
fading in, no knot "just showing up"); he does not want it to look like real cloth, just "the
movements to be realistic but animated"; flat look; the first frame must not change. About an
AI-video attempt: "the belt just fuses open and doesn't actually untie".

## What is wrong with the current one (look at it first)

`node shoot.mjs --impl before --vp 390x844 --n 32 --sheet --thumb 240` then open
`out/before-390x844/sheet.png`. What you will see:

- The two tails are **sucked up into the knot and vanish**. Strap is destroyed. In a real untie
  the ends are pulled OUT of the knot and stay in view at full length.
- The knot turns into a **square patch**; its three folds melt ("fuse") into rectangles.
- The belt is drawn in **separate pieces with square cut ends** that show inside the belt.
- The red rank bar **slides along the waist band** and off the side.
- `check.mjs` finds seven sudden changes ("pops") in it.

## The agreed stages

`scripts/belt-film/source/`: `portrait-start.png` (first frame, exact), then three pictures of
the stages the owner agreed to: `stage1-loosened.png` (the knot opened into a loop),
`stage2-crossing.png` (one end pulled out, a single crossing left), `stage3-free.png` (both ends
hanging free), then the belt drops and the jacket opens. They are pictures of the STAGES, made by
an image model; their exact geometry and which strap is on top are not binding. The owner's
objection was only to how a video model got from one to the next (a morph).

## Hard rules

1. **p = 0 is pixel-identical to production** at every screen size (`check.mjs` gate
   `first-frame`). Reuse production's own drawing code for the jacket and the tied knot.
2. **Strap is conserved.** The belt is fixed-length material. Every part of it that is on screen
   stays on screen until it leaves by moving off an edge or the whole belt falls. A tail never
   shortens by being swallowed; when length goes into a loop it visibly comes out of a tail, and
   comes back when the loop closes. Each strap keeps its length (gate `strands`, within 2%).
3. **One continuous belt.** No visible seams, square cuts inside a strap, or pieces. Stitch rows
   run unbroken along each strap. Nothing fades, appears, disappears or is swapped for something
   else. A strap goes out of sight only behind something drawn in front of it.
4. **It really unties.** Material points move: the end travels out through the loop, the straps
   uncross. No cross-fade, no shape morph standing in for motion. (The tight knot's three puffy
   folds may relax into plain strap as the knot loosens, but they must ride on the moving straps,
   not melt in place.)
5. **A pure function of p.** `render(W, H, p)` draws the same picture for the same p, whatever was
   drawn before, so scrolling back up re-ties the belt exactly. No time-based state, no randomness.
   Anything simulated is worked out once, deterministically, and looked up by p.
6. **Flat look, same belt.** Same colours, belt width `t`, stitch rows, edge line, soft shadow.
   The rank bar: red, white border at each end, four white stripes, near the tip of the bar end
   (see `drawPiece` in `impl/before.js`). The bar is part of its strap and never changes strap.
7. **Starts at once.** The first pixels of scroll already move something (the knot easing).
8. **Smooth.** No pops, no holds between stages (one move flows into the next), eased with
   weight: slow in and out, arcs not straight lines, a small settle or sway after a swing, the
   free tails trailing behind what pulls them. See the motion-design skill.
9. Light: about 2 ms a frame or less on this machine, no layout work per frame, under ~45 KB of
   source. Works from 320x568 to 2560x1440, portrait and landscape.

## Getting the story right

Before drawing anything, write the mechanical story as a comment at the top of your file: which
strap is where at each stage, what pulls it, where its length comes from and goes. Facts to hold:

- A BJJ belt goes round the waist twice, so the front shows a band (two layers) with both ends
  tied over it in a flat knot made of two half-knots. Production models this as the band `w1`
  plus two end straps: `P` (plain end) lying on the band from the left, into the knot, out as the
  lower-left tail; `Q` (bar end) from the right, up the front as the upright wrap, out as the
  lower-right tail. Read the comments in `impl/before.js`.
- Untying is tying in reverse: (1) loosen, the wrap opens into a loop and the tails slacken;
  (2) one end is drawn back out through the loop, which undoes the upper half-knot and leaves the
  two straps crossing once; (3) the straps uncross and each hangs free from its own side;
  (4) the belt slackens round the waist and falls; (5) the jacket opens.
- Parity: each half-knot undone swaps which side each tail is on. A strap cannot change sides
  without visibly crossing the other. Decide the path each tail takes and keep it honest; the
  bar must be seen to travel wherever it ends up.
- "Realistic but animated": there are no hands. An end moves as if led by a hand you cannot see,
  and the rest of the strap follows it like a heavy cotton belt (stiff along its length, it
  swings and settles; it does not stretch or wobble like rubber).
- Over and under at each crossing must be drawn, and must be consistent from frame to frame. If
  you split a strap into chunks to draw some above and some below another strap, make the joins
  invisible (butt joins inside overlaps, dash phase carried through with `stroke-dashoffset`,
  identical styling), and only change the stacking order of two pieces while they do not overlap.

Where p goes (the page uses these, so stay close): the scroll hint fades over p 0.015 to 0.055;
the Skip button fades over 0.5 to 0.58; the hero video starts once p passes 0.2; the jacket should
be opening by about p 0.66 and fully open at p 1; the belt should be gone before the jacket has
opened far. A suggested split: untie 0 to about 0.55, drop about 0.52 to 0.74, jacket 0.64 to 1.
The page's scroll length can be made longer at integration if the untie needs more room, so do
not rush the untie to fit; say what scroll length you would give it.

## How to work here: small steps, pictures first

An earlier builder tried to solve the whole animation in its head, thought for twenty-five
minutes at a stretch, and produced nothing. Do not do that. Geometry is found by looking at
pictures, not by deduction.

- Never reason for more than a minute or two without running something. Think a little, change
  the code, shoot a picture, READ it, repeat. Dozens of short loops, not one long plan.
- Always have a working file on disk. Start with `cp impl/before.js impl/<name>.js` (it already
  passes `first-frame`), then change it a piece at a time, running `check.mjs --quick` often.
- Milestones, each reached with code saved and a picture looked at before you think about the next:
  1. your file is a copy of production's and passes `first-frame`;
  2. it reports `strands` for the two end straps in their tied pose, and the straps you will
     animate are drawn from those same points (still identical at p = 0);
  3. the knot loosens into a loop;  4. an end is drawn out through the loop;
  5. the straps uncross and hang free;  6. the belt drops and the jacket opens;
  7. weight, trailing and settle; every screen size; all gates.
- Keep the story comment short (under 30 lines) and correct it as the pictures teach you.
- A helpful trick while building: draw each strap's centreline and a dot every tenth material
  point in a bright colour on top (behind a `?debug` check or a flag you remove), so you can see
  what the material is doing apart from how it is painted.

## The contract

One file, `impl/<name>.js`, a classic script (no imports) that sets:

```js
window.createBelt = function (svg, libs) {
  // libs = { gsap, ScrollTrigger, MotionPathPlugin, CustomEase, MorphSVGPlugin } (GSAP 3.15.1, all free)
  // Build the SVG nodes once here.
  return {
    render(W, H, p) {
      // Draw the moment p (0 = tied, 1 = belt gone and jacket open) for a W x H screen.
      return {
        underX, t, by, kx,   // as production's render() returns (the page places the logo patch with them)
        strands: [           // for the checker: the belt's material, not its drawing
          { id: 'P', pts: [[x, y], ...] },  // a FIXED number of points, each a fixed spot on the
          { id: 'Q', pts: [[x, y], ...] },  // strap, evenly spaced along it, in screen pixels,
        ],                                  // 40 or more per strap, the tip last
      };
    },
  };
};
```

- **Use GSAP for the choreography.** Build one paused `gsap.timeline()` in `createBelt` that tweens
  a plain state object (with labels for the stages, eases chosen on purpose, overlaps), and in
  `render` set `timeline.progress(p)` (or `.time()`), then draw from the state. That keeps render
  a pure function of p and lets the page drive the same timeline from ScrollTrigger with `scrub`
  later. Geometry maths is your own; MotionPathPlugin, CustomEase and the gsap.utils helpers are
  there if they help. Do not use MorphSVG to turn one belt shape into another: that is the "fuse".
- Copy what you need from `impl/before.js` (jacket, knot art, `trace`, `slice`, `drawPiece`,
  the `set` cache). Do not load it at run time. Your file must stand alone.
- `strands` must describe what is drawn: if the checker's points do not move, neither may the belt.
- Skills to read before you start (use the Skill tool; if it is not there, read the SKILL.md files
  under `/root/.claude/plugins/synced/81780617-fdf7-46b2-852f-0d7d09e275c9_e1a05719-a9cc-4425-b023-bfc198dd58d4/`):
  `web-animation-skills:svg-animation`, `web-animation-skills:60fps-animation`,
  `gsap-skills:gsap-core`, `gsap-skills:gsap-timeline`, `gsap-skills:gsap-performance`,
  `motion-design:motion-design` (and its `director/disney-principles.md`).

## Tools

```bash
node shoot.mjs --impl <name> --vp 390x844 --n 48 --sheet --thumb 240          # the whole intro on a phone
node shoot.mjs --impl <name> --vp 390x844 --from 0.1 --to 0.3 --n 48 --sheet --crop 0,230,390,480 --thumb 300   # one stretch, close up
node shoot.mjs --impl <name> --vp 1440x900 --n 40 --sheet --thumb 480 --cols 5
node shoot.mjs --impl <name> --ps 0.2 --scale 2 --out out/<name>-one          # one sharp frame
node check.mjs --impl <name> --quick     # gates without the slow pop search
node check.mjs --impl <name>             # all gates
```

`shoot.mjs` writes frames and `sheet.png` under `out/` (git-ignored); frames carry their p in the
corner. Read the sheets with the Read tool and LOOK at them: the gates catch jumps and pops, not
a belt that moves smoothly in a way no belt would. Keep sheets under about 2000 px on a side so
detail survives (fewer columns, a crop, or a shorter stretch of p).

Rules for anyone working here: edit only your own `impl/<name>.js`; write pictures only under
`out/<name>-...`; do not commit, push, deploy, or touch anything outside `scripts/belt-lab/`; do
not generate anything on Higgsfield or any paid service.
