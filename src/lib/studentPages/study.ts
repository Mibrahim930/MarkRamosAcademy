// The study controls under a class video (StudyPlayer.astro): slower speeds,
// five seconds back, and a part that repeats. The sums are in ../studyPlayer.ts.
import {
  backTime,
  formatTime,
  loopReturn,
  loopTimes,
  makeLoop,
  markStart,
  nextSpeed,
  pastLoop,
  statusLine,
  type StudyState,
} from '../studyPlayer';
import type { SetUp } from './content';

export const setUpStudy: SetUp = (content, signal) => {
  for (const root of content.querySelectorAll<HTMLElement>('[data-study-player]')) setUp(root, signal);
};

function setUp(root: HTMLElement, signal: AbortSignal) {
  const video = root.querySelector('video');
  const controls = root.querySelector<HTMLElement>('[data-study-controls]');
  const status = root.querySelector<HTMLElement>('[data-study-status]');
  const startButton = root.querySelector<HTMLButtonElement>('[data-study-start]');
  const endButton = root.querySelector<HTMLButtonElement>('[data-study-end]');
  const stopButton = root.querySelector<HTMLButtonElement>('[data-study-stop]');
  if (!video || !controls || !status || !startButton || !endButton || !stopButton) return;

  const state: StudyState = { speed: null, start: null, loop: null, waiting: false };
  let shownSpeed = video.playbackRate;

  // One line says how things stand, and is announced each time it changes.
  // It is empty until the student has changed something.
  function show(note?: string) {
    status!.textContent = statusLine(state, note);
    for (const button of root.querySelectorAll<HTMLButtonElement>('[data-study-speed]')) {
      button.setAttribute('aria-pressed', String(Number(button.dataset.studySpeed) === video!.playbackRate));
    }
    stopButton!.hidden = !state.loop;
    // The two marks carry their times, the same ones the line below says.
    const [from, to] = state.loop
      ? loopTimes(state.loop).split(' to ')
      : [state.start === null ? '' : formatTime(state.start), ''];
    mark(startButton!, '[data-study-from]', from);
    mark(endButton!, '[data-study-to]', to);
    root.toggleAttribute('data-looping', Boolean(state.loop) && !state.waiting);
    showRun();
  }
  function mark(button: HTMLElement, place: string, time: string) {
    button.querySelector(place)!.textContent = time;
    button.toggleAttribute('data-set', time !== '');
  }
  // How far the repeating part has played, drawn between its two marks.
  const run = root.querySelector<HTMLElement>('[data-study-run]')!;
  function showRun() {
    const { loop } = state;
    const played = loop ? (video!.currentTime - loop.start) / (loop.end - loop.start) : 0;
    run.style.scale = `${Math.min(1, Math.max(0, played))} 1`;
  }

  const play = () => void video.play().catch(() => {});

  for (const button of root.querySelectorAll<HTMLButtonElement>('[data-study-speed]')) {
    button.addEventListener('click', () => {
      const speed = nextSpeed(video.playbackRate, Number(button.dataset.studySpeed));
      shownSpeed = speed;
      state.speed = speed;
      // The default too: a browser goes back to it when it loads the file.
      video.defaultPlaybackRate = speed;
      video.playbackRate = speed;
      show();
    }, { signal });
  }
  // The speed can also be changed from the browser's own menu.
  video.addEventListener('ratechange', () => {
    if (video.playbackRate === shownSpeed) return;
    shownSpeed = video.playbackRate;
    state.speed = shownSpeed;
    show();
  }, { signal });

  root.querySelector('[data-study-back]')?.addEventListener('click', () => {
    const atEnd = video.ended;
    const time = backTime(video.currentTime, state.loop);
    video.currentTime = time;
    state.waiting = pastLoop(time, state.loop);
    // After the end there is nothing left playing to go back in.
    if (atEnd) play();
    show(`Went back to ${formatTime(time)}.`);
  }, { signal });

  startButton.addEventListener('click', () => {
    const marked = markStart(video.currentTime, state.loop, video.duration);
    if (!marked) return show('The start must be at least half a second before the end.');
    Object.assign(state, marked, { waiting: false });
    show();
  }, { signal });

  endButton.addEventListener('click', () => {
    if (state.start === null) return show('Press Start here first, then End here where the part ends.');
    const made = makeLoop(state.start, video.currentTime, video.duration);
    if (!made) return show('The end must be at least half a second after the start.');
    state.loop = made;
    state.waiting = false;
    video.currentTime = made.start;
    play();
    watch();
    show();
  }, { signal });

  stopButton.addEventListener('click', () => {
    Object.assign(state, { start: null, loop: null, waiting: false });
    show('Loop stopped.');
    // The button just pressed is gone: keep a keyboard user in the same place.
    startButton.focus();
  }, { signal });

  function repeat() {
    const back = loopReturn(video!.currentTime, state.loop, state.waiting);
    if (back !== null && !video!.seeking) video!.currentTime = back;
    if (state.loop) showRun();
  }
  // Every move that is not plain playing comes through here first. The loop's
  // own jump back always lands inside the part, so going past the end can
  // only be the student's doing, and the loop waits until they are back.
  video.addEventListener('seeking', () => {
    showRun();
    const waiting = pastLoop(video.currentTime, state.loop);
    if (waiting === state.waiting) return;
    state.waiting = waiting;
    show();
  }, { signal });
  // A video reports its time about four times a second, too coarse for a
  // short part, so a playing loop is checked at every screen refresh.
  let watching = false;
  function watch() {
    if (watching) return;
    watching = true;
    const tick = () => {
      if (!state.loop || video!.paused || signal.aborted) {
        watching = false;
        return;
      }
      repeat();
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }
  video.addEventListener('playing', () => state.loop && watch(), { signal });
  // Where the page is not being drawn (another tab, full screen on a phone).
  video.addEventListener('timeupdate', repeat, { signal });
  // A part that runs to the very end: the video stops there by itself.
  video.addEventListener('ended', () => {
    if (!state.loop || state.waiting) return;
    video.currentTime = state.loop.start;
    play();
  }, { signal });

  // The player has been replaced by a message: nothing left to control.
  video.addEventListener('error', () => {
    if (video.error && video.error.code !== MediaError.MEDIA_ERR_ABORTED) controls.hidden = true;
  }, { signal });

  // iPhones alone have Apple's own full-screen player and not the web's.
  // (iPads before 16.4 have the web's under its older name.)
  const webFullScreen =
    document.fullscreenEnabled || (document as { webkitFullscreenEnabled?: boolean }).webkitFullscreenEnabled;
  const iphone = !webFullScreen && 'webkitEnterFullscreen' in video;
  root.querySelector<HTMLElement>('[data-study-iphone]')!.hidden = !iphone;
}
