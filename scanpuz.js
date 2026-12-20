// The camera scan without a grid for the puzzles that are not cubes: Pyraminx, Skewb and Megaminx.
// Every side of these puzzles has the same shape (a triangle, a square or a pentagon), so one picture of a side is found by
// fitting that shape's sticker layout onto the coloured patches in the picture, in any position, size and angle.
// The capture rules are the ones of the cube scan (ScanCube.Session). At the end the colours are sorted into groups and
// the sides are put on the puzzle in the one way (or the few ways) that makes a real puzzle (the solver's own check).
// Nothing leaves the device.
(function (root) {
  'use strict';
  const D = root.Detect, SC = root.ScanCube;
  const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const unit = (a) => mul(a, 1 / Math.sqrt(dot(a, a)));
  const mid = (pts) => mul(pts.reduce(add), 1 / pts.length);
  const mid2 = (q) => [q.reduce((a, p) => a + p[0], 0) / q.length, q.reduce((a, p) => a + p[1], 0) / q.length];
  const area2 = (q) => Math.abs(q.reduce((a, p, i) => { const n = q[(i + 1) % q.length]; return a + p[0] * n[1] - n[0] * p[1]; }, 0)) / 2;

  // ----- The puzzle as sides: which stickers lie on each side, their layout seen straight on, and the ways a side can be turned
  const MODELS = {};
  function model(name) {
    if (MODELS[name]) return MODELS[name];
    const Z = root.Puzzles, base = Z.start(name, [], '', false), st = base.st;
    const sv = name === 'Megaminx' ? root.MegaSolver : Z.solver(name);
    const faces = base.faces.map((outline) => {
      const o = mid(outline), n = unit(cross(sub(outline[1], outline[0]), sub(outline[2], outline[0])));
      const u = unit(sub(outline[0], o)), v = cross(n, u), R = Math.sqrt(dot(sub(outline[0], o), sub(outline[0], o)));
      const flat = (p) => { const d = sub(p, o); return [dot(d, u) / R, -dot(d, v) / R]; }; // seen from outside, y down like a picture
      const idx = st.map((s, i) => i).filter((i) => Math.abs(dot(sub(mid(st[i].p), o), n)) < 1e-6 * R + 1e-6 && dot(unit(cross(sub(st[i].p[1], st[i].p[0]), sub(st[i].p[2], st[i].p[0]))), n) > 0.999);
      return { o, n, R, outline: outline.map(flat), idx, polys: idx.map((i) => st[i].p.map(flat)) };
    });
    const m = base.faces[0].length, K = faces[0].idx.length;
    // the layout used for finding a side: face 0
    const T = { polys: faces[0].polys, outline: faces[0].outline };
    T.c = T.polys.map(mid2); T.a = T.polys.map(area2);
    const turn2 = (p, r) => { const a = 2 * Math.PI * r / m, c = Math.cos(a), s = Math.sin(a); return [p[0] * c - p[1] * s, p[0] * s + p[1] * c]; };
    const nearest = (cs, p) => { let b = 0, bd = 1e9; cs.forEach((c, i) => { const d = Math.hypot(c[0] - p[0], c[1] - p[1]); if (d < bd) { bd = d; b = i; } }); return b; };
    T.rots = Array.from({ length: m }, (_, r) => T.c.map((c) => nearest(T.c, turn2(c, r))));
    T.sp = T.c.map((c, k) => Math.min(...T.c.map((q, j) => (j === k ? 1e9 : Math.hypot(q[0] - c[0], q[1] - c[1])))));
    // stickers that share an edge in the layout
    T.touch = []; T.polys.forEach((P, a) => T.polys.forEach((Q, b) => { if (b > a && P.filter((u) => Q.some((v) => Math.hypot(u[0] - v[0], u[1] - v[1]) < 1e-3)).length >= 2) T.touch.push([a, b]); }));
    T.nb = T.c.map((c, k) => T.c.map((q, j) => [j, Math.hypot(q[0] - c[0], q[1] - c[1])]).filter(([j]) => j !== k).sort((a, b) => a[1] - b[1]).slice(0, 3).map(([j]) => j));
    const seen = new Set(); T.reps = [];
    T.c.forEach((_, k) => { if (seen.has(k)) return; T.reps.push(k); T.rots.forEach((p) => seen.add(p[k])); });
    T.centre = T.c.findIndex((c) => Math.hypot(c[0], c[1]) < 0.05);
    // face f turned r steps: the sticker (model number) at each layout place
    const faceMap = faces.map((f) => { const fc = f.polys.map(mid2); return T.rots.map((_, r) => T.c.map((c) => f.idx[nearest(fc, turn2(c, r))])); });
    const order = [0];
    while (order.length < faces.length) {
      let best = -1, bc = -1;
      faces.forEach((f, j) => { if (order.includes(j)) return; const c = order.filter((i) => dot(faces[i].n, f.n) > -0.2).length + order.reduce((a, i) => a + dot(faces[i].n, f.n) * 1e-3, 0); if (c > bc) { bc = c; best = j; } });
      order.push(best);
    }
    return (MODELS[name] = { name, st, faces, K, m, T, faceMap, order, sv, colours: sv.colours, total: faces.length });
  }

  // ----- The pieces: stickers that always move together. For every place of a piece, the sides whose colours it can show
  //       (any piece that can get there, turned any way), as side numbers in the order of the place's stickers.
  const MOVES = { Pyraminx: ['U', 'L', 'R', 'B', 'u', 'l', 'r', 'b'], Skewb: ['R', 'U', 'L', 'B'], Megaminx: ['U', 'F', 'R', 'L', 'BR', 'BL', 'D', 'DL', 'DBR', 'DBL', 'DB', 'Bo'] };
  function rotP(p, ax, ang) { const c = Math.cos(ang), s = Math.sin(ang); return add(add(mul(p, c), mul(cross(ax, p), s)), mul(ax, dot(ax, p) * (1 - c))); }
  function pieces(M) {
    if (M.P) return M.P;
    const Z = root.Puzzles, name = M.name, n = M.st.length, home = M.st.map((s) => mid(s.p));
    const faceOf = new Array(n); M.faces.forEach((f, fi) => f.idx.forEach((i) => { faceOf[i] = fi; }));
    const mvs = MOVES[name].map((t) => Z.parse(name, t)[0]);
    const sig = home.map(() => '');
    for (const mv of mvs) {
      const m = Z.start(name, [], '', false); Z.applyMove(m, mv);
      m.st.forEach((s, i) => { const moved = s.p.some((q, k) => Math.abs(q[0] - M.st[i].p[k][0]) + Math.abs(q[1] - M.st[i].p[k][1]) + Math.abs(q[2] - M.st[i].p[k][2]) > 1e-6); sig[i] += moved ? 1 : 0; });
    }
    const groups = new Map(); sig.forEach((s, i) => { if (!groups.has(s)) groups.set(s, []); groups.get(s).push(i); });
    const pos = [...groups.values()].map((g) => {
      if (g.length === 3) { const o = add(add(home[g[0]], home[g[1]]), home[g[2]]); if (dot(cross(sub(home[g[1]], home[g[0]]), sub(home[g[2]], home[g[0]])), o) > 0) g = [g[0], g[2], g[1]]; } // clockwise seen from outside
      return { g, c: mid(g.map((i) => home[i])) };
    });
    const find = (c) => pos.findIndex((q) => Math.abs(q.c[0] - c[0]) + Math.abs(q.c[1] - c[1]) + Math.abs(q.c[2] - c[2]) < 1e-5);
    pos.forEach((P, l) => { // the places this piece can reach
      const seen = new Set([l]), todo = [l];
      while (todo.length) {
        const q = pos[todo.pop()];
        for (const mv of mvs) {
          if (!q.g.every((i) => mv.sel(dot(home[i], mv.axis)))) continue;
          const to = find(mid(q.g.map((i) => rotP(home[i], mv.axis, mv.ang))));
          if (to >= 0 && !seen.has(to)) { seen.add(to); todo.push(to); }
        }
      }
      P.orbit = [...seen];
    });
    pos.forEach((P) => { // a piece that can be at a place shows its own sides there, turned any way round
      const len = P.g.length, out = new Set();
      for (const q of P.orbit) { if (pos[q].g.length !== len) continue; for (let a = 0; a < len; a++) out.add(P.g.map((_, k) => faceOf[pos[q].g[(k - a + len) % len]]).join(',')); }
      P.cands = [...out].map((s) => s.split(',').map(Number));
    });
    const byFace = M.faces.map((_, f) => pos.map((P, l) => l).filter((l) => pos[l].g.some((i) => faceOf[i] === f)));
    const adj = M.faces.map(() => new Set()); // sides that meet: the two sides of a piece that has two stickers... or more
    pos.forEach((P) => P.g.forEach((i) => P.g.forEach((j) => { if (faceOf[i] !== faceOf[j]) adj[faceOf[i]].add(faceOf[j]); })));
    // the whole puzzle turned (never mirrored): where each side goes
    const base = Z.start(name, [], '', false), faceRots = [], key = (f) => mid(base.faces[f]);
    const frame = (f, v) => { const o = key(f), n = unit(o), u = unit(sub(base.faces[f][v], o)); return [u, cross(n, u), n]; };
    for (let f = 0; f < M.faces.length; f++) for (let v = 0; v < base.faces[f].length; v++) {
      const [a1, a2, a3] = frame(0, 0), [b1, b2, b3] = frame(f, v);
      const rho = M.faces.map((_, g) => { const h = key(g), c = [dot(h, a1), dot(h, a2), dot(h, a3)], q = add(add(mul(b1, c[0]), mul(b2, c[1])), mul(b3, c[2])); return M.faces.findIndex((_, x) => { const k = key(x); return Math.abs(k[0] - q[0]) + Math.abs(k[1] - q[1]) + Math.abs(k[2] - q[2]) < 1e-5; }); });
      if (rho.every((x) => x >= 0) && new Set(rho).size === rho.length) faceRots.push(rho);
    }
    return (M.P = { pos, byFace, faceOf, adj, faceRots });
  }

  // ----- Finding one side in a picture
  function solve(A, b) {
    const n = b.length, M = A.map((r, i) => r.concat([b[i]]));
    for (let c = 0; c < n; c++) {
      let p = c; for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r;
      if (Math.abs(M[p][c]) < 1e-12) return null;
      [M[c], M[p]] = [M[p], M[c]];
      for (let r = 0; r < n; r++) if (r !== c) { const f = M[r][c] / M[c][c]; for (let k = c; k <= n; k++) M[r][k] -= f * M[c][k]; }
    }
    return M.map((r, i) => r[n] / r[i]);
  }
  // layout point -> picture point from matched pairs: a homography when there are enough, else affine
  function fitPairs(pairs, persp) {
    if (persp && pairs.length >= 6) {
      const AtA = Array.from({ length: 8 }, () => new Array(8).fill(0)), Atb = new Array(8).fill(0);
      for (const [X, Y, x, y] of pairs) for (const [row, t] of [[[X, Y, 1, 0, 0, 0, -x * X, -x * Y], x], [[0, 0, 0, X, Y, 1, -y * X, -y * Y], y]]) {
        for (let i = 0; i < 8; i++) { Atb[i] += row[i] * t; for (let j = 0; j < 8; j++) AtA[i][j] += row[i] * row[j]; }
      }
      const h = solve(AtA, Atb);
      if (h && Math.abs(h[6]) < 0.5 && Math.abs(h[7]) < 0.5) return (X, Y) => { const z = h[6] * X + h[7] * Y + 1; return [(h[0] * X + h[1] * Y + h[2]) / z, (h[3] * X + h[4] * Y + h[5]) / z]; };
    }
    if (pairs.length < 3) return null;
    const AtA = Array.from({ length: 3 }, () => new Array(3).fill(0)), bx = [0, 0, 0], by = [0, 0, 0];
    for (const [X, Y, x, y] of pairs) { const r = [X, Y, 1]; for (let i = 0; i < 3; i++) { bx[i] += r[i] * x; by[i] += r[i] * y; for (let j = 0; j < 3; j++) AtA[i][j] += r[i] * r[j]; } }
    const ax = solve(AtA, bx), ay = solve(AtA, by);
    if (!ax || !ay || ax[0] * ay[1] - ax[1] * ay[0] <= 0) return null; // a mirrored fit is never a side seen from outside
    return (X, Y) => [ax[0] * X + ax[1] * Y + ax[2], ay[0] * X + ay[1] * Y + ay[2]];
  }
  // how flat a side looks: 1 when seen straight on, smaller the more it is turned away (the two stretches of the mapping)
  const squash = (map) => { const e = 0.01, a = map(0, 0), b = map(e, 0), c = map(0, e), A = [(b[0] - a[0]) / e, (b[1] - a[1]) / e], B = [(c[0] - a[0]) / e, (c[1] - a[1]) / e];
    const p2 = A[0] * A[0] + A[1] * A[1], q2 = B[0] * B[0] + B[1] * B[1], r = A[0] * B[0] + A[1] * B[1], tr = (p2 + q2) / 2, d = Math.sqrt(Math.max(0, tr * tr - (p2 * q2 - r * r))); return Math.sqrt(Math.max(0, tr - d) / (tr + d)); };
  const jac = (map, p) => { const e = 0.01, a = map(p[0], p[1]), b = map(p[0] + e, p[1]), c = map(p[0], p[1] + e); return Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])) / (e * e); };

  // how well a mapping puts the layout's stickers on patches: which patch each sticker found
  function score(T, bl, grid, map) {
    const hit = new Array(T.c.length).fill(-1), used = new Set(); let cnt = 0, err = 0;
    T.c.forEach((c, k) => {
      const q = map(c[0], c[1]), J = jac(map, c), tol = 0.32 * T.sp[k] * Math.sqrt(J), want = T.a[k] * J;
      let best = -1, bd = tol;
      for (const b of grid.near(q[0], q[1], tol)) { const d = Math.hypot(b.x - q[0], b.y - q[1]); const r = b.n / want; if (d < bd && r > 0.1 && r < 1.4) { bd = d; best = b.id; } }
      if (best >= 0 && !used.has(best)) { hit[k] = best; used.add(best); cnt++; err += bd / tol; }
    });
    return { hit, cnt, err };
  }
  function makeGrid(bl, cell) {
    const g = new Map(), key = (i, j) => i + ',' + j;
    bl.forEach((b, id) => { b.id = id; const k = key(Math.floor(b.x / cell), Math.floor(b.y / cell)); if (!g.has(k)) g.set(k, []); g.get(k).push(b); });
    return {
      near(x, y, r) {
        const out = [], i0 = Math.floor((x - r) / cell), i1 = Math.floor((x + r) / cell), j0 = Math.floor((y - r) / cell), j1 = Math.floor((y + r) / cell);
        for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) { const a = g.get(key(i, j)); if (a) out.push(...a); }
        return out;
      },
    };
  }
  function fit(T, bl) {
    if (bl.length < 3) return [];
    const cell = Math.max(4, Math.sqrt(bl.reduce((a, b) => a + b.n, 0) / bl.length) * 2), grid = makeGrid(bl, cell);
    const cands = [];
    for (const A of bl) for (const i of T.reps) {
      const s0 = Math.sqrt(A.n / (T.a[i] * 0.6));
      for (const j of T.nb[i]) {
        const dT = [T.c[j][0] - T.c[i][0], T.c[j][1] - T.c[i][1]], L = Math.hypot(...dT) * s0, want = A.n * T.a[j] / T.a[i];
        for (const B of grid.near(A.x, A.y, 2.8 * L)) {
          if (B === A) continue;
          const dx = B.x - A.x, dy = B.y - A.y, d = Math.hypot(dx, dy), r = B.n / want;
          if (d < 0.5 * L || d > 2.8 * L || r < 0.25 || r > 4) continue; // small patches lose much of their size at their edges: a wide range
          // the similarity that puts sticker i on A and sticker j on B (turning and scaling, never mirroring)
          const den = dT[0] * dT[0] + dT[1] * dT[1], zr = (dx * dT[0] + dy * dT[1]) / den, zi = (dy * dT[0] - dx * dT[1]) / den;
          const map = (X, Y) => { const px = X - T.c[i][0], py = Y - T.c[i][1]; return [A.x + zr * px - zi * py, A.y + zi * px + zr * py]; };
          const sc = score(T, bl, grid, map);
          if (sc.cnt >= 3) cands.push(Object.assign(sc, { map }));
        }
      }
    }
    // the most promising few, each refined; the picture decides between them (see detect)
    cands.sort((a, b) => b.cnt - a.cnt || a.err - b.err);
    const out = [], seen = new Set();
    for (const c of cands) {
      const key = c.hit.join();
      if (seen.has(key)) continue;
      seen.add(key);
      out.push(refine(T, bl, grid, c));
      if (out.length >= 8) break;
    }
    return out;
  }
  function refine(T, bl, grid, best) {
    // fit to the matched patches, look again
    for (let round = 0; round < 3; round++) {
      const pairs = []; best.hit.forEach((h, k) => { if (h >= 0) pairs.push([T.c[k][0], T.c[k][1], bl[h].x, bl[h].y]); });
      const map = fitPairs(pairs, round > 0);
      if (!map) break;
      const sc = score(T, bl, grid, map);
      if (sc.cnt < best.cnt) break;
      best = Object.assign(sc, { map });
    }
    // patches inside the side that no sticker claimed: the fit is off (or sits across two sides)
    const out = T.outline.map((p) => best.map(p[0], p[1])), claimed = new Set(best.hit.filter((h) => h >= 0));
    const inside = (x, y) => out.every((a, i) => { const b = out[(i + 1) % out.length]; return (b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0]) >= 0; });
    best.stray = bl.filter((b) => !claimed.has(b.id) && inside(b.x, b.y) && b.n > 0.3 * Math.min(...T.a) * jac(best.map, [0, 0])).length;
    best.outline = out;
    return best;
  }

  // the colour of one sticker: points in the middle part of its outline, glare dropped, the median
  function sampleSticker(img, map, poly, k) {
    const c = mid2(poly), px = [];
    const pts = [c]; for (const v of poly) for (const t of [0.2, 0.4]) pts.push([c[0] + (v[0] - c[0]) * t, c[1] + (v[1] - c[1]) * t]);
    for (let i = 0; i < poly.length; i++) { const a = poly[i], b = poly[(i + 1) % poly.length], e = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; for (const t of [0.25, 0.45]) pts.push([c[0] + (e[0] - c[0]) * t, c[1] + (e[1] - c[1]) * t]); }
    for (const p of pts) {
      const q = map(p[0], p[1]), x = Math.round(q[0] * k + k / 2), y = Math.round(q[1] * k + k / 2);
      if (x < 0 || y < 0 || x >= img.width || y >= img.height) continue;
      const i = (y * img.width + x) * 4; px.push([img.data[i], img.data[i + 1], img.data[i + 2]]);
    }
    if (!px.length) return { rgb: [0, 0, 0], spread: 1, glare: 0 };
    const isGlare = (q) => Math.min(q[0], q[1], q[2]) > 205 && Math.max(q[0], q[1], q[2]) - Math.min(q[0], q[1], q[2]) < 40;
    const dull = px.filter((q) => !isGlare(q)), glare = 1 - dull.length / px.length, use = dull.length >= px.length * 0.3 ? dull : px;
    const med = [0, 1, 2].map((ch) => { const v = use.map((q) => q[ch]).sort((a, b) => a - b); return v[v.length >> 1]; });
    return { rgb: med, spread: 0, glare };
  }

  // the dark lines between the stickers (the puzzle's body): the share of points on the sticker edges that are clearly
  // darker than the middle of their sticker. Patches that only happen to lie in the pattern have no such lines.
  function frame(img, map, T, k) {
    const lum = (p) => { const q = map(p[0], p[1]), x = Math.round(q[0] * k + k / 2), y = Math.round(q[1] * k + k / 2); if (x < 0 || y < 0 || x >= img.width || y >= img.height) return -1; const i = (y * img.width + x) * 4; return img.data[i] + img.data[i + 1] + img.data[i + 2]; };
    let dark = 0, all = 0;
    T.polys.forEach((poly) => {
      const c = mid2(poly), Lc = lum(c);
      for (let e = 0; e < poly.length; e++) {
        const a = poly[e], b = poly[(e + 1) % poly.length];
        for (const t of [0.3, 0.5, 0.7]) { // on the edge and just inside it (the outer edge of a side has its dark border inside only)
          const q = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], L1 = lum(q), L2 = lum([c[0] + (q[0] - c[0]) * 0.94, c[1] + (q[1] - c[1]) * 0.94]);
          const L = L1 < 0 ? L2 : L2 < 0 ? L1 : Math.min(L1, L2);
          all++; if (L >= 0 && Lc > 0 && L < 0.62 * Lc) dark++;
        }
      }
    });
    return dark / all;
  }

  // between two stickers that touch there is one dark line, not two: two mean the layout was laid one row too far out,
  // over stickers of the next side. Counts the pairs of touching stickers with more than one dark line between them.
  function between(img, map, T, k) {
    const lum = (p) => { const q = map(p[0], p[1]), x = Math.round(q[0] * k + k / 2), y = Math.round(q[1] * k + k / 2); if (x < 0 || y < 0 || x >= img.width || y >= img.height) return -1; const i = (y * img.width + x) * 4; return img.data[i] + img.data[i + 1] + img.data[i + 2]; };
    let bad = 0;
    for (const [a, b] of T.touch) {
      const A = T.c[a], B = T.c[b], La = lum(A), Lb = lum(B);
      if (La <= 0 || Lb <= 0) continue;
      let runs = 0, inDark = false;
      for (let q = 1; q < 40; q++) {
        const t = q / 40, L = lum([A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t]);
        const d = L >= 0 && L < 0.55 * Math.min(La, Lb);
        if (d && !inDark) runs++;
        inDark = d;
      }
      if (runs > 1) bad++;
    }
    return bad;
  }

  function detect(img, name, opts = {}) {
    const M = model(name), T = M.T, s = D.shrink(img, opts.target || 320), mag = D.edges(s), maxSize = 0.95 * Math.min(s.w, s.h);
    let best = null;
    for (const t of opts.thresholds || [30, 18, 50]) {
      const bl = D.blobs(s, mag, t, false);
      for (const f of fit(T, bl)) {
        if (opts.debug && f.stray > 1) opts.debug.push({ t, cnt: f.cnt, stray: f.stray, c: f.map(0, 0).map((v) => Math.round(v * s.k)) });
        if (f.stray > 1) continue;
        const size = Math.max(...f.outline.map((p) => Math.max(...f.outline.map((q) => Math.hypot(p[0] - q[0], p[1] - q[1])))));
        if (size > maxSize || squash(f.map) < 0.62) continue; // a side turned far away is not the one being shown
        f.dark = frame(img, f.map, T, s.k);
        if (opts.debug) opts.debug.push({ t, cnt: f.cnt, stray: f.stray, dark: +f.dark.toFixed(2), size: +size.toFixed(0), c: f.map(0, 0).map((v) => Math.round(v * s.k)) });
        if (f.dark < (f.cnt === M.K ? 0.35 : f.cnt === M.K - 1 ? 0.45 : 0.6)) continue; // every sticker found: thin lines are enough
        if (name === 'Skewb') { f.twice = between(img, f.map, T, s.k); if (f.twice) continue; } // the Skewb's corner stickers are easily taken from the next side
        f.val = f.cnt + 4 * f.dark - 0.7 * f.stray;
        if (!best || f.val > best.val) best = f;
      }
      if (best && best.cnt === M.K && !best.stray && best.dark > 0.8) break;
    }
    if (!best) return null;
    const map = best.map, colours = [], info = [];
    const cells = T.c.map((c) => map(c[0], c[1]).map((v) => v * s.k));
    T.polys.forEach((p, k) => { const sm = sampleSticker(img, map, p, s.k); sm.miss = best.hit[k] < 0; colours.push(sm.rgb); info.push(sm); }); // miss: not seen as a patch of its own
    const quad = best.outline.map((p) => p.map((v) => v * s.k));
    const turns = quad.map((a, i) => { const b = quad[(i + 1) % quad.length], c = quad[(i + 2) % quad.length]; return (b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]); });
    if (!(turns.every((t) => t > 0) || turns.every((t) => t < 0))) return null; // the outline must be a sensible convex shape
    const size = Math.max(...quad.map((p) => Math.max(...quad.map((q) => Math.hypot(p[0] - q[0], p[1] - q[1])))));
    return { found: best.cnt, cells, colours, info, quad, size, polys: T.polys.map((p) => p.map((q) => map(q[0], q[1]).map((v) => v * s.k))) };
  }

  // ----- Capturing: the cube scan's rules, with this puzzle's side shape
  function Session(name, opts = {}) {
    const M = model(name), K = M.K;
    return SC.Session(0, Object.assign({ K, rots: M.T.rots, total: M.total, centre: M.T.centre, minTiles: Math.ceil(K * 0.6), capTiles: K <= 5 ? K : Math.ceil(K * 0.8) }, opts));
  }

  // ----- The captured sides -> the puzzle. sides: [{ rgb: [K colours] }], one per side of the puzzle.
  // Returns { st (the solver's colours, model order), check (sticker numbers to look at), decided } or null when nothing fits.
  const feat = (c) => { const s = c[0] + c[1] + c[2] + 15; return [(c[0] + 5) / s, (c[1] + 5) / s, (c[2] + 5) / s, 0.15 * (c[0] + c[1] + c[2]) / 765]; };
  const dist2 = (a, b) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2 + (a[3] - b[3]) ** 2;
  const hexRGB = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  function resolve(name, sides, o = {}) {
    const M = model(name), K = M.K, C = M.total, k = sides.length, sv = M.sv;
    if (k !== C) return null;
    // 1. the colours: one group per side, K stickers each
    const F = []; sides.forEach((s) => s.rgb.forEach((c) => F.push(feat(c))));
    const ce = M.T.centre;
    let means = ce >= 0 ? sides.map((s) => feat(s.rgb[ce])) : [F[0]];
    while (means.length < C) { let far = -1, bi = 0; F.forEach((f, i) => { const d = Math.min(...means.map((q) => dist2(f, q))); if (d > far) { far = d; bi = i; } }); means.push(F[bi]); }
    // stickers that were not seen as a patch of their own (a finger, a reflection) do not take a place in a group
    const out = new Set(); sides.forEach((s, f) => (s.miss || []).forEach((m, j) => { if (m && j !== ce) out.add(f * K + j); }));
    let group = [], sig2 = 1;
    for (let round = 0; round < 20; round++) {
      if (round === 10) { // and neither do colours far from every group
        let sp = 0, cnt = 0; F.forEach((x, i) => { if (!out.has(i)) { sp += dist2(x, means[group[i]]); cnt++; } }); sig2 = Math.max(4e-4, sp / Math.max(1, cnt));
        F.forEach((x, i) => { if (Math.min(...means.map((q) => dist2(x, q))) > 16 * sig2) out.add(i); });
      }
      group = new Array(F.length).fill(-1);
      const left = new Array(C).fill(K), items = [];
      if (ce >= 0) sides.forEach((s, f) => { group[f * K + ce] = f; left[f]--; });
      F.forEach((x, i) => { if (group[i] < 0) means.forEach((q, g) => items.push([dist2(x, q), i, g])); });
      items.sort((a, b) => a[0] - b[0]);
      for (const [, i, g] of items) if (group[i] < 0 && !out.has(i) && left[g] > 0) { group[i] = g; left[g]--; }
      for (const [, i, g] of items) if (group[i] < 0 && out.has(i)) group[i] = g; // the nearest group, without taking a place
      means = means.map((q, g) => { const mine = F.filter((_, i) => group[i] === g && !out.has(i)); return mine.length ? q.map((_, j) => mine.reduce((a, x) => a + x[j], 0) / mine.length) : q; });
    }
    { let sp = 0, cnt = 0; F.forEach((x, i) => { if (!out.has(i)) { sp += dist2(x, means[group[i]]); cnt++; } }); sig2 = Math.max(4e-4, sp / Math.max(1, cnt)); }
    const cost = F.map((x) => means.map((q) => dist2(x, q) / (2 * sig2)));
    // the groups get the solver's colours that look most like them
    const rgbMean = means.map((_, g) => { const mine = []; sides.forEach((s, f) => s.rgb.forEach((c, j) => { if (group[f * K + j] === g && !out.has(f * K + j)) mine.push(c); })); if (!mine.length) mine.push([128, 128, 128]); return [0, 1, 2].map((ch) => mine.reduce((a, c) => a + c[ch], 0) / mine.length); });
    const nameCost = rgbMean.map((c) => M.colours.map((h) => dist2(feat(c), feat(hexRGB(h)))));
    let name2 = SC.hungarian(nameCost);
    // Megaminx: twelve colours, some close (two greens, two blues, yellow and cream...). If the colours as named do not fit,
    // two names swapped are tried next, the likeliest swaps first
    const namings = [name2];
    if (name === 'Megaminx') {
      const sw = [];
      for (let a = 0; a < C; a++) for (let b = a + 1; b < C; b++) sw.push([nameCost[a][name2[b]] + nameCost[b][name2[a]] - nameCost[a][name2[a]] - nameCost[b][name2[b]], a, b]);
      sw.sort((x, y) => x[0] - y[0]).forEach(([, a, b]) => { const n2 = name2.slice(); n2[a] = name2[b]; n2[b] = name2[a]; namings.push(n2); });
    }
    // 2. which side is which: side 0 on the first face, then face after face (each touching faces already placed),
    //    every unused side in every turn, kept only while the solver says the stickers can belong to a real puzzle
    const label = group.slice();
    let sols = [], calls = 0;
    const deadline = Date.now() + (o.time || 6000); // a phone should not think for long: past this, what was found counts
    const LIMIT = o.limit || (name === 'Megaminx' ? 4 : 64), PP = pieces(M), fixedNames = ce >= 0 && name === 'Megaminx'; // Megaminx centres never move: a side's centre names its colour
    // which colour belongs to which side: first the site's own colour scheme, turned any way (not its mirror image, which can
    // fit the same pictures); only if nothing fits that way, any scheme (a puzzle with other colours)
    const allPerms = (() => { if (fixedNames) return null; const out = [], go = (x, rest) => { if (!rest.length) out.push(x); rest.forEach((v, i) => go(x.concat([v]), rest.filter((_, j) => j !== i))); }; go([], [...Array(C).keys()]); return out; })();
    const schemePerms = (() => {
      if (fixedNames) return null;
      const homeFace = new Map(M.faces.map((f, fi) => [M.st[f.idx[0]].c, fi])), w0 = [...Array(C).keys()].map((g) => homeFace.get(M.colours[name2[g]]));
      if (w0.some((f) => f === undefined) || new Set(w0).size !== C) return [];
      const seen = new Set(); return PP.faceRots.map((rho) => w0.map((f) => rho[f])).filter((w) => { const k = w.join(); if (seen.has(k)) return false; seen.add(k); return true; });
    })();
    let perms = schemePerms;
    const paintOf = (lab) => lab.map((g) => (g < 0 ? null : M.colours[name2[g]]));
    // Megaminx: the centres never move against each other, so the colour of a side's centre says which face it is
    let faceOfSide = null;
    const homeFace = fixedNames ? (() => { const solved = sv.fromMoves(''); return new Map(M.faces.map((_, f) => [solved[M.faceMap[f][0][ce]], f])); })() : null;
    // unknown: sticker numbers (in capture order) left open, so that a misread one cannot block the real puzzle
    function search(unknown) {
      sols = []; calls = 0;
      const lab = new Array(M.st.length).fill(-1), used = new Array(C).fill(false), place = [];
      const put = (face, side, r) => { M.faceMap[face][r].forEach((si, j) => { const i = side * K + j; lab[si] = unknown.has(i) ? -1 : label[i]; }); };
      const clear = (face) => { M.faceMap[face][0].forEach((si) => { lab[si] = -1; }); };
      const fits = (l, nameOf) => { // can a real piece be at place l, with the colours known so far?
        const P = PP.pos[l], known = [];
        P.g.forEach((si, k) => { const g = lab[si]; if (g >= 0 && nameOf(g) >= 0) known.push([k, nameOf(g)]); });
        return !known.length || P.cands.some((t) => known.every(([k, f]) => t[k] === f));
      };
      const rec = (d, ways) => {
        if (o.debug) o.debug.depth = Math.max(o.debug.depth || 0, d), o.debug.calls = calls;
        if (sols.length >= LIMIT || calls > (o.budget || 20000) || Date.now() > deadline) return;
        if (d === C) { // every side placed: the solver must be able to solve it
          const paint = paintOf(lab), full = unknown.size ? fillOpen(paint) : paint;
          if (full.every(Boolean) && sv.solve(full).error) { if (o.debug) o.debug.leafFail = (o.debug.leafFail || 0) + 1, o.debug.err = sv.solve(full).error; return; }
          sols.push({ paint, place: place.slice() });
          return;
        }
        const face = M.order[d];
        for (let s = 0; s < C; s++) {
          if (used[s] || (fixedNames && faceOfSide[s] !== face)) continue;
          for (let r = 0; r < M.m; r++) {
            put(face, s, r); calls++;
            let next = null;
            if (fixedNames) { if (PP.byFace[face].every((l) => fits(l, (g) => faceOfSide[g]))) next = true; }
            else { const keep = ways.filter((w) => PP.byFace[face].every((l) => fits(l, (g) => w[g]))); if (keep.length) next = keep; }
            if (next) { used[s] = true; place.push([face, s, r]); rec(d + 1, next); place.pop(); used[s] = false; }
            clear(face);
            if (sols.length >= LIMIT) return;
          }
        }
      };
      if (fixedNames) { rec(0, true); return; } // every side's face is known; only how it is turned is not
      const f0 = M.order[0];
      used[0] = true; put(f0, 0, 0); place.push([f0, 0, 0]);
      { const keep = perms.filter((w) => PP.byFace[f0].every((l) => fits(l, (g) => w[g]))); if (keep.length) rec(1, keep); }
    }
    const fillOpen = (paint) => { const ded = sv.deduce(paint, paint.map(Boolean)); return paint.map((c, i) => c || ded[i] || null); };
    // the stickers most likely misread: far from their group's colour, or nearly as close to another group
    const doubt = F.map((_, i) => { const c = cost[i], mine = c[label[i]], alt = Math.min(...c.filter((_, g) => g !== label[i])); return { i, d: mine - 0.5 * (alt - mine) }; }).filter((x) => !out.has(x.i)).sort((x, y) => y.d - x.d).map((x) => x.i);
    let unknown = new Set();
    for (const set of fixedNames ? namings : [schemePerms, allPerms]) {
      if (Date.now() > deadline) break;
      if (fixedNames) { name2 = set; faceOfSide = sides.map((_, s) => homeFace.get(M.colours[name2[label[s * K + ce]]])); if (new Set(faceOfSide).size !== C) continue; }
      else perms = set;
      for (let n = 0; n <= 4; n++) {
        unknown = new Set([...out, ...doubt.slice(0, n)]);
        search(unknown);
        if (sols.length) break;
      }
      if (sols.length) break;
    }
    if (!sols.length) return null;
    // stickers left open: the colour the solver can work out, else the colour that was seen (and a ring)
    const open = new Set();
    const fill = (s, first) => {
      const ded = unknown.size ? sv.deduce(s.paint, s.paint.map(Boolean)) : s.paint, out = s.paint.slice();
      s.place.forEach(([face, side, r]) => M.faceMap[face][r].forEach((si, j) => { if (out[si] === null) { out[si] = ded[si] || M.colours[name2[label[side * K + j]]]; if (!ded[si] && first) open.add(si); } }));
      return out;
    };
    const filled = sols.map((s, q) => fill(s, q === 0)), st = filled[0];
    // stickers to check: one left open that the solver could not work out, a place where two fitting puzzles differ,
    // or a doubtful colour that the rest of the puzzle does not confirm
    const check = new Set(open);
    for (const s of filled.slice(1)) s.forEach((c, i) => { if (c !== st[i]) check.add(i); });
    const where = (i) => { const pl = sols[0].place.find((q) => q[1] === Math.floor(i / K)); return M.faceMap[pl[0]][pl[2]][i % K]; };
    const why = {};
    F.forEach((_, i) => {
      why[where(i)] = [cost[i][label[i]].toFixed(1), Math.min(...cost[i].filter((_, g) => g !== label[i])).toFixed(1), unknown.has(i) ? 'open' : out.has(i) ? 'out' : ''];
      if (unknown.has(i)) return;
      const c = cost[i], mine = c[label[i]], low = Math.min(...c.filter((_, g) => g !== label[i])), si = where(i);
      if (!(mine > low - 0.7 || mine > 4) || check.has(si)) return;
      const p2 = st.slice(); p2[si] = null;
      if (sv.deduce(p2, p2.map(Boolean))[si] !== st[si]) check.add(si);
    });
    return { st, check: [...check], decided: sols.length === 1 && !open.size, sols: sols.length, why };
  }

  root.ScanPuz = { model, detect, Session, resolve, fit, pieces };
})(typeof window !== 'undefined' ? window : globalThis);
