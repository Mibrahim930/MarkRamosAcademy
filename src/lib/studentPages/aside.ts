// On a phone the tab bar steps aside (students.css 9) for two things: an
// on-screen keyboard that is really up, and a video that has been started,
// playing or paused, for as long as the student is with it. Pausing and then
// marking a part is what the study controls are for, and they stand where the
// bar would be. It is back when the page is scrolled on, or the video has ended
// or gone out of sight; but never under a finger, nor within a second of one:
// what was a button must not be a tab a moment later.
import type { SetUp } from './content';

const HANDS = ['touchstart', 'touchend', 'touchcancel', 'pointerdown', 'pointerup'];
const isField = (target: EventTarget | null) => target instanceof Element && target.matches('textarea, input');

export const aside = (nav: HTMLElement): SetUp => (content, signal) => {
  const videos = [...content.querySelectorAll<HTMLVideoElement>('[data-student-video]')];
  const inSight = new Set<HTMLVideoElement>();
  /** A paused video that the page has not been scrolled on from. */
  let paused: HTMLVideoElement | undefined;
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
  const needed = () => keyboard || (paused && inSight.has(paused)) || videos.some((video) => inSight.has(video) && plays(video)) || (answer && isBehind(answer));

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
  /** From here on, scrolling on brings the bar back. */
  const waitForScroll = () => {
    mark = scrollY;
    addEventListener('scroll', scrolled, { passive: true, signal });
  };
  const scrolled = () => {
    if (Math.abs(scrollY - mark) < 16) return;
    removeEventListener('scroll', scrolled);
    gone = performance.now();
    paused = answer = undefined;
    makeRoom();
  };
  const show = (line: Element | null | undefined) => {
    answer = line ?? undefined;
    waitForScroll();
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
    signal.addEventListener('abort', () => sight.disconnect(), { once: true });
    for (const video of videos) {
      sight.observe(video);
      for (const event of ['playing', 'pause', 'ended', 'error', 'enterpictureinpicture', 'leavepictureinpicture']) {
        video.addEventListener(
          event,
          () => {
            gone = performance.now();
            paused = event === 'pause' && !video.ended && !video.error ? video : undefined;
            if (paused) waitForScroll();
            changed();
          },
          { signal },
        );
      }
    }
    addEventListener('pageshow', changed, { signal });
    const line = content.querySelector('[data-study-status]');
    line?.closest('[data-study-controls]')?.addEventListener('click', () => show(line), { signal });
  }
  // What became of the notes stands beside their button.
  const notes = content.querySelector<HTMLFormElement>('[data-note-form]');
  notes?.addEventListener('submit', () => show(notes.lastElementChild), { signal });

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
