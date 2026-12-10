// Pictures of one implementation.
//   node shoot.mjs --impl before --vp 390x844 --n 24 --out out/before-390 --sheet
//   node shoot.mjs --impl mine --vp 390x844 --from 0.1 --to 0.3 --n 40 --sheet     (a close look at one stretch)
//   node shoot.mjs --impl mine --ps 0,0.1,0.25 --out out/x
//   node shoot.mjs --impl mine --video 8 --out out/x      (0 to 1 over 8 seconds, 30 a second, as out/x/video.mp4)
// Options: --bare (the drawing alone), --notag, --cols 8, --thumb 300, --crop x,y,w,h (in screen pixels, for the sheet),
//          --scale 2 (sharper frames).
import { mkdirSync, rmSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { chromium, sharp, startServer, openPage, parseVp, args, LAB } from './lab.mjs';
const a = args();
const impl = a.impl || 'before';
const vp = parseVp(a.vp || '390x844');
const out = path.resolve(LAB, a.out || `out/${impl}-${vp.w}x${vp.h}`);
let ps;
if (a.ps) ps = String(a.ps).split(',').map(Number);
else {
  const n = a.video ? Math.round(Number(a.video) * 30) : Number(a.n || 24), from = Number(a.from || 0), to = Number(a.to || (a.video ? 1 : 0.995));
  ps = Array.from({ length: n }, (_, i) => from + ((to - from) * i) / Math.max(1, n - 1));
}
rmSync(out, { recursive: true, force: true }); mkdirSync(out, { recursive: true });
const server = await startServer();
const browser = await chromium.launch();
const pg = await openPage(browser, server.url, impl, vp.w, vp.h, { bare: !!a.bare, tag: !a.notag && !a.video, scale: Number(a.scale || 1) });
const files = [];
for (let i = 0; i < ps.length; i++) {
  await pg.paint(ps[i]);
  const f = path.join(out, `f${String(i).padStart(4, '0')}.png`);
  await pg.page.screenshot({ path: f });
  files.push(f);
}
if (pg.errors.length) console.log('PAGE ERRORS:', [...new Set(pg.errors)].slice(0, 5));
await pg.close(); await browser.close(); server.close();
if (a.sheet) {
  const cols = Number(a.cols || Math.min(8, ps.length)), tw = Number(a.thumb || 300);
  const crop = a.crop ? String(a.crop).split(',').map(Number) : null;
  const thumbs = [];
  for (const f of files) {
    let im = sharp(f);
    if (crop) im = im.extract({ left: crop[0], top: crop[1], width: crop[2], height: crop[3] });
    thumbs.push(await im.resize({ width: tw }).png().toBuffer({ resolveWithObject: true }));
  }
  const th = thumbs[0].info.height, rows = Math.ceil(thumbs.length / cols), gap = 6;
  await sharp({ create: { width: cols * (tw + gap) + gap, height: rows * (th + gap) + gap, channels: 3, background: '#d33' } })
    .composite(thumbs.map((t, i) => ({ input: t.data, left: gap + (i % cols) * (tw + gap), top: gap + Math.floor(i / cols) * (th + gap) })))
    .png().toFile(path.join(out, 'sheet.png'));
  console.log('sheet:', path.join(out, 'sheet.png'), `(${cols} across, p from ${ps[0].toFixed(3)} to ${ps[ps.length - 1].toFixed(3)}, read left to right, top to bottom)`);
}
if (a.video) {
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', '30', '-i', path.join(out, 'f%04d.png'), '-vf', 'pad=ceil(iw/2)*2:ceil(ih/2)*2', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '18', path.join(out, 'video.mp4')]);
  console.log('video:', path.join(out, 'video.mp4'));
}
console.log(`${files.length} frames in ${out}`);
