// Belt intro, candidate "poses": the two end straps are fixed-length material moved through key poses.
window.createBelt = function (svg, libs) {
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
  ['w1', 'pLate', 'qEarly', 'pEarly', 'qLate'].forEach((k) => (pieces[k] = makePiece()));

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


  // ---------------- the belt's material ----------------
  const DEBUG = true;
  const N = 150; // segments in each end strap
  const AX = 3.2, YR = -0.12; // where each strap is pinned to the belt, in belt widths about the knot
  const dbg = DEBUG ? [el('path', { fill: 'none', stroke: '#0cf', 'stroke-width': 1.2 }), el('path', { fill: 'none', stroke: '#fc0', 'stroke-width': 1.2 })] : null;

  // A smooth curve through control points (Catmull-Rom), with the direction it
  // leaves and arrives in given where it joins a straight run.
  function sp(c, T0, T1, m) {
    m = m || 10;
    const n = c.length, out = [];
    const d0 = Math.hypot(c[1][0] - c[0][0], c[1][1] - c[0][1]), d1 = Math.hypot(c[n - 1][0] - c[n - 2][0], c[n - 1][1] - c[n - 2][1]);
    const pre = T0 ? [c[1][0] - 2 * d0 * T0[0], c[1][1] - 2 * d0 * T0[1]] : [2 * c[0][0] - c[1][0], 2 * c[0][1] - c[1][1]];
    const post = T1 ? [c[n - 2][0] + 2 * d1 * T1[0], c[n - 2][1] + 2 * d1 * T1[1]] : [2 * c[n - 1][0] - c[n - 2][0], 2 * c[n - 1][1] - c[n - 2][1]];
    for (let i = 0; i < n - 1; i++) {
      const a = i ? c[i - 1] : pre, b = c[i], d = c[i + 1], e = i + 2 < n ? c[i + 2] : post;
      for (let j = 0; j < m; j++) {
        const u = j / m, u2 = u * u, u3 = u2 * u;
        out.push([0, 1].map((k) => 0.5 * (2 * b[k] + (d[k] - a[k]) * u + (2 * a[k] - 5 * b[k] + 4 * d[k] - e[k]) * u2 + (3 * b[k] - a[k] - 3 * d[k] + e[k]) * u3)));
      }
    }
    out.push(c[n - 1]);
    return out;
  }
  const plen = (q) => { let L = 0; for (let i = 1; i < q.length; i++) L += Math.hypot(q[i][0] - q[i - 1][0], q[i][1] - q[i - 1][1]); return L; };
  // n + 1 points spaced L / n apart along a polyline from its start; a polyline
  // that is too short is carried straight on.
  function lay(q, L, n) {
    const out = [[q[0][0], q[0][1]]], ds = L / n;
    let i = 1, acc = 0, want = ds, px = q[0][0], py = q[0][1];
    while (out.length <= n) {
      let dx, dy, d;
      if (i < q.length) { dx = q[i][0] - px; dy = q[i][1] - py; d = Math.hypot(dx, dy); }
      else { const a = q[q.length - 2], b = q[q.length - 1]; dx = b[0] - a[0]; dy = b[1] - a[1]; const k = Math.hypot(dx, dy) || 1; dx = (dx / k) * 1e3; dy = (dy / k) * 1e3; d = 1e3; }
      if (acc + d >= want) {
        const k = (want - acc) / d;
        px += dx * k; py += dy * k; acc = want; want += ds;
        out.push([px, py]);
      } else { acc += d; px = q[i][0]; py = q[i][1]; i++; }
    }
    return out;
  }
  // How far along a polyline its nearest vertex to a point is.
  function sNear(q, v) {
    let best = 0, bd = Infinity, L = 0;
    for (let i = 0; i < q.length; i++) {
      if (i) L += Math.hypot(q[i][0] - q[i - 1][0], q[i][1] - q[i - 1][1]);
      const d = (q[i][0] - v[0]) * (q[i][0] - v[0]) + (q[i][1] - v[1]) * (q[i][1] - v[1]);
      if (d < bd) { bd = d; best = L; }
    }
    return best;
  }

  const C122 = [Math.cos(rad(122)), Math.sin(rad(122))], C58 = [Math.cos(rad(58)), Math.sin(rad(58))];
  const P_OUT = [-0.085, -0.024], Q_OUT = [0.079, 0.0986];
  // The key poses for tails tp and tq belt widths long. Each is a centreline in
  // belt widths about the knot, laid out as N + 1 material points; `cut` is how
  // far along the strap its stacking changes.
  let poseKey = '', POSES = null;
  function buildPoses(tp, tq) {
    const P = [], Q = [];
    const p0 = [[-AX, YR], [-0.85, YR], [0.05, -0.45], P_OUT, [P_OUT[0] + C122[0] * tp, P_OUT[1] + C122[1] * tp]];
    const q0 = [[AX, YR], [0.3, YR], [0.45, -0.35], Q_OUT, [Q_OUT[0] + C58[0] * tq, Q_OUT[1] + C58[1] * tq]];
    const LP = plen(p0), LQ = plen(q0);
    const add = (list, L, q, cutAt) => list.push({ pts: lay(q, L, N), cut: sNear(q, cutAt) });
    add(P, LP, p0, [0.05, -0.45]);
    add(Q, LQ, q0, [0.45, -0.35]);
    // Stage 1: the wrap opened into a loop, P through it.
    add(P, LP, [[-AX, YR]].concat(sp([[-2.2, YR], [-1.55, -0.5], [-0.9, -1.05], [-0.15, -1.1], [0.3, -0.6], [0.3, 0.05], [0.0, 0.75], [-0.3, 1.6], [-0.45, 2.6]], [1, 0])), [-0.15, -1.1]);
    add(Q, LQ, [[AX, YR]].concat(sp([[2.0, YR], [1.1, -0.1], [0.3, 0.08], [-0.6, -0.35], [-0.95, -1.05], [-0.5, -1.8], [0.3, -1.95], [0.95, -1.45], [1.08, -0.7], [0.98, 0.0], [1.05, 0.8], [1.3, 1.7], [1.5, 2.7]], [-1, 0])), [0.95, -1.45]);
    return { P, Q, LP, LQ, tp, tq };
  }
  // The strap at pose clock u: every material point passes smoothly through
  // its place in each key pose, then the points are drawn back to even spacing.
  function strapAt(poses, L, u, out) {
    const n = poses.length - 1;
    u = clamp(u, 0, n);
    const i = Math.min(n - 1, Math.floor(u)), x = u - i, x2 = x * x, x3 = x2 * x;
    const A = poses[Math.max(0, i - 1)].pts, B = poses[i].pts, C = poses[i + 1].pts, D = poses[Math.min(n, i + 2)].pts;
    const w0 = 0.5 * (-x3 + 2 * x2 - x), w1 = 0.5 * (3 * x3 - 5 * x2 + 2), w2 = 0.5 * (-3 * x3 + 4 * x2 + x), w3 = 0.5 * (x3 - x2);
    const raw = [];
    for (let k = 0; k <= N; k++) raw.push([w0 * A[k][0] + w1 * B[k][0] + w2 * C[k][0] + w3 * D[k][0], w0 * A[k][1] + w1 * B[k][1] + w2 * C[k][1] + w3 * D[k][1]]);
    return lay(raw, L, N);
  }
  const cutAt = (poses, u) => { const n = poses.length - 1; u = clamp(u, 0, n); const i = Math.min(n - 1, Math.floor(u)); return poses[i].cut + (poses[i + 1].cut - poses[i].cut) * (u - i); };

  // ---------------- the choreography ----------------
  const gsap = libs && libs.gsap;
  const st = { uP: 0, uQ: 0, D: 0, open: 0 };
  const tl = gsap.timeline({ paused: true });
  tl.to(st, { uP: 1, uQ: 1, duration: 0.15, ease: 'sine.inOut' }, 0);
  tl.to(st, { D: 1, duration: 0.32, ease: 'power1.in' }, 0.5);
  tl.to(st, { open: 1, duration: 0.35, ease: 'sine.inOut' }, 0.62);
  tl.to({}, { duration: 1 }, 0);

  function drawChunk(piece, line, s0, s1, t, withBar, phase) {
    drawRange(piece, line, s0, s1, line.total, t, withBar, false);
    const off = f((((s0 - phase) % 9) + 9) % 9);
    for (let i = 2; i < 8; i += 2) set(piece.strokes[i], 'stroke-dashoffset', off);
  }

  function render(W, H, p) {
    set(svg, 'viewBox', '0 0 ' + W + ' ' + H);
    const t = Math.round(clamp(Math.min(W, H) * 0.085, 44, 86));
    const kx = W / 2;
    const HINT = 84, SIN = Math.sin(rad(58));
    const by = Math.max(H * 0.3, Math.min(H * 0.48, H - HINT - 0.75 * t - 3.8 * t * SIN));
    const TAIL = clamp((H - HINT - by - 0.75 * t) / SIN, 2.9 * t, 4.6 * t);
    tl.progress(clamp(p, 0, 1));
    const D = st.D, open = st.open;
    step = Math.max(6, t * 0.16);

    // Jacket
    const pad = Math.round(Math.max(W, H) * 0.25);
    const xt = kx + Math.min(by * Math.tan(rad(22)), W * 0.27);
    const xb = kx - Math.min((H - by) * Math.tan(rad(9)), W * 0.1);
    const S0 = [xt, -pad], S1 = [kx, by], S2 = [xb, H + pad];
    // The under panel's edge runs the other way and is hidden until the jacket opens.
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
    // The lapel's shadow goes with the lapel, and is gone before a gap shows.
    const overX = open * (W - xb + 24);
    const underX = -open * (xu + 24);
    set(seamG, 'opacity', f(1 - seg(p, 0.62, 0.67)));
    set(seamG, 'transform', `translate(${f(overX - underX)} 0)`);
    set(over, 'transform', `translate(${f(overX)} 0)`);
    set(under, 'transform', `translate(${f(underX)} 0)`);

    // The middle of the belt.
    const half = W / 2 + 2 * t;
    const dip = (x, s) => s * Math.max(0, 1 - ((x - kx) / half) * ((x - kx) / half));
    const sagD = D * t * 2.6;
    const w1 = trace(-2 * t, by, 0, [{ along: (x) => by + dip(x, sagD), to: W + 2 * t }]);
    strokePiece(pieces.w1, slice(w1, 0, w1.total), t);
    set(beltG, 'transform', `translate(0 ${f(D * (H - by + 2 * t))}) rotate(${f(D * -7)} ${f(kx)} ${f(by)})`);

    const KX = kx, KY = by + 0.05 * t;
    const tp = 0.85 + TAIL / t, tq = 0.6 + TAIL / t, key = tp.toFixed(4);
    if (key !== poseKey) { poseKey = key; POSES = buildPoses(tp, tq); }
    const toScreen = (pts) => measure(pts.map((v) => [KX + v[0] * t, KY + v[1] * t + dip(KX + v[0] * t, sagD)]));
    const Pm = toScreen(strapAt(POSES.P, POSES.LP, st.uP)), Qm = toScreen(strapAt(POSES.Q, POSES.LQ, st.uQ));
    // Stitches keep their place on the material: counted from the screen edge
    // along the belt, and from the knot down each tail, as production does.
    const phP0 = -(KX - AX * t + 9 * t), phQ0 = -(W + 9 * t - KX - AX * t);
    const phPT = Pm.total - tp * t, phQT = Qm.total - tq * t;
    const tight = p <= 0;
    if (tight) {
      drawChunk(pieces.pEarly, Pm, 0, (AX - 0.85) * t, t, false, phP0);
      drawChunk(pieces.pLate, Pm, phPT, Pm.total, t, false, phPT);
      drawChunk(pieces.qEarly, Qm, 0, (AX - 0.3) * t, t, false, phQ0);
      drawChunk(pieces.qLate, Qm, phQT, Qm.total, t, true, phQT);
    } else {
      const cp = cutAt(POSES.P, st.uP) * t, cq = cutAt(POSES.Q, st.uQ) * t;
      drawChunk(pieces.pEarly, Pm, 0, cp, t, false, phP0);
      drawChunk(pieces.pLate, Pm, cp, Pm.total, t, false, phPT);
      drawChunk(pieces.qEarly, Qm, 0, cq, t, false, phQ0);
      drawChunk(pieces.qLate, Qm, cq, Qm.total, t, true, phQT);
    }
    if (DEBUG) [Pm, Qm].forEach((m, k) => {
      let d = tight ? 'M0 0' : openPath(m.pts);
      for (let i = 0; i <= N; i += 10) d += `M${f(m.pts[i][0] - 2)} ${f(m.pts[i][1])}h4M${f(m.pts[i][0])} ${f(m.pts[i][1] - 2)}v4`;
      set(dbg[k], 'd', d); set(dbg[k], 'transform', beltG.getAttribute('transform') || '');
    });

    // The knot, tied.
    if (!tight) set(knotG, 'display', 'none');
    else {
      set(knotG, 'display', 'inline');
      if (knotT !== t) {
        knotT = t;
        const sc = (d) => d.replace(/-?\d*\.?\d+/g, (n) => f(n * t));
        knotArt = NAMES.map((name, i) => ({ outline: sc(KNOT[name]), strap: sc(KNOT.straps[i][0]) }));
        knotParts.forEach((k, i) => {
          if (k.shade) { k.shade.setAttribute('d', sc(KNOT.wrap)); k.shade.setAttribute('transform', 'translate(' + f(-t * 0.055) + ' ' + f(t * 0.02) + ')'); k.shade.setAttribute('fill-opacity', 0.75); }
          if (k.hollow) { k.hollow.setAttribute('d', sc(KNOT.hollow)); k.hollow.setAttribute('fill-opacity', 0.75); }
        });
      }
      set(knotG, 'transform', `translate(${f(KX)} ${f(KY)})`);
      knotParts.forEach((k, i) => {
        const shape = closedPath(sample(knotArt[i].outline, 120, true));
        set(knotShadows[i], 'd', shape);
        set(knotShadows[i], 'transform', 'translate(0 ' + f(t * 0.1) + ')');
        set(k.body, 'd', shape); set(k.rim, 'd', shape); set(k.clip, 'd', shape);
        strokePiece(k.piece, openPath(sample(knotArt[i].strap, 12, false)), t * KNOT.straps[i][1]);
      });
    }
    const pin = (m) => m.pts.map((v) => [v[0], v[1]]);
    return { underX, t, by, kx, strands: [{ id: 'P', pts: pin(Pm) }, { id: 'Q', pts: pin(Qm) }] };
  }
  return { render };

};
