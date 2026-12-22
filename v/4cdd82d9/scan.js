// Camera scan of the 3x3 without a grid: finds a side of the cube anywhere in the camera picture, captures it once it is
// held still, and works out the whole cube from the captured sides (any order, any turn; five sides are often enough).
// Three parts, each sets one name on window: CubeModel (stickers and pieces), Detect (finding a side in a picture),
// Scanner (capturing and working out the cube). The page around it is scanlive.js. Pictures never leave the device.
// The 3x3 cube for the scan prototype: sticker order, the grid of each side, pieces, and the step that turns
// six (or five) scanned sides with unknown turn into one valid cube in the form the site's solver takes.
// Sticker order and letters are the same as Solver.LOCS in the site's solver.js: 54 letters R L U D F B.
(function (root) {
  'use strict';
  const DIRS = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
  const LET = 'RLUDFB';
  const LOCS = [], IDX = new Map();
  for (let x = -1; x <= 1; x++) for (let y = -1; y <= 1; y++) for (let z = -1; z <= 1; z++) {
    DIRS.forEach((n, d) => {
      if (n[0] * x + n[1] * y + n[2] * z !== 1) return;
      IDX.set(x + ',' + y + ',' + z + '|' + d, LOCS.length);
      LOCS.push({ p: [x, y, z], d });
    });
  }
  const loc = (p, d) => IDX.get(p[0] + ',' + p[1] + ',' + p[2] + '|' + d);
  const SOLVED = LOCS.map(({ d }) => LET[d]);

  // Each side seen straight on: row r from top, column c from left -> position. Same views as the site's current scan.
  const VIEW = {
    F: (r, c) => [c - 1, 1 - r, 1], R: (r, c) => [1, 1 - r, 1 - c], B: (r, c) => [1 - c, 1 - r, -1],
    L: (r, c) => [-1, 1 - r, c - 1], U: (r, c) => [c - 1, 1, r - 1], D: (r, c) => [c - 1, -1, 1 - r],
  };
  const GRID = {}; // letter -> 9 sticker indices, row by row
  for (const f of LET) { GRID[f] = []; for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) GRID[f].push(loc(VIEW[f](r, c), LET.indexOf(f))); }
  const OPP = { R: 'L', L: 'R', U: 'D', D: 'U', F: 'B', B: 'F' };

  // the nine tiles of a picture turned a quarter clockwise k times
  function rot(g, k) { let a = g.slice(); for (let t = 0; t < (k & 3); t++) { const b = new Array(9); for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) b[r * 3 + c] = a[(2 - c) * 3 + r]; a = b; } return a; }

  // pieces: corner slots with stickers in one turning direction (the same everywhere, so a piece keeps its order), edge slots
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const CORNERS = [], EDGES = [];
  for (let x = -1; x <= 1; x++) for (let y = -1; y <= 1; y++) for (let z = -1; z <= 1; z++) {
    const p = [x, y, z], nz = p.filter((v) => v !== 0).length;
    if (nz < 2) continue;
    const ds = [];
    DIRS.forEach((n, d) => { if (dot(n, p) === 1) ds.push(d); });
    if (nz === 3) {
      const ud = ds.find((d) => d === 2 || d === 3), rest = ds.filter((d) => d !== ud);
      let order = [ud, rest[0], rest[1]];
      if (dot(cross(DIRS[order[0]], DIRS[order[1]]), p) < 0) order = [ud, rest[1], rest[0]];
      CORNERS.push(order.map((d) => loc(p, d)));
    } else {
      const pri = ds.find((d) => d === 2 || d === 3) ?? ds.find((d) => d === 4 || d === 5);
      EDGES.push([loc(p, pri), loc(p, ds.find((d) => d !== pri))]);
    }
  }
  const CPIECE = CORNERS.map((s) => s.map((i) => SOLVED[i])), EPIECE = EDGES.map((s) => s.map((i) => SOLVED[i]));
  const isUD = (l) => l === 'U' || l === 'D', isFB = (l) => l === 'F' || l === 'B';

  // Hungarian method: cheapest one-to-one assignment for a square cost table. Returns col per row.
  function hungarian(a) {
    const n = a.length, INF = 1e18, u = new Array(n + 1).fill(0), v = new Array(n + 1).fill(0), p = new Array(n + 1).fill(0), way = new Array(n + 1).fill(0);
    for (let i = 1; i <= n; i++) {
      p[0] = i; let j0 = 0; const minv = new Array(n + 1).fill(INF), used = new Array(n + 1).fill(false);
      do {
        used[j0] = true; const i0 = p[j0]; let delta = INF, j1 = 0;
        for (let j = 1; j <= n; j++) if (!used[j]) {
          const cur = a[i0 - 1][j - 1] - u[i0] - v[j];
          if (cur < minv[j]) { minv[j] = cur; way[j] = j0; }
          if (minv[j] < delta) { delta = minv[j]; j1 = j; }
        }
        for (let j = 0; j <= n; j++) if (used[j]) { u[p[j]] += delta; v[j] -= delta; } else minv[j] -= delta;
        j0 = j1;
      } while (p[j0] !== 0);
      do { const j1 = way[j0]; p[j0] = p[j1]; j0 = j1; } while (j0);
    }
    const ans = new Array(n);
    for (let j = 1; j <= n; j++) ans[p[j] - 1] = j - 1;
    return ans;
  }
  const parity = (perm) => { let s = 0; const seen = new Array(perm.length).fill(false); for (let i = 0; i < perm.length; i++) { if (seen[i]) continue; let j = i, len = 0; while (!seen[j]) { seen[j] = true; j = perm[j]; len++; } s += len - 1; } return s & 1; };

  // cost[i][f]: how unlikely sticker i is to have the colour of side f (0 = sure). Returns the cheapest valid cube.
  function bestCube(cost, rawOnly) {
    const cc = CORNERS.map((slot) => CPIECE.map((pc) => { let best = 1e18, bt = 0; for (let t = 0; t < 3; t++) { let s = 0; for (let k = 0; k < 3; k++) s += cost[slot[k]][LET.indexOf(pc[(k + t) % 3])]; if (s < best) { best = s; bt = t; } } return [best, bt]; }));
    const ec = EDGES.map((slot) => EPIECE.map((pc) => { let best = 1e18, bt = 0; for (let t = 0; t < 2; t++) { let s = 0; for (let k = 0; k < 2; k++) s += cost[slot[k]][LET.indexOf(pc[(k + t) % 2])]; if (s < best) { best = s; bt = t; } } return [best, bt]; }));
    let cp = hungarian(cc.map((r) => r.map((x) => x[0]))), ep = hungarian(ec.map((r) => r.map((x) => x[0])));
    // twist t means the slot shows the piece's colours starting at index t; the up/down colour sits at slot index (3 - t) % 3
    let ctw = cp.map((p, s) => cc[s][p][1]), efl = ep.map((p, s) => ec[s][p][1]);
    let total = cp.reduce((a, p, s) => a + cc[s][p][0], 0) + ep.reduce((a, p, s) => a + ec[s][p][0], 0);
    if (rawOnly) return total; // a lower bound: repairs only add cost
    const twistOf = (t) => (3 - t) % 3;
    const cslot = (s, p, t) => { let c = 0; for (let k = 0; k < 3; k++) c += cost[CORNERS[s][k]][LET.indexOf(CPIECE[p][(k + t) % 3])]; return c; };
    const eslot = (s, p, t) => { let c = 0; for (let k = 0; k < 2; k++) c += cost[EDGES[s][k]][LET.indexOf(EPIECE[p][(k + t) % 2])]; return c; };
    // the rules every real cube keeps: corner twists add up, edge flips are even, both permutations have the same parity.
    // Repair: (if parity is wrong) try every swap of two pieces, then the cheapest single re-twist and single flip; keep the cheapest.
    const repair = (cp, ctw, ep, efl, extra, tag) => {
      const fixes = tag ? [tag] : [];
      const tws = ctw.reduce((a, t) => a + twistOf(t), 0) % 3;
      if (tws) {
        let best = 1e18, bs = -1, bt = 0;
        for (let s = 0; s < 8; s++) for (let t = 0; t < 3; t++) { if ((tws - twistOf(ctw[s]) + twistOf(t) + 3) % 3) continue; const d = cslot(s, cp[s], t) - cslot(s, cp[s], ctw[s]); if (d < best) { best = d; bs = s; bt = t; } }
        ctw = ctw.slice(); ctw[bs] = bt; extra += best; fixes.push('twist');
      }
      if (efl.reduce((a, t) => a + t, 0) % 2) {
        let best = 1e18, bs = -1;
        for (let s = 0; s < 12; s++) { const d = eslot(s, ep[s], 1 - efl[s]) - eslot(s, ep[s], efl[s]); if (d < best) { best = d; bs = s; } }
        efl = efl.slice(); efl[bs] = 1 - efl[bs]; extra += best; fixes.push('flip');
      }
      return { cp, ctw, ep, efl, extra, fixes };
    };
    let pick;
    if (parity(cp) === parity(ep)) pick = repair(cp, ctw, ep, efl, 0, '');
    else {
      pick = null;
      const bestT = (s, p) => { let b = 0; for (let t = 1; t < 3; t++) if (cslot(s, p, t) < cslot(s, p, b)) b = t; return b; };
      const bestF = (s, p) => (eslot(s, p, 1) < eslot(s, p, 0) ? 1 : 0);
      for (let i = 0; i < 8; i++) for (let j = i + 1; j < 8; j++) {
        const c2 = cp.slice(), t2 = ctw.slice(); [c2[i], c2[j]] = [c2[j], c2[i]]; t2[i] = bestT(i, c2[i]); t2[j] = bestT(j, c2[j]);
        const d = cslot(i, c2[i], t2[i]) + cslot(j, c2[j], t2[j]) - cslot(i, cp[i], ctw[i]) - cslot(j, cp[j], ctw[j]);
        const r = repair(c2, t2, ep, efl, d, 'parity'); if (!pick || r.extra < pick.extra) pick = r;
      }
      for (let i = 0; i < 12; i++) for (let j = i + 1; j < 12; j++) {
        const e2 = ep.slice(), f2 = efl.slice(); [e2[i], e2[j]] = [e2[j], e2[i]]; f2[i] = bestF(i, e2[i]); f2[j] = bestF(j, e2[j]);
        const d = eslot(i, e2[i], f2[i]) + eslot(j, e2[j], f2[j]) - eslot(i, ep[i], efl[i]) - eslot(j, ep[j], efl[j]);
        const r = repair(cp, ctw, e2, f2, d, 'parity'); if (!pick || r.extra < pick.extra) pick = r;
      }
    }
    total += pick.extra;
    const fixes = pick.fixes;
    cp = pick.cp; ep = pick.ep; ctw = pick.ctw; efl = pick.efl;
    if (pick.extra > 1e-6) { // the quick repair was not free: search exactly for the cheapest legal cube (cheaper than the repaired one)
      const ex = exact(cost, total + 1e-9);
      if (ex) return { st: ex.st, total: ex.total, fixes: fixes.concat(['exact']) };
    }
    const st = new Array(54);
    for (const f of LET) st[GRID[f][4]] = f;
    CORNERS.forEach((slot, s) => { for (let k = 0; k < 3; k++) st[slot[k]] = CPIECE[cp[s]][(k + ctw[s]) % 3]; });
    EDGES.forEach((slot, s) => { for (let k = 0; k < 2; k++) st[slot[k]] = EPIECE[ep[s]][(k + efl[s]) % 2]; });
    return { st, total, fixes };
  }

  // Branch and bound over every piece in every slot with the cube's rules. Returns the cheapest legal cube under `bound`, or null.
  function exact(cost, bound) {
    const slots = [];
    CORNERS.forEach((slot, s) => { const opts = []; CPIECE.forEach((pc, p) => { for (let t = 0; t < 3; t++) { let c = 0; for (let k = 0; k < 3; k++) c += cost[slot[k]][LET.indexOf(pc[(k + t) % 3])]; opts.push([c, p, t]); } }); opts.sort((a, b) => a[0] - b[0]); slots.push({ kind: 0, s, opts }); });
    EDGES.forEach((slot, s) => { const opts = []; EPIECE.forEach((pc, p) => { for (let t = 0; t < 2; t++) { let c = 0; for (let k = 0; k < 2; k++) c += cost[slot[k]][LET.indexOf(pc[(k + t) % 2])]; opts.push([c, p, t]); } }); opts.sort((a, b) => a[0] - b[0]); slots.push({ kind: 1, s, opts }); });
    // most decided slots first (big gap between best and second option)
    slots.sort((a, b) => (b.opts[1][0] - b.opts[0][0]) - (a.opts[1][0] - a.opts[0][0]));
    const rest = new Array(slots.length + 1).fill(0);
    for (let i = slots.length - 1; i >= 0; i--) rest[i] = rest[i + 1] + slots[i].opts[0][0];
    const usedC = new Array(8).fill(false), usedE = new Array(12).fill(false), cp = new Array(8), ct = new Array(8), ep = new Array(12), ef = new Array(12);
    let best = null, limit = bound, nodes = 0;
    const go = (i, acc) => {
      if (++nodes > 400000) return;
      if (acc + rest[i] >= limit) return;
      if (i === slots.length) {
        const tw = ct.reduce((a, t) => a + (3 - t) % 3, 0) % 3, fl = ef.reduce((a, t) => a + t, 0) % 2;
        if (tw || fl || parity(cp) !== parity(ep)) return;
        limit = acc; best = { cp: cp.slice(), ct: ct.slice(), ep: ep.slice(), ef: ef.slice(), total: acc };
        return;
      }
      const sl = slots[i], used = sl.kind ? usedE : usedC;
      for (const [c, p, t] of sl.opts) {
        if (acc + c + rest[i + 1] >= limit) break;
        if (used[p]) continue;
        used[p] = true; if (sl.kind) { ep[sl.s] = p; ef[sl.s] = t; } else { cp[sl.s] = p; ct[sl.s] = t; }
        go(i + 1, acc + c);
        used[p] = false;
      }
    };
    go(0, 0);
    if (!best) return null;
    const st = new Array(54);
    for (const f of LET) st[GRID[f][4]] = f;
    CORNERS.forEach((slot, s) => { for (let k = 0; k < 3; k++) st[slot[k]] = CPIECE[best.cp[s]][(k + best.ct[s]) % 3]; });
    EDGES.forEach((slot, s) => { for (let k = 0; k < 2; k++) st[slot[k]] = EPIECE[best.ep[s]][(k + best.ef[s]) % 2]; });
    return { st, total: best.total };
  }

  // Is this a cube that can be reached by turning? (every piece once, twists, flips, parity)
  function validate(st) {
    const cp = [], ep = []; let tw = 0, fl = 0;
    for (const slot of CORNERS) {
      const cols = slot.map((i) => st[i]);
      let hit = -1, t = 0;
      CPIECE.forEach((pc, p) => { for (let k = 0; k < 3; k++) if (pc.every((c, j) => c === cols[(j + k) % 3])) { hit = p; t = k; } });
      if (hit < 0 || cp.includes(hit)) return false;
      cp.push(hit); tw += cols.findIndex(isUD);
    }
    for (const slot of EDGES) {
      const cols = slot.map((i) => st[i]);
      let hit = -1;
      EPIECE.forEach((pc, p) => { if (pc[0] === cols[0] && pc[1] === cols[1]) { hit = p; } else if (pc[0] === cols[1] && pc[1] === cols[0]) { hit = p; fl++; } });
      if (hit < 0 || ep.includes(hit)) return false;
      ep.push(hit);
    }
    return tw % 3 === 0 && fl % 2 === 0 && parity(cp) === parity(ep);
  }

  // All valid cubes that agree with the known stickers (null = not seen). Stops counting at max.
  function completions(known, max = 50) {
    const out = [], st = known.slice();
    for (const f of LET) st[GRID[f][4]] = f;
    const usedC = new Array(8).fill(false), usedE = new Array(12).fill(false), cp = [], ep = [];
    let tw = 0, fl = 0;
    const edgeStep = (s) => {
      if (out.length >= max) return;
      if (s === 12) { if (tw % 3 === 0 && fl % 2 === 0 && parity(cp) === parity(ep)) out.push(st.slice()); return; }
      const slot = EDGES[s];
      for (let p = 0; p < 12; p++) if (!usedE[p]) for (let t = 0; t < 2; t++) {
        const pc = EPIECE[p];
        if (slot.some((i, k) => known[i] && known[i] !== pc[(k + t) % 2])) continue;
        usedE[p] = true; ep.push(p); fl += t; slot.forEach((i, k) => { st[i] = pc[(k + t) % 2]; });
        edgeStep(s + 1);
        usedE[p] = false; ep.pop(); fl -= t;
      }
    };
    const cornerStep = (s) => {
      if (out.length >= max) return;
      if (s === 8) { edgeStep(0); return; }
      const slot = CORNERS[s];
      for (let p = 0; p < 8; p++) if (!usedC[p]) for (let t = 0; t < 3; t++) {
        const pc = CPIECE[p];
        if (slot.some((i, k) => known[i] && known[i] !== pc[(k + t) % 3])) continue;
        usedC[p] = true; cp.push(p); const ud = (3 - t) % 3; tw += ud; slot.forEach((i, k) => { st[i] = pc[(k + t) % 3]; });
        cornerStep(s + 1);
        usedC[p] = false; cp.pop(); tw -= ud;
      }
    };
    cornerStep(0);
    return out;
  }

  // a random cube that can be reached by turning
  function randomCube(rand = Math.random) {
    const shuffle = (n) => { const a = [...Array(n).keys()]; for (let i = n - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
    let cp, ep;
    do { cp = shuffle(8); ep = shuffle(12); } while (parity(cp) !== parity(ep));
    const ct = cp.map(() => Math.floor(rand() * 3)), et = ep.map(() => Math.floor(rand() * 2));
    ct[7] = (3 - (ct.slice(0, 7).reduce((a, b) => a + (3 - b) % 3, 0) % 3)) % 3; ct[7] = (3 - ct[7]) % 3;
    et[11] = et.slice(0, 11).reduce((a, b) => a + b, 0) % 2;
    const st = new Array(54);
    for (const f of LET) st[GRID[f][4]] = f;
    CORNERS.forEach((slot, s) => { for (let k = 0; k < 3; k++) st[slot[k]] = CPIECE[cp[s]][(k + ct[s]) % 3]; });
    EDGES.forEach((slot, s) => { for (let k = 0; k < 2; k++) st[slot[k]] = EPIECE[ep[s]][(k + et[s]) % 2]; });
    return st;
  }

  // the standard colour scheme (white opposite yellow, blue opposite green, red opposite orange); the site's two schemes are this cube held two ways
  const SCHEMES = {
    yellow: { U: 'yellow', D: 'white', F: 'blue', B: 'green', R: 'red', L: 'orange' },
    white: { U: 'white', D: 'yellow', F: 'green', B: 'blue', R: 'red', L: 'orange' },
  };

  const api = { LOCS, loc, SOLVED, GRID, VIEW, OPP, LET, rot, CORNERS, EDGES, hungarian, bestCube, validate, completions, randomCube, SCHEMES, parity };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.CubeModel = api;
})(typeof window !== 'undefined' ? window : globalThis);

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
  function blobs(s, mag, T, big) {
    const { w, h, R, G, B } = s, n = w * h, wall = new Uint8Array(n);
    for (let i = 0; i < n; i++) if (mag[i] > T) wall[i] = 1;
    // thicken the walls by one pixel so tiles touching through a thin gap come apart
    const wall2 = new Uint8Array(n);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x;
      wall2[i] = wall[i] || (x > 0 && wall[i - 1]) || (x < w - 1 && wall[i + 1]) || (y > 0 && wall[i - w]) || (y < h - 1 && wall[i + w]) || x === 0 || y === 0 || x === w - 1 || y === h - 1 ? 1 : 0;
    }
    const lab = new Int32Array(n).fill(-1), out = [], stack = new Int32Array(n);
    const maxA = n / (big ? 5 : 10), minA = Math.max(12, n / 2500);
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

  // the best N x N lattice among the blobs (N = 3 unless asked otherwise)
  function lattice(bl, N3 = 3) {
    const R = N3 - 1, minCnt = N3 === 2 ? 3 : 4, half = (N3 - 1) / 2;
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
          if (Math.abs(ri) > R || Math.abs(rj) > R || e > 0.25) continue;
          if (!shapeOK(B, u, v)) continue;
          const key = ri + ',' + rj, old = cell.get(key);
          if (!old || old.e > e) cell.set(key, { k, e, i: ri, j: rj });
        }
        for (let i0 = -R; i0 <= 0; i0++) for (let j0 = -R; j0 <= 0; j0++) {
          let cnt = 0, err = 0; const pts = [];
          for (const c of cell.values()) if (c.i >= i0 && c.i <= i0 + R && c.j >= j0 && c.j <= j0 + R) { cnt++; err += c.e; pts.push({ k: c.k, X: c.i - i0 - half, Y: c.j - j0 - half }); }
          // tiles just outside the 3x3 mean we are looking at the wrong window (or another face)
          let outside = 0;
          for (const c of cell.values()) if (!(c.i >= i0 && c.i <= i0 + R && c.j >= j0 && c.j <= j0 + R)) outside++;
          const score = cnt - 0.3 * outside - err * 0.5;
          if (cnt >= minCnt && (!best || score > best.score)) best = { score, cnt, pts };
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
    if (pts.length >= 6 && rowsUsed >= 3 && colsUsed >= 3) {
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
    const N3 = opts.n || 3, half = (N3 - 1) / 2, s = shrink(img, opts.target || 320), mag = edges(s);
    let best = null, bestBl = null;
    for (const T of opts.thresholds || [30, 18, 50]) {
      const bl = blobs(s, mag, T, N3 === 2), L = lattice(bl, N3);
      if (L && (!best || L.score > best.score)) { best = L; bestBl = bl; }
      if (best && best.cnt === N3 * N3) break;
    }
    if (!best) return null;
    let map = fitMap(best.pts, bestBl);
    if (!map) return null;
    // second round: with the fitted lattice, pick up blobs that sit in the cells, then fit again
    const spacing = Math.hypot(...[0, 1].map((k) => map(1, 0)[k] - map(-1, 0)[k])) / 2;
    const pts = [];
    for (let Y = -half; Y <= half; Y++) for (let X = -half; X <= half; X++) {
      const c = map(X, Y); let hit = -1, hd = 0.3 * spacing;
      bestBl.forEach((b, k) => { const d = Math.hypot(b.x - c[0], b.y - c[1]); if (d < hd) { hd = d; hit = k; } });
      if (hit >= 0) pts.push({ k: hit, X, Y });
    }
    if (pts.length >= best.pts.length) { const m2 = fitMap(pts, bestBl); if (m2) map = m2; }
    const found = Math.max(pts.length, best.pts.length);
    const cells = [], colours = [], info = [];
    for (let Y = -half; Y <= half; Y++) for (let X = -half; X <= half; X++) {
      const c = map(X, Y); cells.push([c[0] * s.k, c[1] * s.k]);
      const sm = sampleCell(img, map, X, Y, s.k); colours.push(sm.rgb); info.push(sm);
    }
    const q = half + 0.5, quad = [[-q, -q], [q, -q], [q, q], [-q, q]].map(([X, Y]) => map(X, Y).map((v) => v * s.k));
    // the quad must be a sensible convex shape inside the picture
    let convex = true;
    for (let i = 0; i < 4; i++) { const a = quad[i], b = quad[(i + 1) % 4], c = quad[(i + 2) % 4]; if ((b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]) <= 0) convex = false; }
    if (!convex) return null;
    return { found, cells, colours, info, quad, size: spacing * s.k * N3 };
  }

  const api = { detect, shrink, edges, blobs, lattice };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.Detect = api;
})(typeof window !== 'undefined' ? window : globalThis);

// The scan itself: watches detection results frame by frame, captures a side automatically once it is held steady,
// and at the end turns the captured sides into one cube (colours, which side is which, how each side was turned).
(function (root) {
  'use strict';
  const M = root.CubeModel || require('./cubemodel.js');

  // colour of a tile apart from brightness (shares of red, green, blue) plus a little brightness
  const feat = (c) => { const s = c[0] + c[1] + c[2] + 15; return [(c[0] + 5) / s, (c[1] + 5) / s, (c[2] + 5) / s, 0.15 * (c[0] + c[1] + c[2]) / 765]; };
  const dist2 = (a, b) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2 + (a[3] - b[3]) ** 2;
  const NAMES = ['white', 'yellow', 'red', 'orange', 'blue', 'green'];
  const REF = { white: [225, 225, 225], yellow: [235, 205, 30], red: [190, 25, 35], orange: [245, 105, 20], blue: [15, 70, 195], green: [20, 155, 75] };

  // all orderings of 6 things
  const PERMS = (() => { const out = [], go = (a, rest) => { if (!rest.length) out.push(a); rest.forEach((x, i) => go(a.concat([x]), rest.filter((_, j) => j !== i))); }; go([], [0, 1, 2, 3, 4, 5]); return out; })();

  // sides: [{ rgb: [9 colours] }] in the order they were captured (5 or 6). scheme: letter -> colour name.
  function resolve(sides, scheme) {
    const F = [], owner = [];
    sides.forEach((s, f) => s.rgb.forEach((c, j) => { F.push(feat(c)); owner.push([f, j]); }));
    // group the tiles into six colours, starting from the centres (the centre colour names each side)
    let means = sides.map((s) => feat(s.rgb[4]));
    while (means.length < 6) { let far = -1, bi = 0; F.forEach((f, i) => { const d = Math.min(...means.map((m) => dist2(f, m))); if (d > far) { far = d; bi = i; } }); means.push(F[bi]); }
    const full = sides.length === 6;
    let group = [];
    for (let round = 0; round < 10; round++) {
      group = new Array(F.length).fill(-1);
      const left = new Array(6).fill(full ? 9 : 1e9), items = [];
      sides.forEach((s, f) => { group[f * 9 + 4] = f; left[f]--; });
      F.forEach((x, i) => { if (group[i] < 0) means.forEach((m, k) => items.push([dist2(x, m), i, k])); });
      items.sort((a, b) => a[0] - b[0]);
      for (const [, i, k] of items) if (group[i] < 0 && left[k] > 0) { group[i] = k; left[k]--; }
      means = means.map((m, k) => { const mine = F.filter((_, i) => group[i] === k); return mine.length ? m.map((_, j) => mine.reduce((a, x) => a + x[j], 0) / mine.length) : m; });
    }
    // name the groups: the naming of the six groups that fits the usual cube colours best
    const ref = NAMES.map((n) => feat(REF[n]));
    let bestP = null, bestD = 1e9;
    for (const p of PERMS) { let d = 0; for (let k = 0; k < 6; k++) d += dist2(means[k], ref[p[k]]); if (d < bestD) { bestD = d; bestP = p; } }
    const groupName = bestP.map((j) => NAMES[j]);
    const letterOf = {}; for (const l of M.LET) letterOf[scheme[l]] = l;
    // how sure: spread of each group
    let sp = 0, cnt = 0; F.forEach((x, i) => { if (group[i] >= 0) { sp += dist2(x, means[group[i]]); cnt++; } });
    const sig2 = Math.max(4e-4, sp / Math.max(1, cnt));
    // per tile: cost of each side's colour = -log(probability)
    const tileCost = F.map((x) => { const d = means.map((m) => dist2(x, m) / (2 * sig2)), mn = Math.min(...d), z = Math.log(d.reduce((a, v) => a + Math.exp(mn - v), 0)) - mn; const c = {}; d.forEach((v, k) => { c[letterOf[groupName[k]]] = Math.min(30, v + z); }); return c; });
    const sideLetter = sides.map((s, f) => letterOf[groupName[f]]);
    // every way the captured sides could have been turned: keep the one that makes the most believable valid cube
    const nS = sides.length, combos = 1 << (2 * nS);
    let best = null, second = null;
    const blank = () => Array.from({ length: 54 }, () => [0, 0, 0, 0, 0, 0]);
    const tableFor = (code) => {
      const cost = blank();
      for (let f = 0; f < nS; f++) {
        const k = (code >> (2 * f)) & 3, ids = M.rot(M.GRID[sideLetter[f]], 4 - k); // picture turned k quarters = cube grid turned back
        for (let j = 0; j < 9; j++) { const tc = tileCost[f * 9 + j]; cost[ids[j]] = M.LET.split('').map((l) => tc[l]); }
      }
      return cost;
    };
    // quick lower bound for every combination, then the full check (with the legality repair) from the most promising down
    const raw = [];
    for (let code = 0; code < combos; code++) raw.push([M.bestCube(tableFor(code), true), code]);
    raw.sort((a, b) => a[0] - b[0]);
    const TIE = 0.5, all = [];
    for (const [lb, code] of raw) {
      if (second && lb >= second.total && lb > best.total + TIE) break;
      const cost = tableFor(code), r = M.bestCube(cost);
      r.code = code; r.costTable = cost; all.push(r);
      if (!best || r.total < best.total) { second = best; best = r; } else if (!second || r.total < second.total) second = r;
    }
    // every answer about as good as the best one (another way the sides could have been turned)
    const near = all.filter((r) => r.total <= best.total + TIE);
    // tiles to check: the cube needed a colour that the camera did not find most likely
    const check = [];
    const seen = new Set();
    for (let f = 0; f < nS; f++) M.GRID[sideLetter[f]].forEach((i) => seen.add(i));
    for (const i of seen) {
      const c = best.costTable[i], mine = c[M.LET.indexOf(best.st[i])], low = Math.min(...c);
      if (mine > low + 0.7 || mine > 1.5) check.push(i);
    }
    // equally good answers that disagree: their differing tiles need a look
    const uniq = new Map(); near.forEach((r) => uniq.set(r.st.join(''), r));
    if (nS === 6 && uniq.size > 1) for (const r of uniq.values()) r.st.forEach((v, i) => { if (v !== best.st[i] && !check.includes(i)) check.push(i); });
    // five sides: is the sixth one decided by the other five? (over every equally good answer)
    let ask = null, options = 1, needSixth = false;
    if (nS < 6) {
      const pool = new Map();
      for (const r of uniq.values()) for (const c of M.completions(r.st.map((v, i) => (seen.has(i) ? v : null)), 200)) pool.set(c.join(''), c);
      const cands = [...pool.values()];
      options = cands.length;
      if (cands.length > 1) {
        const missing = M.LET.split('').find((l) => !sideLetter.includes(l));
        let bi = -1, bw = 1e9;
        for (const i of M.GRID[missing]) { const g = {}; cands.forEach((c) => { g[c[i]] = (g[c[i]] || 0) + 1; }); const w = Math.max(...Object.values(g)); if (w < bw) { bw = w; bi = i; } }
        const choices = [...new Set(cands.map((c) => c[bi]))];
        // one tile of the hidden side must settle it; otherwise the sixth side is needed
        if (bw === 1) ask = { tile: bi, side: missing, choices, cands }; else needSixth = true;
      }
    }
    return { st: best.st, state: best.st.join(''), margin: second ? second.total - best.total : 99, total: best.total, fixes: best.fixes, check, ask, options, needSixth, sideLetter, groupName, valid: M.validate(best.st) };
  }

  // Watches frames. onFrame(det) returns what to tell the user. Captures when the face has been steady for `steady` frames.
  function Session(opts = {}) {
    const o = Object.assign({ steady: 6, minTiles: 5, move: 0.06, colour: 0.0025, same: 0.02, capTiles: 7 }, opts);
    const sides = []; let hist = [], waitChange = false, lastMsg = '', lostFrames = 0;
    const pattern = (rgb) => rgb.map(feat);
    // same side shown again? compare tile by tile under the four turns, using only the shares of red/green/blue
    // (brightness changes a lot when the side is held differently). A lamp or window tints every tile alike, so the
    // average shift of the nine tiles is taken out first; what is left is how much the patterns differ.
    const chroma2 = (a, b) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2;
    const samePattern = (a, b) => {
      let best = 1e9;
      if (chroma2(a[4], b[4]) > 0.05) return 1; // centres clearly differ: another side (the centre names the side)
      for (let k = 0; k < 4; k++) {
        const idx = M.rot([0, 1, 2, 3, 4, 5, 6, 7, 8], k), d = b.map((x, j) => [0, 1, 2].map((c) => a[idx[j]][c] - x[c]));
        const m = [0, 1, 2].map((c) => d.reduce((t, v) => t + v[c], 0) / 9);
        best = Math.min(best, d.reduce((t, v) => t + chroma2(v, m), 0) / 9);
      }
      return best;
    };
    // the finder may start counting the tiles at another corner from frame to frame: turn this frame's order to match the last one
    const align = (det, prev) => {
      let bk = 0, bd = 1e18;
      for (let k = 0; k < 4; k++) { const idx = M.rot([0, 1, 2, 3, 4, 5, 6, 7, 8], k); let d = 0; for (let j = 0; j < 9; j++) d += Math.hypot(det.cells[idx[j]][0] - prev.cells[j][0], det.cells[idx[j]][1] - prev.cells[j][1]); if (d < bd) { bd = d; bk = k; } }
      if (!bk) return det;
      const idx = M.rot([0, 1, 2, 3, 4, 5, 6, 7, 8], bk);
      return Object.assign({}, det, { cells: idx.map((i) => det.cells[i]), colours: idx.map((i) => det.colours[i]), info: idx.map((i) => det.info[i]) });
    };
    function onFrame(det) {
      if (sides.length >= 6) return { state: 'finished', msg: 'All six sides scanned', sides: 6 };
      if (!det || det.found < o.minTiles) {
        lostFrames++;
        if (lostFrames > 2) { hist = []; if (waitChange && lostFrames > 4) waitChange = false; }
        return { state: 'searching', msg: sides.length ? 'Turn the cube to a side you have not shown yet' : 'Hold one side of the cube towards the camera', sides: sides.length };
      }
      lostFrames = 0;
      if (hist.length) det = align(det, hist[hist.length - 1].det);
      const p = pattern(det.colours);
      if (waitChange) { // after a capture: wait until a different side (or a clearly changed view) appears
        if (samePattern(p, sides[sides.length - 1].pat) < o.same) return { state: 'done-side', msg: 'Side scanned. Turn the cube to another side', sides: sides.length };
        waitChange = false; hist = [];
      }
      const prev = hist[hist.length - 1];
      const moved = prev ? Math.max(...det.cells.map((c, j) => Math.hypot(c[0] - prev.det.cells[j][0], c[1] - prev.det.cells[j][1]))) / det.size : 0;
      const changed = prev ? Math.max(...p.map((x, j) => chroma2(x, prev.p[j]))) : 0;
      if (prev && (moved > o.move || changed > o.colour)) hist = [];
      hist.push({ det, p });
      const dup = sides.findIndex((s) => samePattern(p, s.pat) < o.same);
      if (dup >= 0) { hist = []; return { state: 'duplicate', msg: 'You showed this side already. Turn to another side', sides: sides.length }; }
      if (det.found < o.capTiles) { hist = []; return { state: 'steady', msg: 'Hold the side a little straighter or closer', progress: 0, sides: sides.length }; }
      if (hist.length < o.steady) return { state: 'steady', msg: 'Hold still…', progress: hist.length / o.steady, sides: sides.length };
      // capture: average the colours of the steady frames
      const rgb = det.colours.map((_, j) => [0, 1, 2].map((c) => hist.reduce((a, h) => a + h.det.colours[j][c], 0) / hist.length));
      sides.push({ rgb, pat: pattern(rgb) });
      hist = []; waitChange = true;
      return { state: 'captured', msg: 'Side ' + sides.length + ' scanned. Turn the cube to another side', sides: sides.length, captured: true };
    }
    return { onFrame, sides, undo: () => { sides.pop(); hist = []; waitChange = false; } };
  }

  const api = { resolve, Session, feat, NAMES, REF };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.Scanner = api;
})(typeof window !== 'undefined' ? window : globalThis);
