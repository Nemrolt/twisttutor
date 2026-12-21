// Proof for the 4x4 course (data/more.js, id '4x4'). Run from the project folder:  node test/4x4-test.js
// The course follows the written 4x4 tutorial of its video (the Yau method), step by step. This test checks, on the site's own cube engine (cube.js):
// 1. Every move sequence of the course is the tutorial's: each example starts from the tutorial's own example position and ends at its
//    next picture (held the way the tutorial's text says: its pictures for steps 3 and 4 are drawn mirrored, so here they are mirrored back,
//    which keeps every piece where the picture shows it). The written sequences (flip, parity, centre swaps) are the tutorial's letter for letter.
// 2. Every example does what its words say: which bar or square it makes, that the white centre, the 3 white edges and the other centres
//    stay whole where the text says so, which pieces are paired, what the parity positions look like and that the fixes work.
// 3. Every small picture can be built, outlines only pieces that exist and are in colour, and shows what its caption says.
// 2b. Steps 6 to 11 (the 3x3 part, the same steps and examples as the 3x3 beginner course's steps 2 to 7) run as a program on 600 mixed 4x4s
//    that look like a 3x3, also with a flipped edge pair or 2 swapped edge pairs: every cube is finished, and both parity fixes work where
//    the course puts them (step 8 and step 10). Their pictures show the same stickers as the 3x3 course's pictures.
// 4. Every letter the course uses is taught before step 1, with the 4 moves; the move practice has them; the videos and their chapters;
//    nothing sends the learner to the 3x3 course first; no credits.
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
check(steps.length === 12, 'the course should have the letters and 11 steps');
check(/Before you start/.test(steps[0].n) && steps.slice(1).every((g, i) => new RegExp('Step ' + (i + 1) + ' · ').test(g.n)), 'step names and order');
const want = ['Letters and the 4 moves', 'The white centre', 'The yellow centre', '3 white edges', 'The other 4 centres', 'The edges', 'The white corners', 'The middle layer', 'The yellow cross', 'Match the cross colours', 'Yellow corners to their places', 'Turn the last corners'];
steps.forEach((g, i) => check(g.n.endsWith(want[i]), 'step ' + i + ' should be ' + want[i]));
for (const g of steps.slice(1, 6)) check(g.t.slice(1, 3).some((t) => /^Look first/.test(t) && /already (done|solved)/.test(t)), g.n + ': one of the first sentences must say how to see that the step is already done');
for (const g of steps.slice(6)) check(g.t.slice(0, 7).some((t) => /already (done|solved)/.test(t)), g.n + ': one of the first sentences must say how to see that the step is already done');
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
  ['Exactly 2 corners in place (PLL parity)', "Rw2 R2 U2 Rw2 R2 Uw2 Rw2 R2 Uw2 U R U R' U' R' F R2 U' R' U' R U R' F' R U2 R' U' R U' R' L' U2 L U L' U L U", 'Rw2 R2 U2 Rw2 R2 Uw2 Rw2 R2 Uw2', 'plain'],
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
// every example of steps 1 to 5 is one of the 4x4 tutorial's; every other example of steps 6 to 11 is the 3x3 beginner course's own
// example (same name, start, moves and hint), done on the 4x4: the steps after the cube looks like a 3x3 are the same steps
const tutNames = new Set(TUT.map((x) => x[0]).concat(['Top and front centres swapped', 'Top and bottom centres swapped', 'Yellow bar on the left half', 'The second bar on the left half',
  'From the right side into a slice layer', 'White on top', 'White edge into the bottom (case 1)', 'White edge into the bottom (case 2)']));
// the 2 left-half examples of step 2 are ours: the tutorial's 2 yellow bar examples, mirrored (left and right swapped), piece for piece
for (const [ours, tut] of [['Yellow bar on the left half', 'Yellow bar to the top'], ['The second bar on the left half', 'The second yellow bar']]) {
  const o = byName(ours), t = byName(tut); if (!o || !t) continue;
  check(o.a[0].m === mirror(t.a[0].m) && o.a[0].m === "Lw' U2 Lw", ours + ': not the mirror of ' + t.a[0].m);
  const flip = (p) => [-p[0], p[1], p[2]], A = startOf(t), B = startOf(o);
  check(A.every((x) => { const y = B.find((q) => q.home.join() === flip(x.home).join() && isCentre(q)) || B.find((q) => q.home.join() === flip(x.home).join()); return !isCentre(x) || (y && y.pos.join() === flip(x.pos).join()); }), ours + ': does not start from the mirror image of the tutorial\'s example');
  const e = endOf(o); check(centreAt(e, 'D') === 'D' && (ours.startsWith('The second') ? centreAt(e, 'U') === 'U' : centreCols(e, 'U').filter((c) => c === 'U').length === 2), ours + ': the yellow bar is not on top with the white square kept');
}
// step 1: what the new sentences say about the turns, on the engine
{ const onFace = (alg, f) => { const c = st(alg); return C.posList(f + ':c', E).map((p) => at(c, p)).filter((x) => homeFace(x) === 'D').length; };
  check(onFace('x', 'F') === 4 && onFace('x F', 'F') === 4 && onFace('x U', 'F') === 4 && onFace("x F'", 'F') === 4, 'step 1: a turn of a side keeps its centre pieces on that side');
  check(onFace('x Rw', 'F') === 2 && onFace('x Uw', 'F') === 2, 'step 1: a wide turn moves centre pieces to another side');
  const c = st('x Rw'), d = st('x Rw2'); check(['F:c1', 'F:c3'].every((n) => homeFace(at(c, C.posList(n, E)[0])) === 'D' && homeFace(at(d, C.posList(n, E)[0])) === 'D'), 'step 1: Rw does not move a bar on the left half');
  const t = steps[1].t.join(' ');
  check(/Did a bar break\? No problem/.test(t) && !/Try turns/.test(t), 'step 1: the "make it again" line, and no "try turns" alone');
  check(steps[1].pics.some((p) => p.play === 'R2 Uw') && steps[1].pics.some((p) => p.play === "U' F2 Rw'"), 'step 1: both tutorial examples play in the text'); }
// step 2: the fix for a broken white square comes right where the yellow bar is made, before the bar goes up
check(steps[2].t.findIndex((x) => /^Did a move break the white square/.test(x)) === steps[2].t.findIndex((x) => /^Make a yellow bar/.test(x)) + 1, 'step 2: the white square fix comes right after making the yellow bar');
for (const g of steps.slice(1, 6)) for (const k of g.c) check(tutNames.has(k.n), 'example not from the tutorial: ' + k.n);
const BEGIN = window.LEARN_SET;
for (let i = 0; i < 6; i++) {
  const g = steps[6 + i], b = BEGIN.g[2 + i];
  check(g.n.split(' · ')[2] === b.n.split(' · ')[1], g.n + ': not the same step as ' + b.n);
  const own = g.c.filter((k) => !tutNames.has(k.n));
  check(own.length === b.c.length, g.n + ': not the same examples as ' + b.n);
  for (const k of own) { const m = b.c.find((x) => x.n === k.n);
    check(!!m && m.a[0].m === k.a[0].m && same(st(m.pre || ''), st(k.pre || '')) && m.h === k.h && m.mask === k.mask, g.n + ' / ' + k.n + ': not the 3x3 course\'s example');
    check(!/w|^2|\s2[RLUDFB]/.test(k.a[0].m) && !/w|(^|\s)2[RLUDFB]/.test(k.pre || ''), k.n + ': only outer turns in the 3x3 part'); }
  check(g.t.filter((t) => b.t.includes(t)).length >= b.t.length - 3, g.n + ': the words are not the 3x3 course\'s');
}
check(byName('One edge flipped (OLL parity)') && steps[8].c.includes(byName('One edge flipped (OLL parity)')), 'OLL parity is in the yellow cross step');
check(byName('Exactly 2 corners in place (PLL parity)') && steps[10].c.includes(byName('Exactly 2 corners in place (PLL parity)')), 'PLL parity is in the corners step');
check(steps[6].c.includes(byName('Top and front centres swapped')), 'the centre swaps are in step 6, where a corner fits nowhere');
// the written sequences, letter for letter as on the tutorial page (its text, not only its pictures)
const WRITTEN = ["R U R' F R' F' R", "Rw U2 x Rw U2 Rw U2 Rw' U2 Lw U2 Rw' U2 Rw U2 Rw' U2 Rw'", '2R2 U2 2R2 Uw2 2R2 Uw2', "Rw' F2 Rw2 U2 Rw'", 'Rw2 U2 D2 Rw2'];
const allText = steps.map((g) => g.t.join(' ')).join(' ');
for (const w of WRITTEN) check(allText.includes(w), 'the text should give ' + w);
check(byName('Top and front centres swapped').a[0].m === WRITTEN[3] && byName('Top and bottom centres swapped').a[0].m === WRITTEN[4], 'centre swap examples');
check(byName('One edge flipped (OLL parity)').a[0].m === WRITTEN[1] && byName('Exactly 2 corners in place (PLL parity)').a[0].m === WRITTEN[2], 'parity examples use the written sequences');
check(byName('Case 2: the same slice').a[0].m.includes(WRITTEN[0]), 'case 2 uses the flip moves');

// ---------- 1b. step 3 and step 5: what the new sentences say, on the engine ----------
{ const H = 'x z y', J = H + " F' Lw'", E3 = J + ' Rw U';
  // the order round the white centre, as the picture shows it: looking at white (white on top, blue at the front): blue at the bottom, orange right, green top, red left
  const z = st('z2'); check(colourOn(z, [0.5, 1.5, 1.5], 'F') === 'F' && colourOn(z, [1.5, 1.5, 0.5], 'R') === 'L' && colourOn(z, [0.5, 1.5, -1.5], 'B') === 'B' && colourOn(z, [-1.5, 1.5, 0.5], 'L') === 'R' && colourOn(z, [0.5, 1.5, 1.5], 'U') === 'D', 'step 3: the colour order picture');
  // in a solved cube held white left, blue front: orange top, green back, red bottom (the sentence under the 4 pictures)
  const h = st(H); check(colourOn(h, C.posList('F:c1', E)[0], 'F') === 'F' && colourOn(h, C.posList('U:c1', E)[0], 'U') === 'L' && colourOn(h, C.posList('B:c1', E)[0], 'B') === 'B' && colourOn(h, C.posList('D:c1', E)[0], 'D') === 'R' && centreAt(h, 'L') === 'D', 'step 3: white left, blue front, orange top, green back, red bottom');
  // "Rw always joins them, whichever way their colours point": 2 pieces of one edge at the front top (left slice) and front bottom (right slice)
  let seed = 99, hits = 0, ok = 0; const rnd = (n) => { seed = (seed * 1103515245 + 12345) % 2147483648; return (seed >> 8) % n; };
  const MV = ['R', 'L', 'U', 'D', 'F', 'B', 'Rw', 'Lw', 'Uw', 'Dw', 'Fw', 'Bw'];
  for (let i = 0; i < 3000; i++) { const s = []; for (let j = 0; j < 30; j++) s.push(MV[rnd(12)] + ['', "'", '2'][rnd(3)]); const c = st(s.join(' ')); const a = at(c, [-0.5, 1.5, 1.5]), b = at(c, [0.5, -1.5, 1.5]);
    if (!(isWing(a) && isWing(b) && a.home.every((v, k) => (Math.abs(v) === E ? v === b.home[k] : Math.abs(b.home[k]) !== E)))) continue; hits++; apply(c, 'Rw'); if (a.rot.join() === b.rot.join() && slotOf(a) === 'UF') ok++; }
  check(hits > 80 && ok === hits, 'step 3: Rw joins every such pair (' + ok + ' of ' + hits + ')');
  // the joined edge has white at the front or on top; U, or 2R 2L' U', puts it next to the white centre with white facing it
  const wFace = (c, x) => Object.keys(DI).find((f) => colourOn(c, x.pos, f) === 'D');
  const pairAt = (c, sl) => c.filter((x) => isWing(x) && slotOf(x) === sl);
  const j1 = st(J + ' Rw'); check(pairAt(j1, 'UF').every((x) => wFace(j1, x) === 'F'), 'step 3: in the example the new edge has white at the front');
  const e = st(E3); check(pairAt(e, 'UL').length === 2 && pairAt(e, 'UL').every((x) => wFace(e, x) === 'L') && paired(e, 'DF'), 'step 3: U puts it next to the white centre, white towards it');
  const w = st(E3 + " U 2R' 2L"); check(pairAt(w, 'UF').every((x) => wFace(w, x) === 'U') && pairAt(w, 'UF')[0].rot.join() === pairAt(w, 'UF')[1].rot.join(), 'step 3: "white on top" example: the edge at the front top with white up');
  check(same(apply(clone(w), "2R 2L' U'"), e), "step 3: 2R 2L' U' puts a white-on-top edge next to the white centre");
  // the cases that bring a piece into a slice layer
  const inSlice = (c, x) => Math.abs(x.pos[0]) === 0.5;
  const piece = (c) => c.filter((x) => isWing(x) && x.home[1] === -E && x.home[2] === E);
  { const c = st(J + " U'"); const p = piece(c); check(p.filter((x) => !inSlice(c, x)).length === 1 && p.some((x) => x.pos[0] === E), 'step 3: case "on the right side" starts with a piece on the right side');
    apply(c, 'U'); check(piece(c).every((x) => inSlice(c, x)), 'step 3: U brings it into a slice layer'); }
  { const c = st(J + ' U'); check(piece(c).some((x) => x.pos[0] === -E && x.pos[1] === E), 'step 3: case "in the empty place" starts at the top left'); apply(c, "U'"); check(piece(c).every((x) => inSlice(c, x)), "step 3: U' brings it into a slice layer"); }
  { const c = st(J + ' U2'); const p = piece(c); check(p.every((x) => x.pos[0] === 0.5), 'step 3: both pieces in the right slice layer'); apply(c, 'U2'); check(piece(c).map((x) => x.pos[0]).sort().join() === '-0.5,0.5', 'step 3: U2 puts one into the other slice layer'); }
  // the turns the text calls safe never break 3 finished white edges (white on the left, the empty place at the top left); F, D and B each move one
  { const base = st(H), whiteEdges = ['FL', 'DL', 'BL'];
    const fin = base.filter((x) => isWing(x) && x.home[1] === -E && x.pos[0] === -E && slotOf(x) !== 'UL').map((x) => x.home.join()); // the 3 finished white edges (6 pieces)
    const intact = (c) => fin.every((hm) => { const x = c.find((y) => y.home.join() === hm), m = c.find((y) => y !== x && fin.includes(y.home.join()) && y.home.every((v, k) => (Math.abs(v) === E) === (Math.abs(x.home[k]) === E) && (Math.abs(v) !== E || v === x.home[k])));
      return x.pos[0] === -E && wFace(c, x) === 'L' && m && slotOf(m) === slotOf(x) && m.rot.join() === x.rot.join(); });
    check(fin.length === 6 && intact(base), 'step 3: the 3 finished white edges are found');
    for (const m of ['R', 'Rw', '2R', '2L', 'L', "L'", 'L2', 'Lw', 'U', '3Rw']) { const c = apply(clone(base), m); check(intact(c) && centreAt(c, 'L') === 'D', 'step 3/4: ' + m + ' should not break a white edge'); }
    for (const m of ['F', 'D', 'B']) { const c = apply(clone(base), m); check(!intact(c), 'step 3: ' + m + ' should move a white edge'); }
    const c = apply(clone(base), 'Lw F2'); check(intact(apply(c, "Lw'")), "step 4: after Lw the empty place is at the front, so F2 breaks no white edge, and Lw' brings it back"); }
  // step 3: moving the other piece down first (its slice layer twice): then U and U' leave it in its slice layer
  { const c = st(J + ' 2L2'), p = piece(c).find((x) => x.pos[0] === -0.5); check(p && p.pos[1] === -E, 'step 3: 2L2 moves the top piece down'); for (const u of ['U', "U'"]) { const d = apply(clone(c), u); check(piece(d).find((x) => x.pos[0] === -0.5), 'step 3: after moving it down, ' + u + ' leaves it in its slice layer'); } }
  // step 2: the diagonal picture: exactly 2 yellow pieces on top, corner to corner, white square whole
  { const c = st("Rw U Rw' Lw' U Lw"), u = centreCols(c, 'U'); check(u[0] === 'U' && u[3] === 'U' && u[1] !== 'U' && u[2] !== 'U' && centreAt(c, 'D') === 'D', 'step 2: the diagonal picture'); }
  // step 10: the corner fix swaps the left and the right edge on top (the video says front and back: it holds the cube another way)
  { const c = st('2R2 U2 2R2 Uw2 2R2 Uw2'), moved = c.filter((x) => isWing(x) && x.pos.join() !== x.home.join());
    check(moved.length === 4 && moved.every((x) => ['UL', 'UR'].includes(slotOf(x)) && ['UL', 'UR'].includes(slotOf({ pos: x.home })) && slotOf(x) !== slotOf({ pos: x.home })), 'step 10: the fix swaps the left and the right edge on top'); }
  // step 5: the white edge goes into the bottom: R' F R (case 1) and D R' D' (case 2) finish the white cross, all edges stay paired
  for (const [n, m] of [['White edge into the bottom (case 1)', "R' F R"], ['White edge into the bottom (case 2)', "D R' D'"]]) { const k = byName(n); if (!k) continue; const e5 = endOf(k);
    check(k.a[0].m === m && crossOK(e5, ['DF', 'DR', 'DB', 'DL']) && allCentres(e5) && ['DF', 'DR', 'DB', 'DL'].every((x) => paired(e5, x)), n + ': the white cross is not done');
    check(same(startOf(k), st(k === byName('White edge into the bottom (case 1)') ? "F' Uw R U R' Uw' U D R' D' U F R U2 R' Uw' R U' R' Uw" : "F' Uw R U R' Uw' U D R' D' F Uw' R U R' F R' F' R Uw")), n + ': does not start where the example of its case ends'); }
}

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
{ const k = byName('Exactly 2 corners in place (PLL parity)'), s = startOf(k), e = endOf(k);
  check(firstTwoLayers(s) && allCentres(s) && yellowUp(s) === 4 && matchAfterU(s) === 4, 'PLL parity (step 10): the first two layers, the yellow cross and step 9 are done');
  // the 4 top corners: where they are, compared with where they belong (turned the best way); a swap of 2 is odd, step 6 only moves 3 at a time
  const cornerPerm = (c) => { const tops = c.filter((x) => isCorner(x) && x.home[1] === E); const best = ['', 'U', 'U2', "U'"].map((u) => { const d = apply(clone(c), u); return d.filter((x) => isCorner(x) && x.home[1] === E); });
    for (const t of best) { const idx = t.map((x) => ['1.5,1.5,1.5', '-1.5,1.5,1.5', '-1.5,1.5,-1.5', '1.5,1.5,-1.5'].indexOf([x.pos[0], E, x.pos[2]].join())); const homes = t.map((x) => ['1.5,1.5,1.5', '-1.5,1.5,1.5', '-1.5,1.5,-1.5', '1.5,1.5,-1.5'].indexOf(x.home.join()));
      const perm = []; homes.forEach((h, i) => { perm[h] = idx[i]; }); let inv2 = 0; for (let i = 0; i < 4; i++) for (let j = i + 1; j < 4; j++) if (perm[i] > perm[j]) inv2++; if (topEdges.every((sl) => true)) return inv2 % 2; } return -1; };
  check(cornerPerm(s) === 1, 'PLL parity (step 10): 2 corners are swapped, so step 10 cannot work');
  check(firstTwoLayers(e) && allCentres(e) && yellowUp(e) === 4 && matchAfterU(e) === 2, 'PLL parity (step 10): after the fix 2 top edges are swapped, so step 9 is needed again'); }
{ const k = { pre: PLLP + ' U2 ' + PLLP, a: [{ m: PLLP }] }, s = startOf(k), e = endOf(k);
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

// ---------- 2b. steps 6 to 11 as a program, on the 4x4 ----------
// The cube looks like a 3x3 after step 5: every centre one colour, every edge paired. From such cubes (mixed with outer turns, some
// with a flipped edge pair or 2 swapped edge pairs, as a real 4x4 can have), the rules of steps 6 to 11, done as the words say with
// only the course's own sequences, must finish the cube. 1 or 3 yellow edges in step 8 and exactly 2 corners in place in step 10 are
// the only new cases, and their fixes must work. A piece is named by its place on the 3x3 it now looks like; its colour is read from
// one of the 4x4 pieces there (on a cube that looks like a 3x3 the others show the same).
const V = (() => {
  const DV = { R: [1, 0, 0], L: [-1, 0, 0], U: [0, 1, 0], D: [0, -1, 0], F: [0, 0, 1], B: [0, 0, -1] };
  const pos = (name) => { const p = [0.5, 0.5, 0.5]; for (const ch of name) DV[ch].forEach((v, i) => { if (v) p[i] = v * E; }); return p; };
  const col = (c, name, d) => C.facelet(c, pos(name), DI[d], 'full');
  const ctr = (c, d) => col(c, d, d);
  const ok = (c, name) => name.split('').every((d) => col(c, name, d) === ctr(c, d));
  const colours = (c, name) => name.split('').map((d) => col(c, name, d));
  const inPlace = (c, name) => colours(c, name).sort().join() === name.split('').map((d) => ctr(c, d)).sort().join();
  const has = (c, name, colour) => colours(c, name).includes(colour);
  return { col, ctr, ok, colours, inPlace, has };
})();
{
  const { col, ctr, ok, colours, inPlace, has } = V;
  const E4 = (l) => ['F', 'R', 'B', 'L'].map((s) => l + s), C4 = (l) => ['FR', 'FL', 'BR', 'BL'].map((s) => l + s);
  const MID = ['FR', 'FL', 'BR', 'BL'], Y = ['', 'y', 'y2', "y'"], W = 'D', Yc = 'U';
  const R4 = "R U R' U'", A4 = "F R U R' U' F'", S5 = "R U R' U R U2 R' U", N6 = "U R U' L' U R' U' L";
  const RI = "U R U R' U' y L' U' L U", LI = "U' L' U' L U y' R U R' U'";
  const OLLP = byName('One edge flipped (OLL parity)').a[0].m, PLLP2 = byName('Exactly 2 corners in place (PLL parity)').a[0].m;
  // the sequences the rules use are the ones the course writes in its steps 6 to 11
  const text = steps.slice(6).map((g) => g.t.join(' ')).join(' ');
  for (const m of [R4, A4, "R U R' U R U2 R'", N6, OLLP, PLLP2]) check(text.includes(m), 'steps 6-11 write ' + m);
  const hold = (c, test) => { for (const y of Y) { const t = clone(c); apply(t, y); if (test(t)) { apply(c, y); return true; } } return false; };
  const looks3 = (c) => allCentres(c) && ['UF', 'UR', 'UB', 'UL', 'DF', 'DR', 'DB', 'DL', 'FR', 'FL', 'BR', 'BL'].every((e) => paired(c, e));
  const crossDown = (c) => E4('D').every((n) => ok(c, n));
  const layer1 = (c) => [...E4('D'), ...C4('D')].every((n) => ok(c, n));
  const twoLayers = (c) => layer1(c) && MID.every((n) => ok(c, n));
  const pat = (c) => ['UB', 'UL', 'UR', 'UF'].map((n) => (col(c, n, 'U') === Yc ? 1 : 0)).join('');
  const yellowCount = (c) => pat(c).split('').filter((x) => x === '1').length;
  const match = (c) => E4('U').map((n) => (col(c, n, n[1]) === ctr(c, n[1]) ? 1 : 0));
  // step 6: white corners
  function step6(c) {
    for (let g = 0; g < 30; g++) {
      if (layer1(c)) return true;
      let top = null;
      for (let k = 0; k < 4 && !top; k++) { top = C4('U').find((n) => has(c, n, W) && colours(c, n).filter((x) => x !== W).sort().join() === [ctr(c, n[1]), ctr(c, n[2])].sort().join()); if (!top) apply(c, 'U'); }
      if (top) { hold(c, (t) => has(t, 'UFR', W) && colours(t, 'UFR').filter((x) => x !== W).sort().join() === [ctr(t, 'F'), ctr(t, 'R')].sort().join());
        let n = 0; while (!ok(c, 'DFR') && n < 7) { apply(c, R4); n++; } if (!ok(c, 'DFR') || !crossDown(c)) return false; continue; }
      if (!hold(c, (t) => !ok(t, 'DFR'))) return false; apply(c, R4);
    }
    return false;
  }
  // step 7: the middle layer
  function step7(c) {
    for (let g = 0; g < 30; g++) {
      if (twoLayers(c)) return true;
      let e = null;
      for (let k = 0; k < 4 && !e; k++) { e = E4('U').find((n) => !has(c, n, Yc) && col(c, n, n[1]) === ctr(c, n[1])); if (!e) apply(c, 'U'); }
      if (e) { hold(c, (t) => !has(t, 'UF', Yc) && col(t, 'UF', 'F') === ctr(t, 'F')); const tc = col(c, 'UF', 'U');
        if (tc === ctr(c, 'R')) apply(c, RI); else if (tc === ctr(c, 'L')) apply(c, LI); else return false; C.normalize(c); if (!layer1(c)) return false; continue; }
      hold(c, (t) => !ok(t, 'FR')); apply(c, RI); C.normalize(c);
    }
    return false;
  }
  const stats = { oll: 0, pll: 0, flip: 0 };
  // step 8: the yellow cross; 1 or 3 yellow edges: the parity fix with an edge without yellow on top at the front
  function step8(c) {
    for (let r = 0; r < 6; r++) {
      if (yellowCount(c) % 2) { stats.oll++; let k = 0; while (col(c, 'UF', 'U') === Yc && k < 4) { apply(c, 'U'); k++; }
        const before = yellowCount(c); apply(c, OLLP); if (!twoLayers(c) || !looks3(c) || yellowCount(c) !== before + 1) return false; continue; }
      const p = pat(c); if (p === '1111') return true;
      if (p !== '0000') { let held = false; for (const u of ['', 'U', 'U2', "U'"]) { if (['1100', '0110'].includes(pat(apply(clone(c), u)))) { apply(c, u); held = true; break; } } if (!held) return false; }
      apply(c, A4); if (!twoLayers(c)) return false;
    }
    return false;
  }
  // step 9: match the cross colours (2 match: back and right, or across; then the moves)
  function step9(c) {
    for (let r = 0; r < 6; r++) {
      let best = null; for (const u of ['', 'U', 'U2', "U'"]) { const n = match(apply(clone(c), u)).reduce((a, b) => a + b, 0); if (!best || n > best.n) best = { u, n }; }
      apply(c, best.u); if (best.n === 4) return true; if (best.n !== 2) return false;
      hold(c, (t) => { const m = match(t); return m[1] && m[2]; }); apply(c, S5); if (!twoLayers(c) || pat(c) !== '1111') return false;
    }
    return false;
  }
  // step 10: corners to their places; exactly 2 in place: the parity fix, then step 9 again, then this step again
  function step10(c) {
    for (let r = 0; r < 8; r++) {
      const good = C4('U').filter((n) => inPlace(c, n));
      if (good.length === 4) return true;
      if (good.length === 3) return false;
      if (good.length === 2) { stats.pll++; apply(c, PLLP2); if (!looks3(c) || !twoLayers(c) || pat(c) !== '1111' || match(c).reduce((a, b) => a + b, 0) === 4) return false; if (!step9(c)) return false; continue; }
      if (good.length === 1) hold(c, (t) => inPlace(t, 'UFR'));
      apply(c, N6); if (!twoLayers(c) || !E4('U').every((n) => ok(c, n))) return false;
    }
    return false;
  }
  // step 11: upside down, the right 4 moves until yellow faces down, then only the bottom turns
  function step11(c) {
    apply(c, 'z2');
    for (let i = 0; i < 4; i++) {
      let k = 0; while (col(c, 'DFR', 'D') !== Yc && k < 6) { apply(c, R4); k++; } if (k % 2) return false;
      if (C4('D').every((n) => col(c, n, 'D') === Yc)) break;
      let t = 0; while (col(c, 'DFR', 'D') === Yc && t < 4) { apply(c, 'D'); t++; }
    }
    for (const d of ['', 'D', 'D2', "D'"]) if (C.looksSolved(apply(clone(c), d))) return true;
    return false;
  }
  let seed = 4041, done = 0;
  const rnd = (n) => { seed = (seed * 1103515245 + 12345) % 2147483648; return (seed >> 8) % n; };
  // turns that keep the white cross at the bottom (it is done at the end of step 5) and mix everything else
  const G = ['U', "U'", 'U2', "R U R'", "R U' R'", "R U2 R'", "L' U L", "L' U' L", "F' U F", "F U' F'", "B U B'", "B' U' B", 'y'];
  const mix = () => { const out = []; for (let i = 0; i < 40; i++) out.push(G[rnd(G.length)]); return out.join(' '); };
  const kinds = [[], [OLLP], [PLLP2], [OLLP, PLLP2]]; // a real 4x4 can look like a 3x3 with a flipped edge pair, with 2 swapped edge pairs, or both
  const N3 = 600;
  for (let i = 0; i < N3; i++) {
    const c = st(mix()); for (const p of kinds[i % 4]) apply(c, p + ' ' + mix());
    if (!looks3(c)) { fail('2b: the mixed cube does not look like a 3x3 (#' + i + ')'); continue; }
    C.normalize(c); if (!crossDown(c)) { fail('2b: no white cross at the start (#' + i + ')'); continue; }
    const steps6 = [['6', step6], ['7', step7], ['8', step8], ['9', step9], ['10', step10], ['11', step11]];
    let okAll = true; for (const [n, f] of steps6) { if (!f(c)) { fail('2b: step ' + n + ' does not finish (#' + i + ', ' + ['plain', 'flipped pair', 'swapped pairs', 'both'][i % 4] + ')'); okAll = false; break; } }
    if (okAll) done++;
  }
  check(done === N3, '2b: steps 6 to 11 finish every cube');
  check(stats.oll > 50 && stats.pll > 50, '2b: both parity cases came up (' + stats.oll + ' and ' + stats.pll + ')');
  console.log('steps 6-11: finished ' + done + ' of ' + N3 + ' cubes that look like a 3x3 (' + stats.oll + ' times the flipped edge pair fix in step 8, ' + stats.pll + ' times the corner fix in step 10)');
}
// the pictures of steps 6 to 11 show the same as the 3x3 course's pictures of steps 2 to 7: every sticker the same colour (or grey)
{ const DV3 = { R: [1, 0, 0], L: [-1, 0, 0], U: [0, 1, 0], D: [0, -1, 0], F: [0, 0, 1], B: [0, 0, -1] };
  const names = []; for (const a of ['U', 'D', '']) for (const b of ['F', 'B', '']) for (const d of ['R', 'L', '']) { const n = a + b + d; if (n) names.push(n); }
  const p3 = (n) => { const p = [0, 0, 0]; for (const ch of n) DV3[ch].forEach((v, i) => { if (v) p[i] = v; }); return p; };
  const p4 = (n) => { const p = [0.5, 0.5, 0.5]; for (const ch of n) DV3[ch].forEach((v, i) => { if (v) p[i] = v * E; }); return p; };
  let compared = 0;
  for (let i = 0; i < 6; i++) {
    const g = steps[6 + i], b = window.LEARN_SET.g[2 + i];
    for (const pic of g.pics) for (const fr of pic.f) {
      const bp = b.pics.map((x) => x.f.find((y) => y.cap === fr.cap && y.s === fr.s)).find(Boolean);
      if (!bp) continue;
      compared++;
      const c4 = C.picState(fr), c3 = C.picState(Object.assign({}, bp, { n: 3 }));
      const diff = names.filter((n) => n.split('').some((d) => C.facelet(c4, p4(n), DI[d], fr.mask || 'full') !== C.facelet(c3, p3(n), DI[d], bp.mask || 'full')));
      check(!diff.length, g.n + ' / ' + fr.cap + ': not the same as the 3x3 course\'s picture at ' + diff.join(' '));
      // the same picture: the same settings, and the same pieces outlined ('UF:e' on the 4x4 is the edge 'UF', 'F:c' the centre 'F')
      const norm = (f) => JSON.stringify(Object.keys(f).filter((x) => x !== 'n').sort().map((x) => [x, (x === 'ring' || x === 'lit') ? f[x].map((q) => String(q).replace(/:[ce]$/, '')) : f[x]]));
      check(norm(fr) === norm(bp), g.n + ' / ' + fr.cap + ': drawn differently from the 3x3 course');
    }
  }
  check(compared >= 35, 'pictures of steps 6-11 compared with the 3x3 course: ' + compared); }

// ---------- 3. the pictures ----------
const HL = { // the pieces each step outlines: a ring may only go round these (named by where they belong)
  1: (x) => homeFace(x) === 'D' || isCentre(x),
  2: (x) => homeFace(x) === 'U',
  3: (x, cap) => isWing(x) || cap === 'the 2 slice layers',
  4: (x) => homeFace(x) === 'L',
  5: (x) => isWing(x) && x.home[1] === -E && x.home[2] === E,
  6: (x) => true, 7: (x) => true, 8: (x) => true, 9: (x) => true, 10: (x) => true, 11: (x) => true,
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
          if (gi > 0) check(HL[gi](x, fr.cap), g.n + ' / ' + fr.cap + ': the outline is not on a piece this step is about'); }
      }
      // a ring round a bar or a square: all pieces show the same colour on that side
      for (const name of fr.ring || []) if (typeof name === 'string' && /:c$/.test(name)) { const f = name[0]; const cols = C.posList(name, E).map((p) => colourOn(c, p, f, fr.mask)); check(cols.every((v) => v === cols[0]) || /wrong|top and/.test(fr.cap), g.n + ' / ' + fr.cap + ': the outlined square is not one colour'); }
      const bars = (fr.ring || []).filter((n) => typeof n === 'string' && /:c\d$/.test(n));
      if (bars.length) { const cols = bars.map((n) => colourOn(c, C.posList(n, E)[0], n[0], fr.mask)); check(cols.every((v) => v === cols[0]), g.n + ' / ' + fr.cap + ': the outlined bar pieces are not one colour'); }
      if (fr.mask) check(/^(only:[cek][RLUDFB]{0,2}( [cek][RLUDFB]{0,2})*|full|reduced|llcross|lledges|f2l|layer1|oll)$/.test(fr.mask), g.n + ': unknown mask ' + fr.mask);
    }
  }
});
check(frames > 40, 'there should be many pictures (' + frames + ')');
// pictures sit under the sentence they show
const UNDER = [[2, 'Rw: the bar goes up', /^Is the yellow bar not on top/], [2, 'the second bar under the first', /^Make a second yellow bar/], [2, 'Rw: a bar, but white is broken', /^Did a move break/],
  [3, 'blue at the front', /^With white on the left/], [3, 'Rw: joined', /^5\. Rw/], [3, 'blue, orange, green, red', /^The white edges go round/], [3, 'the 2 slice layers', /^The 2 layers in the middle/],
  [3, 'U: in a slice layer', /^1\. Bring each piece/], [3, "U': in a slice layer", /^A piece in an empty place/], [3, 'U2: one in each', /^2\. Are both pieces/], [3, '2R2: front top and front bottom', /^3\. Turn the slice layers/],
  [3, 'U: next to white', /^6\. Look at the white/], [3, "U': next to white", /^White on top/], [4, 'Lw\': joined', /^Are other centres/], [5, 'R: the white cross', /^In the example of case 1/], [4, 'U: standing up', /^Make a bar of 2/], [4, 'Rw: joined', /^Make a second bar/], [4, "Lw': joined", /^Are other centres/],
  [5, 'F: out of the bottom', /^Find the last 2/], [5, 'front left and front right', /^Put one white piece/], [5, "Uw': joined", /^Case 1/], [5, 'Uw: joined', /^Case 2/],
  [6, 'wrong centres', /^Does a corner fit nowhere/], [6, 'top and front', /^Top and front/], [8, '3 yellow edges: parity', /^Do you see exactly 1 or 3/], [8, 'after the moves', /^Turn the top so an edge without yellow/],
  [10, 'only 2 in place: parity', /^Are exactly 2 corners/], [10, 'after the moves: 2 edges swapped', /^Do 2R2 U2/], [0, 'Rw', /^A w after the letter/], [0, '2R', /^A 2 in front/], [0, 'x', /^x turns/], [0, 'F front', /^B \(back\)/],
  [1, 'F: they go round', /^A turn of a side itself/], [1, "Rw': from the top", /^A wide turn/], [1, 'R2: to the top row', /^In the example, R2/], [1, 'Rw: it stays', /^Make a second white bar/], [1, 'F2: front bar out of the way', /^In the example, U'/],
  [2, "Lw': the bar goes up", /^Is the bar on the left half/], [2, 'on the left: the second bar under the first', /^Is the second bar on the left half/]];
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

// the top views and the flat top pictures are drawn for the 4x4 (4 x 4 stickers on top), not for a 3x3: count the coloured stickers
{ const fake = () => { const fills = []; let cur = null; return { fills, beginPath() {}, rect() {}, roundRect() {}, stroke() {}, fill() { fills.push(this.fillStyle); }, set fillStyle(v) { cur = v; }, get fillStyle() { return cur; } }; };
  const a = fake(); C.drawPic(a, 200, 200, { n: 4, top: true, cap: 'x' });
  const b = fake(); C.drawPic(b, 200, 200, { n: 4, top: 'net', cap: 'x' });
  check(a.fills.length === 16 + 16, 'top view of a 4x4: 16 top stickers and 16 side strips, found ' + a.fills.length);
  check(b.fills.length === 16 + 4 * 4 * 2, 'flat top picture of a 4x4: 16 top stickers and 2 rows on each side, found ' + b.fills.length);
  const c3 = fake(); C.drawPic(c3, 200, 200, { top: true, cap: 'x' });
  check(c3.fills.length === 9 + 12, 'top view of a 3x3 stays 3 x 3');
  const steps8 = steps[8].pics.find((p) => p.at === 0).f[0], d = fake(); C.drawPic(d, 200, 200, steps8);
  const yellow = a.fills[0]; // the first top sticker of a solved cube
  check(d.fills.filter((x) => x === yellow).length === 12, 'step 8 goal: the yellow cross in colour (4 centre and 8 edge stickers)'); }

// ---------- 4. letters, practice, videos, links, no credits ----------
{ const t = steps[0].t.join(' ');
  for (const w of ['R', 'L', 'U', 'D', 'F', 'B', "R'", 'Rw', 'Uw', 'Lw', '2R', '2R2', 'r', 'l', 'x', 'y']) check(new RegExp('(^|[^\\w])' + w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '([^\\w]|$)').test(t), 'letters: ' + w + ' is not explained');
  const used = new Set(); for (const g of steps) for (const k of g.c) for (const tk of k.a[0].m.replace(/[()]/g, '').split(' ')) used.add(tk.replace(/['2]$/, '').replace(/^2(?=[RLUDFB]$)/, '2'));
  const app = fs.readFileSync(dir + '/app.js', 'utf8') + fs.readFileSync(dir + '/data/site.js', 'utf8'), line = (app.match(/'4x4': \[\['basic'[^\n]*/) || [''])[0];
  check(/Wide turns/.test(line) && /Inner layers/.test(line) && /ROT\]/.test(line), 'move practice: the 4x4 has wide turns, inner layers and whole-cube turns');
  for (const u of used) check(/^[RLUDFB]$/.test(u) || /^[RLUDFB]w$/.test(u) || /^2[RLUDFB]$/.test(u) || /^[xyz]$/.test(u), 'move practice does not cover ' + u);
  check(/target === 'DRILL' && DRILL_KINDS\[famOf\(CS\)\][^\n]*D\.puz = famOf\(CS\)/.test(app) && /const famOf = \(a\) => a\.puzzle \|\| \(a\.size && a\.size !== 3 \? a\.size \+ 'x' \+ a\.size : '3x3'\)/.test(app) && COURSE.size === 4 && !COURSE.puzzle, 'the letters button of the 4x4 course opens the 4x4 move practice (every course opens the practice of its own puzzle)');
  check(steps[0].go.some((x) => x[0] === 'DRILL'), 'letters: a button to the move practice');
  // every letter any example or sentence of the course uses is explained before step 1
  const letters = new Set(); for (const g of steps) { for (const k of g.c) for (const tk of k.a[0].m.replace(/[()]/g, '').split(' ')) letters.add(tk.replace(/['2]$/, '')); }
  for (const u of letters) check(new RegExp('(^|[^\\w])' + u + '([^\\w]|$)').test(t) || (u === 'z'), 'letters: ' + u + ' is used but not explained before step 1');
  check(/prime/.test(t) && /dash/.test(t) && /twice/.test(t), 'letters: the dash and the 2');
  const r4 = steps[0].pics.find((p) => p.play === "R U R' U'"), l4 = steps[0].pics.find((p) => p.play === "L' U' L U");
  check(!!r4 && !!l4 && r4.seq && l4.seq, 'letters: the right and left 4 moves play as a loop');
  check(same(st(Array(6).fill("R U R' U'").join(' ')), st('')), 'the right 4 moves 6 times: back to the start');
  check(!/3x3 course|3x3 first|learn them first/i.test(JSON.stringify(COURSE.intro) + steps[0].t.join(' ')), 'the course does not send you to the 3x3 course first'); }
check(COURSE.v.map((v) => v.id).join() === 'KWOZHbDdOeo,1M9DE1WyzO4', 'videos: the 2 videos the tutorial page embeds');
{ const sv = window.STEP_VIDEOS['4x4'];
  check(!sv.v && JSON.stringify(Object.keys(sv.steps)) === JSON.stringify(['1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11']), 'step videos for steps 1 to 11');
  const t = { 1: 0, 2: 27, 3: 65, 4: 204, 5: 298, 8: 501, 10: 543 }; // the 4x4 video: chapters, and the times its spoken text gives (yellow centre 0:27, white edges 1:05, the two parity fixes 8:21 and 9:03)
  for (const k of Object.keys(t)) check(sv.steps[k][0].id === 'KWOZHbDdOeo' && sv.steps[k][1] === t[k], 'step ' + k + ': chapter time');
  // steps 6, 7, 9 and 11 show the same part of the 3x3 video as the 3x3 course's same step
  const bv = window.STEP_VIDEOS.Beginner.steps;
  for (const [k, b] of [[6, 2], [7, 3], [9, 5], [11, 7]]) check(sv.steps[k][0].id === bv[b][0].id && sv.steps[k][1] === bv[b][1], 'step ' + k + ': the same video part as the 3x3 course\'s step ' + b); }
// no button sends the learner to the 3x3 course to learn something: only one small optional link at the very end
{ const links = []; steps.forEach((g, i) => (g.go || []).forEach((x) => { if (/^Beginner/.test(x[0])) links.push([i, x]); }));
  check(links.length === 1 && links[0][0] === 11 && /only if you like/.test(links[0][1][1]) && links[0][1][0] === 'Beginner#2', 'only one optional link to the 3x3 course, at the end');
  check(steps[11].go[0][0] === 'TIMER', 'the last step: the timer button comes first'); }
{ const row = ((fs.readFileSync(dir + '/app.js', 'utf8') + fs.readFileSync(dir + '/data/site.js', 'utf8')).match(/\{ id: '4x4', fam: '4x4'[^\n]*/) || [''])[0]; check(/first: \[\]/.test(row) && !/Learn the 3x3/.test(row), 'the course list does not say: learn the 3x3 first'); }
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
