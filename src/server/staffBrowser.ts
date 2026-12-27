// Which browser a video was sent from. Staff share one password and have no
// names, so an upload that is not posted yet belongs to the browser that sent
// it: only that one is offered it again and may discard it
// (src/server/studentPosts.ts). It is told by a cookie that holds a random id
// and nothing else. Two coaches on one computer are one browser.
import { randomUUID } from 'node:crypto';
import type { AstroCookies } from 'astro';
import { isUuid } from './students';

export const BROWSER_COOKIE = 'mra_staff_browser';

/** The browser that sent this request; null when it has no id yet. */
export function browserOf(cookies: AstroCookies): string | null {
  const id = cookies.get(BROWSER_COOKIE)?.value ?? '';
  return isUuid(id) ? id : null;
}

/** The same, giving it an id when it has none. Asked for with every visit to the posts page, so that a browser in use keeps its id. */
export function knownBrowser(cookies: AstroCookies, secure: boolean): string {
  const id = browserOf(cookies) ?? randomUUID();
  // As strict as the staff sign-in (auth.ts): whoever is signed in sends both, so an id is never made anew by accident.
  cookies.set(BROWSER_COOKIE, id, { httpOnly: true, sameSite: 'strict', secure, path: '/', maxAge: 400 * 24 * 60 * 60 });
  return id;
}
