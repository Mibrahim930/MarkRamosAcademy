# Belt intro: the Higgsfield trial (paused 2026-12-10)

**Status: paused by the user. Do not generate anything on Higgsfield, and do not spend credits,
until the user says to pick this up again.** His words: "what you generated isn't good, the
belt just fuses open and doesn't actually untie. Save it and don't generate anything else, we
will revisit this."

None of the trial's code is on `main` or on the live preview (`web`); on `main` there is only this note. Paths below are on the branch `claude/hopeful-shannon-5wfuuf`. The production intro,
`src/components/BeltIntro.astro`, was never touched.

## What the user asked for

To see how much better the belt-untying intro could be if the belt were made with Higgsfield,
with a video of the result before anything is deployed.

## Where it is saved

- Branch `claude/hopeful-shannon-5wfuuf` (not merged).
- `src/components/BeltIntroFilm.astro`: a copy of `BeltIntro.astro` that plays the belt from
  transparent frames once they have loaded (search it for "Film"). Chosen in
  `src/pages/index.astro` by `/?intro=film` or `BELT_INTRO_STYLE=film` (`config.beltIntroStyle`).
  Without the switch the home page is exactly as before.
- `public/belt-film/p/`: 120 portrait frames (810x1440, 4.5 MB) cut from the guided take.
  There are no landscape frames, so wide screens show the drawn belt.
- `scripts/belt-film/extract.py`: cuts the belt out of a clip (the clip's last frames, the
  jacket alone, are the clean plate).
- `scripts/belt-film/source/`: the exact start and end frames rendered from the drawing
  (portrait and landscape), the three in-between stills, the sheet they were cut from, and the
  guided take (`guided-take.mp4`).
- To look at it: https://web-interactive-production.up.railway.app/?intro=film on a phone held
  upright (the spare Railway service `web-interactive`, pinned to commit `30e8ceb` of this
  branch; no database or chat key there). Locally: build, then
  `SITE_VARIANT=interactive node dist/server/entry.mjs` and open `/?intro=film`.

## What was tried, in order

1. **Words only, start and end frame fixed** (13 clips, 553 credits). Five models, then eight
   prompt variants. Every model kept the flat look well. None untied the knot: the belt slid off
   still tied, or the knot melted into a fold, or the belt broke into pieces. Seedance 2.5 in
   `omni_reference` mode ignored the start frame and redrew the whole jacket. The user objected
   to the number of clips and the credits: this should have been two or three cheap clips first.
2. **Guided by stills** (67 credits). One GPT Image 2.6 sheet (3.25 credits) of three stages
   drawn together so the belt is the same in each: knot loosened into a loop, one end pulled out
   leaving a single crossing, both ends hanging free. The belt was lifted out of each and put on
   the exact drawn jacket. Then one FLUX 3 Video clip (64 credits, 8 s, 1080p) with the drawn
   first frame as `start_image`, the three stills as ordered `image_references`, and the jacket
   alone as `end_image`. It passes through every stage and the belt stays in one piece.
   **The user's verdict: still not good. Between the stills the belt morphs ("fuses open")
   rather than being untied.** The stills are checkpoints; the model blends from one to the
   next and does not move the strap through the knot.

Total spent: about 620 credits (2,756 to 2,136).

Higgsfield job ids, in the user's library: round one `6203831b` (Seedance), `1ab91030` (FLUX),
`8463bd27` (MiniMax H3), `8971f4ce` (Cinema Studio 3.0), `f1b999b5` (MAGI-2); round two
`3c688afb`, `8cf5f109`, `53615677`, `227dd19b`, `a52c9518`, `64d79e3d` (MiniMax H3),
`c98a9240`, `b2ca467c` (Cinema Studio 3.0); stills sheet `8136b656`; guided take `ec2d4ecd`.

## If this is picked up again

- Ask before every generation and say the cost first. Start with the cheapest thing that can
  answer the question.
- The open problem is the motion between stages, not the stages. Ideas not tried: many more
  stills, close together, so there is little for the model to invent (stills are under 1 credit
  each); drawing the in-between poses in the SVG itself, which costs nothing; or leaving the
  untying drawn and using a clip only for the fall, which every model did well.
- The owner's rules still apply: the belt intact the whole time, nothing fading or appearing, a
  flat look with realistic movement, the first frame unchanged.

## Known faults in the trial component (from a review on 2026-12-10, none fixed)

- At rest the trial's first frame is not the production first frame: the drawing is laid out at
  a fixed size and scaled to cover the screen. In phone landscape the tails cover the scroll
  hint; in near-square windows the logo patch is cut off. Where an orientation has no frames,
  use production's layout (`W0 = W; H0 = H; sc = 1; offX = offY = 0`).
- The cut-out makes the white stripes of the rank bar transparent, so the bar looks different
  the moment the film takes over from the drawn belt. Fill the inside of the belt in
  `extract.py`.
- Many frames repeat (two moves, then a hold), so the belt judders. Drop near-identical frames
  in `extract.py` before sampling (about 85 would remain).
- Weight: 120 requests and 4.5 MB start at load and hold back the load event and the hero video
  on a slow connection. Start loading later, cancel if the visitor scrolls first, serve from a
  versioned path with long caching (`src/server/policy.mjs` has no rule for `/belt-film/`), and
  crop frames to the belt.
- When the stage is hidden, `measure()` sees a 0x0 box and loads the portrait frames on wide
  screens too. Guard the film block with `if (W && H)`.
- `drawFilm.key` is not reset when the canvas is resized or the film is replaced, which can
  leave the jacket with no belt after a rotation. Rotating mid-film also swaps to the drawn belt
  in a different pose.
- Memory is about 140 MB higher than production after two passes on a simulated phone, and the
  first scroll through hitches in a slowed-down test. Never tried on a real phone.
