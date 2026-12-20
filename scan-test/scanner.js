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
    const o = Object.assign({ steady: 6, minTiles: 5, move: 0.06, colour: 0.0025, same: 0.035, capTiles: 7 }, opts);
    const sides = []; let hist = [], waitChange = false, lastMsg = '', lostFrames = 0;
    const pattern = (rgb) => rgb.map(feat);
    // same side shown again? compare tile by tile under the four turns, using only the shares of red/green/blue
    // (brightness changes a lot when the side is held differently); the average difference of the nine tiles
    const chroma2 = (a, b) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2;
    const samePattern = (a, b) => {
      let best = 1e9;
      if (chroma2(a[4], b[4]) > 0.012) return 1; // centres differ: another side (the centre names the side)
      for (let k = 0; k < 4; k++) { const idx = M.rot([0, 1, 2, 3, 4, 5, 6, 7, 8], k); let m = 0; for (let j = 0; j < 9; j++) m += chroma2(a[idx[j]], b[j]); best = Math.min(best, m / 9); }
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
