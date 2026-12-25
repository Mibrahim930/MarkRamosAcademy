// Values the middleware hands to the pages (Astro.locals).
declare namespace App {
  interface Locals {
    /** The signed-in student on /students pages; null when staff are looking around. */
    student?: import('./server/students').Student | null;
  }
}
