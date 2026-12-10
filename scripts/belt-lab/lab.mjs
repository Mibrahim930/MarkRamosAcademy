// Shared helpers for the belt lab: a static server for the repository, a page
// that shows one implementation at one screen size, and picture helpers.
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
const require = createRequire(import.meta.url);
export const { chromium } = require('playwright');
export const sharp = (await import('sharp')).default;
export const LAB = path.dirname(fileURLToPath(import.meta.url));
export const ROOT = path.resolve(LAB, '../..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.svg': 'image/svg+xml', '.jpg': 'image/jpeg', '.png': 'image/png', '.json': 'application/json', '.css': 'text/css' };

export async function startServer() {
  const server = http.createServer(async (req, res) => {
    try {
      const file = path.join(ROOT, decodeURIComponent(new URL(req.url, 'http://x').pathname));
      if (!file.startsWith(ROOT)) throw new Error('outside');
      const data = await readFile(file);
      res.writeHead(200, { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream', 'cache-control': 'no-store' });
      res.end(data);
    } catch (e) { res.writeHead(404); res.end('not found'); }
  });
  await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
  return { url: 'http://127.0.0.1:' + server.address().port + '/scripts/belt-lab/harness.html', close: () => server.close() };
}

// A page showing `impl` at w x h. opts: bare (the drawing alone), tag (print p), scale.
export async function openPage(browser, base, impl, w, h, opts = {}) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: opts.scale || 1 });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e.message)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(`${base}?impl=${encodeURIComponent(impl)}${opts.bare ? '&bare=1' : ''}${opts.tag ? '&tag=1' : ''}${opts.label ? '&label=' + encodeURIComponent(opts.label) : ''}`);
  await page.waitForFunction('window.__ready === true', null, { timeout: 20000 });
  const boot = await page.evaluate('window.__errors');
  if (boot.length) throw new Error(`${impl}: ${boot.join(' | ')}`);
  return { page, errors, paint: (p) => page.evaluate((v) => { window.__paint(v); }, p), close: () => ctx.close() };
}

export const parseVp = (s) => { const [w, h] = s.split('x').map(Number); return { w, h }; };
export const raw = async (buf) => sharp(buf).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
// How many pixels differ by more than `tol` in any channel.
export function diffCount(a, b, tol = 0) {
  if (a.length !== b.length) return -1;
  let n = 0;
  for (let i = 0; i < a.length; i += 4) if (Math.abs(a[i] - b[i]) > tol || Math.abs(a[i + 1] - b[i + 1]) > tol || Math.abs(a[i + 2] - b[i + 2]) > tol) n++;
  return n;
}
export function args() {
  const out = {};
  const a = process.argv.slice(2);
  for (let i = 0; i < a.length; i++) if (a[i].startsWith('--')) { const k = a[i].slice(2); out[k] = a[i + 1] && !a[i + 1].startsWith('--') ? a[++i] : true; }
  return out;
}
