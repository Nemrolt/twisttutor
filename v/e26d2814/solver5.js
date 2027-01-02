// Whole-cube solver for the 5x5, the way the 5x5 course teaches it: the centres one after the other, then the edges
// (three pieces each: two wings and the middle edge), then like a 3x3 with the beginner solver. An odd cube has no 3x3 parity;
// the only extra is the last-edge fix while the edges are paired.
// A cube is an array of 150 face letters (R L U D F B), one per sticker, in the order of Solver5.LOCS.
// The cube may be held any way round: the six middle stickers (they never move) say which colour belongs where.
(function (root) {
  'use strict';
  const C = root.Cube || require('./cube.js'), V = root.Solver || require('./solver.js');
  const DIRS = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]], FACE = 'RLUDFB', E = 2, VAL = [-2, -1, 0, 1, 2];
  const mul = (m, v) => [m[0] * v[0] + m[1] * v[1] + m[2] * v[2], m[3] * v[0] + m[4] * v[1] + m[5] * v[2], m[6] * v[0] + m[7] * v[1] + m[8] * v[2]];
  const mm = (a, b) => [0, 1, 2].flatMap((r) => [0, 1, 2].map((c) => a[r * 3] * b[c] + a[r * 3 + 1] * b[3 + c] + a[r * 3 + 2] * b[6 + c]));
  const tr = (r) => [r[0], r[3], r[6], r[1], r[4], r[7], r[2], r[5], r[8]];
  const ROTS = [[1, 0, 0, 0, 1, 0, 0, 0, 1]];
  for (let i = 0; i < ROTS.length; i++) for (const q of [[1, 0, 0, 0, 0, -1, 0, 1, 0], [0, 0, 1, 0, 1, 0, -1, 0, 0]]) { const m = mm(q, ROTS[i]).map((v) => v + 0); if (!ROTS.some((r) => r.join() === m.join())) ROTS.push(m); }
  const dirIndex = (v) => DIRS.findIndex((d) => d[0] === v[0] && d[1] === v[1] && d[2] === v[2]);

  // ----- the stickers and the places of the pieces -----
  const LOCS = [], IDX = new Map(), SLOTS = [];
  for (const x of VAL) for (const y of VAL) for (const z of VAL) {
    const p = [x, y, z], dirs = [0, 1, 2, 3, 4, 5].filter((d) => p[d >> 1] === E * DIRS[d][d >> 1]);
    if (!dirs.length) continue;
    const s = dirs.map((d) => { IDX.set(p.join() + '|' + d, LOCS.length); LOCS.push({ p, d }); return LOCS.length - 1; });
    SLOTS.push({ p, dirs, s, key: p.join() });
  }
  const loc = (p, d) => IDX.get(p.join() + '|' + d);
  const SOLVED = LOCS.map((l) => FACE[l.d]);
  const zeros = (p) => p.filter((v) => v === 0).length;
  const FIXED = SLOTS.filter((q) => q.dirs.length === 1 && zeros(q.p) === 2); // the six middle stickers: they never move
  const XC = SLOTS.filter((q) => q.dirs.length === 1 && zeros(q.p) === 0), TC = SLOTS.filter((q) => q.dirs.length === 1 && zeros(q.p) === 1);
  const CEN = XC.concat(TC); // 24 corner-centre places, then 24 edge-centre places
  const cenIdx = new Map(CEN.map((q, i) => [q.key, i])), cenFace = CEN.map((q) => q.dirs[0]);
  const EDGE = SLOTS.filter((q) => q.dirs.length === 2); // 24 wings and 12 middle edges
  const placeKey = (p) => p.map((v) => (Math.abs(v) === E ? v : 0)).join();
  const PLACES = [...new Set(EDGE.map((q) => placeKey(q.p)))];
  // every edge sticker: its place, its face and how far along the edge it sits (-1, 0 = the middle edge, 1)
  const ES = [], esIdx = new Map();
  for (const q of EDGE) for (const d of q.dirs) { esIdx.set(q.key + '|' + d, ES.length); ES.push({ p: q.p, d, place: PLACES.indexOf(placeKey(q.p)), k: q.p.find((v) => Math.abs(v) < E) }); }
  const ES_OF_PLACE = PLACES.map((_, e) => [0, 1, 2, 3, 4, 5].map((d) => ES.map((s, i) => (s.place === e && s.d === d ? i : -1)).filter((i) => i >= 0)).filter((l) => l.length));

  // ----- from stickers to pieces -----
  function build(s0) {
    if (s0.some((f) => !f)) return { error: { type: 'empty' } };
    for (const f of FACE) if (s0.filter((v) => v === f).length !== 25) return { error: { type: 'count' } };
    // relabel: each colour is named after the side its middle sticker is on
    const mid = FIXED.map((q) => s0[q.s[0]]);
    if (new Set(mid).size !== 6) return { error: { type: 'centres' } };
    const name = {}, back = {};
    FIXED.forEach((q, i) => { name[mid[i]] = FACE[q.dirs[0]]; back[FACE[q.dirs[0]]] = mid[i]; });
    // the six middle colours must sit as on a real cube: then the renaming is one of the 24 ways to hold a cube
    const ok = ROTS.some((r) => FIXED.every((q, i) => FACE[dirIndex(mul(r, DIRS['RLUDFB'.indexOf(mid[i])]))] === FACE[q.dirs[0]]));
    if (!ok) return { error: { type: 'centres' } };
    const s = s0.map((f) => name[f]), orig = (faces) => faces.split('').map((f) => back[f]).sort().join('');
    const cubies = [], seen = new Set(), free = {};
    for (const f of FACE) for (const orb of [XC, TC]) free[f + (orb === XC ? 'x' : 't')] = orb.filter((q) => FACE[q.dirs[0]] === f).map((q) => q.p);
    for (const q of SLOTS) {
      const cols = q.s.map((i) => s[i]);
      if (q.dirs.length === 1) {
        if (zeros(q.p) === 2) { cubies.push({ home: q.p.slice(), pos: q.p.slice(), rot: ROTS[0].slice(), e: E }); continue; }
        const list = free[cols[0] + (zeros(q.p) === 0 ? 'x' : 't')];
        if (!list.length) return { error: { type: 'centrecount' } };
        const h = list.pop(), r = ROTS.find((m) => mul(m, h).join() === q.key);
        cubies.push({ home: h, pos: q.p.slice(), rot: r.slice(), e: E });
        continue;
      }
      const r = ROTS.find((m) => q.dirs.every((d, k) => FACE[dirIndex(mul(tr(m), DIRS[d]))] === cols[k]));
      if (!r) return { error: { type: 'piece', faces: orig(cols.join('')) } };
      const h = mul(tr(r), q.p).map((v) => v + 0);
      if (seen.has(h.join())) return { error: { type: 'twice', faces: orig(cols.join('')) } };
      seen.add(h.join());
      cubies.push({ home: h, pos: q.p.slice(), rot: r.slice(), e: E });
    }
    return { cubies, name, back };
  }
  const stickers = (cubies) => LOCS.map((l) => C.facelet(cubies, l.p, l.d, 'full'));
  const fromMoves = (text) => { const c = C.solved(5); C.applyMoves(c, C.parseAlg(text, 5)); return stickers(c); };

  // ----- what a sequence does to the 48 centre places and the 72 edge stickers -----
  const OUTER = [], WIDE = [], INNER = [];
  for (const f of 'URFDLB') for (const x of ['', "'", '2']) { OUTER.push(f + x); WIDE.push(f + 'w' + x); INNER.push('2' + f + x); }
  const PERM = {};
  function permsOf(text) {
    if (PERM[text]) return PERM[text];
    const c = C.solved(5);
    C.applyMoves(c, C.parseAlg(text, 5));
    const cen = new Array(48), es = new Array(72);
    for (const q of c) {
      const a = cenIdx.get(q.home.join());
      if (a !== undefined) cen[a] = cenIdx.get(q.pos.join());
      for (let dh = 0; dh < 6; dh++) {
        const i = esIdx.get(q.home.join() + '|' + dh);
        if (i !== undefined) es[i] = esIdx.get(q.pos.join() + '|' + dirIndex(mul(q.rot, DIRS[dh]).map((v) => v + 0)));
      }
    }
    return (PERM[text] = { cen, es });
  }
  const then = (p, q) => p.map((v) => q[v]); // first p, then q
  const letter = (t) => t.replace(/^\d/, '')[0], invert = (t) => (t.endsWith("'") ? t.slice(0, -1) : t.endsWith('2') ? t : t + "'");
  const seqPerm = (seq) => { let p = null; for (const t of seq) { const q = permsOf(t); p = p ? { cen: then(p.cen, q.cen), es: then(p.es, q.es) } : q; } return p; };

  // ----- centres: one side after the other; a "macro" is a short sequence that leaves the finished sides looking finished -----
  const ORDER = [3, 2, 4, 0, 5]; // D, U, F, R, B - the last side (L) then solves itself
  const cenMacros = [];
  function macrosFor(stage) {
    if (cenMacros[stage]) return cenMacros[stage];
    const done = new Set(ORDER.slice(0, stage)), ALL = OUTER.concat(WIDE, INNER), out = [], seen = new Set();
    const ok = (p) => p.every((v, i) => !done.has(cenFace[i]) || cenFace[v] === cenFace[i]);
    const grow = (seq, perm) => {
      for (const m of ALL) {
        if (seq.length && letter(seq[seq.length - 1]) === letter(m)) continue;
        const p = perm ? then(perm, permsOf(m).cen) : permsOf(m).cen, s2 = seq.concat(m);
        if (ok(p)) { const k = p.join(); if (!seen.has(k)) { seen.add(k); if (p.some((v, i) => v !== i)) out.push({ seq: s2, perm: p }); } } else if (s2.length < 3) grow(s2, p);
      }
    };
    grow([], null);
    return (cenMacros[stage] = out);
  }
  // The four pieces of one colour in one ring of 24 places: one of 10626 sets, numbered.
  const COMBO = [], RANK = new Int32Array(24 * 24 * 24 * 24).fill(-1);
  for (let a = 0; a < 24; a++) for (let b = a + 1; b < 24; b++) for (let c = b + 1; c < 24; c++) for (let d = c + 1; d < 24; d++) { RANK[((a * 24 + b) * 24 + c) * 24 + d] = COMBO.length; COMBO.push([a, b, c, d]); }
  const rank4 = (l) => { const s = l.slice().sort((x, y) => x - y); return RANK[((s[0] * 24 + s[1]) * 24 + s[2]) * 24 + s[3]]; };
  // For every stage and both rings: how many turns each set of four needs, at least, to reach its side (exact, worked out once).
  const DIST = [];
  function distFor(stage) {
    if (DIST[stage]) return DIST[stage];
    const f = ORDER[stage], macros = macrosFor(stage), out = [];
    for (const off of [0, 24]) {
      const inv = macros.map((m) => { const p = new Array(24); for (let i = 0; i < 24; i++) p[m.perm[i + off] - off] = i; return p; });
      const dist = new Int16Array(COMBO.length).fill(-1), goal = rank4(CEN.map((q, i) => i).filter((i) => i >= off && i < off + 24 && cenFace[i] === f).map((i) => i - off));
      const buckets = [[goal]]; const best = new Int16Array(COMBO.length).fill(9999); best[goal] = 0;
      for (let c = 0; c < buckets.length; c++) for (const s of buckets[c] || []) {
        if (dist[s] >= 0 || best[s] !== c) continue;
        dist[s] = c;
        const set = COMBO[s];
        macros.forEach((m, k) => { const n = rank4(set.map((i) => inv[k][i])), nc = c + m.seq.length; if (nc < best[n]) { best[n] = nc; (buckets[nc] = buckets[nc] || []).push(n); } });
      }
      out.push(dist);
    }
    return (DIST[stage] = out);
  }
  const BEAM = 60;
  function solveCentres(cubies, out) {
    for (let stage = 0; stage < ORDER.length; stage++) {
      const f = ORDER[stage], macros = macrosFor(stage), [dx, dt] = distFor(stage), path = [];
      const pos = cubies.filter((q) => cenIdx.has(q.home.join()) && cenFace[cenIdx.get(q.home.join())] === f).map((q) => cenIdx.get(q.pos.join()));
      const sx = pos.filter((i) => i < 24), st = pos.filter((i) => i >= 24).map((i) => i - 24);
      if (sx.length !== 4 || st.length !== 4) return false;
      // A search over both rings together, cost level by cost level; on each level only the most promising positions are kept
      // (judged by the exact distances of the two rings on their own), so it stays quick; the result is a few turns longer than the shortest
      const N = COMBO.length, key = (a, b) => a * N + b, score = (k) => { const a = Math.floor(k / N), b = k % N; return 64 * Math.max(dx[a], dt[b]) + dx[a] + dt[b]; };
      const MX = macros.map((m) => m.perm.slice(0, 24)), MT = macros.map((m) => m.perm.slice(24).map((v) => v - 24));
      const start = key(rank4(sx), rank4(st));
      let from = null, found = null;
      for (const beam of stage ? [BEAM, BEAM * 8] : [BEAM * 5, BEAM * 20]) { // a wider search if the quick one finds nothing
        const g = new Map([[start, 0]]), open = [[start]];
        from = new Map([[start, null]]);
        for (let c = 0; c < open.length && found === null && c < 60; c++) {
          if (!open[c]) continue;
          const list = [...new Set(open[c])].filter((k) => g.get(k) === c).sort((p, q) => score(p) - score(q)).slice(0, beam);
          for (const k of list) {
            const a = Math.floor(k / N), b = k % N;
            if (dx[a] === 0 && dt[b] === 0) { found = k; break; }
            const A = COMBO[a], B = COMBO[b];
            for (let j = 0; j < macros.length; j++) {
              const px = MX[j], pt = MT[j];
              const nk = key(rank4([px[A[0]], px[A[1]], px[A[2]], px[A[3]]]), rank4([pt[B[0]], pt[B[1]], pt[B[2]], pt[B[3]]])), ng = c + macros[j].seq.length;
              const old = g.get(nk);
              if (old !== undefined && old <= ng) continue;
              g.set(nk, ng); from.set(nk, [k, macros[j]]);
              (open[ng] = open[ng] || []).push(nk);
            }
          }
        }
        if (found !== null) break;
      }
      if (found === null) return false;
      for (let k = found; from.get(k); k = from.get(k)[0]) path.unshift(...from.get(k)[1].seq);
      C.applyMoves(cubies, C.parseAlg(path.join(' '), 5));
      out.push(path);
    }
    return true;
  }

  // ----- edges: slice, replace the finished edge with an open one, slice back; the last edge may need the edge fix -----
  const PARITY = "Rw U2 x Rw U2 Rw U2 3Rw' U2 Lw U2 Rw' U2 Rw U2 Rw' U2 Rw'"; // the published 5x5 last-edge fix: swaps the two wings of the front-top edge
  function breaksOf(es) { // the places whose three pieces do not stay together, the right way round
    let breaks = 0;
    ES_OF_PLACE.forEach((sides, e) => {
      const tgt = sides.map((l) => l.map((i) => ES[es[i]]));
      const same = tgt.every((l) => l.every((s) => s.place === l[0].place && s.d === l[0].d)) && tgt[0][0].place === tgt[1][0].place;
      if (!same) breaks |= 1 << e;
    });
    return breaks;
  }
  let pairMacros = null, OUTSEQ = null;
  function buildPairMacros() {
    const seqs = [];
    const grow = (seq) => { if (seq.length) seqs.push(seq); if (seq.length < 3) for (const m of OUTER) { if (seq.length && letter(seq[seq.length - 1]) === letter(m)) continue; grow(seq.concat(m)); } };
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
      const seq = [w].concat(o, invert(w)), p = seqPerm(seq);
      if (!p.cen.every((v, i) => cenFace[v] === cenFace[i])) continue; // must leave the centres looking solved
      const k = p.es.join();
      if (out.has(k) && out.get(k).seq.length <= seq.length) continue;
      out.set(k, { seq, perm: p.es, breaks: breaksOf(p.es), cost: seq.length });
    }
    const pp = permsOf(PARITY);
    out.set('parity', { seq: PARITY.split(' '), perm: pp.es, breaks: breaksOf(pp.es), cost: 18, parity: true });
    pairMacros = [...out.values()].sort((a, b) => a.cost - b.cost);
    OUTSEQ = [[]].concat(seqs.filter((s) => s.length <= 3 && s.every((t) => OUTER.includes(t)))).map((s) => ({ seq: s, perm: s.length ? seqPerm(s).es : ES.map((_, i) => i) }));
    OUTSEQ.sort((a, b) => a.seq.length - b.seq.length);
  }
  function edgeState(cubies) { // the colour at every edge sticker, and where each piece's stickers are
    const col = new Array(72), at = new Map();
    for (const q of cubies) {
      if (zeros(q.home) !== 1 && !(q.home.filter((v) => Math.abs(v) === E).length === 2)) continue;
      for (let dh = 0; dh < 6; dh++) {
        if (!esIdx.has(q.home.join() + '|' + dh)) continue;
        const i = esIdx.get(q.pos.join() + '|' + dirIndex(mul(q.rot, DIRS[dh]).map((v) => v + 0)));
        col[i] = FACE[dh];
        at.set(q.home.join() + '|' + dh, i);
      }
    }
    return { col, at };
  }
  const complete = (col, e) => ES_OF_PLACE[e].every((l) => l.every((i) => col[i] === col[l[0]]));
  function pairEdges(cubies, out) {
    if (!pairMacros) buildPairMacros();
    for (let guard = 0; guard < 60; guard++) {
      const { col, at } = edgeState(cubies);
      let mask = 0; const loose = [];
      for (let e = 0; e < 12; e++) if (complete(col, e)) mask |= 1 << e; else loose.push(e);
      if (!loose.length) return true;
      // the open place with the most work done comes first
      const midOf = (e) => ES_OF_PLACE[e].map((l) => l.find((i) => ES[i].k === 0));
      const matchedIn = (e) => { const m = midOf(e); return ES_OF_PLACE[e][0].filter((i) => ES[i].k !== 0 && col[i] === col[m[0]] && col[ES_OF_PLACE[e][1].find((j) => ES[j].k === ES[i].k)] === col[m[1]]).length; };
      loose.sort((a, b) => matchedIn(b) - matchedIn(a));
      let best = null;
      for (const e of loose) {
        const [mA] = midOf(e), cA = col[mA], cB = col[midOf(e)[1]];
        const wings = []; // the A-coloured sticker of both wings that belong here
        for (const [key, i] of at) {
          const [hp, dh] = key.split('|'), h = hp.split(',').map(Number);
          if (h.filter((v) => Math.abs(v) === E).length !== 2 || zeros(h) === 1 || FACE[dh] !== cA) continue;
          const other = [0, 1, 2, 3, 4, 5].find((d) => d !== +dh && h[d >> 1] === E * DIRS[d][d >> 1]);
          if (FACE[other] === cB) wings.push(i);
        }
        const good = (w, m) => ES[w].place === ES[m].place && ES[w].d === ES[m].d;
        const keep = wings.filter((w) => good(w, mA)), want = wings.filter((w) => !good(w, mA));
        for (const s of OUTSEQ) {
          if (best && s.seq.length + 3 >= best.length) break; // sequences come shortest first
          let m2 = s.perm[mA], k2 = keep.map((w) => s.perm[w]), w2 = want.map((w) => s.perm[w]), mk = 0;
          for (let x = 0; x < 12; x++) if (mask & (1 << x)) mk |= 1 << ES[s.perm[ES_OF_PLACE[x][0][0]]].place;
          for (const m of pairMacros) {
            if (best && s.seq.length + m.cost >= best.length) break;
            if (m.breaks & mk) continue;
            if (m.parity && loose.length > 1) continue; // the edge fix is only for the very last edge
            const mm2 = m.perm[m2];
            if (!k2.every((w) => good(m.perm[w], mm2))) continue;
            if (!w2.some((w) => good(m.perm[w], mm2))) continue;
            best = s.seq.concat(m.seq); best.parity = !!m.parity; best.setup = s.seq;
            break;
          }
        }
        if (best) break;
      }
      if (!best) return false;
      C.applyMoves(cubies, C.parseAlg(best.join(' '), 5));
      out.push(best);
    }
    return false;
  }

  // ----- as a 3x3 -----
  const BIG = (p) => p.map((v) => v * E);
  const small = (cubies) => V.LOCS.map((l) => C.facelet(cubies, BIG(l.p), l.d, 'full'));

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
    const cen = [];
    if (!solveCentres(cubies, cen)) return { error: { type: 'stuck' } };
    step('The first centre', 'Build the first centre: nine pieces of one colour around the middle piece.', cen[0]);
    step('The opposite centre', 'Build the centre on the opposite side without breaking the first one.', cen[1]);
    step('The last four centres', 'Build the four centres around the sides.', [].concat(cen[2], cen[3], cen[4]));
    const ed = [];
    if (!pairEdges(cubies, ed)) return { error: { type: 'stuck' } };
    let normal = [];
    for (const s of ed) {
      if (!s.parity) { normal = normal.concat(s); continue; }
      step('The edges', 'Join the three pieces of each edge: slice, swap in an open edge, slice back.', normal); normal = [];
      if (s.setup.length) step('The last edge · bring it to the front', 'Turn the open edge to the top front.', s.setup);
      steps.push({ name: 'The last edge · the edge fix', how: 'The two outer pieces of the last edge are swapped. This sequence swaps them back.', moves: PARITY });
    }
    step('The edges', 'Join the three pieces of each edge: slice, swap in an open edge, slice back.', normal);
    const s3 = small(cubies), bad = V.check(s3);
    if (bad) return { error: bad };
    const r = V.solve(s3);
    if (r.error !== undefined) return { error: r.error === 4 ? { type: 'twist' } : { type: 'stuck' } };
    for (const x of r.steps) { C.applyMoves(cubies, C.parseAlg(x.moves, 5)); steps.push(x); }
    return C.looksSolved(cubies) ? { steps } : { error: { type: 'stuck' } };
  }

  const api = { LOCS, SOLVED, loc, fromMoves, solve, build, stickers, PARITY };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.Solver5 = api;
})(typeof window !== 'undefined' ? window : globalThis);
