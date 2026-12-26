// The "Show" button in a password field (PasswordField.astro).
import type { SetUp } from './content';

export const setUpPassword: SetUp = (content, signal) => {
  for (const box of content.querySelectorAll<HTMLElement>('[data-password]')) {
    const input = box.querySelector('input');
    const button = box.querySelector<HTMLButtonElement>('[data-password-toggle]');
    const word = box.querySelector<HTMLElement>('[data-password-word]');
    if (!input || !button || !word) continue;
    const show = (visible: boolean) => {
      input.type = visible ? 'text' : 'password';
      word.textContent = visible ? 'Hide' : 'Show';
    };
    button.hidden = false;
    button.addEventListener('click', () => show(input.type === 'password'), { signal });
    // Sent as a password field, so the browser offers to save it and never
    // keeps it among the things typed into ordinary fields. Coming back with
    // the Back button finds it hidden too.
    input.form?.addEventListener('submit', () => show(false), { signal });
  }
  // The form's button steps back while the answer is on its way, and is itself
  // again when the page is shown once more (the Back button).
  const form = content.querySelector('[data-password]')?.closest('form');
  const button = form?.querySelector('[type="submit"]');
  if (!form || !button) return;
  form.addEventListener('submit', () => button.setAttribute('aria-busy', 'true'), { signal });
  addEventListener('pageshow', () => button.removeAttribute('aria-busy'), { signal });
};
