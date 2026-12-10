// A side-by-side video and frame sheet: the current intro on the left, a new one on the right.
//   node compare.mjs --after <name> [--vp 390x844] [--seconds 9] [--out ../../belt-intro-compare]
// The video holds on the tied belt, scrolls down through the whole intro at a steady pace,
// holds, then scrolls back up (re-tying). Both sides are shown the same moment p.
import { mkdirSync, rmSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { chromium, sharp, startServer, openPage, parseVp, args, LAB } from './lab.mjs';
const a = args();
const after = a.after; if (!after) throw new Error('--after name');
const before = a.before || 'before';
const vp = parseVp(a.vp || '390x844');
const secs = Number(a.seconds || 9), fps = 30;
const outBase = path.resolve(LAB, a.out || `../../belt-intro-compare-${after}-${vp.w}x${vp.h}`);
const tmp = path.resolve(LAB, `out/compare-${after}-${vp.w}x${vp.h}`);
rmSync(tmp, { recursive: true, force: true }); mkdirSync(tmp, { recursive: true });
const ps = [];
const down = Math.round(secs * fps), up = Math.round(secs * 0.6 * fps);
for (let i = 0; i < fps; i++) ps.push(0);
for (let i = 0; i <= down; i++) ps.push(i / down);
for (let i = 0; i < fps * 0.7; i++) ps.push(1);
for (let i = 0; i <= up; i++) ps.push(1 - i / up);
for (let i = 0; i < fps; i++) ps.push(0);
const server = await startServer();
const browser = await chromium.launch();
const scale = Number(a.scale || 2);
const L = await openPage(browser, server.url, before, vp.w, vp.h, { scale, label: a.leftLabel || 'BEFORE (CURRENT)' });
const R = await openPage(browser, server.url, after, vp.w, vp.h, { scale, label: a.rightLabel || 'AFTER (NEW)' });
const gap = 12 * scale;
for (let i = 0; i < ps.length; i++) {
  await L.paint(ps[i]); await R.paint(ps[i]);
  const [x, y] = await Promise.all([L.page.screenshot(), R.page.screenshot()]);
  await sharp({ create: { width: vp.w * scale * 2 + gap, height: vp.h * scale, channels: 3, background: '#111' } })
    .composite([{ input: x, left: 0, top: 0 }, { input: y, left: vp.w * scale + gap, top: 0 }]).png({ compressionLevel: 1 }).toFile(path.join(tmp, `f${String(i).padStart(4, '0')}.png`));
}
await L.close(); await R.close(); await browser.close(); server.close();
execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', String(fps), '-i', path.join(tmp, 'f%04d.png'), '-vf', 'scale=trunc(iw/2)*2:trunc(ih/2)*2', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '20', '-movflags', '+faststart', outBase + '.mp4']);
// A sheet of 12 moments on the way down, for a quick look without playing the video.
const picks = Array.from({ length: 12 }, (_, i) => fps + Math.round((down * i) / 11.6));
const tw = 420, thumbs = [];
for (const k of picks) thumbs.push(await sharp(path.join(tmp, `f${String(k).padStart(4, '0')}.png`)).resize({ width: tw }).png().toBuffer({ resolveWithObject: true }));
const th = thumbs[0].info.height, cols = 4, g = 8;
await sharp({ create: { width: cols * (tw + g) + g, height: 3 * (th + g) + g, channels: 3, background: '#fff' } })
  .composite(thumbs.map((t, i) => ({ input: t.data, left: g + (i % cols) * (tw + g), top: g + Math.floor(i / cols) * (th + g) }))).png().toFile(outBase + '.png');
console.log('video:', outBase + '.mp4'); console.log('sheet:', outBase + '.png');
