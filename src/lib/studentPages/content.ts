// The content of a student page is what stands inside .sa: the band, the strips
// under it and the page itself. Everything a script does for it is set up here
// and cleared up here, so that one content can make way for the next without
// the document being left (swap.ts).
//
// A part gets the area and a signal. Every listener it adds takes the signal;
// whatever else it starts (an observer, a timer, a video) it ends when the
// signal says so. After that nothing of the old content is held on to.
import { setUpFind } from './find';
import { setUpNotes } from './notes';
import { setUpPassword } from './password';
import { setUpSave } from './save';
import { setUpStudy } from './study';
import { setUpSwitches } from './switches';
import { setUpVideo } from './video';
import { setUpWatching } from './watching';

export type SetUp = (content: HTMLElement, signal: AbortSignal) => void;

// (The place in a video is told before the video is let go of, so that part clears up first.)
const PARTS: SetUp[] = [setUpWatching, setUpVideo, setUpStudy, setUpFind, setUpNotes, setUpSave, setUpPassword, setUpSwitches];

let current: AbortController | undefined;

/** Sets up what stands in the area now. `more` is what belongs to the tab bar, where there is one. */
export function setUpContent(area: HTMLElement, more: SetUp[] = []) {
  clearContent();
  current = new AbortController();
  for (const part of [...more, ...PARTS]) part(area, current.signal);
}
export function clearContent() {
  current?.abort();
  current = undefined;
}
