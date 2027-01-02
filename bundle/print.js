// Made by tools/build.mjs from 4 files. Do not edit: change the files themselves and run the build.
(function (root) {
'use strict';
const FACE_OF_DIR = ['R', 'L', 'U', 'D', 'F', 'B']; // index = axis*2 + (negative ? 1 : 0)
const DIRS = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
const QPOS = [
[1, 0, 0, 0, 0, -1, 0, 1, 0],
[0, 0, 1, 0, 1, 0, -1, 0, 0],
[0, -1, 0, 1, 0, 0, 0, 0, 1],
];
const transpose = (m) => [m[0], m[3], m[6], m[1], m[4], m[7], m[2], m[5], m[8]];
const QNEG = QPOS.map(transpose);
const mulMV = (m, v) => [
m[0] * v[0] + m[1] * v[1] + m[2] * v[2],
m[3] * v[0] + m[4] * v[1] + m[5] * v[2],
m[6] * v[0] + m[7] * v[1] + m[8] * v[2],
];
const mulMM = (a, b) => {
const r = new Array(9);
for (let i = 0; i < 3; i++)
for (let j = 0; j < 3; j++)
r[i * 3 + j] = a[i * 3] * b[j] + a[i * 3 + 1] * b[3 + j] + a[i * 3 + 2] * b[6 + j];
return r;
};
const ALL = [-1, 0, 1];
const MOVES = {
R: [0, [1], -1], L: [0, [-1], 1], M: [0, [0], 1], r: [0, [1, 0], -1], l: [0, [-1, 0], 1], x: [0, ALL, -1],
U: [1, [1], -1], D: [1, [-1], 1], E: [1, [0], 1], u: [1, [1, 0], -1], d: [1, [-1, 0], 1], y: [1, ALL, -1],
F: [2, [1], -1], B: [2, [-1], 1], S: [2, [0], -1], f: [2, [1, 0], -1], b: [2, [-1, 0], 1], z: [2, ALL, -1],
};
const FACES = { R: [0, 1, -1], L: [0, -1, 1], U: [1, 1, -1], D: [1, -1, 1], F: [2, 1, -1], B: [2, -1, 1] };
function parseAlgN(str, n) {
const out = [], e = (n - 1) / 2, all = [];
for (let v = -e; v <= e; v++) all.push(v);
const tokens = str.replace(/[()\[\],]/g, ' ').replace(/[’`]/g, "'").split(/\s+/).filter(Boolean);
for (const t of tokens) {
const mid = /^([MES])(\d?)('?)$/.exec(t);
if (mid) { // the inner layers: M turns like L, E like D, S like F. On a 4x4 that is both inner layers, on an odd cube the middle one.
const f = FACES[{ M: 'L', E: 'D', S: 'F' }[mid[1]]], lay = n % 2 ? [0] : [-0.5, 0.5];
out.push({ text: t, axis: f[0], layers: lay, q: f[2] * (mid[2] ? parseInt(mid[2], 10) : 1) * (mid[3] ? -1 : 1) }); continue;
}
const m = /^([2-9]?)([RLUDFBrludfbxyz])(w?)(\d?)('?)$/.exec(t);
if (!m) throw new Error('Unknown move: ' + t);
const count = (m[4] ? parseInt(m[4], 10) : 1) * (m[5] ? -1 : 1);
if ('xyz'.includes(m[2])) { out.push({ text: t, axis: 'xyz'.indexOf(m[2]), layers: all, q: -count }); continue; }
const wide = !!m[3] || m[2] !== m[2].toUpperCase(), f = FACES[m[2].toUpperCase()];
if ((wide || m[1]) && n < 4) throw new Error('Unknown move: ' + t);
const k = m[1] ? parseInt(m[1], 10) : 0; // 3Rw = the three outer layers, 2R = only the second layer
if (k > n - 1) throw new Error('Unknown move: ' + t);
const layers = wide ? Array.from({ length: k || 2 }, (_, i) => f[1] * (e - i)) : k ? [f[1] * (e - k + 1)] : [f[1] * e];
out.push({ text: t, axis: f[0], layers, q: f[2] * count });
}
return out;
}
function parseAlg(str, size) {
if (size && size !== 3) return parseAlgN(str, size);
const out = [];
const tokens = str.replace(/[()\[\],]/g, ' ').replace(/[’`]/g, "'").split(/\s+/).filter(Boolean);
for (const t of tokens) {
const m = /^([RLUDFBMESrludfbxyz])(w?)(\d?)('?)$/.exec(t);
if (!m) throw new Error('Unknown move: ' + t);
let face = m[1];
if (m[2]) face = face.toLowerCase();
const def = MOVES[face];
const count = m[3] ? parseInt(m[3], 10) : 1;
const q = def[2] * count * (m[4] ? -1 : 1);
out.push({ text: t, axis: def[0], layers: def[1], q });
}
return out;
}
const invertMove = (mv) => ({ text: mv.text, axis: mv.axis, layers: mv.layers, q: -mv.q });
const invertMoves = (moves) => moves.slice().reverse().map(invertMove);
function solved(size) {
const cubies = [], n = size || 3, e = (n - 1) / 2, all = [];
for (let v = -e; v <= e; v++) all.push(v);
for (const x of all) for (const y of all) for (const z of all) {
if (Math.abs(x) < e && Math.abs(y) < e && Math.abs(z) < e) continue; // inside the cube
cubies.push({ home: [x, y, z], pos: [x, y, z], rot: [1, 0, 0, 0, 1, 0, 0, 0, 1], e });
}
return cubies;
}
const clone = (cubies) => cubies.map((c) => ({ home: c.home, pos: c.pos.slice(), rot: c.rot.slice(), e: c.e }));
const inner = (c) => (Math.abs(c.home[0]) < c.e) + (Math.abs(c.home[1]) < c.e) + (Math.abs(c.home[2]) < c.e); // 2 = centre, 1 = edge, 0 = corner
function applyMove(cubies, mv) {
const n = ((mv.q % 4) + 4) % 4;
if (!n) return;
for (const c of cubies) {
if (mv.layers.indexOf(c.pos[mv.axis]) < 0) continue;
for (let i = 0; i < n; i++) {
c.pos = mulMV(QPOS[mv.axis], c.pos);
c.rot = mulMM(QPOS[mv.axis], c.rot);
}
}
}
const applyMoves = (cubies, moves) => { for (const m of moves) applyMove(cubies, m); };
function homeDirIndex(c, d) {
const h = mulMV(transpose(c.rot), DIRS[d]);
const axis = h[0] ? 0 : h[1] ? 1 : 2;
if (c.home[axis] !== h[axis] * c.e) return -1;
return axis * 2 + (h[axis] < 0 ? 1 : 0);
}
const ONLY = new Map(), FACEAX = { R: [0, 1], L: [0, -1], U: [1, 1], D: [1, -1], F: [2, 1], B: [2, -1] };
function onlyTest(mask) {
if (ONLY.has(mask)) return ONLY.get(mask);
const tests = mask.slice(5).trim().split(/\s+/).map((t) => {
const kind = t[0], faces = t.slice(1).split('').map((f) => FACEAX[f]), want = { c: 2, e: 1, k: 0 }[kind];
return (c) => inner(c) === want && faces.every(([a, s]) => c.home[a] === s * c.e);
});
const f = (c) => tests.some((t) => t(c));
ONLY.set(mask, f);
return f;
}
function stickerShown(c, hd, mask) {
if (c.hidden) return false;
if (typeof mask === 'string' && mask.startsWith('only:')) return onlyTest(mask)(c);
if (mask === 'cross') {
const zeros = (c.home[0] === 0) + (c.home[1] === 0) + (c.home[2] === 0);
return zeros === 2 || (zeros === 1 && c.home[1] === -1);
}
if (mask === 'cmll') { // Roux: the two side blocks and all corners; the middle strip and the top edges are grey
const zeros = (c.home[0] === 0) + (c.home[1] === 0) + (c.home[2] === 0);
return zeros === 0 || (c.home[0] !== 0 && !(zeros === 1 && c.home[1] === c.e));
}
if (mask === 'layer1') return c.home[1] === -c.e || inner(c) === 2; // centres + the whole bottom layer
if (mask === 'centres') return inner(c) === 2;
if (mask === 'reduced') return inner(c) >= 1; // centres and edges, corners grey
if (mask === 'eoll' && c.home[1] === c.e) return inner(c) === 2 || (inner(c) === 1 && hd === 2);
if (mask === 'cll' && c.home[1] === c.e) return inner(c) !== 1 || hd === 2;
if (mask === 'cmllo') {
if (c.home[1] === c.e && inner(c) === 0) return hd === 2;
const zeros = (c.home[0] === 0) + (c.home[1] === 0) + (c.home[2] === 0);
return zeros === 0 || (c.home[0] !== 0 && !(zeros === 1 && c.home[1] === c.e));
}
if (mask === 'els' && ((c.home[0] === c.e && c.home[1] === -c.e && c.home[2] === c.e) || (c.home[1] === c.e && inner(c) === 0))) return false;
if (mask === 'full' || c.home[1] !== c.e) return true;
if (mask === 'f2l') return inner(c) === 2; // the top centre (on a 4x4: its 4 pieces)
if (mask === 'llcross') return inner(c) === 2 || (inner(c) === 1 && hd === 2); // beginner yellow cross: the centre and the yellow of the top edges, top corners grey
if (mask === 'lledges') return inner(c) >= 1; // beginner cross colours: top edges in full colour, top corners grey
return hd === 2;
}
const faceletOf = (...a) => facelet(...a);
function facelet(cubies, pos, d, mask) {
for (const c of cubies) {
if (c.pos[0] !== pos[0] || c.pos[1] !== pos[1] || c.pos[2] !== pos[2]) continue;
const hd = homeDirIndex(c, d);
if (hd < 0) return null;
return stickerShown(c, hd, mask || 'full') ? FACE_OF_DIR[hd] : '-';
}
return null;
}
const isSolvedOriented = (cubies) => cubies.every((c) => c.pos.every((v, i) => v === c.home[i]) &&
((Math.abs(c.home[0]) + Math.abs(c.home[1]) + Math.abs(c.home[2]) === 1) || c.rot.every((v, i) => v === (i % 4 === 0 ? 1 : 0))));
function looksSolved(cubies) {
const seen = {};
for (const c of cubies) for (let d = 0; d < 6; d++) {
const hd = homeDirIndex(c, d);
if (hd < 0) continue;
if (seen[d] === undefined) seen[d] = hd; else if (seen[d] !== hd) return false;
}
return true;
}
function normalize(cubies) {
const e = cubies[0].e, n = 2 * e + 1;
const centresHome = e === 0.5
? () => cubies.some((c) => c.home.every((v) => v === -e) && c.pos.every((v) => v === -e) && c.rot.every((v, i) => v === (i % 4 === 0 ? 1 : 0))) // 2x2: no centres, one corner is the anchor
: () => cubies.every((c) => inner(c) !== 2 || c.home.every((v, i) => Math.abs(v) < e || c.pos[i] === v));
const X = parseAlg('x', n)[0], Y = parseAlg('y', n)[0], Z = parseAlg('z', n)[0];
const seqs = [[], [X], [X, X], [X, X, X], [Z], [Z, Z, Z]];
for (const s of seqs) {
for (let k = 0; k < 4; k++) {
const trial = clone(cubies);
applyMoves(trial, s);
for (let i = 0; i < k; i++) applyMove(trial, Y);
const save = cubies.slice();
cubies.splice(0, cubies.length, ...trial);
if (centresHome()) return cubies;
cubies.splice(0, cubies.length, ...save);
}
}
return cubies;
}
function startState(moves, size) {
const n = size || 3, e = (n - 1) / 2, back = invertMoves(moves);
if (moves.pre) { const c = solved(n); applyMoves(c, moves.pre); applyMoves(c, back); return c; } // a case that does not end on a solved cube
const blocks = (cubies) => cubies.every((c) => inner(c) !== 0 || c.home[1] !== -e || (c.pos.every((v, i) => v === c.home[i]) && c.rot.every((v, i) => v === (i % 4 === 0 ? 1 : 0))));
const home = moves.anchor === 'blocks' ? blocks : (cubies) => (e === 0.5
? cubies.some((c) => c.home.every((v) => v === -e) && c.pos.every((v) => v === -e) && c.rot.every((v, i) => v === (i % 4 === 0 ? 1 : 0)))
: cubies.every((c) => inner(c) !== 2 || c.home.every((v, i) => Math.abs(v) < e || c.pos[i] === v)));
const X = parseAlg('x', n)[0], Y = parseAlg('y', n)[0], Z = parseAlg('z', n)[0];
for (const s of [[], [X], [X, X], [X, X, X], [Z], [Z, Z, Z]]) for (let k = 0; k < 4; k++) {
const c = solved(n);
applyMoves(c, s);
for (let i = 0; i < k; i++) applyMove(c, Y);
applyMoves(c, back);
if (home(c)) return c;
}
const c = solved(n);
applyMoves(c, back);
return normalize(c);
}
function movingPieces(start, moves, mask) {
mask = mask || 'full';
const end = clone(start);
applyMoves(end, moves);
const slots = (c) => { const out = []; for (let d = 0; d < 6; d++) { const hd = homeDirIndex(c, d); if (hd >= 0) out.push({ d, hd }); } return out; };
const key = (p, d) => p[0] + ',' + p[1] + ',' + p[2] + '|' + d;
const picture = (cubies, m) => {
const pic = new Map();
for (const c of cubies) for (const s of slots(c)) pic.set(key(c.pos, s.d), stickerShown(c, s.hd, m) ? FACE_OF_DIR[s.hd] : '-');
return pic;
};
const full0 = picture(start, 'full');
let best = end, bestDiff = Infinity;
for (const R of ROTS) {
const turned = end.map((c) => ({ home: c.home, pos: mulMV(R, c.pos).map((v) => v + 0), rot: mulMM(R, c.rot).map((v) => v + 0), e: c.e }));
let diff = 0;
for (const [k, v] of picture(turned, 'full')) if (full0.get(k) !== v) diff++;
if (diff < bestDiff) { bestDiff = diff; best = turned; }
if (!diff) break;
}
const p0 = picture(start, mask), p1 = picture(best, mask), out = [];
start.forEach((c, i) => {
const t = best[i];
if (eq(c.pos, t.pos) && c.rot.every((v, j) => v === t.rot[j])) return;
const a = slots(c), b = slots(t);
if (!a.some((s) => stickerShown(c, s.hd, mask))) return; // a grey piece
const changed = a.some((s) => p0.get(key(c.pos, s.d)) !== p1.get(key(c.pos, s.d))) || b.some((s) => p0.get(key(t.pos, s.d)) !== p1.get(key(t.pos, s.d)));
if (!changed) return;
out.push({
kind: inner(c), home: c.home, from: c.pos.map((v) => v + 0), to: t.pos.slice(),
st: a.map((s) => ({ from: { pos: c.pos.map((v) => v + 0), d: s.d }, to: { pos: t.pos.slice(), d: b.find((x) => x.hd === s.hd).d }, shown: stickerShown(c, s.hd, mask), face: FACE_OF_DIR[s.hd] })),
});
});
return out;
}
const SCHEMES = {
yellow: { U: '#ffd500', D: '#f4f4f4', F: '#1565d8', B: '#1faa4b', R: '#d92b2b', L: '#ff8a1c' },
white: { U: '#f4f4f4', D: '#ffd500', F: '#1faa4b', B: '#1565d8', R: '#d92b2b', L: '#ff8a1c' },
};
const GREY = '#454C5C';
const LETTER = { '#ffd500': 'Y', '#f4f4f4': 'W', '#1565d8': 'B', '#1faa4b': 'G', '#d92b2b': 'R', '#ff8a1c': 'O' }; // for people who cannot tell the colours apart
const BODY = '#0B1020';
const FACE_CORNERS = DIRS.map((d) => {
const axis = d[0] ? 0 : d[1] ? 1 : 2;
const s = d[axis];
const u = [0, 0, 0], v = [0, 0, 0];
u[(axis + 1) % 3] = 1;
v[(axis + 2) % 3] = s;
return { d, u, v };
});
/**
* Draw the cube.
* opts: { yaw, pitch, scheme, mask, anim: {axis, layers, angle} | null, zoom }
*/
function roundPath(ctx, p) {
ctx.beginPath();
if (!ctx.quadraticCurveTo) { p.forEach((q, i) => (i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1]))); ctx.closePath(); return; } // the print sheet draws with plain lines
for (let i = 0; i < 4; i++) {
const at = p[i], a = p[(i + 3) % 4], b = p[(i + 1) % 4], k = 0.17;
const x1 = at[0] + (a[0] - at[0]) * k, y1 = at[1] + (a[1] - at[1]) * k, x2 = at[0] + (b[0] - at[0]) * k, y2 = at[1] + (b[1] - at[1]) * k;
if (i) ctx.lineTo(x1, y1); else ctx.moveTo(x1, y1);
ctx.quadraticCurveTo(at[0], at[1], x2, y2);
}
ctx.closePath();
}
function draw3D(ctx, w, h, cubies, opts) {
const yaw = opts.yaw, pitch = opts.pitch;
const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
const dist = 11;
const focal = Math.min(w, h) * 1.75 * (opts.zoom || 1);
const colors = SCHEMES[opts.scheme || 'yellow'];
const mask = opts.mask || 'full';
const anim = opts.anim;
const sc = 3 / (2 * cubies[0].e + 1); // every size is drawn as big as a 3x3
const view = (q) => {
const p = [q[0] * sc, q[1] * sc, q[2] * sc];
const x1 = p[0] * cy + p[2] * sy, z1 = -p[0] * sy + p[2] * cy;
const y2 = p[1] * cp - z1 * sp, z2 = p[1] * sp + z1 * cp;
return [x1, y2, z2];
};
const project = (p) => {
const k = focal / (dist - p[2]);
return [w / 2 + p[0] * k, h / 2 - p[1] * k];
};
const cam = [-dist * cp * sy / sc, dist * sp / sc, dist * cp * cy / sc];
let ca = 1, sa = 0, ax = 0;
if (anim) { ca = Math.cos(anim.angle); sa = Math.sin(anim.angle); ax = anim.axis; }
const a1 = (ax + 1) % 3, a2 = (ax + 2) % 3;
const spin = (p) => {
const r = p.slice();
r[a1] = p[a1] * ca - p[a2] * sa;
r[a2] = p[a1] * sa + p[a2] * ca;
return r;
};
const items = cubies.map((c) => {
const moving = !!anim && anim.layers.indexOf(c.pos[ax]) >= 0;
const centre = moving ? spin(c.pos) : c.pos;
const dx = centre[0] - cam[0], dy = centre[1] - cam[1], dz = centre[2] - cam[2];
return { c, moving, slab: Math.abs(c.pos[ax] - cam[ax]), depth: dx * dx + dy * dy + dz * dz };
});
items.sort((p, q) => (q.slab - p.slab) || (q.depth - p.depth));
ctx.lineJoin = 'round';
for (const it of items) {
const c = it.c;
for (let d = 0; d < 6; d++) {
const f = FACE_CORNERS[d];
let n = f.d, u = f.u, v = f.v, centre = c.pos;
if (it.moving) { n = spin(n); u = spin(u); v = spin(v); centre = spin(centre); }
const fc = [centre[0] + n[0] * 0.5, centre[1] + n[1] * 0.5, centre[2] + n[2] * 0.5];
const facing = n[0] * (cam[0] - fc[0]) + n[1] * (cam[1] - fc[1]) + n[2] * (cam[2] - fc[2]);
if (facing <= 0) continue;
const quad = (half) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) =>
project(view([
fc[0] + (u[0] * a + v[0] * b) * half,
fc[1] + (u[1] * a + v[1] * b) * half,
fc[2] + (u[2] * a + v[2] * b) * half,
])));
const path = (pts) => {
ctx.beginPath();
ctx.moveTo(pts[0][0], pts[0][1]);
for (let i = 1; i < 4; i++) ctx.lineTo(pts[i][0], pts[i][1]);
ctx.closePath();
};
path(quad(0.5));
ctx.fillStyle = BODY;
ctx.strokeStyle = BODY;
ctx.lineWidth = 1;
ctx.fill();
ctx.stroke();
const hd = homeDirIndex(c, d);
if (hd < 0) continue;
if (opts.hits && !anim) opts.hits.push({ pts: quad(0.5), pos: c.pos.slice(), d });
if (opts.quads) opts.quads.push({ c, d, hd, at: quad }); // step clips (clip.js): where every tile is on screen, also while a layer turns
const dim = opts.lit && opts.lit.layers.indexOf(c.pos[opts.lit.axis]) < 0; // a turn picture: only the layer that turns keeps its colours
const col = opts.paint ? opts.paint(c.pos, d) || GREY : !dim && stickerShown(c, hd, mask) ? colors[FACE_OF_DIR[hd]] : GREY;
const pts = quad(0.44);
roundPath(ctx, pts);
ctx.fillStyle = col;
ctx.fill();
if (opts.glow && opts.glow(c, hd)) { // the parts a lesson teaches
ctx.save();
ctx.shadowColor = '#FFD14A';
ctx.shadowBlur = Math.max(4, focal / dist * 0.5 * sc);
ctx.strokeStyle = '#FFD14A';
ctx.lineWidth = Math.max(1.5, focal / dist * 0.07 * sc);
ctx.stroke();
ctx.restore();
}
if (opts.ring && opts.ring(c.pos, d)) { // a sticker to check (camera scan): a white ring with a dark edge, seen on every colour
const u = focal / dist * sc;
path(quad(0.47)); ctx.strokeStyle = '#ffffff'; ctx.lineWidth = Math.max(2, u * 0.09); ctx.stroke();
path(quad(0.36)); ctx.strokeStyle = BODY; ctx.lineWidth = Math.max(1, u * 0.035); ctx.stroke();
}
if (opts.letters && LETTER[col]) {
ctx.font = '700 ' + Math.round(focal / dist * 0.42 * sc) + 'px sans-serif';
ctx.textAlign = 'center';
ctx.textBaseline = 'middle';
ctx.fillStyle = col === '#1565d8' || col === '#d92b2b' ? '#fff' : '#000';
ctx.fillText(LETTER[col], (pts[0][0] + pts[1][0] + pts[2][0] + pts[3][0]) / 4, (pts[0][1] + pts[1][1] + pts[2][1] + pts[3][1]) / 4);
}
}
}
if (opts.quads) opts.quads.project = (p) => project(view(p));
if (opts.turn) drawTurnArrow(ctx, turnArrow(opts.turn, cubies[0].e, cam), (p) => project(view(p)), focal / dist * sc);
if (opts.fingers) drawFingers(ctx, opts.fingers, cubies[0].e, cam, (p) => project(view(p)), focal / dist * sc);
if (opts.marks && opts.marks.alpha > 0.01) drawMarks(ctx, opts.marks, {
unit: focal / dist * sc, cam, project, view, cubies,
spin: (pos) => (anim && anim.layers.indexOf(pos[ax]) >= 0 ? spin : null),
});
}
function camAt(yaw, pitch, e) {
const sc = 3 / (2 * e + 1), dist = 11;
return [-dist * Math.cos(pitch) * Math.sin(yaw) / sc, dist * Math.sin(pitch) / sc, dist * Math.cos(pitch) * Math.cos(yaw) / sc];
}
function turnArrow(mv, e, cam) {
const a = mv.axis, a1 = (a + 1) % 3, a2 = (a + 2) % 3, L = mv.layers.reduce((x, y) => x + y, 0) / mv.layers.length;
const H = e + 0.5 + 0.2, sgn = mv.q > 0 ? 1 : -1, half = Math.abs(mv.q) % 4 === 2;
const seen = [cam[a1] > e + 0.5, cam[a2] > e + 0.5, cam[a1] < -(e + 0.5), cam[a2] < -(e + 0.5)]; // ring sides at 0, 90, 180, 270 degrees
let mid = null;
for (let k = 0; k < 4; k++) if (seen[k] && seen[(k + 1) % 4]) mid = (45 + 90 * k) * Math.PI / 180; // the edge between two seen sides
if (mid === null) { const k = Math.max(0, seen.indexOf(true)); mid = 90 * k * Math.PI / 180; }
const span = (half ? 84 : 50) * Math.PI / 180, pts = [];
for (let i = 0; i <= 40; i++) {
const phi = mid + sgn * span * (2 * i / 40 - 1), c = Math.cos(phi), s = Math.sin(phi);
const r = H / Math.pow(Math.pow(Math.abs(c), 8) + Math.pow(Math.abs(s), 8), 1 / 8); // a square with round corners
const p = [0, 0, 0]; p[a] = L; p[a1] = r * c; p[a2] = r * s;
pts.push(p);
}
pts.half = half;
return pts;
}
function drawTurnArrow(ctx, pts, toScreen, unit) {
const sp = pts.map(toScreen), n = sp.length, head = unit * 0.85, wide = unit * 0.62;
const dirAt = (i) => { const a = sp[i], b = sp[Math.max(0, i - 3)], dx = a[0] - b[0], dy = a[1] - b[1], l = Math.hypot(dx, dy) || 1; return [dx / l, dy / l]; };
const tips = [n - 1].concat(pts.half ? [Math.round((n - 1) / 2) + 2] : []);
const [ux, uy] = dirAt(n - 1), base = [sp[n - 1][0] - ux * head, sp[n - 1][1] - uy * head];
const line = () => { ctx.beginPath(); ctx.moveTo(sp[0][0], sp[0][1]); for (let i = 1; i < n - 3; i++) ctx.lineTo(sp[i][0], sp[i][1]); ctx.lineTo(base[0], base[1]); };
const tip = (i) => {
const [vx, vy] = dirAt(i), e = sp[i], b = [e[0] - vx * head, e[1] - vy * head];
ctx.beginPath(); ctx.moveTo(e[0] + vx * unit * 0.12, e[1] + vy * unit * 0.12); ctx.lineTo(b[0] - vy * wide, b[1] + vx * wide); ctx.lineTo(b[0] + vy * wide, b[1] - vx * wide); ctx.closePath();
};
ctx.save();
ctx.lineCap = 'round'; ctx.lineJoin = 'round';
line(); ctx.strokeStyle = CASING; ctx.lineWidth = Math.max(3, unit * 0.42); ctx.stroke();
for (const i of tips) { tip(i); ctx.fillStyle = CASING; ctx.strokeStyle = CASING; ctx.lineWidth = Math.max(2, unit * 0.26); ctx.fill(); ctx.stroke(); }
line(); ctx.strokeStyle = CORE; ctx.lineWidth = Math.max(1.5, unit * 0.2); ctx.stroke();
for (const i of tips) { tip(i); ctx.fillStyle = CORE; ctx.fill(); }
ctx.restore();
}
const SKIN = '#F4C9A4', SKIN_EDGE = '#3A2414', NAIL = '#FBE6D4';
function fingerTip(f, e) { const p = namedPos(f.at, e), a = NAMEDIR[f.d]; const t = p.slice(); t[a[0]] += a[1] * 0.5; return { p, t, n: [0, 1, 2].map((i) => (i === a[0] ? a[1] : 0)) }; }
function fingerSeen(f, e, cam) { const { t, n } = fingerTip(f, e); return n[0] * (cam[0] - t[0]) + n[1] * (cam[1] - t[1]) + n[2] * (cam[2] - t[2]) > 0; }
function drawFingers(ctx, fingers, e, cam, toScreen, unit) {
ctx.save();
ctx.lineCap = 'round'; ctx.lineJoin = 'round';
const list = fingers.map((f) => { const { t, n } = fingerTip(f, e), tip = [t[0] + n[0] * 0.12, t[1] + n[1] * 0.12, t[2] + n[2] * 0.12]; const d = [0, 1, 2].reduce((s, i) => s + (tip[i] - cam[i]) * (tip[i] - cam[i]), 0); return { f, tip, d }; })
.sort((a, b) => b.d - a.d); // far fingers first
for (const { f, tip } of list) {
const a = toScreen(f.from), b = toScreen(tip), w = unit * (f.thumb ? 0.74 : 0.6);
const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, ux = dx / l, uy = dy / l;
const bar = () => { ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); };
bar(); ctx.strokeStyle = SKIN_EDGE; ctx.lineWidth = w + Math.max(2, unit * 0.12); ctx.stroke();
bar(); ctx.strokeStyle = SKIN; ctx.lineWidth = w; ctx.stroke();
ctx.beginPath(); ctx.moveTo(b[0] - ux * w * 0.42, b[1] - uy * w * 0.42); ctx.lineTo(b[0] - ux * w * 0.02, b[1] - uy * w * 0.02);
ctx.strokeStyle = NAIL; ctx.lineWidth = w * 0.52; ctx.stroke();
}
ctx.restore();
}
const CASING = 'rgba(12,14,22,0.92)', CORE = '#ffffff';
function drawMarks(ctx, marks, g) {
const u = g.unit;
const slot = (s, moving) => { // where a sticker place is on screen, and whether it faces the viewer
const f = FACE_CORNERS[s.d], sp = moving ? g.spin(s.pos) : null;
let n = f.d, a = f.u, b = f.v, c = s.pos;
if (sp) { n = sp(n); a = sp(a); b = sp(b); c = sp(c); }
const fc = [c[0] + n[0] * 0.5, c[1] + n[1] * 0.5, c[2] + n[2] * 0.5];
const facing = n[0] * (g.cam[0] - fc[0]) + n[1] * (g.cam[1] - fc[1]) + n[2] * (g.cam[2] - fc[2]) > 0.05;
const at = (p) => g.project(g.view(p));
const quad = (half) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, y]) => at([fc[0] + (a[0] * x + b[0] * y) * half, fc[1] + (a[1] * x + b[1] * y) * half, fc[2] + (a[2] * x + b[2] * y) * half]));
return { facing, mid: at(fc), out: at([fc[0] + n[0] * 1.1, fc[1] + n[1] * 1.1, fc[2] + n[2] * 1.1]), quad };
};
const outline = (pts) => { ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < 4; i++) ctx.lineTo(pts[i][0], pts[i][1]); ctx.closePath(); };
const small = g.cubies && g.cubies[0] && g.cubies[0].e > 1; // 4x4 and bigger: the pieces are small, so a thinner outline keeps their colour visible
const wide = Math.max(small ? 2 : 3.5, u * 0.17), thin = Math.max(small ? 1 : 1.8, u * 0.08);
const pieces = marks.pieces, srcKeys = new Set();
for (const p of pieces) for (const s of p.st) srcKeys.add(s.from.pos.join() + '|' + s.from.d);
ctx.save();
const aAll = Math.max(0, Math.min(1, marks.alpha)), aArrow = aAll * Math.max(0, Math.min(1, marks.arrowAlpha === undefined ? 1 : marks.arrowAlpha));
ctx.globalAlpha = aArrow;
ctx.lineJoin = 'round'; ctx.lineCap = 'round';
if (marks.dest && aArrow > 0.01) for (const p of pieces) for (const s of p.st) {
if (srcKeys.has(s.to.pos.join() + '|' + s.to.d)) continue;
const q = slot(s.to, false);
if (!q.facing) continue;
const pts = q.quad(0.45), dash = Math.max(4, u * 0.16);
outline(pts);
ctx.setLineDash([]); ctx.strokeStyle = CASING; ctx.lineWidth = wide; ctx.stroke();
ctx.setLineDash([dash, dash * 0.8]); ctx.strokeStyle = CORE; ctx.lineWidth = thin; ctx.stroke();
ctx.setLineDash([]);
}
if (marks.arrows && aArrow > 0.01) {
const P = (q) => g.project(g.view(q));
const face = (t) => { const f = FACE_CORNERS[t.d], n = f.d; return { n, u: f.u, c: [t.pos[0] + n[0] * 0.5, t.pos[1] + n[1] * 0.5, t.pos[2] + n[2] * 0.5] }; };
const dot = (x, y) => x[0] * y[0] + x[1] * y[1] + x[2] * y[2];
const chosen = [];
if (pieces.length > 1 && pieces.common === undefined) {
let bestF = null, bestV = -1;
for (const f of 'UDFBRL') {
const sts = pieces.map((p) => p.st.find((x) => x.face === f && x.shown));
if (sts.some((x) => !x)) continue;
const v = sts.reduce((n, x) => n + (slot(x.from, false).facing ? 2 : 0) + (slot(x.to, false).facing ? 1 : 0), 0);
if (v > bestV) { bestV = v; bestF = f; }
}
pieces.common = bestF;
}
for (const p of pieces) {
if (p.arrow === undefined) {
let best = null, bestScore = -Infinity;
for (const st of p.st) {
const A = face(st.from), B = face(st.to);
const mid = [(A.c[0] + B.c[0]) / 2, (A.c[1] + B.c[1]) / 2, (A.c[2] + B.c[2]) / 2], d = [B.c[0] - A.c[0], B.c[1] - A.c[1], B.c[2] - A.c[2]], dl = Math.hypot(d[0], d[1], d[2]);
if (dl < 0.3) continue;
const near = chosen.some((m) => Math.hypot(m.mid[0] - mid[0], m.mid[1] - mid[1], m.mid[2] - mid[2]) < 0.9 && dot(m.d, d) / (m.dl * dl) > 0.85);
const score = (slot(st.from, false).facing ? 200 : 0) + (slot(st.to, false).facing ? 100 : 0) + (st.shown ? 20 : 0) + (st.from.d === st.to.d ? 10 : 0) + (pieces.common && st.face === pieces.common ? 150 : 0) - (near ? 15 : 0) - dl / 10;
if (score > bestScore) { bestScore = score; best = { st, A, B, mid, d, dl }; }
}
if (best) {
const A = best.A, B = best.B, mid = best.mid;
let w = [A.n[0] + B.n[0], A.n[1] + B.n[1], A.n[2] + B.n[2]], wl = Math.hypot(w[0], w[1], w[2]), lift = 0.45 * best.dl + 0.35;
if (wl < 0.1) {
const k = dot(mid, A.n); w = [mid[0] - A.n[0] * k, mid[1] - A.n[1] * k, mid[2] - A.n[2] * k]; wl = Math.hypot(w[0], w[1], w[2]);
const h = wl; if (wl < 0.1) { w = A.u; wl = Math.hypot(w[0], w[1], w[2]); }
lift = 2 * (Math.abs(dot(A.c, A.n)) - h + 0.5);
}
const C = [mid[0] + w[0] / wl * lift, mid[1] + w[1] / wl * lift, mid[2] + w[2] / wl * lift];
const off = (f) => [f.c[0] + f.n[0] * 0.04, f.c[1] + f.n[1] * 0.04, f.c[2] + f.n[2] * 0.04];
const a3 = off(A), b3 = off(B), line = [];
for (let i = 0; i <= 20; i++) { const t = i / 20, r = 1 - t; line.push([r * r * a3[0] + 2 * r * t * C[0] + t * t * b3[0], r * r * a3[1] + 2 * r * t * C[1] + t * t * b3[1], r * r * a3[2] + 2 * r * t * C[2] + t * t * b3[2]]); }
p.arrow = { st: best.st, line, mid, d: best.d, dl: best.dl };
} else p.arrow = null;
}
const ar = p.arrow;
if (!ar) continue;
chosen.push(ar);
const fa = slot(ar.st.from, false).facing, fb = slot(ar.st.to, false).facing;
if (!fa && !fb) continue; // both ends on the far side
const pts = ar.line.map(P), A2 = pts[0], B2 = pts[pts.length - 1];
if (Math.hypot(B2[0] - A2[0], B2[1] - A2[1]) < u * 0.3) continue;
const head = Math.max(9, u * 0.42);
let k = pts.length - 2; while (k > 0 && Math.hypot(B2[0] - pts[k][0], B2[1] - pts[k][1]) < head * 0.6) k--; // the line stops inside the head
const tx = B2[0] - pts[k][0], ty = B2[1] - pts[k][1], tl = Math.hypot(tx, ty) || 1, ux = tx / tl, uy = ty / tl;
const curve = () => { ctx.beginPath(); ctx.moveTo(A2[0], A2[1]); for (let i = 1; i <= k; i++) ctx.lineTo(pts[i][0], pts[i][1]); ctx.lineTo(B2[0] - ux * head * 0.6, B2[1] - uy * head * 0.6); };
const tip = (grow) => {
const h = head + grow, w = h * 0.62;
ctx.beginPath();
ctx.moveTo(B2[0] + ux * grow * 0.5, B2[1] + uy * grow * 0.5);
ctx.lineTo(B2[0] - ux * h - uy * w, B2[1] - uy * h + ux * w);
ctx.lineTo(B2[0] - ux * h + uy * w, B2[1] - uy * h - ux * w);
ctx.closePath();
};
const dash = fa && fb ? [] : [Math.max(5, u * 0.2), Math.max(4, u * 0.14)]; // one end out of sight: dashed
ctx.setLineDash(dash);
curve(); ctx.strokeStyle = CASING; ctx.lineWidth = wide + 1.5; ctx.stroke();
ctx.setLineDash([]);
tip(2.5); ctx.fillStyle = CASING; ctx.fill();
ctx.beginPath(); ctx.arc(A2[0], A2[1], wide * 0.75, 0, Math.PI * 2); ctx.fill();
ctx.setLineDash(dash);
curve(); ctx.strokeStyle = CORE; ctx.lineWidth = thin + 0.6; ctx.stroke();
ctx.setLineDash([]);
tip(0); ctx.fillStyle = CORE; ctx.fill();
ctx.beginPath(); ctx.arc(A2[0], A2[1], thin * 0.9, 0, Math.PI * 2); ctx.fill();
}
}
if (marks.plain) { ctx.restore(); return; }
const pulse = marks.pulse || 0;
ctx.globalAlpha = aAll;
const now = new Map();
for (const c of g.cubies) now.set(c.home.join(), c);
for (const p of pieces) { const c = now.get(p.home.join()); if (!c) continue; for (let d = 0; d < 6; d++) {
if (homeDirIndex(c, d) < 0) continue;
const q = slot({ pos: c.pos, d }, true);
if (!q.facing) continue;
const pts = q.quad(0.46);
if (pulse) { outline(pts); ctx.strokeStyle = 'rgba(255,255,255,' + (0.38 * pulse).toFixed(3) + ')'; ctx.lineWidth = wide + u * 0.22 * pulse; ctx.stroke(); }
outline(pts); ctx.strokeStyle = CASING; ctx.lineWidth = wide; ctx.stroke();
outline(pts); ctx.strokeStyle = CORE; ctx.lineWidth = thin; ctx.stroke();
} }
ctx.restore();
}
function drawTop(ctx, w, h, cubies, opts) {
const colors = SCHEMES[opts.scheme || 'yellow'];
const mask = opts.mask || 'full';
const e = cubies ? Math.max(...cubies.map((c) => Math.abs(c.pos[0]))) : 1, n = Math.round(2 * e + 1), ks = Array.from({ length: n }, (_, i) => i - e); // any size (no cube given: a 3x3)
const pad = w * 0.06, strip = w * 0.1, gap = w * 0.075 / n;
const cell = (w - 2 * pad - 2 * strip - (n + 1) * gap) / n;
const x0 = pad + strip + gap, y0 = x0;
const fill = (letter) => (letter === '-' || !letter ? GREY : colors[letter]);
const facelet = opts.at || ((cs, p, d, m) => faceletOf(cs, p, d, m)); // opts.at(cubies, pos, dir): stickers from elsewhere (an entered cube)
const rect = (x, y, rw, rh, col) => {
const r = Math.min(rw, rh) * 0.18;
ctx.beginPath();
if (ctx.roundRect) ctx.roundRect(x, y, rw, rh, r); else ctx.rect(x, y, rw, rh);
ctx.fillStyle = col;
ctx.fill();
};
for (let i = 0; i < n; i++) {
const p = ks[i], off = i * (cell + gap);
for (let j = 0; j < n; j++)
rect(x0 + off, y0 + j * (cell + gap), cell, cell, fill(facelet(cubies, [p, e, ks[j]], 2, mask)));
rect(x0 + off, pad, cell, strip, fill(facelet(cubies, [p, e, -e], 5, mask)));                       // back
rect(x0 + off, y0 + n * (cell + gap), cell, strip, fill(facelet(cubies, [p, e, e], 4, mask)));     // front
rect(pad, y0 + off, strip, cell, fill(facelet(cubies, [-e, e, p], 1, mask)));                      // left
rect(x0 + n * (cell + gap), y0 + off, strip, cell, fill(facelet(cubies, [e, e, p], 0, mask)));     // right
}
}
const eq = (a, b) => a[0] === b[0] && a[1] === b[1] && a[2] === b[2];
const zeros = (h) => (h[0] === 0) + (h[1] === 0) + (h[2] === 0);
const CROSS_HOMES = [[0, -1, 1], [1, -1, 0], [0, -1, -1], [-1, -1, 0]]; // front, right, back, left edge
const ROTS = (() => { // the 24 ways to hold a cube
const list = [[1, 0, 0, 0, 1, 0, 0, 0, 1]], seen = new Set([list[0].join()]);
for (let i = 0; i < list.length; i++) for (const q of QPOS) {
const m = mulMM(q, list[i]).map((v) => v + 0);
if (!seen.has(m.join())) { seen.add(m.join()); list.push(m); }
}
return list;
})();
function crossPickState(placements) {
const edges = solved().filter((c) => zeros(c.home) === 1);
const all = solved().filter((c) => zeros(c.home) !== 1);
const used = new Set();
const rest = [];
for (const c of edges) {
const i = CROSS_HOMES.findIndex((h) => eq(h, c.home));
const pl = i >= 0 ? placements[i] : null;
if (pl) {
c.pos = pl.pos.slice();
c.rot = ROTS.find((r) => eq(mulMV(r, c.home), pl.pos) && eq(mulMV(r, [0, -1, 0]), DIRS[pl.d]));
used.add(pl.pos.join());
} else {
c.hidden = i >= 0;
rest.push(c);
}
}
const free = edges.map((c) => c.home).filter((h) => !used.has(h.join()));
for (const c of rest) {
const p = free.shift();
c.pos = p.slice();
c.rot = ROTS.find((r) => eq(mulMV(r, c.home), p));
}
return all.concat(edges);
}
function crossPlacements(cubies) {
return CROSS_HOMES.map((h) => {
const c = cubies.find((k) => eq(k.home, h));
const n = mulMV(c.rot, [0, -1, 0]);
return { pos: c.pos.map((v) => v + 0), d: DIRS.findIndex((v) => eq(v, n)) };
});
}
let crossTable = null;
function solveCross(placements) {
if (!crossTable) {
const ids = new Map(), list = [];
for (const x of ALL) for (const y of ALL) for (const z of ALL) {
const p = [x, y, z];
if (zeros(p) !== 1) continue;
DIRS.forEach((n, d) => {
if (n[0] * x + n[1] * y + n[2] * z === 1) { ids.set(p.join() + '|' + d, list.length); list.push({ p, d }); }
});
}
const faces = ['F', 'R', 'U', 'L', 'D', 'B'];
const turn = faces.map((f) => {
const [axis, layers, dir] = MOVES[f];
const Q = dir > 0 ? QPOS[axis] : QNEG[axis];
return list.map(({ p, d }, id) => {
if (p[axis] !== layers[0]) return id;
const p2 = mulMV(Q, p).map((v) => v + 0), n2 = mulMV(Q, DIRS[d]);
return ids.get(p2.join() + '|' + DIRS.findIndex((v) => eq(v, n2)));
});
});
crossTable = { ids, faces, turn };
}
const { ids, faces, turn } = crossTable;
const code = (s) => s[0] + 24 * (s[1] + 24 * (s[2] + 24 * s[3]));
const decode = (k) => [k % 24, Math.floor(k / 24) % 24, Math.floor(k / 576) % 24, Math.floor(k / 13824)];
const start = code(placements.map((pl) => ids.get(pl.pos.join() + '|' + pl.d)));
const goal = code(CROSS_HOMES.map((h) => ids.get(h.join() + '|3')));
const parent = new Int32Array(24 * 24 * 24 * 24).fill(-1), via = new Uint8Array(parent.length);
parent[start] = start;
let queue = [start];
while (parent[goal] < 0 && queue.length) {
const next = [];
for (const k of queue) {
const s = decode(k);
for (let f = 0; f < 6; f++) {
let t = s;
for (let n = 0; n < 3; n++) {
t = t.map((id) => turn[f][id]);
const kk = code(t);
if (parent[kk] < 0) { parent[kk] = k; via[kk] = f * 3 + n; next.push(kk); }
}
}
}
queue = next;
}
if (parent[goal] < 0) return null;
const out = [];
for (let k = goal; k !== start; k = parent[k]) out.push(faces[Math.floor(via[k] / 3)] + ['', '2', "'"][via[k] % 3]);
return out.reverse().join(' ');
}
const NAMEDIR = { R: [0, 1], L: [0, -1], U: [1, 1], D: [1, -1], F: [2, 1], B: [2, -1] };
function namedPos(name, e) { if (Array.isArray(name)) return name; const p = [0, 0, 0]; for (const ch of name) { const a = NAMEDIR[ch]; if (a) p[a[0]] = a[1] * e; } return p; }
function posList(name, e) {
if (Array.isArray(name)) return [name];
const m = /^([RLUDFB]+):([ce])(\d{0,2})$/.exec(name);
if (!m) return [namedPos(name, e)];
const fixed = m[1].split('').map((ch) => NAMEDIR[ch]), out = [], inn = [];
for (let v = -e + 1; v <= e - 1; v++) inn.push(v);
const free = [0, 1, 2].filter((a) => !fixed.some((f) => f[0] === a));
const rec = (i, p) => { if (i === free.length) { out.push(p.slice()); return; } for (const v of inn) { p[free[i]] = v; rec(i + 1, p); } };
const p0 = [0, 0, 0]; for (const [a, s] of fixed) p0[a] = s * e;
if ((m[2] === 'c' && fixed.length !== 1) || (m[2] === 'e' && fixed.length !== 2)) return [];
rec(0, p0);
if (!m[3]) return out;
const [a, s] = fixed[0], view = { 0: s > 0 ? [[1, -1], [2, -1]] : [[1, -1], [2, 1]], 1: s > 0 ? [[2, 1], [0, 1]] : [[2, -1], [0, 1]], 2: s > 0 ? [[1, -1], [0, 1]] : [[1, -1], [0, -1]] }[a];
out.sort((P, Q) => (P[view[0][0]] * view[0][1] - Q[view[0][0]] * view[0][1]) || (P[view[1][0]] * view[1][1] - Q[view[1][0]] * view[1][1]));
return out[+m[3] - 1] ? [out[+m[3] - 1]] : [];
}
function picState(fr) { // fr.n: the cube size (default 3)
const n = fr.n || 3, e = (n - 1) / 2, c = solved(n);
if (fr.s) applyMoves(c, parseAlg(fr.s, n));
const at = (name) => { const p = namedPos(name, e); return c.find((x) => eq(x.pos, p)); };
const turnAbout = (x, axisDir, times) => { // turn one piece in place about the line from the cube centre through it
const n = axisDir.map((v) => v / Math.hypot(axisDir[0], axisDir[1], axisDir[2]));
let M;
if (x.pos.every((v) => v !== 0)) { const [a, b, d] = x.pos.map(Math.sign); M = [0, 0, 0, 0, 0, 0, 0, 0, 0]; // cyclic permutation of the axes, with signs
M[0 * 3 + 2] = a * d; M[1 * 3 + 0] = b * a; M[2 * 3 + 1] = d * b; }
else { M = [0, 0, 0, 0, 0, 0, 0, 0, 0]; const ax = x.pos.map((v) => (v ? 1 : 0)); // swap the two non-zero axes
const i = ax.indexOf(1), j = ax.lastIndexOf(1), k = 3 - i - j; M[k * 3 + k] = -1; M[i * 3 + j] = x.pos[i] * x.pos[j]; M[j * 3 + i] = x.pos[i] * x.pos[j]; }
for (let t = 0; t < times; t++) x.rot = mulMM(M, x.rot).map((v) => v + 0);
};
if (fr.flip) { const x = at(fr.flip); if (x) turnAbout(x, x.pos, 1); }
if (fr.twist) { const x = at(fr.twist); if (x) turnAbout(x, x.pos, 1); }
if (fr.swap) { const a = at(fr.swap[0]), b = at(fr.swap[1]); if (a && b) { // two pieces change places, each keeps its colours facing the same way relative to the cube
const pa = a.pos, pb = b.pos, ra = a.rot, rb = b.rot; a.pos = pb; b.pos = pa; const sa = pa.map(Math.sign), sb = pb.map(Math.sign);
const R = ROTS.filter((m) => eq(mulMV(m, sa), sb)).sort((m, n) => (n[4] * 9 + n[0] + n[8]) - (m[4] * 9 + m[0] + m[8]))[0]; // keep the top on top: a turn about the up-down line first
a.rot = mulMM(R, ra).map((v) => v + 0);
const Ri = transpose(R); b.rot = mulMM(Ri, rb).map((v) => v + 0); } }
return c;
}
function drawNet(ctx, w, h, cubies, opts) {
const e = Math.max(...cubies.map((c) => Math.abs(c.pos[0]))), n = Math.round(2 * e + 1), ks = Array.from({ length: n }, (_, i) => i - e), e2 = e - 1; // any size: the top and the 2 rows under it
const colors = SCHEMES[opts.scheme || 'yellow'], mask = opts.mask || 'full', ring = [].concat(...(opts.ring || []).map((q) => posList(q, e))).map((p) => p.join());
const gap = w * 0.018 * 3 / n, cell = (w - (n + 5) * gap) / (n + 4);
const at = (col, row) => [gap + col * (cell + gap), gap + row * (cell + gap)];
const cells = []; // [col, row, pos, dir]
for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) cells.push([2 + i, 2 + j, [ks[i], e, ks[j]], 2]);
for (let i = 0; i < n; i++) {
cells.push([2 + i, 1, [ks[i], e, -e], 5], [2 + i, 0, [ks[i], e2, -e], 5]); // back: top row, the row under it
cells.push([2 + i, n + 2, [ks[i], e, e], 4], [2 + i, n + 3, [ks[i], e2, e], 4]); // front
cells.push([1, 2 + i, [-e, e, ks[i]], 1], [0, 2 + i, [-e, e2, ks[i]], 1]); // left
cells.push([n + 2, 2 + i, [e, e, ks[i]], 0], [n + 3, 2 + i, [e, e2, ks[i]], 0]); // right
}
for (const [cx, cy, pos, d] of cells) {
const f = facelet(cubies, pos, d, mask), [x, y] = at(cx, cy), r = cell * 0.18;
ctx.beginPath();
if (ctx.roundRect) ctx.roundRect(x, y, cell, cell, r); else ctx.rect(x, y, cell, cell);
ctx.fillStyle = !f || f === '-' ? GREY : colors[f];
ctx.fill();
if (ring.includes(pos.join())) { ctx.lineJoin = 'round'; ctx.strokeStyle = 'rgba(12,14,22,0.92)'; ctx.lineWidth = Math.max(2.5, cell * 0.26); ctx.stroke(); ctx.strokeStyle = '#ffffff'; ctx.lineWidth = Math.max(1.2, cell * 0.11); ctx.stroke(); }
}
}
function drawPic(ctx, w, h, fr, scheme) {
const c = picState(fr), mask = fr.mask || 'full', size = fr.n || 3, e = (size - 1) / 2;
if (fr.lit) { const keep = [].concat(...fr.lit.map((n) => posList(n, e))).map((p) => p.join()); for (const x of c) if (!keep.includes(x.pos.join())) x.hidden = true; }
if (fr.top === 'net') { drawNet(ctx, w, h, c, { scheme, mask, ring: fr.ring }); return c; }
if (fr.top) { drawTop(ctx, w, h, c, { scheme, mask }); return c; }
const o = { yaw: fr.yaw != null ? fr.yaw : fr.side === 'L' ? 0.6 : fr.side === 'B' ? -2.54 : -0.6, pitch: fr.pitch != null ? fr.pitch : fr.under ? -0.5 : 0.5, scheme, mask, zoom: fr.zoom || 1.0 };
if (fr.fingers) o.fingers = fr.fingers; // the finger tricks lesson: which sticker a finger touches
if (fr.turn) { // one turn: the layer lit, the rest grey (unless full), and one big arrow round that layer
const mv = parseAlg(fr.turn, size)[0];
o.turn = mv; if (!fr.full) o.lit = mv;
c.turn = { mv, cam: camAt(o.yaw, o.pitch, e), pts: turnArrow(mv, e, camAt(o.yaw, o.pitch, e)) };
draw3D(ctx, w, h, c, o);
return c;
}
let pieces = [];
if (fr.arrow) pieces = movingPieces(c, parseAlg(fr.arrow, size), mask).filter((p) => { const x = c.find((y) => eq(y.home, p.home)); return x && !x.hidden; });
if (pieces.length > 3) { // a whole layer turns: outline it, but draw one arrow only, on a piece whose move is easy to see
const seen = fr.side === 'L' ? [1, 2, 4] : fr.under ? [0, 3, 4] : [0, 2, 4];
const score = (p) => Math.max(...p.st.map((x) => (seen.includes(x.from.d) ? 2 : 0) + (seen.includes(x.to.d) ? 2 : 0) + (x.from.d !== x.to.d ? 1 : 0))) + (p.kind === 1 ? 0.5 : 0);
pieces = [pieces.reduce((a, p) => (score(p) > score(a) ? p : a))];
pieces.layer = true;
}
if (fr.ring) for (const p of [].concat(...fr.ring.map((n) => posList(n, e)))) { const x = c.find((y) => eq(y.pos, p)); if (x) pieces.push({ home: x.home, st: [] }); }
if (pieces.length) o.marks = { pieces, alpha: 1, arrows: !!fr.arrow, dest: !!fr.arrow && !pieces.layer, plain: !!pieces.layer };
draw3D(ctx, w, h, c, o);
return c;
}
function topPlaced(state, n) {
const e = (n - 1) / 2, near = (a, b) => Math.abs(a - b) < 0.01;
return state.filter((x) => near(x.pos[1], e) && near(x.home[1], e) && Math.abs(x.pos[0]) === e && Math.abs(x.pos[2]) === e &&
state.some((b) => near(b.pos[1], -e) && near(b.pos[0], x.pos[0]) && near(b.pos[2], x.pos[2]) && near(b.home[0], x.home[0]) && near(b.home[2], x.home[2])));
}
const api = {
topPlaced,
picState, drawPic, turnArrow, camAt, posList, stickerShown,
fingerSeen,
crossPickState, crossPlacements, solveCross,
parseAlg, invertMove, invertMoves, solved, clone, applyMove, applyMoves, facelet,
isSolvedOriented, looksSolved, normalize, startState, draw3D, drawTop, SCHEMES, movingPieces,
};
if (typeof module !== 'undefined' && module.exports) module.exports = api;
root.Cube = api;
})(typeof window !== 'undefined' ? window : globalThis);
;
(function () {
'use strict';
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a) => mul(a, 1 / Math.sqrt(dot(a, a)));
const mid = (pts) => mul(pts.reduce(add), 1 / pts.length);
function rot(p, ax, ang) { // turn a point around an axis through the centre
const c = Math.cos(ang), s = Math.sin(ang);
return add(add(mul(p, c), mul(cross(ax, p), s)), mul(ax, dot(ax, p) * (1 - c)));
}
function outward(pts) { return dot(cross(sub(pts[1], pts[0]), sub(pts[2], pts[0])), mid(pts)) < 0 ? pts.slice().reverse() : pts; }
const sticker = (pts, c) => ({ p: outward(pts), c });
function turn(st, axis, ang, inLayer) { for (const s of st) if (inLayer(dot(mid(s.p), axis))) s.p = s.p.map((q) => rot(q, axis, ang)); }
const DEG = Math.PI / 180;
const W = '#f4f4f4', Y = '#ffd500', G = '#1faa4b', B = '#1565d8', R = '#d92b2b', O = '#ff8a1c';
function skewb(sarah) {
const st = [], faces = [];
for (const [n, c] of [[[0, 1, 0], W], [[0, -1, 0], Y], [[0, 0, 1], G], [[0, 0, -1], B], [[1, 0, 0], R], [[-1, 0, 0], O]]) {
const u = [n[1], n[2], n[0]], v = cross(n, u);
const at = (a, b) => add(n, add(mul(u, a), mul(v, b)));
faces.push(outward([at(1, 1), at(-1, 1), at(-1, -1), at(1, -1)]));
st.push(sticker([at(1, 0), at(0, 1), at(-1, 0), at(0, -1)], c));
for (const [a, b] of [[1, 1], [-1, 1], [-1, -1], [1, -1]]) st.push(sticker([at(a, b), at(a, 0), at(0, b)], c));
}
const AX = { R: [1, -1, -1], U: [-1, 1, -1], L: [-1, -1, 1], B: [-1, -1, -1] };
const TURN = { x: [1, 0, 0], y: [0, 1, 0], z: [0, 0, 1] }; // turning the whole puzzle
const SAX = { F: [1, 1, 1], L: [-1, 1, 1], R: [1, 1, -1] }, STURN = { x: [0, 0, -1], y: [0, 1, 0], z: [1, 0, 0] };
const read = (t) => {
const w = /^([xyz])(2|')?$/.exec(t);
if (w) return { text: t, axis: (sarah ? STURN : TURN)[w[1]], ang: (w[2] === '2' ? 180 : w[2] ? 90 : -90) * DEG, sel: () => true, q: w[2] === '2' ? 2 : 1 };
const m = (sarah ? /^([FLR])('?)$/ : /^([RULB])('?)$/).exec(t);
return m && { text: t, axis: unit((sarah ? SAX : AX)[m[1]]), ang: (m[2] ? 120 : -120) * DEG, sel: (d) => d > 0, q: 1 };
};
return { st, faces, r: 1.75, read };
}
function pyraminx() {
const k = 2 * Math.SQRT2 / 3, s = Math.sin(60 * DEG), c = Math.cos(60 * DEG);
const V = { U: [0, 1, 0], L: [-k * s, -1 / 3, k * c], R: [k * s, -1 / 3, k * c], B: [0, -1 / 3, -k] };
const st = [], faces = [];
for (const [a, b, d, col] of [[V.U, V.L, V.R, G], [V.U, V.R, V.B, B], [V.U, V.B, V.L, R], [V.L, V.B, V.R, Y]]) {
faces.push(outward([a, b, d]));
const at = (i, j) => add(a, add(mul(sub(b, a), i / 3), mul(sub(d, a), j / 3)));
for (let i = 0; i < 3; i++) for (let j = 0; i + j < 3; j++) {
st.push(sticker([at(i, j), at(i + 1, j), at(i, j + 1)], col));
if (i + j < 2) st.push(sticker([at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)], col));
}
}
const read = (t) => {
const w = /^Dw(['2]?)$/.exec(t); // Dw: everything below the top layer (the bottom face and its corner pieces), turned clockwise as seen from below
if (w) return { text: t, axis: V.U, ang: (w[1] ? -120 : 120) * DEG, sel: (d) => d < 1 / 9, q: 1 };
const m = /^([ULRBulrb])(['2]?)$/.exec(t); // a double turn is the same as a turn the other way
if (!m) return null;
const cut = m[1] !== m[1].toUpperCase() ? 5 / 9 : 1 / 9; // small letter = only the tip
return { text: t, axis: V[m[1].toUpperCase()], ang: (m[2] ? 120 : -120) * DEG, sel: (d) => d > cut, q: 1 };
};
return { st, faces, r: 1.05, lift: 0.18, read };
}
function megaminx(std) { // std: the letters speedsolvers use for last-layer algorithms (U R L F BR BL DR, turns of the whole puzzle)
const f = (1 + Math.sqrt(5)) / 2, al = Math.atan(1 / f), ca = Math.cos(al), sa = Math.sin(al);
const tilt = (p) => [p[0], p[1] * ca - p[2] * sa, p[1] * sa + p[2] * ca]; // puts one face on top and one in front
const verts = [], normals = [];
for (const a of [-1, 1]) for (const b of [-1, 1]) {
for (const d of [-1, 1]) verts.push([a, b, d]);
verts.push([0, a / f, b * f], [a / f, b * f, 0], [a * f, 0, b / f]);
normals.push([0, a * f, b], [b, 0, a * f], [a * f, b, 0]);
}
const P = verts.map(tilt), N = normals.map((n) => unit(tilt(n)));
const name = (n) => N.findIndex((x) => dot(x, unit(tilt(n))) > 0.999);
const iU = name([0, f, -1]), iF = name([0, f, 1]), iR = name([f, 1, 0]), iL = name([-f, 1, 0]), iD = name([0, -f, 1]);
const iDR = N.findIndex((n, i) => i !== iU && i !== iF && i !== iR && dot(n, N[iF]) > 0.4 && dot(n, N[iR]) > 0.4);
const spare = ['#1565d8', '#ffd500', '#ff8a1c', '#8fd16a', '#f48fb1', '#fff3b0', '#7ec8ff'];
let colour = N.map((_, i) => (i === iU ? W : i === iF ? G : i === iR ? R : i === iL ? '#8e44c9' : i === iD ? '#9aa0ac' : spare.pop()));
const meet = (a, d1, b, d2) => { const x = cross(d1, d2); return add(a, mul(d1, dot(cross(sub(b, a), d2), x) / dot(x, x))); };
const st = [], faces = [];
N.forEach((n, fi) => {
const top = Math.max(...P.map((p) => dot(p, n)));
let ring = P.filter((p) => dot(p, n) > top - 1e-6);
const o = mid(ring), u = unit(sub(ring[0], o)), v = cross(n, u);
ring = ring.sort((a, b) => Math.atan2(dot(sub(a, o), v), dot(sub(a, o), u)) - Math.atan2(dot(sub(b, o), v), dot(sub(b, o), u)));
faces.push(outward(ring));
const q = ring.map((p) => add(o, mul(sub(p, o), 0.44))), at = (arr, i) => arr[(i + 5) % 5];
const X = ring.map((p, i) => meet(at(q, i), sub(at(q, i), at(q, i - 1)), p, sub(at(ring, i + 1), p)));   // on the edge after corner i
const Yp = ring.map((p, i) => meet(at(q, i), sub(at(q, i), at(q, i + 1)), p, sub(at(ring, i - 1), p))); // on the edge before corner i
st.push(sticker(q, colour[fi]));
for (let i = 0; i < 5; i++) {
st.push(sticker([ring[i], X[i], q[i], Yp[i]], colour[fi]));
st.push(sticker([X[i], at(Yp, i + 1), at(q, i + 1), q[i]], colour[fi]));
}
});
const depth = st.map((s) => dot(mid(s.p), N[iU])).sort((a, b) => b - a), cut = (depth[25] + depth[26]) / 2; // a face layer is 26 stickers
const near = (a, b, not) => N.findIndex((n, i) => i !== iU && i !== iF && i !== iR && i !== iL && dot(n, N[a]) > 0.4 && dot(n, N[b]) > 0.4 && (not === undefined || dot(n, N[not]) < 0.4));
const STD = { U: iU, F: iF, R: iR, L: iL, BR: near(iU, iR), BL: near(iU, iL), DR: iDR, DL: near(iF, iL, iU), D: iDR };
const ALL = { U: iU, F: iF, R: iR, L: iL, D: iDR, DL: STD.DL, BR: STD.BR, BL: STD.BL, DBR: near(iR, STD.BR, iU), DBL: near(iL, STD.BL, iU), DB: near(STD.BR, STD.BL, iU), Bo: N.findIndex((n) => dot(n, N[iU]) < -0.99) };
const SCHEME = { U: W, Bo: '#9aa0ac', F: G, R: R, L: '#8e44c9', BR: B, BL: Y, DB: '#8fd16a', DBL: O, DL: '#7ec8ff', D: '#fff3b0', DBR: '#f48fb1' };
colour = N.map((_, i) => SCHEME[Object.keys(ALL).find((k) => ALL[k] === i)]);
st.forEach((x, i) => { x.c = colour[Math.floor(i / 11)]; });
const readStd = (t) => {
const m = /^(BR|BL|DR|DL|U|F|R|L|D|y|x)(2?)('?)$/.exec(t);
if (!m) return null;
const k = m[2] ? 2 : 1, ang = (m[3] ? 72 : -72) * k * DEG;
if (m[1] === 'y' || m[1] === 'x') return { text: t, axis: N[m[1] === 'y' ? iU : iR], ang, sel: () => true, q: k };
return { text: t, axis: N[STD[m[1]]], ang, sel: (d) => d > cut, q: k };
};
const read = (t) => {
if (std) return readStd(t);
let m = /^([RD])(\+\+|--)$/.exec(t);
if (m) return { text: t, axis: N[m[1] === 'R' ? iL : iU], ang: (m[2] === '++' ? 144 : -144) * DEG, sel: (d) => d < cut, q: 2 }; // everything except the left (or top) layer
m = /^([xy])('?)([2-4]?)$/.exec(t); // the whole puzzle (course): y turns it round the top, so the right face comes to the front; x turns it round R, so the front goes up
if (m) { const k = +(m[3] || 1); return { text: t, axis: N[m[1] === 'y' ? iU : iR], ang: (m[2] ? 72 : -72) * k * DEG, sel: () => true, q: k }; }
m = /^(DBR|DBL|DB|DL|BR|BL|Bo|[UFRLD])('?)([2-4]?)$/.exec(t);
if (!m) return null;
const k = +(m[3] || 1);
return { text: t, axis: N[ALL[m[1]]], ang: (m[2] ? 72 : -72) * k * DEG, sel: (d) => d > cut, q: k };
};
const flip = () => { // the same puzzle turned over: the last face on top, white underneath
const edge = P.map((p, i) => P.slice(i + 1).map((q) => mid([p, q]))).flat().find((c) => Math.abs(dot(c, N[iU])) < 1e-6 && Math.abs(dot(c, c) - 2.618) < 0.2 && Math.abs(c[0]) > 1e-6);
const ax = unit(edge), was = st.map((x) => ({ c: x.c, m: mid(x.p) }));
for (const x of st) { const to = rot(mid(x.p), ax, Math.PI); x.c = was.find((w) => Math.abs(w.m[0] - to[0]) + Math.abs(w.m[1] - to[1]) + Math.abs(w.m[2] - to[2]) < 1e-6).c; }
};
return { st, faces, r: 1.9, read, flip, names: ALL, normals: N };
}
const SQ1 = { bottomFromBelow: true, sliceFront: -1 }; // conventions, checked against published algorithms by the tests
function square1() {
const st = [], t = Math.tan(15 * DEG), re = 1 / Math.cos(15 * DEG), H = 1 / 3, gap = 0.004, INNER = '#14161a';
const at = (deg, r, y) => [r * Math.sin(deg * DEG), y, r * Math.cos(deg * DEG)]; // 0 degrees = front, 90 = right
const side = (a, b, y0, y1, c) => sticker([[a[0], y0, a[2]], [b[0], y0, b[2]], [b[0], y1, b[2]], [a[0], y1, a[2]]], c);
const cap = (ring, y, c, inner, down) => { const s = sticker(ring.map((p) => [p[0], y, p[2]]), c); if (inner) s.inner = true; if ((s.p.length && cross(sub(s.p[1], s.p[0]), sub(s.p[2], s.p[0]))[1] < 0) !== !!down) s.p.reverse(); return s; }; // down: faces downwards
const faceCol = (deg) => { const d = ((Math.round(deg) % 360) + 360) % 360; return d === 0 ? G : d === 90 ? R : d === 180 ? B : O; };
for (const [top, y0, y1, capCol] of [[true, H, 1, W], [false, -1, -H, Y]]) {
for (let k = 0; k < 4; k++) {
const e = 90 * k, c = e + 45; // an edge in the middle of each side, a corner at each corner
const Z0 = [0, 0, 0], p1 = at(e - 15, re, 0), p2 = at(e + 15, re, 0);
st.push(side(p1, p2, y0, y1, faceCol(e)));
st.push(cap([Z0, p1, p2], top ? y1 : y0, capCol, false, !top), cap([Z0, p1, p2], top ? y0 + gap : y1 - gap, INNER, true, top));
const q1 = at(c - 30, re, 0), qm = at(c, Math.SQRT2, 0), q2 = at(c + 30, re, 0);
st.push(side(q1, qm, y0, y1, faceCol(c - 45)), side(qm, q2, y0, y1, faceCol(c + 45)));
st.push(cap([Z0, q1, qm, q2], top ? y1 : y0, capCol, false, !top), cap([Z0, q1, qm, q2], top ? y0 + gap : y1 - gap, INNER, true, top));
}
}
const f = SQ1.sliceFront, A = [f * t, 0, 1], Bk = [-f * t, 0, -1];
for (const half of [[A, [1, 0, 1], [1, 0, -1], Bk], [Bk, [-1, 0, -1], [-1, 0, 1], A]]) {
for (let i = 0; i < 3; i++) { const a = half[i], b = half[i + 1], m = mid([a, b]); st.push(side(a, b, -H, H, Math.abs(m[2]) > 0.99 ? (m[2] > 0 ? G : B) : m[0] > 0 ? R : O)); }
st.push(cap(half, H - gap, INNER, true, false), cap(half, -H + gap, INNER, true, true));
}
const n = unit(cross([0, 1, 0], sub(A, Bk))); // the normal of the slice, pointing to the half that turns
const sliceN = dot(n, [1, 0, 0]) > 0 ? n : mul(n, -1);
const UP = [0, 1, 0], top = (d) => d > H, low = (d) => d > H;
const tw = (k) => ((k % 12) + 12) % 12;
const read = (tok) => {
if (tok === '/') return { text: '/', axis: sliceN, ang: Math.PI, sel: (d) => d > 0, q: 2, slice: true };
const m = /^\(?\s*(-?\d+)\s*,\s*(-?\d+)\s*\)?$/.exec(tok);
if (!m) return null;
const x = +m[1], y = +m[2], parts = [];
if (tw(x)) parts.push({ axis: UP, ang: -x * 30 * DEG, sel: top });
if (tw(y)) parts.push({ axis: [0, -1, 0], ang: (SQ1.bottomFromBelow ? -y : y) * 30 * DEG, sel: low });
const text = '(' + x + ',' + y + ')';
return { text, itext: '(' + -x + ',' + -y + ')', parts, axis: UP, ang: parts.length ? parts[0].ang : 0, sel: parts.length ? parts[0].sel : () => false, q: Math.max(Math.abs(x), Math.abs(y)) > 3 ? 2 : 1, x, y };
};
const tokens = (text) => { // "(1,0)/(-1,-1)/", "1,0/-1,-1/" and "(1, 0) / (-1, -1) /" all read the same
const s = String(text).replace(/[’`]/g, "'"), out = [], re = /\(\s*-?\d+\s*,\s*-?\d+\s*\)|-?\d+\s*,\s*-?\d+|\/|\S+/g;
let mm; while ((mm = re.exec(s))) out.push(mm[0].replace(/\s+/g, ''));
return out;
};
const can = (model, mv) => {
if (!mv.slice) return true;
for (const s of model.st) {
if (Math.abs(mid(s.p)[1]) < H) continue;
let lo = 0, hi = 0;
for (const p of s.p) { const d = dot(p, mv.axis); lo = Math.min(lo, d); hi = Math.max(hi, d); }
if (lo < -1e-6 && hi > 1e-6) return false;
}
return true;
};
const solvedSq1 = (model) => { // cube shape (every outside face points straight out) and one colour per side
const seen = new Map();
for (const s of model.st) {
if (s.inner) continue;
const nn = unit(cross(sub(s.p[1], s.p[0]), sub(s.p[2], s.p[0])));
if (Math.max(...nn.map(Math.abs)) < 0.999) return false;
const key = nn.map((x) => Math.round(x)).join();
if (seen.has(key) && seen.get(key) !== s.c) return false;
seen.set(key, s.c);
}
return true;
};
return { st, r: 1.75, read, tokens, can, solved: solvedSq1, layered: H, sliceN };
}
function parse(name, text, loose) {
const model = MODEL[name](), out = [];
const toks = model.tokens ? model.tokens(text) : String(text).replace(/[()\[\],]/g, ' ').replace(/[’`]/g, "'").split(/\s+/).filter(Boolean);
for (const t of toks) {
const mv = model.read(t);
if (mv) out.push(mv); else if (!loose) throw new Error('Unknown move: ' + t);
}
return out;
}
const applyMove = (model, mv) => { if (mv.parts) { const at = model.st.map((s) => mid(s.p)); for (const pt of mv.parts) model.st.forEach((s, i) => { if (pt.sel(dot(at[i], pt.axis))) s.p = s.p.map((q) => rot(q, pt.axis, pt.ang)); }); } else turn(model.st, mv.axis, mv.ang, mv.sel); };
const invert = (mv) => (mv.parts ? Object.assign({}, mv, { ang: -mv.ang, text: mv.itext, itext: mv.text, x: -mv.x, y: -mv.y, parts: mv.parts.map((pt) => Object.assign({}, pt, { ang: -pt.ang })) })
: Object.assign({}, mv, { ang: -mv.ang, text: mv.text.endsWith("'") ? mv.text.slice(0, -1) : mv.text + "'" }));
const partOf = (mv, c) => (mv.parts ? mv.parts.find((pt) => pt.sel(dot(c, pt.axis))) : mv.sel(dot(c, mv.axis)) ? mv : null); // which part of a move carries this point
const SWAP = { [W]: Y, [Y]: W, [R]: O, [O]: R }; // the same puzzle held upside down: white at the bottom
function start(name, moves, end, alt) { // the position from which these moves lead to solved (held as `end` says)
const model = MODEL[name]();
if (alt && model.flip) model.flip(); else if (alt) for (const s of model.st) s.c = SWAP[s.c] || s.c;
if (end) parse(name, end).forEach((mv) => applyMove(model, mv));
for (let i = (moves || []).length - 1; i >= 0; i--) applyMove(model, invert(moves[i]));
return model;
}
function solved(model) {
if (model.solved) return model.solved(model);
const seen = new Map();
for (const s of model.st) {
const n = unit(cross(sub(s.p[1], s.p[0]), sub(s.p[2], s.p[0]))).map((x) => Math.round(x * 50)).join();
if (seen.has(n) && seen.get(n) !== s.c) return false;
seen.set(n, s.c);
}
return true;
}
function draw3D(ctx, size, model, flip, o) {
o = o || {};
const yaw = (o.yaw === undefined ? -0.45 : o.yaw) + (flip ? Math.PI : 0), pitch = (o.pitch === undefined ? 0.45 : o.pitch) * (flip ? -1 : 1), w = o.w || size;
const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch), dist = 14, k0 = size * 0.46 / model.r * dist;
let view = (p) => { const x = p[0] * cy + p[2] * sy, z = -p[0] * sy + p[2] * cy; return [x, p[1] * cp - z * sp, p[1] * sp + z * cp]; };
if (o.cam) { // o.cam = { eye, up }: the direction the eye looks from, and what is up on the screen
const zc = unit(o.cam.eye), xc = unit(cross(o.cam.up, zc)), yc = cross(zc, xc);
view = (p) => [dot(p, xc), dot(p, yc), dot(p, zc)];
}
const lift = (model.lift || 0) * size;
const flat = (p) => { const k = k0 / (dist - p[2]); return [w / 2 + p[0] * k, (o.h || size) / 2 - p[1] * k + lift]; };
const paint = (q, colour, shrink) => {
const c = mid(q);
ctx.beginPath();
q.forEach((p, i) => { const xy = flat(add(c, mul(sub(p, c), shrink))); if (i) ctx.lineTo(xy[0], xy[1]); else ctx.moveTo(xy[0], xy[1]); });
ctx.closePath();
ctx.fillStyle = colour;
ctx.fill();
};
const a = o.anim, list = [], H = model.layered;
let cam = null, slab = null;
if (H) {
const v = [0, 0, dist], x0 = v[0], y0 = v[1] * cp + v[2] * sp, z0 = -v[1] * sp + v[2] * cp; // the eye, turned back into the puzzle's frame
cam = [x0 * cy - z0 * sy, y0, x0 * sy + z0 * cy];
slab = (h) => (h > 1 ? [0, 1, 2] : h < -1 ? [2, 1, 0] : h > H ? [0, 2, 1] : h < -H ? [2, 0, 1] : [0, 2, 1]); // far to near: the layer order seen from height h
}
for (let i = 0; i < model.st.length; i++) {
const s = model.st[i], c0 = mid(s.p);
const pt = a && partOf(a.mv, c0);
const q = (pt ? s.p.map((p) => rot(p, pt.axis, pt.ang * a.f)) : s.p).map(view), c = mid(q);
if (dot(cross(sub(q[1], q[0]), sub(q[2], q[0])), sub([0, 0, dist], c)) > 0) { // only what faces us
const e = { q, c: s.c, z: c[2], i };
if (H) {
const half = a && a.mv.slice ? (pt ? 1 : 0) : 0, up = pt && a.mv.slice ? rot([0, 1, 0], pt.axis, pt.ang * a.f) : [0, 1, 0];
const lay = c0[1] > H ? 2 : c0[1] < -H ? 0 : 1, order = slab(dot(cam, up));
const flat = Math.abs(unit(cross(sub(s.p[1], s.p[0]), sub(s.p[2], s.p[0])))[1]) > 0.5;
const far = a && a.mv.slice ? (dot(cam, a.mv.axis) > 0 ? half : 1 - half) : 0; // the half away from the eye first
e.key = far * 100 + order.indexOf(lay) * 10 + (flat ? 1 : 0);
}
list.push(e);
}
}
list.sort((x, y) => (H ? x.key - y.key : 0) || x.z - y.z);
if (H) for (const s of list) { paint(s.q, '#14161a', 1.02); if (s.c !== '#14161a') paint(s.q, s.c, 0.86); } // layer by layer: each layer covers the one behind it
else {
for (const s of list) paint(s.q, '#14161a', 1.02);
for (const s of list) paint(s.q, o.col ? o.col(s.i, s.c) : s.c, 0.86);
}
if (o.arrow) drawBand(ctx, o.arrow.map((p) => flat(view(p))), size / 26);
if (o.ring) for (const s of list) { // a ring on the stickers to check (the camera scan was unsure about them)
if (!o.ring(s.i)) continue;
const c = mid(s.q), q = s.q.map((p) => flat(add(c, mul(sub(p, c), 0.8))));
for (const [lw, col] of o.ringLesson ? [[Math.max(3, size * 0.026), 'rgba(12,14,22,0.92)'], [Math.max(1.2, size * 0.011), '#ffffff']] : [[Math.max(3, size * 0.012), '#ffffff'], [Math.max(1, size * 0.004), '#14161a']]) {
ctx.beginPath(); q.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]))); ctx.closePath();
ctx.lineWidth = lw; ctx.strokeStyle = col; ctx.lineJoin = 'round'; ctx.stroke();
}
}
if (o.letters) { // a letter on every sticker, for people who cannot tell the colours apart
ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
for (const s of list) {
const t = o.letters[s.c];
if (!t) continue;
const pts = s.q.map(flat), c = pts.reduce((a, p) => [a[0] + p[0] / pts.length, a[1] + p[1] / pts.length], [0, 0]);
let area = 0; pts.forEach((p, i) => { const q = pts[(i + 1) % pts.length]; area += p[0] * q[1] - q[0] * p[1]; });
const px = Math.sqrt(Math.abs(area) / 2) * (t.length > 1 ? 0.42 : 0.6);
if (px < 5) continue;
ctx.font = '700 ' + px + 'px system-ui, sans-serif';
ctx.fillStyle = 'rgba(0,0,0,0.75)';
ctx.fillText(t, c[0], c[1]);
}
}
if (o.hits) for (const s of list) o.hits.push({ pts: s.q.map(flat), i: s.i }); // back to front: the last hit is the one on top
}
const LETTER = { '#f4f4f4': 'W', '#ffd500': 'Y', '#1faa4b': 'G', '#1565d8': 'B', '#d92b2b': 'R', '#ff8a1c': 'O', '#8e44c9': 'P', '#9aa0ac': 'Gy', '#8fd16a': 'LG', '#f48fb1': 'Pk', '#fff3b0': 'Cr', '#7ec8ff': 'LB' };
const PIC_GREY = '#5b616e';
const FACE_MOVES = { Megaminx: ['U', 'F', 'R', 'L', 'D', 'DL', 'BR', 'BL', 'DBR', 'DBL', 'DB', 'Bo'], Pyraminx: ['U', 'L', 'R', 'B', 'u', 'l', 'r', 'b'] };
const PIECES = {};
function pieces(name) { // stickers that every face turn moves together are one piece
if (PIECES[name]) return PIECES[name];
const m = MODEL[name](), home = m.st.map((x) => mid(x.p)), sig = home.map(() => '');
for (const f of FACE_MOVES[name]) { const mv = m.read(f); home.forEach((h, i) => { sig[i] += partOf(mv, h) ? 1 : 0; }); }
const ids = new Map(), of = sig.map((k) => { if (!ids.has(k)) ids.set(k, ids.size); return ids.get(k); });
const list = [...ids.keys()].map(() => []);
of.forEach((pc, i) => list[pc].push(i));
const cols = list.map((l) => l.map((i) => LETTER[m.st[i].c]));
const out = { of, list, cols, home, name: cols.map((c) => [...new Set(c)].sort().join('-')) };
if (name === 'Pyraminx') { const tipMv = ['u', 'l', 'r', 'b'].map((t) => m.read(t)); out.cent = (pc) => list[pc].length === 3 && !tipMv.some((mv) => partOf(mv, home[list[pc][0]])); } // a centre: the big corner's piece that a tip turn does not move
return (PIECES[name] = out);
}
const sameSet = (a, b) => a.length === b.length && a.every((x) => b.includes(x));
function pieceTest(name, rules) { // which pieces a mask shows in colour
const P = pieces(name), rs = String(rules || 'all').split(/\s+/).filter(Boolean);
return (pc) => rs.some((r) => {
const c = [...new Set(P.cols[pc])];
if (r === 'all') return true;
if (r === 'c') return P.list[pc].length === 1 || (name === 'Pyraminx' && P.list[pc].length === 3 && c.length === 3 && P.cent && P.cent(pc));
if (r.endsWith('*')) return c.includes(r.slice(0, -1));
if (r.includes('+')) { const ok = r.split('+'); return c.every((x) => ok.includes(x)); }
return sameSet(c, r.split('-'));
});
}
function pieceAt(name, label) { const P = pieces(name), want = label.split('-'); return P.list.findIndex((l, pc) => sameSet([...new Set(P.cols[pc])], want)); }
function cornerCam(m, side, low) { // low: look from a little below, so the bottom faces show
if (!m.read('F')) { // Pyraminx: look at the front face (U, L and R corners), from a little above (or below)
const up = [0, 1, 0], nF = unit([0, 1 / 3, 2 * Math.SQRT2 / 3]), turn = side === 'L' ? -0.55 : 0.55; // a little from the right (side 'L': from the left), so two faces show
const eye = unit(add(add(nF, mul([1, 0, 0], turn)), mul(up, low ? -0.45 : 0.35)));
return { eye, up: unit(sub(up, mul(eye, dot(up, eye)))) };
}
const read = (t) => m.read(t).axis, nU = read('U'), nA = side === 'L' ? read('L') : read('F'), nB = side === 'L' ? read('F') : read('R');
let up = unit(cross(nA, nB)); if (dot(up, nU) < 0) up = mul(up, -1);
const eye = unit(add(add(nA, nB), mul(up, low ? -0.75 : 0.55)));
return { eye, up: unit(sub(up, mul(eye, dot(up, eye)))) };
}
function bandPts(m, mv, eye) {
const inPart = m.st.filter((x) => partOf(mv, mid(x.p))), ax = mv.axis;
let hs = 0, rr = 0; const pts = [].concat(...inPart.map((x) => x.p));
for (const p of pts) hs += dot(p, ax);
hs /= pts.length;
for (const p of pts) rr = Math.max(rr, Math.sqrt(Math.max(0, dot(p, p) - dot(p, ax) ** 2)));
const c0 = mul(ax, Math.max(hs, ...pts.map((p) => dot(p, ax))) * 0.55 + hs * 0.45);
let u = sub(eye, mul(ax, dot(eye, ax))); if (dot(u, u) < 1e-6) u = cross(ax, [0.3, 1, 0.2]); u = unit(u);
const k = Math.abs(mv.q || 1), span = Math.min(200, 70 + 45 * k) * DEG, sgn = mv.ang > 0 ? 1 : -1, out = [];
for (let i = 0; i <= 40; i++) out.push(add(c0, rot(mul(u, rr * 1.04), ax, sgn * span * (i / 40 - 0.5))));
return out;
}
function drawBand(ctx, sp, unitPx) {
const n = sp.length, head = unitPx * 0.85, wide = unitPx * 0.62;
const dx = sp[n - 1][0] - sp[n - 4][0], dy = sp[n - 1][1] - sp[n - 4][1], l = Math.hypot(dx, dy) || 1, ux = dx / l, uy = dy / l;
const e = sp[n - 1], b = [e[0] - ux * head, e[1] - uy * head];
const line = () => { ctx.beginPath(); ctx.moveTo(sp[0][0], sp[0][1]); for (let i = 1; i < n - 3; i++) ctx.lineTo(sp[i][0], sp[i][1]); ctx.lineTo(b[0], b[1]); };
const tip = () => { ctx.beginPath(); ctx.moveTo(e[0] + ux * unitPx * 0.12, e[1] + uy * unitPx * 0.12); ctx.lineTo(b[0] - uy * wide, b[1] + ux * wide); ctx.lineTo(b[0] + uy * wide, b[1] - ux * wide); ctx.closePath(); };
ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
line(); ctx.strokeStyle = 'rgba(12,14,22,0.92)'; ctx.lineWidth = Math.max(3, unitPx * 0.42); ctx.stroke();
tip(); ctx.fillStyle = 'rgba(12,14,22,0.92)'; ctx.strokeStyle = 'rgba(12,14,22,0.92)'; ctx.lineWidth = Math.max(2, unitPx * 0.26); ctx.fill(); ctx.stroke();
line(); ctx.strokeStyle = '#ffffff'; ctx.lineWidth = Math.max(1.5, unitPx * 0.2); ctx.stroke();
tip(); ctx.fillStyle = '#ffffff'; ctx.fill();
ctx.restore();
}
function lessonModel(fr) { const m = MODEL[fr.pz](); parse(fr.pz, fr.s || '').forEach((mv) => applyMove(m, mv)); return m; }
function lessonPic(ctx, w, h, fr, anim) {
const name = fr.pz, m = lessonModel(fr), P = pieces(name), show = pieceTest(name, fr.mask);
const mv = fr.turn ? parse(name, fr.turn)[0] : null, cam = cornerCam(m, fr.side, fr.low);
const ring = new Set([].concat(...(fr.ring || []).map((r) => P.list[pieceAt(name, r)] || [])));
const lit = (i) => show(P.of[i]) && (!mv || fr.full || !!partOf(mv, mid(m.st[i].p)));
const o = { w, h, cam, col: (i, c) => (lit(i) ? c : PIC_GREY), ring: (i) => ring.has(i), ringLesson: true, arrow: mv && !anim ? bandPts(m, mv, cam.eye) : null };
if (anim) { o.anim = anim; o.arrow = anim.f < 0.02 ? bandPts(m, anim.mv, cam.eye) : null; }
draw3D(ctx, Math.min(w, h) * 0.84 * (fr.zoom || 1), m, false, o);
return m;
}
const SOLVERS = {};
function solver(name) {
if (name === 'Megaminx') return window.MegaSolver; // its own file: megasolver.js
if (SOLVERS[name]) return SOLVERS[name];
const base = MODEL[name](), home = base.st.map((s) => mid(s.p)), n = home.length, face = base.st.map((s) => s.c);
const slot = (c) => home.findIndex((h) => Math.abs(h[0] - c[0]) + Math.abs(h[1] - c[1]) + Math.abs(h[2] - c[2]) < 1e-6);
const permOf = (t) => { const m = MODEL[name](); applyMove(m, m.read(t)); return m.st.map((s) => slot(mid(s.p))); }; // the sticker at i goes to perm[i]
const moves = [];
for (const b of name === 'Pyraminx' ? 'ULRB' : 'RULB') for (const s of ['', "'"]) moves.push({ t: b + s, p: permOf(b + s), ax: b });
const tips = name === 'Pyraminx' ? ['u', 'l', 'r', 'b'].map((t) => ({ t, opts: [[t, permOf(t)], [t + "'", permOf(t + "'")]] })) : [];
const tipSlot = new Set();
for (const tip of tips) { tip.at = tip.opts[0][1].map((to, i) => (to !== i ? i : -1)).filter((i) => i >= 0); tip.at.forEach((i) => tipSlot.add(i)); }
const keep = home.map((_, i) => i).filter((i) => !tipSlot.has(i));
const apply = (st, p) => { const o = new Array(n); for (let i = 0; i < n; i++) o[p[i]] = st[i]; return o; };
const key = (st) => { const seen = new Map(); let s = ''; for (const i of keep) { let c = seen.get(st[i]); if (c === undefined) { c = seen.size; seen.set(st[i], c); } s += c; } return s; };
let table = null;
function build() {
table = new Map();
let level = [{ st: face, last: '' }];
table.set(key(face), 0);
for (let d = 1; d <= 6; d++) {
const next = [];
for (const x of level) for (const m of moves) {
if (m.ax === x.last) continue;
const st = apply(x.st, m.p), k = key(st);
if (!table.has(k)) { table.set(k, d); next.push({ st, last: m.ax }); }
}
level = next;
}
}
const colours = [...new Set(face)], per = n / colours.length;
function solve(paint) {
if (paint.some((c) => !c)) return { error: 'empty' };
if (colours.some((c) => paint.filter((x) => x === c).length !== per)) return { error: 'count' };
if (!table) build();
let level = [{ st: paint, path: [], last: '' }], found = null;
const seen = new Set([key(paint)]);
for (let d = 0; d <= 5 && !found; d++) {
for (const x of level) { const m = table.get(key(x.st)); if (m !== undefined && (!found || m < found.m)) found = { x, m }; }
if (found || d === 5) break;
const next = [];
for (const x of level) for (const m of moves) {
if (m.ax === x.last) continue;
const st = apply(x.st, m.p), k = key(st);
if (!seen.has(k)) { seen.add(k); next.push({ st, path: x.path.concat(m.t), last: m.ax }); }
}
level = next;
}
if (!found) return { error: 'impossible' };
let st = found.x.st; const out = found.x.path.slice();
for (let left = found.m; left > 0; left--) {
const m = moves.find((mv) => table.get(key(apply(st, mv.p))) === left - 1);
st = apply(st, m.p); out.push(m.t);
}
const col = {}; // the colour each side ended up with
for (const i of keep) { if (col[face[i]] === undefined) col[face[i]] = st[i]; else if (col[face[i]] !== st[i]) return { error: 'impossible' }; }
const tipMoves = [];
for (const tip of tips) {
const fits = (s) => tip.at.every((i) => s[i] === col[face[i]]);
if (fits(st)) continue;
const o = tip.opts.find(([, p]) => fits(apply(st, p)));
if (!o) return { error: 'tip' };
tipMoves.push(o[0]);
}
return { moves: out, tips: tipMoves };
}
let parts = null, ways = null, fitsAny = true;
function setup() {
const sig = home.map((_, i) => moves.concat(tips.flatMap((t) => t.opts.map(([t2, p]) => ({ t: t2, p })))).map((m) => (m.p[i] !== i ? 1 : 0)).join(''));
const groups = new Map();
sig.forEach((s, i) => { if (!groups.has(s)) groups.set(s, []); groups.get(s).push(i); }); // stickers that always move together are one piece
parts = [...groups.values()].map((g) => {
if (g.length === 3) { // clockwise as seen from outside
const o = add(add(home[g[0]], home[g[1]]), home[g[2]]);
if (dot(cross(sub(home[g[1]], home[g[0]]), sub(home[g[2]], home[g[0]])), o) > 0) g = [g[0], g[2], g[1]];
}
return { at: g, sides: g.map((i) => colours.indexOf(face[i])), fixed: name === 'Pyraminx' && g.length === 3 }; // Pyraminx corners and tips never leave their place
});
ways = [];
const rec = (a) => { if (a.length === colours.length) { ways.push(a.slice()); return; } for (let c = 0; c < colours.length; c++) if (!a.includes(c)) { a.push(c); rec(a); a.pop(); } };
rec([]);
}
function deduce(paint, manual) {
if (!parts) setup();
const st = paint.map((v, i) => (manual[i] ? colours.indexOf(v) : -1)), nc = colours.length;
for (let again = true; again;) {
again = false;
const left = colours.map((_, c) => per - st.filter((v) => v === c).length);
const can = new Array(n).fill(0); // per sticker: the colours it could still have, as bits
let any = false;
for (const way of ways) {
const fit = [], used = new Set();
let ok = true;
for (let l = 0; l < parts.length && ok; l++) {
const P = parts[l], len = P.at.length, list = [];
let full = true; for (const s of P.at) if (st[s] < 0) full = false;
for (let q = 0; q < parts.length; q++) {
const Q = parts[q];
if (Q.at.length !== len || Q.fixed !== P.fixed || (P.fixed && q !== l)) continue;
for (let a = 0; a < len; a++) {
let good = true, bits = [];
for (let k = 0; k < len && good; k++) { const col = way[Q.sides[(k - a + len) % len]]; if (st[P.at[k]] >= 0 ? st[P.at[k]] !== col : left[col] <= 0) good = false; bits.push(col); }
if (good) list.push({ q, bits });
}
}
if (!list.length) ok = false;
if (full && len > 1 && list.length && list.every((x) => x.q === list[0].q)) { if (used.has(list[0].q)) ok = false; used.add(list[0].q); }
fit.push({ list, full });
}
if (!ok) continue;
const mine = fit.map((f, l) => (f.full || parts[l].at.length === 1 ? f.list : f.list.filter((x) => !used.has(x.q))));
if (mine.some((x) => !x.length)) continue;
any = true;
mine.forEach((list, l) => { for (const x of list) x.bits.forEach((col, k) => { can[parts[l].at[k]] |= 1 << col; }); });
}
fitsAny = any;
if (!any) break; // what was entered fits no puzzle: fill nothing
for (let i = 0; i < n; i++) if (st[i] < 0 && can[i] && !(can[i] & (can[i] - 1))) { st[i] = 31 - Math.clz32(can[i]); again = true; }
}
const open = colours.map((_, c) => c).filter((c) => st.filter((v) => v === c).length < per);
if (open.length === 1) for (let i = 0; i < n; i++) if (st[i] < 0) st[i] = open[0];
return st.map((v) => (v < 0 ? null : colours[v]));
}
const possible = (paint) => { fitsAny = true; deduce(paint, paint.map(Boolean)); return fitsAny; }; // can these stickers be part of a real puzzle?
return (SOLVERS[name] = { size: n, colours, per, solve, deduce, possible });
}
const PINS = { UR: ['UR'], DR: ['DR'], DL: ['DL'], UL: ['UL'], U: ['UL', 'UR'], R: ['UR', 'DR'], D: ['DL', 'DR'], L: ['UL', 'DL'], ALL: ['UL', 'UR', 'DL', 'DR'] };
const PINPOS = { UL: [0, 0], UR: [0, 1], DL: [1, 0], DR: [1, 1] }; // row, column of the pin's top-left dial
function clockRun(scramble) {
let front = new Array(9).fill(0), back = new Array(9).fill(0);
for (const t of scramble.split(/\s+/).filter(Boolean)) {
if (t === 'y2') { const x = front; front = back; back = x; continue; }
const m = /^(UR|DR|DL|UL|ALL|U|R|D|L)(\d)([+-])$/.exec(t);
if (!m) continue;
const n = parseInt(m[2], 10) * (m[3] === '+' ? 1 : -1), moved = new Set();
for (const pin of PINS[m[1]]) {
const [r, c] = PINPOS[pin];
for (const d of [r * 3 + c, r * 3 + c + 1, r * 3 + c + 3, r * 3 + c + 4]) moved.add(d);
const corner = r * 6 + (1 - c) * 2; // the same corner wheel on the other side (left and right swap)
back[corner] = (back[corner] - n + 24) % 12;
}
for (const d of moved) front[d] = (front[d] + n + 24) % 12;
}
return { front, back };
}
function clockScramble(rnd) {
const amount = () => { const n = Math.floor(rnd() * 12) - 5; return Math.abs(n) + (n < 0 ? '-' : '+'); };
const out = ['UR', 'DR', 'DL', 'UL', 'U', 'R', 'D', 'L', 'ALL'].map((p) => p + amount());
out.push('y2');
for (const p of ['U', 'R', 'D', 'L', 'ALL']) out.push(p + amount());
return out.join(' ');
}
function drawClock(ctx, size, scramble, flip) {
const s = clockRun(scramble), dials = flip ? s.back : s.front, c = size / 2, R0 = size * 0.47, step = size * 0.29, r = size * 0.115;
ctx.beginPath();
ctx.arc(c, c, R0, 0, 2 * Math.PI);
ctx.fillStyle = flip ? '#8fb4e8' : '#274b8f';
ctx.fill();
for (let i = 0; i < 9; i++) {
const x = c + (i % 3 - 1) * step, y = c + (Math.floor(i / 3) - 1) * step, a = dials[i] * 30 * DEG;
ctx.beginPath();
ctx.arc(x, y, r, 0, 2 * Math.PI);
ctx.fillStyle = flip ? '#274b8f' : '#dfe9fb';
ctx.fill();
ctx.beginPath();
ctx.moveTo(x, y - r);
ctx.lineTo(x, y - r * 0.72);
ctx.strokeStyle = '#d92b2b';
ctx.lineWidth = Math.max(1, size / 70);
ctx.stroke();
ctx.beginPath();
ctx.moveTo(x, y);
ctx.lineTo(x + Math.sin(a) * r * 0.86, y - Math.cos(a) * r * 0.86);
ctx.strokeStyle = flip ? '#ffffff' : '#14161a';
ctx.lineWidth = Math.max(1.5, size / 45);
ctx.lineCap = 'round';
ctx.stroke();
}
for (const dx of [-0.5, 0.5]) for (const dy of [-0.5, 0.5]) {
ctx.beginPath();
ctx.arc(c + dx * step, c + dy * step, size * 0.022, 0, 2 * Math.PI);
ctx.fillStyle = '#ffd500';
ctx.fill();
}
}
function sq1Scramble(rnd, len) {
const m = square1(), out = [];
for (let n = 0; n < (len || 12); n++) {
const ok = [];
for (let x = -5; x <= 6; x++) for (let y = -5; y <= 6; y++) {
if (!x && !y && n) continue; // two slices in a row would undo each other
if (!x && !y) { ok.push([0, 0]); continue; }
const t = m.read('(' + x + ',' + y + ')'), test = { st: m.st.map((s) => ({ p: s.p.slice() })) };
applyMove(test, t);
if (m.can(test, m.read('/'))) ok.push([x, y]);
}
const [x, y] = ok[Math.floor(rnd() * ok.length)];
if (x || y) { const t = m.read('(' + x + ',' + y + ')'); applyMove(m, t); out.push(t.text); }
applyMove(m, m.read('/'));
out.push('/');
}
return out.join(' ');
}
const MODEL = { 'Square-1': square1, Skewb: skewb, 'Skewb-S': () => skewb(true), Pyraminx: pyraminx, Megaminx: megaminx, 'Megaminx-S': () => megaminx(true) };
window.Puzzles = {
has: (name) => !!MODEL[name] || name === 'Clock',
parse, start, applyMove, invert, solved, solver,
can: (model, mv) => !model.can || model.can(model, mv), // false when a corner blocks the move (Square-1 slice)
canAll: (model, moves) => { const m = { st: model.st.map((s) => ({ c: s.c, p: s.p.slice(), inner: s.inner })), can: model.can }; for (const mv of moves) { if (m.can && !m.can(m, mv)) return false; applyMove(m, mv); } return true; },
applyMoves: (model, moves) => moves.forEach((mv) => applyMove(model, mv)),
render: (ctx, w, h, model, o) => draw3D(ctx, Math.min(w, h) * ((o && o.zoom) || 1), model, false, Object.assign({ w, h }, o)),
draw(ctx, size, name, scramble, flip) {
if (MODEL[name]) { const model = MODEL[name](); parse(name, scramble, true).forEach((mv) => applyMove(model, mv)); draw3D(ctx, size, model, flip); }
else if (name === 'Clock') drawClock(ctx, size, scramble, flip);
},
scramble: (name, rnd, len) => (name === 'Clock' ? clockScramble(rnd) : name === 'Square-1' ? sq1Scramble(rnd, len) : ''),
dragMove(model, i, dx, dy, w, h, o, moves) {
const s = model.st[i];
if (!s) return null;
o = o || {};
const size = Math.min(w, h) * (o.zoom || 1), yaw = o.yaw === undefined ? -0.45 : o.yaw, pitch = o.pitch === undefined ? 0.45 : o.pitch;
const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch), dist = 14, k0 = size * 0.46 / model.r * dist;
const flat = (p) => { const x = p[0] * cy + p[2] * sy, z0 = -p[0] * sy + p[2] * cy, y = p[1] * cp - z0 * sp, z = p[1] * sp + z0 * cp, k = k0 / (dist - z); return [x * k, -y * k]; };
const c = mid(s.p), at = flat(c), len = Math.hypot(dx, dy);
if (!len) return null;
let best = null;
for (const mv of moves) {
const pt = partOf(mv, c);
if (!pt) continue;
const to = flat(rot(c, pt.axis, pt.ang * 0.08)), ex = to[0] - at[0], ey = to[1] - at[1], el = Math.hypot(ex, ey);
if (el < 0.02 * size * 0.08) continue; // the sticker hardly moves on the screen with this turn (it sits on the turning axis)
const cos = (ex * dx + ey * dy) / (el * len), count = model.st.filter((x) => partOf(mv, mid(x.p))).length;
if (!best || cos > best.cos + 0.03 || (Math.abs(cos - best.cos) <= 0.03 && count < best.count)) best = { mv, cos, count }; // nearly the same: the smaller part (a tip rather than two layers)
}
return best && best.cos > 0.55 ? best.mv : null;
},
lessonPic, lessonModel, pieces, pieceAt, pieceTest,
_test: { MODEL, clockRun, mid, dot, SQ1, partOf, rot, unit, cross, sub, add, mul },
};
})();
;
(function (root) {
'use strict';
const window = root;
const P = { plain: false };
const PRINT_FILL = { '#5d6470': '#9AA0AB', '#a3a8b3': '#9AA0AB', '#9aa0ac': '#9AA0AB', '#14161a': '#1B2030' }; // lighter "does not matter" grey, plastic
const PATTERN = { '#1565d8': 'dots', '#1faa4b': 'lines', '#ff8a1c': 'ring' }; // blue, green, orange get a texture so they differ in greyscale
let uid = 0;
const f2 = (v) => (P.plain ? Math.round(v * 10) / 10 : Math.round(v * 100) / 100).toString(); // on screen (plain) one decimal is enough at this size
function SvgCtx(w, h) {
this.w = w; this.h = h; this.out = []; this.d = ''; this.stack = [];
this.fillStyle = '#000'; this.strokeStyle = '#000'; this.lineWidth = 1; this.lineJoin = 'miter'; this.lineCap = 'butt';
this.globalAlpha = 1; this.dash = []; this.font = ''; this.textAlign = 'left'; this.textBaseline = 'alphabetic'; this.id = 'p' + (++uid);
}
SvgCtx.prototype = {
beginPath() { this.d = ''; this.bb = [1e9, 1e9, -1e9, -1e9]; },
pt(x, y) { const b = this.bb || (this.bb = [1e9, 1e9, -1e9, -1e9]); b[0] = Math.min(b[0], x); b[1] = Math.min(b[1], y); b[2] = Math.max(b[2], x); b[3] = Math.max(b[3], y); },
moveTo(x, y) { this.pt(x, y); this.d += 'M' + f2(x) + ' ' + f2(y); }, lineTo(x, y) { this.pt(x, y); this.d += 'L' + f2(x) + ' ' + f2(y); },
closePath() { this.d += 'Z'; },
rect(x, y, w, h) { this.pt(x, y); this.pt(x + w, y + h); this.d += 'M' + f2(x) + ' ' + f2(y) + 'h' + f2(w) + 'v' + f2(h) + 'h' + f2(-w) + 'Z'; },
roundRect(x, y, w, h, r) {
this.pt(x, y); this.pt(x + w, y + h); r = Math.min(Array.isArray(r) ? r[0] : r, w / 2, h / 2);
const A = (ex, ey) => 'A' + f2(r) + ' ' + f2(r) + ' 0 0 1 ' + f2(ex) + ' ' + f2(ey);
this.d += 'M' + f2(x + r) + ' ' + f2(y) + 'H' + f2(x + w - r) + A(x + w, y + r) + 'V' + f2(y + h - r) + A(x + w - r, y + h) + 'H' + f2(x + r) + A(x, y + h - r) + 'V' + f2(y + r) + A(x + r, y) + 'Z';
},
arc(x, y, r, a0, a1) {
this.pt(x - r, y - r); this.pt(x + r, y + r);
if (Math.abs(a1 - a0) >= Math.PI * 2 - 1e-6) { this.d += 'M' + f2(x - r) + ' ' + f2(y) + 'a' + f2(r) + ' ' + f2(r) + ' 0 1 0 ' + f2(2 * r) + ' 0a' + f2(r) + ' ' + f2(r) + ' 0 1 0 ' + f2(-2 * r) + ' 0Z'; return; }
const sx = x + r * Math.cos(a0), sy = y + r * Math.sin(a0), ex = x + r * Math.cos(a1), ey = y + r * Math.sin(a1);
this.d += (this.d ? 'L' : 'M') + f2(sx) + ' ' + f2(sy) + 'A' + f2(r) + ' ' + f2(r) + ' 0 ' + (a1 - a0 > Math.PI ? 1 : 0) + ' 1 ' + f2(ex) + ' ' + f2(ey);
},
setLineDash(a) { this.dash = a || []; },
save() { this.stack.push([this.fillStyle, this.strokeStyle, this.lineWidth, this.globalAlpha, this.dash, this.lineJoin, this.lineCap]); },
restore() { const s = this.stack.pop(); if (s) [this.fillStyle, this.strokeStyle, this.lineWidth, this.globalAlpha, this.dash, this.lineJoin, this.lineCap] = s; },
clearRect() {}, translate() {}, scale() {}, setTransform() {}, fillText() {},
col(c) { c = String(c).toLowerCase(); return (!P.plain && PRINT_FILL[c]) || c; },
alpha() { return this.globalAlpha < 0.999 ? ' opacity="' + f2(this.globalAlpha) + '"' : ''; },
fill() {
if (!this.d) return;
const raw = String(this.fillStyle).toLowerCase();
this.lastFill = this.d; this.lastCol = raw;
this.out.push('<path d="' + this.d + '" fill="' + this.col(raw) + '"' + this.alpha() + '/>');
if (!P.plain && PATTERN[raw] && this.bb) this.out.push(this.texture(PATTERN[raw]));
},
texture(kind) {
const s = this.w / 100, b = this.bb, id = this.id + 'c' + (this.nc = (this.nc || 0) + 1), parts = [];
const clip = '<clipPath id="' + id + '"><path d="' + this.d + '"/></clipPath>';
if (kind === 'dots') {
const g = 3.2 * s, r = 0.9 * s;
for (let y = Math.floor(b[1] / g) * g + g / 2; y < b[3]; y += g) for (let x = Math.floor(b[0] / g) * g + g / 2; x < b[2]; x += g) parts.push('M' + f2(x - r) + ' ' + f2(y) + 'a' + f2(r) + ' ' + f2(r) + ' 0 1 0 ' + f2(2 * r) + ' 0a' + f2(r) + ' ' + f2(r) + ' 0 1 0 ' + f2(-2 * r) + ' 0Z');
return clip + '<path clip-path="url(#' + id + ')" fill="#fff" fill-opacity=".82" d="' + parts.join('') + '"/>';
}
if (kind === 'lines') {
const g = 3 * s, hh = 1.1 * s;
for (let y = Math.floor(b[1] / g) * g + 0.95 * s; y < b[3]; y += g) parts.push('M' + f2(b[0]) + ' ' + f2(y) + 'H' + f2(b[2]) + 'v' + f2(hh) + 'H' + f2(b[0]) + 'Z');
return clip + '<path clip-path="url(#' + id + ')" fill="#fff" fill-opacity=".78" d="' + parts.join('') + '"/>';
}
const g = 4 * s, span = (b[2] - b[0]) + (b[3] - b[1]);
for (let t = Math.floor((b[0] + b[1]) / g) * g; t < b[0] + b[1] + span + g; t += g) parts.push('M' + f2(t - b[3]) + ' ' + f2(b[3]) + 'L' + f2(t - b[1]) + ' ' + f2(b[1]));
return clip + '<path clip-path="url(#' + id + ')" fill="none" stroke="#6a3000" stroke-opacity=".6" stroke-width="' + f2(0.75 * s) + '" d="' + parts.join('') + '"/>';
},
stroke() {
if (!this.d) return;
const raw = String(this.strokeStyle).toLowerCase();
if (this.d === this.lastFill && raw === this.lastCol && raw !== '#14161a') return; // a sticker's own edge, drawn to hide gaps on screen: not needed on paper
this.out.push('<path d="' + this.d + '" fill="none" stroke="' + this.col(raw) + '" stroke-width="' + f2(this.lineWidth) + '" stroke-linejoin="' + this.lineJoin + '" stroke-linecap="' + this.lineCap + '"' +
(this.dash.length ? ' stroke-dasharray="' + this.dash.map(f2).join(' ') + '"' : '') + this.alpha() + '/>');
},
packed() {
if (!P.plain) return this.out.join('');
const els = [], re = /^<path d="([^"]*)" (.*?)\/>$/;
for (const s of this.out) {
const m = re.exec(s), last = els[els.length - 1];
if (!m) { els.push({ raw: s }); continue; }
let d = m[1], attrs = m[2];
if (last && !last.raw && last.d === d && / fill="none" stroke=/.test(' ' + attrs) && /^fill="[^"]*"( opacity="[^"]*")?$/.test(last.attrs)) {
last.attrs = last.attrs.replace(/^fill="[^"]*"/, (f) => f) + ' ' + attrs.replace(/^fill="none" /, ''); last.both = true; continue;
}
els.push({ d, attrs });
}
const merged = [];
for (const e of els) {
const last = merged[merged.length - 1];
const same = (a) => { const f = /^fill="([^"]*)"/.exec(a), k = / stroke="([^"]*)"/.exec(a); return !k || (f && f[1] === k[1]) || (f && f[1] === 'none'); }; // painting order inside one path cannot show
if (last && !last.raw && !e.raw && last.attrs === e.attrs && !/opacity|stroke-dasharray/.test(e.attrs) && same(e.attrs)) { last.d += e.d; continue; }
merged.push(Object.assign({}, e));
}
return merged.map((e) => e.raw || '<path d="' + e.d + '" ' + e.attrs + '/>').join('');
},
svg(extra) { return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + this.w + ' ' + this.h + '"' + (P.plain ? ' width="' + this.w + '" height="' + this.h + '"' : '') + '>' + this.packed() + (extra || '') + '</svg>'; },
};
const C = window.Cube, Z = window.Puzzles;
const ISO = { Beginner: 1, Cross: 1, F2L: 1, 'Advanced-F2L': 1, 'Expert-F2L': 1, 'Winter-Variation': 1, 'Summer-Variation': 1, VLS: 1, VHLS: 1, ZBLS: 1, CLS: 1, ELS: 1, 'Mehta-6CO': 1, TSLE: 1, TTLL: 1, ZZ: 1, Petrus: 1, Mehta: 1, Heise: 1, FMC: 1, 'BLD-3style': 1, Patterns: 1, CMLL: 1, 'CMLL-OH': 1, '2-Look-CMLL': 1, SBLS: 1, LSE: 1, EOLR: 1, Roux: 1, CFOP2: 1, BLD: 1 };
const MASK = { Cross: 'cross', F2L: 'f2l', 'Winter-Variation': 'oll', 'Summer-Variation': 'oll', '2-Look-OLL': 'oll', OLL: 'oll' };
function parseFor(set, k, text) {
if (!set.puzzle) { const mv = C.parseAlg(text, set.size || 3); if (k.pre) mv.pre = C.parseAlg(k.pre, set.size || 3); if (set.anchor) mv.anchor = set.anchor; return mv; }
const name = set.model || set.puzzle, mv = Z.parse(name, text), alg = k.a.find((x) => x.m === text);
mv.puz = name; mv.end = (alg && alg.end) || k.end || ''; mv.alt = !!set.alt;
return mv;
}
const cache = new WeakMap();
P.arrowMark = null;
P.picture = function (set, k, opts) {
opts = opts || {};
const key = [opts.size, opts.view, !!opts.marks, !!opts.arrows, !!P.plain].join('|'), m = cache.get(k) || new Map();
cache.set(k, m);
if (!m.has(key)) m.set(key, draw(set, k, opts));
const r = m.get(key);
P.arrowMark = r.mark;
return r.svg;
};
function draw(set, k, opts) {
const size = opts.size || 100, ctx = new SvgCtx(size, size), id = set.id || 'Beginner';
if (set.puzzle === 'Clock') { const mv = k.a[0].m; Z.draw(ctx, size, 'Clock', mv, false); return { svg: ctx.svg() }; }
if (set.puzzle) { const mv = parseFor(set, k, k.a[0].m); Z.render(ctx, size, size, Z.start(mv.puz, mv, mv.end, mv.alt), { zoom: 1.2 }); return { svg: ctx.svg() }; }
const moves = parseFor(set, k, k.a[0].m), n = set.size || 3;
const state = k.fwd ? C.solved(3) : C.startState(moves, n);
if (k.fwd) C.applyMoves(state, C.parseAlg(k.a[0].m, 3));
const mask = k.mask || MASK[id] || 'full';
const iso = opts.view === 'iso' || (opts.view !== 'top' && ((ISO[id] && !k.top) || n !== 3));
if (iso) {
const o = { yaw: -0.6, pitch: 0.5, scheme: 'yellow', mask, zoom: 1.05 };
if (opts.marks && !k.fwd && n === 3) { try { const p = C.movingPieces(state, moves, mask); if (p.length && p.length <= 3) o.marks = { pieces: p, alpha: 1, arrows: true, dest: true }; } catch (e) { /* no marks */ } }
C.draw3D(ctx, size, size, state, o);
return { svg: ctx.svg() };
}
C.drawTop(ctx, size, size, state, { scheme: 'yellow', mask });
const a = opts.arrows && (mask === 'full' || mask === 'cll') ? topArrows(state, moves, size, mask) : { svg: '' };
return { svg: ctx.svg(a.svg), mark: a.mark };
}
function topArrows(state, moves, w, mask) {
let pieces;
try { pieces = C.movingPieces(state, moves, mask || 'full'); } catch (e) { return { svg: '' }; }
const pad = w * 0.06, strip = w * 0.1, gap = w * 0.025, cell = (w - 2 * pad - 2 * strip - 4 * gap) / 3, x0 = pad + strip + gap;
const at = (p) => [x0 + (p[0] + 1) * (cell + gap) + cell / 2, x0 + (p[2] + 1) * (cell + gap) + cell / 2];
const list = pieces.filter((p) => p.from[1] === 1 && p.to[1] === 1 && (p.from[0] !== p.to[0] || p.from[2] !== p.to[2])).map((p) => ({ a: at(p.from), b: at(p.to) }));
const key = (p) => p.join(), seen = new Set(), arrows = [];
for (const x of list) {
const k1 = key(x.a) + '>' + key(x.b), k2 = key(x.b) + '>' + key(x.a);
if (seen.has(k2)) { arrows.find((y) => y.k === k2).both = true; continue; }
seen.add(k1); arrows.push({ k: k1, a: x.a, b: x.b, both: false });
}
const core = w * 0.022, casing = w * 0.05, head = w * 0.075, out = [];
let mark = null;
if (arrows[0]) { const r = arrows[0], mx = (r.a[0] + r.b[0]) / 2, my = (r.a[1] + r.b[1]) / 2, dx = r.b[0] - r.a[0], dy = r.b[1] - r.a[1], l = Math.hypot(dx, dy); mark = [(mx - dy / l * w * 0.09) / w * 100, (my + dx / l * w * 0.09) / w * 100]; }
for (const r of arrows) {
const dx = r.b[0] - r.a[0], dy = r.b[1] - r.a[1], l = Math.hypot(dx, dy), ux = dx / l, uy = dy / l, cut = cell * 0.22;
const A = [r.a[0] + ux * cut, r.a[1] + uy * cut], B = [r.b[0] - ux * cut, r.b[1] - uy * cut];
const tip = (P, sx, sy) => 'M' + f2(P[0]) + ' ' + f2(P[1]) + 'L' + f2(P[0] - sx * head - sy * head * 0.55) + ' ' + f2(P[1] - sy * head + sx * head * 0.55) + 'L' + f2(P[0] - sx * head + sy * head * 0.55) + ' ' + f2(P[1] - sy * head - sx * head * 0.55) + 'Z';
const sA = r.both ? [A[0] + ux * head * 0.8, A[1] + uy * head * 0.8] : A, sB = [B[0] - ux * head * 0.8, B[1] - uy * head * 0.8];
out.push({ line: 'M' + f2(sA[0]) + ' ' + f2(sA[1]) + 'L' + f2(sB[0]) + ' ' + f2(sB[1]), heads: tip(B, ux, uy) + (r.both ? tip(A, -ux, -uy) : '') });
}
const svg = out.map((o) => '<path d="' + o.line + '" stroke="#fff" stroke-width="' + f2(casing) + '" stroke-linecap="round"/><path d="' + o.heads + '" fill="#fff" stroke="#fff" stroke-width="' + f2(casing - core) + '" stroke-linejoin="round"/>').join('') +
out.map((o) => '<path d="' + o.line + '" stroke="#141A2B" stroke-width="' + f2(core) + '" stroke-linecap="round"/><path d="' + o.heads + '" fill="#141A2B"/>').join('');
return { svg, mark };
}
P.SvgCtx = SvgCtx; P.ISO = ISO; P.MASK = MASK;
root.TT_PICTURE = P;
})(typeof window !== 'undefined' ? window : globalThis);
;
(function () {
'use strict';
const Q = new URLSearchParams(location.search);
const E = {};
window.PRINT = E; // for the tests and the headless check
const LETTER_LANDS = ['US', 'CA', 'MX', 'PH', 'CL', 'CO', 'VE', 'PR', 'GT', 'CR', 'PA', 'DO', 'SV', 'NI', 'HN', 'BZ'];
const region = () => { for (const l of [].concat(navigator.languages || [], navigator.language || [])) { const m = /-([A-Za-z]{2})\b/.exec(l); if (m) return m[1].toUpperCase(); } return ''; };
E.paper = Q.get('paper') === 'letter' || (Q.get('paper') !== 'a4' && LETTER_LANDS.includes(region())) ? 'letter' : 'a4';
E.lang = (window.i18n && window.i18n.lang) || 'en';
document.documentElement.lang = E.lang;
document.documentElement.classList.add('paper-' + E.paper);
{ const st = document.createElement('style'); st.textContent = '@page{size:' + (E.paper === 'letter' ? '8.5in 11in' : '210mm 297mm') + ';margin:0}'; document.head.appendChild(st); } // (document.write is ignored in scripts that tt-load.js adds)
const { SETS, MORE, COURSES } = window.TT_SITE; // put together in data/site.js, the same as on the site
E.find = (kind, id) => (kind === 'course' ? COURSES.find((c) => (c.id || 'Beginner') === id) : SETS.find((s) => s.id === id)) || null;
E.cases = (set) => set.g.flatMap((g) => g.c);
const T = (s) => (window.i18n ? window.i18n.t(s) : s);
E.t = (key, ...args) => { let s = (window.TT_LANG && window.TT_LANG[key]) || key; args.forEach((a, i) => { s = s.split('{' + (i + 1) + '}').join(a); }); return s; };
E.tr = T;
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const h = (tag, cls, html) => { const el = document.createElement(tag); if (cls) el.className = cls; if (html !== undefined) el.innerHTML = html; return el; };
const P = window.TT_PICTURE, SvgCtx = P.SvgCtx, ISO = P.ISO, C = window.Cube;
E.picture = (set, k, opts) => { const svg = P.picture(set, k, opts); E.arrowMark = P.arrowMark; return svg; };
E.arrowMark = null;
E.isTopView = (set, k) => !set.puzzle && (set.size || 3) === 3 && !(ISO[set.id || 'Beginner'] && !k.top);
E.topSet = (set) => E.cases(set).length > 0 && E.cases(set).every((k) => E.isTopView(set, k));
E.alg = function (m) {
const parts = []; let depth = 0, cur = [];
for (const tok of m.trim().split(/\s+/)) {
cur.push(tok); depth += (tok.match(/[([]/g) || []).length - (tok.match(/[)\]]/g) || []).length;
if (depth <= 0) { parts.push(cur.join(' ')); cur = []; depth = 0; }
}
if (cur.length) parts.push(cur.join(' '));
return parts.map((p) => '<span class="mg">' + esc(p).replace(/([()[\]])/g, '<i>$1</i>') + '</span>').join(' ');
};
E.puzzleName = (set) => set.puzzle || (set.size && set.size !== 3 ? set.size + 'x' + set.size : '3x3');
E.legend = function (set) {
const algs = E.cases(set).flatMap((k) => k.a.slice(0, 2).map((a) => a.m)), all = ' ' + algs.join(' ').replace(/[()[\]]/g, ' $& ') + ' ';
const has = (re) => re.test(all), p = set.puzzle;
const letters = (list) => list.filter((l) => new RegExp('\\s' + l + "[0-9']*\\s").test(all)).join(' ');
if (p === 'Clock') return [['UR DR DL UL', E.t('The pins that are up: upper right, lower right, lower left, upper left')], ['UR3+', E.t('3 hours clockwise; with − the other way')], ['y2', E.t('turn the puzzle over')]];
if (!algs.length) return [];
if (p === 'Pyraminx') {
const out = [['R L U B', E.t('corner with the layer behind it, clockwise looking at the corner')]];
if (has(/\s[rlub]'?\s/)) out.push(['r l u b', E.t('only the small tip')]);
if (has(/\sDw/)) out.push(['Dw', E.t('everything below the top layer, clockwise seen from below')]);
out.push(["R'", E.t('the other way')]);
return out;
}
if (p === 'Skewb') {
const out = [[letters(['R', 'L', 'U', 'B', 'F']) || 'R L U B', E.t('turns that corner a third of a circle, clockwise looking at the corner')], ["R'", E.t('the other way')]];
if (has(/\s[xyz]['2]?\s/)) out.push(['x y z', E.t('turn the whole puzzle')]);
return out;
}
if (p === 'Megaminx') {
const out = [[letters(['U', 'R', 'F', 'L', 'BL', 'BR', 'D']) || 'U R F', E.t('turns that face a fifth of a circle, clockwise looking at it')], ["R'", E.t('the other way')]];
if (has(/\s[A-Z]+2'?\s/)) out.push(["U2 · U2'", E.t('two turns: U2 is U twice, U2\' is U\' twice')]);
if (has(/\s[xyz]['2]?\s/)) out.push(['x y', E.t('turn the whole puzzle')]);
return out;
}
if (p === 'Square-1') return [['(1,0)', E.t('the top one step clockwise, seen from above')], ['(0,1)', E.t('the bottom one step clockwise, seen from below')], ['(-1,0)', E.t('minus: the other way')], ['/', E.t('the right half turns half a circle')]];
const out = [['R L U D F B', E.t('R right · L left · U top · D bottom · F front · B back')], ['R', E.t('quarter turn clockwise, looking at that side')], ["R'", E.t('the other way')], ['R2', E.t('half turn')]];
const n = set.size || 3;
if (n > 3) {
if (has(/\s\d?[RLUDFB]w/)) out.push(['Rw', E.t('the two right layers together')]);
if (has(/\s\d[RLUDFB]w/)) out.push(['3Rw', E.t('the three right layers together')]);
if (has(/\s\d[RLUDFB](?!w)/)) out.push(['2R', E.t('only the second layer from the right')]);
} else if (has(/\s[rlufdb]['2]?\s|w/)) out.push(['r = Rw', E.t('two layers at once')]);
if (has(/\sM['2]?\s/)) out.push(['M', E.t('middle layer, turns like L')]);
if (has(/\sS['2]?\s/)) out.push(['S', E.t('middle layer, turns like F')]);
if (has(/\sE['2]?\s/)) out.push(['E', E.t('middle layer, turns like D')]);
if (has(/\s[xyz]['2]?\s/)) out.push(['x y z', E.t('turn the whole cube, like R / U / F')]);
if (/[([]/.test(algs.join(' '))) out.push(['( )', E.t('only to help reading')]);
return out;
};
E.holdText = function (set, both) {
if (!E.cases(set).length) return [];
if (set.puzzle) return [E.t('Pictures show the puzzle from the front, a little from above. Grey parts do not matter for the case.')];
const ks = E.cases(set), top = ks.filter((k) => E.isTopView(set, k)).length;
const flat = 'Yellow on top, front side towards you. Each picture shows the top from above; the thin strips round it are the side stickers.';
const iso = 'Pictures show the cube from the front right, with the top visible. Grey stickers do not matter yet.';
if (top === ks.length) return [E.t(both ? 'Yellow on top, front side towards you, as in the big picture of each case.' : flat)];
return top ? [E.t(iso), E.t(flat)] : [E.t(iso)];
};
E.flow = function (blocks, nextFrame) {
let frame = nextFrame(), last = null;
const over = (f) => f.scrollHeight > f.clientHeight + 1;
const itemsOf = (f, g) => [...f.children].filter((c) => c._group === g && !c._head);
for (let i = 0; i < blocks.length; i++) {
const b = blocks[i];
frame.appendChild(b.el);
if (!over(frame)) { last = b; continue; }
frame.removeChild(b.el);
const moved = [], here = b.head ? [] : itemsOf(frame, b.group);
const lastOfGroup = !blocks[i + 1] || blocks[i + 1].group !== b.group || blocks[i + 1].head;
const prev = here.length === 1 && here[0].previousElementSibling;
if (prev && prev._head && prev._group === b.group && frame.firstElementChild !== prev) moved.push(frame.removeChild(prev), frame.removeChild(here[0])); // no single case left alone under its heading
else if (!b.head && lastOfGroup && here.length >= 3 && here[here.length - 1] === frame.lastElementChild && here[here.length - 1].classList.contains('case')) moved.push(frame.removeChild(here[here.length - 1])); // and none alone at the top of the next column
while (frame.lastElementChild && frame.lastElementChild._head && frame.children.length > 1) moved.unshift(frame.removeChild(frame.lastElementChild));
frame = nextFrame();
if (!(moved[0] && moved[0]._start) && !b.start && b.cont && last && last.group === b.group) { const c = b.cont(); c._head = true; c._cont = true; c._group = b.group; frame.appendChild(c); }
for (const m of moved) frame.appendChild(m);
frame.appendChild(b.el);
last = b;
}
};
E.balance = function (cols) {
const frames = [...cols.children], full = cols.clientHeight;
const els = frames.flatMap((f) => [...f.children]).filter((el, i) => !el._cont || i === 0);
const over = (f) => f.scrollHeight > f.clientHeight + 1;
const fits = (H) => {
cols.style.flex = 'none'; cols.style.height = H + 'px';
frames.forEach((f) => { f.textContent = ''; });
let fi = 0;
for (const el of els) {
frames[fi].appendChild(el);
if (!over(frames[fi])) continue;
frames[fi].removeChild(el);
const mv = [];
while (frames[fi].lastElementChild && frames[fi].lastElementChild._head) mv.unshift(frames[fi].removeChild(frames[fi].lastElementChild));
if (++fi >= frames.length) return false;
mv.forEach((m) => frames[fi].appendChild(m));
frames[fi].appendChild(el);
if (over(frames[fi])) return false;
}
return true;
};
let lo = full * 0.15, hi = full;
for (let n = 0; n < 14; n++) { const mid = (lo + hi) / 2; if (fits(mid)) hi = mid; else lo = mid; }
if (!fits(Math.ceil(hi) + 2)) fits(full);
};
const block = (el, o) => { o = o || {}; el._head = !!o.head; el._group = o.group; el._start = !!o.start; return Object.assign({ el }, o); };
E.check = function () {
const bad = [];
document.querySelectorAll('.col, .head, .key, .read').forEach((f) => {
const fr = f.getBoundingClientRect();
f.querySelectorAll('.alg, h4, .gh, .nm, p, li, .mg').forEach((el) => {
const r = el.getBoundingClientRect();
if (r.right > fr.right + 1 || el.scrollWidth > el.clientWidth + 1) bad.push(el.textContent.slice(0, 40));
});
});
document.documentElement.setAttribute('data-overflow', String(bad.length));
document.documentElement.setAttribute('data-overflow-list', bad.slice(0, 10).join(' | '));
return bad;
};
const kind = Q.has('course') ? 'course' : 'set', id = Q.get(kind) || '';
const set = E.find(kind, id), course = kind === 'course';
E.set = set;
let info = null; // the short description the site shows for this item, handed over by the Print button
try { const x = JSON.parse(localStorage.getItem('tt-print') || 'null'); if (x && x.id === id) info = x; } catch (e) { /* ignore */ }
const SLOT = /^(Front|Back) (Right|Left)$/; // F2L labels name the slot; the main one is always the picture's slot
const pad2 = (n) => String(n).padStart(2, '0');
const title = () => T((info && info.name) || (set.id === undefined ? '3x3 beginner course' : set.n));
let both = false, hasArrows = false;
function pics(k) {
if (!both) return h('div', 'pic', E.picture(set, k, { arrows: true, marks: true, size: 190 }));
const el = h('div', 'pics');
el.append(h('div', 'pic iso', E.picture(set, k, { view: 'iso', size: 110 })), h('div', 'pic flat', E.picture(set, k, { view: 'top', arrows: true, size: 100 })));
return el;
}
function readBox() { // one case in 3D and flat, linked, with what the strips and arrows mean
const k = E.cases(set)[0], el = h('div', 'read');
const dot = (n, x, y) => '<span class="dot" style="left:' + x + '%;top:' + y + '%">' + n + '</span>';
const iso = E.picture(set, k, { view: 'iso', size: 110 }), flat = E.picture(set, k, { view: 'top', arrows: true, size: 100 }), mark = E.arrowMark;
el.innerHTML = '<h3>' + esc(E.t('How to read the pictures')) + '</h3><div class="rgrid">' +
'<figure><div class="pic iso">' + iso + '</div><figcaption>' + esc(E.t('The cube as you hold it: yellow on top, front towards you.')) + '</figcaption></figure>' +
'<div class="link"><span class="arr"></span><span>' + esc(E.t('same case')) + '</span></div>' +
'<figure><div class="pic flat">' + flat + dot(1, 95, 50) + (hasArrows && mark ? dot(2, mark[0], mark[1]) : '') + '</div><figcaption>' + esc(E.t('The same case seen from straight above.')) + '</figcaption></figure>' +
'<ol class="notes"><li><span class="dot">1</span>' + esc(E.t('The thin strips are the top row of each side, folded outwards.')) + '</li>' +
(hasArrows ? '<li><span class="dot">2</span>' + esc(E.t('Arrows: these pieces change places.')) + '</li>' : '') + '</ol></div>';
return el;
}
function footer() {
return h('footer', 'foot', '<div class="brand"><img class="logo" src="logo-mark.png" alt=""><b>twistmentor.com</b><span>' + esc(E.t('Free lessons, trainer and timer')) + '</span></div>' +
'<div class="pn"><span>' + esc(title()) + '</span><span class="mono" data-pn></span></div>');
}
function header() {
const head = h('header', 'head'), total = course ? set.g.length : E.cases(set).length;
const intro = course ? (set.intro || []).map((t) => T(t)).join(' ') || (info && info.text && T(info.text)) : info && info.text && T(info.text);
let strip = '';
for (let i = 0; i < total; i++) strip += '<i></i>';
head.innerHTML = '<div class="t"><p class="kick"><span class="mono">' + esc(E.puzzleName(set)) + '</span> · ' + esc(E.t(course ? '{1} steps' : '{1} cases', total)) + '</p><h1>' + esc(title()) + '</h1>' +
(intro ? '<p class="intro">' + esc(intro) + '</p>' : '') + '</div>' +
'<div class="prog"><p>' + esc(E.t('Learned')) + ' <span class="mono">__ / ' + total + '</span></p>' + (total <= 60 ? '<div class="strip' + (total > 30 ? ' small' : '') + '">' + strip + '</div>' : '') + '</div>'; // a big set: only the count, the boxes are at each case
const hold = E.holdText(set, both), legend = E.legend(set);
if (hold.length || legend.length) {
const key = h('div', 'key' + (hold.length ? '' : ' only'));
key.innerHTML = (hold.length ? '<section><h3>' + esc(E.t('How to hold')) + '</h3>' + hold.map((t) => '<p>' + esc(t) + '</p>').join('') + '</section>' : '') +
(legend.length ? '<section><h3>' + esc(E.t('Notation')) + '</h3><ul>' + legend.map(([g, t]) => '<li><b class="mono">' + esc(g) + '</b><span>' + esc(t) + '</span></li>').join('') + '</ul></section>' : '');
head.appendChild(key);
}
if (both) head.appendChild(readBox());
return head;
}
function page(root, first) {
const p = h('div', 'page');
p.appendChild(first ? header() : h('div', 'run', '<b>' + esc(title()) + '</b>'));
const cols = h('div', 'cols'), frames = [cols.appendChild(h('div', 'col')), cols.appendChild(h('div', 'col'))];
p.append(cols, footer());
root.appendChild(p);
return frames;
}
const boxes = () => '<div class="boxes"><span><span class="box"></span>' + esc(E.t('Learning')) + '</span><span><span class="box"></span>' + esc(E.t('Learned')) + '</span></div>';
function kase(k, big) {
const el = h('div', 'case' + (big ? ' big' : '') + (both ? ' two' : '')), main = k.a[0], alt = k.a[1], body = h('div', 'body');
body.innerHTML = '<h4>' + esc(T(k.n)) + '</h4>' + (k.h ? '<p class="hint">' + esc(T(k.h)) + '</p>' : '') +
'<div class="alg">' + E.alg(main.m) + '</div>' + (main.l && !SLOT.test(main.l) ? '<p class="idea">' + esc(T(main.l)) + '</p>' : '') +
(alt ? '<div class="alt"><span>' + esc(E.t('also')) + (alt.l && main.l && SLOT.test(alt.l) ? ' · ' + esc(T(alt.l)) : '') + '</span><span class="alg">' + E.alg(alt.m) + '</span></div>' : '') + boxes();
el.append(pics(k), body);
return el;
}
const groupHead = (i, g, cont) => h('div', 'gh', '<span class="no mono">' + pad2(i + 1) + '</span><span class="nm">' + esc(T(g.n)) + (cont ? ' <em>' + esc(E.t('continued')) + '</em>' : '') + '</span><span class="ct">' + esc(E.t('{1} cases', g.c.length)) + '</span>');
function stepHead(g, cont) {
const name = T(g.n), cut = name.indexOf(' · ');
const kick = cut > 0 ? name.slice(0, name.lastIndexOf(' · ')) : '', ttl = cut > 0 ? name.slice(name.lastIndexOf(' · ') + 3) : name;
if (cont) return h('div', 'sh cont', '<p class="kick">' + esc(kick || ttl) + ' <em>' + esc(E.t('continued')) + '</em></p>');
return h('div', 'sh', (kick ? '<p class="kick">' + esc(kick) + '</p>' : '') + '<h2>' + esc(ttl) + '</h2>');
}
function lessonPics(pic) { // a row of small pictures from a course step (data: g.pics), drawn by cube.js like on the site
const row = h('div', 'ppics' + (pic.seq ? ' seq' : ''));
for (const fr of pic.f) {
const size = 60, ctx = new SvgCtx(size, size);
try { if (fr.pz) window.Puzzles.lessonPic(ctx, size, size, fr); else C.drawPic(ctx, size, size, fr, 'yellow'); } catch (e) { continue; }
row.appendChild(h('figure', '', '<div class="pic">' + ctx.svg() + '</div><figcaption>' + esc(T(fr.cap)) + '</figcaption>'));
}
return row;
}
function build(root) {
const blocks = [];
if (course) {
for (const g of set.g) {
const cont = () => stepHead(g, true);
blocks.push(block(stepHead(g), { head: true, start: true, group: g.n }));
(g.t || []).forEach((t, i) => {
blocks.push(block(h('p', 'para', esc(T(t))), { group: g.n, cont }));
for (const pic of (g.pics || []).filter((x) => x.at === i && (x.f || []).length)) blocks.push(block(lessonPics(pic), { group: g.n, cont })); // the small pictures after their sentence
});
if (g.c.length) blocks.push(block(h('h3', 'exh', esc(E.t('Examples'))), { head: true, group: g.n }));
for (const k of g.c) blocks.push(block(kase(k, false), { group: g.n, cont }));
}
} else {
set.g.forEach((g, i) => {
blocks.push(block(groupHead(i, g), { head: true, start: true, group: g.n }));
for (const k of g.c) blocks.push(block(kase(k, true), { group: g.n, cont: () => groupHead(i, g, true) }));
});
}
let frames = [], first = true;
E.flow(blocks, () => { if (!frames.length) { frames = page(root, first); first = false; } return frames.shift(); });
const pages = root.querySelectorAll('.page');
E.balance(pages[pages.length - 1].querySelector('.cols'));
}
function toolbar() {
const bar = h('div', 'bar notr'), back = h('a', 'bk', '‹ ' + esc(E.t('Back')));
back.href = './#' + kind + '=' + encodeURIComponent(id);
const paper = h('div', 'paper');
for (const [p, label] of [['a4', 'A4'], ['letter', E.t('US Letter')]]) {
const b = h('button', p === E.paper ? 'on' : '', esc(label));
b.type = 'button';
b.onclick = () => { if (p === E.paper) return; const q = new URLSearchParams(location.search); q.set('paper', p); q.delete('auto'); location.replace('?' + q.toString()); };
paper.appendChild(b);
}
const pr = h('button', 'go', '<svg viewBox="0 0 24 24" aria-hidden="true">' + ICON + '</svg><span>' + esc(E.t('Print or save as PDF')) + '</span>');
pr.type = 'button';
pr.onclick = () => window.print();
bar.append(back, paper, pr);
return bar;
}
const ICON = '<path d="M7 9V3h10v6"/><rect x="3" y="9" width="18" height="8" rx="2"/><path d="M7 14h10v7H7z"/>';
E.ICON = ICON;
function fit() {
const root = document.getElementById('sheet'), p = root.querySelector('.page');
if (!p) return;
const st = root.style, vw = document.documentElement.clientWidth;
st.zoom = ''; st.transform = ''; st.width = ''; st.height = '';
const pw = p.offsetWidth, s = Math.min(1, (vw - 12) / pw);
if (s >= 1) { document.documentElement.style.overflowX = ''; return; }
const h = root.offsetHeight;
st.width = pw + 'px'; st.height = Math.ceil(h * s) + 'px'; st.transformOrigin = '0 0';
st.transform = 'translateX(' + Math.round((vw - pw * s) / 2) + 'px) scale(' + s + ')';
document.documentElement.style.overflowX = 'hidden';
}
window.addEventListener('load', () => {
const t0 = performance.now(), root = document.getElementById('sheet');
{ // on screen only: the way to the privacy note (and the site notice) in the app
const legal = h('p', 'legal notr', '<a href="./#privacy">' + esc(E.t('Privacy')) + '</a>');
document.body.appendChild(legal);
}
if (!set) { // a link that does not work: list every set (or course) as a working link, and a way back to the site
const all = course ? COURSES : SETS, nameOf = (x) => { const c = /-algs$/.test(x.id || '') && MORE.find((m) => m.id + '-algs' === x.id); return c ? T(c.n) + ' · ' + T(x.n) : T(x.n); };
root.innerHTML = '<div class="missing"><p>' + esc(E.t(course ? 'This course link does not work (any more). Here are all the courses.' : 'This set link does not work (any more). Here are all the sets.')) + '</p>'
+ '<p><a href="./">' + esc(E.t('Back to Home')) + '</a></p><ul class="allsets">'
+ all.map((x) => '<li><a href="?' + kind + '=' + encodeURIComponent(x.id || 'Beginner') + '">' + esc(nameOf(x)) + '</a></li>').join('') + '</ul></div>';
document.documentElement.setAttribute('data-ready', '1'); return; }
document.title = 'TwistMentor · ' + title();
both = !course && E.topSet(set);
hasArrows = both && !/OLL/.test(set.id) && E.cases(set).some((k) => ['full', 'cll'].includes(k.mask || 'full'));
document.body.insertBefore(toolbar(), root);
const make = (k) => { root.textContent = ''; root.style.setProperty('--k', k); build(root); return root.querySelectorAll('.page').length; };
const ks = E.cases(set).length > 150 ? [1.06, 1, 0.95] : [1.12, 1.06, 1, 0.95, 0.9];
const min = make(ks[ks.length - 1]);
let best = ks[ks.length - 1];
for (const k of ks.slice(0, -1)) { if (make(k) <= min) { best = k; break; } }
if (best === ks[ks.length - 1] && ks.length > 1) make(best); // none of the larger sizes fitted: build the smallest again
const pages = root.querySelectorAll('.page');
pages.forEach((p, i) => p.querySelectorAll('[data-pn]').forEach((el) => { el.textContent = E.t('{1} of {2}', i + 1, pages.length); }));
root.setAttribute('data-k', best);
E.check();
document.documentElement.setAttribute('data-pages', String(pages.length));
document.documentElement.setAttribute('data-ms', String(Math.round(performance.now() - t0)));
document.documentElement.setAttribute('data-ready', '1');
fit();
window.addEventListener('resize', fit);
if (Q.get('auto') === '1') setTimeout(() => window.print(), 300);
});
})();
;