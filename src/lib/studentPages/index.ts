// What runs on the pages of the student area, in one file for all of them.
// Loaded by src/layouts/Student.astro.
import { aside } from './aside';
import { setUpBar } from './bar';
import { setUpContent } from './content';
import { setUpPlaces } from './places';
import { setUpPressed } from './pressed';
import { setUpSwap } from './swap';

const area = document.querySelector<HTMLElement>('.sa');
const nav = area?.querySelector<HTMLElement>(':scope > .sn');
if (area) {
  // These belong to the document, and stay.
  const bar = nav && setUpBar(nav);
  setUpPressed(area);
  // And this to what it shows now.
  const more = nav ? [aside(nav)] : [];
  setUpContent(area, more);
  if (nav && bar) setUpSwap(area, nav, bar, more);
  setUpPlaces(() => bar?.going(location.pathname));
}

// "Your password is saved" on the home page belongs to the visit that saved it:
// a reload, or the page kept on a Home Screen, must not say it again.
if (location.pathname === '/students/' && new URLSearchParams(location.search).has('welcome')) {
  history.replaceState(history.state, '', location.pathname);
}
