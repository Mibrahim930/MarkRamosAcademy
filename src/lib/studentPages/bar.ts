// The glass tab bar (StudentNav.astro): its lens, the mouse, the keyboard, the
// finger, and the tone over the footer. How the lens moves is worked out in
// ../tabLens.ts; when the bar steps aside, in aside.ts.
import { carriedAt, gapAfter, glide, heldAt, leaning, lensAt, onTab, pose, QUICK, still, strayed, tabUnder, trip, type Frames, type Lens, type Spot } from '../tabLens';
import { low } from './aside';
import { AGAIN_MS } from './rules';

/** Two taps no further apart than this are one, as on the phone itself. */
const DOUBLE = 500;

export interface Bar {
  /** Asked when a tab is opened; true if the page comes in place, false if the browser is to open it. */
  opens(ask: (link: HTMLAnchorElement, tab: number) => boolean): void;
  /** Its page is there, in place: the bar is now that page's. */
  arrived(tab: number): void;
  /** Not leaving after all: the lens goes back to the open page. */
  stay(): void;
  /** On the way to this address by another way than a tab: Back or Forward. */
  going(path: string): void;
}

/** Once for as long as the document lives: the bar stays when the content under it changes. */
export function setUpBar(nav: HTMLElement): Bar | undefined {
  const bar = nav.querySelector<HTMLElement>('[data-student-tabs]');
  const lens = bar?.querySelector<HTMLElement>('[data-tab-lens]');
  if (!bar || !lens) return;
  const tabs = [...bar.querySelectorAll<HTMLAnchorElement>('.sn-tab')];
  /** The open page's tab; -1 on a page that is not in the row. */
  let home = tabs.findIndex((tab) => tab.hasAttribute('aria-current'));
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  /** A finger's screen: the lens is only moved and scaled, never given another size. */
  const touch = matchMedia('(hover: none)').matches;
  const draw = touch ? glide : pose;
  /** Its style where it comes to rest. */
  const rest = ([left, right]: Spot) => Object.assign(lens.style, touch ? { transform: `translateX(${left * 100}%)` } : pose(still([left, right]), tabs.length));

  /* ---- Where the lens is and where it is going -------------------------- */
  let from: Lens = still(onTab(Math.max(home, 0)));
  let to: Spot = onTab(Math.max(home, 0));
  let since = performance.now();
  let playing: Animation | undefined;
  /** The trip it is on, or was on last: what the next page needs to carry on with it. */
  let last: { frames: Frames; ms: number; at: number } | undefined;
  const now = (): Lens => lensAt(from, to, (performance.now() - since) / 1000, false, touch ? QUICK : 1);

  /** The tab whose word is bright, and whether there is a lens to see at all. */
  let lit: number | undefined;
  const light = (tab: number) => {
    if (tab === lit) return;
    lit = tab;
    bar.toggleAttribute('data-led', true);
    tabs.forEach((el, i) => el.toggleAttribute('data-lit', i === tab));
    lens.classList.toggle('is-away', tab < 0);
  };
  /** Sends the lens to a tab, or part of the way (leaning), from wherever it is now. */
  const send = (tab: number, spot: Spot = onTab(Math.max(tab, 0))) => {
    // On its way there already: a press has sent it, and now comes the click.
    if (last && !lens.classList.contains('is-away') && tabs[tab]?.hasAttribute('data-lit') && spot[0] === to[0] && spot[1] === to[1]) return;
    from = lens.classList.contains('is-away') || calm.matches ? still(spot) : now();
    light(tab);
    to = spot;
    since = performance.now();
    last = { ...trip(from, to, tabs.length, draw), at: Date.now() };
    playing?.cancel();
    rest(to);
    playing = calm.matches || last.ms < 20 ? undefined : lens.animate(last.frames, last.ms);
  };
  const goHome = () => send(home);

  /** Tells the next page of the student area where the lens is. */
  const leaveWord = (tab: number) => {
    try {
      sessionStorage.setItem('sa-lens-trip', JSON.stringify({ path: location.pathname, tabs: tabs.length, tab, from, to, ...last }));
    } catch {
      // No storage: the next page simply starts with the lens in its place.
    }
  };
  /** What the page before said about the lens. */
  const wordLeft = () => {
    try {
      const word = JSON.parse(sessionStorage.getItem('sa-lens-trip') ?? 'null') as { tabs: number; tab: number; at: number; from: Lens; to: Spot; frames: Frames; ms: number } | null;
      return word?.tabs === tabs.length ? word : null;
    } catch {
      return null; // Nothing to carry on with.
    }
  };
  /** Carries on from where the page before had the lens. */
  const arrive = () => {
    const word = wordLeft();
    if (!word) return;
    [from, to] = [word.from, word.to];
    since = performance.now() - (Date.now() - word.at);
    last = { frames: word.frames, ms: word.ms, at: word.at };
  };

  /** The tab opened last, and when: a second tap on it is the same tap, also if this page has come between the two. */
  const word = wordLeft();
  let opened = word?.tab === home ? { tab: home, at: word.at } : { tab: -1, at: -Infinity };

  // The few lines in StudentNav.astro have started it already, if there is a trip to finish.
  const waiting = lens.getAnimations().filter((animation) => !(animation instanceof CSSTransition));
  if (waiting.length > 0) arrive();
  if (waiting.length > 0 && to[0] === home) {
    // It is on its way here: leave it be, a new start could be seen.
    light(home);
    rest(to);
    playing = waiting[0];
  } else {
    last = undefined;
    goHome();
    waiting.forEach((animation) => animation.cancel());
  }
  leaveWord(home);

  /* ---- On the way to another page --------------------------------------- */
  let leaving = false;
  let giveUp = 0;
  let inPlace: Parameters<Bar['opens']>[0] | undefined;
  const stay = () => {
    clearTimeout(giveUp);
    leaving = false;
    goHome();
    leaveWord(home);
  };
  bar.addEventListener('click', (event) => {
    const tab = tabs.findIndex((el) => el.contains(event.target as Node));
    if (tab < 0 || event.defaultPrevented) return;
    // Into a new tab or window: this page stays.
    if (event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    // The same tab once more is the same tap, or no news while its page is on the
    // way; but not for ever: what was asked for may be lost.
    if (tab === opened.tab && Date.now() - opened.at < (leaving ? AGAIN_MS : DOUBLE)) {
      event.preventDefault();
      return;
    }
    opened = { tab, at: Date.now() };
    leaving = true;
    send(tab);
    leaveWord(tab);
    // Still here long after (no connection, or stopped): show the truth again.
    clearTimeout(giveUp);
    giveUp = window.setTimeout(stay, 10_000);
    if (inPlace?.(tabs[tab]!, tab)) event.preventDefault();
  });
  // Not leaving after all: the loading was stopped, or there are notes not
  // saved yet, the browser asked and the student stays. Another tab chosen on
  // the way ends the first trip too, but there a new one follows at once.
  const { navigation } = window;
  navigation?.addEventListener('navigateerror', () => {
    if (!leaving) return;
    clearTimeout(giveUp);
    giveUp = window.setTimeout(stay, 50);
  });
  navigation?.addEventListener('navigate', () => {
    if (!leaving) return;
    clearTimeout(giveUp);
    giveUp = window.setTimeout(stay, 10_000);
  });
  // An older browser does not say, so there it is a guess.
  if (!navigation) {
    addEventListener('beforeunload', (event) => {
      if (leaving) setTimeout(() => event.defaultPrevented && stay(), 400);
    });
  }
  // How the bar takes part in the browser's fade to the next page.
  addEventListener('pageswap', ({ viewTransition, activation }) => {
    if (!viewTransition) return;
    // No bar on that page (signing out): it fades with everything else.
    if (/^\/students\/(login|welcome)\//.test(new URL(activation?.entry?.url ?? location.href).pathname)) bar.style.viewTransitionName = 'none';
    // Scrolled out of sight (students.css 9): it comes from under the header, not over it.
    else if (bar.getBoundingClientRect().bottom < 0) nav.setAttribute('data-pinned', '');
  });
  // Back to this page as it was left (the browser kept it).
  addEventListener('pageshow', (event) => {
    if (!event.persisted) return;
    bar.style.viewTransitionName = '';
    nav.removeAttribute('data-pinned');
    clearTimeout(giveUp);
    leaving = false;
    hovered = -1; // the mouse has moved on since
    stale = !touch;
    if (stale) addEventListener('pointermove', awake, { once: true });
    letGo();
    if (!calm.matches && home >= 0) arrive();
    last = undefined;
    goHome();
    leaveWord(home);
  });

  /* ---- Mouse: it leans towards the tab under the pointer ----------------- */
  let hovered = -1;
  const settle = () => {
    if (leaving || held) return;
    const focused = tabs.findIndex((tab) => tab.matches(':focus-visible'));
    if (focused >= 0) send(focused);
    else if (hovered < 0 || calm.matches) goHome();
    else if (home < 0) send(hovered);
    else send(home, leaning(home, hovered));
  };
  /** Back on a page the browser kept: until the mouse moves, it is reported where it was when the page was left. */
  let stale = false;
  const hover = (event: PointerEvent) => {
    if (stale || event.pointerType !== 'mouse' || event.buttons) return;
    const tab = tabs.findIndex((el) => el.contains(event.target as Node));
    if (tab < 0 || tab === hovered) return;
    hovered = tab;
    settle();
  };
  const awake = (event: PointerEvent) => {
    stale = false;
    hover(event);
  };
  if (!touch) {
    bar.addEventListener('pointerover', hover);
    bar.addEventListener('pointerleave', () => {
      if (hovered < 0) return;
      hovered = -1;
      settle();
    });
  }

  /* ---- Keyboard: arrows as well as Tab, and the lens goes along ---------- */
  bar.addEventListener('keydown', (event) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const tab = tabs.indexOf(event.target as HTMLAnchorElement);
    const next = { ArrowLeft: tab - 1, ArrowRight: tab + 1, Home: 0, End: tabs.length - 1 }[event.key];
    if (tab < 0 || next === undefined) return;
    event.preventDefault();
    tabs[next]?.focus({ preventScroll: true });
  });
  bar.addEventListener('focusin', (event) => {
    // While the bar follows the page it is in view already; Base.astro would scroll the page for it.
    if (low.matches || getComputedStyle(nav).position === 'sticky') event.stopPropagation();
    // Not for a tap, which gives focus too, between the press and the click.
    const keys = (event.target as Element).matches(':focus-visible');
    nav.toggleAttribute('data-keys', keys);
    if (keys) settle();
  });
  bar.addEventListener('focusout', (event) => {
    if (bar.contains(event.relatedTarget as Node | null)) return;
    nav.removeAttribute('data-keys');
    settle();
  });

  // What the Tab key comes to is brought clear of the bar by Base.astro. Of a
  // card that is the link on its title; the ring goes round the whole card.
  addEventListener('focusin', ({ target }) => {
    if (!low.matches || !(target instanceof Element) || !target.matches('.stretched-link:focus-visible')) return;
    const card = target.closest('.sa-card, .hm-news-row');
    requestAnimationFrame(() => {
      const box = card?.getBoundingClientRect();
      if (!box) return;
      const under = Math.min(box.bottom + 8 - nav.getBoundingClientRect().top, box.top - 72); // and never up under the header
      if (under > 0) scrollBy({ top: under, behavior: 'instant' });
    });
  });

  /* ---- On a phone it turns dark over the site's black footer -------------- */
  // Told by the browser, not worked out while the page scrolls. While the edge
  // of the footer passes behind the bar the glass is closed: half black, half
  // white behind it, it would look neither. Once there is nothing but black
  // behind it, and a little above, it turns.
  const footer = document.querySelector('body > footer');
  const solid = bar.querySelector<HTMLElement>('.is-solid');
  let dark = false;
  let turning: Animation[] = [];
  /** Another page over the same footer: as it is there, without turning. */
  let lookAgain = () => {};
  /** Part of the turn: the closed glass, and the lens's own, from one strength to another. */
  const fade = (glass: [number, number], skins: string, skin: [number, number]) => {
    turning = [
      solid!.animate({ opacity: glass }, { duration: 100, fill: 'forwards' }),
      lens.querySelector(skins)!.animate({ opacity: skin }, { duration: 100, fill: 'forwards' }),
    ];
    return turning[0]!.finished;
  };
  const turn = async (to: boolean) => {
    if (to === dark) return;
    dark = to;
    const stop = () => turning.forEach((part) => part.cancel());
    stop();
    const now = nav.hasAttribute('data-dark');
    if (now === to) return;
    const smooth = !calm.matches && low.matches && solid;
    if (smooth && to) {
      // As far as the black words can still be read. (The other way round there
      // is no waiting: the page's white may be behind the white words already.)
      try {
        await fade([1, 0.5], '.is-light', [1, 1]);
      } catch {
        return; // turned back on the way
      }
      stop();
    }
    // The words change colour, and the glass steps over the greys on which
    // neither black nor white is readable.
    nav.toggleAttribute('data-dark', to);
    if (smooth) fade(to ? [0.2, 0] : [0.5, 1], to ? '.is-clear' : '.is-light', to ? [0.4, 1] : [0.6, 1]).then(stop, () => {});
  };
  if (footer) {
    // Its place at the foot of the screen, its height, and what the blur brings in from above.
    const BEHIND = 12 + 48 + 24;
    let first = true;
    const simply = (there: boolean) => nav.toggleAttribute('data-dark', (dark = there));
    const watch = (margin: number, tell: (there: boolean) => void) =>
      new IntersectionObserver((entries) => tell(entries.at(-1)!.isIntersecting), { rootMargin: `0px 0px -${margin}px` });
    const watching = [
      watch(1, (there) => nav.toggleAttribute('data-edge', there)),
      watch(BEHIND, (there) => {
        if (first) simply(there);
        else void turn(there);
        first = false;
      }),
    ];
    for (const one of watching) one.observe(footer);
    lookAgain = () => {
      for (const part of turning) part.cancel();
      const top = footer.getBoundingClientRect().top;
      nav.toggleAttribute('data-edge', top < innerHeight - 1);
      simply(top < innerHeight - BEHIND);
      // And the browser says it once more, should it see it otherwise.
      first = true;
      for (const one of watching) {
        one.unobserve(footer);
        one.observe(footer);
      }
    };
  }

  /* ---- Finger (or mouse button): press, slide along, let go on a tab ----- */
  /** Further than this and it is a slide, not a tap. */
  const SLOP = 6;
  /** From here on the lens has been moved and put back, which opens nothing; under it, the finger only rolled. */
  const MOVED = 24;
  /** A page zoomed in very far: the tabs are in rows, with no lens to slide (see the style). */
  const stacked = matchMedia('(width < 244px)');
  let held:
    | { id: number; start: number; pressed: HTMLAnchorElement; x: number; far: number; box: DOMRect; sliding: boolean; frame: number; since: number; gap: number; off: AbortController }
    | undefined;
  /** Until then, or the next press, a click by the browser itself is an echo of one that has been dealt with. */
  let echo = 0;

  const place = (x: number) => {
    const { left, width } = held!.box;
    const edge = 4; // the glass round the row of tabs, as in the style below
    return ((x - left - edge) / (width - 2 * edge)) * tabs.length;
  };
  const letGo = () => {
    if (!held) return;
    cancelAnimationFrame(held.frame);
    held.off.abort();
    held = undefined;
    bar.removeAttribute('data-press');
    bar.removeAttribute('data-slide');
  };
  /** On a touch screen it is under the finger at once: moved once for each move the browser reports, and by itself only while it closes the gap from where it was picked up. */
  const carry = () => {
    if (!held) return;
    cancelAnimationFrame(held.frame);
    const finger = place(held.x);
    const gone = (performance.now() - held.since) / 1000;
    const tab = tabUnder(finger, tabs.length);
    light(tab);
    const spot = calm.matches ? onTab(tab) : carriedAt(finger, held.gap, gone, tabs.length);
    // It keeps the finger's speed, so that let go it swings on into its place.
    const before = from;
    const time = performance.now();
    const pace = calm.matches || held.since === since ? 0 : (spot[0] - before.left.x) / Math.max((time - since) / 1000, 0.008);
    const v = Math.min(Math.max(pace, -12), 12);
    from = { left: { x: spot[0], v }, right: { x: spot[1], v } };
    to = spot;
    since = time;
    lens.style.transform = draw(still(spot), tabs.length).transform;
    if (gapAfter(held.gap, gone) !== 0) held.frame = requestAnimationFrame(carry);
  };
  /** With a mouse: one frame of following it. */
  const follow = () => {
    if (!held) return;
    const time = performance.now();
    const spot = heldAt(place(held.x), tabs.length);
    const tab = tabUnder(place(held.x), tabs.length);
    light(tab);
    if (calm.matches) {
      from = still(onTab(tab));
    } else {
      from = lensAt(from, spot, Math.min((time - since) / 1000, 0.05), true);
    }
    to = [from.left.x, from.right.x];
    since = time;
    Object.assign(lens.style, pose(from, tabs.length));
    held.frame = requestAnimationFrame(follow);
  };

  bar.addEventListener('pointerdown', (event) => {
    echo = 0;
    if (event.button || !event.isPrimary || leaving) return;
    const tab = tabs.findIndex((el) => el.contains(event.target as Node));
    if (tab < 0) return;
    const box = bar.getBoundingClientRect(); // before anything is changed
    letGo();
    held = { id: event.pointerId, start: event.clientX, pressed: tabs[tab]!, x: event.clientX, far: 0, box, sliding: false, frame: 0, since: 0, gap: 0, off: new AbortController() };
    // On the window, so that a mouse may leave the bar while it holds the lens; and only while it does.
    const { signal } = held.off;
    addEventListener('pointermove', moved, { signal });
    addEventListener('pointerup', released, { signal });
    addEventListener('pointercancel', cancelled, { signal });
    bar.toggleAttribute('data-press', true);
    // It sets off as the finger lands; the page it opens is a moment behind.
    if (!event.ctrlKey && !event.metaKey && !event.shiftKey) send(tab);
  });
  const moved = (event: PointerEvent) => {
    if (held?.id !== event.pointerId) return;
    // The button was let go where the page could not see it.
    if (event.pointerType === 'mouse' && !event.buttons) {
      letGo();
      settle();
      return;
    }
    if (stacked.matches) return;
    held.far = Math.max(held.far, Math.abs(event.clientX - held.start));
    held.x = event.clientX;
    if (held.sliding) {
      if (touch) carry();
      return;
    }
    if (held.far < SLOP) return;
    held.sliding = true;
    bar.toggleAttribute('data-slide', true);
    from = now();
    since = performance.now();
    if (touch) {
      const [left, right] = heldAt(place(held.x), tabs.length);
      held.gap = (from.left.x + from.right.x - left - right) / 2;
      held.since = since;
      carry();
      playing?.cancel();
    } else {
      playing?.cancel();
      held.frame = requestAnimationFrame(follow);
    }
  };
  const released = (event: PointerEvent) => {
    if (held?.id !== event.pointerId) return;
    const { sliding, box, pressed, far } = held;
    const tab = tabUnder(place(event.clientX), tabs.length);
    const stray = strayed(event.clientX, event.clientY, box);
    const byTouch = event.pointerType !== 'mouse';
    letGo();
    if (byTouch || stray) hovered = -1;
    const plain = !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey;
    if (!sliding && !(byTouch && plain && tabs[tab] === pressed && !stray)) {
      // A tap. The click that follows opens the page, unless the finger left the tab.
      setTimeout(settle, 120);
      return;
    }
    // A finger's tap opens it here and now: an iPhone gives the click itself only
    // 32 ms later at the least, once it has seen that the tap showed nothing new.
    echo = performance.now() + 600;
    if (stray || (tab === home && far > MOVED)) goHome();
    else tabs[tab]!.click();
  };
  const cancelled = (event: PointerEvent) => {
    if (held?.id !== event.pointerId) return;
    letGo();
    settle();
  };
  nav.addEventListener(
    'click',
    (event) => {
      if (!event.isTrusted || performance.now() > echo) return;
      event.preventDefault();
      event.stopPropagation();
    },
    true,
  );
  // A link can be dragged and a long press opens its menu: here both would
  // take the lens out of the hand. A right click still has its menu.
  bar.addEventListener('dragstart', (event) => event.preventDefault());
  bar.addEventListener('contextmenu', (event) => {
    if (held && (event as PointerEvent).pointerType !== 'mouse') event.preventDefault();
    else if (held) {
      letGo();
      settle();
    }
  });

  return {
    opens: (ask) => (inPlace = ask),
    stay,
    going(path) {
      const tab = tabs.findIndex((el) => el.pathname === path);
      if (tab < 0) return;
      leaving = true;
      send(tab);
    },
    arrived(tab) {
      clearTimeout(giveUp);
      leaving = false;
      home = tab;
      nav.style.setProperty('--sn-here', String(tab));
      tabs.forEach((el, i) => (i === tab ? el.setAttribute('aria-current', 'page') : el.removeAttribute('aria-current')));
      settle();
      leaveWord(home);
      lookAgain();
    },
  };
}
