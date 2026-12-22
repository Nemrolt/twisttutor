// Whole-cube solver for the 4x4, the way the 4x4 course teaches it: centres, edge pairs, then like a 3x3 (with the two parity fixes).
// A cube is an array of 96 face letters (R L U D F B), one per sticker, in the order of Solver4.LOCS.
(function (root) {
  'use strict';
  const C = root.Cube || require('./cube.js'), V = root.Solver || require('./solver.js');
  const DIRS = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]], FACE = 'RLUDFB', E = 1.5, VAL = [-1.5, -0.5, 0.5, 1.5];
  const mul = (m, v) => [m[0] * v[0] + m[1] * v[1] + m[2] * v[2], m[3] * v[0] + m[4] * v[1] + m[5] * v[2], m[6] * v[0] + m[7] * v[1] + m[8] * v[2]];
  const mm = (a, b) => [0, 1, 2].flatMap((r) => [0, 1, 2].map((c) => a[r * 3] * b[c] + a[r * 3 + 1] * b[3 + c] + a[r * 3 + 2] * b[6 + c]));
  const tr = (r) => [r[0], r[3], r[6], r[1], r[4], r[7], r[2], r[5], r[8]];
  const ROTS = [[1, 0, 0, 0, 1, 0, 0, 0, 1]];
  for (let i = 0; i < ROTS.length; i++) for (const q of [[1, 0, 0, 0, 0, -1, 0, 1, 0], [0, 0, 1, 0, 1, 0, -1, 0, 0]]) { const m = mm(q, ROTS[i]); if (!ROTS.some((r) => r.join() === m.join())) ROTS.push(m); }
  const dirIndex = (v) => DIRS.findIndex((d) => d[0] === v[0] && d[1] === v[1] && d[2] === v[2]);

  const LOCS = [], IDX = new Map(), SLOTS = [];
  for (const x of VAL) for (const y of VAL) for (const z of VAL) {
    const p = [x, y, z], dirs = [0, 1, 2, 3, 4, 5].filter((d) => p[d >> 1] === E * DIRS[d][d >> 1]);
    if (!dirs.length) continue;
    const s = dirs.map((d) => { IDX.set(p.join() + '|' + d, LOCS.length); LOCS.push({ p, d }); return LOCS.length - 1; });
    SLOTS.push({ p, dirs, s, key: p.join() });
  }
  const loc = (p, d) => IDX.get(p.join() + '|' + d);
  const SOLVED = LOCS.map((l) => FACE[l.d]);
  const CEN = SLOTS.filter((q) => q.dirs.length === 1), WING = SLOTS.filter((q) => q.dirs.length === 2);
  const cenIdx = new Map(CEN.map((q, i) => [q.key, i])), wingIdx = new Map(WING.map((q, i) => [q.key, i]));
  const cenFace = CEN.map((q) => q.dirs[0]);
  const edgeKey = (p) => p.map((v) => (Math.abs(v) === E ? v : 0)).join();
  const EDGES = [...new Set(WING.map((q) => edgeKey(q.p)))], wingEdge = WING.map((q) => EDGES.indexOf(edgeKey(q.p)));

  // ----- from stickers to pieces -----
  function build(s) {
    if (s.some((f) => !f)) return { error: { type: 'empty' } };
    for (const f of FACE) if (s.filter((v) => v === f).length !== 16) return { error: { type: 'count' } };
    const cubies = [], seen = new Set(), freeCentre = {};
    for (const f of FACE) freeCentre[f] = CEN.filter((q) => FACE[q.dirs[0]] === f).map((q) => q.p);
    for (const q of SLOTS) {
      const cols = q.s.map((i) => s[i]);
      if (q.dirs.length === 1) {
        const h = freeCentre[cols[0]].pop(), r = ROTS.find((m) => mul(m, h).join() === q.key);
        cubies.push({ home: h, pos: q.p.slice(), rot: r.slice(), e: E });
        continue;
      }
      const r = ROTS.find((m) => q.dirs.every((d, k) => FACE[dirIndex(mul(tr(m), DIRS[d]))] === cols[k]));
      if (!r) return { error: { type: 'piece', faces: cols.slice().sort().join('') } };
      const h = mul(tr(r), q.p);
      if (seen.has(h.join())) return { error: { type: 'twice', faces: cols.slice().sort().join('') } };
      seen.add(h.join());
      cubies.push({ home: h, pos: q.p.slice(), rot: r.slice(), e: E });
    }
    return { cubies };
  }
  const stickers = (cubies) => LOCS.map((l) => C.facelet(cubies, l.p, l.d, 'full'));
  const fromMoves = (text) => { const c = C.solved(4); C.applyMoves(c, C.parseAlg(text, 4)); return stickers(c); };

  // ----- what every turn does to the 24 centre places and the 24 edge-piece places -----
  const OUTER = [], WIDE = [];
  for (const f of 'URFDLB') for (const x of ['', "'", '2']) { OUTER.push(f + x); WIDE.push(f + 'w' + x); }
  const PERM = {};
  function permsOf(text) {
    if (PERM[text]) return PERM[text];
    const c = C.solved(4);
    C.applyMoves(c, C.parseAlg(text, 4));
    const cen = new Array(24), wing = new Array(24);
    for (const q of c) {
      const a = cenIdx.get(q.home.join()), b = wingIdx.get(q.home.join());
      if (a !== undefined) cen[a] = cenIdx.get(q.pos.join());
      if (b !== undefined) wing[b] = wingIdx.get(q.pos.join());
    }
    return (PERM[text] = { cen, wing });
  }
  const then = (p, q) => p.map((v) => q[v]); // first p, then q
  const face = (t) => t[0], invert = (t) => (t.endsWith("'") ? t.slice(0, -1) : t.endsWith('2') ? t : t + "'");

  // ----- centres: one face after the other; a "macro" is a short sequence that leaves the finished faces looking finished -----
  const ORDER = [3, 2, 4, 0, 5]; // D, U, F, R, B - the last face (L) then solves itself
  const cenMacros = [];
  function macrosFor(stage) {
    if (cenMacros[stage]) return cenMacros[stage];
    const done = new Set(ORDER.slice(0, stage)), ALL = OUTER.concat(WIDE), out = [], seen = new Set();
    const ok = (p) => p.every((v, i) => !done.has(cenFace[i]) || cenFace[v] === cenFace[i]);
    const grow = (seq, perm) => {
      for (const m of ALL) {
        if (seq.length && face(seq[seq.length - 1]) === face(m) && seq[seq.length - 1].includes('w') === m.includes('w')) continue;
        const p = perm ? then(perm, permsOf(m).cen) : permsOf(m).cen, s2 = seq.concat(m);
        if (ok(p)) { const k = p.join(); if (!seen.has(k)) { seen.add(k); out.push({ seq: s2, perm: p }); } } else if (s2.length < 3) grow(s2, p);
      }
    };
    grow([], null);
    return (cenMacros[stage] = out);
  }
  function solveCentres(cubies, out) {
    for (let stage = 0; stage < ORDER.length; stage++) {
      const f = ORDER[stage], macros = macrosFor(stage);
      const start = cubies.filter((q) => cenIdx.has(q.home.join()) && cenFace[cenIdx.get(q.home.join())] === f).map((q) => cenIdx.get(q.pos.join())).sort((a, b) => a - b);
      const goal = (st) => st.every((i) => cenFace[i] === f);
      const best = new Map([[start.join(), { cost: 0, from: null, m: null }]]), buckets = [[start]];
      let found = null;
      for (let c = 0; c < buckets.length && !found; c++) {
        for (const st of buckets[c] || []) {
          const key = st.join();
          if (best.get(key).cost !== c) continue;
          if (goal(st)) { found = key; break; }
          for (const m of macros) {
            const n = st.map((i) => m.perm[i]).sort((a, b) => a - b), nk = n.join(), nc = c + m.seq.length, old = best.get(nk);
            if (old && old.cost <= nc) continue;
            best.set(nk, { cost: nc, from: key, m });
            (buckets[nc] = buckets[nc] || []).push(n);
          }
        }
      }
      if (!found) return false;
      const path = [];
      for (let k = found; best.get(k).m; k = best.get(k).from) path.unshift(...best.get(k).m.seq);
      C.applyMoves(cubies, C.parseAlg(path.join(' '), 4));
      out.push(...path);
    }
    return true;
  }

  // ----- edge pairs: bring two matching pieces into position with outer turns, then slice - replace - slice back -----
  let pairMacros = null;
  function buildPairMacros() {
    const seqs = [];
    const grow = (seq) => { if (seq.length) seqs.push(seq); if (seq.length < 3) for (const m of OUTER) { if (seq.length && face(seq[seq.length - 1]) === face(m)) continue; grow(seq.concat(m)); } };
    grow([]);
    const FLIP = "R U R' F R' F' R", turn = { R: 'F', F: 'L', L: 'B', B: 'R' }, mirror = { R: 'L', L: 'R' };
    let f = FLIP.split(' ');
    for (let k = 0; k < 4; k++) { // the edge flip at each of the four upright edges, and its mirror image
      seqs.push(f);
      seqs.push(f.map((t) => (mirror[t[0]] || t[0]) + (t.endsWith("'") ? '' : t.endsWith('2') ? '2' : "'")));
      f = f.map((t) => (turn[t[0]] || t[0]) + t.slice(1));
    }
    const out = new Map();
    for (const w of ['Uw', "Uw'", 'Uw2', 'Dw', "Dw'", 'Dw2']) for (const o of seqs) {
      const seq = [w].concat(o, invert(w));
      let p = permsOf(w).wing, cp = permsOf(w).cen;
      for (const t of o) { p = then(p, permsOf(t).wing); cp = then(cp, permsOf(t).cen); }
      p = then(p, permsOf(invert(w)).wing); cp = then(cp, permsOf(invert(w)).cen);
      if (!cp.every((v, i) => cenFace[v] === cenFace[i])) continue; // must leave the centres looking solved
      const k = p.join();
      if (out.has(k) && out.get(k).seq.length <= seq.length) continue;
      let breaks = 0; // which edge places would be torn apart
      for (let e = 0; e < 12; e++) { const two = wingEdge.map((x, i) => (x === e ? i : -1)).filter((i) => i >= 0); if (wingEdge[p[two[0]]] !== wingEdge[p[two[1]]]) breaks |= 1 << e; }
      out.set(k, { seq, perm: p, breaks });
    }
    pairMacros = [...out.values()];
  }
  const OUTSEQ = (() => { const l = [[]]; for (let d = 0, from = 0; d < 3; d++) { const to = l.length; for (let i = from; i < to; i++) for (const m of OUTER) { if (l[i].length && face(l[i][l[i].length - 1]) === face(m)) continue; l.push(l[i].concat(m)); } from = to; } return l; })();
  function pairEdges(cubies, out) {
    if (!pairMacros) buildPairMacros();
    const homeEdge = (q) => edgeKey(q.home);
    for (let guard = 0; guard < 14; guard++) {
      const at = new Array(24); // which piece sits in each edge-piece place
      for (const q of cubies) { const i = wingIdx.get(q.pos.join()); if (i !== undefined) at[i] = q; }
      let paired = 0; const loose = [];
      for (let e = 0; e < 12; e++) { const two = at.map((q, i) => (wingEdge[i] === e ? i : -1)).filter((i) => i >= 0); if (homeEdge(at[two[0]]) === homeEdge(at[two[1]])) paired |= 1 << e; else loose.push(two[0]); }
      if (!loose.length) return true;
      const a = loose[0], b = at.findIndex((q, i) => i !== a && homeEdge(q) === homeEdge(at[a]));
      let best = null;
      for (const s of OUTSEQ) {
        if (best && s.length + 3 >= best.length) break; // sequences come shortest first
        let pa = a, pb = b, mask = paired;
        if (s.length) {
          let p = permsOf(s[0]).wing;
          for (let i = 1; i < s.length; i++) p = then(p, permsOf(s[i]).wing);
          pa = p[a]; pb = p[b]; mask = 0;
          for (let i = 0; i < 24; i++) if (paired & (1 << wingEdge[i])) mask |= 1 << wingEdge[p[i]];
        }
        for (const m of pairMacros) {
          if (m.breaks & mask) continue;
          if (wingEdge[m.perm[pa]] !== wingEdge[m.perm[pb]]) continue;
          if (!best || s.length + m.seq.length < best.length) best = s.concat(m.seq);
        }
      }
      if (!best) return false;
      C.applyMoves(cubies, C.parseAlg(best.join(' '), 4));
      out.push(...best);
    }
    return false;
  }

  // ----- as a 3x3 -----
  const BIG = (p) => p.map((v) => (v === 0 ? 0.5 : v * E));
  const small = (cubies) => V.LOCS.map((l) => C.facelet(cubies, BIG(l.p), l.d, 'full'));
  const OLL_PARITY = "2R2 B2 U2 2L U2 2R' U2 2R U2 F2 2R F2 2L' B2 2R2", PLL_PARITY = '2R2 U2 2R2 Uw2 2R2 Uw2';

  function tidy(tokens) { // R R -> R2, R R' -> nothing
    const out = [];
    for (const t of tokens) {
      const base = t.replace(/['2]$/, ''), q = t.endsWith("'") ? 3 : t.endsWith('2') ? 2 : 1, last = out[out.length - 1];
      if (last && last.base === base) { last.q = (last.q + q) % 4; if (!last.q) out.pop(); } else out.push({ base, q });
    }
    return out.map((m) => m.base + ['', '', '2', "'"][m.q]).join(' ');
  }

  function solve(start) {
    const b = build(start);
    if (b.error) return { error: b.error };
    const cubies = b.cubies, steps = [];
    const step = (name, how, tokens) => { const moves = tidy(tokens); if (moves) steps.push({ name, how, moves }); };
    let t = [];
    if (!solveCentres(cubies, t)) return { error: { type: 'stuck' } };
    step('The centres', 'Build the six centres, one colour after the other.', t);
    t = [];
    if (!pairEdges(cubies, t)) return { error: { type: 'stuck' } };
    step('The edge pairs', 'Join matching edge pieces: slice, swap in another edge, slice back.', t);
    for (let tries = 0; tries < 4; tries++) {
      const s3 = small(cubies), bad = V.check(s3);
      if (bad) return { error: bad };
      const r = V.solve(s3);
      if (r.error === 3) { C.applyMoves(cubies, C.parseAlg(OLL_PARITY, 4)); steps.push({ name: 'Parity · one flipped edge pair', how: 'One edge pair is the wrong way round. This long sequence flips it.', moves: OLL_PARITY }); continue; }
      if (r.error === 5 || r.error === 6) { C.applyMoves(cubies, C.parseAlg(PLL_PARITY, 4)); steps.push({ name: 'Parity · two edge pairs swapped', how: 'Two edge pairs must change places. This sequence swaps them.', moves: PLL_PARITY }); continue; }
      if (r.error !== undefined) return { error: { type: 'twist' } };
      for (const x of r.steps) { C.applyMoves(cubies, C.parseAlg(x.moves, 4)); steps.push(x); }
      return C.looksSolved(cubies) ? { steps } : { error: { type: 'stuck' } };
    }
    return { error: { type: 'twist' } };
  }

  const api = { LOCS, SOLVED, loc, fromMoves, solve, build, stickers };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.Solver4 = api;
})(typeof window !== 'undefined' ? window : globalThis);
