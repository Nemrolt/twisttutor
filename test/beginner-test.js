// Proof for the 3x3 beginner course (data/learn.js). Run from the project folder:  node test/beginner-test.js
// The course follows its video step by step. This test checks, on the site's own cube engine (cube.js):
// 1. The method works. Each step's rules, done exactly as the course says them, are run as a small program:
//    steps 1-3 from 2000 mixed-up cubes each, steps 2 and 4-7 from every possible case. Every loop must end,
//    reach the step's goal and keep what the earlier steps built.
// 2. Every example card starts from a position a learner really has at that step (the steps after it mixed up)
//    and ends where its hint says.
// 3. Every small picture can be built, names only pieces that exist, and the pictures that show a shape show that shape.
global.window = {};
const dir = process.cwd();
require(dir + '/cube.js');
require(dir + '/data/learn.js');
const C = window.Cube, COURSE = window.LEARN_SET;
let bad = 0, checks = 0;
const fail = (m) => { bad++; if (bad <= 60) console.log('PROBLEM ' + m); };
const check = (cond, m) => { checks++; if (!cond) fail(m); };

// ---------- helpers: positions named by where they are as the cube is held ----------
const P = (s) => C.parseAlg(s, 3);
const DI = { R: 0, L: 1, U: 2, D: 3, F: 4, B: 5 }, DV = { R: [1, 0, 0], L: [-1, 0, 0], U: [0, 1, 0], D: [0, -1, 0], F: [0, 0, 1], B: [0, 0, -1] };
const posOf = (name) => { const p = [0, 0, 0]; for (const ch of name) DV[ch].forEach((v, i) => { if (v) p[i] = v; }); return p; };
const st = (moves) => { const c = C.solved(3); if (moves) C.applyMoves(c, P(moves)); return c; };
const apply = (c, moves) => { if (moves) C.applyMoves(c, P(moves)); return c; };
const clone = (c) => C.clone(c);
const col = (c, name, d) => C.facelet(c, posOf(name), DI[d], 'full'); // the colour seen there (the letter of the side it belongs to)
const ctr = (c, d) => col(c, d, d);
const ok = (c, name) => name.split('').every((d) => col(c, name, d) === ctr(c, d)); // matches the centres around it
const colours = (c, name) => name.split('').map((d) => col(c, name, d));
const inPlace = (c, name) => colours(c, name).sort().join() === name.split('').map((d) => ctr(c, d)).sort().join(); // right place, maybe turned
const E4 = (l) => ['F', 'R', 'B', 'L'].map((s) => l + s), C4 = (l) => ['FR', 'FL', 'BR', 'BL'].map((s) => l + s);
const MID = ['FR', 'FL', 'BR', 'BL'], EDGES = [...E4('U'), ...MID, ...E4('D')], CORNERS = [...C4('U'), ...C4('D')];
const Y = ['', 'y', 'y2', "y'"];
let seed = 20261221;
const rnd = (n) => { seed = (seed * 1103515245 + 12345) % 2147483648; return (seed >> 8) % n; };
const scramble = (n) => { const f = 'RLUDFB', out = []; let last = ''; for (let i = 0; i < n; i++) { let x; do x = f[rnd(6)]; while (x === last); last = x; out.push(x + ['', "'", '2'][rnd(3)]); } return out.join(' '); };
const has = (c, name, colour) => colours(c, name).includes(colour);
const R4 = "R U R' U'", A4 = "F R U R' U' F'", S5 = "R U R' U R U2 R' U", N6 = "U R U' L' U R' U' L";
const RI = "U R U R' U' y L' U' L U", LI = "U' L' U' L U y' R U R' U'";
const holdAt = (c, name, test) => { for (const y of Y) { const t = clone(c); apply(t, y); if (test(t, name)) { apply(c, y); return true; } } return false; };

// ---------- 1. the method, as a program ----------
// Step 1, held white up (white is the colour of the side 'D' in the engine): the cube is turned over first (z2).
const W = 'D';
const crossDone = (c) => E4('U').every((n) => ok(c, n));
function step1(c) {
  for (let guard = 0; guard < 40; guard++) {
    if (crossDone(c)) return true;
    const bottom = E4('D').find((n) => has(c, n, W));
    if (bottom) { // turn the bottom until the edge is under the centre of its other colour, then turn that side twice
      let side = null;
      for (let k = 0; k < 4 && !side; k++) { const n = E4('D').find((m) => has(c, m, W)); for (const m of E4('D')) { if (!has(c, m, W)) continue; const s = m[1], other = colours(c, m).find((x) => x !== W); if (other === ctr(c, s)) side = s; } if (!side) apply(c, 'D'); }
      if (!side) return false;
      apply(c, side + '2');
      const n = 'U' + side;
      if (col(c, n, 'U') !== W) { holdAt(c, n, (t) => col(t, 'UF', 'F') === W && ok(t, 'UF') === false && colours(t, 'UF').includes(W)); apply(c, "F U' R U"); } // came up flipped
      continue;
    }
    const mid = MID.find((n) => has(c, n, W));
    if (mid) { holdAt(c, mid, (t) => has(t, 'FR', W)); apply(c, "R' D' R"); continue; }
    const top = E4('U').find((n) => has(c, n, W) && !ok(c, n));
    if (!top) return false;
    if (inPlace(c, top)) { holdAt(c, top, (t) => has(t, 'UF', W) && inPlace(t, 'UF') && !ok(t, 'UF')); apply(c, "F U' R U"); } // in its place, flipped
    else apply(c, top[1] + '2'); // wrong place: turn that side twice
  }
  return false;
}
// Step 2, white at the bottom, yellow on top
const Yc = 'U';
const layer1 = (c) => [...E4('D'), ...C4('D')].every((n) => ok(c, n));
const crossDown = (c) => E4('D').every((n) => ok(c, n));
function step2(c, log) {
  for (let guard = 0; guard < 30; guard++) {
    if (layer1(c)) return true;
    let top = C4('U').find((n) => has(c, n, W));
    if (top) {
      // turn the top until the corner is above its place: its two side colours sit between the matching centres
      let k = 0;
      for (; k < 4; k++) { top = C4('U').find((n) => has(c, n, W) && colours(c, n).filter((x) => x !== W).sort().join() === [ctr(c, n[1]), ctr(c, n[2])].sort().join()); if (top) break; apply(c, 'U'); }
      if (!top) return false;
      holdAt(c, top, (t) => has(t, 'UFR', W) && colours(t, 'UFR').filter((x) => x !== W).sort().join() === [ctr(t, 'F'), ctr(t, 'R')].sort().join());
      let n = 0; while (!ok(c, 'DFR') && n < 7) { apply(c, R4); n++; }
      if (log) log.push(n);
      if (!ok(c, 'DFR') || !crossDown(c)) return false;
      continue;
    }
    const stuck = C4('D').find((n) => !ok(c, n));
    if (!stuck) return false;
    holdAt(c, stuck, (t) => !ok(t, 'DFR'));
    apply(c, R4); // once: the corner comes up
  }
  return false;
}
// Step 3
const twoLayers = (c) => layer1(c) && MID.every((n) => ok(c, n));
function step3(c) {
  for (let guard = 0; guard < 30; guard++) {
    if (twoLayers(c)) return true;
    let e = E4('U').find((n) => !has(c, n, Yc));
    if (e) {
      let k = 0;
      for (; k < 4; k++) { e = E4('U').find((n) => !has(c, n, Yc) && col(c, n, n[1]) === ctr(c, n[1])); if (e) break; apply(c, 'U'); } // the upside-down T
      if (!e) return false;
      holdAt(c, e, (t) => !has(t, 'UF', Yc) && col(t, 'UF', 'F') === ctr(t, 'F'));
      const topCol = col(c, 'UF', 'U');
      if (topCol === ctr(c, 'R')) apply(c, RI); else if (topCol === ctr(c, 'L')) apply(c, LI); else return false;
      C.normalize(c);
      if (!layer1(c)) return false;
      continue;
    }
    const stuck = MID.find((n) => !ok(c, n));
    holdAt(c, stuck, (t) => !ok(t, 'FR'));
    apply(c, RI); C.normalize(c); // any edge with yellow goes in: the stuck one comes out
  }
  return false;
}
let s1 = 0, s2 = 0, s3 = 0;
const corner4 = new Set();
for (let i = 0; i < 2000; i++) {
  const c = st('z2 ' + scramble(25));
  if (step1(c)) s1++; else { fail('step 1 does not finish from z2 + a scramble (#' + i + ')'); continue; }
  apply(c, 'z2'); C.normalize(c); // turn the cube over: the white cross goes to the bottom
  if (!crossDown(c)) { fail('step 2: the cross is not at the bottom after turning the cube over'); continue; }
  const log = [];
  if (step2(c, log)) s2++; else { fail('step 2 does not finish (#' + i + ')'); continue; }
  log.forEach((n) => corner4.add(n));
  if (step3(c)) s3++; else fail('step 3 does not finish (#' + i + ')');
}
check([...corner4].every((n) => [1, 3, 5].includes(n)), 'step 2: a corner above its place needs 1, 3 or 5 times the 4 moves, found ' + [...corner4].sort().join(', '));
// step 2, every way a corner can sit: the three twists above its place need 1, 3, 5 times; turned in its place it comes up with the 4 moves once
{
  const need = [];
  for (let k = 1; k <= 5; k++) { const c = st(Array(k).fill(R4).join(' ')); const at = C4('U').concat(C4('D')).find((n) => colours(c, n).sort().join() === ['D', 'F', 'R'].sort().join()); let n = 0; while (!ok(c, 'DFR') && n < 7) { apply(c, R4); n++; } need.push(at + ':' + n); check(layer1(c), 'step 2: the 4 moves break the first layer'); }
  check(need.join() === 'UFR:5,DFR:4,UFR:3,DFR:2,UFR:1', 'step 2: corner cases ' + need.join());
}
// closure: every position reachable with some sequences (used for steps 4-7)
function closure(start, gens, key) {
  const seen = new Map([[key(start), start]]), queue = [start];
  while (queue.length) { const c = queue.shift(); for (const g of gens) { const t = apply(clone(c), g); C.normalize(t); const k = key(t); if (!seen.has(k)) { seen.set(k, t); queue.push(t); } } }
  return [...seen.values()];
}
const llKey = (c) => [...E4('U'), ...C4('U')].map((n) => n + colours(c, n).join('')).join();
const f2l = (c) => twoLayers(c);
// Step 4: the 8 shapes of the top edges (corners ignored)
const pat = (c) => ['UB', 'UL', 'UR', 'UF'].map((n) => (col(c, n, 'U') === Yc ? 1 : 0)).join('');
{
  const eoKey = (c) => pat(c);
  const all = closure(st(), [A4, 'U', "R U R' U R U2 R'"], eoKey);
  check(all.length === 8, 'step 4: expected 8 shapes, found ' + all.length);
  for (const c0 of all) {
    const c = clone(c0); let rounds = 0;
    for (; rounds < 5; rounds++) {
      let p = pat(c); if (p === '1111') break;
      // hold it like the picture: the L top left (back and left), the line from left to right; a dot any way
      if (p !== '0000') { let held = false; for (const u of ['', 'U', 'U2', "U'"]) { const t = apply(clone(c), u); if (['1100', '0110'].includes(pat(t))) { apply(c, u); held = true; break; } } if (!held) { fail('step 4: shape ' + p + ' cannot be held as shown'); break; } }
      apply(c, A4);
      if (!f2l(c)) fail('step 4: F R U R\' U\' F\' breaks the first two layers');
    }
    check(pat(c) === '1111' && rounds <= 3, 'step 4: from shape ' + pat(c0) + ' the cross needs ' + rounds + ' rounds');
  }
  // dot -> L at the front right, L top left -> line left to right, line -> cross
  for (const [from, to] of [['0000', '0011'], ['1100', '0110'], ['0110', '1111']]) { const c = all.find((x) => pat(x) === from); check(c && pat(apply(clone(c), A4)) === to, 'step 4: ' + from + ' should turn into ' + to); }
}
// Step 5: every order of the top edges (the cross done), corners anywhere
const match = (c) => E4('U').map((n) => (col(c, n, n[1]) === ctr(c, n[1]) ? 1 : 0)); // UF UR UB UL
{
  const all = closure(st(), ["R U R' U R U2 R'", 'U', N6], (c) => E4('U').map((n) => colours(c, n).join('')).join());
  check(all.length === 24, 'step 5: expected 24 edge orders, found ' + all.length);
  let worst = 0;
  for (const c0 of all) {
    const c = clone(c0); let rounds = 0;
    for (; rounds < 6; rounds++) {
      let best = null; for (const u of ['', 'U', 'U2', "U'"]) { const t = apply(clone(c), u); const n = match(t).reduce((a, b) => a + b, 0); if (!best || n > best.n) best = { u, n }; }
      apply(c, best.u);
      if (best.n === 4) break;
      if (best.n !== 2) { fail('step 5: ' + best.n + ' edges match, the course only knows 2 or 4'); break; }
      holdAt(c, '', (t) => { const m = match(t); return m[1] && m[2]; }); // back and right; across from each other: any way
      apply(c, S5);
      if (!f2l(c) || pat(c) !== '1111') fail('step 5: the moves break the cross or the first two layers');
    }
    worst = Math.max(worst, rounds);
    check(match(c).every(Boolean), 'step 5: not all edges match');
  }
  check(worst <= 2, 'step 5: needs ' + worst + ' rounds');
  // the held case "back and right" is done in one go with no extra turn
  const br = all.map((c) => clone(c)).find((c) => { const m = match(c); return !m[0] && m[1] && m[2] && !m[3]; });
  check(br && match(apply(br, S5)).every(Boolean), 'step 5: back and right should finish in one go');
}
// Step 6 and 7: every position of the top corners with the top edges done (12 orders x 27 ways to turn them)
{
  const TW = "z2 R U R' U' R U R' U' D R U R' U' R U R' U' R U R' U' R U R' U' D' z2";
  const gens = [N6, 'y ' + N6 + " y'", TW, 'U ' + TW + " U'", 'y ' + TW + " y'"];
  const all = closure(st(), gens, llKey).filter((c) => E4('U').every((n) => ok(c, n)));
  check(all.length === 12 * 27, 'step 6/7: expected 324 corner positions, found ' + all.length);
  let w6 = 0, w7 = 0, twoInPlace = 0;
  for (const c0 of all) {
    const c = clone(c0); let r = 0;
    while (!C4('U').every((n) => inPlace(c, n)) && r < 6) {
      const good = C4('U').filter((n) => inPlace(c, n));
      if (good.length === 2 || good.length === 3) { twoInPlace++; break; }
      if (good.length === 1) holdAt(c, good[0], (t) => inPlace(t, 'UFR')); // a right corner at the front right; none: any
      apply(c, N6); r++;
      if (!f2l(c) || !E4('U').every((n) => ok(c, n))) fail('step 6: the moves break the edges or the first two layers');
    }
    w6 = Math.max(w6, r);
    check(C4('U').every((n) => inPlace(c, n)), 'step 6: corners not in place after ' + r + ' rounds');
    // step 7: upside down (yellow at the bottom), the same side facing you
    apply(c, 'z2');
    let fours = 0;
    for (let i = 0; i < 4; i++) {
      let k = 0; while (col(c, 'DFR', 'D') !== Yc && k < 6) { apply(c, R4); k++; fours++; }
      check(k === 0 || k === 2 || k === 4, 'step 7: a corner needs ' + k + ' times the 4 moves');
      if (C4('D').every((n) => col(c, n, 'D') === Yc)) break;
      let t = 0; while (col(c, 'DFR', 'D') === Yc && t < 4) { apply(c, 'D'); t++; } // only the bottom layer
    }
    let solved = false; for (const d of ['', 'D', 'D2', "D'"]) if (C.looksSolved(apply(clone(c), d))) solved = true;
    check(solved, 'step 7: the cube is not solved at the end');
    w7 = Math.max(w7, fours);
  }
  check(twoInPlace === 0, 'step 6: a real cube never has exactly 2 or 3 corners in place, found ' + twoInPlace);
  check(w6 <= 3, 'step 6: needs ' + w6 + ' rounds'); // none in place: once gives one in place, then at most 2 more
  console.log(`method: steps 1-3 finished from ${s1}/${s2}/${s3} of 2000 mixed cubes; step 4 from all 8 shapes, step 5 from all 24 edge orders, steps 6-7 from all 324 corner positions (step 6 at most ${w6} rounds, step 7 at most ${w7} times the 4 moves)`);
}

// ---------- 2. the example cards ----------
const mixed = (c, names) => names.filter((n) => !ok(c, n)).length; // pieces not in place: the cube must not look solved
const cardStart = (k) => { const mv = P(k.a[0].m); mv.pre = P(k.pre); return C.startState(mv, 3); };
const cardEnd = (k) => apply(cardStart(k), k.a[0].m);
const step = (i) => COURSE.g[i];
check(COURSE.g.length === 8, 'the course has the start step and the 7 steps of the video');
check(!COURSE.vnote, 'the note that the video does steps differently is gone');
COURSE.g.slice(1).forEach((g, i) => check(new RegExp('^Step ' + (i + 1) + ' · ').test(g.n), 'step names follow the video: ' + g.n));
for (const g of COURSE.g) for (const k of g.c) check(typeof k.pre === 'string' && k.pre.length > 0, g.n + ' · ' + k.n + ': no start position');
const cards = Object.fromEntries(COURSE.g.flatMap((g, i) => g.c.map((k) => [i + ':' + k.n, k])));
const K = (i, n) => { const k = cards[i + ':' + n]; if (!k) fail('no card "' + n + '" in step ' + i); return k; };
// start step: from the solved cube
for (const n of ['Right 4 moves', 'Left 4 moves']) { const k = K(0, n); check(C.looksSolved(cardStart(k)), n + ' starts from a solved cube'); }
// step 1: white on top, everything else mixed
{
  const top3 = (c, except) => E4('U').filter((n) => n !== except).every((n) => ok(c, n));
  for (const n of ['Edge in the bottom', 'It came up flipped', 'Edge in the middle layer', 'On top, wrong place']) {
    const k = K(1, n); if (!k) continue; const a = cardStart(k), b = cardEnd(k);
    check(ctr(a, 'U') === W, n + ': white centre on top');
    check(mixed(a, CORNERS) >= 4 && mixed(b, CORNERS) >= 4, n + ': corners mixed up at start and end');
    check(E4('U').filter((x) => ok(a, x)).length >= (n === 'On top, wrong place' ? 2 : 3), n + ': the other white edges done at the start');
  }
  let a = cardStart(K(1, 'Edge in the bottom')); check(E4('D').some((x) => has(a, x, W) && col(a, x, 'D') === W) && crossDone(cardEnd(K(1, 'Edge in the bottom'))), 'step 1 card 1: white edge in the bottom, ends with the cross');
  a = cardStart(K(1, 'It came up flipped')); check(inPlace(a, 'UF') && col(a, 'UF', 'F') === W && crossDone(cardEnd(K(1, 'It came up flipped'))), 'step 1 card 2: flipped in place, ends with the cross');
  a = cardStart(K(1, 'Edge in the middle layer')); check(has(a, 'FR', W) && E4('D').some((x) => has(cardEnd(K(1, 'Edge in the middle layer')), x, W)) && top3(cardEnd(K(1, 'Edge in the middle layer')), 'UF'), 'step 1 card 3: middle layer, ends in the bottom layer');
  a = cardStart(K(1, 'On top, wrong place')); { const b = cardEnd(K(1, 'On top, wrong place')); check(has(a, 'UR', W) && !inPlace(a, 'UR') && E4('D').some((x) => has(b, x, W)) && E4('U').filter((x) => ok(b, x)).length === 3, 'step 1 card 4: wrong place on top, ends in the bottom layer'); }
}
// step 2: white cross at the bottom, the middle and the top mixed
for (const [n, at, face, end] of [['White faces right', 'UFR', 'R', 'done'], ['White faces up', 'UFR', 'U', 'done'], ['White faces you', 'UFR', 'F', 'done'], ['Stuck in the bottom', 'DFR', null, 'up']]) {
  const k = K(2, n); if (!k) continue; const a = cardStart(k), b = cardEnd(k);
  check(crossDown(a) && C4('D').filter((x) => ok(a, x)).length === 3, n + ': cross and 3 corners done at the start');
  check(mixed(a, MID) >= 2 && mixed(a, C4('U')) >= 2, n + ': middle and top mixed');
  check(colours(a, at).sort().join() === [W, ctr(a, 'F'), ctr(a, 'R')].sort().join() && (!face || col(a, at, face) === W) && (face || !ok(a, at)), n + ': the corner sits at ' + at + (face ? ' with white facing ' + face : ', turned wrong'));
  check(end === 'done' ? layer1(b) : C4('U').some((x) => colours(b, x).sort().join() === [W, ctr(b, 'F'), ctr(b, 'R')].sort().join()), n + ': ends ' + (end === 'done' ? 'with the white side done' : 'with the corner on top'));
  check(!twoLayers(b), n + ': the middle stays mixed');
}
// step 3
{
  for (const [n, side] of [['Edge goes right', 'R'], ['Edge goes left', 'L']]) {
    const k = K(3, n); if (!k) continue; const a = cardStart(k), b = cardEnd(k);
    check(layer1(a) && col(a, 'UF', 'F') === ctr(a, 'F') && col(a, 'UF', 'U') === ctr(a, side), n + ': the upside-down T at the front, top colour = ' + side + ' centre');
    check(mixed(a, C4('U')) >= 2, n + ': top mixed');
    const t = clone(b); C.normalize(t); check(twoLayers(t) && !C.looksSolved(t), n + ': ends with two layers done, top still mixed');
    // what the text says the learner sees after each part
    const R = side === 'R', pair = [ctr(a, 'F'), ctr(a, side)].sort().join(), away = R ? 'UL' : 'UR', corner = R ? 'UFR' : 'UFL';
    const s1 = apply(clone(a), R ? 'U' : "U'");
    check(colours(s1, away).sort().join() === pair, n + ': after the quarter turn of the top the edge is at the other side, away from its place');
    const s2 = apply(clone(s1), R ? R4 : "L' U' L U");
    check(colours(s2, corner).includes(W) && colours(s2, away).sort().join() === pair, n + ': after the 4 moves the white corner is on top at the front ' + (R ? 'right' : 'left') + ', the edge still on top');
    const s3 = apply(clone(s2), R ? "y L' U' L U" : "y' R U R' U'"); C.normalize(s3);
    const slot = R ? 'FR' : 'FL';
    check(ok(s3, slot) && layer1(s3), n + ': at the end the edge sits in its place and the white corner is back');
  }
  const k = K(3, 'Edge stuck in the middle'); if (k) { const a = cardStart(k), b = cardEnd(k); const t = clone(b); C.normalize(t);
    const stuckCols = colours(a, 'FR').sort().join();
    check(layer1(a) && !ok(a, 'FR') && !has(a, 'FR', Yc) && has(a, 'UF', Yc), 'step 3 card 3: a stuck edge at the front right, a yellow edge on top');
    check(E4('U').some((x) => colours(t, x).sort().join() === stuckCols), 'step 3 card 3: the stuck edge comes up to the top'); }
}
// step 4: the shapes as held, nothing more after the moves
for (const [n, from, to] of [['Dot', '0000', '0011'], ['L at the top left', '1100', '0110'], ['Line from left to right', '0110', '1111']]) {
  const k = K(4, n); if (!k) continue; const a = cardStart(k), b = cardEnd(k);
  check(f2l(a) && pat(a) === from && pat(b) === to, n + ': shape ' + pat(a) + ' -> ' + pat(b) + ', expected ' + from + ' -> ' + to);
  check(!C.looksSolved(b) && C4('U').filter((x) => ok(b, x)).length < 4, n + ': the top is not solved after the moves');
  check(k.mask === 'llcross', n + ': only the yellow of the top edges is shown');
}
// step 5
{
  let k = K(5, 'Back and right match'); if (k) { const a = cardStart(k), b = cardEnd(k); const m = match(a);
    check(pat(a) === '1111' && !m[0] && m[1] && m[2] && !m[3] && match(b).every(Boolean), 'step 5 card 1: back and right match, then all 4');
    check(!C.looksSolved(b), 'step 5 card 1: the corners stay mixed'); }
  k = K(5, 'Across from each other'); if (k) { const a = cardStart(k), b = cardEnd(k); const m = match(a), e = match(b);
    check(pat(a) === '1111' && m[0] && m[2] && !m[1] && !m[3], 'step 5 card 2: front and back match');
    const adj = ['', 'U', 'U2', "U'"].some((u) => { const t = match(apply(clone(b), u)); return t.filter(Boolean).length === 2 && [[0, 1], [1, 2], [2, 3], [3, 0]].some(([i, j]) => t[i] && t[j]); });
    check(adj, 'step 5 card 2: after turning the top, 2 next to each other match'); }
}
// step 6
{
  let k = K(6, 'One corner in place'); if (k) { const a = cardStart(k), b = cardEnd(k);
    check(E4('U').every((x) => ok(a, x)) && inPlace(a, 'UFR') && C4('U').filter((x) => inPlace(a, x)).length === 1, 'step 6 card 1: only the front right corner is in place');
    check(inPlace(b, 'UFR') && !C.looksSolved(b), 'step 6 card 1: it stays, the cube is not solved'); }
  k = K(6, 'No corner in place'); if (k) { const a = cardStart(k), b = cardEnd(k);
    check(C4('U').every((x) => !inPlace(a, x)) && C4('U').filter((x) => inPlace(b, x)).length === 1, 'step 6 card 2: none in place, then exactly 1'); }
}
// step 7: upside down
{
  for (const [n, face] of [['Yellow faces right', 'R'], ['Yellow faces you', 'F']]) {
    const k = K(7, n); if (!k) continue; const a = cardStart(k), b = cardEnd(k);
    check(ctr(a, 'D') === Yc && col(a, 'DFR', face) === Yc && col(b, 'DFR', 'D') === Yc, n + ': yellow at the bottom, the corner turns until yellow faces down');
    check(['', 'D', 'D2', "D'"].some((d) => C4('D').every((x) => inPlace(apply(clone(a), d), x))) && !C.looksSolved(b), n + ': corners in their places (after a turn of the bottom), not solved yet');
  }
  let k = K(7, 'Next corner: turn the bottom'); if (k) { const a = cardStart(k), b = cardEnd(k); check(col(a, 'DFR', 'D') === Yc && col(b, 'DFR', 'D') !== Yc && k.a[0].m === 'D', 'step 7 card 3: only the bottom turns, the next corner comes to the front right'); }
  k = K(7, 'The last corner'); if (k) { const a = cardStart(k), b = cardEnd(k); check(C4('D').filter((x) => col(a, x, 'D') === Yc).length === 3 && col(a, 'DFR', 'D') !== Yc && C.looksSolved(b), 'step 7 card 4: the last corner, then solved'); }
}

// ---------- 3. the pictures ----------
let pics = 0;
const NAME = /^[UDFBRL]{1,3}$/;
for (const g of COURSE.g) for (const p of g.pics || []) {
  check(Number.isInteger(p.at) && p.at >= 0 && p.at < g.t.length, g.n + ': a picture after sentence ' + p.at + ' that does not exist');
  for (const fr of p.f) {
    pics++;
    let c; try { c = C.picState(fr); } catch (e) { fail(g.n + ' · ' + fr.cap + ': cannot build (' + e.message + ')'); continue; }
    if (fr.arrow) try { P(fr.arrow); } catch (e) { fail(g.n + ' · ' + fr.cap + ': cannot read the arrow ' + fr.arrow); }
    for (const n of [...(fr.lit || []), ...(fr.ring || [])]) check(NAME.test(n) && c.some((x) => x.pos.join() === posOf(n).join()), g.n + ' · ' + fr.cap + ': no piece at ' + n);
    check(typeof fr.cap === 'string' && fr.cap.length > 0, g.n + ': a picture without a caption');
    const cap = fr.cap;
    // the pictures that show something must show it
    if (cap === 'dot') check(pat(c) === '0000', 'picture "dot" shows ' + pat(c));
    if (cap === 'L: top left') check(pat(c) === '1100', 'picture "L: top left" shows ' + pat(c));
    if (cap === 'L' && g === step(4)) check(pat(c) === '0011', 'picture "L" shows ' + pat(c));
    if (cap === 'line: left to right' || cap === 'line') check(pat(c) === '0110', 'picture "line" shows ' + pat(c));
    if (cap === 'cross') check(pat(c) === '1111', 'picture "cross" shows ' + pat(c));
    if (cap === '1 edge: impossible') check(pat(c).split('1').length - 1 === 1, 'picture "1 edge" shows ' + pat(c));
    if (cap === '3 edges: impossible') check(pat(c).split('1').length - 1 === 3, 'picture "3 edges" shows ' + pat(c));
    if (cap === 'flipped') check(ctr(c, 'U') === W && inPlace(c, 'UF') && col(c, 'UF', 'F') === W, 'picture "flipped"');
    if (cap === 'under its colour') check(has(c, 'DF', W) && colours(c, 'DF').includes(ctr(c, 'F')), 'picture "under its colour"');
    if (cap === 'now in the bottom layer') check(has(c, 'DF', W), 'picture "now in the bottom layer"');
    if (cap === 'wrong place') check(has(c, 'UR', W) && !inPlace(c, 'UR'), 'picture "wrong place"');
    if (cap === 'above its place') check(colours(c, 'UFR').sort().join() === [W, ctr(c, 'F'), ctr(c, 'R')].sort().join(), 'picture "above its place"');
    if (/^white (right|up|front)/.test(cap)) { const f = { right: 'R', up: 'U', front: 'F' }[cap.split(' ')[1].replace(':', '')]; check(col(c, 'UFR', f) === W && colours(c, 'UFR').sort().join() === [W, ctr(c, 'F'), ctr(c, 'R')].sort().join(), 'picture "' + cap + '"'); }
    if (cap === 'stuck' && g === step(2)) check(has(c, 'DFR', 'D') && !inPlace(c, 'DFR'), 'picture "stuck" (step 2)'); // a white corner in the bottom layer that belongs to another place (the owner's wish: not only turned wrong)
    if (cap === 'now on top') check(colours(c, 'UFR').includes(W), 'picture "now on top"');
    if (cap === 'upside-down T') check(col(c, 'UF', 'F') === ctr(c, 'F') && !has(c, 'UF', Yc), 'picture "upside-down T"');
    if (cap === 'goes right') check(col(c, 'UF', 'U') === ctr(c, 'R') && col(c, 'UF', 'F') === ctr(c, 'F'), 'picture "goes right"');
    if (cap === 'goes left') check(col(c, 'UF', 'U') === ctr(c, 'L') && col(c, 'UF', 'F') === ctr(c, 'F'), 'picture "goes left"');
    if (cap === 'away: to the left') check(colours(c, 'UL').sort().join() === [ctr(c, 'F'), ctr(c, 'R')].sort().join() && !has(c, 'UL', Yc), 'picture "away: to the left"');
    if (cap === 'away: to the right') check(colours(c, 'UR').sort().join() === [ctr(c, 'F'), ctr(c, 'L')].sort().join() && !has(c, 'UR', Yc), 'picture "away: to the right"');
    if (cap === 'all 4 in their places: done') check(C4('U').every((x) => inPlace(c, x)) && C4('U').some((x) => !ok(c, x)), 'picture "all 4 in their places: done"');
    if (cap === 'stuck' && g === step(3)) check(!ok(c, 'FR') && !has(c, 'FR', Yc), 'picture "stuck" (step 3)');
    if (cap === 'matching: back and right') { const m = match(c); check(!m[0] && m[1] && m[2] && !m[3], 'picture "matching: back and right"'); }
    if (cap === 'matching: across') { const m = match(c); check(m[0] && m[2] && !m[1] && !m[3], 'picture "matching: across"'); }
    if (cap === 'in its place, only turned') check(inPlace(c, 'UFR') && !ok(c, 'UFR'), 'picture "in its place, only turned"');
    if (cap === 'not in its place') check(!inPlace(c, 'UFL'), 'picture "not in its place"');
    if (cap === 'only 2 in place: impossible') check(C4('U').filter((x) => inPlace(c, x)).length === 2 && E4('U').every((x) => ok(c, x)), 'picture "only 2 in place"');
    if (cap === 'yellow right: 2 times') check(col(c, 'DFR', 'R') === Yc, 'picture "yellow right"');
    if (cap === 'yellow front: 4 times') check(col(c, 'DFR', 'F') === Yc, 'picture "yellow front"');
    if (cap === 'yellow down: done') check(col(c, 'DFR', 'D') === Yc, 'picture "yellow down"');
    if (cap === 'upside down') check(ctr(c, 'D') === Yc, 'picture "upside down"');
    if (cap === '1 corner turned: impossible') check(!ok(c, 'DFR') && inPlace(c, 'DFR') && CORNERS.filter((x) => !ok(c, x)).length === 1, 'picture "1 corner turned"');
  }
}
// pictures of one turn (turn: 'R'): the turning layer is the letter's layer, the big arrow lies on sides the camera sees,
// runs the true way of the turn (checked by turning its tail with the engine's own move) and matches the words of the step
const fakeCtx = new Proxy({}, { get: (t, k) => (k in t ? t[k] : () => {}), set: (t, k, v) => { t[k] = v; return true; } });
const WORDS = { // what the text says: on which side the arrow is seen, and which way it goes there
  R: ['F', [0, 1, 0]], "R'": ['F', [0, -1, 0]], L: ['F', [0, -1, 0]], U: ['F', [-1, 0, 0]], D: ['F', [1, 0, 0]], F: ['U', [1, 0, 0]], B: ['U', [-1, 0, 0]],
  "L'": ['F', [0, 1, 0]], "U'": ['F', [1, 0, 0]],
};
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const sideOf = (p, axis) => { let k = -1; for (let i = 0; i < 3; i++) if (i !== axis && (k < 0 || Math.abs(p[i]) > Math.abs(p[k]))) k = i; const n = [0, 0, 0]; n[k] = Math.sign(p[k]); return n; };
let turns = 0;
for (const g of COURSE.g) for (const p of g.pics || []) for (const fr of p.f) {
  if (!fr.turn) continue;
  turns++;
  const name = g.n + ' · ' + fr.cap, c = C.drawPic(fakeCtx, 100, 100, fr, 'yellow'), t = c.turn, mv = P(fr.turn)[0];
  check(t && t.mv.axis === mv.axis && t.mv.layers.join() === mv.layers.join() && t.mv.q === mv.q, name + ': the lit layer is not the layer of ' + fr.turn);
  check(fr.cap.split(' ')[0] === fr.turn, name + ': the caption does not name the turn ' + fr.turn);
  if (!t) continue;
  const pts = t.pts, a = pts[0], z = pts[pts.length - 1];
  check(pts.every((q) => { const n = sideOf(q, mv.axis); return dot(n, [t.cam[0] - q[0], t.cam[1] - q[1], t.cam[2] - q[2]]) > 0 && dot(n, t.cam) > 1.5; }), name + ': the arrow runs over a side the picture does not show');
  const turned = (q, sign) => { const x = [{ home: [0, 0, 0], pos: q.slice(), rot: [1, 0, 0, 0, 1, 0, 0, 0, 1], e: 1 }]; C.applyMove(x, { axis: mv.axis, layers: [q[mv.axis]], q: sign }); return x[0].pos; };
  const ang = (u, v) => { const i = (mv.axis + 1) % 3, j = (mv.axis + 2) % 3; return Math.acos(Math.max(-1, Math.min(1, (u[i] * v[i] + u[j] * v[j]) / Math.hypot(u[i], u[j]) / Math.hypot(v[i], v[j])))) * 180 / Math.PI; };
  const half = Math.abs(mv.q) === 2, sign = mv.q > 0 ? 1 : -1;
  if (!half) check(ang(turned(a, sign), z) < 20 && ang(turned(a, -sign), z) > 150, name + ': the arrow does not run the way the engine turns ' + fr.turn);
  check(half ? ang(a, z) > 150 : ang(a, z) > 80 && ang(a, z) < 120, name + ': the arrow is not ' + (half ? 'a half' : 'a quarter') + ' of the way round');
  const w = WORDS[fr.turn];
  if (w) { const n = DV[w[0]]; let seen = 0, right = 0;
    for (let i = 1; i < pts.length; i++) { const q = pts[i]; if (sideOf(q, mv.axis).join() !== n.join()) continue; seen++; const d = [q[0] - pts[i - 1][0], q[1] - pts[i - 1][1], q[2] - pts[i - 1][2]]; if (dot(d, w[1]) > 0) right++; }
    check(seen >= 5 && right === seen, name + ': the arrow does not go the way the text says (' + w[0] + ')'); }
}
// the looping animations play the moves the sentence names, and their still pictures (for the print sheet) are the same moves one by one
for (const g of COURSE.g) for (const p of g.pics || []) {
  if (!p.play) continue;
  check(g.t[p.at].includes(p.play), g.n + ': the animation ' + p.play + ' is not the moves of its sentence');
  const seq = p.f.filter((fr) => fr.turn).map((fr) => fr.turn).join(' ');
  check(seq === p.play && p.f.every((fr, i) => (fr.s || '') === p.play.split(' ').slice(0, i).join(' ')), g.n + ': the still pictures of ' + p.play + ' are not its moves one by one');
  const c = st(''); for (let i = 0; i < 6; i++) apply(c, p.play); check(C.looksSolved(c), g.n + ': ' + p.play + ' 6 times is not back to the start');
}
// every step can already be finished when the learner arrives: before its first move the text must say so ("already")
for (const g of COURSE.g.filter((x) => /^Step \d/.test(x.n))) {
  const moves = g.t.findIndex((t) => /[RLUDFB]'? [RLUDFB]|4 moves|twice|\([UDRLFBy]'?\)/.test(t)), done = g.t.findIndex((t) => /\balready\b/.test(t));
  check(done >= 0 && (moves < 0 || done < moves), g.n + ': no sentence before the moves says what to do if this step is already done');
}
// step 7: every bottom corner has a yellow sticker, so the text must never say "a corner without yellow"
check(!step(7).t.some((t) => /without yellow/i.test(t)), 'step 7 still says "a corner without yellow"');
// step 7 examples outline the corner they turn: it is the corner at the front right of the bottom layer (for the bottom turn: the one that arrives there)
for (const k of step(7).c) {
  check(k.focus === 'DFR', k.n + ': the example does not mark the corner it works on');
  const a = cardStart(k), b = cardEnd(k), c = k.focusEnd ? b : a;
  check(colours(c, 'DFR').includes(Yc) && (k.focusEnd ? col(c, 'DFR', 'D') !== Yc : true), k.n + ': the marked corner is not a yellow corner to work on');
}
check(turns >= 19, 'the turn pictures are missing (' + turns + ')');
console.log(`${checks} checks, ${pics} pictures (${turns} of one turn): ${bad} problems`);
process.exitCode = bad ? 1 : 0;
