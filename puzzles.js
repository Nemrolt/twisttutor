// Pictures (and two scramble makers) for the puzzles that are not cubes: Skewb, Pyraminx, Megaminx and Clock.
// Skewb, Pyraminx and Megaminx are kept as coloured stickers in 3D; a move turns every sticker on one side of a cut.
(function () {
  'use strict';
  const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const unit = (a) => mul(a, 1 / Math.sqrt(dot(a, a)));
  const mid = (pts) => mul(pts.reduce(add), 1 / pts.length);
  function rot(p, ax, ang) { // turn a point around an axis through the centre
    const c = Math.cos(ang), s = Math.sin(ang);
    return add(add(mul(p, c), mul(cross(ax, p), s)), mul(ax, dot(ax, p) * (1 - c)));
  }
  function outward(pts) { return dot(cross(sub(pts[1], pts[0]), sub(pts[2], pts[0])), mid(pts)) < 0 ? pts.slice().reverse() : pts; }
  const sticker = (pts, c) => ({ p: outward(pts), c });
  function turn(st, axis, ang, inLayer) { for (const s of st) if (inLayer(dot(mid(s.p), axis))) s.p = s.p.map((q) => rot(q, axis, ang)); }
  const DEG = Math.PI / 180;
  const W = '#f4f4f4', Y = '#ffd500', G = '#1faa4b', B = '#1565d8', R = '#d92b2b', O = '#ff8a1c';

  // ----- Skewb: a cube; each face has a centre diamond and four corner triangles; the four moves turn a corner with half the cube
  function skewb(sarah) {
    const st = [], faces = [];
    for (const [n, c] of [[[0, 1, 0], W], [[0, -1, 0], Y], [[0, 0, 1], G], [[0, 0, -1], B], [[1, 0, 0], R], [[-1, 0, 0], O]]) {
      const u = [n[1], n[2], n[0]], v = cross(n, u);
      const at = (a, b) => add(n, add(mul(u, a), mul(v, b)));
      faces.push(outward([at(1, 1), at(-1, 1), at(-1, -1), at(1, -1)]));
      st.push(sticker([at(1, 0), at(0, 1), at(-1, 0), at(0, -1)], c));
      for (const [a, b] of [[1, 1], [-1, 1], [-1, -1], [1, -1]]) st.push(sticker([at(a, b), at(a, 0), at(0, b)], c));
    }
    const AX = { R: [1, -1, -1], U: [-1, 1, -1], L: [-1, -1, 1], B: [-1, -1, -1] };
    const TURN = { x: [1, 0, 0], y: [0, 1, 0], z: [0, 0, 1] }; // turning the whole puzzle
    // Sarah Strong's letters (sarah.cubing.net): you look at an edge of the cube; F, L and R are the top corners in front, on the left and on the right.
    // Her x, y, z treat the face on the front right as the front face.
    const SAX = { F: [1, 1, 1], L: [-1, 1, 1], R: [1, 1, -1] }, STURN = { x: [0, 0, -1], y: [0, 1, 0], z: [1, 0, 0] };
    const read = (t) => {
      const w = /^([xyz])(2|')?$/.exec(t);
      if (w) return { text: t, axis: (sarah ? STURN : TURN)[w[1]], ang: (w[2] === '2' ? 180 : w[2] ? 90 : -90) * DEG, sel: () => true, q: w[2] === '2' ? 2 : 1 };
      const m = (sarah ? /^([FLR])('?)$/ : /^([RULB])('?)$/).exec(t);
      return m && { text: t, axis: unit((sarah ? SAX : AX)[m[1]]), ang: (m[2] ? 120 : -120) * DEG, sel: (d) => d > 0, q: 1 };
    };
    return { st, faces, r: 1.75, read };
  }

  // ----- Pyraminx: four corners, each turns with two layers (capital letter) or as a tip alone (small letter)
  function pyraminx() {
    const k = 2 * Math.SQRT2 / 3, s = Math.sin(60 * DEG), c = Math.cos(60 * DEG);
    const V = { U: [0, 1, 0], L: [-k * s, -1 / 3, k * c], R: [k * s, -1 / 3, k * c], B: [0, -1 / 3, -k] };
    const st = [], faces = [];
    for (const [a, b, d, col] of [[V.U, V.L, V.R, G], [V.U, V.R, V.B, B], [V.U, V.B, V.L, R], [V.L, V.B, V.R, Y]]) {
      faces.push(outward([a, b, d]));
      const at = (i, j) => add(a, add(mul(sub(b, a), i / 3), mul(sub(d, a), j / 3)));
      for (let i = 0; i < 3; i++) for (let j = 0; i + j < 3; j++) {
        st.push(sticker([at(i, j), at(i + 1, j), at(i, j + 1)], col));
        if (i + j < 2) st.push(sticker([at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)], col));
      }
    }
    const read = (t) => {
      const w = /^Dw(['2]?)$/.exec(t); // Dw: everything below the top layer (the bottom face and its corner pieces), turned clockwise as seen from below
      if (w) return { text: t, axis: V.U, ang: (w[1] ? -120 : 120) * DEG, sel: (d) => d < 1 / 9, q: 1 };
      const m = /^([ULRBulrb])(['2]?)$/.exec(t); // a double turn is the same as a turn the other way
      if (!m) return null;
      const cut = m[1] !== m[1].toUpperCase() ? 5 / 9 : 1 / 9; // small letter = only the tip
      return { text: t, axis: V[m[1].toUpperCase()], ang: (m[2] ? 120 : -120) * DEG, sel: (d) => d > cut, q: 1 };
    };
    return { st, faces, r: 1.05, lift: 0.18, read };
  }

  // ----- Megaminx: twelve five-sided faces, 11 stickers each. Scrambles only use R++ R-- D++ D-- U U'.
  function megaminx(std) { // std: the letters speedsolvers use for last-layer algorithms (U R L F BR BL DR, turns of the whole puzzle)
    const f = (1 + Math.sqrt(5)) / 2, al = Math.atan(1 / f), ca = Math.cos(al), sa = Math.sin(al);
    const tilt = (p) => [p[0], p[1] * ca - p[2] * sa, p[1] * sa + p[2] * ca]; // puts one face on top and one in front
    const verts = [], normals = [];
    for (const a of [-1, 1]) for (const b of [-1, 1]) {
      for (const d of [-1, 1]) verts.push([a, b, d]);
      verts.push([0, a / f, b * f], [a / f, b * f, 0], [a * f, 0, b / f]);
      normals.push([0, a * f, b], [b, 0, a * f], [a * f, b, 0]);
    }
    const P = verts.map(tilt), N = normals.map((n) => unit(tilt(n)));
    const name = (n) => N.findIndex((x) => dot(x, unit(tilt(n))) > 0.999);
    const iU = name([0, f, -1]), iF = name([0, f, 1]), iR = name([f, 1, 0]), iL = name([-f, 1, 0]), iD = name([0, -f, 1]);
    const iDR = N.findIndex((n, i) => i !== iU && i !== iF && i !== iR && dot(n, N[iF]) > 0.4 && dot(n, N[iR]) > 0.4);
    const spare = ['#1565d8', '#ffd500', '#ff8a1c', '#8fd16a', '#f48fb1', '#fff3b0', '#7ec8ff'];
    let colour = N.map((_, i) => (i === iU ? W : i === iF ? G : i === iR ? R : i === iL ? '#8e44c9' : i === iD ? '#9aa0ac' : spare.pop()));
    const meet = (a, d1, b, d2) => { const x = cross(d1, d2); return add(a, mul(d1, dot(cross(sub(b, a), d2), x) / dot(x, x))); };
    const st = [], faces = [];
    N.forEach((n, fi) => {
      const top = Math.max(...P.map((p) => dot(p, n)));
      let ring = P.filter((p) => dot(p, n) > top - 1e-6);
      const o = mid(ring), u = unit(sub(ring[0], o)), v = cross(n, u);
      ring = ring.sort((a, b) => Math.atan2(dot(sub(a, o), v), dot(sub(a, o), u)) - Math.atan2(dot(sub(b, o), v), dot(sub(b, o), u)));
      faces.push(outward(ring));
      const q = ring.map((p) => add(o, mul(sub(p, o), 0.44))), at = (arr, i) => arr[(i + 5) % 5];
      const X = ring.map((p, i) => meet(at(q, i), sub(at(q, i), at(q, i - 1)), p, sub(at(ring, i + 1), p)));   // on the edge after corner i
      const Yp = ring.map((p, i) => meet(at(q, i), sub(at(q, i), at(q, i + 1)), p, sub(at(ring, i - 1), p))); // on the edge before corner i
      st.push(sticker(q, colour[fi]));
      for (let i = 0; i < 5; i++) {
        st.push(sticker([ring[i], X[i], q[i], Yp[i]], colour[fi]));
        st.push(sticker([X[i], at(Yp, i + 1), at(q, i + 1), q[i]], colour[fi]));
      }
    });
    const depth = st.map((s) => dot(mid(s.p), N[iU])).sort((a, b) => b - a), cut = (depth[25] + depth[26]) / 2; // a face layer is 26 stickers
    const near = (a, b, not) => N.findIndex((n, i) => i !== iU && i !== iF && i !== iR && i !== iL && dot(n, N[a]) > 0.4 && dot(n, N[b]) > 0.4 && (not === undefined || dot(n, N[not]) < 0.4));
    const STD = { U: iU, F: iF, R: iR, L: iL, BR: near(iU, iR), BL: near(iU, iL), DR: iDR, DL: near(iF, iL, iU), D: iDR };
    const ALL = { U: iU, F: iF, R: iR, L: iL, D: iDR, DL: STD.DL, BR: STD.BR, BL: STD.BL, DBR: near(iR, STD.BR, iU), DBL: near(iL, STD.BL, iU), DB: near(STD.BR, STD.BL, iU), Bo: N.findIndex((n) => dot(n, N[iU]) < -0.99) };
    // The usual 12-colour scheme: white opposite grey; yellow, blue, red, green and purple round white; each of those opposite its light
    // colour (cream, light blue, orange, light green, pink).
    const SCHEME = { U: W, Bo: '#9aa0ac', F: G, R: R, L: '#8e44c9', BR: B, BL: Y, DB: '#8fd16a', DBL: O, DL: '#7ec8ff', D: '#fff3b0', DBR: '#f48fb1' };
    colour = N.map((_, i) => SCHEME[Object.keys(ALL).find((k) => ALL[k] === i)]);
    st.forEach((x, i) => { x.c = colour[Math.floor(i / 11)]; });
    const readStd = (t) => {
      const m = /^(BR|BL|DR|DL|U|F|R|L|D|y|x)(2?)('?)$/.exec(t);
      if (!m) return null;
      const k = m[2] ? 2 : 1, ang = (m[3] ? 72 : -72) * k * DEG;
      if (m[1] === 'y' || m[1] === 'x') return { text: t, axis: N[m[1] === 'y' ? iU : iR], ang, sel: () => true, q: k };
      return { text: t, axis: N[STD[m[1]]], ang, sel: (d) => d > cut, q: k };
    };
    const read = (t) => {
      if (std) return readStd(t);
      let m = /^([RD])(\+\+|--)$/.exec(t);
      if (m) return { text: t, axis: N[m[1] === 'R' ? iL : iU], ang: (m[2] === '++' ? 144 : -144) * DEG, sel: (d) => d < cut, q: 2 }; // everything except the left (or top) layer
      m = /^([xy])('?)([2-4]?)$/.exec(t); // the whole puzzle (course): y turns it round the top, so the right face comes to the front; x turns it round R, so the front goes up
      if (m) { const k = +(m[3] || 1); return { text: t, axis: N[m[1] === 'y' ? iU : iR], ang: (m[2] ? 72 : -72) * k * DEG, sel: () => true, q: k }; }
      // single faces, as tutorials write them: F R U L and D, where D is the face at the lower right (it touches F and R).
      // A number after the letter repeats the turn: F2, F'2, U3.
      // The other seven faces (used by "Solve my puzzle"): BR BL at the back of the top ring, DL lower left, DBR DBL DB lower back, Bo the bottom.
      m = /^(DBR|DBL|DB|DL|BR|BL|Bo|[UFRLD])('?)([2-4]?)$/.exec(t);
      if (!m) return null;
      const k = +(m[3] || 1);
      return { text: t, axis: N[ALL[m[1]]], ang: (m[2] ? 72 : -72) * k * DEG, sel: (d) => d > cut, q: k };
    };
    const flip = () => { // the same puzzle turned over: the last face on top, white underneath
      const edge = P.map((p, i) => P.slice(i + 1).map((q) => mid([p, q]))).flat().find((c) => Math.abs(dot(c, N[iU])) < 1e-6 && Math.abs(dot(c, c) - 2.618) < 0.2 && Math.abs(c[0]) > 1e-6);
      const ax = unit(edge), was = st.map((x) => ({ c: x.c, m: mid(x.p) }));
      for (const x of st) { const to = rot(mid(x.p), ax, Math.PI); x.c = was.find((w) => Math.abs(w.m[0] - to[0]) + Math.abs(w.m[1] - to[1]) + Math.abs(w.m[2] - to[2]) < 1e-6).c; }
    };
    return { st, faces, r: 1.9, read, flip, names: ALL, normals: N };
  }

  // ----- Square-1: a top and a bottom layer of corners (60 degrees) and edges (30 degrees) around the middle, and a middle layer in two halves.
  // Notation: (x,y) turns the top layer x twelfths of a circle clockwise (seen from above) and the bottom layer y twelfths;
  // "/" turns the right half of the whole puzzle half a circle. The slice only works when no piece of the top or bottom crosses its cut.
  // Each piece keeps its own shape, so the picture also shows the shapes that are not a cube.
  const SQ1 = { bottomFromBelow: true, sliceFront: -1 }; // conventions, checked against published algorithms by the tests
  function square1() {
    const st = [], t = Math.tan(15 * DEG), re = 1 / Math.cos(15 * DEG), H = 1 / 3, gap = 0.004, INNER = '#14161a';
    const at = (deg, r, y) => [r * Math.sin(deg * DEG), y, r * Math.cos(deg * DEG)]; // 0 degrees = front, 90 = right
    const side = (a, b, y0, y1, c) => sticker([[a[0], y0, a[2]], [b[0], y0, b[2]], [b[0], y1, b[2]], [a[0], y1, a[2]]], c);
    const cap = (ring, y, c, inner, down) => { const s = sticker(ring.map((p) => [p[0], y, p[2]]), c); if (inner) s.inner = true; if ((s.p.length && cross(sub(s.p[1], s.p[0]), sub(s.p[2], s.p[0]))[1] < 0) !== !!down) s.p.reverse(); return s; }; // down: faces downwards
    const faceCol = (deg) => { const d = ((Math.round(deg) % 360) + 360) % 360; return d === 0 ? G : d === 90 ? R : d === 180 ? B : O; };
    for (const [top, y0, y1, capCol] of [[true, H, 1, W], [false, -1, -H, Y]]) {
      for (let k = 0; k < 4; k++) {
        const e = 90 * k, c = e + 45; // an edge in the middle of each side, a corner at each corner
        const Z0 = [0, 0, 0], p1 = at(e - 15, re, 0), p2 = at(e + 15, re, 0);
        st.push(side(p1, p2, y0, y1, faceCol(e)));
        st.push(cap([Z0, p1, p2], top ? y1 : y0, capCol, false, !top), cap([Z0, p1, p2], top ? y0 + gap : y1 - gap, INNER, true, top));
        const q1 = at(c - 30, re, 0), qm = at(c, Math.SQRT2, 0), q2 = at(c + 30, re, 0);
        st.push(side(q1, qm, y0, y1, faceCol(c - 45)), side(qm, q2, y0, y1, faceCol(c + 45)));
        st.push(cap([Z0, q1, qm, q2], top ? y1 : y0, capCol, false, !top), cap([Z0, q1, qm, q2], top ? y0 + gap : y1 - gap, INNER, true, top));
      }
    }
    // the middle layer: the square cut in two along the slice
    const f = SQ1.sliceFront, A = [f * t, 0, 1], Bk = [-f * t, 0, -1];
    for (const half of [[A, [1, 0, 1], [1, 0, -1], Bk], [Bk, [-1, 0, -1], [-1, 0, 1], A]]) {
      for (let i = 0; i < 3; i++) { const a = half[i], b = half[i + 1], m = mid([a, b]); st.push(side(a, b, -H, H, Math.abs(m[2]) > 0.99 ? (m[2] > 0 ? G : B) : m[0] > 0 ? R : O)); }
      st.push(cap(half, H - gap, INNER, true, false), cap(half, -H + gap, INNER, true, true));
    }
    const n = unit(cross([0, 1, 0], sub(A, Bk))); // the normal of the slice, pointing to the half that turns
    const sliceN = dot(n, [1, 0, 0]) > 0 ? n : mul(n, -1);
    const UP = [0, 1, 0], top = (d) => d > H, low = (d) => d > H;
    const tw = (k) => ((k % 12) + 12) % 12;
    const read = (tok) => {
      if (tok === '/') return { text: '/', axis: sliceN, ang: Math.PI, sel: (d) => d > 0, q: 2, slice: true };
      const m = /^\(?\s*(-?\d+)\s*,\s*(-?\d+)\s*\)?$/.exec(tok);
      if (!m) return null;
      const x = +m[1], y = +m[2], parts = [];
      if (tw(x)) parts.push({ axis: UP, ang: -x * 30 * DEG, sel: top });
      if (tw(y)) parts.push({ axis: [0, -1, 0], ang: (SQ1.bottomFromBelow ? -y : y) * 30 * DEG, sel: low });
      const text = '(' + x + ',' + y + ')';
      return { text, itext: '(' + -x + ',' + -y + ')', parts, axis: UP, ang: parts.length ? parts[0].ang : 0, sel: parts.length ? parts[0].sel : () => false, q: Math.max(Math.abs(x), Math.abs(y)) > 3 ? 2 : 1, x, y };
    };
    const tokens = (text) => { // "(1,0)/(-1,-1)/", "1,0/-1,-1/" and "(1, 0) / (-1, -1) /" all read the same
      const s = String(text).replace(/[’`]/g, "'"), out = [], re = /\(\s*-?\d+\s*,\s*-?\d+\s*\)|-?\d+\s*,\s*-?\d+|\/|\S+/g;
      let mm; while ((mm = re.exec(s))) out.push(mm[0].replace(/\s+/g, ''));
      return out;
    };
    // can this move be made now? A slice is blocked when a piece of the top or bottom lies across the cut.
    const can = (model, mv) => {
      if (!mv.slice) return true;
      for (const s of model.st) {
        if (Math.abs(mid(s.p)[1]) < H) continue;
        let lo = 0, hi = 0;
        for (const p of s.p) { const d = dot(p, mv.axis); lo = Math.min(lo, d); hi = Math.max(hi, d); }
        if (lo < -1e-6 && hi > 1e-6) return false;
      }
      return true;
    };
    const solvedSq1 = (model) => { // cube shape (every outside face points straight out) and one colour per side
      const seen = new Map();
      for (const s of model.st) {
        if (s.inner) continue;
        const nn = unit(cross(sub(s.p[1], s.p[0]), sub(s.p[2], s.p[0])));
        if (Math.max(...nn.map(Math.abs)) < 0.999) return false;
        const key = nn.map((x) => Math.round(x)).join();
        if (seen.has(key) && seen.get(key) !== s.c) return false;
        seen.set(key, s.c);
      }
      return true;
    };
    return { st, r: 1.75, read, tokens, can, solved: solvedSq1, layered: H, sliceN };
  }

  // One model per puzzle: read an algorithm, apply moves, draw (also in the middle of a turn).
  function parse(name, text, loose) {
    const model = MODEL[name](), out = [];
    const toks = model.tokens ? model.tokens(text) : String(text).replace(/[()\[\],]/g, ' ').replace(/[’`]/g, "'").split(/\s+/).filter(Boolean);
    for (const t of toks) {
      const mv = model.read(t);
      if (mv) out.push(mv); else if (!loose) throw new Error('Unknown move: ' + t);
    }
    return out;
  }
  // a move may turn several parts at once (Square-1: the top and the bottom layer in one (x,y) move)
  const applyMove = (model, mv) => { if (mv.parts) { const at = model.st.map((s) => mid(s.p)); for (const pt of mv.parts) model.st.forEach((s, i) => { if (pt.sel(dot(at[i], pt.axis))) s.p = s.p.map((q) => rot(q, pt.axis, pt.ang)); }); } else turn(model.st, mv.axis, mv.ang, mv.sel); };
  const invert = (mv) => (mv.parts ? Object.assign({}, mv, { ang: -mv.ang, text: mv.itext, itext: mv.text, x: -mv.x, y: -mv.y, parts: mv.parts.map((pt) => Object.assign({}, pt, { ang: -pt.ang })) })
    : Object.assign({}, mv, { ang: -mv.ang, text: mv.text.endsWith("'") ? mv.text.slice(0, -1) : mv.text + "'" }));
  const partOf = (mv, c) => (mv.parts ? mv.parts.find((pt) => pt.sel(dot(c, pt.axis))) : mv.sel(dot(c, mv.axis)) ? mv : null); // which part of a move carries this point
  const SWAP = { [W]: Y, [Y]: W, [R]: O, [O]: R }; // the same puzzle held upside down: white at the bottom
  function start(name, moves, end, alt) { // the position from which these moves lead to solved (held as `end` says)
    const model = MODEL[name]();
    if (alt && model.flip) model.flip(); else if (alt) for (const s of model.st) s.c = SWAP[s.c] || s.c;
    if (end) parse(name, end).forEach((mv) => applyMove(model, mv));
    for (let i = (moves || []).length - 1; i >= 0; i--) applyMove(model, invert(moves[i]));
    return model;
  }
  function solved(model) {
    if (model.solved) return model.solved(model);
    const seen = new Map();
    for (const s of model.st) {
      const n = unit(cross(sub(s.p[1], s.p[0]), sub(s.p[2], s.p[0]))).map((x) => Math.round(x * 50)).join();
      if (seen.has(n) && seen.get(n) !== s.c) return false;
      seen.set(n, s.c);
    }
    return true;
  }
  function draw3D(ctx, size, model, flip, o) {
    o = o || {};
    const yaw = (o.yaw === undefined ? -0.45 : o.yaw) + (flip ? Math.PI : 0), pitch = (o.pitch === undefined ? 0.45 : o.pitch) * (flip ? -1 : 1), w = o.w || size;
    const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch), dist = 14, k0 = size * 0.46 / model.r * dist;
    let view = (p) => { const x = p[0] * cy + p[2] * sy, z = -p[0] * sy + p[2] * cy; return [x, p[1] * cp - z * sp, p[1] * sp + z * cp]; };
    if (o.cam) { // o.cam = { eye, up }: the direction the eye looks from, and what is up on the screen
      const zc = unit(o.cam.eye), xc = unit(cross(o.cam.up, zc)), yc = cross(zc, xc);
      view = (p) => [dot(p, xc), dot(p, yc), dot(p, zc)];
    }
    const lift = (model.lift || 0) * size;
    const flat = (p) => { const k = k0 / (dist - p[2]); return [w / 2 + p[0] * k, (o.h || size) / 2 - p[1] * k + lift]; };
    const paint = (q, colour, shrink) => {
      const c = mid(q);
      ctx.beginPath();
      q.forEach((p, i) => { const xy = flat(add(c, mul(sub(p, c), shrink))); if (i) ctx.lineTo(xy[0], xy[1]); else ctx.moveTo(xy[0], xy[1]); });
      ctx.closePath();
      ctx.fillStyle = colour;
      ctx.fill();
    };
    const a = o.anim, list = [], H = model.layered;
    // Square-1: the puzzle is drawn block by block (the two halves during a slice), and in each block layer by layer from the far one,
    // the sides of a layer before its top; sorting by distance alone fails for shapes that are not a cube.
    let cam = null, slab = null;
    if (H) {
      const v = [0, 0, dist], x0 = v[0], y0 = v[1] * cp + v[2] * sp, z0 = -v[1] * sp + v[2] * cp; // the eye, turned back into the puzzle's frame
      cam = [x0 * cy - z0 * sy, y0, x0 * sy + z0 * cy];
      slab = (h) => (h > 1 ? [0, 1, 2] : h < -1 ? [2, 1, 0] : h > H ? [0, 2, 1] : h < -H ? [2, 0, 1] : [0, 2, 1]); // far to near: the layer order seen from height h
    }
    for (let i = 0; i < model.st.length; i++) {
      const s = model.st[i], c0 = mid(s.p);
      const pt = a && partOf(a.mv, c0);
      const q = (pt ? s.p.map((p) => rot(p, pt.axis, pt.ang * a.f)) : s.p).map(view), c = mid(q);
      if (dot(cross(sub(q[1], q[0]), sub(q[2], q[0])), sub([0, 0, dist], c)) > 0) { // only what faces us
        const e = { q, c: s.c, z: c[2], i };
        if (H) {
          const half = a && a.mv.slice ? (pt ? 1 : 0) : 0, up = pt && a.mv.slice ? rot([0, 1, 0], pt.axis, pt.ang * a.f) : [0, 1, 0];
          const lay = c0[1] > H ? 2 : c0[1] < -H ? 0 : 1, order = slab(dot(cam, up));
          const flat = Math.abs(unit(cross(sub(s.p[1], s.p[0]), sub(s.p[2], s.p[0])))[1]) > 0.5;
          const far = a && a.mv.slice ? (dot(cam, a.mv.axis) > 0 ? half : 1 - half) : 0; // the half away from the eye first
          e.key = far * 100 + order.indexOf(lay) * 10 + (flat ? 1 : 0);
        }
        list.push(e);
      }
    }
    list.sort((x, y) => (H ? x.key - y.key : 0) || x.z - y.z);
    if (H) for (const s of list) { paint(s.q, '#14161a', 1.02); if (s.c !== '#14161a') paint(s.q, s.c, 0.86); } // layer by layer: each layer covers the one behind it
    else {
      for (const s of list) paint(s.q, '#14161a', 1.02);
      for (const s of list) paint(s.q, o.col ? o.col(s.i, s.c) : s.c, 0.86);
    }
    if (o.arrow) drawBand(ctx, o.arrow.map((p) => flat(view(p))), size / 26);
    if (o.ring) for (const s of list) { // a ring on the stickers to check (the camera scan was unsure about them)
      if (!o.ring(s.i)) continue;
      const c = mid(s.q), q = s.q.map((p) => flat(add(c, mul(sub(p, c), 0.8))));
      for (const [lw, col] of o.ringLesson ? [[Math.max(3, size * 0.026), 'rgba(12,14,22,0.92)'], [Math.max(1.2, size * 0.011), '#ffffff']] : [[Math.max(3, size * 0.012), '#ffffff'], [Math.max(1, size * 0.004), '#14161a']]) {
        ctx.beginPath(); q.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]))); ctx.closePath();
        ctx.lineWidth = lw; ctx.strokeStyle = col; ctx.lineJoin = 'round'; ctx.stroke();
      }
    }
    if (o.letters) { // a letter on every sticker, for people who cannot tell the colours apart
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      for (const s of list) {
        const t = o.letters[s.c];
        if (!t) continue;
        const pts = s.q.map(flat), c = pts.reduce((a, p) => [a[0] + p[0] / pts.length, a[1] + p[1] / pts.length], [0, 0]);
        let area = 0; pts.forEach((p, i) => { const q = pts[(i + 1) % pts.length]; area += p[0] * q[1] - q[0] * p[1]; });
        const px = Math.sqrt(Math.abs(area) / 2) * (t.length > 1 ? 0.42 : 0.6);
        if (px < 5) continue;
        ctx.font = '700 ' + px + 'px system-ui, sans-serif';
        ctx.fillStyle = 'rgba(0,0,0,0.75)';
        ctx.fillText(t, c[0], c[1]);
      }
    }
    if (o.hits) for (const s of list) o.hits.push({ pts: s.q.map(flat), i: s.i }); // back to front: the last hit is the one on top
  }

  // ----- Pictures inside a course step (Megaminx, Pyraminx): like the cube's lesson pictures (cube.js drawPic).
  // fr = { pz: puzzle, s: moves from solved (course letters, whole-puzzle turns allowed), mask, ring: [pieces], turn: one move,
  //        full: true (a turn picture keeps every colour), side: 'L' (look at the corner on the left), low: true (look from a little below), cap }
  // A piece is named by its colours, joined with '-': 'W-G' is the white-green edge, 'W-G-R' a corner, 'W' the white centre.
  // mask: 'all', or rules separated by spaces: 'c' (every centre), 'W*' (every piece with white), 'W+G+R' (every piece whose colours
  // are all among these), 'W-G' (that one piece). A sticker of a piece no rule names is drawn grey.
  const LETTER = { '#f4f4f4': 'W', '#ffd500': 'Y', '#1faa4b': 'G', '#1565d8': 'B', '#d92b2b': 'R', '#ff8a1c': 'O', '#8e44c9': 'P', '#9aa0ac': 'Gy', '#8fd16a': 'LG', '#f48fb1': 'Pk', '#fff3b0': 'Cr', '#7ec8ff': 'LB' };
  const PIC_GREY = '#5b616e';
  const FACE_MOVES = { Megaminx: ['U', 'F', 'R', 'L', 'D', 'DL', 'BR', 'BL', 'DBR', 'DBL', 'DB', 'Bo'], Pyraminx: ['U', 'L', 'R', 'B', 'u', 'l', 'r', 'b'] };
  const PIECES = {};
  function pieces(name) { // stickers that every face turn moves together are one piece
    if (PIECES[name]) return PIECES[name];
    const m = MODEL[name](), home = m.st.map((x) => mid(x.p)), sig = home.map(() => '');
    for (const f of FACE_MOVES[name]) { const mv = m.read(f); home.forEach((h, i) => { sig[i] += partOf(mv, h) ? 1 : 0; }); }
    const ids = new Map(), of = sig.map((k) => { if (!ids.has(k)) ids.set(k, ids.size); return ids.get(k); });
    const list = [...ids.keys()].map(() => []);
    of.forEach((pc, i) => list[pc].push(i));
    const cols = list.map((l) => l.map((i) => LETTER[m.st[i].c]));
    const out = { of, list, cols, home, name: cols.map((c) => [...new Set(c)].sort().join('-')) };
    if (name === 'Pyraminx') { const tipMv = ['u', 'l', 'r', 'b'].map((t) => m.read(t)); out.cent = (pc) => list[pc].length === 3 && !tipMv.some((mv) => partOf(mv, home[list[pc][0]])); } // a centre: the big corner's piece that a tip turn does not move
    return (PIECES[name] = out);
  }
  const sameSet = (a, b) => a.length === b.length && a.every((x) => b.includes(x));
  function pieceTest(name, rules) { // which pieces a mask shows in colour
    const P = pieces(name), rs = String(rules || 'all').split(/\s+/).filter(Boolean);
    return (pc) => rs.some((r) => {
      const c = [...new Set(P.cols[pc])];
      if (r === 'all') return true;
      if (r === 'c') return P.list[pc].length === 1 || (name === 'Pyraminx' && P.list[pc].length === 3 && c.length === 3 && P.cent && P.cent(pc));
      if (r.endsWith('*')) return c.includes(r.slice(0, -1));
      if (r.includes('+')) { const ok = r.split('+'); return c.every((x) => ok.includes(x)); }
      return sameSet(c, r.split('-'));
    });
  }
  function pieceAt(name, label) { const P = pieces(name), want = label.split('-'); return P.list.findIndex((l, pc) => sameSet([...new Set(P.cols[pc])], want)); }
  // the corner the eye looks at: F on its left, R on its right (side 'L': L on its left, F on its right), U on top; the edge between the
  // two side faces stands upright, like the front right edge of a cube
  function cornerCam(m, side, low) { // low: look from a little below, so the bottom faces show
    if (!m.read('F')) { // Pyraminx: look at the front face (U, L and R corners), from a little above (or below)
      const up = [0, 1, 0], nF = unit([0, 1 / 3, 2 * Math.SQRT2 / 3]), turn = side === 'L' ? -0.55 : 0.55; // a little from the right (side 'L': from the left), so two faces show
      const eye = unit(add(add(nF, mul([1, 0, 0], turn)), mul(up, low ? -0.45 : 0.35)));
      return { eye, up: unit(sub(up, mul(eye, dot(up, eye)))) };
    }
    const read = (t) => m.read(t).axis, nU = read('U'), nA = side === 'L' ? read('L') : read('F'), nB = side === 'L' ? read('F') : read('R');
    let up = unit(cross(nA, nB)); if (dot(up, nU) < 0) up = mul(up, -1);
    const eye = unit(add(add(nA, nB), mul(up, low ? -0.75 : 0.55)));
    return { eye, up: unit(sub(up, mul(eye, dot(up, eye)))) };
  }
  // the arrow of a turn: a band round the turning part, just outside the puzzle, on the side the eye sees, in the true direction
  function bandPts(m, mv, eye) {
    const inPart = m.st.filter((x) => partOf(mv, mid(x.p))), ax = mv.axis;
    let hs = 0, rr = 0; const pts = [].concat(...inPart.map((x) => x.p));
    for (const p of pts) hs += dot(p, ax);
    hs /= pts.length;
    for (const p of pts) rr = Math.max(rr, Math.sqrt(Math.max(0, dot(p, p) - dot(p, ax) ** 2)));
    const c0 = mul(ax, Math.max(hs, ...pts.map((p) => dot(p, ax))) * 0.55 + hs * 0.45);
    let u = sub(eye, mul(ax, dot(eye, ax))); if (dot(u, u) < 1e-6) u = cross(ax, [0.3, 1, 0.2]); u = unit(u);
    const k = Math.abs(mv.q || 1), span = Math.min(200, 70 + 45 * k) * DEG, sgn = mv.ang > 0 ? 1 : -1, out = [];
    for (let i = 0; i <= 40; i++) out.push(add(c0, rot(mul(u, rr * 1.04), ax, sgn * span * (i / 40 - 0.5))));
    return out;
  }
  function drawBand(ctx, sp, unitPx) {
    const n = sp.length, head = unitPx * 0.85, wide = unitPx * 0.62;
    const dx = sp[n - 1][0] - sp[n - 4][0], dy = sp[n - 1][1] - sp[n - 4][1], l = Math.hypot(dx, dy) || 1, ux = dx / l, uy = dy / l;
    const e = sp[n - 1], b = [e[0] - ux * head, e[1] - uy * head];
    const line = () => { ctx.beginPath(); ctx.moveTo(sp[0][0], sp[0][1]); for (let i = 1; i < n - 3; i++) ctx.lineTo(sp[i][0], sp[i][1]); ctx.lineTo(b[0], b[1]); };
    const tip = () => { ctx.beginPath(); ctx.moveTo(e[0] + ux * unitPx * 0.12, e[1] + uy * unitPx * 0.12); ctx.lineTo(b[0] - uy * wide, b[1] + ux * wide); ctx.lineTo(b[0] + uy * wide, b[1] - ux * wide); ctx.closePath(); };
    ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    line(); ctx.strokeStyle = 'rgba(12,14,22,0.92)'; ctx.lineWidth = Math.max(3, unitPx * 0.42); ctx.stroke();
    tip(); ctx.fillStyle = 'rgba(12,14,22,0.92)'; ctx.strokeStyle = 'rgba(12,14,22,0.92)'; ctx.lineWidth = Math.max(2, unitPx * 0.26); ctx.fill(); ctx.stroke();
    line(); ctx.strokeStyle = '#ffffff'; ctx.lineWidth = Math.max(1.5, unitPx * 0.2); ctx.stroke();
    tip(); ctx.fillStyle = '#ffffff'; ctx.fill();
    ctx.restore();
  }
  function lessonModel(fr) { const m = MODEL[fr.pz](); parse(fr.pz, fr.s || '').forEach((mv) => applyMove(m, mv)); return m; }
  // draws a lesson picture; anim = { mv, f } draws a turn part of the way (the course's looping animations)
  function lessonPic(ctx, w, h, fr, anim) {
    const name = fr.pz, m = lessonModel(fr), P = pieces(name), show = pieceTest(name, fr.mask);
    const mv = fr.turn ? parse(name, fr.turn)[0] : null, cam = cornerCam(m, fr.side, fr.low);
    const ring = new Set([].concat(...(fr.ring || []).map((r) => P.list[pieceAt(name, r)] || [])));
    const lit = (i) => show(P.of[i]) && (!mv || fr.full || !!partOf(mv, mid(m.st[i].p)));
    const o = { w, h, cam, col: (i, c) => (lit(i) ? c : PIC_GREY), ring: (i) => ring.has(i), ringLesson: true, arrow: mv && !anim ? bandPts(m, mv, cam.eye) : null };
    if (anim) { o.anim = anim; o.arrow = anim.f < 0.02 ? bandPts(m, anim.mv, cam.eye) : null; }
    draw3D(ctx, Math.min(w, h) * 0.84 * (fr.zoom || 1), m, false, o);
    return m;
  }

  // ----- Shortest solution for a painted Pyraminx or Skewb.
  // A table of every position up to 6 moves from solved meets a search of up to 5 moves from the painted position (no position needs more than 11).
  // Positions are compared by colour pattern, not by colour, so the puzzle may be held any way and have any colour scheme.
  const SOLVERS = {};
  function solver(name) {
    if (name === 'Megaminx') return window.MegaSolver; // its own file: megasolver.js
    if (SOLVERS[name]) return SOLVERS[name];
    const base = MODEL[name](), home = base.st.map((s) => mid(s.p)), n = home.length, face = base.st.map((s) => s.c);
    const slot = (c) => home.findIndex((h) => Math.abs(h[0] - c[0]) + Math.abs(h[1] - c[1]) + Math.abs(h[2] - c[2]) < 1e-6);
    const permOf = (t) => { const m = MODEL[name](); applyMove(m, m.read(t)); return m.st.map((s) => slot(mid(s.p))); }; // the sticker at i goes to perm[i]
    const moves = [];
    for (const b of name === 'Pyraminx' ? 'ULRB' : 'RULB') for (const s of ['', "'"]) moves.push({ t: b + s, p: permOf(b + s), ax: b });
    const tips = name === 'Pyraminx' ? ['u', 'l', 'r', 'b'].map((t) => ({ t, opts: [[t, permOf(t)], [t + "'", permOf(t + "'")]] })) : [];
    const tipSlot = new Set();
    for (const tip of tips) { tip.at = tip.opts[0][1].map((to, i) => (to !== i ? i : -1)).filter((i) => i >= 0); tip.at.forEach((i) => tipSlot.add(i)); }
    const keep = home.map((_, i) => i).filter((i) => !tipSlot.has(i));
    const apply = (st, p) => { const o = new Array(n); for (let i = 0; i < n; i++) o[p[i]] = st[i]; return o; };
    const key = (st) => { const seen = new Map(); let s = ''; for (const i of keep) { let c = seen.get(st[i]); if (c === undefined) { c = seen.size; seen.set(st[i], c); } s += c; } return s; };
    let table = null;
    function build() {
      table = new Map();
      let level = [{ st: face, last: '' }];
      table.set(key(face), 0);
      for (let d = 1; d <= 6; d++) {
        const next = [];
        for (const x of level) for (const m of moves) {
          if (m.ax === x.last) continue;
          const st = apply(x.st, m.p), k = key(st);
          if (!table.has(k)) { table.set(k, d); next.push({ st, last: m.ax }); }
        }
        level = next;
      }
    }
    const colours = [...new Set(face)], per = n / colours.length;
    function solve(paint) {
      if (paint.some((c) => !c)) return { error: 'empty' };
      if (colours.some((c) => paint.filter((x) => x === c).length !== per)) return { error: 'count' };
      if (!table) build();
      let level = [{ st: paint, path: [], last: '' }], found = null;
      const seen = new Set([key(paint)]);
      for (let d = 0; d <= 5 && !found; d++) {
        for (const x of level) { const m = table.get(key(x.st)); if (m !== undefined && (!found || m < found.m)) found = { x, m }; }
        if (found || d === 5) break;
        const next = [];
        for (const x of level) for (const m of moves) {
          if (m.ax === x.last) continue;
          const st = apply(x.st, m.p), k = key(st);
          if (!seen.has(k)) { seen.add(k); next.push({ st, path: x.path.concat(m.t), last: m.ax }); }
        }
        level = next;
      }
      if (!found) return { error: 'impossible' };
      let st = found.x.st; const out = found.x.path.slice();
      for (let left = found.m; left > 0; left--) {
        const m = moves.find((mv) => table.get(key(apply(st, mv.p))) === left - 1);
        st = apply(st, m.p); out.push(m.t);
      }
      const col = {}; // the colour each side ended up with
      for (const i of keep) { if (col[face[i]] === undefined) col[face[i]] = st[i]; else if (col[face[i]] !== st[i]) return { error: 'impossible' }; }
      const tipMoves = [];
      for (const tip of tips) {
        const fits = (s) => tip.at.every((i) => s[i] === col[face[i]]);
        if (fits(st)) continue;
        const o = tip.opts.find(([, p]) => fits(apply(st, p)));
        if (!o) return { error: 'tip' };
        tipMoves.push(o[0]);
      }
      return { moves: out, tips: tipMoves };
    }
    // ----- Stickers that can only be one colour. Nothing is assumed about how the puzzle is held or which colours sit next to each other:
    // every way of giving the colours to the sides is tried, and a sticker is filled in only if all the ways that still fit agree on it.
    let parts = null, ways = null, fitsAny = true;
    function setup() {
      const sig = home.map((_, i) => moves.concat(tips.flatMap((t) => t.opts.map(([t2, p]) => ({ t: t2, p })))).map((m) => (m.p[i] !== i ? 1 : 0)).join(''));
      const groups = new Map();
      sig.forEach((s, i) => { if (!groups.has(s)) groups.set(s, []); groups.get(s).push(i); }); // stickers that always move together are one piece
      parts = [...groups.values()].map((g) => {
        if (g.length === 3) { // clockwise as seen from outside
          const o = add(add(home[g[0]], home[g[1]]), home[g[2]]);
          if (dot(cross(sub(home[g[1]], home[g[0]]), sub(home[g[2]], home[g[0]])), o) > 0) g = [g[0], g[2], g[1]];
        }
        return { at: g, sides: g.map((i) => colours.indexOf(face[i])), fixed: name === 'Pyraminx' && g.length === 3 }; // Pyraminx corners and tips never leave their place
      });
      ways = [];
      const rec = (a) => { if (a.length === colours.length) { ways.push(a.slice()); return; } for (let c = 0; c < colours.length; c++) if (!a.includes(c)) { a.push(c); rec(a); a.pop(); } };
      rec([]);
    }
    function deduce(paint, manual) {
      if (!parts) setup();
      const st = paint.map((v, i) => (manual[i] ? colours.indexOf(v) : -1)), nc = colours.length;
      for (let again = true; again;) {
        again = false;
        const left = colours.map((_, c) => per - st.filter((v) => v === c).length);
        const can = new Array(n).fill(0); // per sticker: the colours it could still have, as bits
        let any = false;
        for (const way of ways) {
          const fit = [], used = new Set();
          let ok = true;
          for (let l = 0; l < parts.length && ok; l++) {
            const P = parts[l], len = P.at.length, list = [];
            let full = true; for (const s of P.at) if (st[s] < 0) full = false;
            for (let q = 0; q < parts.length; q++) {
              const Q = parts[q];
              if (Q.at.length !== len || Q.fixed !== P.fixed || (P.fixed && q !== l)) continue;
              for (let a = 0; a < len; a++) {
                let good = true, bits = [];
                for (let k = 0; k < len && good; k++) { const col = way[Q.sides[(k - a + len) % len]]; if (st[P.at[k]] >= 0 ? st[P.at[k]] !== col : left[col] <= 0) good = false; bits.push(col); }
                if (good) list.push({ q, bits });
              }
            }
            if (!list.length) ok = false;
            if (full && len > 1 && list.length && list.every((x) => x.q === list[0].q)) { if (used.has(list[0].q)) ok = false; used.add(list[0].q); }
            fit.push({ list, full });
          }
          if (!ok) continue;
          const mine = fit.map((f, l) => (f.full || parts[l].at.length === 1 ? f.list : f.list.filter((x) => !used.has(x.q))));
          if (mine.some((x) => !x.length)) continue;
          any = true;
          mine.forEach((list, l) => { for (const x of list) x.bits.forEach((col, k) => { can[parts[l].at[k]] |= 1 << col; }); });
        }
        fitsAny = any;
        if (!any) break; // what was entered fits no puzzle: fill nothing
        for (let i = 0; i < n; i++) if (st[i] < 0 && can[i] && !(can[i] & (can[i] - 1))) { st[i] = 31 - Math.clz32(can[i]); again = true; }
      }
      const open = colours.map((_, c) => c).filter((c) => st.filter((v) => v === c).length < per);
      if (open.length === 1) for (let i = 0; i < n; i++) if (st[i] < 0) st[i] = open[0];
      return st.map((v) => (v < 0 ? null : colours[v]));
    }
    const possible = (paint) => { fitsAny = true; deduce(paint, paint.map(Boolean)); return fitsAny; }; // can these stickers be part of a real puzzle?
    return (SOLVERS[name] = { size: n, colours, per, solve, deduce, possible });
  }

  // ----- Clock: nine dials on the front, nine on the back; the four corner dials are the same wheels seen from both sides
  const PINS = { UR: ['UR'], DR: ['DR'], DL: ['DL'], UL: ['UL'], U: ['UL', 'UR'], R: ['UR', 'DR'], D: ['DL', 'DR'], L: ['UL', 'DL'], ALL: ['UL', 'UR', 'DL', 'DR'] };
  const PINPOS = { UL: [0, 0], UR: [0, 1], DL: [1, 0], DR: [1, 1] }; // row, column of the pin's top-left dial
  function clockRun(scramble) {
    let front = new Array(9).fill(0), back = new Array(9).fill(0);
    for (const t of scramble.split(/\s+/).filter(Boolean)) {
      if (t === 'y2') { const x = front; front = back; back = x; continue; }
      const m = /^(UR|DR|DL|UL|ALL|U|R|D|L)(\d)([+-])$/.exec(t);
      if (!m) continue;
      const n = parseInt(m[2], 10) * (m[3] === '+' ? 1 : -1), moved = new Set();
      for (const pin of PINS[m[1]]) {
        const [r, c] = PINPOS[pin];
        for (const d of [r * 3 + c, r * 3 + c + 1, r * 3 + c + 3, r * 3 + c + 4]) moved.add(d);
        const corner = r * 6 + (1 - c) * 2; // the same corner wheel on the other side (left and right swap)
        back[corner] = (back[corner] - n + 24) % 12;
      }
      for (const d of moved) front[d] = (front[d] + n + 24) % 12;
    }
    return { front, back };
  }
  function clockScramble(rnd) {
    const amount = () => { const n = Math.floor(rnd() * 12) - 5; return Math.abs(n) + (n < 0 ? '-' : '+'); };
    const out = ['UR', 'DR', 'DL', 'UL', 'U', 'R', 'D', 'L', 'ALL'].map((p) => p + amount());
    out.push('y2');
    for (const p of ['U', 'R', 'D', 'L', 'ALL']) out.push(p + amount());
    return out.join(' ');
  }
  function drawClock(ctx, size, scramble, flip) {
    const s = clockRun(scramble), dials = flip ? s.back : s.front, c = size / 2, R0 = size * 0.47, step = size * 0.29, r = size * 0.115;
    ctx.beginPath();
    ctx.arc(c, c, R0, 0, 2 * Math.PI);
    ctx.fillStyle = flip ? '#8fb4e8' : '#274b8f';
    ctx.fill();
    for (let i = 0; i < 9; i++) {
      const x = c + (i % 3 - 1) * step, y = c + (Math.floor(i / 3) - 1) * step, a = dials[i] * 30 * DEG;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, 2 * Math.PI);
      ctx.fillStyle = flip ? '#274b8f' : '#dfe9fb';
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(x, y - r);
      ctx.lineTo(x, y - r * 0.72);
      ctx.strokeStyle = '#d92b2b';
      ctx.lineWidth = Math.max(1, size / 70);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + Math.sin(a) * r * 0.86, y - Math.cos(a) * r * 0.86);
      ctx.strokeStyle = flip ? '#ffffff' : '#14161a';
      ctx.lineWidth = Math.max(1.5, size / 45);
      ctx.lineCap = 'round';
      ctx.stroke();
    }
    for (const dx of [-0.5, 0.5]) for (const dy of [-0.5, 0.5]) {
      ctx.beginPath();
      ctx.arc(c + dx * step, c + dy * step, size * 0.022, 0, 2 * Math.PI);
      ctx.fillStyle = '#ffd500';
      ctx.fill();
    }
  }

  // Square-1 scramble in the official notation: random turns of the top and bottom, each followed by a slice that the shape allows
  function sq1Scramble(rnd, len) {
    const m = square1(), out = [];
    for (let n = 0; n < (len || 12); n++) {
      const ok = [];
      for (let x = -5; x <= 6; x++) for (let y = -5; y <= 6; y++) {
        if (!x && !y && n) continue; // two slices in a row would undo each other
        if (!x && !y) { ok.push([0, 0]); continue; }
        const t = m.read('(' + x + ',' + y + ')'), test = { st: m.st.map((s) => ({ p: s.p.slice() })) };
        applyMove(test, t);
        if (m.can(test, m.read('/'))) ok.push([x, y]);
      }
      const [x, y] = ok[Math.floor(rnd() * ok.length)];
      if (x || y) { const t = m.read('(' + x + ',' + y + ')'); applyMove(m, t); out.push(t.text); }
      applyMove(m, m.read('/'));
      out.push('/');
    }
    return out.join(' ');
  }
  const MODEL = { 'Square-1': square1, Skewb: skewb, 'Skewb-S': () => skewb(true), Pyraminx: pyraminx, Megaminx: megaminx, 'Megaminx-S': () => megaminx(true) };
  window.Puzzles = {
    has: (name) => !!MODEL[name] || name === 'Clock',
    parse, start, applyMove, invert, solved, solver,
    can: (model, mv) => !model.can || model.can(model, mv), // false when a corner blocks the move (Square-1 slice)
    canAll: (model, moves) => { const m = { st: model.st.map((s) => ({ c: s.c, p: s.p.slice(), inner: s.inner })), can: model.can }; for (const mv of moves) { if (m.can && !m.can(m, mv)) return false; applyMove(m, mv); } return true; },
    applyMoves: (model, moves) => moves.forEach((mv) => applyMove(model, mv)),
    render: (ctx, w, h, model, o) => draw3D(ctx, Math.min(w, h) * ((o && o.zoom) || 1), model, false, Object.assign({ w, h }, o)),
    draw(ctx, size, name, scramble, flip) {
      if (MODEL[name]) { const model = MODEL[name](); parse(name, scramble, true).forEach((mv) => applyMove(model, mv)); draw3D(ctx, size, model, flip); }
      else if (name === 'Clock') drawClock(ctx, size, scramble, flip);
    },
    scramble: (name, rnd, len) => (name === 'Clock' ? clockScramble(rnd) : name === 'Square-1' ? sq1Scramble(rnd, len) : ''),
    // Free play: the sticker at index i was dragged by (dx, dy) on the screen. Of the moves in `moves` (already read), the one that
    // carries that sticker most nearly along the drag. Returns null when none goes that way. The view is the one render() draws.
    dragMove(model, i, dx, dy, w, h, o, moves) {
      const s = model.st[i];
      if (!s) return null;
      o = o || {};
      const size = Math.min(w, h) * (o.zoom || 1), yaw = o.yaw === undefined ? -0.45 : o.yaw, pitch = o.pitch === undefined ? 0.45 : o.pitch;
      const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch), dist = 14, k0 = size * 0.46 / model.r * dist;
      const flat = (p) => { const x = p[0] * cy + p[2] * sy, z0 = -p[0] * sy + p[2] * cy, y = p[1] * cp - z0 * sp, z = p[1] * sp + z0 * cp, k = k0 / (dist - z); return [x * k, -y * k]; };
      const c = mid(s.p), at = flat(c), len = Math.hypot(dx, dy);
      if (!len) return null;
      let best = null;
      for (const mv of moves) {
        const pt = partOf(mv, c);
        if (!pt) continue;
        const to = flat(rot(c, pt.axis, pt.ang * 0.08)), ex = to[0] - at[0], ey = to[1] - at[1], el = Math.hypot(ex, ey);
        if (el < 0.02 * size * 0.08) continue; // the sticker hardly moves on the screen with this turn (it sits on the turning axis)
        const cos = (ex * dx + ey * dy) / (el * len), count = model.st.filter((x) => partOf(mv, mid(x.p))).length;
        if (!best || cos > best.cos + 0.03 || (Math.abs(cos - best.cos) <= 0.03 && count < best.count)) best = { mv, cos, count }; // nearly the same: the smaller part (a tip rather than two layers)
      }
      return best && best.cos > 0.55 ? best.mv : null;
    },
    lessonPic, lessonModel, pieces, pieceAt, pieceTest,
    _test: { MODEL, clockRun, mid, dot, SQ1, partOf, rot, unit, cross, sub, add, mul },
  };
})();
