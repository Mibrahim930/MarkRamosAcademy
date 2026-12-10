// The gates a new belt has to pass. Prints PASS / FAIL per gate and writes out/check-<impl>.json.
//   node check.mjs --impl mine            (all gates)
//   node check.mjs --impl mine --quick    (skips the slow frame-by-frame pop search)
// Gates:
//   first-frame   p = 0 looks exactly like production at seven screen sizes
//   strands       render() reports the belt's material points; none jumps, and no strap changes length
//   pops          no single small step of scroll changes far more of the picture than the steps around it
//   repeatable    the same p always gives the same picture, whatever was shown before
//   speed         mean time to draw one frame
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { chromium, sharp, startServer, openPage, raw, diffCount, args, LAB } from './lab.mjs';
const a = args();
const impl = a.impl;
if (!impl) throw new Error('--impl name');
const outDir = path.resolve(LAB, 'out'); mkdirSync(outDir, { recursive: true });
const server = await startServer();
const browser = await chromium.launch();
const report = { impl, gates: {} };
const say = (gate, ok, text) => { report.gates[gate] = { ok, text }; console.log(`${ok ? 'PASS' : 'FAIL'}  ${gate}: ${text}`); };
const shot = async (pg) => raw(await pg.page.screenshot());

// 1. First frame
{
  const sizes = [[390, 844], [430, 932], [360, 740], [820, 1180], [1440, 900], [1920, 1080], [844, 390]];
  const rows = []; let ok = true;
  for (const [w, h] of sizes) {
    const A = await openPage(browser, server.url, 'before', w, h, { bare: true });
    const B = await openPage(browser, server.url, impl, w, h, { bare: true });
    await A.paint(0); await B.paint(0);
    const x = await shot(A), y = await shot(B);
    const exact = diffCount(x.data, y.data, 0), seen = diffCount(x.data, y.data, 16);
    if (seen > 0) {
      ok = false;
      const d = Buffer.alloc(x.data.length);
      for (let i = 0; i < d.length; i += 4) { const hit = Math.abs(x.data[i] - y.data[i]) > 16 || Math.abs(x.data[i + 1] - y.data[i + 1]) > 16 || Math.abs(x.data[i + 2] - y.data[i + 2]) > 16; d[i] = hit ? 255 : y.data[i] >> 1; d[i + 1] = hit ? 0 : y.data[i + 1] >> 1; d[i + 2] = hit ? 0 : y.data[i + 2] >> 1; d[i + 3] = 255; }
      await sharp(d, { raw: { width: x.info.width, height: x.info.height, channels: 4 } }).png().toFile(path.join(outDir, `firstframe-diff-${impl}-${w}x${h}.png`));
    }
    rows.push(`${w}x${h}: ${seen} visible, ${exact} any`);
    await A.close(); await B.close();
  }
  say('first-frame', ok, rows.join('; ') + (ok ? '' : `  (differences drawn in red in out/firstframe-diff-${impl}-*.png)`));
}

// 2. Strands
{
  const pg = await openPage(browser, server.url, impl, 390, 844, { bare: true });
  const res = await pg.page.evaluate(() => {
    const N = 1000, out = { missing: false, jumps: [], lengths: [], counts: null };
    const len = (pts) => { let L = 0; for (let i = 1; i < pts.length; i++) L += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); return L; };
    let prev = null, base = null, t = 1; const worst = {}, lenRange = {};
    for (let i = 0; i < N; i++) {
      const p = i / N, s = window.__paint(p);
      if (!s || !s.strands || !s.strands.length) { out.missing = true; return out; }
      t = s.t;
      if (!base) base = s.strands.map((q) => len(q.pts));
      s.strands.forEach((q, k) => {
        const id = q.id || k, L = len(q.pts) / base[k];
        lenRange[id] = lenRange[id] || [L, L, p, p];
        if (L < lenRange[id][0]) { lenRange[id][0] = L; lenRange[id][2] = p; }
        if (L > lenRange[id][1]) { lenRange[id][1] = L; lenRange[id][3] = p; }
        if (prev) {
          if (prev[k].pts.length !== q.pts.length) { out.counts = `strand ${id} changed its number of points at p=${p}`; return; }
          let m = 0;
          for (let j = 0; j < q.pts.length; j++) m = Math.max(m, Math.hypot(q.pts[j][0] - prev[k].pts[j][0], q.pts[j][1] - prev[k].pts[j][1]));
          if (!worst[id] || m > worst[id][0]) worst[id] = [m, p];
          if (m > 0.4 * t) out.jumps.push([id, +p.toFixed(3), +(m / t).toFixed(2)]);
        }
      });
      prev = s.strands.map((q) => ({ pts: q.pts.map((v) => [v[0], v[1]]) }));
    }
    out.worst = Object.fromEntries(Object.entries(worst).map(([k, v]) => [k, `${(v[0] / t).toFixed(2)} belt widths at p=${v[1].toFixed(3)}`]));
    out.lengths = Object.entries(lenRange).map(([k, v]) => [k, +v[0].toFixed(3), +v[1].toFixed(3), +v[2].toFixed(3), +v[3].toFixed(3)]);
    return out;
  });
  await pg.close();
  if (res.missing) say('strands', false, 'render() returned no strands (see the contract in README.md)');
  else {
    const badLen = res.lengths.filter((l) => l[1] < 0.98 || l[2] > 1.02);
    const ok = !res.jumps.length && !badLen.length && !res.counts;
    say('strands', ok, `largest move in 1/1000 of the scroll: ${JSON.stringify(res.worst)}; length range (1 = at p 0): ${res.lengths.map((l) => `${l[0]} ${l[1]} (p=${l[3]}) to ${l[2]} (p=${l[4]})`).join(', ')}` +
      (res.jumps.length ? `; JUMPS over 0.4 belt widths [strand, p, widths]: ${JSON.stringify(res.jumps.slice(0, 12))}${res.jumps.length > 12 ? ` and ${res.jumps.length - 12} more` : ''}` : '') + (res.counts ? '; ' + res.counts : ''));
  }
}

// 3. Pops
if (!a.quick) {
  const pg = await openPage(browser, server.url, impl, 390, 844, { bare: true });
  const N = 320, counts = []; let prev = null;
  for (let i = 0; i <= N; i++) {
    await pg.paint((i / N) * 0.999);
    const s = await shot(pg);
    if (prev) counts.push(diffCount(prev.data, s.data, 24));
    prev = s;
  }
  await pg.close();
  const spikes = [];
  for (let i = 0; i < counts.length; i++) {
    const near = [];
    for (let j = Math.max(0, i - 6); j <= Math.min(counts.length - 1, i + 6); j++) if (j !== i) near.push(counts[j]);
    near.sort((x, y) => x - y);
    const med = near[near.length >> 1];
    if (counts[i] > 2500 && counts[i] > 2.6 * Math.max(med, 400)) spikes.push([+(((i + 0.5) / N) * 0.999).toFixed(3), counts[i], med]);
  }
  report.popSeries = counts;
  say('pops', !spikes.length, spikes.length ? `sudden changes [p, pixels changed in that step, typical nearby]: ${JSON.stringify(spikes.slice(0, 14))}` : `no step stands out (largest ${Math.max(...counts)} pixels in one step of 1/${N})`);
}

// 4. Repeatable
{
  const pg = await openPage(browser, server.url, impl, 390, 844, { bare: true });
  const bad = [];
  for (const p of [0, 0.08, 0.2, 0.37, 0.55]) {
    await pg.paint(p); const x = await shot(pg);
    await pg.paint(0.93); await pg.paint(0.11); await pg.paint(p); const y = await shot(pg);
    const d = diffCount(x.data, y.data, 8);
    if (d > 0) bad.push(`p=${p}: ${d} pixels`);
  }
  await pg.close();
  say('repeatable', !bad.length, bad.length ? bad.join('; ') : 'the same p always gives the same picture');
}

// 5. Speed
{
  const rows = []; let ok = true;
  for (const [w, h] of [[390, 844], [1440, 900]]) {
    const pg = await openPage(browser, server.url, impl, w, h, { bare: true });
    await pg.page.evaluate('window.__time(100)');
    const ms = await pg.page.evaluate('window.__time(500)');
    rows.push(`${w}x${h}: ${ms.toFixed(2)} ms`); if (ms > 2.5) ok = false;
    await pg.close();
  }
  say('speed', ok, rows.join('; ') + ' per frame on this machine (limit 2.5; a phone is several times slower)');
}
await browser.close(); server.close();
writeFileSync(path.join(outDir, `check-${impl}.json`), JSON.stringify(report, null, 1));
