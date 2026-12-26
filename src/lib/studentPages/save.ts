// Save on a post's page (SaveButton.astro), done in place. Without a script
// the page reloads with the post saved.
import type { SetUp } from './content';
import { changing } from './pages';

export const setUpSave: SetUp = (content, signal) => {
  for (const form of content.querySelectorAll<HTMLFormElement>('[data-save-form]')) {
    const button = form.querySelector<HTMLButtonElement>('button')!;
    const label = form.querySelector<HTMLElement>('[data-save-label]')!;
    const status = form.querySelector<HTMLElement>('[data-save-status]')!;
    let busy = false;
    form.addEventListener(
      'submit',
      async (event) => {
        event.preventDefault();
        if (busy) return; // a second tap while the first is on its way
        busy = true;
        button.setAttribute('aria-busy', 'true');
        const save = button.value === '1';
        let problem = true;
        let message = save ? 'Kept on your Saved page.' : 'Taken off your Saved page.';
        try {
          const response = await changing(
            fetch(form.action, {
              method: 'POST',
              headers: { Accept: 'application/json' },
              body: new URLSearchParams({ post_id: form.querySelector<HTMLInputElement>('[name=post_id]')!.value, save: button.value }),
            }),
          );
          if (response.status === 401) {
            message = 'You have been signed out. Reload the page and sign in again.';
          } else if (!response.ok) {
            const answer = await response.json().catch(() => null);
            message = answer?.error ?? 'This was not saved. Try again in a minute.';
          } else {
            problem = false;
            button.value = save ? '0' : '1';
            button.setAttribute('aria-pressed', String(save));
            label.textContent = save ? 'Saved' : 'Save';
            form.setAttribute('data-saved-now', '');
          }
        } catch {
          message = 'This was not saved. Check your connection and try again.';
        }
        status.toggleAttribute('data-problem', problem);
        status.textContent = message;
        button.removeAttribute('aria-busy');
        busy = false;
      },
      { signal },
    );
  }
};
