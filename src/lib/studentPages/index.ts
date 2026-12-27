// What runs on the pages of the student area, in one file for all of them.
// Loaded by src/layouts/Student.astro.
import { aside } from './aside';
import { setUpBar } from './bar';
import { setUpContent } from './content';
import { forgetEverywhere } from './pages';
import { setUpPlaces } from './places';
import { setUpPressed } from './pressed';
import { setUpSwap } from './swap';

// "Your password is saved" on the home page belongs to the visit that saved it,
// and so does what it says of a set-up link that no longer works: a reload, or the
// page kept on a Home Screen, must not say it again.
if (location.pathname === '/students/' && /[?&](welcome|link)\b/.test(location.search)) {
  history.replaceState(history.state, '', location.pathname);
}

const area = document.querySelector<HTMLElement>('.sa');
const nav = area?.querySelector<HTMLElement>(':scope > .sn');
if (area) {
  // Signed in or out, or as someone else: what other tabs and windows keep may be another student's.
  forgetEverywhere();
  // No tab bar: a page for signing in, where signing out leads too. What this
  // browser tab remembers of the student before goes: the parts they looped, how
  // far down they were on their pages.
  if (!nav) {
    try {
      for (const key of ['sa-loops', 'sa-places', 'sa-lens-trip']) sessionStorage.removeItem(key);
    } catch {
      // No storage, nothing in it.
    }
  }
  // Signing out with notes that were typed and not saved, once the student has said
  // that they may be lost: or Back would put them in the box again, whoever is
  // signed in by then.
  addEventListener('submit', ({ target }) => {
    if (!(target instanceof HTMLFormElement) || !target.action.endsWith('/api/students/logout')) return;
    addEventListener('pagehide', () => area.querySelectorAll<HTMLFormElement>('[data-note-form]').forEach((form) => form.reset()), { once: true });
  });
  // These belong to the document, and stay.
  const bar = nav && setUpBar(nav);
  let swap: ReturnType<typeof setUpSwap> | undefined;
  setUpPressed(area, (link) => swap?.meant(link));
  // And this to what it shows now.
  const more = nav ? [aside(nav)] : [];
  setUpContent(area, more);
  if (nav && bar) swap = setUpSwap(area, nav, bar, more);
  setUpPlaces(swap ?? { to: () => location.reload(), stay: () => {} });
}
