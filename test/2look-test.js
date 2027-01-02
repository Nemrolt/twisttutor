// Tests for the 2-Look OLL set (data/algs.js). Run from the project folder:  node test/2look-test.js
// 1. The set has exactly the 10 cases of the published 2-look OLL list (3 edge cases including the dot, 7 corner cases), each with
//    the published algorithms in the published order.
// 2. Look 1: each edge case, started from its own position with ANY top corners (every OCLL case, every turn of the top), ends
//    with the yellow cross and the first two layers solved. Every alternative does the same after some turn of the top.
// 3. Look 2: each corner case starts from a yellow cross (edges all yellow on top) and ends with the whole top yellow.
// 4. The pictures: edge cases grey every top corner sticker (mask 'eoll'); corner cases show the top colour (mask of the set).
// 5. Every text that says how many 2-look OLL algorithms there are says 10 (app.js, data/extra.js, all languages).
global.window = { ALG_SETS: [], MORE_SETS: [] };
const dir = process.cwd(), fs = require('fs');
for (const f of ['cube.js', 'data/algs.js', 'data/sets11.js']) require(dir + '/' + f);
const C = window.Cube;
let n = 0, bad = 0;
const ok = (cond, msg) => { n++; if (!cond) { bad++; console.log('PROBLEM ' + msg); } };
const P = (s) => C.parseAlg(s, 3);
const set = window.ALG_SETS.find((s) => s.id === '2-Look-OLL');

// 1. the published list (case name on the source page -> our case name, algorithms)
const PAGE = [
  ['Dot Shape', 'Dot', 0, ["F R U R' U' F' f R U R' U' f'"]],
  ['I-Shape', 'Bar', 0, ["F R U R' U' F'", "R U R' U' M' U R U' r'"]],
  ['L-Shape', 'L shape', 0, ["f R U R' U' f'", "y2 F U R U' R' F'", "y2 r U R' U' r' R (U R U' R')"]],
  ['H', 'H OLL', 1, ["R U R' U R U' R' U R U2 R'", "y F R U R' U' R U R' U' R U R' U' F'"]],
  ['Pi', 'Pi OLL', 1, ["R U2 (R2 U' R2 U' R2) U2 R"]],
  ['U', 'U OLL', 1, ["R2 D R' U2 R D' R' U2 R'"]],
  ['T', 'T OLL', 1, ["r U R' U' r' F R F'"]],
  ['L', 'L OLL', 1, ["F R' F' r U R U' r'"]],
  ['Antisune', 'Antisune', 1, ["R U2 R' U' R U' R'", "y' R' U' R U' R' U2 R", "y L' U' L U' L' U2 L"]],
  ['Sune', 'Sune', 1, ["R U R' U R U2 R'", "y' R' U2 (R U R' U) R"]],
];
ok(set && set.g.length === 2, 'two groups (look 1, look 2)');
ok(set.g.reduce((a, g) => a + g.c.length, 0) === 10, 'exactly 10 cases');
for (const [src, name, gi, algs] of PAGE) {
  const k = set.g[gi].c.find((x) => x.n === name);
  ok(k, `case ${name} (${src}) in group ${set.g[gi].n}`);
  if (!k) continue;
  ok(JSON.stringify(k.a.map((a) => a.m)) === JSON.stringify(algs), `${name}: algorithms as published`);
}

// helpers
const stick = (st) => { const R = []; for (const c of st) for (let d = 0; d < 6; d++) { const f = C.facelet(st, c.pos, d, 'full'); if (f) R.push({ pos: c.pos, d, col: f }); } return R; };
const FACE = ['R', 'L', 'U', 'D', 'F', 'B'];
const f2l = (S) => S.filter((x) => x.pos[1] < 1).every((x) => x.col === FACE[x.d]);
const crossDone = (S) => f2l(S) && S.filter((x) => x.pos[1] === 1 && x.d === 2 && x.pos.some((v) => v === 0)).every((x) => x.col === 'U');
const topDone = (S) => f2l(S) && S.filter((x) => x.pos[1] === 1 && x.d === 2).every((x) => x.col === 'U');
const anyTurn = (st, test) => ['', 'U', 'U2', "U'"].some((q) => { const t = C.clone(st); C.applyMoves(t, P(q)); C.normalize(t); return test(stick(t)); });
const OCLL = set.g[1].c.map((k) => k.a[0].m);

// 2. look 1 with every corner pattern: the corners are mixed on the solved cube first (any OCLL case, any turn of the top; this
//    keeps the first two layers and the edge directions), then the edge case is set up, so the edges look the same as in the picture
for (const k of set.g[0].c) {
  for (const k2 of [''].concat(OCLL)) for (const u of (k2 ? ['', 'U', 'U2', "U'"] : [''])) {
    const mv = P(k.a[0].m); mv.pre = P(k2 ? u + ' ' + k2 : '');
    const st = C.startState(mv, 3);
    ok(!anyTurn(st, crossDone), `${k.n}: no cross yet at the start (corners mixed with ${k2 || 'nothing'} ${u})`);
    k.a.forEach((a, i) => ok(['', 'U', 'U2', "U'"].some((q) => { const x = C.clone(st); C.applyMoves(x, P(q + ' ' + a.m)); C.normalize(x); return anyTurn(x, crossDone); }),
      `${k.n}: algorithm ${i + 1} makes the yellow cross (corners mixed with ${k2 || 'nothing'} ${u})`));
  }
}
// 3. look 2 from a yellow cross
for (const k of set.g[1].c) {
  const st = C.startState(P(k.a[0].m), 3);
  ok(anyTurn(st, crossDone), `${k.n}: starts from a yellow cross`);
  k.a.forEach((a, i) => ok(['', 'U', 'U2', "U'"].some((q) => { const x = C.clone(st); C.applyMoves(x, P(q + ' ' + a.m)); return anyTurn(x, topDone); }), `${k.n}: algorithm ${i + 1} makes the whole top yellow`));
}
// 4. pictures
for (const k of set.g[0].c) {
  ok(k.mask === 'eoll', `${k.n}: picture greys the corners`);
  const st = C.startState(P(k.a[0].m), 3);
  for (const x of [-1, 1]) for (const z of [-1, 1]) for (const d of [0, 1, 2, 4, 5]) { const f = C.facelet(st, [x, 1, z], d, 'eoll'); if (f !== null) ok(f === '-', `${k.n}: corner sticker ${x},${z} dir ${d} is grey`); }
  for (const [x, z] of [[0, 1], [1, 0], [0, -1], [-1, 0]]) for (let d = 0; d < 6; d++) { const f = C.facelet(st, [x, 1, z], d, 'eoll'), g = C.facelet(st, [x, 1, z], d, 'full'); if (f !== null) ok(f === (g === 'U' ? 'U' : '-'), `${k.n}: edge ${x},${z} dir ${d} shows only its yellow`); }
}
for (const k of set.g[1].c) ok(!k.mask, `${k.n}: corner case uses the set picture (top colour)`);

// 5. counts
const texts = [fs.readFileSync('app.js', 'utf8') + fs.readFileSync('data/site.js', 'utf8'), fs.readFileSync('data/extra.js', 'utf8')]; // the learning paths are in data/site.js
ok(!/two easier steps\. Only 9 algorithms|two steps \(9 algorithms\)/.test(texts.join('')), 'no "9 algorithms" left for 2-look OLL');
ok(/Only 10 algorithms instead of 57/.test(texts[0]) && /two steps \(10 algorithms\)/.test(texts[1]) && /10 algorithms in all/.test(texts[0]), 'the counts say 10');
for (const l of ['de', 'es', 'pt', 'vi', 'hi', 'zh', 'ja', 'fr', 'pl', 'it']) {
  const t = fs.readFileSync('lang/' + l + '.js', 'utf8'), o = JSON.parse(t.slice(t.indexOf('{'), t.lastIndexOf('}') + 1));
  for (const key of ['Turn the top face yellow in two easier steps. Only 10 algorithms instead of 57.', 'Start with the two-look versions: turn the top yellow in two steps (10 algorithms), then place the pieces in two steps (6 algorithms).'])
    ok(o[key] && o[key].includes('10') && !/\b9\b|९/.test(o[key]), `${l}: "${key.slice(0, 40)}…" says 10`);
  for (const g of set.g) { ok(o[g.n], `${l}: group name "${g.n}"`); for (const s of g.t || []) ok(o[s], `${l}: "${s.slice(0, 40)}…"`); }
}
console.log(`2-Look OLL: 10 cases, ${n} checks, ${bad} problems`);
process.exitCode = bad ? 1 : 0;
