// The student's own notes under a post (NoteBox.astro), kept in place. Without
// a script the page reloads with the notes kept. And the moments of the video in
// them ("0:12"): a button puts one in, and each that is there is a button that goes to it.
import { formatTime } from '../studyPlayer';
import { noteTimes, timeToAdd } from '../noteTimes';
import type { SetUp } from './content';
import { changing } from './pages';
import { goTo, honourAsked, isLoaded, studyVideo } from './times';

/** The boxes on this page. */
const boxes = new Set<{ words(): string; kept(): string; given: string | undefined }>();
/** Leaving now would lose what the student has typed: only the browser may ask whether to. */
export const notesUnsaved = () => [...boxes].some((box) => box.words() !== box.kept() && box.words() !== box.given);
const ask = (event: BeforeUnloadEvent) => event.preventDefault();
// Only while there is anything to ask: otherwise the browser leaves without stopping here.
const askBeforeLeaving = () => (notesUnsaved() ? addEventListener : removeEventListener)('beforeunload', ask);
/**
 * The student has said that what is typed by now may be lost, and is not asked
 * about it again on the way out; or (false) is staying after all. The page works
 * on until the next one is there, and what is typed meanwhile counts as ever.
 */
export function giveUpNotes(given: boolean) {
  for (const box of boxes) box.given = given ? box.words() : undefined;
  askBeforeLeaving();
}

export const setUpNotes: SetUp = (content, signal) => {
  honourAsked(content, signal);
  const video = studyVideo(content);
  for (const form of content.querySelectorAll<HTMLFormElement>('[data-note-form]')) {
    if (video) setUpTimes(form, video, signal);
    const button = form.querySelector<HTMLButtonElement>('[type=submit]')!;
    const box = form.querySelector<HTMLTextAreaElement>('textarea')!;
    const status = form.querySelector<HTMLElement>('[data-note-status]')!;
    // What the page came with. The box itself may hold more already: after Back a
    // browser puts in again what was typed and never saved.
    let kept = box.defaultValue;
    let busy = false;
    // For the eye only: what is typed is not kept yet, or is on its way. (Said
    // aloud, it would talk over the typing; leaving the page asks anyway.)
    const now = form.querySelector<HTMLElement>('[data-note-now]')!;
    const showNow = () => {
      askBeforeLeaving();
      now.textContent = busy ? 'Saving' : unsaved() ? 'Not saved yet' : '';
    };
    const unsaved = () => box.value !== kept;
    // Typing again after a save: the line about the last save no longer holds.
    box.addEventListener(
      'input',
      () => {
        if (!busy) status.textContent = '';
        showNow();
      },
      { signal },
    );
    // Leaving with notes that were typed and not saved asks first.
    const mine = { words: () => box.value, kept: () => kept, given: undefined };
    boxes.add(mine);
    signal.addEventListener(
      'abort',
      () => {
        boxes.delete(mine);
        askBeforeLeaving();
      },
      { once: true },
    );
    // Words that are in the box as the page opens, or is shown again.
    showNow();
    addEventListener('pageshow', showNow, { signal });
    form.addEventListener(
      'submit',
      async (event) => {
        event.preventDefault();
        if (busy) return; // a second tap while the first is on its way
        busy = true;
        button.setAttribute('aria-busy', 'true');
        status.textContent = '';
        showNow();
        const sent = box.value;
        let problem = true;
        let message = sent.trim() ? 'Your notes are saved.' : 'Your notes were cleared.';
        try {
          const response = await changing(
            fetch(form.action, {
              method: 'POST',
              headers: { Accept: 'application/json' },
              body: new URLSearchParams({ post_id: form.querySelector<HTMLInputElement>('[name=post_id]')!.value, note: sent }),
            }),
          );
          if (response.status === 401) {
            message = 'You have been signed out. Copy your notes, reload the page and sign in again.';
          } else if (!response.ok) {
            const answer = await response.json().catch(() => null);
            message = answer?.error ?? 'Your notes were not saved. Try again in a minute.';
          } else {
            problem = false;
            kept = sent;
          }
        } catch {
          message = 'Your notes were not saved. Check your connection and try again.';
        }
        status.toggleAttribute('data-problem', problem);
        status.textContent = message;
        button.removeAttribute('aria-busy');
        busy = false;
        showNow();
      },
      { signal },
    );
  }
};

/** The button that adds the video's time to the notes, and the row of buttons for the times that are in them. */
function setUpTimes(form: HTMLFormElement, video: HTMLVideoElement, signal: AbortSignal) {
  const box = form.querySelector<HTMLTextAreaElement>('textarea')!;
  const status = form.querySelector<HTMLElement>('[data-note-status]')!;
  const add = form.querySelector<HTMLButtonElement>('[data-note-add]')!;
  const now = add.querySelector<HTMLElement>('[data-note-add-time]')!;
  const row = form.querySelector<HTMLElement>('[data-note-times]')!;
  const list = row.querySelector('ul')!;

  const showNow = () => {
    // There is a time to add once the video is loaded, and none any more when it cannot be played.
    add.hidden = !isLoaded(video);
    const time = formatTime(video.currentTime);
    if (now.textContent !== time) now.textContent = time;
  };
  let shown = [...list.querySelectorAll<HTMLElement>('[data-note-go]')].map((go) => go.dataset.noteGo).join();
  const showTimes = () => {
    const times = video.error ? [] : noteTimes(box.value, video.duration);
    row.hidden = times.length === 0;
    if (times.join() === shown) return;
    shown = times.join();
    list.replaceChildren(
      ...times.map((time) => {
        const item = document.importNode(form.querySelector<HTMLTemplateElement>('[data-note-time]')!.content, true);
        const go = item.querySelector<HTMLElement>('[data-note-go]')!;
        go.dataset.noteGo = String(time);
        go.setAttribute('aria-label', `Go to ${formatTime(time)}`);
        go.textContent = formatTime(time);
        return item;
      }),
    );
  };
  const showBoth = () => {
    showNow();
    showTimes();
  };
  for (const event of ['loadedmetadata', 'emptied', 'error']) video.addEventListener(event, showBoth, { signal });
  for (const event of ['timeupdate', 'seeking']) video.addEventListener(event, showNow, { signal });
  box.addEventListener('input', showTimes, { signal });
  // After Back a browser puts in again what was typed: only then is it in the box.
  addEventListener('pageshow', showBoth, { signal });
  showBoth();

  list.addEventListener(
    'click',
    ({ target }) => {
      const go = target instanceof Element && target.closest<HTMLElement>('[data-note-go]');
      if (go) goTo(video, Number(go.dataset.noteGo), signal);
    },
    { signal },
  );

  // Before the student has been in the box there is no cursor to speak of: the time goes on a new line at the end.
  let been = document.activeElement === box;
  box.addEventListener('focus', () => (been = true), { once: true, signal });
  add.addEventListener(
    'click',
    () => {
      const end = box.value.trimEnd();
      const at = been ? box.selectionStart : box.value.length;
      const newLine = !been && end !== '' && !box.value.endsWith('\n') ? '\n' : '';
      const words = newLine + timeToAdd(video.currentTime, newLine || box.value.slice(0, at), box.value.slice(at));
      if (box.value.length + words.length > box.maxLength) {
        status.toggleAttribute('data-problem', true);
        status.textContent = 'There is no room for the time. Shorten your notes first.';
        return;
      }
      box.focus({ preventScroll: true });
      // Words that are marked stay: the time goes before them.
      box.setSelectionRange(at, at);
      // As if it was typed: it can be undone, and it counts as not saved.
      if (document.execCommand('insertText', false, words)) return;
      box.setRangeText(words, at, at, 'end');
      box.dispatchEvent(new Event('input', { bubbles: true }));
    },
    { signal },
  );
}
