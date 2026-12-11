// Records the REAL built home page, production's intro (/?intro=1) on the left and the new one
// (/?intro=untie) on the right, as one side-by-side mp4 on a phone-sized screen (390x844 at 2x).
//   npm run build
//   SITE_VARIANT=interactive HOST=127.0.0.1 PORT=4610 node dist/server/entry.mjs &     (no database needed)
//   node scripts/belt-lab/record-page.mjs [--base http://127.0.0.1:4610] [--out belt-intro-page-compare.mp4]
// The film: a hold at the top, a steady scroll down through the intro (10 seconds), a hold, and
// the scroll back up. It is taken frame by frame: the scroll position is set, the drawing is left to
// come to rest, and the picture is taken. So it shows what each page draws at each scroll position;
// it does not show how the drawing eases after a real wheel or finger (check-page.mjs measures that).
// The two intros need not be the same length (the new one is given more scroll): each frame shows
// both the same share of the way through their own, so they start, finish and let the hero go together.
import { spawn } from 'node:child_process';
import path from 'node:path';
import { chromium, sharp, args, ROOT } from './lab.mjs';

const a = args();
const base = String(a.base || 'http://127.0.0.1:4610').replace(/\/$/, '');
const out = path.resolve(String(a.out || path.join(ROOT, 'belt-intro-page-compare.mp4')));
const FPS = 30, W = 390, H = 844, SCALE = 2, GAP = 20, BAR = 96;
const HOLD = 1.2, DOWN = 10, HOLD_END = 1.5, UP = 5; // seconds
const SIDES = [
  { url: '/?intro=1', label: 'BEFORE (CURRENT)' },
  { url: '/?intro=untie', label: 'AFTER (NEW)' },
];
const w = W * SCALE, h = H * SCALE, fullW = w * 2 + GAP, fullH = h + BAR;

const browser = await chromium.launch();
for (const side of SIDES) {
  const ctx = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: SCALE, hasTouch: true, isMobile: true });
  side.page = await ctx.newPage();
  await side.page.goto(base + side.url);
  await side.page.waitForSelector('[data-bxi-stage][data-bxi-drawn]', { state: 'attached', timeout: 20000 });
}
// The label bar is drawn once, by the browser (so no font has to be found for ffmpeg).
const barPage = await browser.newPage({ viewport: { width: fullW, height: BAR } });
await barPage.setContent(`<body style="margin:0;display:flex;gap:${GAP}px;background:#000">${SIDES.map((s) =>
  `<div style="width:${w}px;height:${BAR}px;display:flex;align-items:center;justify-content:center;background:#111;color:#fff;font:700 44px system-ui,sans-serif;letter-spacing:.08em">${s.label}</div>`).join('')}</body>`);
const bar = await barPage.screenshot();
await barPage.close();

// Where the hero lets go (the end of the intro's scroll length), as each page lays it out.
for (const side of SIDES) {
  side.end = await side.page.evaluate(() => {
    const track = document.querySelector('[data-bxi-track]');
    const top = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--bxi-top')) || 0;
    return Math.round(track.getBoundingClientRect().top + scrollY - top + parseFloat(getComputedStyle(track, '::after').height));
  });
}

// Set the scroll position, wait until the intro has stopped changing, take the picture.
async function shot(page, y) {
  await page.evaluate(async (y) => {
    scrollTo({ top: y, behavior: 'instant' });
    const stage = document.querySelector('[data-bxi-stage]');
    const sig = () => stage.innerHTML + stage.getAttribute('style') + stage.hasAttribute('data-bxi-done');
    let last = sig();
    for (let i = 0, same = 0; i < 150 && same < 4; i++) {
      await new Promise((ok) => requestAnimationFrame(ok));
      const now = sig();
      same = now === last ? same + 1 : 0;
      last = now;
    }
  }, y);
  return page.screenshot({ type: 'jpeg', quality: 95 });
}

const ffmpeg = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${fullW}x${fullH}`, '-framerate', String(FPS), '-i', '-',
  '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '23', '-movflags', '+faststart', out], { stdio: ['pipe', 'inherit', 'inherit'] });
const finished = new Promise((ok, fail) => ffmpeg.on('close', (code) => (code ? fail(new Error('ffmpeg exit ' + code)) : ok())));

// k: how far through the intro's scroll length, 0 to 1.
async function frame(k, repeat = 1) {
  const [left, right] = await Promise.all(SIDES.map((s) => shot(s.page, Math.round(s.end * k))));
  const picture = await sharp({ create: { width: fullW, height: fullH, channels: 4, background: '#000' } })
    .composite([{ input: bar, left: 0, top: 0 }, { input: left, left: 0, top: BAR }, { input: right, left: w + GAP, top: BAR }])
    .raw().toBuffer();
  for (let i = 0; i < repeat; i++) if (!ffmpeg.stdin.write(picture)) await new Promise((ok) => ffmpeg.stdin.once('drain', ok));
}

await frame(0, Math.round(HOLD * FPS));
for (let i = 1, n = DOWN * FPS; i <= n; i++) await frame(i / n, i === n ? Math.round(HOLD_END * FPS) : 1);
for (let i = 1, n = UP * FPS; i <= n; i++) await frame(1 - i / n, i === n ? Math.round(HOLD * FPS) : 1);
ffmpeg.stdin.end();
await finished;
await browser.close();
console.log(out);
