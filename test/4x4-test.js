// Proof for the 4x4 course (data/more.js, id '4x4'). Run from the project folder:  node test/4x4-test.js
// The course follows the written 4x4 tutorial of its video (the Yau method), step by step. This test checks, on the site's own cube engine (cube.js):
// 1. Every move sequence of the course is the tutorial's: each example starts from the tutorial's own example position and ends at its
//    next picture (held the way the tutorial's text says: its pictures for steps 3 and 4 are drawn mirrored, so here they are mirrored back,
//    which keeps every piece where the picture shows it). The written sequences (flip, parity, centre swaps) are the tutorial's letter for letter.
// 2. Every example does what its words say: which bar or square it makes, that the white centre, the 3 white edges and the other centres
//    stay whole where the text says so, which pieces are paired, what the parity positions look like and that the fixes work.
// 3. Every small picture can be built, outlines only pieces that exist and are in colour, and shows what its caption says.
// 4. The letters come before step 1 and the move practice has them; the videos and their chapters; the links to the 3x3 course; no credits.
global.window = {};
const fs = require('fs');
const dir = process.cwd();
require(dir + '/cube.js');
require(dir + '/data/learn.js');
require(dir + '/data/more.js');
require(dir + '/data/extra3.js');
require(dir + '/data/stepvideos.js');
const C = window.Cube, COURSE = window.MORE_SETS.find((s) => s.id === '4x4');
let bad = 0, checks = 0;
const fail = (m) => { bad++; if (bad <= 80) console.log('PROBLEM ' + m); };
const check = (cond, m) => { checks++; if (!cond) fail(m); };

// ---------- helpers ----------
const N = 4, E = 1.5;
const P = (s) => C.parseAlg(s, N);
const st = (m) => { const c = C.solved(N); if (m) C.applyMoves(c, P(m)); return c; };
const apply = (c, m) => { if (m) C.applyMoves(c, P(m)); return c; };
const clone = (c) => C.clone(c);
const same = (a, b) => a.every((x, i) => x.pos.join() === b[i].pos.join() && x.rot.join() === b[i].rot.join());
const inv = (m) => m.split(' ').filter(Boolean).reverse().map((t) => (t.endsWith("'") ? t.slice(0, -1) : t.endsWith('2') ? t : t + "'")).join(' ');
const DI = { R: 0, L: 1, U: 2, D: 3, F: 4, B: 5 }, AX = { R: [0, 1], L: [0, -1], U: [1, 1], D: [1, -1], F: [2, 1], B: [2, -1] };
const DIRV = { R: [1, 0, 0], L: [-1, 0, 0], U: [0, 1, 0], D: [0, -1, 0], F: [0, 0, 1], B: [0, 0, -1] };
const mul = (M, v) => [0, 1, 2].map((i) => M[i * 3] * v[0] + M[i * 3 + 1] * v[1] + M[i * 3 + 2] * v[2]);
const isCentre = (x) => x.home.filter((v) => Math.abs(v) === E).length === 1;
const isWing = (x) => x.home.filter((v) => Math.abs(v) === E).length === 2;
const isCorner = (x) => x.home.filter((v) => Math.abs(v) === E).length === 3;
const homeFace = (x) => Object.keys(AX).find((f) => x.home[AX[f][0]] === AX[f][1] * E && isCentre(x));
const at = (c, p) => c.find((x) => x.pos.join() === p.join());
const centreAt = (c, f) => { const hs = C.posList(f + ':c', E).map((p) => homeFace(at(c, p))); return hs.every((h) => h === hs[0]) ? hs[0] : null; }; // the colour of a whole centre, or null
const centreCols = (c, f) => [1, 2, 3, 4].map((i) => homeFace(at(c, C.posList(f + ':c' + i, E)[0]))); // in reading order c1..c4
const allCentres = (c) => Object.keys(AX).every((f) => centreAt(c, f));
const wings = (c, edge) => c.filter((x) => isWing(x) && edge.split('').every((f) => x.home[AX[f][0]] === AX[f][1] * E));
const paired = (c, edge) => { const w = wings(c, edge); return w.length === 2 && w[0].rot.join() === w[1].rot.join(); };
const slotOf = (x) => { const n = ['R', 'L', 'U', 'D', 'F', 'B'].filter((f) => x.pos[AX[f][0]] === AX[f][1] * E); return ['U', 'D', 'F', 'B', 'R', 'L'].filter((f) => n.includes(f)).join(''); };
const pairSlot = (c, edge) => (paired(c, edge) ? slotOf(wings(c, edge)[0]) : null);
const faceOfDir = (v) => Object.keys(DIRV).find((f) => DIRV[f].join() === v.join());
// the white side of a white edge faces the white centre, and the edges are placed as on one solved cube (same turn): the right colour order
const whiteFace = (c) => Object.keys(AX).find((f) => centreAt(c, f) === 'D');
function crossOK(c, edges) {
  if (!edges.every((e) => paired(c, e))) return false;
  const M = wings(c, edges[0])[0].rot;
  if (!edges.every((e) => wings(c, e)[0].rot.join() === M.join())) return false;
  return faceOfDir(mul(M, [0, -1, 0])) === whiteFace(c);
}
const looksSolved = (c) => Object.keys(DI).every((f) => { const g = facelets(c, f); return g.every((x) => x === g[0]); });
function facelets(c, f) { const out = []; for (const x of c) { if (x.pos[AX[f][0]] !== AX[f][1] * E) continue; const v = C.facelet(c, x.pos, DI[f], 'full'); if (v) out.push(v); } return out; }
const colourOn = (c, p, f, mask) => C.facelet(c, p, DI[f], mask || 'full'); // the colour seen there (named by the side it belongs to), '-' if grey

// a mirror image (left and right swapped): R <-> L the other way round, U D F B y z the other way round, x stays
function mirror(alg) {
  return alg.split(' ').filter(Boolean).map((t) => {
    const m = /^([23]?)([RLUDFBxyz])(w?)(['2]?)$/.exec(t);
    if (!m) throw new Error('cannot mirror ' + t);
    const L = { R: 'L', L: 'R' }[m[2]] || m[2], other = m[4] === "'" ? '' : m[4] === '2' ? '2' : "'";
    return m[1] + L + m[3] + (m[2] === 'x' ? m[4] : other);
  }).join(' ');
}
// the engine itself agrees: a mirrored sequence on a mirrored cube is the mirror image of the original, piece for piece
{ const a = "x z' y' 3Lw Lw' U2 Lw Rw' F2 Rw", A = st(a), B = st(mirror(a));
  const flip = (p) => [-p[0], p[1], p[2]];
  check(A.every((x) => { const y = B.find((q) => q.home.join() === flip(x.home).join()); return y && y.pos.join() === flip(x.pos).join(); }), 'mirror: the mirrored sequence does not give the mirror image'); }

const steps = COURSE.g;
const byName = (n) => { for (const g of steps) for (const k of g.c) if (k.n === n) return k; fail('no example named ' + n); return null; };
const startOf = (k) => apply(st(k.pre || ''), inv(k.a[0].m)); // where the example starts: the cube of the step, as the app builds it
const endOf = (k) => st(k.pre || '');

// ---------- 0. the shape of the course ----------
check(steps.length === 7, 'the course should have the letters and 6 steps');
check(/Before you start/.test(steps[0].n) && steps.slice(1).every((g, i) => new RegExp('Step ' + (i + 1) + ' · ').test(g.n)), 'step names and order');
const want = ['The new letters', 'The white centre', 'The yellow centre', '3 white edges', 'The other 4 centres', 'The edges', 'Solve it like a 3x3'];
steps.forEach((g, i) => check(g.n.endsWith(want[i]), 'step ' + i + ' should be ' + want[i]));
for (const g of steps.slice(1)) check(g.t.slice(1, 3).some((t) => /^Look first/.test(t) && /already (done|solved)/.test(t)), g.n + ': one of the first sentences must say how to see that the step is already done');
check(/Then go on to step 1/.test(steps[0].t[1]), 'letters: a sentence for those who know them already');
for (const g of steps.slice(1)) check((g.pics || []).some((p) => p.at === 0), g.n + ': a picture of the goal after the first sentence');

// ---------- 1. the tutorial's sequences, from its own example positions ----------
// [example, tutorial position before, tutorial moves, how its picture is drawn]  (read from jperm.net/4x4 on 2026-12-21)
const TUT = [
  ['Make a white bar', "x' Rw2 Uw' R2", null, 'plain', "x' Rw2"],
  ['Join 2 white bars', 'x Rw F2 U', null, 'plain', 'x2'],
  ['Yellow bar to the top', "Rw B2 Rw' Lw F2 Lw'", "Rw U2 Rw'", 'plain'],
  ['The second yellow bar', "Lw F2 Lw'", "Rw U2 Rw'", 'plain'],
  ['Fix the white square', "Rw B2 Rw' Lw F' Lw' F' U", "Rw U' Rw'", 'plain'],
  ['Join and add a white edge', "x z' y' F Rw", "Lw' U'", 'mirror'],
  ['Make a bar, stand it up', "x z' y' Lw' Rw' F Rw U2", "U2 Lw' U'", 'mirror'],
  ['Join 2 bars: the first centre', "x z' y' Lw", "Lw'", 'mirror'],
  ['Join 2 bars on the same side', "x z' y' 3Lw Lw' U2 Lw", "Rw' F2 Rw", 'mirror'],
  ['Out of the bottom', "F' Uw R U R' Uw' U D R' D' U", 'F', 'plain'],
  ['Lift, bring over, put back', "F' Uw R U R' Uw' U D R' D' U F", "R U2 R'", 'plain'],
  ['Case 1: different slices', "F' Uw R U R' Uw' U D R' D' U F R U2 R'", "Uw' R U' R' Uw", 'plain'],
  ['Case 2: the same slice', "F' Uw R U R' Uw' U D R' D' F", "Uw' R U R' F R' F' R Uw", 'plain'],
  ['One edge flipped (OLL parity)', "Rw U2 x Rw U2 Rw U2 Rw' U2 Lw U2 Rw' U2 Rw U2 Rw' U2 Rw'", "Rw U2 x Rw U2 Rw U2 Rw' U2 Lw U2 Rw' U2 Rw U2 Rw' U2 Rw'", 'plain'],
  ['Step 6 cannot work (PLL parity)', "Rw2 R2 U2 Rw2 R2 Uw2 Rw2 R2 Uw2 U R U R' U' R' F R2 U' R' U' R U R' F' R U2 R' U' R U' R' L' U2 L U L' U L U", 'Rw2 R2 U2 Rw2 R2 Uw2 Rw2 R2 Uw2', 'plain'],
  ['2 edges swapped (PLL parity)', 'Rw2 R2 U2 Rw2 R2 Uw2 Rw2 R2 Uw2 U2', 'Rw2 R2 U2 Rw2 R2 Uw2 Rw2 R2 Uw2', 'plain'],
];
for (const [name, before, moves, how, after] of TUT) {
  const k = byName(name); if (!k) continue;
  const b = how === 'mirror' ? mirror(before) : before;
  check(same(startOf(k), st(b)), name + ': does not start from the tutorial\'s example position');
  if (moves) check(same(endOf(k), st(b + ' ' + (how === 'mirror' ? mirror(moves) : moves))), name + ': the moves are not the tutorial\'s');
  if (after) check(same(apply(st(b), k.a[0].m), st(after)) || same(apply(apply(st(b), k.a[0].m), 'x'), st(after)), name + ': does not reach the tutorial\'s next picture');
}
// the tutorial writes the inner-layer parity as 2R2 in its text and as Rw2 R2 in its pictures: the same turn
check(same(st('2R2 U2 2R2 Uw2 2R2 Uw2'), st('Rw2 R2 U2 Rw2 R2 Uw2 Rw2 R2 Uw2')), '2R2 is not Rw2 R2');
// every example of the course is one of the tutorial's, except the letter cards before step 1
const tutNames = new Set(TUT.map((x) => x[0]).concat(['Top and front centres swapped', 'Top and bottom centres swapped']));
for (const g of steps.slice(1)) for (const k of g.c) check(tutNames.has(k.n), 'example not from the tutorial: ' + k.n);
// the written sequences, letter for letter as on the tutorial page (its text, not only its pictures)
const WRITTEN = ["R U R' F R' F' R", "Rw U2 x Rw U2 Rw U2 Rw' U2 Lw U2 Rw' U2 Rw U2 Rw' U2 Rw'", '2R2 U2 2R2 Uw2 2R2 Uw2', "Rw' F2 Rw2 U2 Rw'", 'Rw2 U2 D2 Rw2'];
const allText = steps.map((g) => g.t.join(' ')).join(' ');
for (const w of WRITTEN) check(allText.includes(w), 'the text should give ' + w);
check(byName('Top and front centres swapped').a[0].m === WRITTEN[3] && byName('Top and bottom centres swapped').a[0].m === WRITTEN[4], 'centre swap examples');
check(byName('One edge flipped (OLL parity)').a[0].m === WRITTEN[1] && byName('2 edges swapped (PLL parity)').a[0].m === WRITTEN[2], 'parity examples use the written sequences');
check(byName('Case 2: the same slice').a[0].m.includes(WRITTEN[0]), 'case 2 uses the flip moves');

// ---------- 2. every example does what its words say ----------
// Step 1
{ const k = byName('Make a white bar'), s = startOf(k), e = endOf(k);
  check(!(centreCols(s, 'F')[1] === 'D' && centreCols(s, 'F')[3] === 'D'), 'white bar: there is already a bar at the start');
  check(centreCols(e, 'F')[1] === 'D' && centreCols(e, 'F')[3] === 'D', 'white bar: no white bar on the front (right half) at the end');
  const k2 = byName('Join 2 white bars'), s2 = startOf(k2), e2 = endOf(k2);
  check(centreCols(s2, 'U')[2] === 'D' && centreCols(s2, 'U')[3] === 'D' && centreCols(s2, 'F')[1] === 'D' && centreCols(s2, 'F')[3] === 'D', 'join: 2 white bars at the start');
  check(centreAt(e2, 'F') === 'D', 'join: the white square is not on the front at the end'); }
// Step 2: white stays at the bottom (or is fixed again), yellow bars and square
for (const n of ['Yellow bar to the top', 'The second yellow bar', 'Fix the white square']) {
  const k = byName(n), s = startOf(k), e = endOf(k);
  check(centreAt(s, 'D') === 'D' && centreAt(e, 'D') === 'D', n + ': the white square must be at the bottom at the start and the end');
}
{ const k = byName('Yellow bar to the top'), s = startOf(k), e = endOf(k);
  check(centreCols(s, 'F')[1] === 'U' && centreCols(s, 'F')[3] === 'U', 'bar to the top: a yellow bar at the front, right half, standing up');
  const afterRw = apply(clone(s), 'Rw'); check(centreAt(afterRw, 'D') !== 'D' && centreCols(afterRw, 'U')[1] === 'U' && centreCols(afterRw, 'U')[3] === 'U', 'bar to the top: Rw should take the bar up (and break white)');
  const afterU2 = apply(clone(afterRw), 'U2'); check(centreCols(afterU2, 'U')[0] === 'U' && centreCols(afterU2, 'U')[2] === 'U', 'bar to the top: U2 should move the bar away');
  check(centreCols(e, 'U')[0] === 'U' && centreCols(e, 'U')[2] === 'U', 'bar to the top: the bar is not on top at the end'); }
{ const k = byName('The second yellow bar'), s = startOf(k), e = endOf(k);
  check(centreCols(s, 'U')[1] === 'U' && centreCols(s, 'U')[3] === 'U' && centreCols(s, 'F')[1] === 'U' && centreCols(s, 'F')[3] === 'U', 'second bar: first bar on the right half of the top, second right under it at the front');
  check(centreAt(e, 'U') === 'U', 'second bar: the yellow square is not done'); }
{ const k = byName('Fix the white square'), s = startOf(k), e = endOf(k);
  const a = apply(clone(s), 'Rw'); check(centreAt(a, 'D') !== 'D' && centreCols(a, 'U')[0] === 'U' && centreCols(a, 'U')[1] === 'U', 'fix white: Rw should make a yellow bar on top and break white');
  const b = apply(clone(a), "U'"); check(centreCols(b, 'U')[0] === 'U' && centreCols(b, 'U')[2] === 'U', "fix white: U' should move the bar away");
  check(centreCols(e, 'U')[0] === 'U' && centreCols(e, 'U')[2] === 'U', 'fix white: the bar should stay on top'); }
// Step 3: hold white left, the colour order, the 3 white edges
const H3 = 'x z y';
{ const h = st(H3);
  check(centreAt(h, 'L') === 'D' && centreAt(h, 'R') === 'U', 'step 3 hold: white on the left, yellow on the right');
  // going up: blue at the front, orange on top, green at the back, red at the bottom (the non-white colour of each white edge)
  const sideColour = (c, edge) => { const w = wings(c, edge)[0]; const f = slotOf(w).split('').find((x) => x !== 'L'); return colourOn(c, w.pos, f); };
  check(sideColour(h, 'DF') === 'F' && slotOf(wings(h, 'DF')[0]) === 'FL', 'colour order: blue at the front');
  check(sideColour(h, 'DL') === 'L' && slotOf(wings(h, 'DL')[0]) === 'UL', 'colour order: orange on top');
  check(sideColour(h, 'DB') === 'B' && slotOf(wings(h, 'DB')[0]) === 'BL', 'colour order: green at the back');
  check(sideColour(h, 'DR') === 'R' && slotOf(wings(h, 'DR')[0]) === 'DL', 'colour order: red at the bottom');
  check(crossOK(h, ['DF', 'DR', 'DB']), 'step 3 goal: the 3 white edges'); }
{ const k = byName('Join and add a white edge'), s = startOf(k), e = endOf(k);
  const w = wings(s, 'DF'); check(w.length === 2 && w.map((x) => x.pos[0]).sort().join() === '-0.5,0.5' && w.every((x) => Math.abs(x.pos[1]) === E || Math.abs(x.pos[2]) === E), 'step 3: one piece in each slice layer (left and right)');
  check(centreAt(s, 'L') === 'D' && centreAt(s, 'R') === 'U', 'step 3: white left, yellow right at the start');
  const j = apply(clone(s), 'Rw'); check(pairSlot(j, 'DF') === 'UF', 'step 3: Rw should join them');
  check(pairSlot(e, 'DF') === 'UL' && crossOK(e, ['DF']) && centreAt(e, 'L') === 'D' && centreAt(e, 'R') === 'U', 'step 3: U should put the white edge next to the white centre, white facing it'); }
// Step 4: the 3 white edges and the white and yellow centres stay; bars and centres
const X4 = ['DF', 'DR', 'DB'];
for (const n of ['Make a bar, stand it up', 'Join 2 bars: the first centre', 'Join 2 bars on the same side']) {
  const k = byName(n); let c = startOf(k);
  check(crossOK(c, X4) && centreAt(c, 'L') === 'D' && centreAt(c, 'R') === 'U', n + ': start: 3 white edges, white left, yellow right');
  for (const t of k.a[0].m.split(' ')) { apply(c, t); }
  check(crossOK(c, X4) && centreAt(c, 'L') === 'D' && centreAt(c, 'R') === 'U', n + ': the 3 white edges or the 2 centres are broken at the end');
  check(slotOf(wings(c, 'DF')[0]) !== 'UL' && slotOf(wings(c, 'DR')[0]) !== 'UL' && slotOf(wings(c, 'DB')[0]) !== 'UL', n + ': the free place should stay on top');
}
{ const k = byName('Make a bar, stand it up'), s = startOf(k), e = endOf(k);
  const a = apply(clone(s), 'U2 Rw'); check(centreCols(a, 'U')[2] === 'L' && centreCols(a, 'U')[3] === 'L', 'stand up: U2 Rw should make an orange bar on top');
  check(centreCols(e, 'U')[0] === 'L' && centreCols(e, 'U')[2] === 'L', 'stand up: U should turn the bar so it stands up and down'); }
{ const k = byName('Join 2 bars: the first centre'), s = startOf(k), e = endOf(k);
  check(centreCols(s, 'U')[0] === 'L' && centreCols(s, 'U')[2] === 'L' && centreCols(s, 'F')[1] === 'L' && centreCols(s, 'F')[3] === 'L', 'first centre: one orange bar on top, one at the front');
  check(centreAt(e, 'U') === 'L', 'first centre: Rw should join them');
  check(['F', 'U', 'B', 'D'].filter((f) => centreAt(s, f) && f !== 'L' && f !== 'R').length === 0, 'first centre: no other centre done yet'); }
{ const k = byName('Join 2 bars on the same side'), s = startOf(k), e = endOf(k);
  check(centreCols(s, 'U')[0] === 'L' && centreCols(s, 'U')[2] === 'L' && centreCols(s, 'F')[0] === 'L' && centreCols(s, 'F')[2] === 'L', 'same side: an orange bar on top and one at the front');
  check(centreAt(s, 'D') === 'F', 'same side: another centre (blue) is already done');
  const a = apply(clone(s), 'Lw'); check(centreCols(a, 'F')[0] === 'L' && centreCols(a, 'F')[2] === 'L', 'same side: Lw should bring the top bar to the front');
  const b = apply(clone(a), 'F2'); check(centreCols(b, 'F')[1] === 'L' && centreCols(b, 'F')[3] === 'L', 'same side: F2 should move it to the other half');
  check(centreAt(e, 'F') === 'L' && allCentres(e), "same side: Lw' should join them (all 6 centres done here)"); }
// Step 5: the cross at the bottom, the last white edge, case 1 and case 2
const X5 = ['DL', 'DR', 'DB'], S0 = "F' Uw R U R' Uw' U D R' D' U";
check(crossOK(st(S0), X5) && allCentres(st(S0)) && centreAt(st(S0), 'D') === 'D' && !paired(st(S0), 'DF'), 'step 5 hold: 3 white edges at the bottom, centres done, the 4th white edge not done');
for (const n of ['Out of the bottom', 'Lift, bring over, put back', 'Case 1: different slices', 'Case 2: the same slice']) {
  const k = byName(n), s = startOf(k), e = endOf(k);
  check(crossOK(s, X5) && crossOK(e, X5), n + ': the 3 white edges must stay');
  check(allCentres(s) && allCentres(e), n + ': the centres must be whole at the start and the end');
}
{ const k = byName('Out of the bottom'), s = startOf(k), e = endOf(k);
  check(wings(s, 'DF').some((x) => x.pos[1] === -E), 'out of the bottom: a white piece is in the bottom layer at the start');
  check(wings(e, 'DF').every((x) => x.pos[1] !== -E) && wings(e, 'DF').some((x) => slotOf(x) === 'FL'), 'out of the bottom: F turns it out, to the front left'); }
{ const k = byName('Lift, bring over, put back'), s = startOf(k), e = endOf(k);
  const a = apply(clone(s), 'R'); check(!crossOK(a, X5), 'lift: R lifts a white edge up');
  check(wings(e, 'DF').map(slotOf).sort().join() === 'FL,FR', 'lift: the 2 pieces are at the front left and the front right at the end'); }
const slices = (c) => wings(c, 'DF').map((x) => x.pos[1]);
{ const k = byName('Case 1: different slices'), s = startOf(k), e = endOf(k);
  check(slices(s).sort().join() === '-0.5,0.5' && wings(s, 'DF').map(slotOf).sort().join() === 'FL,FR', 'case 1: the pieces are in different slice layers, front left and front right');
  const a = apply(clone(s), "Uw'"); check(pairSlot(a, 'DF') === 'FR', "case 1: Uw' should join them at the front right");
  const b = apply(clone(a), "R U' R'"); const fr = b.filter((x) => isWing(x) && slotOf(x) === 'FR');
  check(fr.length === 2 && fr[0].home.join() !== fr[1].home.map((v, i) => v).join() && !(fr[0].rot.join() === fr[1].rot.join() && fr[0].home.filter((v, i) => v !== fr[1].home[i]).length === 1), "case 1: R U' R' must bring down an edge that is not paired");
  check(pairSlot(e, 'DF') !== null && allCentres(e), 'case 1: at the end the white edge is paired and the centres are whole'); }
{ const k = byName('Case 2: the same slice'), s = startOf(k), e = endOf(k);
  check(slices(s).join() === '0.5,0.5' && wings(s, 'DF').map(slotOf).sort().join() === 'FL,FR', 'case 2: the pieces are in the same slice layer, front left and front right');
  const a = apply(clone(s), "Uw'"); check(wings(a, 'DF').some((x) => slotOf(x) === 'FR'), "case 2: Uw' moves piece 1 to the front right");
  const p1 = wings(a, 'DF').find((x) => slotOf(x) === 'FR').home.join();
  const b = apply(clone(a), "R U R' F R' F' R"); const q = wings(b, 'DF').find((x) => x.home.join() === p1);
  check(slotOf(q) === 'FR' && q.pos[1] === -0.5, 'case 2: the flip moves flip piece 1 (it goes to the other slice layer of the front right)');
  check(pairSlot(e, 'DF') === 'FR', 'case 2: Uw joins the pieces at the front right'); }
// the edge-flip moves flip the front right edge and keep the bottom layer and the centres
{ const c = apply(st(''), "R U R' F R' F' R"); check(allCentres(c) && crossOK(c, ['DL', 'DR', 'DB', 'DF']), 'flip moves: the cross and the centres stay');
  const w = wings(st(''), 'FR'), w2 = wings(c, 'FR'); check(w2.every((x) => slotOf(x) === 'FR') && w2.every((x, i) => x.pos[1] === -w[i].pos[1] || x.pos[1] === -x.home[1]), 'flip moves: the front right edge is flipped'); }
// Step 6: a cube with centres done and every edge paired turns like a 3x3 with outer turns only
{ const g = st("x2 F D' L2 U' B2 D' L2 U2 R2 B2 L2 U2 R U R' B D' B R2 B' F U R2 U2 B' U x2 R U' R2 U' R U'");
  check(allCentres(g) && ['UF', 'UB', 'UL', 'UR', 'DF', 'DB', 'DL', 'DR', 'FL', 'FR', 'BL', 'BR'].every((e) => paired(g, e)), 'step 5 goal / step 6 start: centres done and every edge paired'); }
const topEdges = ['UF', 'UR', 'UB', 'UL'];
const yellowUp = (c) => topEdges.filter((sl) => { const w = c.filter((x) => isWing(x) && slotOf(x) === sl); return w.length === 2 && w.every((x) => colourOn(c, x.pos, 'U') === 'U'); }).length;
const firstTwoLayers = (c) => c.filter((x) => x.home[1] !== E && !isCentre(x)).every((x) => x.pos.join() === x.home.join() && x.rot.join() === '1,0,0,0,1,0,0,0,1'); // centre pieces: allCentres
{ const k = byName('One edge flipped (OLL parity)'), s = startOf(k), e = endOf(k);
  check(firstTwoLayers(s) && allCentres(s), 'OLL parity: everything below the top layer is solved');
  check(wings(s, 'UF').every((x) => slotOf(x) === 'UF') && paired(s, 'UF') && colourOn(s, [0.5, E, E], 'F') === 'U' && colourOn(s, [-0.5, E, E], 'F') === 'U', 'OLL parity: the edge at the top front is flipped (still a pair, but yellow faces the front)');
  check(yellowUp(s) === 3, 'OLL parity: you see 3 edges with yellow on top');
  check(['UB', 'UL', 'UR'].every((x) => paired(s, x)), 'OLL parity: the other top edges are pairs');
  check(s.filter((x) => isCorner(x) && (x.pos.join() !== x.home.join() || x.rot.join() !== '1,0,0,0,1,0,0,0,1')).length === 2, 'OLL parity: 2 top corners move too, as the hint says');
  check(looksSolved(e), 'OLL parity: after the fix the cube looks solved');
  // with every edge paired, a 3x3 always has 0, 2 or 4 edges with yellow on top: an odd number is impossible
  let odd = 0; for (let i = 0; i < 300; i++) { const c = st(''); const M = ['R', 'U', 'F', 'L', 'D', 'B']; let s2 = ''; for (let j = 0; j < 25; j++) s2 += M[(i * 7 + j * 13 + j * j) % 6] + ["", "'", '2'][(i + j) % 3] + ' '; apply(c, s2.trim()); const yu = yellowUpAll(c); if (yu % 2) odd++; }
  check(odd === 0, 'a 3x3-like cube never has an odd number of flipped edges'); }
function yellowUpAll(c) { // flipped edges of a 3x3-like cube, counted the usual way (good = its U/D colour on U/D, or else its F/B colour on F/B)
  let flipped = 0;
  for (const sl of ['UF', 'UR', 'UB', 'UL', 'DF', 'DR', 'DB', 'DL', 'FR', 'FL', 'BR', 'BL']) {
    const x = c.filter((y) => isWing(y) && slotOf(y) === sl)[0];
    const hd = ['U', 'D'].find((f) => x.home[AX[f][0]] === AX[f][1] * E) || ['F', 'B'].find((f) => x.home[AX[f][0]] === AX[f][1] * E);
    const pd = sl.split('').find((f) => 'UD'.includes(f)) || sl.split('').find((f) => 'FB'.includes(f));
    if (colourOn(c, x.pos, pd) !== hd) flipped++;
  }
  return flipped;
}
const PLLP = '2R2 U2 2R2 Uw2 2R2 Uw2';
const topEdgeOK = (c, sl) => { const w = c.filter((x) => isWing(x) && slotOf(x) === sl); const side = sl[1]; return w.every((x) => colourOn(c, x.pos, side) === centreAt(c, side)); };
const matchAfterU = (c) => Math.max(...['', 'U', 'U2', "U'"].map((u) => { const d = apply(clone(c), u); return topEdges.filter((sl) => topEdgeOK(d, sl)).length; }));
{ const k = byName('Step 6 cannot work (PLL parity)'), s = startOf(k), e = endOf(k);
  check(firstTwoLayers(s) && allCentres(s) && yellowUp(s) === 4 && matchAfterU(s) === 4, 'PLL parity (step 6): the first two layers, the yellow cross and step 5 are done');
  // the 4 top corners: where they are, compared with where they belong (turned the best way); a swap of 2 is odd, step 6 only moves 3 at a time
  const cornerPerm = (c) => { const tops = c.filter((x) => isCorner(x) && x.home[1] === E); const best = ['', 'U', 'U2', "U'"].map((u) => { const d = apply(clone(c), u); return d.filter((x) => isCorner(x) && x.home[1] === E); });
    for (const t of best) { const idx = t.map((x) => ['1.5,1.5,1.5', '-1.5,1.5,1.5', '-1.5,1.5,-1.5', '1.5,1.5,-1.5'].indexOf([x.pos[0], E, x.pos[2]].join())); const homes = t.map((x) => ['1.5,1.5,1.5', '-1.5,1.5,1.5', '-1.5,1.5,-1.5', '1.5,1.5,-1.5'].indexOf(x.home.join()));
      const perm = []; homes.forEach((h, i) => { perm[h] = idx[i]; }); let inv2 = 0; for (let i = 0; i < 4; i++) for (let j = i + 1; j < 4; j++) if (perm[i] > perm[j]) inv2++; if (topEdges.every((sl) => true)) return inv2 % 2; } return -1; };
  check(cornerPerm(s) === 1, 'PLL parity (step 6): 2 corners are swapped, so step 6 cannot work');
  check(firstTwoLayers(e) && allCentres(e) && yellowUp(e) === 4 && matchAfterU(e) === 2, 'PLL parity (step 6): after the fix 2 top edges are swapped, so step 5 is needed again'); }
{ const k = byName('2 edges swapped (PLL parity)'), s = startOf(k), e = endOf(k);
  const sw = s.filter((x) => x.pos.join() !== x.home.join() || (!isCentre(x) && x.rot.join() !== '1,0,0,0,1,0,0,0,1'));
  check(sw.every((x) => isCentre(x) || ['UF', 'UB'].includes(slotOf(x))) && sw.filter(isWing).length === 4 && looksSolvedExcept(s, ['UF', 'UB']), 'PLL parity: only the front and back edges on top are swapped');
  check(!looksSolved(e) && looksSolved(apply(clone(e), 'U2')), 'PLL parity: after the fix only U2 is left'); }
function looksSolvedExcept(c, slots) { const hide = c.filter((x) => isWing(x) && slots.includes(slotOf(x))); hide.forEach((x) => { x.hidden = true; }); const ok = Object.keys(DI).every((f) => { const g = []; for (const x of c) { if (x.hidden || x.pos[AX[f][0]] !== AX[f][1] * E) continue; g.push(C.facelet(c, x.pos, DI[f], 'full')); } return g.every((v) => v === g[0]); }); hide.forEach((x) => { delete x.hidden; }); return ok; }
{ const k = byName('Top and front centres swapped'), s = startOf(k);
  check(centreAt(s, 'U') === 'F' && centreAt(s, 'F') === 'U', 'centre swap: yellow and blue are in each other\'s places');
  check(looksSolved(endOf(k)), 'centre swap: solved after the moves');
  check(['UF', 'UB', 'UL', 'UR', 'DF', 'DB', 'DL', 'DR', 'FL', 'FR', 'BL', 'BR'].every((x) => paired(apply(st(''), "Rw' F2 Rw2 U2 Rw'"), x)), 'centre swap: every edge stays paired (the cube stays a 3x3)');
  const k2 = byName('Top and bottom centres swapped'), s2 = startOf(k2);
  check(centreAt(s2, 'U') === 'D' && centreAt(s2, 'D') === 'U', 'centre swap: yellow and white are in each other\'s places');
  check(looksSolved(endOf(k2)), 'centre swap 2: solved after the moves');
  check(['UF', 'UB', 'UL', 'UR', 'DF', 'DB', 'DL', 'DR', 'FL', 'FR', 'BL', 'BR'].every((x) => paired(apply(st(''), 'Rw2 U2 D2 Rw2'), x)), 'centre swap 2: every edge stays paired'); }
// the letter cards: each turns what its words say
{ const L = (m) => byName(m);
  const moved = (m) => st(m).filter((x) => x.pos.join() !== x.home.join()).map((x) => x.home);
  check(moved('Rw').every((h) => h[0] > 0) && moved('Rw').some((h) => h[0] === 0.5) && L('Wide turn Rw').a[0].m === 'Rw', 'Rw: the right 2 layers');
  check(moved('Uw').every((h) => h[1] > 0) && moved('Uw').some((h) => h[1] === 0.5), 'Uw: the top 2 layers');
  check(moved('Lw').every((h) => h[0] < 0) && moved('Lw').some((h) => h[0] === -0.5), 'Lw: the left 2 layers');
  check(moved('2R').every((h) => h[0] === 0.5), '2R: only the second layer from the right');
  check(st('2R2').filter((x) => x.pos.join() !== x.home.join()).every((x) => x.home[0] === 0.5), '2R2: only the second layer from the right');
  check(same(st('x'), st("Rw Lw'")), 'x turns the whole cube (all 4 layers the way R turns)');
  for (const n of ['Wide turn Rw', 'Wide turn Uw', 'Wide turn Lw', 'Inner turn 2R', 'Whole cube x']) check(!!L(n), 'letters card ' + n); }

// ---------- 3. the pictures ----------
const HL = { // the pieces each step outlines: a ring may only go round these (named by where they belong)
  1: (x) => homeFace(x) === 'D' || isCentre(x),
  2: (x) => homeFace(x) === 'U',
  3: (x) => isWing(x),
  4: (x) => homeFace(x) === 'L',
  5: (x) => isWing(x) && x.home[1] === -E && x.home[2] === E,
  6: (x) => true,
};
let frames = 0;
steps.forEach((g, gi) => {
  for (const pic of g.pics || []) {
    check(pic.at >= 0 && pic.at < g.t.length, g.n + ': a picture after a sentence that does not exist');
    if (pic.play) { try { P(pic.play); if (pic.s) P(pic.s); } catch (e) { fail(g.n + ': animation cannot be read: ' + pic.play); } check(pic.n === 4, g.n + ': animation of a 4x4'); }
    for (const fr of pic.f || []) {
      frames++;
      check(fr.n === 4, g.n + ': picture of a 4x4');
      let c; try { c = C.picState(fr); if (fr.turn) P(fr.turn); if (fr.arrow) P(fr.arrow); } catch (e) { fail(g.n + ' / ' + fr.cap + ': cannot be built (' + e.message + ')'); continue; }
      check(typeof fr.cap === 'string' && fr.cap.length > 0, g.n + ': a picture needs a caption');
      for (const name of fr.ring || []) {
        const ps = C.posList(name, E);
        check(ps.length > 0, g.n + ' / ' + fr.cap + ': ring ' + JSON.stringify(name) + ' names no place');
        for (const p of ps) { const x = at(c, p); check(!!x, g.n + ' / ' + fr.cap + ': no piece at ' + p.join());
          if (!x) continue;
          const shown = Object.keys(DI).some((f) => { const v = C.facelet(c, p, DI[f], fr.mask || 'full'); return v && v !== '-'; });
          check(shown, g.n + ' / ' + fr.cap + ': a grey piece is outlined at ' + p.join());
          const seen = fr.side === 'L' ? ['L', 'U', 'F'] : fr.under ? ['D', 'F', 'R'] : ['R', 'U', 'F'];
          check(seen.some((f) => x.pos[AX[f][0]] === AX[f][1] * E), g.n + ' / ' + fr.cap + ': an outlined piece cannot be seen from where the picture looks: ' + p.join());
          if (gi > 0) check(HL[gi](x), g.n + ' / ' + fr.cap + ': the outline is not on a piece this step is about'); }
      }
      // a ring round a bar or a square: all pieces show the same colour on that side
      for (const name of fr.ring || []) if (typeof name === 'string' && /:c$/.test(name)) { const f = name[0]; const cols = C.posList(name, E).map((p) => colourOn(c, p, f, fr.mask)); check(cols.every((v) => v === cols[0]) || /wrong|top and/.test(fr.cap), g.n + ' / ' + fr.cap + ': the outlined square is not one colour'); }
      const bars = (fr.ring || []).filter((n) => typeof n === 'string' && /:c\d$/.test(n));
      if (bars.length) { const cols = bars.map((n) => colourOn(c, C.posList(n, E)[0], n[0], fr.mask)); check(cols.every((v) => v === cols[0]), g.n + ' / ' + fr.cap + ': the outlined bar pieces are not one colour'); }
      if (fr.mask) check(/^(only:[cek][RLUDFB]{0,2}( [cek][RLUDFB]{0,2})*|full|reduced|llcross|layer1|oll)$/.test(fr.mask), g.n + ': unknown mask ' + fr.mask);
    }
  }
});
check(frames > 40, 'there should be many pictures (' + frames + ')');
// pictures sit under the sentence they show
const UNDER = [[2, 'Rw: the bar goes up', /^Is the yellow bar not on top/], [2, 'the second bar under the first', /^Make a second yellow bar/], [2, 'Rw: a bar, but white is broken', /^Did a move break/],
  [3, 'blue at the front', /^The white edges go round/], [3, 'Rw: joined', /^Join them/], [4, 'U: standing up', /^Make a bar of 2/], [4, 'Rw: joined', /^Make a second bar/], [4, "Lw': joined", /^Are other centres/],
  [5, 'F: out of the bottom', /^Find the last 2/], [5, 'front left and front right', /^Put one white piece/], [5, "Uw': joined", /^Case 1/], [5, 'Uw: joined', /^Case 2/],
  [6, 'one edge flipped', /^Problem 1/], [6, 'the flipped edge at the top front', /^Fix: hold/], [6, '2 edges swapped', /^Problem 2/], [6, 'after the fix: back to step 5', /^This often/], [6, 'wrong centres', /^Wrong centres/], [6, 'top and front', /^Top and front/]];
for (const [gi, cap, re] of UNDER) { const p = steps[gi].pics.find((x) => (x.f || []).some((fr) => fr.cap === cap)); check(!!p && re.test(steps[gi].t[p.at]), steps[gi].n + ': the picture "' + cap + '" is not under its sentence'); }
for (const g of steps) for (const p of (g.pics || []).filter((x) => x.play)) check(p.play.split(' ').every((t) => g.t[p.at].includes(t)), g.n + ': an animation should sit under the sentence with its moves: ' + p.play);
// what the captions say about the goal pictures
const pic0 = (gi) => C.picState(steps[gi].pics.find((p) => p.at === 0).f[0]);
check(centreAt(pic0(1), 'U') === 'D', 'step 1 goal picture: a white square');
check(centreAt(pic0(2), 'U') === 'U' && centreAt(pic0(2), 'D') === 'D', 'step 2 goal picture: yellow on top, white at the bottom');
check(crossOK(pic0(3), ['DF', 'DR', 'DB']) && centreAt(pic0(3), 'L') === 'D', 'step 3 goal picture: 3 white edges, white on the left');
check(allCentres(pic0(4)) && crossOK(pic0(4), ['DF', 'DR', 'DB']), 'step 4 goal picture: all 6 centres and the 3 white edges');
// the masks show exactly the pieces they name
{ const c = C.solved(4), m = 'only:cD cU eDF';
  check(c.every((x) => { const show = C.stickerShown(x, 0, m); return show === ((isCentre(x) && ['D', 'U'].includes(homeFace(x))) || (isWing(x) && x.home[1] === -E && x.home[2] === E)); }), 'mask only: shows the wrong pieces');
  check(C.posList('F:c', E).length === 4 && C.posList('UF:e', E).length === 2 && C.posList('F:c1', E)[0].join() === '-0.5,0.5,1.5' && C.posList('U:c3', E)[0].join() === '-0.5,1.5,0.5' && C.posList('D:c1', E)[0].join() === '-0.5,-1.5,0.5', 'place names'); }

// ---------- 4. letters, practice, videos, links, no credits ----------
{ const t = steps[0].t.join(' ');
  for (const w of ['Rw', 'Uw', 'Lw', '2R', '2R2', 'x', 'y']) check(new RegExp('(^|[^\\w])' + w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '([^\\w]|$)').test(t), 'letters: ' + w + ' is not explained');
  const used = new Set(); for (const g of steps) for (const k of g.c) for (const tk of k.a[0].m.split(' ')) used.add(tk.replace(/['2]$/, '').replace(/^2(?=[RLUDFB]$)/, '2'));
  const app = fs.readFileSync(dir + '/app.js', 'utf8'), line = (app.match(/'4x4': \[\['basic'[^\n]*/) || [''])[0];
  check(/Wide turns/.test(line) && /Inner layers/.test(line) && /ROT\]/.test(line), 'move practice: the 4x4 has wide turns, inner layers and whole-cube turns');
  for (const u of used) check(/^[RLUDFB]$/.test(u) || /^[RLUDFB]w$/.test(u) || /^2[RLUDFB]$/.test(u) || /^[xyz]$/.test(u), 'move practice does not cover ' + u);
  check(/target === 'DRILL' && DRILL_KINDS\[famOf\(CS\)\][^\n]*D\.puz = famOf\(CS\)/.test(app) && /const famOf = \(a\) => a\.puzzle \|\| \(a\.size && a\.size !== 3 \? a\.size \+ 'x' \+ a\.size : '3x3'\)/.test(app) && COURSE.size === 4 && !COURSE.puzzle, 'the letters button of the 4x4 course opens the 4x4 move practice (every course opens the practice of its own puzzle)');
  check(steps[0].go.some((x) => x[0] === 'DRILL'), 'letters: a button to the move practice'); }
check(COURSE.v.map((v) => v.id).join() === 'KWOZHbDdOeo,1M9DE1WyzO4', 'videos: the 2 videos the tutorial page embeds');
{ const sv = window.STEP_VIDEOS['4x4'];
  check(!sv.v && JSON.stringify(Object.keys(sv.steps)) === JSON.stringify(['1', '2', '3', '4', '5', '6']), 'step videos for steps 1 to 6');
  const t = { 1: 0, 2: 0, 3: 69, 4: 204, 5: 298, 6: 489 };
  for (const k of Object.keys(t)) check(sv.steps[k][0].id === 'KWOZHbDdOeo' && sv.steps[k][1] === t[k], 'step ' + k + ': chapter time'); }
const BEGIN = window.LEARN_SET;
for (const [target, label] of steps[6].go) {
  if (!/^Beginner#/.test(target)) continue;
  const n = +target.split('#')[1], g = BEGIN.g[n];
  check(!!g && new RegExp('^Step ' + n + ' · ').test(g.n) && label.includes('step ' + n + ':') && label.toLowerCase().includes(g.n.split(' · ')[1].toLowerCase()), 'link ' + target + ' does not match "' + label + '"');
}
check(steps[6].go.filter((x) => /^Beginner#/.test(x[0])).length === 6, 'links to steps 2 to 7 of the 3x3 course');
const courseText = JSON.stringify(Object.assign({}, COURSE, { v: [] }));
for (const w of ['J Perm', 'jperm', 'Noah', 'Richardson', 'Yau method', 'tutorial page']) check(!courseText.includes(w), 'no credits or names on the learning page: ' + w);
// the short Yau guide no longer teaches the 4x4 a second way: only tips for later, pointing into this course
{ const src = fs.readFileSync(dir + '/data/extra3.js', 'utf8');
  check(!/only the order is different|Learn the 4x4 course first/i.test(src), 'Yau guide: still says it teaches another order');
  check(/The 4x4 course teaches the Yau method/.test(src), 'Yau guide: points to the 4x4 course');
  const m = src.match(/"go":\[\["4x4#(\d)"/g) || [];
  check(m.length === 2 && m.every((x) => { const n = +x.match(/\d/)[0]; return /Step 4|Step 5/.test(COURSE.g[n].n); }), 'Yau guide: links to steps 4 and 5'); }

console.log((bad ? bad + ' problem(s)' : '0 problems') + ' in ' + checks + ' checks (' + frames + ' pictures)');
process.exit(bad ? 1 : 0);
