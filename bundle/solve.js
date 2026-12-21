// Made by tools/build.mjs from 3 files. Do not edit: change the files themselves and run the build.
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
;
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
const ES = [], esIdx = new Map();
for (const q of EDGE) for (const d of q.dirs) { esIdx.set(q.key + '|' + d, ES.length); ES.push({ p: q.p, d, place: PLACES.indexOf(placeKey(q.p)), k: q.p.find((v) => Math.abs(v) < E) }); }
const ES_OF_PLACE = PLACES.map((_, e) => [0, 1, 2, 3, 4, 5].map((d) => ES.map((s, i) => (s.place === e && s.d === d ? i : -1)).filter((i) => i >= 0)).filter((l) => l.length));
function build(s0) {
if (s0.some((f) => !f)) return { error: { type: 'empty' } };
for (const f of FACE) if (s0.filter((v) => v === f).length !== 25) return { error: { type: 'count' } };
const mid = FIXED.map((q) => s0[q.s[0]]);
if (new Set(mid).size !== 6) return { error: { type: 'centres' } };
const name = {}, back = {};
FIXED.forEach((q, i) => { name[mid[i]] = FACE[q.dirs[0]]; back[FACE[q.dirs[0]]] = mid[i]; });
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
const COMBO = [], RANK = new Int32Array(24 * 24 * 24 * 24).fill(-1);
for (let a = 0; a < 24; a++) for (let b = a + 1; b < 24; b++) for (let c = b + 1; c < 24; c++) for (let d = c + 1; d < 24; d++) { RANK[((a * 24 + b) * 24 + c) * 24 + d] = COMBO.length; COMBO.push([a, b, c, d]); }
const rank4 = (l) => { const s = l.slice().sort((x, y) => x - y); return RANK[((s[0] * 24 + s[1]) * 24 + s[2]) * 24 + s[3]]; };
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
;
(function (root) {
'use strict';
const FACES = ['U', 'F', 'R', 'L', 'BR', 'BL', 'D', 'DL', 'DBR', 'DBL', 'DB', 'Bo'];
const TEXT = (f, k) => FACES[f] + ['', '2', "'2", "'"][k - 1]; // k fifths of a turn clockwise
let CORE = null;
function core() {
if (CORE) return CORE;
const Z = root.Puzzles, T = Z._test, base = T.MODEL.Megaminx(), n = base.st.length;
const key = (c) => c.map((v) => Math.round(v * 200)).join();
const home = base.st.map((s) => T.mid(s.p)), where = new Map(home.map((h, i) => [key(h), i]));
const colours = [], faceOf = base.st.map((s) => { let i = colours.indexOf(s.c); if (i < 0) { i = colours.length; colours.push(s.c); } return i; }); // colour index = face (in sticker order)
const nameFace = FACES.map((f) => Math.floor(base.st.findIndex((s, i) => i % 11 === 0 && T.dot(home[i], base.normals[base.names[f]]) > 1) / 11)); // FACES index -> sticker face
const faceName = []; nameFace.forEach((sf, i) => { faceName[sf] = i; });
const stFace = (i) => faceName[Math.floor(i / 11)]; // FACES index of the face a sticker slot is on
const perm = [];
FACES.forEach((f, fi) => {
const m = T.MODEL.Megaminx(); Z.applyMove(m, m.read(f));
const p1 = m.st.map((s) => where.get(key(T.mid(s.p))));
let p = p1;
for (let k = 1; k <= 4; k++) { perm[fi * 4 + k - 1] = Uint8Array.from(p); p = p.map((x) => p1[x]); }
});
const d2 = (a, b) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2;
const kind = (i) => (i % 11 === 0 ? 0 : (i % 11) % 2 ? 3 : 2); // 0 centre, 3 corner sticker, 2 edge sticker
const loc = new Array(n).fill(-1), locs = []; // locs: lists of sticker slots; edges first, then corners
for (const want of [2, 3]) for (let i = 0; i < n; i++) {
if (kind(i) !== want || loc[i] >= 0) continue;
const share = (j) => base.st[i].p.some((a) => base.st[j].p.some((b) => d2(a, b) < 1e-9)); // stickers of one piece meet at a point on the rim
const near = [...home.keys()].filter((j) => kind(j) === want && Math.floor(j / 11) !== Math.floor(i / 11) && share(j));
if (near.length !== want - 1) throw new Error('piece ' + i);
let g = [i, ...near];
if (want === 3) { // clockwise as seen from outside
const o = g.map((s) => home[s]).reduce((a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]]);
const u = [1, 2].map((x) => home[g[x]].map((v, q) => v - home[g[0]][q]));
const cr = [u[0][1] * u[1][2] - u[0][2] * u[1][1], u[0][2] * u[1][0] - u[0][0] * u[1][2], u[0][0] * u[1][1] - u[0][1] * u[1][0]];
if (T.dot(cr, o) > 0) g = [g[0], g[2], g[1]];
}
g.forEach((s) => { loc[s] = locs.length; });
locs.push(g);
}
const NE = 30, NP = 50;
const prim = locs.map((g) => g[0]); // a piece is followed by its first sticker: the slot of that sticker says where the piece is and how it is turned
const locMask = locs.map((g) => g.reduce((m, s) => m | (1 << stFace(s)), 0));
const slotMask = loc.map((l) => (l < 0 ? 0 : locMask[l]));
const adj = FACES.map((_, a) => FACES.map((_, b) => a !== b && locMask.some((m, l) => l < NE && m === ((1 << a) | (1 << b)))));
const pieceOf = (mask) => locMask.indexOf(mask);
const N = FACES.map((f) => base.normals[base.names[f]]);
const rots = [];
for (let a = 0; a < 12; a++) {
for (const c of FACES.map((_, i) => i).filter((i) => adj[a][i])) {
const e1 = N[0], e2 = N[1], f1 = N[a], f2 = N[c];
const cross = (x, y) => [x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]];
const e3 = cross(e1, e2), f3 = cross(f1, f2);
const det = T.dot(e1, cross(e2, e3)), du = [cross(e2, e3), cross(e3, e1), cross(e1, e2)].map((v) => v.map((x) => x / det));
const map = N.map((v) => { const co = du.map((d) => T.dot(d, v)); const w = [0, 1, 2].map((q) => co[0] * f1[q] + co[1] * f2[q] + co[2] * f3[q]); return N.findIndex((x) => T.dot(x, w) > 0.99); });
if (map.every((x) => x >= 0)) rots.push(map);
}
}
return (CORE = { n, NE, NP, perm, loc, locs, prim, locMask, slotMask, adj, pieceOf, stFace, colours, faceOf, faceName, nameFace, rots, FACES, TEXT, kind });
}
const INSERTS = ["F'2 U2 F U F' U2 F2","R2 U'2 R' U' R U'2 R'2","F'2 U'2 F U' F' U'2 F2","F' U F R' F R F'","F R' F' R F' U' F","R2 U2 R' U R U2 R'2","F' U2 F U'2 R U R'","U F R' F' R F' U' F","F U F' R F U' F' R'","R U'2 R' U2 F' U' F","F'2 U2 F2 U2 F'2 U F2","U'2 R U R' U'2 R U R'","U R U' R' U2 R U' R'","U' R U R' U'2 R U R'","U2 R U' R' U2 R U' R'","F'2 U'2 F2 U F'2 U F2","F R' F' R U' R U R'","R U'2 R' U R U R'","R U' R' U2 R U' R'","R U R' U'2 R U R'","F' U2 F U' F' U' F","U F'2 U'2 F2 U F'2 U F2","U' R U' R' U2 R U' R'","F'2 U' F2 U'2 F'2 U'2 F2","U R U R' U'2 R U R'","R' F'2 U F2 U'2 F'2 U' F2 R","R' F' R F U2 F' R' F R","R' F'2 U F2 U2 F'2 U' F2 R","U F' U' F' U F R' F R","R' F' R F' U' F U F U'","R' F' R F U'2 F' R' F R","R' F' R F U' F' R' F R","R' F'2 U F2 U F'2 U' F2 R","U R' F' R F U' F' R' F R","U R U2 R2 F'2 R'2 U'2 R2 F2 R2","F U L' F' U'2 F L U' F'","L F2 U' F'2 U'2 F2 U F'2 L'","F U L' F' U2 F L U' F'","U L F L' F U F' U' F'","F U F U' F' L F' L'","U L F2 U' F'2 U'2 F2 U F'2 L'","L F2 U' F'2 U' F2 U F'2 L'","U F U F U' F' L F' L'","L F L' F U F' U' F'","L F L' F' U2 F L F' L'","U F'2 U2 F2 U' F'2 U' F2","F'2 R U2 R' U' R U' R' F2","F'2 R U R' U' R' F'2 R F'","F R' F R U'2 R U2 R' F'2","U F2 U2 F'2 U2 F2 U F'2 U'","U F'2 U'2 F2 U'2 F'2 U' F2","F'2 U F'2 R' F'2 R F' U' F2","F2 R U2 R' U R U2 R' F'2","U F2 U' F'2 U'2 F2 U'2 F'2 U'","F'2 R U2 F2 U F'2 U2 R' F2","U F2 U'2 F'2 U F2 U F'2 U'","F'2 U F2 U F'2 U'2 F2 U'","F2 R'2 U' F'2 U' F2 U2 R2 F'2","U F'2 U F2 U F'2 U'2 F2 U'","F2 L' U'2 F'2 U' F2 U'2 L F'2"];
const STAR = ["F U R U' R' F'", "F R U R' U' F'"], EDGES = ["R U R' U R U3 R' U", "U' R U2 R' U' R U' R'"];
const CORNERS = ["L' U2 R U'2 L U2 R' U'2", "R U'2 L' U2 R' U'2 L U2"], TWIST = "R' D' R D";
const readAlg = (text) => text.split(' ').filter(Boolean).map((t) => {
const m = /^([A-Za-z]+)('?)([2-4]?)$/.exec(t), f = FACES.indexOf(m[1]), k = +(m[3] || 1);
return f * 4 + (m[2] ? 5 - k : k) - 1;
});
const inv = (m) => (m >> 2) * 4 + 3 - (m & 3);
function tidy(moves) { // turns of the same face in a row become one
const out = [];
for (const m of moves) {
const last = out[out.length - 1];
if (last !== undefined && last >> 2 === m >> 2) { const k = ((last & 3) + 1 + (m & 3) + 1) % 5; out.pop(); if (k) out.push((m >> 2) * 4 + k - 1); } else out.push(m);
}
return out;
}
const say = (moves) => moves.map((m) => TEXT(m >> 2, (m & 3) + 1)).join(' ');
let LIB = null;
function lib() {
if (LIB) return LIB;
const c = core(); LIB = [];
const seen = new Set();
for (const text of INSERTS) {
const base = readAlg(text);
for (const r of c.rots) {
const moves = base.map((m) => r[m >> 2] * 4 + (m & 3)), p = new Uint8Array(c.n);
for (let i = 0; i < c.n; i++) { let x = i; for (const m of moves) x = c.perm[m][x]; p[i] = x; }
const k = p.join();
if (!seen.has(k)) { seen.add(k); LIB.push({ moves, p }); }
}
}
return LIB;
}
function read(paint) {
const c = core();
if (paint.some((v) => !v)) return { error: { type: 'empty' } };
const face = new Map(); // colour -> face, from the centres
for (let i = 0; i < c.n; i += 11) face.set(paint[i], c.stFace(i));
if (face.size !== 12) return { error: { type: 'centres' } };
for (const col of face.keys()) if (paint.filter((v) => v === col).length !== 11) return { error: { type: 'count' } };
const at = new Array(c.NP).fill(-1);
for (let l = 0; l < c.NP; l++) {
const g = c.locs[l], fs = g.map((s) => face.get(paint[s])), piece = c.pieceOf(fs.reduce((m, f) => m | (1 << f), 0));
const bad = { error: { type: 'piece', colours: g.map((s) => paint[s]) } };
if (piece < 0 || (piece < c.NE) !== (l < c.NE)) return bad;
if (at[piece] >= 0) return { error: { type: 'twice', colours: g.map((s) => paint[s]) } };
const h = c.locs[piece], a = fs.indexOf(c.stFace(h[0]));
if (g.length === 3 && fs[(a + 1) % 3] !== c.stFace(h[1])) return bad; // the three colours go round the wrong way
at[piece] = g[a];
}
return { at };
}
function route(at, done, piece, deep) {
const c = core(), P = c.perm, start = at[piece], goal = c.prim[piece];
if (start === goal) return [];
const homes = []; for (let p = 0; p < c.NP; p++) if (done[p]) homes.push(c.prim[p]);
const busyAt = (f) => { let b = 0; for (const h of homes) b |= c.slotMask[f(h)]; return b; };
const busy0 = busyAt((h) => h), busy1 = []; for (let x = 0; x < 48; x++) busy1.push(busyAt((h) => P[x][h]));
const busy2 = deep ? busy1.map((_, x) => { const row = []; for (let y = 0; y < 48; y++) row.push(y >> 2 === x >> 2 ? -1 : busyAt((h) => P[y][P[x][h]])); return row; }) : null;
const tools = lib().filter((t) => homes.every((h) => t.p[h] === h));
const dist = new Map([[start, 0]]), how = new Map(), closed = new Set();
for (;;) {
let s = -1, d = Infinity;
for (const [k, v] of dist) if (!closed.has(k) && v < d) { s = k; d = v; }
if (s < 0) return null;
if (s === goal) break;
closed.add(s);
const relax = (t, cost, moves) => { if (t !== s && !(dist.get(t) <= d + cost)) { dist.set(t, d + cost); how.set(t, { from: s, moves }); } };
for (const t of tools) relax(t.p[s], t.moves.length, t.moves);
for (let y = 0; y < 48; y++) if (!(busy0 >> (y >> 2) & 1)) relax(P[y][s], 1, [y]);
for (let x = 0; x < 48; x++) {
const s1 = P[x][s], xi = inv(x);
for (let y = 0; y < 48; y++) {
if (y >> 2 === x >> 2) continue;
const s2 = P[y][s1];
if (!(busy1[x] >> (y >> 2) & 1)) { if (s2 !== s1) relax(P[xi][s2], 3, [x, y, xi]); }
if (!deep) continue;
const b = busy2[x][y], yi = inv(y);
for (let z = 0; z < 48; z++) {
if (z >> 2 === y >> 2 || (b >> (z >> 2) & 1)) continue;
const s3 = P[z][s2];
if (s3 !== s2) relax(P[xi][P[yi][s3]], 5, [x, y, z, yi, xi]);
}
}
}
}
const out = [];
for (let s = goal; s !== start; s = how.get(s).from) out.unshift(...how.get(s).moves);
return out;
}
function lastFace(at, steps) {
const c = core(), P = c.perm, U = [0, 1, 2, 3];
const top = []; for (let p = 0; p < c.NP; p++) if (c.locMask[p] & 1) top.push(p);
const uIdx = top.map((p) => c.locs[p].findIndex((s) => c.stFace(s) === 0)); // which sticker of the piece is the top-coloured one
const uSlot = (st, i) => { const g = c.locs[c.loc[st[top[i]]]]; return g[(g.indexOf(st[top[i]]) + uIdx[i]) % g.length]; };
const run = (st, moves) => { const o = st.slice(); for (const m of moves) for (let p = 0; p < c.NP; p++) o[p] = P[m][o[p]]; return o; };
const edges = top.map((p, i) => i).filter((i) => top[i] < c.NE), corners = top.map((p, i) => i).filter((i) => top[i] >= c.NE);
function search(st, algs, isGoal, keyOf) { // top turns and the step's algorithms until the goal is reached
const ops = U.map((m) => [m]).concat(algs.map(readAlg));
const open = [{ st, cost: 0, path: [] }], seen = new Map([[keyOf(st), 0]]);
while (open.length) {
let bi = 0; for (let i = 1; i < open.length; i++) if (open[i].cost < open[bi].cost) bi = i;
const x = open.splice(bi, 1)[0];
if (isGoal(x.st)) return x.path;
for (const op of ops) {
if (op.length === 1 && x.path.length && x.path[x.path.length - 1] >> 2 === 0) continue;
const st2 = run(x.st, op), k = keyOf(st2), cost = x.cost + op.length;
if (seen.has(k) && seen.get(k) <= cost) continue;
seen.set(k, cost);
open.push({ st: st2, cost, path: x.path.concat(op) });
}
}
return null;
}
const eKey = (st) => edges.map((i) => uSlot(st, i)).join(), cKey = (st) => eKey(st) + '|' + corners.map((i) => c.loc[st[top[i]]]).join();
const stage = (name, how, algs, isGoal, keyOf, fail) => {
const path = search(at, algs, isGoal, keyOf);
if (!path) return fail;
const moves = tidy(path);
at = run(at, moves);
if (moves.length) steps.push({ name, how, moves: say(moves) });
return null;
};
let bad = stage('The star on top', 'Turn the top edges so the top colour faces up.', STAR, (st) => edges.every((i) => c.stFace(uSlot(st, i)) === 0), (st) => edges.map((i) => uSlot(st, i)).join(), 'flip');
bad = bad || stage('Top edges in place', 'Move the top edges round until each matches the side below it.', EDGES, (st) => edges.every((i) => st[top[i]] === c.prim[top[i]]), eKey, 'swap');
bad = bad || stage('Top corners in place', 'Move the top corners round until each sits between its three colours.', CORNERS, (st) => edges.every((i) => st[top[i]] === c.prim[top[i]]) && corners.every((i) => c.loc[st[top[i]]] === top[i]), cKey, 'swap');
if (bad) return { error: { type: bad } };
const spot = c.pieceOf((1 << 0) | (1 << 1) | (1 << 2)), four = readAlg(TWIST), moves = [];
let turned = 0;
for (let n = 0; n < 5; n++) {
const i = corners.find((q) => c.loc[at[top[q]]] === spot);
if (c.stFace(uSlot(at, i)) !== 0) {
let fix = null;
for (const reps of [2, 4]) { const seq = []; for (let r = 0; r < reps; r++) seq.push(...four); if (c.stFace(uSlot(run(at, seq), i)) === 0) fix = seq; }
if (!fix) return { error: { type: 'twist' } };
moves.push(...fix); at = run(at, fix);
}
if (corners.every((q) => c.stFace(uSlot(at, q)) === 0)) break;
moves.push(0); at = run(at, [0]); turned++;
}
if (turned % 5) { const back = [(5 - (turned % 5)) - 1]; moves.push(...back); at = run(at, back); }
if (at.some((s, p) => s !== c.prim[p])) return { error: { type: 'twist' } };
const t = tidy(moves);
if (t.length) steps.push({ name: 'Twist the last corners', how: 'The same four moves again and again; only the top turns in between.', moves: say(t) });
return { at };
}
function solve(paint) {
const c = core(), r = read(paint);
if (r.error) return r;
let at = r.at;
const done = new Array(c.NP).fill(false), steps = [];
const bit = (name) => 1 << FACES.indexOf(name), BO = bit('Bo'), UP = ['F', 'R', 'BR', 'BL', 'L'].reduce((m, f) => m | bit(f), 0);
const count = (m) => { let n = 0; for (; m; m &= m - 1) n++; return n; };
const pick = (test) => { const out = []; for (let p = 0; p < c.NP; p++) if (!(c.locMask[p] & 1) && test(c.locMask[p], p < c.NE)) out.push(p); return out; };
const STAGES = [
['The star on the bottom', 'The five edges around the bottom centre.', pick((m, e) => e && (m & BO))],
['The bottom corners', 'The five corners of the bottom face.', pick((m, e) => !e && (m & BO))],
['The first ring', 'The edges and corners of the ring above the bottom face.', pick((m, e) => !(m & BO) && (e ? count(m & UP) < 2 : count(m & UP) < 2))],
['The second ring', 'The edges and corners just below the top face.', pick((m) => !(m & BO) && count(m & UP) === 2)],
];
for (const [name, how, pieces] of STAGES) {
const moves = [], left = pieces.slice().sort((a, b) => count(c.locMask[a] & UP) - count(c.locMask[b] & UP) || (a < c.NE ? 0 : 1) - (b < c.NE ? 0 : 1));
while (left.length) {
let piece = -1, path = null; // next: the piece that is quickest to bring home
for (const p of left.length > 10 ? left.slice(0, 1) : left) { const way = route(at, done, p, false); if (way && (!path || way.length < path.length)) { piece = p; path = way; } }
if (!path) { piece = left[0]; path = route(at, done, piece, true); }
if (!path) return { error: { type: 'stuck' } };
left.splice(left.indexOf(piece), 1);
for (const m of path) for (let p = 0; p < c.NP; p++) at[p] = c.perm[m][at[p]];
done[piece] = true;
moves.push(...path);
}
const t = tidy(moves);
if (t.length) steps.push({ name, how, moves: say(t) });
}
const last = lastFace(at, steps);
if (last.error) return last;
return { steps };
}
function fromMoves(text) {
const c = core(), paint = new Array(c.n);
const slots = [...paint.keys()].map((i) => i);
let pos = slots.slice(); // pos[i]: where the sticker that started at i is now
for (const m of readAlg(text)) pos = pos.map((x) => c.perm[m][x]);
pos.forEach((to, i) => { paint[to] = c.colours[c.faceOf[i]]; });
return paint;
}
function deduce(paint, manual) {
const c = core(), st = paint.map((v, i) => (manual[i] ? v : null));
const lastColour = () => {
const open = c.colours.filter((col) => st.filter((v) => v === col).length < 11);
if (open.length === 1) for (let i = 0; i < c.n; i++) if (!st[i]) st[i] = open[0];
};
const face = new Map();
for (let i = 0; i < c.n; i += 11) if (st[i]) face.set(st[i], c.stFace(i));
if (face.size === 12) {
const colourOf = []; for (const [col, f] of face) colourOf[f] = col;
const cands = (l) => { // every piece, every way round, as the colours it would show at this place
const g = c.locs[l], out = [];
for (let q = l < c.NE ? 0 : c.NE; q < (l < c.NE ? c.NE : c.NP); q++) for (let a = 0; a < g.length; a++) out.push({ q, cols: g.map((_, k) => colourOf[c.stFace(c.locs[q][(k - a + g.length) % g.length])]) });
return out;
};
const all = c.locs.map((_, l) => cands(l));
for (let again = true; again;) {
again = false;
const left = {}; for (const col of c.colours) left[col] = 11 - st.filter((v) => v === col).length;
const fits = (l, free) => all[l].filter((x) => x.cols.every((col, k) => (st[c.locs[l][k]] ? st[c.locs[l][k]] === col : free && left[col] > 0)));
const used = new Set();
for (let l = 0; l < c.NP; l++) if (c.locs[l].every((s) => st[s])) { const f = fits(l, false); if (f.length === 1) used.add(f[0].q); }
for (let l = 0; l < c.NP; l++) {
const g = c.locs[l];
if (g.every((s) => st[s])) continue;
const f = fits(l, true).filter((x) => !used.has(x.q));
if (!f.length) continue;
g.forEach((s, k) => { if (!st[s] && f.every((x) => x.cols[k] === f[0].cols[k])) { st[s] = f[0].cols[k]; left[f[0].cols[k]]--; again = true; } });
}
}
}
lastColour();
return st;
}
function possible(paint) { // can these stickers be part of a real Megaminx?
const c = core(), face = new Map();
let centres = 0;
for (let i = 0; i < c.n; i += 11) if (paint[i]) { centres++; face.set(paint[i], c.stFace(i)); }
if (face.size !== centres) return false; // two centres with the same colour
if (centres < 12) return true;
const colourOf = []; for (const [col, f] of face) colourOf[f] = col;
return c.locs.every((g, l) => {
if (!g.some((s) => paint[s])) return true;
for (let q = l < c.NE ? 0 : c.NE; q < (l < c.NE ? c.NE : c.NP); q++) for (let a = 0; a < g.length; a++)
if (g.every((s, k) => !paint[s] || paint[s] === colourOf[c.stFace(c.locs[q][(k - a + g.length) % g.length])])) return true;
return false;
});
}
const api = { core, FACES, TEXT, solve, read, fromMoves, deduce, possible, get size() { return core().n; }, get colours() { return core().colours; }, per: 11 };
if (typeof module !== 'undefined' && module.exports) module.exports = api;
root.MegaSolver = api;
})(typeof window !== 'undefined' ? window : globalThis);
;