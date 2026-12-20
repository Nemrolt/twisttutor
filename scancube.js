// Camera scan without a grid for the 2x2, 4x4 and 5x5 (the 3x3 has its own, scan.js). Uses Detect from scan.js.
// The captured sides come in any order and any turn. Which side is which is found from the corners (even cubes have
// no fixed centre); the other pieces are then matched group by group, so the result is made of real pieces.
// Sticker positions are the ones of the site's solvers: p = [x, y, z] centred on the cube, d = 0..5 for R L U D F B.
(function (root) {
  'use strict';
  const D = root.Detect, Sc = root.Scanner;
  const DIRS = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]], LET = 'RLUDFB';
  const dirOf = (v) => DIRS.findIndex((u) => u[0] === v[0] && u[1] === v[1] && u[2] === v[2]);
  // the 24 turns of the whole cube, as 3x3 matrices
  const ROTS = (() => {
    const mm = (a, b) => [0, 1, 2].flatMap((r) => [0, 1, 2].map((c) => a[r * 3] * b[c] + a[r * 3 + 1] * b[3 + c] + a[r * 3 + 2] * b[6 + c]));
    const QX = [1, 0, 0, 0, 0, -1, 0, 1, 0], QY = [0, 0, 1, 0, 1, 0, -1, 0, 0], out = [[1, 0, 0, 0, 1, 0, 0, 0, 1]];
    for (let i = 0; i < out.length; i++) for (const q of [QX, QY]) { const m = mm(q, out[i]); if (!out.some((r) => r.join() === m.join())) out.push(m); }
    return out;
  })();
  const mul = (m, v) => [m[0] * v[0] + m[1] * v[1] + m[2] * v[2], m[3] * v[0] + m[4] * v[1] + m[5] * v[2], m[6] * v[0] + m[7] * v[1] + m[8] * v[2]];
  const tr = (m) => [m[0], m[3], m[6], m[1], m[4], m[7], m[2], m[5], m[8]];
  // an n x n grid turned k quarter turns (the same way as the 3x3 scan turns its grid)
  function rotN(g, n, k) { let a = g.slice(); for (let t = 0; t < (k & 3); t++) { const b = new Array(n * n); for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) b[r * n + c] = a[(n - 1 - c) * n + r]; a = b; } return a; }

  const MODELS = {};
  function model(n) {
    if (MODELS[n]) return MODELS[n];
    const e = (n - 1) / 2, V = [], stickers = [], index = new Map();
    for (let i = 0; i < n; i++) V.push(i - e);
    for (const x of V) for (const y of V) for (const z of V) for (let d = 0; d < 6; d++) {
      const p = [x, y, z], ax = d >> 1;
      if (p[ax] !== e * DIRS[d][ax]) continue;
      index.set(p.join() + '|' + d, stickers.length);
      stickers.push({ p, d });
    }
    const loc = (p, d) => index.get(p.join() + '|' + d);
    // each side seen straight on, row by row, the same way up as the 3x3 scan (F R B L with U on top, U with B on top, D with F on top)
    const VIEW = {
      F: (r, c) => [c - e, e - r, e], R: (r, c) => [e, e - r, e - c], B: (r, c) => [e - c, e - r, -e],
      L: (r, c) => [-e, e - r, c - e], U: (r, c) => [c - e, e, r - e], D: (r, c) => [c - e, -e, e - r],
    };
    const GRID = {};
    for (const f of LET) { GRID[f] = []; for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) GRID[f].push(loc(VIEW[f](r, c), LET.indexOf(f))); }
    const SOLVED = stickers.map((s) => LET[s.d]);
    // pieces, grouped into orbits (pieces that can take each other's place); each placement of a piece = a turn of the cube
    const byPos = new Map();
    stickers.forEach((s, i) => { const k = s.p.join(); if (!byPos.has(k)) byPos.set(k, { p: s.p, ids: [] }); byPos.get(k).ids.push(i); });
    const pieces = [...byPos.values()], orbits = new Map();
    for (const pc of pieces) {
      const key = pc.ids.length + ':' + pc.p.map(Math.abs).sort((a, b) => a - b).join();
      if (!orbits.has(key)) orbits.set(key, []);
      orbits.get(key).push(pc);
    }
    for (const pc of pieces) { // which piece (by home position) can sit here, showing which letters
      const seen = new Map();
      for (const R of ROTS) {
        const Rt = tr(R), h = mul(Rt, pc.p).join(), letters = pc.ids.map((i) => LET[dirOf(mul(Rt, DIRS[stickers[i].d]))]);
        seen.set(h + '|' + letters.join(''), { h, letters });
      }
      pc.cands = [...seen.values()];
    }
    const corners = orbits.get('3:' + [e, e, e].join());
    // the cube turned as a whole: sticker i goes to place map[i]
    const turnMaps = ROTS.map((R) => stickers.map((s) => loc(mul(R, s.p), dirOf(mul(R, DIRS[s.d])))));
    // one layer turn, for test cubes
    function turn(st, axis, layer, q) {
      const out = st.slice();
      for (let k = 0; k < (q & 3); k++) {
        const cur = out.slice();
        stickers.forEach((s, i) => {
          if (s.p[axis] !== layer) return;
          const sp = (v) => { const w = v.slice(); const a = (axis + 1) % 3, b = (axis + 2) % 3; w[a] = -v[b]; w[b] = v[a]; return w; };
          out[loc(sp(s.p), dirOf(sp(DIRS[s.d])))] = cur[i];
        });
      }
      return out;
    }
    return (MODELS[n] = { n, e, stickers, loc, GRID, SOLVED, pieces, orbits: [...orbits.values()], corners, turnMaps, turn });
  }
  function randomCube(n, rnd) {
    const m = model(n), e = m.e; let st = m.SOLVED.slice();
    for (let i = 0; i < 25 * n; i++) st = m.turn(st, Math.floor(rnd() * 3), -e + Math.floor(rnd() * n), 1 + Math.floor(rnd() * 3));
    return st;
  }

  // the cheapest one-to-one matching (rows <= columns): Hungarian method
  function hungarian(C) {
    const n = C.length, m = C[0].length, INF = 1e18, u = new Array(n + 1).fill(0), v = new Array(m + 1).fill(0), p = new Array(m + 1).fill(0), way = new Array(m + 1).fill(0);
    for (let i = 1; i <= n; i++) {
      p[0] = i; let j0 = 0; const minv = new Array(m + 1).fill(INF), used = new Array(m + 1).fill(false);
      do {
        used[j0] = true; const i0 = p[j0]; let delta = INF, j1 = 0;
        for (let j = 1; j <= m; j++) if (!used[j]) { const cur = C[i0 - 1][j - 1] - u[i0] - v[j]; if (cur < minv[j]) { minv[j] = cur; way[j] = j0; } if (minv[j] < delta) { delta = minv[j]; j1 = j; } }
        for (let j = 0; j <= m; j++) if (used[j]) { u[p[j]] += delta; v[j] -= delta; } else minv[j] -= delta;
        j0 = j1;
      } while (p[j0] !== 0);
      do { const j1 = way[j0]; p[j0] = p[j1]; j0 = j1; } while (j0);
    }
    const at = new Array(n); for (let j = 1; j <= m; j++) if (p[j]) at[p[j] - 1] = j - 1;
    return at;
  }

  const feat = Sc.feat, NAMES = Sc.NAMES, REF = Sc.REF;
  const dist2 = (a, b) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2 + (a[3] - b[3]) ** 2;
  const PERMS = (() => { const out = [], go = (a, rest) => { if (!rest.length) out.push(a); rest.forEach((x, i) => go(a.concat([x]), rest.filter((_, j) => j !== i))); }; go([], [0, 1, 2, 3, 4, 5]); return out; })();

  // The captured sides -> the cube. sides: [{ rgb: [n*n colours] }] (4 to 6), scheme: letter -> colour name.
  // Returns { st (letters, model order; null where unknown), check (sticker numbers to look at), decided, faces }.
  function resolve(n, sides, scheme) {
    const m = model(n), e = m.e, nn = n * n, k = sides.length;
    // 1. the colours: six groups, at most n*n tiles each, named by the usual cube colours
    const F = []; sides.forEach((s) => s.rgb.forEach((c) => F.push(feat(c))));
    const centre = n % 2 ? (nn - 1) / 2 : -1;
    let means = centre >= 0 ? sides.map((s) => feat(s.rgb[centre])) : NAMES.map((nm) => feat(REF[nm]));
    while (means.length < 6) { let far = -1, bi = 0; F.forEach((f, i) => { const d = Math.min(...means.map((q) => dist2(f, q))); if (d > far) { far = d; bi = i; } }); means.push(F[bi]); }
    let group = [];
    for (let round = 0; round < 12; round++) {
      group = new Array(F.length).fill(-1);
      const left = new Array(6).fill(nn), items = [];
      if (centre >= 0) sides.forEach((s, f) => { group[f * nn + centre] = f; left[f]--; });
      F.forEach((x, i) => { if (group[i] < 0) means.forEach((q, g) => items.push([dist2(x, q), i, g])); });
      items.sort((a, b) => a[0] - b[0]);
      for (const [, i, g] of items) if (group[i] < 0 && left[g] > 0) { group[i] = g; left[g]--; }
      means = means.map((q, g) => { const mine = F.filter((_, i) => group[i] === g); return mine.length ? q.map((_, j) => mine.reduce((a, x) => a + x[j], 0) / mine.length) : q; });
    }
    const ref = NAMES.map((nm) => feat(REF[nm]));
    let bestP = null, bestD = 1e9;
    for (const p of PERMS) { let d = 0; for (let g = 0; g < 6; g++) d += dist2(means[g], ref[p[g]]); if (d < bestD) { bestD = d; bestP = p; } }
    const letterOf = {}; for (const l of LET) letterOf[scheme[l]] = l;
    const gLetter = bestP.map((j) => LET.indexOf(letterOf[NAMES[j]]));
    let sp = 0, cnt = 0; F.forEach((x, i) => { if (group[i] >= 0) { sp += dist2(x, means[group[i]]); cnt++; } });
    const sig2 = Math.max(4e-4, sp / Math.max(1, cnt));
    const tileCost = F.map((x) => { const d = means.map((q) => dist2(x, q) / (2 * sig2)), mn = Math.min(...d), z = Math.log(d.reduce((a, v) => a + Math.exp(mn - v), 0)) - mn; const c = new Array(6); d.forEach((v, g) => { c[gLetter[g]] = Math.min(30, v + z); }); return c; });

    // 2. which side is which, and how it was turned: side 0 on top as it was seen (any cube can be turned so),
    //    then every way to place the others, judged by the corners; the cheapest few are worked out fully
    const ORDER = [2, 4, 0, 5, 1, 3], gridOf = (f, rot) => rotN(m.GRID[LET[f]], n, 4 - rot);
    const cornerCands = m.corners.map((pc) => pc.cands);
    const cornerFaces = m.corners.map((pc) => pc.ids.map((i) => m.stickers[i].d));
    const place = new Array(6).fill(null); // face -> { side, rot } or false (not seen)
    const cost = new Array(m.stickers.length).fill(null);
    const cornerCost = (ci) => { const pc = m.corners[ci]; let best = 1e9; for (const c of cornerCands[ci]) { let s = 0; pc.ids.forEach((i, j) => { if (cost[i]) s += cost[i][LET.indexOf(c.letters[j])]; }); if (s < best) best = s; } return best; };
    const setFace = (f, pl) => { place[f] = pl; if (pl) gridOf(f, pl.rot).forEach((i, j) => { cost[i] = tileCost[pl.side * nn + j]; }); };
    const clearFace = (f) => { if (place[f]) m.GRID[LET[f]].forEach((i) => { cost[i] = null; }); place[f] = null; };
    const leaves = []; let bound = 1e9; const TIE = k < 6 ? 5.0 : 1.0, MAXLEAF = 60; // fewer sides: another answer must be clearly worse before the cube counts as decided
    const used = new Array(k).fill(false);
    function go(step, total, missing) {
      if (total > bound + TIE) return;
      if (step === 6) {
        leaves.push({ total, place: place.map((p) => (p ? Object.assign({}, p) : p)) });
        if (total < bound) bound = total;
        return;
      }
      const f = ORDER[step];
      const opts = [];
      for (let s = 0; s < k; s++) if (!used[s]) for (let r = 0; r < 4; r++) opts.push({ side: s, rot: r });
      if (missing > 0) opts.push(false);
      for (const pl of opts) {
        if (step === 0 && (!pl || pl.side !== 0 || pl.rot !== 0)) continue;
        setFace(f, pl); if (pl) used[pl.side] = true;
        let add = 0;
        const decided = (q) => place[q] !== null;
        cornerFaces.forEach((fs, ci) => { if (fs.includes(f) && fs.every(decided)) add += cornerCost(ci); });
        go(step + 1, total + add, missing - (pl ? 0 : 1));
        if (pl) used[pl.side] = false;
        clearFace(f);
      }
    }
    go(0, 0, 6 - k);
    leaves.sort((a, b) => a.total - b.total);
    const allNear = leaves.filter((l) => l.total <= leaves[0].total + TIE), near = allNear.slice(0, MAXLEAF), cut = allNear.length > MAXLEAF;

    // 3. each placement worked out fully: every group of pieces matched to real pieces
    function full(leaf) {
      const c = new Array(m.stickers.length).fill(null);
      leaf.place.forEach((pl, f) => { if (pl) gridOf(f, pl.rot).forEach((i, j) => { c[i] = tileCost[pl.side * nn + j]; }); });
      const st = new Array(m.stickers.length).fill(null); let total = 0;
      for (const orb of m.orbits) {
        const homes = orb.map((pc) => pc.p.join()), C = orb.map((pc) => homes.map((h) => {
          let best = 1e9; for (const cd of pc.cands) { if (cd.h !== h) continue; let s = 0; pc.ids.forEach((i, j) => { if (c[i]) s += c[i][LET.indexOf(cd.letters[j])]; }); if (s < best) best = s; } return best;
        }));
        const at = hungarian(C);
        orb.forEach((pc, r) => {
          const h = homes[at[r]]; let best = null, bs = 1e9;
          for (const cd of pc.cands) { if (cd.h !== h) continue; let s = 0; pc.ids.forEach((i, j) => { if (c[i]) s += c[i][LET.indexOf(cd.letters[j])]; }); if (s < bs) { bs = s; best = cd; } }
          total += bs;
          pc.ids.forEach((i, j) => { st[i] = best.letters[j]; });
        });
      }
      // what is really known: stickers seen, and (2x2) corners with two stickers seen fix their third
      const known = st.map((_, i) => !!c[i]);
      for (const pc of m.pieces) { const seenN = pc.ids.filter((i) => c[i]).length; if (pc.ids.length === 3 && seenN >= 2) pc.ids.forEach((i) => { known[i] = true; }); }
      return { st, total, c, known };
    }
    const results = near.map(full).sort((a, b) => a.total - b.total);
    if (!results.length) return { st: null, check: [], decided: false };
    const best = results[0];
    // turned as a whole into the position the colour entry expects: 5x5 centres in place, even cubes with the
    // bottom-back-left corner in place
    const norm = (r) => {
      for (const map of m.turnMaps) {
        const st = new Array(r.st.length), known = new Array(r.st.length);
        r.st.forEach((v, i) => { st[map[i]] = v; known[map[i]] = r.known[i]; });
        let ok;
        if (n % 2) ok = LET.split('').every((f, d) => st[m.loc(DIRS[d].map((v) => v * e), d)] === f);
        else ok = [1, 3, 5].every((d) => st[m.loc([-e, -e, -e], d)] === LET[d]);
        if (ok) return { st, known, map };
      }
      return null;
    };
    const nb = norm(best);
    if (!nb) return { st: null, check: [], decided: false };
    const allKnown = nb.known.every(Boolean);
    // equally good answers that say something else: not decided yet (fewer sides), or stickers to check (all six)
    const differ = new Set();
    for (const r of results.slice(1)) {
      if (r.total > best.total + TIE) break;
      if (k === 6 && r.total > best.total + 1.0) break;
      const o = norm(r); if (!o) continue;
      o.st.forEach((v, i) => { if (v !== nb.st[i] && (nb.known[i] || o.known[i])) differ.add(i); });
    }
    const check = [];
    best.c.forEach((cc, i) => { if (!cc) return; const mine = cc[LET.indexOf(best.st[i])], low = Math.min(...cc); if (mine > low + 0.7 || mine > 1.5) check.push(nb.map[i]); });
    const decided = allKnown && (k === 6 || (k >= 5 && !cut && differ.size === 0)); // never from four sides: too many cubes fit
    if (k === 6) differ.forEach((i) => { if (!check.includes(i)) check.push(i); });
    return { st: nb.st.map((v, i) => (nb.known[i] ? v : null)), check, decided, total: best.total };
  }

  // Watches frames and captures a side once it is held still, like Scanner.Session, for any n.
  // n: the cube size; other puzzles pass n = 0 and opts.K (stickers on a side), opts.rots (the side turned, as sticker orders),
  // opts.total (number of sides) and opts.centre (the sticker in the middle, or -1)
  function Session(n, opts = {}) {
    const nn = opts.K || n * n, centre = opts.centre !== undefined ? opts.centre : n % 2 ? (nn - 1) / 2 : -1, total = opts.total || 6;
    const o = Object.assign({ steady: 6, minTiles: Math.ceil(nn * 0.55), move: 0.06, colour: 0.0025, same: 0.02, capTiles: Math.ceil(nn * 0.78) }, opts); // 4x4, 5x5: every tile found, or a side read one row off could be taken
    const sides = []; let hist = [], waitChange = false, lostFrames = 0, dupHold = 0;
    const ID = Array.from({ length: nn }, (_, i) => i), ROT = opts.rots || [0, 1, 2, 3].map((k) => rotN(ID, n, k));
    const pattern = (rgb) => rgb.map(feat);
    const chroma2 = (a, b) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2;
    const samePattern = (a, b) => { // the same side again? the shift every tile shares (a lamp's tint) is taken out first
      let best = 1e9;
      if (centre >= 0 && chroma2(a[centre], b[centre]) > 0.05) return 1;
      for (const idx of ROT) {
        const d = b.map((x, j) => [0, 1, 2].map((c) => a[idx[j]][c] - x[c]));
        const mn = [0, 1, 2].map((c) => d.reduce((t, v) => t + v[c], 0) / nn);
        best = Math.min(best, d.reduce((t, v) => t + chroma2(v, mn), 0) / nn);
      }
      return best;
    };
    const align = (det, prev) => {
      let bk = 0, bd = 1e18;
      for (let k = 0; k < ROT.length; k++) { const idx = ROT[k]; let d = 0; for (let j = 0; j < nn; j++) d += Math.hypot(det.cells[idx[j]][0] - prev.cells[j][0], det.cells[idx[j]][1] - prev.cells[j][1]); if (d < bd) { bd = d; bk = k; } }
      if (!bk) return det;
      const idx = ROT[bk];
      return Object.assign({}, det, { cells: idx.map((i) => det.cells[i]), colours: idx.map((i) => det.colours[i]), info: idx.map((i) => det.info[i]) });
    };
    function onFrame(det) {
      if (sides.length >= total) return { state: 'finished', sides: total };
      if (!det || det.found < o.minTiles) {
        lostFrames++; dupHold = 0; // the cube was turned away: a repeat must be held again from the start
        if (lostFrames > 2) { hist = []; if (waitChange && lostFrames > 4) waitChange = false; }
        return { state: 'searching', sides: sides.length };
      }
      lostFrames = 0;
      if (hist.length) det = align(det, hist[hist.length - 1].det);
      const p = pattern(det.colours);
      if (waitChange) {
        if (samePattern(p, sides[sides.length - 1].pat) < o.same) return { state: 'done-side', sides: sides.length };
        waitChange = false; hist = [];
      }
      const prev = hist[hist.length - 1];
      const moved = prev ? Math.max(...det.cells.map((c, j) => Math.hypot(c[0] - prev.det.cells[j][0], c[1] - prev.det.cells[j][1]))) / det.size : 0;
      const changed = prev ? Math.max(...p.map((x, j) => chroma2(x, prev.p[j]))) : 0;
      if (prev && (moved > o.move || changed > o.colour)) { hist = []; dupHold = 0; }
      hist.push({ det, p });
      // the same side again: say so. Two sides of a small cube can look alike, so a side held still on purpose for
      // about two more seconds is taken anyway.
      if (sides.findIndex((s) => samePattern(p, s.pat) < o.same) >= 0) {
        dupHold++;
        if (dupHold < 3 * o.steady || det.found < o.capTiles) { hist = hist.slice(-o.steady); return { state: 'duplicate', sides: sides.length }; }
      } else dupHold = 0;
      if (det.found < o.capTiles) { hist = []; return { state: 'steady', progress: 0, sides: sides.length }; }
      if (hist.length < o.steady) return { state: 'steady', progress: hist.length / o.steady, sides: sides.length };
      const rgb = det.colours.map((_, j) => [0, 1, 2].map((c) => hist.reduce((a, h) => a + h.det.colours[j][c], 0) / hist.length));
      sides.push({ rgb, pat: pattern(rgb), miss: det.info.map((x) => !!x.miss) });
      hist = []; waitChange = true; dupHold = 0;
      return { state: 'captured', sides: sides.length, captured: true };
    }
    return { onFrame, sides, undo: () => { sides.pop(); hist = []; waitChange = false; } };
  }

  root.ScanCube = { model, rotN, randomCube, resolve, Session, detect: (img, n) => D.detect(img, { n }), hungarian, ROTS };
})(typeof window !== 'undefined' ? window : globalThis);
