// guide: the belt untied as straps laid along evolving guide curves.
window.createBelt = function (svg, libs) {
var render = (function () {
              const NS = 'http://www.w3.org/2000/svg';
              const el = (name, attrs, parent) => {
                const n = document.createElementNS(NS, name);
                for (const k in attrs) n.setAttribute(k, attrs[k]);
                (parent || svg).appendChild(n);
                return n;
              };
              // Most attributes hold the same value from one frame to the next (the
              // jacket only changes on resize), so writes are skipped when nothing changed.
              const set = (node, name, value) => {
                const cache = node.__bxi || (node.__bxi = {});
                if (cache[name] === value) return;
                cache[name] = value;
                node.setAttribute(name, value);
              };
              const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
              const seg = (p, a, b) => clamp((p - a) / (b - a), 0, 1);
              const easeInOut = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
              const easeIn = (x) => x * x;
              // Starts moving at once, so the first pixels of scroll tug the knot.
              const easeOutIn = (x) => 0.35 * x + 0.65 * easeInOut(x);
              const easeSine = (x) => (1 - Math.cos(Math.PI * x)) / 2;
              const rad = (d) => (d * Math.PI) / 180;
              const f = (n) => Math.round(n * 10) / 10;

              const GI = '#f4f2ec', GI_COLLAR = '#ece9e1', GI_STITCH = '#cfc9bc';
              const BELT = '#0d0d0d', BELT_EDGE = '#4a4a4a', BELT_STITCH = '#3a3a3a', RED = '#c8102e';

              const defs = el('defs', {});
              const pat = el('pattern', { id: 'bxi-weave', width: 7, height: 7, patternUnits: 'userSpaceOnUse' }, defs);
              el('path', { d: 'M0 7 L3 4 M3.5 3.5 L7 0', stroke: '#000', 'stroke-opacity': 0.05, 'stroke-width': 1 }, pat);

              // The jacket: the under panel, then the top lapel (the wearer's left side,
              // which closes over the right) with the shadow it casts.
              const under = el('g', {});
              const underFill = el('path', { fill: GI, class: 'bxi-cloth' }, under);
              const underCollar = el('path', { fill: GI_COLLAR }, under);
              const underWeave = el('path', { fill: 'url(#bxi-weave)' }, under);
              const underStitch = [0, 1, 2, 3].map(() => el('path', { fill: 'none', stroke: GI_STITCH, 'stroke-width': 1.5 }, under));
              const seamG = el('g', {}, under);
              const seamShadow = [0, 1, 2].map(() => el('path', { fill: 'none', stroke: '#1a1408', 'stroke-linejoin': 'round' }, seamG));

              const over = el('g', {});
              const overFill = el('path', { fill: GI, class: 'bxi-cloth' }, over);
              const collar = el('path', { fill: GI_COLLAR }, over);
              const overWeave = el('path', { fill: 'url(#bxi-weave)' }, over);
              const collarStitch = [0, 1, 2, 3].map(() => el('path', { fill: 'none', stroke: GI_STITCH, 'stroke-width': 1.5 }, over));

              // The belt is always whole: the middle goes across the stomach (w1), and
              // each end is one continuous strap from the edge of the screen to its tip.
              // Nothing is ever swapped or faded. A part goes out of sight only where a
              // strap's own end passes it, where a fold slides off, or behind something.
              //
              // The plain end (P) comes round from the left lying on the belt, rises
              // into the knot as its upper-left fold, goes in under the wrap, turns, and
              // comes out below as the tail on the left. The bar end (Q, the wearer's
              // left, the viewer's right) comes round from the right, doubles back up
              // the front as the upright wrap that grips P, and hangs out below as the
              // tail on the right. (The tuck under both layers of the belt sits inside
              // the knot, where it cannot be seen.)
              const beltG = el('g', {});
              const layers = [
                // [width factor, px adjust, colour, dash]
                [1, 0, BELT_EDGE, null],
                [1, -3, BELT, null],
                [0.8, 0, BELT_STITCH, '5 4'],
                [0.8, -2.4, BELT, null],
                [0.52, 0, BELT_STITCH, '5 4'],
                [0.52, -2.4, BELT, null],
                [0.24, 0, BELT_STITCH, '5 4'],
                [0.24, -2.4, BELT, null],
              ];
              function makePiece(parent, noShadow) {
                const g = el('g', {}, parent || beltG);
                const shadow = noShadow ? null : el('path', { fill: 'none', stroke: '#000', 'stroke-opacity': 0.2 }, g);
                const strokes = layers.map((l) => {
                  const a = { fill: 'none', stroke: l[2], 'stroke-linejoin': 'round' };
                  if (l[3]) a['stroke-dasharray'] = l[3];
                  return el('path', a, g);
                });
                const bar = el('path', { fill: 'none', stroke: RED, 'stroke-linejoin': 'round' }, g);
                const marks = el('path', { fill: 'none', stroke: '#fff', 'stroke-linejoin': 'round' }, g);
                // The edge line across a strap's end (the sides get theirs from the strokes).
                const ends = el('path', { fill: 'none', stroke: BELT_EDGE }, g);
                return { g, shadow, strokes, bar, marks, ends };
              }
              // Back to front: the middle of the belt; Q lying on it; P lying on it and
              // rising into the knot; the two tails; Q's wrap.
              const pieces = {};
              ['w1', 'b1', 'aLow', 'b3', 'a', 'b2'].forEach((k) => (pieces[k] = makePiece()));

              // Tied, the knot is drawn as the three folds a tied belt shows, each a
              // stretch of one of the two straps pulled tight: the puffy fold at the
              // upper left (P rising into the knot), the strap at the lower left (P
              // leaving it, on its way to the tail), and the upright band on the right
              // (Q's wrap). Each is a filled outline with a stitched strap clipped to it
              // and its edge line on top. When the knot loosens, each outline relaxes
              // into the plain stretch of strap it stands for (see "The knot" in
              // render()); from then on the straps themselves are drawn.
              const knotG = el('g', {}, beltG);
              const NAMES = ['fold', 'rise', 'wrap'];
              const ruler = el('path', {}, defs); // only ever measured, never shown
              const knotShadows = NAMES.map(() => el('path', { fill: '#000', 'fill-opacity': 0.2 }, knotG));
              const knotParts = NAMES.map((name) => {
                const clip = el('path', {}, el('clipPath', { id: 'bxi-knot-' + name }, defs));
                const g = el('g', {}, knotG);
                const body = el('path', { fill: BELT, stroke: BELT_EDGE, 'stroke-width': 1.5, 'stroke-linejoin': 'round' }, g);
                const inner = el('g', { 'clip-path': 'url(#bxi-knot-' + name + ')' }, g);
                const piece = makePiece(inner, true);
                // The shade the fold in front casts into the crease.
                const shade = name === 'wrap' ? null : el('path', { fill: '#000' }, inner);
                const hollow = name === 'fold' ? el('path', { fill: '#000' }, inner) : null;
                const rim = el('path', { fill: 'none', stroke: BELT_EDGE, 'stroke-width': 1.5, 'stroke-linejoin': 'round' }, g);
                return { g, clip, body, inner, piece, shade, hollow, rim };
              });
              let knotT = 0; // the belt width the outlines were last measured for
              let knotArt = null; // the tight outlines and strap centrelines, as points
              // Outlines in units of the belt's width, about the belt's centre, traced
              // from a photograph of a tied belt. All run clockwise.
              const KNOT = {
                fold: 'M-1 -0.52Q-1.01 -0.6 -0.95 -0.635L-0.34 -0.85Q-0.22 -0.905 -0.16 -0.86L-0.075 -0.7L0.25 -0.6L0.25 0L-0.3 0.3L-0.55 0.11C-0.84 -0.14 -0.97 -0.38 -1 -0.52Z',
                rise: 'M0.3 -0.4L0.35 0L0.35 0.8L0.1 0.87L0.03 0.94Q-0.03 0.965 -0.12 0.885C-0.35 0.74 -0.7 0.64 -0.97 0.535Q-1.045 0.51 -1.02 0.47L-0.825 0.135Q-0.8 0.055 -0.72 0.06Q-0.4 0.09 0.04 -0.225Z',
                wrap: 'M-0.075 -0.7C0.15 -0.7 0.45 -0.665 0.66 -0.63Q0.72 -0.59 0.8 -0.46C0.93 -0.28 1.02 -0.08 1.035 0.17C1.05 0.32 1.02 0.43 0.93 0.485C0.72 0.6 0.5 0.74 0.31 0.87Q0.2 0.945 0.115 0.885Q0.215 0.8 0.21 0.57C0.19 0.3 0.11 -0.02 0.04 -0.225C0 -0.35 -0.05 -0.55 -0.075 -0.7Z',
                hollow: 'M0 -0.5L0.12 -0.45L0.12 -0.1L-0.33 0.1Q-0.44 -0.05 -0.36 -0.2C-0.3 -0.36 -0.15 -0.43 0 -0.5Z',
                // The strap each fold is cut from: [centreline, width].
                straps: [['M-1.35 0.036L0.39 -0.578', 1], ['M0.69 0L0.366 0.23Q-0.245 0.667 -0.772 0.618L-1.37 0.562', 1.12], ['M0.26 -0.9Q0.68 -0.1 0.6 1', 0.92]],
              };

              // A centreline traced from a start point and heading through:
              //   { len }           a straight run;
              //   { turn, r }       a bend;
              //   { hang, to, k }   a run that bends toward the heading `to` the further
              //                     it goes, the way a hanging or drooping end does (k is
              //                     how quickly, per pixel; 0 keeps it straight);
              //   { along, to }     a run that follows the curve y = along(x) to x = to.
              // Angles are clockwise on screen. `step` is the sampling distance.
              let step = 12;
              function trace(x, y, h, segs) {
                const pts = [[x, y]];
                for (const sg of segs) {
                  if (sg.along) {
                    const x0 = x, n = Math.max(1, Math.ceil(Math.abs(sg.to - x0) / (step * 2)));
                    for (let i = 1; i <= n; i++) {
                      x = x0 + ((sg.to - x0) * i) / n; y = sg.along(x);
                      pts.push([x, y]);
                    }
                    const e = sg.to >= x0 ? 1 : -1;
                    h = Math.atan2(sg.along(x + e) - y, e);
                  } else if (sg.hang !== undefined) {
                    if (sg.hang <= 0) continue;
                    const n = Math.max(1, Math.ceil(sg.hang / (step * 1.5))), ds = sg.hang / n;
                    const pull = 1 - Math.exp(-sg.k * ds);
                    for (let i = 0; i < n; i++) {
                      const dh = (sg.to - h) * pull;
                      h += dh / 2;
                      x += Math.cos(h) * ds; y += Math.sin(h) * ds;
                      h += dh / 2;
                      pts.push([x, y]);
                    }
                  } else if (sg.len !== undefined) {
                    if (sg.len <= 0) continue;
                    x += Math.cos(h) * sg.len; y += Math.sin(h) * sg.len;
                    pts.push([x, y]);
                  } else {
                    const n = Math.max(2, Math.ceil(Math.abs(sg.turn) / 0.12));
                    const dh = sg.turn / n, st = Math.abs(dh) * sg.r;
                    for (let i = 0; i < n; i++) {
                      h += dh / 2;
                      x += Math.cos(h) * st; y += Math.sin(h) * st;
                      h += dh / 2;
                      pts.push([x, y]);
                    }
                  }
                }
                return measure(pts);
              }

              const measure = (pts) => {
                const len = [0];
                for (let i = 1; i < pts.length; i++) len.push(len[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
                return { pts, len, total: len[len.length - 1] };
              };

              // A value that passes smoothly through [p, value] keyframes and never
              // doubles back between them.
              function along(p, K) {
                const n = K.length - 1;
                if (p <= K[0][0]) return K[0][1];
                if (p >= K[n][0]) return K[n][1];
                const d = [], m = [];
                for (let i = 0; i < n; i++) d.push((K[i + 1][1] - K[i][1]) / (K[i + 1][0] - K[i][0]));
                for (let i = 0; i <= n; i++) m.push(i === 0 ? d[0] : i === n ? d[n - 1] : d[i - 1] * d[i] <= 0 ? 0 : (2 * d[i - 1] * d[i]) / (d[i - 1] + d[i]));
                let i = 0;
                while (p > K[i + 1][0]) i++;
                const h = K[i + 1][0] - K[i][0], u = (p - K[i][0]) / h, u2 = u * u, u3 = u2 * u;
                return (2 * u3 - 3 * u2 + 1) * K[i][1] + (u3 - 2 * u2 + u) * h * m[i] + (3 * u2 - 2 * u3) * K[i + 1][1] + (u3 - u2) * h * m[i + 1];
              }

              // The part of a centreline between two distances along it, as path data.
              function slice(line, s0, s1) {
                const { pts, len } = line;
                s0 = Math.max(0, s0); s1 = Math.min(line.total, s1);
                if (s1 - s0 < 0.5) return '';
                const at = (s) => {
                  let i = 1;
                  while (i < len.length - 1 && len[i] < s) i++;
                  const k = (s - len[i - 1]) / (len[i] - len[i - 1] || 1);
                  return [pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * k, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * k];
                };
                const a = at(s0);
                let d = 'M' + f(a[0]) + ' ' + f(a[1]);
                // Sample points very close to either end are left out: a stub that short
                // would set the angle of the cut end from rounding error.
                for (let i = 1; i < pts.length - 1; i++) if (len[i] > s0 + 2 && len[i] < s1 - 2) d += 'L' + f(pts[i][0]) + ' ' + f(pts[i][1]);
                const b = at(s1);
                return d + 'L' + f(b[0]) + ' ' + f(b[1]);
              }

              function strokePiece(piece, d, t) {
                if (piece.shadow) {
                  set(piece.shadow, 'd', d);
                  set(piece.shadow, 'stroke-width', f(t));
                  set(piece.shadow, 'transform', 'translate(0 ' + f(t * 0.1) + ')');
                }
                piece.strokes.forEach((s, i) => {
                  set(s, 'd', d);
                  set(s, 'stroke-width', f(Math.max(0.5, t * layers[i][0] + layers[i][1])));
                });
              }

              // A short straight stroke across a centreline at distance sMid, long
              // enough to cover `length` of it: a stripe with parallel edges even where
              // the centreline is sampled in between.
              function stripe(line, sMid, length) {
                const { pts, len } = line;
                if (sMid - length / 2 < 0 || sMid + length / 2 > line.total) return '';
                let i = 1;
                while (i < len.length - 1 && len[i] < sMid) i++;
                const dx = pts[i][0] - pts[i - 1][0], dy = pts[i][1] - pts[i - 1][1];
                const d = Math.hypot(dx, dy) || 1, k = (sMid - len[i - 1]) / d;
                const x = pts[i - 1][0] + dx * k, y = pts[i - 1][1] + dy * k;
                const ux = (dx / d) * (length / 2), uy = (dy / d) * (length / 2);
                return 'M' + f(x - ux) + ' ' + f(y - uy) + 'L' + f(x + ux) + ' ' + f(y + uy);
              }

              // Draw a piece along its centreline up to sEnd. withBar puts the rank bar
              // just short of that end: red, a white border at each end, and four white
              // degree stripes between them.
              function drawPiece(piece, line, sEnd, t, withBar) {
                const d = slice(line, 0, sEnd);
                strokePiece(piece, d, t);
                let bd = '', md = '';
                if (withBar && d) {
                  bd = slice(line, sEnd - 2.8 * t, sEnd - 0.5 * t);
                  md = stripe(line, sEnd - 0.56 * t, 0.12 * t) + stripe(line, sEnd - 2.74 * t, 0.12 * t);
                  [1.2, 1.5, 1.8, 2.1].forEach((m) => { md += stripe(line, sEnd - m * t, 0.15 * t); });
                }
                set(piece.bar, 'd', bd); set(piece.bar, 'stroke-width', f(t));
                set(piece.marks, 'd', md); set(piece.marks, 'stroke-width', f(t));
              }

              // Draw the stretch s0..s1 of a strap whose tip is at sEnd. withBar puts
              // the rank bar wherever that stretch holds it.
              function drawRange(piece, line, s0, s1, sEnd, t, withBar, edges) {
                const e = Math.min(s1, sEnd);
                strokePiece(piece, e - s0 > 0.5 ? slice(line, s0, e) : '', t);
                let bd = '', md = '';
                if (withBar && e - s0 > 0.5) {
                  const b0 = Math.max(s0, sEnd - 2.8 * t), b1 = Math.min(e, sEnd - 0.5 * t);
                  if (b1 - b0 > 0.5) bd = slice(line, b0, b1);
                  const mark = (m, w) => { if (sEnd - m * t - w / 2 >= s0 && sEnd - m * t + w / 2 <= e) md += stripe(line, sEnd - m * t, w); };
                  mark(0.56, 0.12 * t); mark(2.74, 0.12 * t);
                  [1.2, 1.5, 1.8, 2.1].forEach((m) => mark(m, 0.15 * t));
                }
                set(piece.bar, 'd', bd); set(piece.bar, 'stroke-width', f(t));
                set(piece.marks, 'd', md); set(piece.marks, 'stroke-width', f(t));
                // An edge line across the strap where it ends in view: at its tip, and
                // (edges) at either end of the stretch where that is a fold.
                let ed = '';
                if (e - s0 > 1.5) {
                  if (sEnd <= s1) ed += stripe(line, e - 0.75, 1.5);
                  if (edges) { ed += stripe(line, s0 + 0.75, 1.5); if (sEnd > s1) ed += stripe(line, e - 0.75, 1.5); }
                }
                set(piece.ends, 'd', ed); set(piece.ends, 'stroke-width', f(t - 1));
              }

              // n points spaced evenly along a path given as path data.
              function sample(d, n, closed) {
                ruler.setAttribute('d', d);
                const L = ruler.getTotalLength(), out = [];
                for (let i = 0; i < n; i++) {
                  const q = ruler.getPointAtLength((L * i) / (closed ? n : n - 1));
                  out.push([q.x, q.y]);
                }
                return out;
              }
              // n points round the outline of a straight stretch of strap from a to b.
              function strapOutline(a, b, w, n) {
                const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1;
                const nx = (-dy / L) * (w / 2), ny = (dx / L) * (w / 2);
                const c = [[a[0] + nx, a[1] + ny], [b[0] + nx, b[1] + ny], [b[0] - nx, b[1] - ny], [a[0] - nx, a[1] - ny]];
                const per = 2 * (L + w), out = [];
                for (let i = 0; i < n; i++) {
                  let s = (per * i) / n, k = 0;
                  const side = [L, w, L, w];
                  while (s > side[k]) { s -= side[k]; k++; }
                  const p0 = c[k], p1 = c[(k + 1) % 4], u = s / side[k];
                  out.push([p0[0] + (p1[0] - p0[0]) * u, p0[1] + (p1[1] - p0[1]) * u]);
                }
                return out;
              }
              // The second outline, started and wound so that each of its points lies
              // as near as possible to the same-numbered point of the first.
              function matched(A, B) {
                const n = A.length;
                let best = null, bestD = Infinity;
                for (let dir = 1; dir >= -1; dir -= 2) {
                  for (let k = 0; k < n; k++) {
                    let d = 0;
                    for (let i = 0; i < n && d < bestD; i++) {
                      const q = B[(((k + dir * i) % n) + n) % n];
                      d += (A[i][0] - q[0]) * (A[i][0] - q[0]) + (A[i][1] - q[1]) * (A[i][1] - q[1]);
                    }
                    if (d < bestD) { bestD = d; best = [k, dir]; }
                  }
                }
                return A.map((_, i) => B[(((best[0] + best[1] * i) % n) + n) % n]);
              }
              const between = (A, B, m) => A.map((v, i) => [v[0] + (B[i][0] - v[0]) * m, v[1] + (B[i][1] - v[1]) * m]);
              const closedPath = (P) => 'M' + P.map((v) => f(v[0]) + ' ' + f(v[1])).join('L') + 'Z';
              const openPath = (P) => 'M' + P.map((v) => f(v[0]) + ' ' + f(v[1])).join('L');

              // ---- guide: material laid along evolving guide curves ----
              const DEBUG = !!window.__gd;
              const dbg = DEBUG ? el('path', { fill: 'none', stroke: '#0cf', 'stroke-width': 1.5 }) : null;
              const dbg2 = DEBUG ? el('path', { fill: 'none', stroke: '#fd0', 'stroke-width': 1.5 }) : null;
              const dir = (deg) => [Math.cos(rad(deg)), Math.sin(rad(deg))];
              const lerp = (a, b, u) => a + (b - a) * u;
              const mod9 = (v) => ((v % 9) + 9) % 9;

              // A polyline through nodes [x, y, r] with each inner corner rounded to radius r
              // (as far as the legs allow). mids[i] is the index of the middle of corner i.
              function poly(nodes, out, mids) {
                out.push([nodes[0][0], nodes[0][1]]);
                for (let i = 1; i < nodes.length - 1; i++) {
                  const a = out[out.length - 1], b = nodes[i], c = nodes[i + 1];
                  let ux = b[0] - a[0], uy = b[1] - a[1], vx = c[0] - b[0], vy = c[1] - b[1];
                  const la = Math.hypot(ux, uy), lb = Math.hypot(vx, vy);
                  let r = b[2] || 0, th = 0, tn = 0;
                  if (la > 1e-6 && lb > 1e-6) {
                    ux /= la; uy /= la; vx /= lb; vy /= lb;
                    th = Math.atan2(ux * vy - uy * vx, ux * vx + uy * vy);
                    tn = Math.tan(Math.abs(th) / 2);
                  }
                  const dmax = Math.min(la, i === nodes.length - 2 ? lb : lb * 0.5) * 0.96;
                  let d = r * tn;
                  if (d > dmax) { d = dmax; r = d / tn; }
                  if (!(r > 0.5) || Math.abs(th) < 0.02) { mids[i] = out.length; out.push([b[0], b[1]]); continue; }
                  let x = b[0] - ux * d, y = b[1] - uy * d, h = Math.atan2(uy, ux);
                  out.push([x, y]);
                  const n = Math.max(2, Math.ceil(Math.abs(th) / 0.12)), dh = th / n, st = 2 * r * Math.sin(Math.abs(dh) / 2);
                  for (let k = 0; k < n; k++) {
                    h += dh / 2; x += Math.cos(h) * st; y += Math.sin(h) * st; h += dh / 2;
                    out.push([x, y]);
                    if (k === (n >> 1) - 1) mids[i] = out.length - 1;
                  }
                }
                const z = nodes[nodes.length - 1];
                out.push([z[0], z[1]]);
                return out;
              }
              const lenTo = (pts, i) => { let L = 0; for (let k = 1; k <= i; k++) L += Math.hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1]); return L; };
              function pointAt(line, s) {
                const { pts, len } = line;
                s = clamp(s, 0, line.total);
                let lo = 1, hi = len.length - 1;
                while (lo < hi) { const m = (lo + hi) >> 1; if (len[m] < s) lo = m + 1; else hi = m; }
                const k = (s - len[lo - 1]) / (len[lo] - len[lo - 1] || 1);
                return [pts[lo - 1][0] + (pts[lo][0] - pts[lo - 1][0]) * k, pts[lo - 1][1] + (pts[lo][1] - pts[lo - 1][1]) * k];
              }
              function dashOff(piece, s0, sRef) {
                const o = f(mod9(s0 - sRef));
                piece.strokes.forEach((s, i) => { if (layers[i][3]) set(s, 'stroke-dashoffset', o); });
              }

              // The choreography: one paused timeline, one second long, so time = p.
              const gsap = (libs && libs.gsap) || window.gsap;
              const S = {
                loosen: 0, relax: 0, slack: 0, D: 0, open: 0,
                // bar strap (from the left)
                ax: -0.85, hx: 0.05, hy: -0.45, hr: 0, v: 0, ath: 58, ato: 75.6, ak: 0,
                // plain strap (from the right)
                bx: 0.3, rb: 0, fx: 0.06, fy: 0.85, fr: 0, phi: 0, da: 0, beta: 180, rho: 0, u: 0, dn: 0.577, bto: 104.4, bk: 0,
              };
              const S0 = Object.assign({}, S);
              const tl = gsap.timeline({ paused: true, defaults: { ease: 'none', immediateRender: false } });
              tl.to({}, { duration: 1 }, 0);
              const tw = (prop, from, to, t0, t1, ease) => { const a = {}, b = { duration: t1 - t0, ease: ease || 'power2.inOut' }; a[prop] = from; b[prop] = to; tl.fromTo(S, a, b, t0); };
              tl.addLabel('loosen', 0.004);
              tw('loosen', 0, 1, 0.004, 0.055, 'power2.inOut');
              tw('relax', 0, 1, 0.01, 0.12, 'power2.inOut');
              // Stage 1: the wrap stands up into a loop over the bar strap; the hump rounds; the tails sag.
              const st1 = (prop, to, ease) => tw(prop, S0[prop], to, 0.004, 0.15, ease || 'power2.inOut');
              st1('v', 1); st1('hr', 0.55); st1('hy', -0.7); st1('hx', 0.0); st1('ath', 66); st1('ato', 82); st1('ak', 0.3);
              st1('u', 1); st1('rho', 0.55); st1('da', 1.3); st1('phi', -6); st1('fr', 0.4); st1('rb', 0.4); st1('fx', -0.2); st1('fy', 1.15);
              st1('bto', 96); st1('bk', 0.3);
              tl.addLabel('drop', 0.5);
              tw('slack', 0, 1, 0.2, 0.55, 'power2.inOut');
              tw('D', 0, 1, 0.5, 0.82, 'power2.in');
              tl.addLabel('jacket', 0.62);
              tw('open', 0, 1, 0.62, 0.97, 'sine.inOut');

              let tied = null; // the tied pose's fixed numbers for one screen size

              function render(W, H, p) {
                tl.time(clamp(p, 0, 1));
                set(svg, 'viewBox', '0 0 ' + W + ' ' + H);
                const t = Math.round(clamp(Math.min(W, H) * 0.085, 44, 86));
                const kx = W / 2;
                const HINT = 84, SIN = Math.sin(rad(58));
                const by = Math.max(H * 0.3, Math.min(H * 0.48, H - HINT - 0.75 * t - 3.8 * t * SIN));
                const TAIL = clamp((H - HINT - by - 0.75 * t) / SIN, 2.9 * t, 4.6 * t);
                const D = S.D, open = S.open;
                step = Math.max(6, t * 0.16);

                // Jacket
                const pad = Math.round(Math.max(W, H) * 0.25);
                const xt = kx + Math.min(by * Math.tan(rad(22)), W * 0.27);
                const xb = kx - Math.min((H - by) * Math.tan(rad(9)), W * 0.1);
                const S0p = [xt, -pad], S1 = [kx, by], S2 = [xb, H + pad];
                const U0 = [xt + W * 0.05, -pad], U1 = [kx + W * 0.2 + t, by], U2 = [kx + W * 0.26 + t, H + pad];
                const xu = U2[0];
                const underD = `M${-pad} ${-pad}L${f(U0[0])} ${U0[1]}L${f(U1[0])} ${f(U1[1])}L${f(U2[0])} ${U2[1]}L${-pad} ${H + pad}Z`;
                set(underFill, 'd', underD); set(underWeave, 'd', underD);
                const cw = t * 0.95;
                set(underCollar, 'd', `M${f(U0[0])} ${U0[1]}L${f(U1[0])} ${f(U1[1])}L${f(U2[0])} ${U2[1]}L${f(U2[0] - cw)} ${U2[1]}L${f(U1[0] - cw)} ${f(U1[1])}L${f(U0[0] - cw)} ${U0[1]}Z`);
                underStitch.forEach((st, i) => {
                  const o = cw * (0.14 + i * 0.25);
                  set(st, 'd', `M${f(U0[0] - o)} ${U0[1]}L${f(U1[0] - o)} ${f(U1[1])}L${f(U2[0] - o)} ${U2[1]}`);
                });
                const overD = `M${f(S0p[0])} ${S0p[1]}L${W + pad} ${-pad}L${W + pad} ${H + pad}L${f(S2[0])} ${S2[1]}L${f(S1[0])} ${f(S1[1])}Z`;
                set(overFill, 'd', overD); set(overWeave, 'd', overD);
                set(collar, 'd', `M${f(S0p[0])} ${S0p[1]}L${f(S0p[0] + cw)} ${S0p[1]}L${f(S1[0] + cw)} ${f(S1[1])}L${f(S2[0] + cw)} ${S2[1]}L${f(S2[0])} ${S2[1]}L${f(S1[0])} ${f(S1[1])}Z`);
                collarStitch.forEach((s, i) => {
                  const o = cw * (0.14 + i * 0.25);
                  set(s, 'd', `M${f(S0p[0] + o)} ${S0p[1]}L${f(S1[0] + o)} ${f(S1[1])}L${f(S2[0] + o)} ${S2[1]}`);
                });
                const seamD = `M${f(S0p[0])} ${S0p[1]}L${f(S1[0])} ${f(S1[1])}L${f(S2[0])} ${S2[1]}`;
                seamShadow.forEach((s, i) => {
                  set(s, 'd', seamD);
                  set(s, 'stroke-width', [26, 14, 6][i]);
                  set(s, 'stroke-opacity', [0.05, 0.06, 0.08][i]);
                  set(s, 'transform', 'translate(' + (-[10, 5, 2][i]) + ' 0)');
                });
                const overX = open * (W - xb + 24);
                const underX = -open * (xu + 24);
                set(seamG, 'opacity', f(1 - seg(p, 0.62, 0.67)));
                set(seamG, 'transform', `translate(${f(overX - underX)} 0)`);
                set(over, 'transform', `translate(${f(overX)} 0)`);
                set(under, 'transform', `translate(${f(underX)} 0)`);

                // The band
                const slack = Math.round((t * 0.32 * S.slack) / 1.3) * 1.3;
                const half = W / 2 + 2 * t;
                const dip = (x, s) => s * Math.max(0, 1 - ((x - kx) / half) * ((x - kx) / half));
                const sagD = slack + D * t * 2.6;
                const yw = (x) => by + dip(x, slack);
                const yo = (x) => by - 0.07 * t + dip(x, slack * 1.3);
                const w1 = trace(-2 * t, by, 0, [{ along: (x) => by + dip(x, sagD), to: W + 2 * t }]);
                strokePiece(pieces.w1, slice(w1, 0, w1.total), t);
                const fallY = D * (H - by + 2 * t), fallR = D * -7;
                set(beltG, 'transform', `translate(0 ${f(fallY)}) rotate(${f(fallR)} ${f(kx)} ${f(by)})`);

                const KX = kx, KY = yw(kx) + 0.05 * t;
                const K = (x, y) => [KX + x * t, KY + y * t];

                // The tied pose's fixed numbers: the hidden corners are nudged so the stitch
                // rows run unbroken from each strap's start to its tip, and each strap's length.
                if (!tied || tied.W !== W || tied.H !== H) {
                  const y0 = by - 0.07 * t, ky = by + 0.05 * t, k0 = (x, y) => [kx + x * t, ky + y * t];
                  const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
                  const solve = (fn) => { const want = (9 - (fn(0) % 9)) % 9; let lo = 0, hi = 0.3 * t; for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; if (fn(m) - fn(0) < want) lo = m; else hi = m; } return (lo + hi) / 2; };
                  const aN0 = [kx - 0.85 * t, y0], aR = k0(0.079, 0.0986), aRun = kx - 0.85 * t + 9 * t;
                  const aLen = (d) => { const n1 = k0(0.05, -0.45); n1[1] -= d; return aRun + dist(aN0, n1) + dist(n1, aR); };
                  const da = solve(aLen);
                  const bNb = [kx + 0.3 * t, y0], bF = k0(0.06, 0.85), bR = k0(-0.085, -0.024), bRun = W + 9 * t - (kx + 0.3 * t);
                  const bLen = (d) => { const tp = k0(-0.06, -0.6); tp[1] -= d; return bRun + dist(bNb, bF) + dist(bF, tp) + dist(tp, bR); };
                  const db = solve(bLen);
                  const tp = k0(-0.06, -0.6); tp[1] -= db;
                  tied = { W, H, hyAdj: da / t, LA: aLen(da) + 0.6 * t + TAIL, LB: bLen(db) + 0.85 * t + TAIL, sRefA: aLen(da), sRefB: bLen(db),
                    phi0: 360 + Math.atan2(tp[1] - bF[1], tp[0] - bF[0]) * 180 / Math.PI, a0: dist(bF, tp) / t };
                }
                const LA = tied.LA, LB = tied.LB;

                // BAR strap: along the band from the left, up over the hump, down as the bar tail.
                const aRun = trace(-9 * t, yo(-9 * t), 0, [{ along: yo, to: KX + S.ax * t }]);
                const aN0 = aRun.pts[aRun.pts.length - 1];
                const aN1 = K(S.hx, S.hy - tied.hyAdj * (1 - S.v));
                const aDir = dir(S.ath), aR0 = K(0.079, 0.0986);
                const aR = [lerp(aR0[0], aN1[0] + 0.553 * t * aDir[0], S.v), lerp(aR0[1], aN1[1] + 0.553 * t * aDir[1], S.v)];
                const aPts = aRun.pts.slice(0, -1), aMid = [];
                poly([[aN0[0], aN0[1], 0], [aN1[0], aN1[1], S.hr * t], aR], aPts, aMid);
                const sRiseA = aRun.total, sRootA = lenTo(aPts, aPts.length - 1);
                const aTail = trace(aR[0], aR[1], rad(S.ath), [{ len: 0.6 * t }, { hang: Math.max(0, LA - sRootA - 0.6 * t), to: rad(S.ato), k: S.ak / t }]);
                const A = measure(aPts.concat(aTail.pts.slice(1)));
                const eA = Math.min(LA, A.total);

                // PLAIN strap: along the band from the right, down behind to the foot, up the
                // front (the wrap), over the top, down behind the bar strap, out as the plain tail.
                const bRun = trace(W + 9 * t, yo(W + 9 * t), Math.PI, [{ along: yo, to: KX + S.bx * t }]);
                const bNb = bRun.pts[bRun.pts.length - 1];
                const bF = K(S.fx, S.fy);
                const phi = tied.phi0 + S.phi, bUp = dir(phi), aLenB = (tied.a0 + S.da) * t;
                const bT = [bF[0] + aLenB * bUp[0], bF[1] + aLenB * bUp[1]];
                const bPts = bRun.pts.slice(0, -1), bMid = [];
                poly([[bNb[0], bNb[1], S.rb * t], [bF[0], bF[1], S.fr * t], bT], bPts, bMid);
                const sRunB = bRun.total, sFootB = lenTo(bPts, bMid[1]), sTopB = lenTo(bPts, bPts.length - 1);
                const arc = trace(bT[0], bT[1], rad(phi), [{ turn: -rad(S.beta), r: S.rho * t }]);
                const bE = arc.pts[arc.pts.length - 1], psi = phi - S.beta, bDn = dir(psi);
                const bR0 = K(-0.085, -0.024);
                const bR = [lerp(bR0[0], bE[0] + S.dn * t * bDn[0], S.u), lerp(bR0[1], bE[1] + S.dn * t * bDn[1], S.u)];
                const bth = lerp(122, psi, S.u);
                const sApexB = sTopB + arc.total / 2, sRootB = sTopB + arc.total + Math.hypot(bR[0] - bE[0], bR[1] - bE[1]);
                const bTail = trace(bR[0], bR[1], rad(bth), [{ len: 0.85 * t }, { hang: Math.max(0, LB - sRootB - 0.85 * t), to: rad(S.bto), k: S.bk / t }]);
                const B = measure(bPts.concat(arc.pts.slice(1), bTail.pts));
                const eB = Math.min(LB, B.total);

                const loose = S.loosen >= 1;
                // Back to front: the plain strap's run (and the stretch behind the bar strap),
                // the tails, the bar strap, the plain strap's front stretch.
                if (!loose) {
                  drawRange(pieces.b1, B, 0, sRunB, eB, t, false); dashOff(pieces.b1, 0, tied.sRefB);
                  drawRange(pieces.aLow, A, sRootA, eA, eA, t, true); dashOff(pieces.aLow, sRootA, tied.sRefA);
                  drawRange(pieces.b3, B, sRootB, eB, eB, t, false); dashOff(pieces.b3, sRootB, tied.sRefB);
                  drawRange(pieces.a, A, 0, sRiseA, eA, t, true); dashOff(pieces.a, 0, tied.sRefA);
                  drawRange(pieces.b2, B, 0, 0, eB, t, false);
                } else {
                  drawRange(pieces.b1, B, 0, sFootB, eB, t, false); dashOff(pieces.b1, 0, tied.sRefB);
                  drawRange(pieces.aLow, A, 0, 0, eA, t, true);
                  drawRange(pieces.b3, B, sApexB - 1, eB, eB, t, false); dashOff(pieces.b3, sApexB - 1, tied.sRefB);
                  drawRange(pieces.a, A, 0, eA, eA, t, true); dashOff(pieces.a, 0, tied.sRefA);
                  drawRange(pieces.b2, B, sFootB - 1, sApexB, eB, t, false); dashOff(pieces.b2, sFootB - 1, tied.sRefB);
                }

                // The knot. Each fold's outline, and the strap drawn inside it, relaxes
                // from its tight shape into the plain stretch of strap it stands for.
                if (loose) {
                  set(knotG, 'display', 'none');
                } else {
                  set(knotG, 'display', 'inline');
                  const loosen = S.loosen;
                  if (knotT !== t) {
                    knotT = t;
                    const sc = (d) => d.replace(/-?\d*\.?\d+/g, (n) => f(n * t));
                    knotArt = NAMES.map((name, i) => ({ outline: sample(sc(KNOT[name]), 120, true), strap: sample(sc(KNOT.straps[i][0]), 12, false) }));
                    knotParts.forEach((k) => {
                      if (k.shade) { k.shade.setAttribute('d', sc(KNOT.wrap)); k.shade.setAttribute('transform', 'translate(' + f(-t * 0.055) + ' ' + f(t * 0.02) + ')'); }
                      if (k.hollow) k.hollow.setAttribute('d', sc(KNOT.hollow));
                    });
                  }
                  set(knotG, 'transform', `translate(${f(KX)} ${f(KY)})`);
                  const local = (v) => [v[0] - KX, v[1] - KY];
                  const bd = dir(bth);
                  const plain = [
                    [local(aN0), local(aN1)],
                    [local(bR), local([bR[0] + bd[0] * 1.36 * t, bR[1] + bd[1] * 1.36 * t])],
                    [local(bF), local(bT)],
                  ];
                  knotParts.forEach((k, i) => {
                    const [a, b] = plain[i];
                    const shape = closedPath(between(knotArt[i].outline, matched(knotArt[i].outline, strapOutline(a, b, t, 120)), loosen));
                    const L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, ex = ((b[0] - a[0]) / L) * 0.4 * t, ey = ((b[1] - a[1]) / L) * 0.4 * t;
                    let line = [];
                    for (let j = 0; j < 12; j++) line.push([a[0] - ex + ((b[0] - a[0] + 2 * ex) * j) / 11, a[1] - ey + ((b[1] - a[1] + 2 * ey) * j) / 11]);
                    const first = knotArt[i].strap[0], last = knotArt[i].strap[11];
                    const same = Math.hypot(first[0] - line[0][0], first[1] - line[0][1]) + Math.hypot(last[0] - line[11][0], last[1] - line[11][1]);
                    const flip = Math.hypot(first[0] - line[11][0], first[1] - line[11][1]) + Math.hypot(last[0] - line[0][0], last[1] - line[0][1]);
                    if (flip < same) line = line.reverse();
                    set(knotShadows[i], 'd', shape);
                    set(knotShadows[i], 'transform', 'translate(0 ' + f(t * 0.1) + ')');
                    set(k.body, 'd', shape); set(k.rim, 'd', shape); set(k.clip, 'd', shape);
                    strokePiece(k.piece, openPath(between(knotArt[i].strap, line, loosen)), t * (KNOT.straps[i][1] + (1 - KNOT.straps[i][1]) * loosen));
                    if (k.shade) set(k.shade, 'fill-opacity', (0.75 * (1 - loosen)).toFixed(3));
                    if (k.hollow) set(k.hollow, 'fill-opacity', (0.75 * (1 - loosen)).toFixed(3));
                  });
                }

                // The material, for the checker: fixed points along each strap.
                const cr = Math.cos(rad(fallR)), sr = Math.sin(rad(fallR));
                const strand = (line, L) => {
                  const out = [];
                  for (let i = 0; i < 64; i++) {
                    const q = pointAt(line, (L * i) / 63), dx = q[0] - kx, dy = q[1] - by;
                    out.push([kx + dx * cr - dy * sr, by + dx * sr + dy * cr + fallY]);
                  }
                  return out;
                };
                const strands = [{ id: 'P', pts: strand(B, LB) }, { id: 'Q', pts: strand(A, LA) }];
                if (DEBUG) {
                  const dots = (st) => st.pts.map((q, i) => (i % 4 ? '' : `M${f(q[0] - 2)} ${f(q[1])}h4M${f(q[0])} ${f(q[1] - 2)}v4`)).join('');
                  set(dbg, 'd', openPath(strands[0].pts) + dots(strands[0]));
                  set(dbg2, 'd', openPath(strands[1].pts) + dots(strands[1]));
                }
                return { underX, t, by, kx, strands };
              }

            return render;
          })();

return { render: render };
};
