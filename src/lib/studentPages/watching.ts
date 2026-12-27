// Keeps the student's place in a video, on the server and so on every device:
// what the player tells of a video that is played (PostVideo.astro with
// `data-post`: only for a student, and only a post that is up). When it tells is
// decided by the rules in ../watching.ts; between that it is silent, and a video
// that stands still says nothing.
//
// Other pages show it too (Home's "Continue watching", the tick on a card). They
// are not thrown away each time a place is told, or nothing could be fetched
// ahead while a video plays; but once when it is told for the first time, and
// once when the student goes on from the page: `settle` below.
import { addPlayed, isDue, isFinished, isInVideo, isNews, isPlace, isPlayed, NO_PARTS, watchesOn, type Run, type Told } from '../watching';
import type { SetUp } from './content';
import { bringAlong, changing, forgetEverywhere } from './pages';

/** Tells the server. Gives the answer's status, or 0 when none came. */
type Send = (word: URLSearchParams) => Promise<number>;
/** By itself, also as the page is closed or put aside. */
const send: Send = (word) =>
  fetch('/api/students/progress', { method: 'POST', body: word, keepalive: true }).then(
    ({ status }) => status,
    () => 0,
  );
/** With the request for the next page; by itself after all if that one does not get through. */
const sendAlong: Send = async (word) => ((await bringAlong(String(word))) ? 200 : send(word));

/** The videos on this page: each tells where it is, if there is anything to tell. */
const players = new Set<(how?: Send) => void>();
/** Something was told since the pages that are kept were last thrown away: they do not show it. */
let behind = false;
const forgetBehind = () => {
  if (behind) forgetEverywhere();
  behind = false;
};

/**
 * The student is going on to another page, in place: the request for it brings
 * the place in the video along, so that it shows it. As soon as a finger lands on
 * the link, and again when the page is opened. The page is asked for right after this.
 */
export function settle() {
  for (const tell of players) tell(sendAlong);
  forgetBehind();
}

/** The posts that were seen in this document: opened, or read in the list of announcements. */
const seen = new Set<string>();
/** Home says how many posts are new: that is all a post that is seen changes on another page but its own mark. */
const saysHowMany = (url: string) => new URL(url).pathname === '/students/';

export const setUpWatching: SetUp = (content, signal) => {
  // A list that was fetched before a post on it was seen: its mark goes here.
  for (const card of content.querySelectorAll('.sa-card')) {
    const link = card.querySelector<HTMLAnchorElement>('.stretched-link');
    if (link && seen.has(link.pathname.split('/')[3])) card.querySelector('.sa-new')?.remove();
  }
  // What this page shows for the first time is not new any more: the post it is,
  // or the announcements that are new on it (their marks stay for as long as it is
  // looked at). A page that was fetched ahead was not seen then: the server is told now.
  const page = content.querySelector<HTMLElement>('[data-seen]');
  const { firstTime } = page?.dataset ?? {};
  const ids = page?.dataset.seen!.split(' ').filter((id) => firstTime !== 'tell' || !seen.has(id)) ?? [];
  for (const id of ids) seen.add(id);
  if (firstTime === 'kept') forgetEverywhere(saysHowMany);
  else if (firstTime && ids.length > 0) void changing(send(new URLSearchParams(ids.map((id) => ['post_id', id]))), saysHowMany);

  const videos = [...content.querySelectorAll<HTMLVideoElement>('[data-student-video][data-post]')];
  const followed = videos.map((video) => follow(video, signal));
  if (followed.length === 0) return;
  const mine = followed.map(({ tell }) => tell);
  for (const tell of mine) players.add(tell);
  const tellAll = () => mine.forEach((tell) => tell());
  // A moment named in the notes, before the video goes there (notes.ts).
  content.addEventListener('click', ({ target }) => target instanceof Element && target.closest('[data-note-go]') && followed.forEach(({ look }) => look()), {
    signal,
    capture: true,
  });
  // Put aside, closed, or left for a page the browser loads in full: that one is
  // asked for with the click, before this one goes.
  document.addEventListener('visibilitychange', () => document.hidden && tellAll(), { signal });
  addEventListener('pagehide', tellAll, { signal });
  content.addEventListener('click', ({ target }) => target instanceof Element && target.closest('a[href]') && tellAll(), { signal, capture: true });
  // This content makes way for the next one. (Before the video is let go of, video.ts.)
  signal.addEventListener(
    'abort',
    () => {
      tellAll();
      forgetBehind();
      for (const tell of mine) players.delete(tell);
    },
    { once: true },
  );
};

/** Follows one video. `tell`: its place, now. `look`: the student goes to a moment of it to look something up. */
function follow(video: HTMLVideoElement, signal: AbortSignal): { tell: (how?: Send) => void; look: () => void } {
  const post = video.dataset.post!;
  const file = /[^/]+$/.exec(video.getAttribute('src') ?? '')?.[0] ?? '';
  /** Only the study player has speeds to choose from; elsewhere the one set there stands. */
  const hasSpeeds = video.closest('[data-study-player]') !== null;
  /** The student has played it on this page. Until then there is nothing to tell. */
  let played = false;
  /** What is played since the last jump. */
  let run: Run = { from: 0, to: 0 };
  /** The parts of it that were played here. */
  let parts = NO_PARTS;
  /** The furthest moment that was played since it was last told. */
  let furthest = 0;
  /** Where the student left off, as far as this page knows. */
  let left = video.dataset.left ? Number(video.dataset.left) : null;
  /** They are looking something up, and have not left off there: nothing is told of it, but that they saw it to its end. */
  let looking = video.dataset.look !== undefined;
  let told: Told | undefined;
  /** Told at least once here. (`told` goes when an answer was not a good one.) */
  let toldBefore = false;
  /** What was sent by itself last is not answered yet. */
  let waiting: Promise<void> | undefined;
  /** When it was last told, or began to play. */
  let since = 0;
  let timer = 0;
  /** The server will have none of it: signed out, or the post or its video is gone. */
  let over = false;

  const tell = (how = send) => {
    clearTimeout(timer);
    const { currentTime: at, duration: length } = video;
    if (!played || over || !(length > 0 && length < Infinity)) return;
    if (looking && !isFinished(run, length)) return;
    const place = !looking && isPlace(run, length);
    const now: Told = { at: place ? at : null, speed: place && hasSpeeds ? video.playbackRate : null, parts, furthest };
    // The request for the next page may overtake what is on its way: then it brings the same along.
    if (!isNews(told, now, length) && !(waiting && how === sendAlong)) return;
    told = now;
    left = now.at ?? left;
    furthest = 0;
    since = performance.now();
    if (!toldBefore) forgetEverywhere();
    toldBefore = true;
    behind = true;
    const word = new URLSearchParams({ post_id: post, video_id: file, length: length.toFixed(2), furthest: now.furthest.toFixed(2), parts });
    if (now.at !== null) word.set('at', now.at.toFixed(2));
    if (now.speed !== null) word.set('speed', String(now.speed));
    const answer = how(word).then((status) => {
      if (waiting === answer) waiting = undefined;
      if (status === 200) return;
      if (status === 401 || status === 403 || status === 404) over = true;
      furthest = Math.max(furthest, now.furthest);
      if (told === now) told = undefined; // once more the next time
    });
    if (how === send) waiting = answer;
  };
  /** After a jump or another speed while it stands still: once the student has settled on it. */
  const tellSoon = () => {
    clearTimeout(timer);
    if (played && video.paused) timer = window.setTimeout(tell, 1000);
  };
  /** Adds what was played since the last time. Every jump begins anew (`seeking`), so nothing between is taken for played. */
  const add = () => {
    const at = video.currentTime;
    if (video.seeking || at < run.to) return;
    parts = addPlayed(parts, run.to, at, video.duration);
    run = { from: run.from, to: at };
    if (isPlayed(run) && (isPlace(run, video.duration) || isFinished(run, video.duration))) furthest = Math.max(furthest, at);
    if (looking && watchesOn(run, video.duration, left)) looking = false;
  };
  const look = () => {
    if (played) add();
    tell();
    looking = true;
  };

  const on = (event: string, listener: () => void) => video.addEventListener(event, listener, { signal });
  // There was no such moment in it after all: it plays from its start.
  on('loadedmetadata', () => {
    if (video.dataset.look && !isInVideo(Number(video.dataset.look), video.duration)) looking = false;
  });
  on('play', () => (since = performance.now()));
  on('timeupdate', () => {
    if (video.paused || video.seeking || video.currentTime === 0) return;
    played = true;
    add();
    if (isDue(performance.now() - since, toldBefore)) tell();
  });
  // The end is a pause too.
  for (const event of ['pause', 'ended']) {
    on(event, () => {
      add();
      tell();
    });
  }
  on('seeking', () => (run = { from: video.currentTime, to: video.currentTime }));
  on('seeked', tellSoon);
  on('ratechange', tellSoon);
  signal.addEventListener('abort', () => clearTimeout(timer), { once: true });
  return { tell, look };
}
