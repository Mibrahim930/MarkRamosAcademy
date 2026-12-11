// guide: the belt untied as straps laid along evolving guide curves.
//
// THE STORY. Two end straps lie on the band (w1), each drawn whole, its fixed length laid
// along a centreline rebuilt every frame from scalars on one GSAP timeline (time = p).
//   A, the BAR strap (checker id Q): from the left along the band, up over a hump at the knot,
//      down to the lower right as the bar tail.
//   B, the PLAIN strap (id P): from the right along the band, down BEHIND A's tail to a fold
//      (the foot), up the FRONT of A (the wrap), over the top, down BEHIND A, out lower left.
//   So B goes under, over, under A: three crossings. Tied, the three puffy folds of the knot
//   art stand for A's rise, B's wrap and B's tail root.
// 0 - 0.14  LOOSEN. The folds ride on their stretches of strap as these ease apart, and relax
//      into plain strap; the wrap stands up into a loop round A. The loop's length comes out
//      of the plain tail, which slides up as the loop grows.
// 0.12 - 0.25  PULL THROUGH. The loop is hooked upward and widens; the plain tail runs up
//      behind A and the band, over the top of the loop: what the tail loses the loop gains.
//      The tip passes behind A last and comes up clear on the far side (two crossings gone).
// 0.25 - 0.37  FALL. Let go, B's free length falls over to the left in front of the band and
//      swings in to hang from behind A's tail: one crossing left, the X, A in front.
// 0.36 - 0.52  UNCROSS. A's tail swings left and B's right, passing each other (A in front all
//      the way); each hangs from its own side, tips trailing, with a damped settle. The bar
//      travels with A from lower right to hang at the left.
// 0.44 - 0.76  the band slackens and the whole belt falls;  0.64 - 1  the jacket opens.
// Stacking, back to front: band, B up to the foot (b1), B past the top of the loop (b3), A,
// B's front stretch (b2). It changes twice, both times where B is clear of A: at P_OUT the
// end that has come through joins the front stretch; at P_FLAT all of B goes behind A.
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

  // n points round the outline of the stretch s0..s1 of a centreline, w wide.
  function stretchOutline(line, s0, s1, w, n) {
    const m = 16, L = [], R = [];
    for (let i = 0; i <= m; i++) {
      const s = s0 + ((s1 - s0) * i) / m, q = pointAt(line, s), q1 = pointAt(line, s - 1.5), q2 = pointAt(line, s + 1.5);
      let dx = q2[0] - q1[0], dy = q2[1] - q1[1];
      const d = Math.hypot(dx, dy) || 1;
      dx = (dx / d) * (w / 2); dy = (dy / d) * (w / 2);
      L.push([q[0] - dy, q[1] + dx]); R.push([q[0] + dy, q[1] - dx]);
    }
    const ring = L.concat(R.reverse());
    ring.push(ring[0]);
    const line2 = measure(ring), out = [];
    for (let i = 0; i < n; i++) out.push(pointAt(line2, (line2.total * i) / n));
    return out;
  }
  const linePts = (line, s0, s1, n) => { const out = []; for (let i = 0; i < n; i++) out.push(pointAt(line, s0 + ((s1 - s0) * i) / (n - 1))); return out; };

  // The choreography: one paused timeline, one second long, so time = p.
  const gsap = (libs && libs.gsap) || window.gsap;
  const S = {
    loosen: 0, slack: 0, D: 0, open: 0,
    // bar strap (from the left)
    ax: -0.85, hx: 0.1, hy: -0.1, hr: 0, v: 0, al: 0.553, ath: 58, ato: 75.6, ak: 0,
    // plain strap (from the right)
    bx: 0.3, rb: 0, fx: 0.06, fy: 0.68, fr: 0, phi: 0, da: 0, beta: 180, rho: 0, u: 0, dn: 0.577, bto: 104.4, bk: 0,
    pull: 0, ua: 0, cl: 0.3, amin: 0.4, sp: 0, top: 1.25, rho2: 1.7, align: 0,
  };
  const S0 = Object.assign({}, S);
  const tl = gsap.timeline({ paused: true, defaults: { ease: 'none', immediateRender: false } });
  tl.to({}, { duration: 1 }, 0);
  // key(prop, [[p, value, ease into it], ...]) chains tweens from the tied value.
  const key = (prop, ks) => {
    let from = S0[prop], t0 = 0;
    ks.forEach((k) => {
      if (k[0] > t0 && k[1] !== from) { const a = {}, b = { duration: k[0] - t0, ease: k[2] || 'power2.inOut' }; a[prop] = from; b[prop] = k[1]; tl.fromTo(S, a, b, t0); }
      else if (k[0] <= t0) { t0 = k[0]; return; }
      from = k[1]; t0 = k[0];
    });
  };
  // p:      0 ......... 0.14   0.12 ..... 0.25   0.25 ..... 0.37   0.36 ..... 0.52   0.48 .. 0.76   0.64 .. 1
  //         loosen             pull through      fall over         uncross, hang     slacken, drop  jacket
  tl.addLabel('loosen', 0);
  key('loosen', [[0, 0], [0.105, 1, 'sine.inOut']]);
  // BAR strap. hump: up as the loop opens, flat once the loop is lifted off it.
  key('v', [[0, 0], [0.14, 1]]);
  key('hr', [[0, 0], [0.14, 0.55], [0.36, 0.55], [0.5, 0.8]]);
  key('hy', [[0, S0.hy], [0.14, -0.7], [0.16, -0.7], [0.3, -0.12, 'sine.inOut']]);
  key('hx', [[0, S0.hx], [0.14, 0], [0.29, 0], [0.37, -0.45, 'sine.inOut'], [0.5, -0.85, 'sine.inOut']]);
  key('ax', [[0.3, S0.ax], [0.5, -1.9, 'sine.inOut']]);
  key('al', [[0.3, S0.al], [0.48, 1.0, 'sine.inOut']]);
  key('ath', [[0, 58], [0.14, 66], [0.25, 66], [0.36, 60, 'sine.inOut'], [0.455, 93, 'sine.inOut'], [0.53, 90, 'sine.inOut']]);
  key('ato', [[0, 75.6], [0.14, 82], [0.27, 82], [0.375, 72, 'sine.inOut'], [0.49, 96, 'sine.inOut'], [0.565, 88.5, 'sine.inOut'], [0.63, 90, 'sine.inOut']]);
  key('ak', [[0, 0], [0.14, 0.3], [0.34, 0.3], [0.4, 0.16, 'sine.inOut']]);
  // PLAIN strap.
  tl.addLabel('pull', 0.12);
  key('u', [[0, 0], [0.14, 1]]);
  key('rb', [[0, 0], [0.14, 0.4], [0.36, 0.4], [0.5, 0.8]]);
  key('fr', [[0, 0], [0.14, 0.4], [0.36, 0.4], [0.5, 0.8]]);
  key('fx', [[0, S0.fx], [0.14, -0.35], [0.27, -0.35], [0.36, -0.2, 'sine.inOut'], [0.455, 0.97, 'sine.inOut'], [0.53, 0.85, 'sine.inOut']]);
  key('fy', [[0, S0.fy], [0.14, 1.0], [0.27, 1.0], [0.36, 1.3, 'sine.inOut'], [0.5, 1.7, 'sine.inOut']]);
  key('bx', [[0.26, S0.bx], [0.36, 0.45, 'sine.inOut'], [0.5, 0.85, 'sine.inOut']]);
  key('da', [[0, 0], [0.14, 0.75]]);
  key('rho', [[0, 0], [0.14, 0.65, 'power2.out']]);
  key('phi', [[0, 0], [0.14, -8], [0.25, 7, 'sine.inOut'], [0.28, 5, 'sine.in'], [0.38, -148, 'sine.inOut'], [0.5, -173, 'back.out(1.6)']]);
  key('pull', [[0.12, 0], [0.25, 1, 'sine.inOut']]);
  tl.addLabel('fall', 0.25);
  key('ua', [[0.25, 0], [0.325, 1, 'sine.inOut']]);
  key('beta', [[0.275, 180], [0.385, 0, 'sine.inOut']]);
  key('dn', [[0.25, S0.dn], [0.31, 0.05, 'sine.inOut']]);
  key('sp', [[0.33, 0], [0.365, 1.4, 'sine.inOut']]);
  key('bto', [[0, 104.4], [0.14, 93], [0.31, 93], [0.375, 110, 'sine.inOut'], [0.485, 84, 'sine.inOut'], [0.56, 91.5, 'sine.inOut'], [0.63, 90, 'sine.inOut']]);
  key('bk', [[0, 0], [0.14, 0.3], [0.25, 0.3], [0.31, 0.7, 'sine.inOut'], [0.38, 0.16, 'sine.inOut']]);
  key('align', [[0.335, 0], [0.375, 1, 'sine.inOut']]);
  tl.addLabel('uncross', 0.36);
  tl.addLabel('drop', 0.48);
  key('slack', [[0.44, 0], [0.6, 1]]);
  key('D', [[0.5, 0], [0.76, 1, 'power2.in']]);
  tl.addLabel('jacket', 0.64);
  key('open', [[0.64, 0], [0.98, 1, 'sine.inOut']]);
  // When the plain strap's stacking changes: its end is out from behind the bar
  // strap; later, hanging clear of it, all of it goes behind.
  const P_OUT = 0.25, P_FLAT = 0.37;

  let tied = null; // the tied pose's fixed numbers for one screen size

  // Both straps' centrelines for one state of the shape numbers.
  function build(St, g) {
    const t = g.t, K = (x, y) => [g.KX + x * t, g.KY + y * t], yo = g.yo;
    // BAR strap: along the band from the left, up over the hump, down as the bar tail.
    const aRun = trace(-9 * t, yo(-9 * t), 0, [{ along: yo, to: g.KX + St.ax * t }]);
    const aN0 = aRun.pts[aRun.pts.length - 1];
    const aN1 = K(St.hx + g.hxAdj * (1 - St.v), St.hy);
    const aDir = dir(St.ath), aR0 = K(0.079, 0.0986);
    const aR = [lerp(aR0[0], aN1[0] + St.al * t * aDir[0], St.v), lerp(aR0[1], aN1[1] + St.al * t * aDir[1], St.v)];
    const aPts = aRun.pts.slice(0, -1), aMid = [];
    poly([[aN0[0], aN0[1], 0], [aN1[0], aN1[1], St.hr * t], aR], aPts, aMid);
    const sRiseA = aRun.total, sHumpA = lenTo(aPts, aMid[1]), sRootA = lenTo(aPts, aPts.length - 1);
    const aTail = trace(aR[0], aR[1], rad(St.ath), [{ len: 0.6 * t }, { hang: Math.max(0, g.LA - sRootA - 0.6 * t), to: rad(St.ato), k: St.ak / t }]);
    const A = measure(aPts.concat(aTail.pts.slice(1)));

    // PLAIN strap: along the band from the right, down behind to the foot, up the
    // front (the wrap), over the top, down behind the bar strap, out as the plain tail.
    const bRun = trace(g.W + 9 * t, yo(g.W + 9 * t), Math.PI, [{ along: yo, to: g.KX + St.bx * t }]);
    const bNb = bRun.pts[bRun.pts.length - 1], bF = K(St.fx, St.fy);
    // (Where there is little room above the belt the loop leans over the knot, which lets it stand lower.)
    const phi = lerp(g.phi0 + St.phi + 22 * g.short * St.pull * (1 - St.ua), (Math.atan2(bF[1] - bNb[1], bF[0] - bNb[0]) * 180) / Math.PI, St.align), bUp = dir(phi);
    const leg = (aL) => { const T = [bF[0] + aL * bUp[0], bF[1] + aL * bUp[1]], pts = bRun.pts.slice(0, -1), mid = []; poly([[bNb[0], bNb[1], St.rb * t], [bF[0], bF[1], St.fr * t], T], pts, mid); return { T, pts, mid }; };
    let aLen = (g.a0 + St.da) * t, rho = St.rho * t, lg = leg(aLen);
    if (St.pull > 0 || St.ua > 0) {
      // pull: the loop is drawn up until its sides stand `top` above the knot, and
      // made as wide as it takes for the tip to come `cl` past the top of it.
      // (On a narrow screen the loop is kept narrower and stands taller instead.)
      let aP = Math.max(0.8 * t, ((St.fy + St.top - 1.3 * g.short) * t) / Math.max(0.5, -bUp[1]));
      const lp = leg(aP), rhoMax = ((g.W / (2 * t) + St.fx - 0.8) / 2) * t;
      let rhoP = Math.max(0.5 * t, (g.LB - lenTo(lp.pts, lp.pts.length - 1) - St.cl * t) / Math.PI);
      if (rhoP > rhoMax) { aP += (rhoP - rhoMax) * Math.PI; rhoP = rhoMax; }
      aLen = lerp(lerp(aLen, aP, St.pull), St.amin * t, St.ua);
      rho = lerp(lerp(rho, rhoP, St.pull), Math.min(St.rho2 * t, rhoMax - 0.2 * t), St.ua);
      lg = leg(aLen);
    }
    const bT = lg.T, bPts = lg.pts, bMid = lg.mid;
    const sRunB = bRun.total, sFootB = lenTo(bPts, bMid[1]), sTopB = lenTo(bPts, bPts.length - 1);
    const arc = trace(bT[0], bT[1], rad(phi), [{ turn: -rad(St.beta), r: rho }]);
    const bE = arc.pts[arc.pts.length - 1], psi = phi - St.beta, bDn = dir(psi);
    const bR0 = K(-0.085, -0.024);
    const bR = [lerp(bR0[0], bE[0] + St.dn * t * bDn[0], St.u), lerp(bR0[1], bE[1] + St.dn * t * bDn[1], St.u)];
    const bth = lerp(122, psi, St.u);
    const sApexB = sTopB + arc.total / 2, sRootB = sTopB + arc.total + Math.hypot(bR[0] - bE[0], bR[1] - bE[1]);
    const bTail = trace(bR[0], bR[1], rad(bth), [{ len: 0.85 * t }, { hang: Math.max(0, g.LB - sRootB - 0.85 * t), to: rad(St.bto), k: St.bk / t }]);
    const B = measure(bPts.concat(arc.pts.slice(1), bTail.pts));
    // The three stretches the knot's folds stand for: [line, from, to, frame points].
    const faces = [
      [A, sRiseA - 0.25 * t, sHumpA, aN0, aN1],
      [B, sRootB + 0.5 * t, sRootB + 1.9 * t, pointAt(B, sRootB + 0.5 * t), pointAt(B, sRootB + 1.9 * t)],
      [B, sFootB, sTopB, bF, bT],
    ];
    return { A, B, sRiseA, sRootA, sRunB, sFootB, sTopB, sApexB, sRootB, faces, ovF: St.fr * t > 4 ? 3 : 0, ovA: arc.total > 12 ? 4 : 0 };
  }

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
    set(seamG, 'opacity', f(1 - seg(open, 0, 0.04)));
    set(seamG, 'transform', `translate(${f(overX - underX)} 0)`);
    set(over, 'transform', `translate(${f(overX)} 0)`);
    set(under, 'transform', `translate(${f(underX)} 0)`);

    // The band
    const slack = t * 0.32 * S.slack;
    const half = W / 2 + 2 * t;
    const dip = (x, s) => s * Math.max(0, 1 - ((x - kx) / half) * ((x - kx) / half));
    const sagD = slack + D * t * 2.6;
    const yw = (x) => by + dip(x, sagD);
    const yo = (x) => by - 0.07 * t + dip(x, slack * 0.3 + sagD);
    const w1 = trace(-2 * t, by, 0, [{ along: (x) => by + dip(x, sagD), to: W + 2 * t }]);
    strokePiece(pieces.w1, slice(w1, 0, w1.total), t);
    const fallY = D * (H - by + 2 * t), fallR = D * -7;
    set(beltG, 'transform', `translate(0 ${f(fallY)}) rotate(${f(fallR)} ${f(kx)} ${f(by)})`);

    const KX = kx, KY = yw(kx) + 0.05 * t;

    // The tied pose's fixed numbers: the hidden corners are nudged so the stitch
    // rows run unbroken from each strap's start to its tip, and each strap's length.
    if (!tied || tied.W !== W || tied.H !== H) {
      const y0 = by - 0.07 * t, ky = by + 0.05 * t, k0 = (x, y) => [kx + x * t, ky + y * t];
      const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
      const solve = (fn) => { const want = (9 - (fn(0) % 9)) % 9; let lo = 0, hi = 0.3 * t; for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; if (fn(m) - fn(0) < want) lo = m; else hi = m; } return (lo + hi) / 2; };
      const aN0 = [kx - 0.85 * t, y0], aR = k0(0.079, 0.0986), aRun = kx - 0.85 * t + 9 * t;
      const aLen = (d) => { const n1 = k0(S0.hx, S0.hy); n1[0] += d; return aRun + dist(aN0, n1) + dist(n1, aR); };
      const da = solve(aLen);
      const bNb = [kx + 0.3 * t, y0], bF = k0(S0.fx, S0.fy), bR = k0(-0.085, -0.024), bRun = W + 9 * t - (kx + 0.3 * t);
      const bLen = (d) => { const tp = k0(-0.06, -0.3); tp[1] -= d; return bRun + dist(bNb, bF) + dist(bF, tp) + dist(tp, bR); };
      const db = solve(bLen);
      const tp = k0(-0.06, -0.3); tp[1] -= db;
      tied = { W, H, t, nar: 0, short: 0, KX: kx, KY: ky, yo: (x) => y0, hxAdj: da / t, LA: aLen(da) + 0.6 * t + TAIL, LB: bLen(db) + 0.85 * t + TAIL, sRefA: aLen(da), sRefB: bLen(db),
        phi0: 360 + Math.atan2(tp[1] - bF[1], tp[0] - bF[0]) * 180 / Math.PI, a0: dist(bF, tp) / t };
      // Where each fold's stretch of strap lies while tied: [centre x, y, angle].
      tied.frames = build(S0, tied).faces.map((fc) => [(fc[3][0] + fc[4][0]) / 2 - kx, (fc[3][1] + fc[4][1]) / 2 - ky, Math.atan2(fc[4][1] - fc[3][1], fc[4][0] - fc[3][0])]);
    }
    const LA = tied.LA, LB = tied.LB;
    const G = build(S, { W, t, KX, KY, yo, nar: clamp((4.5 - W / (2 * t)) / 0.9, 0, 1), short: clamp((3.6 - by / t) / 0.6, 0, 1), hxAdj: tied.hxAdj, LA, LB, phi0: tied.phi0, a0: tied.a0 });
    const A = G.A, B = G.B, eA = Math.min(LA, A.total), eB = Math.min(LB, B.total);

    // Back to front: the plain strap up to the foot; its far end, behind the bar
    // strap; the bar strap; the plain strap's front stretch (the wrap, the loop).
    const out = p >= P_OUT, flat = p >= P_FLAT;
    const sSplit = flat ? eB : G.sFootB + S.sp * t, sBack = out ? eB : G.sApexB;
    // (Exactly tied, the stretches inside the knot are left out: a few pixels of
    // them would show through the chinks between the folds.)
    const shut = S.loosen <= 0;
    drawRange(pieces.b1, B, 0, shut ? G.sRunB : sSplit, eB, t, false); dashOff(pieces.b1, 0, tied.sRefB);
    drawRange(pieces.aLow, A, shut ? G.sRootA : 0, shut ? eA : 0, eA, t, true); dashOff(pieces.aLow, G.sRootA, tied.sRefA);
    const s3 = shut ? G.sRootB : sBack - G.ovA;
    drawRange(pieces.b3, B, s3, eB, eB, t, false); dashOff(pieces.b3, s3, tied.sRefB);
    drawRange(pieces.a, A, 0, shut ? G.sRiseA : eA, eA, t, true); dashOff(pieces.a, 0, tied.sRefA);
    drawRange(pieces.b2, B, sSplit - G.ovF, shut ? 0 : sBack, eB, t, false); dashOff(pieces.b2, sSplit - G.ovF, tied.sRefB);

    // The knot. Tied, its three folds are drawn puffy; each rides on its own
    // stretch of strap (turning and travelling with it) and relaxes into it.
    const loosen = S.loosen;
    if (loosen >= 1) {
      set(knotG, 'display', 'none');
    } else {
      set(knotG, 'display', 'inline');
      if (knotT !== t) {
        knotT = t;
        const sc = (d) => d.replace(/-?\d*\.?\d+/g, (n) => f(n * t));
        knotArt = NAMES.map((name, i) => { const strap = sample(sc(KNOT.straps[i][0]), 12, false); return { outline: sample(sc(KNOT[name]), 120, true), strap, strap24: linePts(measure(strap), 0, measure(strap).total, 24) }; });
        knotParts.forEach((k) => {
          if (k.shade) { k.shade.setAttribute('d', sc(KNOT.wrap)); k.shade.setAttribute('transform', 'translate(' + f(-t * 0.055) + ' ' + f(t * 0.02) + ')'); }
          if (k.hollow) k.hollow.setAttribute('d', sc(KNOT.hollow));
        });
      }
      set(knotG, 'transform', `translate(${f(KX)} ${f(KY)})`);
      const local = (v) => [v[0] - KX, v[1] - KY];
      const lam = loosen + (1 - loosen) * Math.pow(seg(loosen, 0.5, 0.86), 2);
      const crease = (1 - seg(loosen, 0.12, 0.6)).toFixed(3), shadeO = (0.75 * (1 - seg(loosen, 0, 0.6))).toFixed(3);
      knotParts.forEach((k, i) => {
        const fc = G.faces[i], fr0 = tied.frames[i];
        // The fold as drawn tied, carried along with its stretch of strap.
        const cx = (fc[3][0] + fc[4][0]) / 2 - KX, cy = (fc[3][1] + fc[4][1]) / 2 - KY;
        const da = Math.atan2(fc[4][1] - fc[3][1], fc[4][0] - fc[3][0]) - fr0[2], co = Math.cos(da), si = Math.sin(da);
        const carry = (v) => { const x = v[0] - fr0[0], y = v[1] - fr0[1]; return [cx + x * co - y * si, cy + x * si + y * co]; };
        const art = loosen > 0 ? knotArt[i].outline.map(carry) : knotArt[i].outline;
        let shape, lineD;
        if (loosen > 0) {
          const target = stretchOutline(fc[0], fc[1], fc[2], t, 120).map(local);
          shape = closedPath(between(art, matched(art, target), lam));
          let line = linePts(fc[0], fc[1] - 0.4 * t, fc[2] + 0.4 * t, 24).map(local);
          const as = knotArt[i].strap24.map(carry), first = as[0], last = as[23];
          const same = Math.hypot(first[0] - line[0][0], first[1] - line[0][1]) + Math.hypot(last[0] - line[23][0], last[1] - line[23][1]);
          const flip = Math.hypot(first[0] - line[23][0], first[1] - line[23][1]) + Math.hypot(last[0] - line[0][0], last[1] - line[0][1]);
          if (flip < same) line = line.reverse();
          lineD = openPath(between(as, line, lam));
        } else {
          shape = closedPath(art); lineD = openPath(knotArt[i].strap);
        }
        set(knotShadows[i], 'd', shape);
        set(knotShadows[i], 'transform', 'translate(0 ' + f(t * 0.1) + ')');
        set(knotShadows[i], 'fill-opacity', (0.2 * (1 - seg(loosen, 0.3, 1))).toFixed(3));
        set(k.body, 'd', shape); set(k.rim, 'd', shape); set(k.clip, 'd', shape);
        set(k.body, 'stroke-opacity', crease); set(k.rim, 'stroke-opacity', crease);
        strokePiece(k.piece, lineD, t * (KNOT.straps[i][1] + (1 - KNOT.straps[i][1]) * loosen));
        if (k.shade) { set(k.shade, 'fill-opacity', shadeO); if (loosen > 0) set(k.shade, 'transform', `translate(${f(cx - fr0[0] - t * 0.055)} ${f(cy - fr0[1] + t * 0.02)})`); else set(k.shade, 'transform', 'translate(' + f(-t * 0.055) + ' ' + f(t * 0.02) + ')'); }
        if (k.hollow) set(k.hollow, 'fill-opacity', shadeO);
      });
    }

    // The material, for the checker: fixed points along each strap.
    const cr = Math.cos(rad(fallR)), sr = Math.sin(rad(fallR));
    const strand = (line, L) => {
      const out = [];
      for (let i = 0; i < 140; i++) {
        const q = pointAt(line, (L * i) / 139), dx = q[0] - kx, dy = q[1] - by;
        out.push([kx + dx * cr - dy * sr, by + dx * sr + dy * cr + fallY]);
      }
      return out;
    };
    const strands = [{ id: 'P', pts: strand(B, LB) }, { id: 'Q', pts: strand(A, LA) }];
    if (DEBUG) {
      const dots = (st) => st.pts.map((q, i) => (i % 10 ? '' : `M${f(q[0] - 2)} ${f(q[1])}h4M${f(q[0])} ${f(q[1] - 2)}v4`)).join('');
      set(dbg, 'd', openPath(strands[0].pts) + dots(strands[0]));
      set(dbg2, 'd', openPath(strands[1].pts) + dots(strands[1]));
    }
    return { underX, t, by, kx, strands };
  }

return render;
          })();

return { render: render };
};
