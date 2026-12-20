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
