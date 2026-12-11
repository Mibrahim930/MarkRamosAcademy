// Belt intro, candidate "rope": the two end straps are a baked rope simulation.
//
// THE STORY (knot coordinates: belt widths, origin at the knot, y down)
// The belt's middle (w1) crosses the stomach. Each end is one strap of fixed length:
//   P (plain end) lies on the band from the left, reaches the centre, bends back clockwise and
//     leaves as the lower-left tail.
//   Q (bar end) lies on the band from the right, bends back the other way and leaves as the
//     lower-right tail. Tied, the two bends are hooked into each other and pulled tight.
// Each strap is a chain of N material points (distance + bending constraints, gravity). It is
// held by "pegs" it wraps round (fingers you cannot see) and by its anchor on the band.
//   A  loosen: a peg inside each bend grows and the bends slide INTO each other, so the knot
//      opens into a ring: right half P's bend, left half Q's bend. The ring's length comes out
//      of both tails (they rise) and a little slides in along the band from each side.
//   B  pull out: a finger hooks P's upper leg and draws it up and away. P runs round its peg
//      like a pulley: the tail is drawn up into the ring, round, and out; the tip whips through.
//   C  P is free: the finger carries it back over to its own side and lets it hang and sway.
//      Q's bend has nothing in it now; its peg lets go, the bend falls shut and the length
//      runs back out into Q's tail, which hangs on the right.
//   D  the band sags and falls, the straps trailing after it; the jacket opens.
// Depth, back to front: band, Qa (Q from the right up to the far side of its bend), P, Qb (the
// rest of Q with the bar). So P always passes over Q's upper leg and under Q's lower leg.
// The simulation is stepped once per screen shape in fixed steps of p (NF frames) while a GSAP
// timeline plays the pegs; render() only looks frames up, so it is a pure function of p.
window.createBelt = function (svg, libs) {
var gsap = libs.gsap;
var DEBUG = true;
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
['w1', 'qRun', 'p0', 'qT', 'pT', 'band'].forEach((k) => (pieces[k] = makePiece()));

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
// ---------- Choreography: one paused GSAP timeline over p = 0..1 tweening plain numbers.
const S = { hold: 1, loosen: 0, ring: 0, feed: 0, fr: 0, pull: 0, back: 0, qshut: 0, sag: 0, drop: 0, open: 0 };
const tl = gsap.timeline({ paused: true });
tl.to(S, { hold: 0, duration: 0.05, ease: 'none' }, 0)
  .to(S, { loosen: 1, duration: 0.07, ease: 'sine.inOut' }, 0)
  .to(S, { ring: 1, duration: 0.13, ease: 'sine.inOut' }, 0)
  .to(S, { feed: 1, duration: 0.13, ease: 'sine.inOut' }, 0)
  .to(S, { fr: 1, duration: 0.03, ease: 'sine.out' }, 0.1)
  .to(S, { pull: 1, duration: 0.2, ease: 'power2.inOut' }, 0.11)
  .to(S, { back: 1, duration: 0.14, ease: 'power2.inOut' }, 0.33)
  .to(S, { qshut: 1, duration: 0.12, ease: 'power2.inOut' }, 0.34)
  .to(S, { sag: 1, duration: 0.2, ease: 'sine.inOut' }, 0.36)
  .to(S, { drop: 1, duration: 0.24, ease: 'power2.in' }, 0.52)
  .to(S, { open: 1, duration: 0.35, ease: 'sine.inOut' }, 0.64)
  .to({}, { duration: 1 }, 0);
tl.progress(1).progress(0);

// ---------- The rope simulation, in belt widths about the knot. Baked once per screen shape.
const NP = 64, NQ = 64, NF = 400, SUB = 3, ITER = 10;
const GRAV = 0.0022, DAMP = 0.992, BEND = 0.25;
const DP = [Math.cos(rad(122)), Math.sin(rad(122))], DQ = [Math.cos(rad(58)), Math.sin(rad(58))];
const POUT = [-0.085, -0.024], QOUT = [0.079, 0.0986], YRUN = -0.12;
const lerp = (a, b, k) => a + (b - a) * k;
function tiedStrap(N, out, dir, tailLen, side, want) {
  const a = (YRUN - out[1]) / dir[1], corner = [out[0] + a * dir[0], YRUN], len = tailLen - a;
  let best = null;
  for (let k = 4; k < 30; k++) {
    const ds = len / (N - 1 - k), ax = corner[0] + side * k * ds, e = Math.abs(ax - want);
    if (!best || e < best.e) best = { k, ds, ax, e };
  }
  const pts = [];
  for (let i = 0; i < N; i++) pts.push(i <= best.k ? [best.ax - side * i * best.ds, YRUN] : [corner[0] + (i - best.k) * best.ds * dir[0], corner[1] + (i - best.k) * best.ds * dir[1]]);
  return { pts, ds: best.ds, k: best.k, ax: best.ax, sOut: (best.k * best.ds - a) };
}
const bakes = {};
function bake(par) {
  const key = [par.tail, par.hw, par.up, par.down].map((v) => v.toFixed(2)).join('_');
  if (bakes[key]) return bakes[key];
  const TP = tiedStrap(NP, POUT, DP, 0.85 + par.tail, -1, -0.85), TQ = tiedStrap(NQ, QOUT, DQ, 0.6 + par.tail, 1, 0.9);
  const ropes = [TP, TQ].map((T, r) => {
    const N = r ? NQ : NP, x = new Float64Array(N * 2), px = new Float64Array(N * 2);
    T.pts.forEach((v, i) => { x[2 * i] = px[2 * i] = v[0]; x[2 * i + 1] = px[2 * i + 1] = v[1]; });
    return { N, x, px, T, ds: T.ds, pegs: [], ax: T.ax, ay: YRUN };
  });
  const frames = new Float32Array((NF + 1) * (NP + NQ) * 2), pegLog = [];
  const R1 = 0.6, FEED = 0.7;
  // Where the finger has to get to for the whole of P's tail to run out round its peg.
  const fy1 = -Math.min(2.8, par.up - 1.0);
  let fx1 = -1;
  { const need = TP.ds * (NP - 1) + 0.4; const A = [TP.ax + FEED, YRUN], T = [0.2, YRUN];
    while (fx1 > -(par.hw + 6) && Math.hypot(fx1 - A[0], fy1 - A[1]) + Math.hypot(fx1 - T[0], fy1 - T[1]) < need) fx1 -= 0.05; }
  const store = (fi) => {
    let o = fi * (NP + NQ) * 2;
    for (const rp of ropes) for (let i = 0; i < rp.N * 2; i++) frames[o++] = rp.x[i];
  };
  store(0);
  for (let fi = 1; fi <= NF; fi++) {
    tl.progress(fi / NF);
    const ring = S.ring, fall = 0;
    const P = ropes[0], Q = ropes[1];
    P.ax = TP.ax + FEED * S.feed; Q.ax = TQ.ax - FEED * S.feed;
    const rr = lerp(0.05, R1, ring);
    const hP = [lerp(-0.116, 0.2, ring), YRUN + rr, rr], hQ = [lerp(0.032, -0.2, ring), YRUN + rr, rr * (1 - S.qshut)];
    const gP = [-0.62, lerp(0.8, 1.75, ring), 0.3 * ring], gQ = [0.62, lerp(0.8, 1.75, ring), 0.3 * ring * (1 - S.qshut)];
    const u = S.pull, f0 = [-0.3, YRUN + 0.3];
    const fg = [lerp(f0[0], fx1, u * u * (3 - 2 * u)), lerp(f0[1], fy1, Math.sin(u * Math.PI / 2)), 0.3 * S.fr * (1 - S.back)];
    P.pegs = [hP, gP, fg]; Q.pegs = [hQ, gQ];
    pegLog[fi] = [hP, gP, fg, hQ, gQ].map((v) => v.slice());
    const hold = S.hold;
    for (let sub = 0; sub < SUB; sub++) {
      for (const rp of ropes) {
        const { N, x, px, ds, T } = rp;
        for (let i = 1; i < N; i++) {
          const j = 2 * i, vx = (x[j] - px[j]) * DAMP, vy = (x[j + 1] - px[j + 1]) * DAMP + GRAV;
          px[j] = x[j]; px[j + 1] = x[j + 1]; x[j] += vx; x[j + 1] += vy;
        }
        for (let it = 0; it < ITER; it++) {
          x[0] = rp.ax; x[1] = rp.ay;
          for (let i = 0; i < N - 1; i++) {
            const j = 2 * i, dx = x[j + 2] - x[j], dy = x[j + 3] - x[j + 1], d = Math.hypot(dx, dy) || 1e-9, c = (d - ds) / d;
            if (i === 0) { x[j + 2] -= dx * c; x[j + 3] -= dy * c; }
            else { x[j] += dx * c * 0.5; x[j + 1] += dy * c * 0.5; x[j + 2] -= dx * c * 0.5; x[j + 3] -= dy * c * 0.5; }
          }
          for (let i = 0; i < N - 2; i++) {
            const j = 2 * i, dx = x[j + 4] - x[j], dy = x[j + 5] - x[j + 1], d = Math.hypot(dx, dy) || 1e-9;
            if (d < 2 * ds) { const c = ((d - 2 * ds) / d) * BEND * 0.5; if (i > 0) { x[j] += dx * c; x[j + 1] += dy * c; } x[j + 4] -= dx * c; x[j + 5] -= dy * c; }
          }
          for (const pg of rp.pegs) {
            const r = pg[2]; if (r < 0.01) continue;
            for (let i = 1; i < N; i++) {
              const j = 2 * i, dx = x[j] - pg[0], dy = x[j + 1] - pg[1], d2 = dx * dx + dy * dy;
              if (d2 < r * r) { const d = Math.sqrt(d2) || 1e-9, k = r / d; x[j] = pg[0] + dx * k; x[j + 1] = pg[1] + dy * k; }
            }
          }
          if (hold > 0) for (let i = 0; i < N; i++) { x[2 * i] += (T.pts[i][0] - x[2 * i]) * hold; x[2 * i + 1] += (T.pts[i][1] - x[2 * i + 1]) * hold; }
        }
        x[0] = rp.ax; x[1] = rp.ay;
      }
    }
    store(fi);
  }
  return (bakes[key] = { frames, TP, TQ, pegLog });
}

const dbgG = DEBUG ? el('g', {}) : null;
const dbgPaths = DEBUG ? ['#0ff', '#ff0', '#0f0'].map((c) => el('path', { fill: 'none', stroke: c, 'stroke-width': 1.5 }, dbgG)) : null;

function jacket(W, H, p, t, kx, by, open) {
  const pad = Math.round(Math.max(W, H) * 0.25);
  const xt = kx + Math.min(by * Math.tan(rad(22)), W * 0.27);
  const xb = kx - Math.min((H - by) * Math.tan(rad(9)), W * 0.1);
  const S0 = [xt, -pad], S1 = [kx, by], S2 = [xb, H + pad];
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
  const overD = `M${f(S0[0])} ${S0[1]}L${W + pad} ${-pad}L${W + pad} ${H + pad}L${f(S2[0])} ${S2[1]}L${f(S1[0])} ${f(S1[1])}Z`;
  set(overFill, 'd', overD); set(overWeave, 'd', overD);
  set(collar, 'd', `M${f(S0[0])} ${S0[1]}L${f(S0[0] + cw)} ${S0[1]}L${f(S1[0] + cw)} ${f(S1[1])}L${f(S2[0] + cw)} ${S2[1]}L${f(S2[0])} ${S2[1]}L${f(S1[0])} ${f(S1[1])}Z`);
  collarStitch.forEach((s, i) => {
    const o = cw * (0.14 + i * 0.25);
    set(s, 'd', `M${f(S0[0] + o)} ${S0[1]}L${f(S1[0] + o)} ${f(S1[1])}L${f(S2[0] + o)} ${S2[1]}`);
  });
  const seamD = `M${f(S0[0])} ${S0[1]}L${f(S1[0])} ${f(S1[1])}L${f(S2[0])} ${S2[1]}`;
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
  return underX;
}

function render(W, H, p) {
  p = clamp(p, 0, 1);
  tl.progress(p);
  set(svg, 'viewBox', '0 0 ' + W + ' ' + H);
  const t = Math.round(clamp(Math.min(W, H) * 0.085, 44, 86));
  const kx = W / 2;
  const HINT = 84, SIN = Math.sin(rad(58));
  const by = Math.max(H * 0.3, Math.min(H * 0.48, H - HINT - 0.75 * t - 3.8 * t * SIN));
  const TAIL = clamp((H - HINT - by - 0.75 * t) / SIN, 2.9 * t, 4.6 * t);
  step = Math.max(6, t * 0.16);
  const underX = jacket(W, H, p, t, kx, by, S.open);
  const B = bake({ tail: TAIL / t, hw: W / 2 / t, up: by / t, down: (H - by) / t });
  tl.progress(p);
  const KX = kx, KY = by + 0.05 * t;
  const K = (x, y) => [KX + x * t, KY + y * t];

  // The two straps at p, as screen points.
  const fi = Math.min(NF - 1e-9, p * NF), i0 = Math.floor(fi), a = fi - i0, per = (NP + NQ) * 2;
  const o0 = i0 * per, o1 = o0 + per, F = B.frames;
  const strandOf = (off, N) => {
    const pts = [];
    for (let i = 0; i < N; i++) {
      const j = off + 2 * i;
      pts.push([KX + (F[o0 + j] + (F[o1 + j] - F[o0 + j]) * a) * t, KY + (F[o0 + j + 1] + (F[o1 + j + 1] - F[o0 + j + 1]) * a) * t]);
    }
    return pts;
  };
  const Pp = strandOf(0, NP), Qp = strandOf(NP * 2, NQ);

  // w1: the middle of the belt.
  const w1 = trace(-2 * t, by, 0, [{ along: (x) => by, to: W + 2 * t }]);
  strokePiece(pieces.w1, slice(w1, 0, w1.total), t);

  const tied = p === 0;
  const yo = by - 0.07 * t;
  // The runs along the band, out to each strap's anchor.
  const pRun = trace(-9 * t, yo, 0, [{ len: (tied ? KX - 0.85 * t : Pp[0][0]) + 9 * t }]);
  const qRun = trace(W + 9 * t, yo, Math.PI, [{ len: W + 9 * t - (tied ? KX + 0.3 * t : Qp[0][0]) }]);
  drawRange(pieces.p0, pRun, 0, pRun.total, pRun.total + 1, t, false);
  drawRange(pieces.qRun, qRun, 0, qRun.total, qRun.total + 1, t, false);
  const Pl = measure(Pp), Ql = measure(Qp);
  if (tied) {
    const pTail = trace(K(POUT[0], POUT[1])[0], K(POUT[0], POUT[1])[1], rad(122), [{ len: 0.85 * t }, { hang: TAIL, to: rad(90 + 0.45 * 32), k: 0 }]);
    const qTail = trace(K(QOUT[0], QOUT[1])[0], K(QOUT[0], QOUT[1])[1], rad(58), [{ len: 0.6 * t }, { hang: TAIL, to: rad(90 - 0.45 * 32), k: 0 }]);
    drawRange(pieces.pT, pTail, 0, pTail.total, pTail.total, t, false);
    drawRange(pieces.qT, qTail, 0, qTail.total, qTail.total, t, true);
    drawRange(pieces.band, qTail, 0, 0, 0, t, false);
  } else {
    drawRange(pieces.band, Ql, 0, Ql.total * 0.3, Ql.total, t, true);
    drawRange(pieces.pT, Pl, 0, Pl.total, Pl.total, t, false);
    drawRange(pieces.qT, Ql, Ql.total * 0.3 - 2, Ql.total, Ql.total, t, true);
  }

  // The knot art (tight only, for now).
  const loosen = S.loosen;
  if (loosen >= 1) set(knotG, 'display', 'none');
  else {
    set(knotG, 'display', 'inline');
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
    knotParts.forEach((k, i) => {
      const shape = closedPath(knotArt[i].outline);
      set(knotShadows[i], 'd', shape);
      set(knotShadows[i], 'transform', 'translate(0 ' + f(t * 0.1) + ')');
      set(k.body, 'd', shape); set(k.rim, 'd', shape); set(k.clip, 'd', shape);
      strokePiece(k.piece, openPath(knotArt[i].strap), t * KNOT.straps[i][1]);
      if (k.shade) set(k.shade, 'fill-opacity', (0.75 * (1 - loosen)).toFixed(3));
      if (k.hollow) set(k.hollow, 'fill-opacity', (0.75 * (1 - loosen)).toFixed(3));
    });
  }
  if (DEBUG) {
    set(dbgPaths[0], 'd', openPath(Pp)); set(dbgPaths[1], 'd', openPath(Qp));
    const pl = B.pegLog[Math.max(1, Math.round(p * NF))] || [];
    let d = '';
    pl.forEach((g) => { if (g[2] > 0.01) { const c = K(g[0], g[1]), r = g[2] * t; d += `M${f(c[0] - r)} ${f(c[1])}a${f(r)} ${f(r)} 0 1 0 ${f(2 * r)} 0a${f(r)} ${f(r)} 0 1 0 ${f(-2 * r)} 0`; } });
    set(dbgPaths[2], 'd', d);
  }
  return { underX, t, by, kx, strands: [{ id: 'P', pts: Pp }, { id: 'Q', pts: Qp }] };
}
return { render: render };
};
