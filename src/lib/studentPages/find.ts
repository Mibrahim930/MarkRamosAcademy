// The search and the lists over the library and the announcements
// (src/pages/students/[section].astro). A list shows its result as soon as it
// is chosen by touch or with the mouse. With the keyboard each arrow key is a
// change, and a page that reloads under the arrow keys cannot be used: there
// Enter shows the result (or the Search button).
import type { SetUp } from './content';

export const setUpFind: SetUp = (content, signal) => {
  for (const form of content.querySelectorAll<HTMLFormElement>('[data-find]')) {
    // An empty box or "All" has nothing to say in the address. (The library's section is not a choice in here.)
    const fields = [...form.querySelectorAll<HTMLInputElement | HTMLSelectElement>('[name]:not([type="hidden"])')];
    const button = form.querySelector('button');
    form.addEventListener(
      'submit',
      () => {
        button?.setAttribute('aria-busy', 'true');
        for (const field of fields) field.disabled = field.value === '';
      },
      { signal },
    );
    // Back to this page from a result: the fields work again, and say what
    // this page's list shows, not what was chosen before leaving it.
    addEventListener(
      'pageshow',
      () => {
        button?.removeAttribute('aria-busy');
        const shown = new URLSearchParams(location.search);
        for (const field of fields) {
          field.disabled = false;
          field.value = shown.get(field.name) ?? '';
          // An address typed by hand may name something this list does not have.
          if (field instanceof HTMLSelectElement && field.selectedIndex < 0) field.selectedIndex = 0;
        }
      },
      { signal },
    );
    for (const select of form.querySelectorAll<HTMLSelectElement>('[data-find-now]')) {
      let byKeyboard = false;
      select.addEventListener('pointerdown', () => (byKeyboard = false), { signal });
      select.addEventListener(
        'keydown',
        (event) => {
          byKeyboard = true;
          if (event.key === 'Enter') form.requestSubmit();
        },
        { signal },
      );
      select.addEventListener('change', () => !byKeyboard && form.requestSubmit(), { signal });
    }
  }
};
