// Finds one cube face and its nine tiles in a picture, with no grid to fit.
// Steps: shrink the picture, mark colour edges, collect the patches between edges, keep patches shaped like a tile,
// look for nine patches that sit on a 3x3 lattice (some may be missing), fit the lattice, read the colour in each cell.
(function (root) {
  'use strict';

  // picture -> small RGB arrays (box average), width about `target`
  function shrink(img, target) {
    const k = Math.max(1, Math.round(img.width / target)), w = Math.floor(img.width / k), h = Math.floor(img.height / k), n = w * h;
    const R = new Float32Array(n), G = new Float32Array(n), B = new Float32Array(n), d = img.data, W = img.width, kk = k * k;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      let r = 0, g = 0, b = 0;
      for (let dy = 0; dy < k; dy++) { let i = ((y * k + dy) * W + x * k) * 4; for (let dx = 0; dx < k; dx++, i += 4) { r += d[i]; g += d[i + 1]; b += d[i + 2]; } }
      const j = y * w + x; R[j] = r / kk; G[j] = g / kk; B[j] = b / kk;
    }
    return { R, G, B, w, h, k };
  }

  // edge strength: the biggest colour change across each pixel, in any of the three channels
  function edges(s) {
    const { R, G, B, w, h } = s, m = new Float32Array(w * h);
    for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
      const i = y * w + x;
      let best = 0;
      for (const C of [R, G, B]) {
        const gx = C[i + 1] - C[i - 1], gy = C[i + w] - C[i - w], v = Math.abs(gx) + Math.abs(gy);
        if (v > best) best = v;
      }
      // a dark groove between two tiles of the same colour: darker than both sides
      const L = (j) => R[j] + G[j] + B[j], c = L(i), dx = Math.min(L(i - 1), L(i + 1)) - c, dy = Math.min(L(i - w), L(i + w)) - c;
      const groove = Math.max(dx, dy, 0) * 0.8;
      m[i] = Math.max(best, groove);
    }
    return m;
  }

  // patches between edges, with the numbers needed to judge their shape
  function blobs(s, mag, T) {
    const { w, h, R, G, B } = s, n = w * h, wall = new Uint8Array(n);
    for (let i = 0; i < n; i++) if (mag[i] > T) wall[i] = 1;
    // thicken the walls by one pixel so tiles touching through a thin gap come apart
    const wall2 = new Uint8Array(n);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x;
      wall2[i] = wall[i] || (x > 0 && wall[i - 1]) || (x < w - 1 && wall[i + 1]) || (y > 0 && wall[i - w]) || (y < h - 1 && wall[i + w]) || x === 0 || y === 0 || x === w - 1 || y === h - 1 ? 1 : 0;
    }
    const lab = new Int32Array(n).fill(-1), out = [], stack = new Int32Array(n);
    const maxA = n / 10, minA = Math.max(12, n / 2500);
    for (let start = 0; start < n; start++) {
      if (wall2[start] || lab[start] >= 0) continue;
      let sp = 0, cnt = 0, sx = 0, sy = 0, sxx = 0, syy = 0, sxy = 0, sr = 0, sg = 0, sb = 0, edge = false;
      stack[sp++] = start; lab[start] = out.length;
      while (sp) {
        const i = stack[--sp], x = i % w, y = (i - x) / w;
        cnt++; sx += x; sy += y; sxx += x * x; syy += y * y; sxy += x * y; sr += R[i]; sg += G[i]; sb += B[i];
        if (x <= 1 || y <= 1 || x >= w - 2 || y >= h - 2) edge = true;
        if (x > 0 && !wall2[i - 1] && lab[i - 1] < 0) { lab[i - 1] = out.length; stack[sp++] = i - 1; }
        if (x < w - 1 && !wall2[i + 1] && lab[i + 1] < 0) { lab[i + 1] = out.length; stack[sp++] = i + 1; }
        if (y > 0 && !wall2[i - w] && lab[i - w] < 0) { lab[i - w] = out.length; stack[sp++] = i - w; }
        if (y < h - 1 && !wall2[i + w] && lab[i + w] < 0) { lab[i + w] = out.length; stack[sp++] = i + w; }
      }
      const b = { n: cnt, ok: false };
      out.push(b);
      if (edge || cnt < minA || cnt > maxA) continue;
      const mx = sx / cnt, my = sy / cnt, cxx = sxx / cnt - mx * mx + 1 / 12, cyy = syy / cnt - my * my + 1 / 12, cxy = sxy / cnt - mx * my;
      const det = cxx * cyy - cxy * cxy;
      if (det <= 0) continue;
      const q = cnt / (12 * Math.sqrt(det)); // 1.0 for any parallelogram, 1.05 for an ellipse, lower for odd shapes
      const tr = cxx + cyy, disc = Math.sqrt(Math.max(0, tr * tr / 4 - det)), l1 = tr / 2 + disc, l2 = tr / 2 - disc;
      if (q < 0.8 || q > 1.2 || l1 / l2 > 9) continue;
      Object.assign(b, { ok: true, x: mx, y: my, cxx, cyy, cxy, det, col: [sr / cnt, sg / cnt, sb / cnt] });
    }
    return out.filter((b) => b.ok);
  }

  // shape of a blob compared with the shape a tile of lattice (u,v) should have
  function shapeOK(b, u, v) {
    const exx = u[0] * u[0] + v[0] * v[0], eyy = u[1] * u[1] + v[1] * v[1], exy = u[0] * u[1] + v[0] * v[1], ed = Math.sqrt(exx * eyy - exy * exy), bd = Math.sqrt(b.det);
    const d = Math.hypot(b.cxx / bd - exx / ed, b.cyy / bd - eyy / ed, Math.SQRT2 * (b.cxy / bd - exy / ed));
    const sizeRatio = b.n / Math.abs(u[0] * v[1] - u[1] * v[0]); // tile area / cell area: about 0.5-1
    return d < 0.6 && sizeRatio > 0.25 && sizeRatio < 1.3;
  }

  // the best 3x3 lattice among the blobs
  function lattice(bl) {
    let best = null;
    const N = bl.length;
    for (let a = 0; a < N; a++) {
      const A = bl[a], sa = Math.sqrt(A.n), nb = [];
      for (let b = 0; b < N; b++) {
        if (b === a) continue;
        const B = bl[b], r = B.n / A.n;
        if (r < 0.33 || r > 3) continue;
        const dx = B.x - A.x, dy = B.y - A.y, d = Math.hypot(dx, dy);
        if (d < 0.75 * sa || d > 2.4 * sa) continue;
        nb.push([dx, dy, d]);
      }
      if (nb.length < 2) continue;
      nb.sort((p, q) => p[2] - q[2]);
      const cand = nb.slice(0, 8);
      for (let i = 0; i < cand.length; i++) for (let j = i + 1; j < cand.length; j++) {
        let u = cand[i], v = cand[j];
        const cr = u[0] * v[1] - u[1] * v[0], sin = cr / (u[2] * v[2]);
        if (Math.abs(sin) < 0.55 || u[2] / v[2] > 2 || v[2] / u[2] > 2) continue;
        if (cr < 0) [u, v] = [v, u]; // keep the reading order of a side seen from outside (not mirrored)
        if (!shapeOK(A, u, v)) continue;
        const det = u[0] * v[1] - u[1] * v[0], iu = [v[1] / det, -v[0] / det], iv = [-u[1] / det, u[0] / det];
        const cell = new Map();
        for (let k = 0; k < N; k++) {
          const B = bl[k], dx = B.x - A.x, dy = B.y - A.y, fi = iu[0] * dx + iu[1] * dy, fj = iv[0] * dx + iv[1] * dy;
          const ri = Math.round(fi), rj = Math.round(fj), e = Math.max(Math.abs(fi - ri), Math.abs(fj - rj));
          if (Math.abs(ri) > 2 || Math.abs(rj) > 2 || e > 0.25) continue;
          if (!shapeOK(B, u, v)) continue;
          const key = ri + ',' + rj, old = cell.get(key);
          if (!old || old.e > e) cell.set(key, { k, e, i: ri, j: rj });
        }
        for (let i0 = -2; i0 <= 0; i0++) for (let j0 = -2; j0 <= 0; j0++) {
          let cnt = 0, err = 0; const pts = [];
          for (const c of cell.values()) if (c.i >= i0 && c.i <= i0 + 2 && c.j >= j0 && c.j <= j0 + 2) { cnt++; err += c.e; pts.push({ k: c.k, X: c.i - i0 - 1, Y: c.j - j0 - 1 }); }
          // tiles just outside the 3x3 mean we are looking at the wrong window (or another face)
          let outside = 0;
          for (const c of cell.values()) if (!(c.i >= i0 && c.i <= i0 + 2 && c.j >= j0 && c.j <= j0 + 2)) outside++;
          const score = cnt - 0.3 * outside - err * 0.5;
          if (cnt >= 4 && (!best || score > best.score)) best = { score, cnt, pts };
        }
      }
    }
    return best;
  }

  // solve small linear systems (Gauss with pivoting)
  function solve(A, b) {
    const n = b.length, M = A.map((r, i) => r.concat([b[i]]));
    for (let c = 0; c < n; c++) {
      let p = c; for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r;
      if (Math.abs(M[p][c]) < 1e-9) return null;
      [M[c], M[p]] = [M[p], M[c]];
      for (let r = 0; r < n; r++) if (r !== c) { const f = M[r][c] / M[c][c]; for (let k = c; k <= n; k++) M[r][k] -= f * M[c][k]; }
    }
    return M.map((r, i) => r[n] / r[i]);
  }
  // lattice cell (X,Y) in -1..1 -> picture point: a homography when enough tiles, else affine
  function fitMap(pts, bl) {
    const rowsUsed = new Set(pts.map((p) => p.Y)).size, colsUsed = new Set(pts.map((p) => p.X)).size;
    if (pts.length >= 6 && rowsUsed === 3 && colsUsed === 3) {
      const AtA = Array.from({ length: 8 }, () => new Array(8).fill(0)), Atb = new Array(8).fill(0);
      for (const p of pts) {
        const { X, Y } = p, x = bl[p.k].x, y = bl[p.k].y;
        for (const [row, t] of [[[X, Y, 1, 0, 0, 0, -x * X, -x * Y], x], [[0, 0, 0, X, Y, 1, -y * X, -y * Y], y]]) {
          for (let i = 0; i < 8; i++) { Atb[i] += row[i] * t; for (let j = 0; j < 8; j++) AtA[i][j] += row[i] * row[j]; }
        }
      }
      const h = solve(AtA, Atb);
      if (h && Math.abs(h[6]) < 0.4 && Math.abs(h[7]) < 0.4) return (X, Y) => { const z = h[6] * X + h[7] * Y + 1; return [(h[0] * X + h[1] * Y + h[2]) / z, (h[3] * X + h[4] * Y + h[5]) / z]; };
    }
    const AtA = Array.from({ length: 3 }, () => new Array(3).fill(0)), bx = [0, 0, 0], by = [0, 0, 0];
    for (const p of pts) { const r = [p.X, p.Y, 1]; for (let i = 0; i < 3; i++) { bx[i] += r[i] * bl[p.k].x; by[i] += r[i] * bl[p.k].y; for (let j = 0; j < 3; j++) AtA[i][j] += r[i] * r[j]; } }
    const ax = solve(AtA, bx), ay = solve(AtA, by);
    if (!ax || !ay) return null;
    return (X, Y) => [ax[0] * X + ax[1] * Y + ax[2], ay[0] * X + ay[1] * Y + ay[2]];
  }

  // colour of one cell: many points inside the middle of the tile, glare points dropped, then the median
  function sampleCell(img, map, X, Y, k) {
    const px = [];
    for (let a = -0.24; a <= 0.241; a += 0.08) for (let b = -0.24; b <= 0.241; b += 0.08) {
      const p = map(X + a, Y + b), x = Math.round(p[0] * k + k / 2), y = Math.round(p[1] * k + k / 2);
      if (x < 0 || y < 0 || x >= img.width || y >= img.height) continue;
      const i = (y * img.width + x) * 4;
      px.push([img.data[i], img.data[i + 1], img.data[i + 2]]);
    }
    if (!px.length) return { rgb: [0, 0, 0], spread: 1, glare: 0 };
    const isGlare = (c) => Math.min(c[0], c[1], c[2]) > 205 && Math.max(c[0], c[1], c[2]) - Math.min(c[0], c[1], c[2]) < 40;
    const dull = px.filter((c) => !isGlare(c));
    const glare = 1 - dull.length / px.length;
    const use = dull.length >= px.length * 0.3 ? dull : px;
    const med = [0, 1, 2].map((c) => { const v = use.map((p) => p[c]).sort((a, b) => a - b); return v[v.length >> 1]; });
    const spread = use.reduce((a, p) => a + Math.abs(p[0] - med[0]) + Math.abs(p[1] - med[1]) + Math.abs(p[2] - med[2]), 0) / use.length / 3;
    return { rgb: med, spread, glare };
  }

  // the whole step for one frame. Returns null when no face is seen.
  function detect(img, opts = {}) {
    const s = shrink(img, opts.target || 320), mag = edges(s);
    let best = null, bestBl = null;
    for (const T of opts.thresholds || [30, 18, 50]) {
      const bl = blobs(s, mag, T), L = lattice(bl);
      if (L && (!best || L.score > best.score)) { best = L; bestBl = bl; }
      if (best && best.cnt === 9) break;
    }
    if (!best) return null;
    let map = fitMap(best.pts, bestBl);
    if (!map) return null;
    // second round: with the fitted lattice, pick up blobs that sit in the cells, then fit again
    const spacing = Math.hypot(...[0, 1].map((k) => map(1, 0)[k] - map(-1, 0)[k])) / 2;
    const pts = [];
    for (let Y = -1; Y <= 1; Y++) for (let X = -1; X <= 1; X++) {
      const c = map(X, Y); let hit = -1, hd = 0.3 * spacing;
      bestBl.forEach((b, k) => { const d = Math.hypot(b.x - c[0], b.y - c[1]); if (d < hd) { hd = d; hit = k; } });
      if (hit >= 0) pts.push({ k: hit, X, Y });
    }
    if (pts.length >= best.pts.length) { const m2 = fitMap(pts, bestBl); if (m2) map = m2; }
    const found = Math.max(pts.length, best.pts.length);
    const cells = [], colours = [], info = [];
    for (let Y = -1; Y <= 1; Y++) for (let X = -1; X <= 1; X++) {
      const c = map(X, Y); cells.push([c[0] * s.k, c[1] * s.k]);
      const sm = sampleCell(img, map, X, Y, s.k); colours.push(sm.rgb); info.push(sm);
    }
    const quad = [[-1.5, -1.5], [1.5, -1.5], [1.5, 1.5], [-1.5, 1.5]].map(([X, Y]) => map(X, Y).map((v) => v * s.k));
    // the quad must be a sensible convex shape inside the picture
    let convex = true;
    for (let i = 0; i < 4; i++) { const a = quad[i], b = quad[(i + 1) % 4], c = quad[(i + 2) % 4]; if ((b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]) <= 0) convex = false; }
    if (!convex) return null;
    return { found, cells, colours, info, quad, size: spacing * s.k * 3 };
  }

  const api = { detect, shrink, edges, blobs, lattice };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.Detect = api;
})(typeof window !== 'undefined' ? window : globalThis);
