// Going to a moment of the video: from a time in the student's notes (notes.ts),
// or because the address asks for it (?t=72, from "Your notes" on the Saved page).
import { timeAsked } from '../noteTimes';
import { clampTime } from '../studyPlayer';
import { readdress } from './places';

/** The video of a post's page, with the study controls. */
export const studyVideo = (content: HTMLElement): HTMLVideoElement | null => content.querySelector('[data-study-player] video');

/** Its length is known: the file is there, and plays. */
export const isLoaded = (video: HTMLVideoElement): boolean => video.readyState >= HTMLMediaElement.HAVE_METADATA && !video.error;

/** Where each video is to go as soon as it is loaded. */
const wanted = new WeakMap<HTMLVideoElement, number>();

/** Goes to that moment and plays, also in a video that is not loaded yet, and brings the picture into view. */
export function goTo(video: HTMLVideoElement, time: number, signal: AbortSignal) {
  delete video.dataset.from; // not where the student left off (video.ts)
  // Kept by the browser for when it loads, and set once more then: whatever else would have it start elsewhere came before.
  video.currentTime = clampTime(time, video.duration);
  if (!isLoaded(video)) {
    if (!wanted.has(video)) {
      video.addEventListener(
        'loadedmetadata',
        () => {
          const asked = wanted.get(video)!;
          wanted.delete(video);
          // Past the end (a time of day in a note, say) there is nothing to go to.
          video.currentTime = asked <= video.duration ? asked : 0;
        },
        { once: true, signal },
      );
    }
    wanted.set(video, time);
  }
  // Refused after a page that was loaded in full, by some browsers: then it waits there for Play.
  if (!document.hidden) void video.play().catch(() => {});
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  video.scrollIntoView({ block: 'nearest', behavior: calm ? 'instant' : 'smooth' });
}

/** Once: a reload, or Back to this page later, opens it like any other. */
export function honourAsked(content: HTMLElement, signal: AbortSignal) {
  const time = timeAsked(location.search);
  if (time === null) return;
  const url = new URL(location.href);
  url.searchParams.delete('t');
  readdress(url.href);
  const video = studyVideo(content);
  if (video) goTo(video, time, signal);
}
