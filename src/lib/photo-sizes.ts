// `sizes` values for <PhotoSlot>, one per layout, so the browser picks the
// smallest of the 480 / 800 / 1200 px files that is sharp for the box.
// Each value states the width the box is drawn at, measured in Chromium at
// 390, 820, 1024, 1280, 1440 and 1920 px wide windows (the page is capped at
// 1280 px, so 1280 and wider measure the same). When a layout changes,
// re-measure and update the value here rather than at the call site.
export const photoSizes = {
  /** Fallback: full width below lg, about half the page from lg up. */
  default: '(min-width: 1024px) 560px, 100vw',

  /** Home program cards: 3 columns from lg (348 px), 2 from sm; below sm a
   *  row with a 112 px thumbnail. */
  programCard: '(min-width: 1024px) 350px, (min-width: 640px) 50vw, 112px',

  /** /programs/ rows: photo beside text from md (375 px at 820, 541 px from 1280). */
  programRow: '(min-width: 1280px) 545px, (min-width: 768px) 47vw, 100vw',

  /** Program page aside (1.1fr / 0.9fr grid from lg: 412 px at 1024, 470 px from 1280). */
  programAside: '(min-width: 1280px) 470px, (min-width: 1024px) 41vw, 100vw',

  /** The narrow column of a 0.8fr / 1.2fr grid from lg: coach portraits and
   *  the first-class aside (363 px at 1024, 414 px from 1280). */
  narrowColumn: '(min-width: 1280px) 415px, (min-width: 1024px) 36vw, 100vw',

  /** One of two equal columns from md: the home head-coach portrait (about
   *  370 px at 820, 458 px at 1024, 522 px from 1280). */
  halfColumn: '(min-width: 1280px) 525px, (min-width: 768px) 45vw, 100vw',

  /** Home "Inside the academy" strip: 80% of the screen on phones, 360 px from sm. */
  stripTile: '(min-width: 640px) 360px, 80vw',
} as const;

export type PhotoSizes = keyof typeof photoSizes;
