// What runs on the pages of the student area, in one file for all of them.
// Loaded by src/layouts/Student.astro.
import { aside } from './aside';
import { setUpBar } from './bar';
import { setUpContent } from './content';
import { setUpPressed } from './pressed';

const area = document.querySelector<HTMLElement>('.sa');
const nav = area?.querySelector<HTMLElement>(':scope > .sn');
if (area) {
  // These belong to the document, and stay.
  if (nav) setUpBar(nav);
  setUpPressed(area);
  // And this to what it shows now.
  setUpContent(area, nav ? [aside(nav)] : []);
}

// "Your password is saved" on the home page belongs to the visit that saved it:
// a reload, or the page kept on a Home Screen, must not say it again.
if (location.pathname === '/students/' && new URLSearchParams(location.search).has('welcome')) {
  history.replaceState(history.state, '', location.pathname);
}
