// The student's own notes under a post (NoteBox.astro), kept in place. Without
// a script the page reloads with the notes kept.
import type { SetUp } from './content';
import { changing } from './pages';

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
  for (const form of content.querySelectorAll<HTMLFormElement>('[data-note-form]')) {
    const button = form.querySelector<HTMLButtonElement>('button')!;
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
