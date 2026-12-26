// What runs on the pages of the student area, in one file for all of them.
// Loaded by src/layouts/Student.astro.
import { setUpPressed } from './pressed';

const area = document.querySelector<HTMLElement>('.sa');
if (area) setUpPressed(area);
