// On a phone the tab bar steps aside (students.css 9) for an on-screen keyboard
// that is really up, for a video that plays in view, and, once a video has been
// started, for as long as the player or its study controls stand where the bar
// would be: pausing (or letting it end) and then marking a part is what they are
// for. It goes by where things are, not by what the video did last. It comes
// back when none of it is so any more, but never under a finger, nor within a
// second of one: what was a button must not be a tab a moment later.
import type { SetUp } from './content';

/** The bar floats at the foot of a phone's screen (the same query as in the styles). */
export const low = matchMedia('screen and (width >= 244px) and (width < 48rem) and (height >= 26rem)');
/** As near the bar as this is where the bar is, for a finger. */
const NEAR = 8;
const HANDS = ['touchstart', 'touchend', 'touchcancel', 'pointerdown', 'pointerup'];
const isField = (target: EventTarget | null) => target instanceof Element && target.matches('textarea, input');

export const aside = (nav: HTMLElement): SetUp => (content, signal) => {
  const videos = [...content.querySelectorAll<HTMLVideoElement>('[data-student-video]')];
  const inSight = new Set<HTMLVideoElement>();
  /** A video or the study controls have been used: from here on they keep their place. */
  let started = false;
  /** Those that stand where the bar would be. */
  const inPlace = new Set<Element>();
  /** The line that answers what was pressed last, for as long as the page has not been scrolled on from it. */
  let answer: Element | undefined;
  /** How far down the page was then. */
  let mark = 0;
  let keyboard = false;
  const plays = (video: HTMLVideoElement) => !video.paused && !video.ended && !video.error && document.pictureInPictureElement !== video;
  const isBehind = (el: Element) => {
    const [line, place] = [el, nav].map((one) => one.getBoundingClientRect());
    return line!.bottom > place!.top && line!.top < place!.bottom;
  };
  const needed = () => keyboard || (started && inPlace.size > 0) || videos.some((video) => inSight.has(video) && plays(video)) || (answer && isBehind(answer));

  let away = false;
  let down = false;
  let touched = -Infinity;
  let coming = 0;
  const handled = (event: Event) => {
    down = event.type === 'touchstart' || event.type === 'pointerdown' || ('touches' in event && (event as TouchEvent).touches.length > 0);
    touched = performance.now();
  };
  const makeRoom = () => {
    clearTimeout(coming);
    if (signal.aborted) return;
    const now = performance.now();
    const room = Boolean(needed());
    if (room === away) return;
    // Half a second at the least: a part that repeats stops the video for a moment.
    if (away) {
      const wait = down ? 1000 : Math.max(touched + 1000 - now, gone + 500 - now);
      if (wait > 0) {
        coming = window.setTimeout(makeRoom, wait);
        return;
      }
    }
    away = room;
    nav.toggleAttribute('data-away', away);
    for (const hand of HANDS) (away ? addEventListener : removeEventListener)(hand, handled, { capture: true, passive: true, signal });
  };
  /** When the reason for being away was last there. */
  let gone = -Infinity;
  const changed = () => {
    if (needed()) gone = performance.now();
    makeRoom();
  };
  const scrolled = () => {
    if (Math.abs(scrollY - mark) < 16) return;
    removeEventListener('scroll', scrolled);
    gone = performance.now();
    answer = undefined;
    makeRoom();
  };
  /** From here on, scrolling on brings the bar back. */
  const show = (line: Element) => {
    answer = line;
    mark = scrollY;
    addEventListener('scroll', scrolled, { passive: true, signal });
    changed();
  };
  // With this content goes the reason for being away.
  signal.addEventListener(
    'abort',
    () => {
      clearTimeout(coming);
      nav.removeAttribute('data-away');
    },
    { once: true },
  );

  if (videos.length > 0) {
    const sight = new IntersectionObserver(
      (entries) => {
        for (const { target, intersectionRatio } of entries) inSight[intersectionRatio >= 0.25 ? 'add' : 'delete'](target as HTMLVideoElement);
        changed();
      },
      { threshold: 0.25 },
    );
    const panels = [...content.querySelectorAll('[data-study-controls]')];
    // Told by the browser as well: the screen is cut down to the bar's place.
    let places: IntersectionObserver | undefined;
    const watchPlace = () => {
      places?.disconnect();
      inPlace.clear();
      if (!low.matches) return changed(); // a bar that floats nowhere
      const { top, bottom } = nav.getBoundingClientRect();
      places = new IntersectionObserver(
        (entries) => {
          for (const { target, isIntersecting } of entries) inPlace[isIntersecting ? 'add' : 'delete'](target);
          changed();
        },
        { rootMargin: `${Math.round(NEAR - top)}px 0px ${Math.round(bottom - innerHeight)}px` },
      );
      for (const one of [...videos, ...panels]) places.observe(one);
    };
    const start = () => {
      if (!started) addEventListener('resize', watchPlace, { signal });
      if (!started) watchPlace();
      started = true;
    };
    signal.addEventListener(
      'abort',
      () => {
        sight.disconnect();
        places?.disconnect();
      },
      { once: true },
    );
    for (const video of videos) {
      sight.observe(video);
      for (const event of ['playing', 'pause', 'ended', 'error', 'enterpictureinpicture', 'leavepictureinpicture']) {
        video.addEventListener(
          event,
          () => {
            if (event === 'playing') start();
            changed();
          },
          { signal },
        );
      }
    }
    addEventListener('pageshow', changed, { signal });
    for (const panel of panels) panel.addEventListener('click', start, { signal });
  }
  // What became of the notes stands beside their button.
  const notes = content.querySelector<HTMLFormElement>('[data-note-form]');
  notes?.addEventListener('submit', () => show(notes.lastElementChild!), { signal });

  // The keyboard. On an iPhone, and in Chrome on Android, it covers the foot of
  // the page and leaves the window's size alone: the bar is behind it, and in
  // the way when the page is pushed up from under it. That it is there shows in
  // the visual viewport alone, which it makes shorter by more than a browser's
  // own bars come to. A field that has the focus and no keyboard changes nothing.
  const view = window.visualViewport;
  let full = 0;
  let listening = false;
  const height = () => view!.height * view!.scale;
  const listen = (on: boolean) => {
    if (!view || on === listening) return;
    listening = on;
    full = on ? height() : 0;
    if (on) view.addEventListener('resize', resized, { signal });
    else view.removeEventListener('resize', resized);
  };
  const resized = () => {
    full = Math.max(full, height());
    const up = height() < full - 120;
    if (up !== keyboard) {
      keyboard = up;
      mark = scrollY; // the keyboard moves the page too
      gone = performance.now();
      changed();
    }
    if (!keyboard && !isField(document.activeElement)) listen(false);
  };
  addEventListener('focusin', ({ target }) => isField(target) && listen(true), { signal });
  addEventListener(
    'focusout',
    ({ target, relatedTarget }) => {
      if (!isField(target) || isField(relatedTarget)) return;
      // It goes down now, and says so. Should it not: it is not up without a field.
      setTimeout(() => {
        if (signal.aborted || isField(document.activeElement)) return;
        keyboard = false;
        listen(false);
        changed();
      }, 700);
    },
    { signal },
  );
  if (isField(document.activeElement)) listen(true);
};
