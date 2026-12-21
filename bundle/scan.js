// Made by tools/build.mjs from 4 files. Do not edit: change the files themselves and run the build.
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
const VIEW = {
F: (r, c) => [c - 1, 1 - r, 1], R: (r, c) => [1, 1 - r, 1 - c], B: (r, c) => [1 - c, 1 - r, -1],
L: (r, c) => [-1, 1 - r, c - 1], U: (r, c) => [c - 1, 1, r - 1], D: (r, c) => [c - 1, -1, 1 - r],
};
const GRID = {}; // letter -> 9 sticker indices, row by row
for (const f of LET) { GRID[f] = []; for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) GRID[f].push(loc(VIEW[f](r, c), LET.indexOf(f))); }
const OPP = { R: 'L', L: 'R', U: 'D', D: 'U', F: 'B', B: 'F' };
function rot(g, k) { let a = g.slice(); for (let t = 0; t < (k & 3); t++) { const b = new Array(9); for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) b[r * 3 + c] = a[(2 - c) * 3 + r]; a = b; } return a; }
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
function bestCube(cost, rawOnly) {
const cc = CORNERS.map((slot) => CPIECE.map((pc) => { let best = 1e18, bt = 0; for (let t = 0; t < 3; t++) { let s = 0; for (let k = 0; k < 3; k++) s += cost[slot[k]][LET.indexOf(pc[(k + t) % 3])]; if (s < best) { best = s; bt = t; } } return [best, bt]; }));
const ec = EDGES.map((slot) => EPIECE.map((pc) => { let best = 1e18, bt = 0; for (let t = 0; t < 2; t++) { let s = 0; for (let k = 0; k < 2; k++) s += cost[slot[k]][LET.indexOf(pc[(k + t) % 2])]; if (s < best) { best = s; bt = t; } } return [best, bt]; }));
let cp = hungarian(cc.map((r) => r.map((x) => x[0]))), ep = hungarian(ec.map((r) => r.map((x) => x[0])));
let ctw = cp.map((p, s) => cc[s][p][1]), efl = ep.map((p, s) => ec[s][p][1]);
let total = cp.reduce((a, p, s) => a + cc[s][p][0], 0) + ep.reduce((a, p, s) => a + ec[s][p][0], 0);
if (rawOnly) return total; // a lower bound: repairs only add cost
const twistOf = (t) => (3 - t) % 3;
const cslot = (s, p, t) => { let c = 0; for (let k = 0; k < 3; k++) c += cost[CORNERS[s][k]][LET.indexOf(CPIECE[p][(k + t) % 3])]; return c; };
const eslot = (s, p, t) => { let c = 0; for (let k = 0; k < 2; k++) c += cost[EDGES[s][k]][LET.indexOf(EPIECE[p][(k + t) % 2])]; return c; };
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
function exact(cost, bound) {
const slots = [];
CORNERS.forEach((slot, s) => { const opts = []; CPIECE.forEach((pc, p) => { for (let t = 0; t < 3; t++) { let c = 0; for (let k = 0; k < 3; k++) c += cost[slot[k]][LET.indexOf(pc[(k + t) % 3])]; opts.push([c, p, t]); } }); opts.sort((a, b) => a[0] - b[0]); slots.push({ kind: 0, s, opts }); });
EDGES.forEach((slot, s) => { const opts = []; EPIECE.forEach((pc, p) => { for (let t = 0; t < 2; t++) { let c = 0; for (let k = 0; k < 2; k++) c += cost[slot[k]][LET.indexOf(pc[(k + t) % 2])]; opts.push([c, p, t]); } }); opts.sort((a, b) => a[0] - b[0]); slots.push({ kind: 1, s, opts }); });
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
const SCHEMES = {
yellow: { U: 'yellow', D: 'white', F: 'blue', B: 'green', R: 'red', L: 'orange' },
white: { U: 'white', D: 'yellow', F: 'green', B: 'blue', R: 'red', L: 'orange' },
};
const api = { LOCS, loc, SOLVED, GRID, VIEW, OPP, LET, rot, CORNERS, EDGES, hungarian, bestCube, validate, completions, randomCube, SCHEMES, parity };
if (typeof module !== 'undefined' && module.exports) module.exports = api;
root.CubeModel = api;
})(typeof window !== 'undefined' ? window : globalThis);
(function (root) {
'use strict';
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
function edges(s) {
const { R, G, B, w, h } = s, m = new Float32Array(w * h);
for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
const i = y * w + x;
let best = 0;
for (const C of [R, G, B]) {
const gx = C[i + 1] - C[i - 1], gy = C[i + w] - C[i - w], v = Math.abs(gx) + Math.abs(gy);
if (v > best) best = v;
}
const L = (j) => R[j] + G[j] + B[j], c = L(i), dx = Math.min(L(i - 1), L(i + 1)) - c, dy = Math.min(L(i - w), L(i + w)) - c;
const groove = Math.max(dx, dy, 0) * 0.8;
m[i] = Math.max(best, groove);
}
return m;
}
function blobs(s, mag, T, big) {
const { w, h, R, G, B } = s, n = w * h, wall = new Uint8Array(n);
for (let i = 0; i < n; i++) if (mag[i] > T) wall[i] = 1;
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
function shapeOK(b, u, v) {
const exx = u[0] * u[0] + v[0] * v[0], eyy = u[1] * u[1] + v[1] * v[1], exy = u[0] * u[1] + v[0] * v[1], ed = Math.sqrt(exx * eyy - exy * exy), bd = Math.sqrt(b.det);
const d = Math.hypot(b.cxx / bd - exx / ed, b.cyy / bd - eyy / ed, Math.SQRT2 * (b.cxy / bd - exy / ed));
const sizeRatio = b.n / Math.abs(u[0] * v[1] - u[1] * v[0]); // tile area / cell area: about 0.5-1
return d < 0.6 && sizeRatio > 0.25 && sizeRatio < 1.3;
}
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
let outside = 0;
for (const c of cell.values()) if (!(c.i >= i0 && c.i <= i0 + R && c.j >= j0 && c.j <= j0 + R)) outside++;
const score = cnt - 0.3 * outside - err * 0.5;
if (cnt >= minCnt && (!best || score > best.score)) best = { score, cnt, pts };
}
}
}
return best;
}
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
let convex = true;
for (let i = 0; i < 4; i++) { const a = quad[i], b = quad[(i + 1) % 4], c = quad[(i + 2) % 4]; if ((b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]) <= 0) convex = false; }
if (!convex) return null;
return { found, cells, colours, info, quad, size: spacing * s.k * N3 };
}
const api = { detect, shrink, edges, blobs, lattice };
if (typeof module !== 'undefined' && module.exports) module.exports = api;
root.Detect = api;
})(typeof window !== 'undefined' ? window : globalThis);
(function (root) {
'use strict';
const M = root.CubeModel || require('./cubemodel.js');
const feat = (c) => { const s = c[0] + c[1] + c[2] + 15; return [(c[0] + 5) / s, (c[1] + 5) / s, (c[2] + 5) / s, 0.15 * (c[0] + c[1] + c[2]) / 765]; };
const dist2 = (a, b) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2 + (a[3] - b[3]) ** 2;
const NAMES = ['white', 'yellow', 'red', 'orange', 'blue', 'green'];
const REF = { white: [225, 225, 225], yellow: [235, 205, 30], red: [190, 25, 35], orange: [245, 105, 20], blue: [15, 70, 195], green: [20, 155, 75] };
const PERMS = (() => { const out = [], go = (a, rest) => { if (!rest.length) out.push(a); rest.forEach((x, i) => go(a.concat([x]), rest.filter((_, j) => j !== i))); }; go([], [0, 1, 2, 3, 4, 5]); return out; })();
function resolve(sides, scheme) {
const F = [], owner = [];
sides.forEach((s, f) => s.rgb.forEach((c, j) => { F.push(feat(c)); owner.push([f, j]); }));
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
const ref = NAMES.map((n) => feat(REF[n]));
let bestP = null, bestD = 1e9;
for (const p of PERMS) { let d = 0; for (let k = 0; k < 6; k++) d += dist2(means[k], ref[p[k]]); if (d < bestD) { bestD = d; bestP = p; } }
const groupName = bestP.map((j) => NAMES[j]);
const letterOf = {}; for (const l of M.LET) letterOf[scheme[l]] = l;
let sp = 0, cnt = 0; F.forEach((x, i) => { if (group[i] >= 0) { sp += dist2(x, means[group[i]]); cnt++; } });
const sig2 = Math.max(4e-4, sp / Math.max(1, cnt));
const tileCost = F.map((x) => { const d = means.map((m) => dist2(x, m) / (2 * sig2)), mn = Math.min(...d), z = Math.log(d.reduce((a, v) => a + Math.exp(mn - v), 0)) - mn; const c = {}; d.forEach((v, k) => { c[letterOf[groupName[k]]] = Math.min(30, v + z); }); return c; });
const sideLetter = sides.map((s, f) => letterOf[groupName[f]]);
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
const near = all.filter((r) => r.total <= best.total + TIE);
const check = [];
const seen = new Set();
for (let f = 0; f < nS; f++) M.GRID[sideLetter[f]].forEach((i) => seen.add(i));
for (const i of seen) {
const c = best.costTable[i], mine = c[M.LET.indexOf(best.st[i])], low = Math.min(...c);
if (mine > low + 0.7 || mine > 1.5) check.push(i);
}
const uniq = new Map(); near.forEach((r) => uniq.set(r.st.join(''), r));
if (nS === 6 && uniq.size > 1) for (const r of uniq.values()) r.st.forEach((v, i) => { if (v !== best.st[i] && !check.includes(i)) check.push(i); });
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
if (bw === 1) ask = { tile: bi, side: missing, choices, cands }; else needSixth = true;
}
}
return { st: best.st, state: best.st.join(''), margin: second ? second.total - best.total : 99, total: best.total, fixes: best.fixes, check, ask, options, needSixth, sideLetter, groupName, valid: M.validate(best.st) };
}
function Session(opts = {}) {
const o = Object.assign({ steady: 6, minTiles: 5, move: 0.06, colour: 0.0025, same: 0.02, capTiles: 7 }, opts);
const sides = []; let hist = [], waitChange = false, lastMsg = '', lostFrames = 0;
const pattern = (rgb) => rgb.map(feat);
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
;
(function (root) {
'use strict';
const D = root.Detect, Sc = root.Scanner;
const DIRS = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]], LET = 'RLUDFB';
const dirOf = (v) => DIRS.findIndex((u) => u[0] === v[0] && u[1] === v[1] && u[2] === v[2]);
const ROTS = (() => {
const mm = (a, b) => [0, 1, 2].flatMap((r) => [0, 1, 2].map((c) => a[r * 3] * b[c] + a[r * 3 + 1] * b[3 + c] + a[r * 3 + 2] * b[6 + c]));
const QX = [1, 0, 0, 0, 0, -1, 0, 1, 0], QY = [0, 0, 1, 0, 1, 0, -1, 0, 0], out = [[1, 0, 0, 0, 1, 0, 0, 0, 1]];
for (let i = 0; i < out.length; i++) for (const q of [QX, QY]) { const m = mm(q, out[i]); if (!out.some((r) => r.join() === m.join())) out.push(m); }
return out;
})();
const mul = (m, v) => [m[0] * v[0] + m[1] * v[1] + m[2] * v[2], m[3] * v[0] + m[4] * v[1] + m[5] * v[2], m[6] * v[0] + m[7] * v[1] + m[8] * v[2]];
const tr = (m) => [m[0], m[3], m[6], m[1], m[4], m[7], m[2], m[5], m[8]];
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
const VIEW = {
F: (r, c) => [c - e, e - r, e], R: (r, c) => [e, e - r, e - c], B: (r, c) => [e - c, e - r, -e],
L: (r, c) => [-e, e - r, c - e], U: (r, c) => [c - e, e, r - e], D: (r, c) => [c - e, -e, e - r],
};
const GRID = {};
for (const f of LET) { GRID[f] = []; for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) GRID[f].push(loc(VIEW[f](r, c), LET.indexOf(f))); }
const SOLVED = stickers.map((s) => LET[s.d]);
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
const turnMaps = ROTS.map((R) => stickers.map((s) => loc(mul(R, s.p), dirOf(mul(R, DIRS[s.d])))));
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
function resolve(n, sides, scheme) {
const m = model(n), e = m.e, nn = n * n, k = sides.length;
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
const known = st.map((_, i) => !!c[i]);
for (const pc of m.pieces) { const seenN = pc.ids.filter((i) => c[i]).length; if (pc.ids.length === 3 && seenN >= 2) pc.ids.forEach((i) => { known[i] = true; }); }
return { st, total, c, known };
}
const results = near.map(full).sort((a, b) => a.total - b.total);
if (!results.length) return { st: null, check: [], decided: false };
const best = results[0];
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
;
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
const T = { polys: faces[0].polys, outline: faces[0].outline };
T.c = T.polys.map(mid2); T.a = T.polys.map(area2);
const turn2 = (p, r) => { const a = 2 * Math.PI * r / m, c = Math.cos(a), s = Math.sin(a); return [p[0] * c - p[1] * s, p[0] * s + p[1] * c]; };
const nearest = (cs, p) => { let b = 0, bd = 1e9; cs.forEach((c, i) => { const d = Math.hypot(c[0] - p[0], c[1] - p[1]); if (d < bd) { bd = d; b = i; } }); return b; };
T.rots = Array.from({ length: m }, (_, r) => T.c.map((c) => nearest(T.c, turn2(c, r))));
T.sp = T.c.map((c, k) => Math.min(...T.c.map((q, j) => (j === k ? 1e9 : Math.hypot(q[0] - c[0], q[1] - c[1])))));
T.touch = []; T.polys.forEach((P, a) => T.polys.forEach((Q, b) => { if (b > a && P.filter((u) => Q.some((v) => Math.hypot(u[0] - v[0], u[1] - v[1]) < 1e-3)).length >= 2) T.touch.push([a, b]); }));
T.nb = T.c.map((c, k) => T.c.map((q, j) => [j, Math.hypot(q[0] - c[0], q[1] - c[1])]).filter(([j]) => j !== k).sort((a, b) => a[1] - b[1]).slice(0, 3).map(([j]) => j));
const seen = new Set(); T.reps = [];
T.c.forEach((_, k) => { if (seen.has(k)) return; T.reps.push(k); T.rots.forEach((p) => seen.add(p[k])); });
T.centre = T.c.findIndex((c) => Math.hypot(c[0], c[1]) < 0.05);
const faceMap = faces.map((f) => { const fc = f.polys.map(mid2); return T.rots.map((_, r) => T.c.map((c) => f.idx[nearest(fc, turn2(c, r))])); });
const order = [0];
while (order.length < faces.length) {
let best = -1, bc = -1;
faces.forEach((f, j) => { if (order.includes(j)) return; const c = order.filter((i) => dot(faces[i].n, f.n) > -0.2).length + order.reduce((a, i) => a + dot(faces[i].n, f.n) * 1e-3, 0); if (c > bc) { bc = c; best = j; } });
order.push(best);
}
return (MODELS[name] = { name, st, faces, K, m, T, faceMap, order, sv, colours: sv.colours, total: faces.length });
}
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
const base = Z.start(name, [], '', false), faceRots = [], key = (f) => mid(base.faces[f]);
const frame = (f, v) => { const o = key(f), n = unit(o), u = unit(sub(base.faces[f][v], o)); return [u, cross(n, u), n]; };
for (let f = 0; f < M.faces.length; f++) for (let v = 0; v < base.faces[f].length; v++) {
const [a1, a2, a3] = frame(0, 0), [b1, b2, b3] = frame(f, v);
const rho = M.faces.map((_, g) => { const h = key(g), c = [dot(h, a1), dot(h, a2), dot(h, a3)], q = add(add(mul(b1, c[0]), mul(b2, c[1])), mul(b3, c[2])); return M.faces.findIndex((_, x) => { const k = key(x); return Math.abs(k[0] - q[0]) + Math.abs(k[1] - q[1]) + Math.abs(k[2] - q[2]) < 1e-5; }); });
if (rho.every((x) => x >= 0) && new Set(rho).size === rho.length) faceRots.push(rho);
}
return (M.P = { pos, byFace, faceOf, adj, faceRots });
}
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
const squash = (map) => { const e = 0.01, a = map(0, 0), b = map(e, 0), c = map(0, e), A = [(b[0] - a[0]) / e, (b[1] - a[1]) / e], B = [(c[0] - a[0]) / e, (c[1] - a[1]) / e];
const p2 = A[0] * A[0] + A[1] * A[1], q2 = B[0] * B[0] + B[1] * B[1], r = A[0] * B[0] + A[1] * B[1], tr = (p2 + q2) / 2, d = Math.sqrt(Math.max(0, tr * tr - (p2 * q2 - r * r))); return Math.sqrt(Math.max(0, tr - d) / (tr + d)); };
const jac = (map, p) => { const e = 0.01, a = map(p[0], p[1]), b = map(p[0] + e, p[1]), c = map(p[0], p[1] + e); return Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])) / (e * e); };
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
const den = dT[0] * dT[0] + dT[1] * dT[1], zr = (dx * dT[0] + dy * dT[1]) / den, zi = (dy * dT[0] - dx * dT[1]) / den;
const map = (X, Y) => { const px = X - T.c[i][0], py = Y - T.c[i][1]; return [A.x + zr * px - zi * py, A.y + zi * px + zr * py]; };
const sc = score(T, bl, grid, map);
if (sc.cnt >= 3) cands.push(Object.assign(sc, { map }));
}
}
}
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
for (let round = 0; round < 3; round++) {
const pairs = []; best.hit.forEach((h, k) => { if (h >= 0) pairs.push([T.c[k][0], T.c[k][1], bl[h].x, bl[h].y]); });
const map = fitPairs(pairs, round > 0);
if (!map) break;
const sc = score(T, bl, grid, map);
if (sc.cnt < best.cnt) break;
best = Object.assign(sc, { map });
}
const out = T.outline.map((p) => best.map(p[0], p[1])), claimed = new Set(best.hit.filter((h) => h >= 0));
const inside = (x, y) => out.every((a, i) => { const b = out[(i + 1) % out.length]; return (b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0]) >= 0; });
best.stray = bl.filter((b) => !claimed.has(b.id) && inside(b.x, b.y) && b.n > 0.3 * Math.min(...T.a) * jac(best.map, [0, 0])).length;
best.outline = out;
return best;
}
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
function Session(name, opts = {}) {
const M = model(name), K = M.K;
return SC.Session(0, Object.assign({ K, rots: M.T.rots, total: M.total, centre: M.T.centre, minTiles: Math.ceil(K * 0.6), capTiles: K <= 5 ? K : Math.ceil(K * 0.8) }, opts));
}
const feat = (c) => { const s = c[0] + c[1] + c[2] + 15; return [(c[0] + 5) / s, (c[1] + 5) / s, (c[2] + 5) / s, 0.15 * (c[0] + c[1] + c[2]) / 765]; };
const dist2 = (a, b) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2 + (a[3] - b[3]) ** 2;
const hexRGB = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
function resolve(name, sides, o = {}) {
const M = model(name), K = M.K, C = M.total, k = sides.length, sv = M.sv;
if (k !== C) return null;
const F = []; sides.forEach((s) => s.rgb.forEach((c) => F.push(feat(c))));
const ce = M.T.centre;
let means = ce >= 0 ? sides.map((s) => feat(s.rgb[ce])) : [F[0]];
while (means.length < C) { let far = -1, bi = 0; F.forEach((f, i) => { const d = Math.min(...means.map((q) => dist2(f, q))); if (d > far) { far = d; bi = i; } }); means.push(F[bi]); }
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
const rgbMean = means.map((_, g) => { const mine = []; sides.forEach((s, f) => s.rgb.forEach((c, j) => { if (group[f * K + j] === g && !out.has(f * K + j)) mine.push(c); })); if (!mine.length) mine.push([128, 128, 128]); return [0, 1, 2].map((ch) => mine.reduce((a, c) => a + c[ch], 0) / mine.length); });
const nameCost = rgbMean.map((c) => M.colours.map((h) => dist2(feat(c), feat(hexRGB(h)))));
let name2 = SC.hungarian(nameCost);
const namings = [name2];
if (name === 'Megaminx') {
const sw = [];
for (let a = 0; a < C; a++) for (let b = a + 1; b < C; b++) sw.push([nameCost[a][name2[b]] + nameCost[b][name2[a]] - nameCost[a][name2[a]] - nameCost[b][name2[b]], a, b]);
sw.sort((x, y) => x[0] - y[0]).forEach(([, a, b]) => { const n2 = name2.slice(); n2[a] = name2[b]; n2[b] = name2[a]; namings.push(n2); });
}
const label = group.slice();
let sols = [], calls = 0;
const deadline = Date.now() + (o.time || 6000); // a phone should not think for long: past this, what was found counts
const LIMIT = o.limit || (name === 'Megaminx' ? 4 : 64), PP = pieces(M), fixedNames = ce >= 0 && name === 'Megaminx'; // Megaminx centres never move: a side's centre names its colour
const allPerms = (() => { if (fixedNames) return null; const out = [], go = (x, rest) => { if (!rest.length) out.push(x); rest.forEach((v, i) => go(x.concat([v]), rest.filter((_, j) => j !== i))); }; go([], [...Array(C).keys()]); return out; })();
const schemePerms = (() => {
if (fixedNames) return null;
const homeFace = new Map(M.faces.map((f, fi) => [M.st[f.idx[0]].c, fi])), w0 = [...Array(C).keys()].map((g) => homeFace.get(M.colours[name2[g]]));
if (w0.some((f) => f === undefined) || new Set(w0).size !== C) return [];
const seen = new Set(); return PP.faceRots.map((rho) => w0.map((f) => rho[f])).filter((w) => { const k = w.join(); if (seen.has(k)) return false; seen.add(k); return true; });
})();
let perms = schemePerms;
const paintOf = (lab) => lab.map((g) => (g < 0 ? null : M.colours[name2[g]]));
let faceOfSide = null;
const homeFace = fixedNames ? (() => { const solved = sv.fromMoves(''); return new Map(M.faces.map((_, f) => [solved[M.faceMap[f][0][ce]], f])); })() : null;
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
const open = new Set();
const fill = (s, first) => {
const ded = unknown.size ? sv.deduce(s.paint, s.paint.map(Boolean)) : s.paint, out = s.paint.slice();
s.place.forEach(([face, side, r]) => M.faceMap[face][r].forEach((si, j) => { if (out[si] === null) { out[si] = ded[si] || M.colours[name2[label[side * K + j]]]; if (!ded[si] && first) open.add(si); } }));
return out;
};
const filled = sols.map((s, q) => fill(s, q === 0)), st = filled[0];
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
;
(function (root) {
'use strict';
const M = root.CubeModel, D = root.Detect, Sc = root.Scanner;
const SIZE = 480; // the camera picture is read as a square of this size, the same square the learner sees
function Flow(schemeName, size = 3, puz = null) {
const scheme = M.SCHEMES[schemeName] || M.SCHEMES.yellow, SN = root.ScanCube, SP = root.ScanPuz, big = !puz && size !== 3;
const PM = puz ? SP.model(puz) : null, nn = puz ? PM.K : size * size, total = puz ? PM.total : 6, cap = puz ? (PM.K <= 5 ? PM.K : Math.ceil(PM.K * 0.8)) : Math.ceil(nn * 0.78);
const thing = puz ? 'puzzle' : 'cube';
const newSession = () => (puz ? SP.Session(puz) : big ? SN.Session(size) : Sc.Session());
let session = newSession(), pending = null, result = null, misfit = false;
const finish = (r, how) => { result = { st: r.st.slice(), check: r.check.slice(), how, valid: big ? true : M.validate(r.st), stickers: big ? SN.model(size).stickers : null }; return result; };
function afterCapture() {
const n = session.sides.length;
if (puz) { // every side is needed: the hidden stickers of these puzzles cannot be worked out
if (n < total) return null;
const r = SP.resolve(puz, session.sides);
if (r) return finish({ st: r.st, check: r.check }, 'all');
session = newSession(); pending = null; misfit = true; // the colours fit no real puzzle: scan again
return null;
}
if (big) { // 2x2: often decided after five sides; 4x4 and 5x5 need all six (their middle pieces cannot be worked out)
if (n < 6 && !(size === 2 && n === 5)) return null;
const r = SN.resolve(size, session.sides, scheme);
if (size === 2 && n === 6 && r.check.length >= 4) { // a poor fit: perhaps one side was taken twice; five of the six may decide the cube
for (let j = 0; j < 6; j++) { const r5 = SN.resolve(size, session.sides.filter((_, q) => q !== j), scheme); if (r5.st && r5.decided && !r5.check.length) return finish({ st: r5.st, check: [] }, 'five'); }
}
if (r.st && ((r.decided && !r.check.length) || n === 6)) return finish({ st: r.st.map((v) => v || 'U'), check: r.check }, n === 6 ? 'six' : 'five');
pending = { needSixth: true };
return null;
}
if (n === 5) {
const r = Sc.resolve(session.sides, scheme);
if (!r.ask && !r.needSixth && !r.check.length) return finish(r, 'five');
pending = r; // keep scanning for the sixth side, or answer one question about one sticker
return null;
}
if (n >= 6) return finish(Sc.resolve(session.sides, scheme), 'six');
return null;
}
function feed(img) {
if (result) return { status: '', done: result };
const det = puz ? SP.detect(img, puz) : big ? D.detect(img, { n: size }) : D.detect(img);
let sum = 0; for (let i = 0; i < img.data.length; i += 64) sum += img.data[i] + img.data[i + 1] + img.data[i + 2];
const dark = sum / (img.data.length / 64) / 3 < 45;
const out = session.onFrame(det), n = session.sides.length, last = pending || (puz && n === total - 1) ? 'Nearly done. Show the last side' : 'Show a side you have not scanned yet';
let status = '', hint = '';
if (n >= 2) misfit = false; // the note stays until a second side is in: the side still in view is often taken again at once
if (misfit) status = 'The colours did not fit together. Scan every side again, in even light';
else if (out.state === 'searching') status = n ? last : 'Hold any side of the ' + thing + ' to the camera';
else if (out.state === 'steady') status = out.progress ? 'Hold still' : 'Hold the side a little closer and straighter';
else if (out.state === 'duplicate') status = 'You scanned this side already. Show another side';
else status = pending || (puz && n === total - 1) ? last : 'Side scanned. Turn the ' + thing + ' to another side';
if (dark) hint = 'It is quite dark. More light helps.';
else if (det && det.found < cap && det.info.some((s) => s.glare > 0.3)) hint = 'A bright reflection is on the ' + thing + '. Tilt it a little.';
else if (!det && !n) hint = 'Show the whole side, filling about a third of the picture.';
let done = null;
if (out.captured) { done = afterCapture(); if (misfit) status = 'The colours did not fit together. Scan every side again, in even light'; }
return { det, out, status, hint, captured: !!out.captured, done, ask: pending && pending.ask };
}
function answer(letter) {
if (!pending || !pending.ask) return null;
const st = pending.ask.cands.find((c) => c[pending.ask.tile] === letter);
return st ? finish(Object.assign({}, pending, { st }), 'answer') : null;
}
function undo() { session.undo(); pending = null; result = null; }
return { feed, answer, undo, total, cap, model: PM, get sides() { return session.sides; }, get pending() { return pending; }, get result() { return result; } };
}
function open(ctx) {
const size = ctx.n || 3, flow = Flow(ctx.scheme, size, ctx.puz), PM = flow.model, nn = PM ? PM.K : size * size, total = flow.total, mk = (tag, cls, text, parent) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; if (parent) parent.appendChild(e); return e; };
const stat = mk('p', 'scanstat', '', ctx.box), frame = mk('div', 'scanbox', '', ctx.box);
const video = mk('video', '', '', frame), over = mk('canvas', '', '', frame), hint = mk('small', 'scanhint', '', ctx.box);
const row = mk('div', 'scanrow', '', ctx.box), done = mk('div', 'scandone', '', row), count = mk('span', 'scancount', '', row);
const ask = mk('div', 'scanask', '', ctx.box), seg = mk('div', 'seg scanbtns', '', ctx.box);
mk('small', 'scannote', 'Use even light without glare. The pictures stay on your device; nothing is sent anywhere.', ctx.box);
video.playsInline = true; video.muted = true; video.autoplay = true; video.setAttribute('playsinline', '');
over.width = over.height = SIZE;
const grab = document.createElement('canvas'); grab.width = grab.height = SIZE;
const gctx = grab.getContext('2d', { willReadFrequently: true }), octx = over.getContext('2d');
if (PM) for (let i = 0; i < total; i++) { // little pictures of the captured sides in the shape of a side
const s = mk('span', 'scanwait scanpz', '', done), c = mk('canvas', '', '', s), px = total > 6 ? 22 : 27;
c.width = c.height = px * 2; c.style.width = c.style.height = px + 'px';
}
else for (let i = 0; i < 6; i++) { // little pictures of the captured sides, always 27 px wide
const s = mk('span', 'scanwait', '', done), px = Math.floor(27 / size) - 1;
s.style.gridTemplateColumns = 'repeat(' + size + ', ' + px + 'px)';
for (let j = 0; j < nn; j++) { const b = mk('b', '', '', s); b.style.width = b.style.height = px + 'px'; }
}
const icon = (path) => '<svg viewBox="0 0 24 24" aria-hidden="true">' + path + '</svg>';
const btn = (text, path, fn) => { const b = mk('button', 'btn', '', seg); b.innerHTML = icon(path); mk('span', '', text, b); b.onclick = fn; return b; };
const undo = btn('Undo last side', '<path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/>', () => { flow.undo(); paint(); setStat('Show a side you have not scanned yet', ''); });
btn('Enter the colours by hand', '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="m13.5 6.5 4 4"/>', () => { stop(); ctx.byHand(); });
btn('Scan with the grid instead', '<path d="M4 4h16v16H4zM9.3 4v16M14.7 4v16M4 9.3h16M4 14.7h16"/>', () => { stop(); ctx.grid(); });
let running = true, flash = 0, lastStat = '', lastHint = '';
function setStat(s, h) { if (s !== lastStat) { stat.textContent = s; lastStat = s; } if (h !== lastHint) { hint.textContent = h; lastHint = h; } }
function thumb(c, side) { // a side of the puzzle, drawn from its layout with the colours seen
const g = c.getContext('2d'), W = c.width, T0 = PM.T, an = PM.m === 4 ? -Math.PI / 4 : -Math.PI / 2, ca = Math.cos(an), sa = Math.sin(an); // upright: a corner on top, or a square's edge at the bottom
const tu = (p) => [p[0] * ca - p[1] * sa, p[0] * sa + p[1] * ca], T = { outline: T0.outline.map(tu), polys: T0.polys.map((q) => q.map(tu)) }, xs = T.outline.map((p) => p[0]), ys = T.outline.map((p) => p[1]);
const k = W * 0.92 / Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)), ox = W / 2 - k * (Math.max(...xs) + Math.min(...xs)) / 2, oy = W / 2 - k * (Math.max(...ys) + Math.min(...ys)) / 2;
const path = (q, sh) => { const m = q.reduce((a, p) => [a[0] + p[0] / q.length, a[1] + p[1] / q.length], [0, 0]); g.beginPath(); q.forEach((p, i) => { const x = ox + k * (m[0] + (p[0] - m[0]) * sh), y = oy + k * (m[1] + (p[1] - m[1]) * sh); if (i) g.lineTo(x, y); else g.moveTo(x, y); }); g.closePath(); };
g.clearRect(0, 0, W, W);
if (!side) { path(T.outline, 1); g.lineWidth = 2; g.strokeStyle = getComputedStyle(c).getPropertyValue('--edge') || '#888'; g.stroke(); return; }
path(T.outline, 1); g.fillStyle = '#14161a'; g.fill();
T.polys.forEach((q, j) => { path(q, 0.8); g.fillStyle = 'rgb(' + side.rgb[j].map(Math.round).join(',') + ')'; g.fill(); });
}
function paint() {
const sides = flow.sides;
[...done.children].forEach((s, i) => {
const side = sides[i];
if (PM) { s.className = 'scanpz'; thumb(s.firstChild, side); return; }
s.className = side ? '' : 'scanwait';
[...s.children].forEach((b, j) => { b.style.background = side ? 'rgb(' + side.rgb[j].map(Math.round).join(',') + ')' : ''; });
});
count.textContent = sides.length + ' of ' + total + ' sides scanned';
undo.disabled = !sides.length;
paintAsk();
}
function paintAsk() {
const p = flow.pending, a = p && p.ask;
ask.textContent = '';
ask.style.display = a ? '' : 'none';
if (!a) return;
const up = { U: 'B', D: 'F' }[a.side] || 'U'; // the same way up as the side is drawn (CubeModel.GRID)
mk('b', '', 'Or answer one question instead of showing the last side', ask);
const inner = mk('div', 'scanq', '', ask), face = mk('div', 'scanface', '', inner);
M.GRID[a.side].forEach((loc) => {
const t = mk('b', '', '', face), same = a.cands.every((c) => c[loc] === a.cands[0][loc]);
if (loc === a.tile) t.className = 'scanmark';
else if (same) t.style.background = ctx.hex(a.cands[0][loc]);
});
mk('p', '', 'Turn the cube so that the ' + ctx.name(a.side) + ' centre faces you and the ' + ctx.name(up) + ' centre is on top. What colour is the sticker with the ring?', inner);
const chips = mk('div', 'seg scanchips', '', ask);
setTimeout(() => { if (ask.isConnected && ask.scrollIntoView) ask.scrollIntoView({ block: 'nearest' }); }, 0); // on a phone the question would sit below the screen
for (const l of a.choices) {
const b = mk('button', 'btn', '', chips), sw = mk('i', '', '', b);
sw.style.background = ctx.hex(l); mk('span', '', ctx.name(l), b);
b.onclick = () => { const r = flow.answer(l); if (r) end(r); };
}
}
function drawOver(f) {
octx.clearRect(0, 0, SIZE, SIZE);
const det = f && f.det, now = Date.now();
if (!det) return;
const good = det.found >= flow.cap, cap = now < flash;
octx.lineJoin = 'round';
octx.lineWidth = 4; octx.strokeStyle = cap ? '#4CC38A' : good ? '#ffffff' : 'rgba(255,255,255,.45)';
octx.beginPath(); det.quad.forEach(([x, y], i) => (i ? octx.lineTo(x, y) : octx.moveTo(x, y))); octx.closePath(); octx.stroke();
det.cells.forEach(([x, y], j) => { octx.beginPath(); octx.arc(x, y, 7, 0, 7); octx.fillStyle = 'rgb(' + det.colours[j].map(Math.round).join(',') + ')'; octx.fill(); octx.lineWidth = 2; octx.strokeStyle = 'rgba(11,16,32,.85)'; octx.stroke(); });
if (f.out && f.out.state === 'steady' && f.out.progress) { // a ring round the centre that closes while the side is held still
const c = [0, 1].map((q) => det.cells.reduce((a, p) => a + p[q], 0) / det.cells.length); octx.beginPath(); octx.arc(c[0], c[1], 20, -Math.PI / 2, -Math.PI / 2 + 2 * Math.PI * f.out.progress);
octx.lineWidth = 5; octx.strokeStyle = '#6BA4FF'; octx.stroke();
}
}
function step(img) { // one picture, from the camera or from a test
if (!running) return null;
const f = flow.feed(img);
if (f.captured) { flash = Date.now() + 500; if (navigator.vibrate) navigator.vibrate(40); paint(); }
drawOver(f);
if (f.done) { end(f.done); return f; }
setStat(f.status, f.hint);
return f;
}
function end(r) { stop(); ctx.done(r.st, r.check, r.how, r.stickers); }
let stream = null;
function stop() { running = false; if (stream) { stream.getTracks().forEach((t) => t.stop()); stream = null; } }
function tick() {
if (!running) return;
if (!ctx.alive()) { stop(); return; }
const vw = video.videoWidth, vh = video.videoHeight;
if (vw && vh && !video.paused) {
const s = Math.min(vw, vh);
gctx.drawImage(video, (vw - s) / 2, (vh - s) / 2, s, s, 0, 0, SIZE, SIZE);
step(gctx.getImageData(0, 0, SIZE, SIZE));
}
setTimeout(() => (video.requestVideoFrameCallback ? video.requestVideoFrameCallback(tick) : requestAnimationFrame(tick)), 60); // about 10 pictures a second
}
paint();
setStat('Hold any side of the ' + (PM ? 'puzzle' : 'cube') + ' to the camera', '');
const noCamera = () => { // only the two ways out are left
setStat('The camera cannot be used here (no permission, or no camera).', 'Enter the colours by hand, or use photos with the grid scan.');
frame.style.display = row.style.display = undo.style.display = 'none';
};
if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) noCamera();
else navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment', width: { ideal: 1280 }, height: { ideal: 720 } }, audio: false }).then((s) => {
if (!running || !ctx.alive()) { s.getTracks().forEach((t) => t.stop()); return; } // closed in the meantime
stream = s; ctx.setStream(s); video.srcObject = s;
const go = video.play(); if (go && go.catch) go.catch(() => {});
tick();
}).catch(() => { if (running) noCamera(); });
return { feed: step, flow, stop };
}
root.ScanLive = { Flow, open, SIZE };
})(typeof window !== "undefined" ? window : globalThis);
;