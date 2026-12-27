// A video in the student area (PostVideo.astro).
import { timeAsked } from '../noteTimes';
import { isAtEnd, isInVideo } from '../watching';
import type { SetUp } from './content';
import { readdress } from './places';

/**
 * Where a video is, or will be once its file is here: until play is pressed
 * nothing is loaded, and a place to begin at waits in `data-from`.
 */
export const placeOf = (video: HTMLVideoElement): number => Number(video.dataset.from ?? video.currentTime);
/** Puts a video at a moment, whether its file is here or not. (`goTo` in times.ts also plays it, and shows it.) */
export function putAt(video: HTMLVideoElement, time: number) {
  if (video.readyState === HTMLMediaElement.HAVE_NOTHING) video.dataset.from = String(time);
  else video.currentTime = time;
}
/** Goes to the place that was waiting. */
function begin(video: HTMLVideoElement) {
  const from = Number(video.dataset.from ?? 0);
  // Not past the end of a file that turns out to be shorter.
  if (from > 0 && !isAtEnd({ at: from, length: video.duration })) video.currentTime = from;
  else delete video.dataset.from;
}

const isStudentVideo = (target: EventTarget | null): target is HTMLVideoElement =>
  target instanceof HTMLVideoElement && target.hasAttribute('data-student-video');

// A video that cannot play says so, in the player's place. The player alone
// only goes grey: the post was deleted, the sign-in ran out, the address
// expired in a tab left open, or this phone cannot play the format.
function showProblem(video: HTMLVideoElement) {
  // "Aborted" is the student's own doing (leaving the page), not a fault.
  if (!video.error || video.error.code === MediaError.MEDIA_ERR_ABORTED) return;
  const box = video.closest<HTMLElement>('[data-student-video-box]');
  const problem = box?.querySelector<HTMLElement>('[data-student-video-problem]');
  if (!box || !problem || box.hasAttribute('data-failed')) return;
  if (document.fullscreenElement === video) void document.exitFullscreen().catch(() => {});
  const hadFocus = box.contains(document.activeElement);
  box.setAttribute('data-failed', '');
  problem.textContent =
    'This video cannot be played right now. Reload the page. If it still does not play, tell a coach.';
  if (hadFocus) {
    problem.tabIndex = -1;
    problem.focus();
  }
}

export const setUpVideo: SetUp = (content, signal) => {
  const videos = [...content.querySelectorAll<HTMLVideoElement>('[data-student-video]')];
  if (videos.length === 0) return;
  // The address asks for a moment that this video does not have: as if it asked for none (times.ts, set up after this).
  const asked = timeAsked(location.search);
  if (asked !== null && !isInVideo(asked, videos[0].dataset.length ? Number(videos[0].dataset.length) : undefined)) {
    const url = new URL(location.href);
    url.searchParams.delete('t');
    readdress(url.href);
  }
  // These listen on the whole area, so one copy serves every player on it.
  // Media events do not bubble, but they can be caught on the way down.
  const catching = { capture: true, signal };

  // One video at a time: starting one pauses any other that is playing.
  content.addEventListener(
    'play',
    (event) => {
      if (!isStudentVideo(event.target)) return;
      for (const video of videos) if (video !== event.target) video.pause();
    },
    catching,
  );
  content.addEventListener('error', (event) => isStudentVideo(event.target) && showProblem(event.target), catching);
  // A video without a recorded size (staff's browser could not read it) is
  // given its own shape once the file says what that is.
  content.addEventListener(
    'loadedmetadata',
    (event) => {
      const video = event.target;
      if (!isStudentVideo(video) || video.hasAttribute('data-sized') || !video.videoWidth || !video.videoHeight) return;
      const frame = video.parentElement;
      if (frame?.style.getPropertyValue('--sv-ratio')) {
        frame.style.setProperty('--sv-ratio', `${video.videoWidth} / ${video.videoHeight}`);
      }
    },
    catching,
  );

  // It opens where the student left off (`data-from`) as soon as there is something
  // to go to. A jump, this one or the student's own, is the end of that. Some
  // phones do not take a jump so early: then once more as it begins to play.
  const waits = (event: Event): HTMLVideoElement | undefined =>
    isStudentVideo(event.target) && event.target.dataset.from !== undefined ? event.target : undefined;
  content.addEventListener('loadedmetadata', (event) => {
    const video = waits(event);
    if (video) begin(video);
  }, catching);
  content.addEventListener('seeking', (event) => delete waits(event)?.dataset.from, catching);
  content.addEventListener('playing', (event) => {
    const video = waits(event);
    if (!video) return;
    begin(video);
    delete video.dataset.from;
  }, catching);

  // Until play is pressed: the still (or a dark box) under one large play mark.
  // The browser's own controls come with the first play: until then there is
  // nothing to seek in, and an iPhone would draw a second play mark on top.
  for (const start of content.querySelectorAll<HTMLButtonElement>('[data-student-video-start]')) {
    const video = start.parentElement?.querySelector('video');
    if (!video) continue;
    // Also when something else starts it (the study controls, a media key).
    video.addEventListener(
      'play',
      () => {
        const hadFocus = document.activeElement === start;
        video.controls = true;
        start.hidden = true;
        if (hadFocus) video.focus();
      },
      { once: true, signal },
    );
    // A refused play or a failed load is dealt with by the error message above.
    start.addEventListener('click', () => void video.play().catch(() => {}), { signal });
  }

  // The content goes and the document stays: stop a video that was started, and
  // give back what the browser holds for it (the file, the connection, the decoder).
  signal.addEventListener(
    'abort',
    () => {
      for (const video of videos) {
        if (video.paused && video.readyState === HTMLMediaElement.HAVE_NOTHING && video.networkState !== HTMLMediaElement.NETWORK_LOADING) continue;
        video.pause();
        video.removeAttribute('src');
        video.load();
      }
    },
    { once: true },
  );
};
