// Checks the REAL built home page: the new intro (/?intro=untie) against production (/?intro=1),
// behaviour by behaviour, each measured on both and compared, on a phone (390x844, touch) and a
// desktop (1440x900).
//   npm run build
//   SITE_VARIANT=interactive HOST=127.0.0.1 PORT=4610 node server.mjs &     (no database needed)
//   node scripts/belt-lab/check-page.mjs --base http://127.0.0.1:4610 [--only rest,skip] [--vp 390x844] [--length 150]
// The new intro can be given more scroll than production's (the home page gives it 280 against
// 150). Stops are therefore the same share of each page's own intro, and a state reads "intro 0.45"
// or "past end by 200" instead of a scroll position. --length 150 rewrites the new page's length
// as it is served, so both have the same: needed for the pixel comparison with the stand-in.
// A line starting SAME means both pages gave the same answer; DIFF means they did not (the two
// answers follow); NOTE is a measurement to read, not a pass or fail. Exit code 1 on any DIFF.
//
// "Same picture" is checked by pixels, with the hero video hidden for the screenshot (it plays at its
// own time, so two shots of it never match). That comparison only holds while
// src/lib/belt-untie.js is the stand-in copy of production's drawing: with a new belt, expect DIFF on
// every "pixels that differ" line after the first frame, and read the other lines.
import { chromium, sharp, args } from './lab.mjs';

const a = args();
const base = String(a.base || 'http://127.0.0.1:4610').replace(/\/$/, '');
const only = a.only ? String(a.only).split(',') : null;
const length = a.length ? Number(a.length) : null;
const VPS = [
  { name: 'phone 390x844', w: 390, h: 844, touch: true },
  { name: 'desktop 1440x900', w: 1440, h: 900, touch: false },
].filter((v) => !a.vp || v.name.includes(String(a.vp)));
const URLS = { prod: '/?intro=1', next: '/?intro=untie' };
let diffs = 0, kept = 0;

const sleep = (ms) => new Promise((ok) => setTimeout(ok, ms));
const show = (v) => (typeof v === 'string' ? v : JSON.stringify(v));
function report(vp, name, prod, next, note) {
  const same = show(prod) === show(next);
  if (note) return console.log(`NOTE  [${vp}] ${name}: production ${show(prod)} | new ${show(next)}`);
  if (same) return console.log(`SAME  [${vp}] ${name}: ${show(prod)}`);
  diffs++;
  console.log(`DIFF  [${vp}] ${name}\n        production ${show(prod)}\n        new        ${show(next)}`);
}

// Runs in the page before anything else: counts what the intro tells the hero video, and can
// record every frame (scroll position, whether the curtain is up, a fingerprint of the drawing).
function inPage() {
  window.__ev = { cover: 0, uncover: 0 };
  document.addEventListener('bxi:cover', () => window.__ev.cover++);
  document.addEventListener('bxi:uncover', () => window.__ev.uncover++);
  const hash = (s) => { let h = 5381; for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0; return h; };
  window.__sig = () => {
    const stage = document.querySelector('[data-bxi-stage]');
    if (!stage) return 'none';
    const svg = stage.querySelector('[data-bxi-svg]'), patch = stage.querySelector('[data-bxi-patch]');
    const hint = stage.querySelector('[data-bxi-hint]'), skip = stage.querySelector('[data-bxi-skip]');
    return String(hash(svg.innerHTML + '|' + patch.style.transform + '|' + patch.style.width + '|' + hint.style.opacity + '|' + skip.style.opacity + '|' + skip.style.visibility));
  };
  window.__state = () => {
    const root = document.documentElement, stage = document.querySelector('[data-bxi-stage]');
    const hero = document.querySelector('[data-vxh-root]');
    const up = stage ? getComputedStyle(stage).display !== 'none' : false;
    const at = document.elementFromPoint(innerWidth / 2, innerHeight / 2);
    const track = document.querySelector('[data-bxi-track]'), on = root.classList.contains('bxi-on');
    const top = parseFloat(getComputedStyle(root).getPropertyValue('--bxi-top')) || 0;
    const distance = on && track ? parseFloat(getComputedStyle(track, '::after').height) || 0 : 0;
    const endY = track ? track.getBoundingClientRect().top + scrollY - top + distance : 0;
    const where = !on ? 'y ' + Math.round(scrollY) : scrollY <= endY ? 'intro ' + (scrollY / (endY * 0.88)).toFixed(2) : 'past end by ' + Math.round(scrollY - endY);
    return {
      at: where, on, curtainUp: up,
      drawn: !!stage && stage.hasAttribute('data-bxi-drawn'), done: !!stage && stage.hasAttribute('data-bxi-done'),
      covered: root.hasAttribute('data-bxi-covered'), clicksThrough: !!stage && stage.style.pointerEvents === 'none',
      middleIsCurtain: !!(stage && at && stage.contains(at)), heroTop: hero ? Math.round(hero.getBoundingClientRect().top) : null,
      pageHeightWithoutIntro: Math.round(root.scrollHeight - distance), off: !!(history.state && history.state.bxiOff), focus: document.activeElement ? document.activeElement.id || document.activeElement.tagName : null,
    };
  };
  window.__frames = null;
  window.__record = () => { window.__frames = []; };
  (function loop() {
    requestAnimationFrame(loop);
    if (!window.__frames || !document.body) return;
    const stage = document.querySelector('[data-bxi-stage]');
    window.__frames.push([Math.round(performance.now()), Math.round(scrollY), stage && getComputedStyle(stage).display !== 'none' ? 1 : 0, stage && stage.hasAttribute('data-bxi-drawn') ? window.__sig() : '']);
  })();
  if (sessionStorage.getItem('__rec')) window.__record();
}

async function open(browser, vp, which, opts = {}) {
  const ctx = await browser.newContext({ viewport: { width: vp.w, height: vp.h }, deviceScaleFactor: 1, hasTouch: vp.touch, isMobile: vp.touch, reducedMotion: opts.reduce ? 'reduce' : 'no-preference' });
  const page = await ctx.newPage();
  const log = { errors: [], csp: [], requests: [] };
  page.on('pageerror', (e) => log.errors.push('page error: ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error') log.errors.push('console error: ' + m.text().slice(0, 160)); });
  page.on('request', (r) => {
    const u = r.url().replace(base, '');
    log.requests.push(u);
    if (u.startsWith('/api/csp-report')) {
      try { const b = JSON.parse(r.postData() || '{}')['csp-report'] || {}; log.csp.push((b['effective-directive'] || b['violated-directive'] || '?') + ' ' + (b['blocked-uri'] || '?')); } catch (e) { log.csp.push('unreadable'); }
    }
  });
  await page.addInitScript(inPage);
  if (which === 'next' && length) {
    await page.route((u) => u.pathname === '/', async (route) => {
      const r = await route.fetch();
      await route.fulfill({ response: r, body: (await r.text()).replace(/--bxi-length:\d+/, '--bxi-length:' + length) });
    });
  }
  const url = base + (opts.path || URLS[which]);
  await page.goto(url, { waitUntil: 'load' });
  const P = {
    page, ctx, log, vp, url,
    state: () => page.evaluate('window.__state()'),
    sig: () => page.evaluate('window.__sig()'),
    y: () => page.evaluate('Math.round(scrollY)'),
    // A stop: up to 1 a share of the intro (1 = complete), above 1 that many thousand px past
    // the point where the hero lets go.
    async pos(k) { const end = await P.reach(); return Math.round(k <= 1 ? end * k : end / 0.88 + (k - 1) * 1000); },
    async at(k) { await P.to(await P.pos(k)); },
    // Wait until the drawing has stopped changing.
    async settle(quiet = 350, max = 5000) {
      let last = null, since = Date.now();
      const t0 = Date.now();
      while (Date.now() - t0 < max) {
        const s = await page.evaluate('window.__sig() + "@" + Math.round(scrollY) + (document.documentElement.classList.contains("bxi-on") ? "+" : "-")');
        if (s !== last) { last = s; since = Date.now(); } else if (Date.now() - since >= quiet) return;
        await sleep(40);
      }
    },
    async to(y) { await page.evaluate((v) => window.scrollTo({ top: v, behavior: 'instant' }), y); await P.settle(); },
    // The scroll position at which the intro is complete, as the page itself works it out.
    reach: () => page.evaluate(() => {
      const track = document.querySelector('[data-bxi-track]');
      const top = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--bxi-top')) || 0;
      const distance = parseFloat(getComputedStyle(track, '::after').height);
      return (track.getBoundingClientRect().top + scrollY - top + distance) * 0.88;
    }),
    // A screenshot that depends on the page's markup alone: the hero video hidden, and a full repaint
    // first. (Chromium repaints only what it thinks changed in the SVG, and the same markup can come
    // out a few hundred pixels different depending on what was drawn before; production's page does it too.)
    async shot() {
      await page.evaluate(() => {
        if (!document.getElementById('__novideo')) { const st = document.createElement('style'); st.id = '__novideo'; st.textContent = 'video{visibility:hidden!important}'; document.head.appendChild(st); }
        const s = document.querySelector('[data-bxi-svg]');
        if (s) { s.style.display = 'none'; s.getBoundingClientRect(); s.style.display = ''; }
        // The hero looks different once its video has started, which happens at its own time too.
        const hero = document.querySelector('[data-vxh-root]');
        window.__wasPlaying = !!hero && hero.hasAttribute('data-vxh-playing');
        if (window.__wasPlaying) hero.removeAttribute('data-vxh-playing');
      });
      await sleep(150);
      const png = await page.screenshot({ animations: 'disabled' });
      await page.evaluate(() => {
        const st = document.getElementById('__novideo'); if (st) st.remove();
        const hero = document.querySelector('[data-vxh-root]');
        if (hero && window.__wasPlaying) hero.setAttribute('data-vxh-playing', '');
      });
      return png;
    },
    frames: () => page.evaluate('window.__frames || []'),
    close: () => ctx.close(),
  };
  await P.settle();
  return P;
}

async function pixelsDiffer(x, y) {
  const [p, q] = await Promise.all([x, y].map((b) => sharp(b).ensureAlpha().raw().toBuffer()));
  if (p.length !== q.length) return -1;
  let n = 0;
  for (let i = 0; i < p.length; i += 4) if (p[i] !== q[i] || p[i + 1] !== q[i + 1] || p[i + 2] !== q[i + 2]) n++;
  // --keep <folder>: the two pictures of every comparison that differs, to look at.
  if (n && a.keep) { kept++; await sharp(x).toFile(`${a.keep}/differ-${kept}-a.png`); await sharp(y).toFile(`${a.keep}/differ-${kept}-b.png`); }
  return n;
}

// How a stretch of recorded frames moved: how many different pictures, how long from the first
// change to the last, and the longest run of frames with no change in between.
function motion(frames) {
  let first = -1, last = -1, pictures = new Set(), stall = 0, run = 0;
  for (let i = 1; i < frames.length; i++) {
    const changed = frames[i][3] !== frames[i - 1][3] || frames[i][2] !== frames[i - 1][2];
    pictures.add(frames[i][3] + ':' + frames[i][2]);
    if (changed) { if (first < 0) first = i; last = i; if (first >= 0) stall = Math.max(stall, run); run = 0; } else if (first >= 0) run++;
  }
  return { pictures: pictures.size, movedForMs: first < 0 ? 0 : frames[last][0] - frames[first][0], longestStallFrames: stall, curtainFrames: frames.filter((f) => f[2]).length, frames: frames.length };
}

const scenarios = {
  // At rest the two pages are the same picture, pixel for pixel.
  async rest(browser, vp) {
    const [A, B] = [await open(browser, vp, 'prod'), await open(browser, vp, 'next')];
    report(vp.name, 'state at rest', await A.state(), await B.state());
    report(vp.name, 'pixels that differ at rest', 0, await pixelsDiffer(await A.shot(), await B.shot()));
    await A.close(); await B.close();
  },

  // Down through the intro in steps, then back up: the same picture at every stop, the curtain
  // gone at the end with the hero showing, and back again at the top.
  async steps(browser, vp) {
    const [A, B] = [await open(browser, vp, 'prod'), await open(browser, vp, 'next')];
    const end = await A.reach();
    report(vp.name, 'scroll position where the intro completes', Math.round(end), Math.round(await B.reach()), !length);
    const rest = [await A.sig(), await B.sig()];
    for (const k of [0.01, 0.03, 0.1, 0.2, 0.3, 0.45, 0.55, 0.6, 0.7, 0.85, 0.95, 1.0, 1.2]) {
      await A.at(k); await B.at(k);
      const [sa, sb] = [await A.state(), await B.state()];
      report(vp.name, `down to ${Math.round(k * 100)}%: state`, sa, sb);
      report(vp.name, `down to ${Math.round(k * 100)}%: pixels that differ`, 0, await pixelsDiffer(await A.shot(), await B.shot()));
    }
    for (const k of [0.8, 0.5, 0.25, 0]) {
      await A.at(k); await B.at(k);
      report(vp.name, `back up to ${Math.round(k * 100)}%: state`, await A.state(), await B.state());
      report(vp.name, `back up to ${Math.round(k * 100)}%: pixels that differ`, 0, await pixelsDiffer(await A.shot(), await B.shot()));
    }
    report(vp.name, 'back at the top the drawing is the first frame again', [true, true], [(await A.sig()) === rest[0], (await B.sig()) === rest[1]]);
    report(vp.name, 'video told to wait / to play (events)', await A.page.evaluate('window.__ev'), await B.page.evaluate('window.__ev'));
    report(vp.name, 'errors', A.log.errors, B.log.errors);
    await A.close(); await B.close();
  },

  // A real scroll gesture, both ways: wheel steps on the desktop, a finger flick on the phone.
  async play(browser, vp) {
    const out = {};
    for (const which of ['prod', 'next']) {
      const P = await open(browser, vp, which);
      const end = await P.reach();
      const cdp = await P.ctx.newCDPSession(P.page);
      const gesture = async (dy) => {
        // Finger flicks of about 500px each, as touch events (Input.synthesizeScrollGesture does not
        // move this page in headless Chromium).
        if (vp.touch) {
          const x = vp.w / 2, y0 = dy > 0 ? vp.h - 140 : 150, step = Math.sign(dy) * 550;
          for (let n = 0; n < Math.ceil(Math.abs(dy) / 500); n++) {
            await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y: y0 }] });
            for (let i = 1; i <= 6; i++) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x, y: y0 - (step * i) / 6 }] }); await sleep(20); }
            await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
            await sleep(250);
          }
        } else { await P.page.mouse.move(vp.w / 2, vp.h / 2); for (let i = 0; i < Math.abs(dy) / 100; i++) { await P.page.mouse.wheel(0, Math.sign(dy) * 100); await sleep(70); } }
      };
      await sleep(800); // past ScrollTrigger's first half second, when it does not smooth
      await P.page.evaluate('window.__record()');
      await gesture(Math.ceil((end + 150) / 100) * 100);
      await P.settle();
      const down = motion(await P.frames());
      const afterDown = await P.state();
      await P.page.evaluate('window.__record()');
      await gesture(-Math.ceil((end + 150) / 100) * 100);
      await P.settle();
      const up = motion(await P.frames());
      out[which] = { down, afterDown, up, afterUp: await P.state(), errors: P.log.errors };
      await P.close();
    }
    // A gesture does not land on the same spot twice, and the two intros need not be the same
    // length: what must agree is whether the curtain is there.
    const seen = (s) => ({ on: s.on, curtainUp: s.curtainUp, done: s.done, covered: s.covered });
    report(vp.name, 'after scrolling down by gesture', seen(out.prod.afterDown), seen(out.next.afterDown));
    report(vp.name, 'after scrolling back up by gesture', seen(out.prod.afterUp), seen(out.next.afterUp));
    report(vp.name, 'where the gestures ended', [out.prod.afterDown.at, out.prod.afterUp.at], [out.next.afterDown.at, out.next.afterUp.at], true);
    report(vp.name, 'motion on the way down', out.prod.down, out.next.down, true);
    report(vp.name, 'motion on the way up', out.prod.up, out.next.up, true);
    report(vp.name, 'errors during the gesture', out.prod.errors, out.next.errors);
  },

  async skip(browser, vp) {
    const out = {};
    for (const which of ['prod', 'next']) {
      const P = await open(browser, vp, which);
      const end = await P.reach();
      await P.page.evaluate('window.__record()');
      if (vp.touch) await P.page.tap('[data-bxi-skip]'); else await P.page.click('[data-bxi-skip]');
      await sleep(600); await P.settle(500, 8000);
      const s = await P.state();
      out[which] = { state: s, landedPastEndBy: (await P.y()) - Math.ceil(end), motion: motion(await P.frames()), errors: P.log.errors };
      await P.close();
    }
    report(vp.name, 'after Skip', out.prod.state, out.next.state);
    report(vp.name, 'Skip lands this many px past the end of the intro', out.prod.landedPastEndBy, out.next.landedPastEndBy);
    report(vp.name, 'Skip: motion while it plays out', out.prod.motion, out.next.motion, true);
    report(vp.name, 'Skip: errors', out.prod.errors, out.next.errors);
  },

  // Tab and Escape put the intro away without the page jumping.
  async keys(browser, vp) {
    for (const [key, where] of [['Tab', 0], ['Tab', 0.5], ['Escape', 0.5], ['Tab', 0.95], ['Escape', 1.3]]) {
      const out = {};
      for (const which of ['prod', 'next']) {
        const P = await open(browser, vp, which);
        await P.at(where);
        const before = await P.state();
        await P.page.keyboard.press(key);
        await sleep(300); await P.settle();
        const after = await P.state();
        out[which] = { before: { at: before.at, heroTop: before.heroTop }, after, heroMovedBy: after.heroTop - before.heroTop, pageShorterByMoreThanTheIntro: before.pageHeightWithoutIntro - after.pageHeightWithoutIntro,
          gsapLeft: await P.page.evaluate(() => (window.ScrollTrigger ? { triggers: window.ScrollTrigger.getAll().length, tweens: window.gsap.globalTimeline.getChildren(false, true, true).filter((c) => !c.paused()).length } : null)), errors: P.log.errors };
        if (which === 'next') out.gsapLeft = out[which].gsapLeft;
        delete out[which].gsapLeft;
        await P.close();
      }
      report(vp.name, `${key} at ${Math.round(where * 100)}% of the intro`, out.prod, out.next);
      if (out.gsapLeft) report(vp.name, `${key} at ${Math.round(where * 100)}%: ScrollTriggers and unpaused animations left (new page only; the belt's own paused timeline stays)`, { triggers: 0, tweens: 0 }, where > 1 && key === 'Escape' ? { triggers: 0, tweens: 0 } : out.gsapLeft, where > 1 && key === 'Escape');
    }
    // Put away, the page comes back without the intro on reload.
    const out = {};
    for (const which of ['prod', 'next']) {
      const P = await open(browser, vp, which);
      await P.to(300); await P.page.keyboard.press('Tab'); await sleep(200);
      const y = await P.y();
      await P.page.reload({ waitUntil: 'load' }); await sleep(600);
      const s = await P.state();
      out[which] = { on: s.on, curtainUp: s.curtainUp, scrollKept: (await P.y()) === y, errors: P.log.errors };
      await P.close();
    }
    report(vp.name, 'reload after Tab put the intro away', out.prod, out.next);
  },

  // Links to a section of the page.
  async hash(browser, vp) {
    const tests = {
      'the #reviews link in the hero, clicked once the intro has opened': async (P) => {
        await P.to(Math.round((await P.reach()) + 40));
        const link = P.page.locator('[data-bxi-track] a[href$="#reviews"]').first();
        if (!(await link.count())) return 'no such link';
        await link.click(); await sleep(1800); await P.settle();
      },
      'location.hash = "#reviews" at rest': async (P) => { await P.page.evaluate(() => { location.hash = '#reviews'; }); await sleep(1800); await P.settle(); },
      '"Skip to content" (#main) by keyboard is covered by Tab above; location.hash = "#main" half-way': async (P) => { await P.to(Math.round((await P.reach()) * 0.5)); await P.page.evaluate(() => { location.hash = '#main'; }); await sleep(1200); await P.settle(); },
    };
    for (const [name, run] of Object.entries(tests)) {
      const out = {};
      for (const which of ['prod', 'next']) {
        const P = await open(browser, vp, which);
        const skipped = await run(P);
        const s = await P.state();
        out[which] = skipped || { on: s.on, curtainUp: s.curtainUp, off: s.off, at: s.at, reviewsTop: await P.page.evaluate(() => { const r = document.getElementById('reviews'); return r ? Math.round(r.getBoundingClientRect().top) : null; }), errors: P.log.errors };
        await P.close();
      }
      report(vp.name, name, out.prod, out.next);
    }
    // Arriving on a link to a section: no intro at all. (Production is the plain address here,
    // because ?intro=1 forces the intro on even with a hash.)
    const out = {};
    for (const [which, path] of [['prod', '/#reviews'], ['next', '/?intro=untie#reviews']]) {
      const P = await open(browser, vp, which, { path });
      await sleep(1200);
      const s = await P.state();
      out[which] = { on: s.on, curtainUp: s.curtainUp, reviewsTop: await P.page.evaluate(() => Math.round(document.getElementById('reviews').getBoundingClientRect().top)), gsapFetched: P.log.requests.some((u) => /gsap|ScrollTrigger/.test(u)), errors: P.log.errors };
      await P.close();
    }
    report(vp.name, 'arriving at #reviews', out.prod, out.next);
  },

  // Reload and back/forward with a restored scroll position: shown where it is, not played through.
  async restore(browser, vp) {
    for (const [name, where, how] of [['reload half-way', 0.5, 'reload'], ['reload at 80%', 0.8, 'reload'], ['reload far down the page', 6, 'reload'], ['back from another page, half-way', 0.5, 'back'], ['back from another page, far down', 6, 'back']]) {
      const out = {};
      for (const which of ['prod', 'next']) {
        const P = await open(browser, vp, which);
        const y = await P.pos(where);
        await P.to(y); await sleep(300);
        const before = await P.shot();
        await P.page.evaluate(() => sessionStorage.setItem('__rec', '1'));
        if (how === 'reload') await P.page.reload({ waitUntil: 'load' });
        else { await P.page.goto(base + '/schedule/', { waitUntil: 'load' }); await sleep(300); await P.page.goBack({ waitUntil: 'load' }); }
        await sleep(2200); await P.settle();
        const s = await P.state();
        const m = motion(await P.frames());
        out[which] = { state: s, scrollRestored: Math.abs((await P.y()) - y) <= 1, pixelsChangedByIt: await pixelsDiffer(before, await P.shot()), differentPicturesShown: m.pictures, framesWithCurtainUp: m.curtainFrames > 0 ? (m.curtainFrames === m.frames ? 'all' : 'some') : 'none', errors: P.log.errors };
        out[which + 'Raw'] = m;
        await P.close();
      }
      report(vp.name, name, out.prod, out.next);
      report(vp.name, name + ' (frame counts)', out.prodRaw, out.nextRaw, true);
    }
  },

  // A jump far down the page from the top: the curtain goes at once. Then a jump back.
  async far(browser, vp) {
    const out = {};
    for (const which of ['prod', 'next']) {
      const P = await open(browser, vp, which);
      await sleep(800);
      await P.page.evaluate('window.__record()');
      await P.page.evaluate((y) => window.scrollTo({ top: y, behavior: 'instant' }), await P.pos(7));
      await sleep(900); await P.settle();
      const down = motion(await P.frames());
      const s = await P.state();
      await P.page.evaluate('window.__record()');
      await P.page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
      await sleep(900); await P.settle();
      out[which] = { afterJumpDown: s, picturesOnTheWayDown: down.pictures, afterJumpBack: await P.state(), errors: P.log.errors };
      out[which + 'Up'] = motion(await P.frames());
      await P.close();
    }
    report(vp.name, 'jump far down, then back to the top', out.prod, out.next);
    report(vp.name, 'jump back to the top: how it closes', out.prodUp, out.nextUp, true);
  },

  async reduced(browser, vp) {
    const out = {};
    for (const which of ['prod', 'next']) {
      const P = await open(browser, vp, which, { reduce: true });
      await sleep(500);
      const s = await P.state();
      out[which] = { on: s.on, curtainUp: s.curtainUp, covered: s.covered, pageHeight: s.pageHeightWithoutIntro, gsapFetched: P.log.requests.some((u) => /gsap|ScrollTrigger|belt-untie/.test(u)), errors: P.log.errors };
      await P.close();
    }
    report(vp.name, 'prefers-reduced-motion: no intro', out.prod, out.next);
    const off = {};
    for (const [which, path] of [['prod', '/?intro=0'], ['next', '/?intro=0']]) {
      const P = await open(browser, vp, which, { path });
      const s = await P.state();
      off[which] = { on: s.on, curtainUp: s.curtainUp };
      await P.close();
    }
    report(vp.name, '?intro=0: no intro', off.prod, off.next);
  },

  // Resize and rotation, half-way through and at rest.
  async resize(browser, vp) {
    const [A, B] = [await open(browser, vp, 'prod'), await open(browser, vp, 'next')];
    const sizes = vp.touch ? [[vp.h, vp.w], [vp.w, vp.h], [vp.w, vp.h - 90], [vp.w, vp.h]] : [[1024, 700], [800, 1100], [vp.w, vp.h]];
    const both = async (label) => {
      await A.settle(500); await B.settle(500);
      report(vp.name, label + ': state', await A.state(), await B.state());
      report(vp.name, label + ': pixels that differ', 0, await pixelsDiffer(await A.shot(), await B.shot()));
      report(vp.name, label + ': scroll position where the intro completes', Math.round(await A.reach()), Math.round(await B.reach()), !length);
    };
    for (const [w, h] of sizes) {
      await A.page.setViewportSize({ width: w, height: h }); await B.page.setViewportSize({ width: w, height: h });
      await sleep(500);
      await both(`at rest, screen now ${w}x${h}`);
    }
    const y = '40% of the intro';
    await A.at(0.4); await B.at(0.4);
    for (const [w, h] of sizes) {
      await A.page.setViewportSize({ width: w, height: h }); await B.page.setViewportSize({ width: w, height: h });
      await sleep(500);
      await both(`scrolled to ${y}, screen now ${w}x${h}`);
    }
    await A.to(Math.round((await A.reach()) + 60)); await B.to(Math.round((await B.reach()) + 60));
    await both('then on to the end');
    await A.to(0); await B.to(0);
    await both('and back to the top');
    report(vp.name, 'errors', A.log.errors, B.log.errors);
    await A.close(); await B.close();
  },

  // Console errors, CSP reports, and what the server says about the new files.
  async quiet(browser, vp) {
    const out = {};
    for (const which of ['prod', 'next']) {
      const P = await open(browser, vp, which);
      const end = await P.reach();
      await P.to(Math.round(end * 0.5)); await P.to(Math.round(end + 100)); await P.to(0);
      await sleep(4500); // a "preloaded but not used" warning would come about now
      const kinds = {};
      for (const c of P.log.csp) kinds[c] = (kinds[c] || 0) + 1;
      out[which] = { errors: P.log.errors, cspReports: P.log.csp.length, kinds };
      out[which + 'Files'] = P.log.requests.filter((u) => /^\/_astro\/.*\.js/.test(u)).sort();
      await P.close();
    }
    report(vp.name, 'console errors and CSP reports (the same inline-script reports production already makes)', out.prod, out.next);
    report(vp.name, 'script files fetched', out.prodFiles, out.nextFiles, true);
    for (const f of out.nextFiles.filter((u) => !out.prodFiles.includes(u))) {
      const r = await fetch(base + f);
      report(vp.name, `headers of ${f}`, { status: 200, cache: 'public, max-age=31536000, immutable', type: 'text/javascript; charset=utf-8', nosniff: 'nosniff' }, { status: r.status, cache: r.headers.get('cache-control'), type: r.headers.get('content-type'), nosniff: r.headers.get('x-content-type-options') || '(only set by server.mjs)' });
    }
    const home = await (await fetch(base + '/')).text();
    report(vp.name, 'the plain home page mentions gsap, ScrollTrigger or belt-untie', false, /gsap|ScrollTrigger|belt-untie/.test(home));
  },
};

const browser = await chromium.launch();
for (const vp of VPS) {
  for (const [name, run] of Object.entries(scenarios)) {
    if (only && !only.includes(name)) continue;
    console.log(`\n--- ${name} (${vp.name})`);
    try { await run(browser, vp); } catch (e) { diffs++; console.log(`DIFF  [${vp.name}] ${name} could not run: ${String(e && e.message || e).split('\n')[0]}`); }
  }
}
await browser.close();
console.log(diffs ? `\n${diffs} difference(s).` : '\nNo differences.');
process.exit(diffs ? 1 : 0);
