// Tests for the Megaminx course (data/other.js). Run from the project folder:  node test/megaminx-test.js
// Every example is replayed on the Megaminx model of puzzles.js, and every rule the course gives is followed by a small program
// on many positions:
//  0. the letters: the corner view, x and y (whole puzzle), the 4 moves 6 times = back to the start
//  1. white star: each example puts the white-green edge in, from the place its name says, and keeps everything else
//  2. white corners (1, 3 or 5 times the 4 moves, from the three ways white can face) and the two edge inserts
//  3. one face after another, in the course's order (yellow, blue, red, purple, green): for every place of every face, the way the
//     text picks (star piece: R first, or F' first when R lifts a finished piece into the top; corners: the 4 moves; edges: the two
//     inserts) puts the piece in and keeps every finished piece
//  4. grey star: which edges each sequence flips; following the text from every reachable position gives the star
//  5. line up the star: the sequence keeps the front and left edges; following the text solves every position
//  6. turn the grey corners: 2 or 4 times the 4 moves, turning only the bottom, ends with all grey down and everything back
//  7. corners to their places: forward and backward, alternating, following the text, solves every position
global.window = { MORE_SETS: [] };
const dir = process.cwd();
for (const f of ['puzzles.js', 'data/other.js']) require(dir + '/' + f);
const PZ = window.Puzzles, T = PZ._test, Z = 'Megaminx';
let n = 0, bad = 0;
const check = (ok, msg) => { n++; if (!ok) { bad++; if (bad <= 60) console.log('PROBLEM ' + msg); } };

// ----- the model, seen as pieces with colours
const P = PZ.pieces(Z);
const m0 = T.MODEL[Z](), FN = Object.keys(m0.names), NRM = m0.normals;
const st = (alg) => { const m = T.MODEL[Z](); if (alg && alg.trim()) PZ.parse(Z, alg).forEach((mv) => PZ.applyMove(m, mv)); return m; };
const ap = (m, alg) => { if (alg && alg.trim()) PZ.parse(Z, alg).forEach((mv) => PZ.applyMove(m, mv)); return m; };
const LET = { '#f4f4f4': 'W', '#ffd500': 'Y', '#1faa4b': 'G', '#1565d8': 'B', '#d92b2b': 'R', '#ff8a1c': 'O', '#8e44c9': 'P', '#9aa0ac': 'Gy', '#8fd16a': 'LG', '#f48fb1': 'Pk', '#fff3b0': 'Cr', '#7ec8ff': 'LB' };
const stFace = (s) => { const q = s.p, nn = T.unit(T.cross(T.sub(q[1], q[0]), T.sub(q[2], q[0]))); let b = -2, bi = 0; NRM.forEach((x, i) => { const d = T.dot(nn, x); if (d > b) { b = d; bi = i; } }); return FN.find((k) => m0.names[k] === bi); };
const centreCol = (m, f) => { const i = P.list.findIndex((l) => l.length === 1 && stFace(m.st[l[0]]) === f); return LET[m.st[P.list[i][0]].c]; };
const pc = (label) => PZ.pieceAt(Z, label);
function where(m, label) { const o = {}; for (const i of P.list[pc(label)]) o[LET[m.st[i].c]] = stFace(m.st[i]); return o; }
const place = (m, label) => Object.values(where(m, label)).sort().join('-');
const ok = (m, label) => { const w = where(m, label); return Object.keys(w).every((c) => centreCol(m, w[c]) === c); };
const inv = (a) => a.split(' ').filter(Boolean).reverse().map((t) => { const mm = /^(.*?)('?)([2-4]?)$/.exec(t); return mm[1] + (mm[2] ? '' : "'") + mm[3]; }).join(' ');
const labels = P.name, has = (l, c) => l.split('-').includes(c), kind = (l) => l.split('-').length;
const allOk = (m) => labels.every((l) => ok(m, l));
const clone = (m) => { const c = T.MODEL[Z](); c.st.forEach((s, i) => { s.p = m.st[i].p.map((q) => q.slice()); }); return c; };
const UP = ['G', 'R', 'B', 'Y', 'P']; // the faces round white
const rep = (a, k) => Array(k).fill(a).join(' ');
let seed = 11; const rnd = (k) => { seed = (seed * 16807) % 2147483647; return seed % k; };

// ----- the course
const C = window.MORE_SETS.find((s) => s.id === 'Megaminx');
check(!!C && C.g.length === 8, 'the Megaminx course has 8 parts');
check(!C.alt, 'the course holds its positions itself (no alt)');
const G = (i) => C.g[i], card = (gi, name) => G(gi).c.find((k) => k.n === name);
const algOf = (gi, name) => { const k = card(gi, name); check(!!k, 'card "' + name + '" in ' + G(gi).n); return k ? k.a[0].m : ''; };
const holdOf = (gi, name) => { const k = card(gi, name); return (k && k.end) || ''; };
const startOf = (gi, name) => st(holdOf(gi, name) + ' ' + inv(algOf(gi, name)));
// every card: the model reads every move, the start is the course's position, and the moves end where the card says
for (const g of C.g) for (const k of g.c) for (const a of k.a) {
  let mv = null; try { mv = PZ.parse(Z, a.m); } catch (e) { check(false, k.n + ': ' + e.message); continue; }
  const m = PZ.start(Z, mv, a.end || k.end, false), e = clone(m); mv.forEach((x) => PZ.applyMove(e, x));
  check(k.n === 'Forward' || !allOk(m), g.n + ' / ' + k.n + ': the start is not already solved');
  check(k.n === 'Forward' ? !allOk(e) : allOk(e), g.n + ' / ' + k.n + ': the moves end ' + (k.n === 'Forward' ? 'with the corner up' : 'solved'));
}
// every picture and animation can be drawn: its moves read, its pieces exist
for (const g of C.g) for (const pic of g.pics || []) {
  const frames = pic.play ? [{ s: pic.s, mask: pic.mask }] : pic.f;
  if (pic.play) { try { PZ.parse(Z, pic.play); } catch (e) { check(false, g.n + ': animation moves ' + pic.play); } }
  for (const fr of frames) {
    try { st(fr.s || ''); } catch (e) { check(false, g.n + ': picture moves ' + fr.s); }
    for (const r of fr.ring || []) check(pc(r) >= 0, g.n + ': the piece ' + r + ' exists');
    for (const r of String(fr.mask || '').split(/\s+/).filter((x) => x && x !== 'c' && x !== 'all' && !x.endsWith('*') && !x.includes('+'))) check(pc(r) >= 0, g.n + ': mask piece ' + r + ' exists');
    if (fr.turn) { try { PZ.parse(Z, fr.turn); } catch (e) { check(false, g.n + ': turn ' + fr.turn); } }
  }
}

// ----- 0. letters
{
  const m = st('');
  check(centreCol(m, 'U') === 'W' && centreCol(m, 'F') === 'G' && centreCol(m, 'R') === 'R', 'solved: white on top, green at the front, red at the right');
  const d = T.MODEL[Z](), r = (t) => d.read(t).axis, dot = T.dot;
  check(dot(r('F'), r('R')) > 0.3 && dot(r('F'), r('U')) > 0.3 && dot(r('R'), r('U')) > 0.3, 'F, R and U meet at one corner');
  check(dot(r('D'), r('F')) > 0.3 && dot(r('D'), r('R')) > 0.3 && dot(r('D'), r('U')) < 0, 'D touches F and R, and is below');
  check(dot(r('L'), r('F')) > 0.3 && dot(r('L'), r('U')) > 0.3 && dot(r('L'), r('R')) < 0.3, 'L is left of F, on top');
  const y = st('y'); check(centreCol(y, 'U') === 'W' && centreCol(y, 'F') === 'R', 'y: the right face comes to the front, the top stays');
  const x = st('x'); check(centreCol(x, 'R') === 'R' && centreCol(x, 'U') === 'G', 'x: the front goes up, R stays');
  check(allOk(st(rep("R U R' U'", 6))) && !allOk(st(rep("R U R' U'", 3))), 'the 4 moves 6 times: back to the start');
  const T0 = { WD: ["x' x'", { D: 'W', F: 'B', R: 'R' }], YD: ["x x y' x y'", { D: 'Y', F: 'O', R: 'LG', U: 'Gy' }], BD: ["x x y' x", { D: 'B', F: 'LG', R: 'Pk', U: 'Gy' }], GD: ["x x y y x'", { D: 'G', F: 'Cr', R: 'LB', U: 'Gy' }], GB: ["y' x y'", { D: 'Gy', F: 'O', R: 'LB' }] };
  for (const k in T0) { const mm = st(T0[k][0]); check(Object.keys(T0[k][1]).every((f) => centreCol(mm, f) === T0[k][1][f]), 'hold ' + k + ' shows ' + JSON.stringify(T0[k][1])); }
}

// ----- 1. white star (white on top)
{
  const W = labels.filter((l) => has(l, 'W'));
  const want = { 'Edge on the green face': ['D-F', { G: 'F', W: 'D' }], 'Edge far away': ['D-DL', null], 'It came up flipped': ['F-U', { W: 'F', G: 'U' }], 'Stuck half way down': ['F-R', null], 'On top in the wrong place': ['R-U', { W: 'U' }] };
  for (const name in want) {
    const m = startOf(1, name), [pl, w] = want[name];
    check(place(m, 'G-W') === pl, 'step 1 / ' + name + ': the edge starts at ' + pl + ' (is ' + place(m, 'G-W') + ')');
    if (w) check(Object.keys(w).every((c) => where(m, 'G-W')[c] === w[c]), 'step 1 / ' + name + ': the edge faces ' + JSON.stringify(w));
    check(W.filter((l) => kind(l) === 2 && l !== 'G-W' && (name !== 'On top in the wrong place' || l !== 'R-W')).every((l) => ok(m, l)), 'step 1 / ' + name + ': the other white edges are in place at the start'); // (the edge it sits on belongs elsewhere)
  }
  // "turn the faces at the bottom, never the white top": the faces that do not touch white never move a white edge that is in place
  for (const f of ['D', 'DL', 'DBR', 'DBL', 'DB', 'Bo']) { const m = st(f); check(W.filter((l) => kind(l) === 2).every((l) => ok(m, l)), 'step 1: turning ' + f + ' keeps the white star'); }
  // "an edge on the green face comes up by turning the green face": wherever the edge sits on the green face's rim, with green on it
  let seen = 0;
  for (const s of ['', 'F', 'F2', "F'", "F'2"]) for (const flip of ['', "F U' R U"]) {
    const m = st(inv(flip) + ' ' + s); if (!has(place(m, 'G-W'), 'F') || where(m, 'G-W').G !== 'F') continue; seen++;
    check(['', 'F', 'F2', "F'", "F'2"].some((t) => { const e = ap(clone(m), t); return W.filter((l) => kind(l) === 2).every((l) => ok(e, l)); }), 'step 1: green on the green face at ' + place(m, 'G-W') + ' comes up by turning green');
  }
  check(seen >= 4, 'step 1: checked ' + seen + ' places on the green face');
}

// ----- 2. white corners and the next edges (white at the bottom)
{
  const doneW = labels.filter((l) => has(l, 'W') && l !== 'W'), side = labels.filter((l) => kind(l) === 2 && l.split('-').every((c) => UP.includes(c)));
  const faces = { 'White faces right': ['R', 1], 'White faces up': ['U', 3], 'White faces you': ['F', 5] };
  for (const name in faces) {
    const m = startOf(2, name);
    check(place(m, 'B-R-W') === 'F-R-U' && where(m, 'B-R-W').W === faces[name][0], 'step 2 / ' + name + ': the corner is at the front right of the top, white facing ' + faces[name][0]);
    check(algOf(2, name) === rep("R U R' U'", faces[name][1]), 'step 2 / ' + name + ': the 4 moves ' + faces[name][1] + ' times');
    // the rule: do the 4 moves until white faces down; no other white piece moves out on the way
    const e = clone(m); let k = 0;
    while (!(place(e, 'B-R-W') === 'D-F-R' && ok(e, 'B-R-W')) && k < 7) { ap(e, "R U R' U'"); k++; check(doneW.filter((l) => l !== 'B-R-W').every((l) => ok(e, l)), 'step 2 / ' + name + ': the other white pieces stay after ' + k); }
    check(k === faces[name][1], 'step 2 / ' + name + ': white faces down after ' + k + ' times');
  }
  { const m = startOf(2, 'Edge goes in to the right'); check(place(m, 'B-R') === 'F-U' && where(m, 'B-R').B === 'F', 'step 2: right insert starts with the edge at the front of the top, its front colour matching'); }
  { const m = startOf(2, 'Edge comes in from the right'); check(place(m, 'B-R') === 'R-U' && where(m, 'B-R').R === 'R', 'step 2: the other insert starts with the edge at the right of the top, its right colour matching'); }
  // "bring it there, turning only faces that do not touch white": from every spot in the top part, the corner reaches the front right
  // of the top, and the edge reaches one of the two spots the inserts start from
  {
    const FACES = ['U', 'F', 'R', 'L', 'D', 'DL', 'BR', 'BL', 'DBR', 'DBL', 'DB', 'Bo'];
    const free = FACES.filter((f) => { const m = st("x' x' " + f); return doneW.every((l) => ok(m, l)); });
    check(free.length === 6, 'step 2: 6 faces do not touch white (' + free.join(' ') + ')');
    const reach = (label, goal) => { // every spot (and way round) of the piece from which free turns lead to a goal
      const key = (m) => JSON.stringify(where(m, label)), seen = new Map(), todo = [];
      for (const g of goal) { const k = key(st("x' x' " + g)); if (!seen.has(k)) { seen.set(k, g); todo.push(g); } }
      while (todo.length) { const s0 = todo.shift(); for (const f of free) for (const t of [f, f + "'"]) { const s1 = (s0 + ' ' + t).trim(), k = key(st("x' x' " + s1)); if (!seen.has(k)) { seen.set(k, s1); todo.push(s1); } } }
      return seen.size;
    };
    check(reach('B-R-W', [inv(rep("R U R' U'", 1)), inv(rep("R U R' U'", 3)), inv(rep("R U R' U'", 5))]) === 45, 'step 2: a white corner reaches the front right of the top from all 15 spots of the top part, any way round');
    check(reach('B-R', [inv("U R U R' U' F' U' F U"), inv("U' F' U' F U R U R' U'")]) === 40, 'step 2: an edge reaches one of the two starting spots from all 20 spots of the top part, either way round');
  }
  for (const a of ["U R U R' U' F' U' F U", "U' F' U' F U R U R' U'"]) {
    const m = st("x' x' " + inv(a));
    check(doneW.every((l) => ok(m, l)), 'step 2: ' + a + ' keeps the white face');
    check(side.filter((l) => !ok(m, l)).join() === 'B-R', 'step 2: ' + a + ' moves only the edge it puts in, of the edges above white');
  }
}

// ----- 3. one face after another
{
  const IR = "U R U R' U' F' U' F U", IR2 = "U' F' U' F U R U R' U'", M4 = "R U R' U'";
  const rots = [''];
  { const seen = new Set(), key = (w) => ['U', 'F', 'R'].map((f) => centreCol(st(w), f)).join(); seen.add(key('')); for (let i = 0; i < rots.length; i++) for (const g of ['x', "x'", 'y', "y'"]) { const w = (rots[i] + ' ' + g).trim(), k = key(w); if (!seen.has(k)) { seen.add(k); rots.push(w); } } }
  check(rots.length === 60, 'x and y reach all 60 ways to hold the puzzle (' + rots.length + ')');
  const holdsFor = (want) => rots.filter((r) => { const m = st(r); return Object.keys(want).every((f) => centreCol(m, f) === want[f]); });
  const done = new Set([...labels.filter((l) => has(l, 'W') && l !== 'W'), ...labels.filter((l) => kind(l) === 2 && l.split('-').every((c) => UP.includes(c)))]);
  const keeps = (h, alg, t) => { const s0 = st(h + ' ' + inv(alg)); if (ok(s0, t) || ![...done].every((d) => ok(s0, d))) return false; const e = ap(s0, alg); return ok(e, t) && [...done].every((d) => ok(e, d)); };
  const lifts = (h, turn, set) => { const m = ap(st(h), turn); return [...(set || done)].some((d) => Object.values(where(m, d)).includes('U')); };
  let places = 0, rFirst = 0, fFirst = 0; const fNames = [];
  for (const X of ['Y', 'B', 'R', 'P', 'G']) {
    const star = labels.filter((l) => kind(l) === 2 && has(l, X) && !done.has(l));
    const corners = labels.filter((l) => kind(l) === 3 && has(l, X) && !done.has(l));
    const edges = corners.map((c) => c.split('-').filter((x) => x !== X)).filter((p) => p.every((q) => !UP.includes(q))).map((p) => labels.find((l) => kind(l) === 2 && p.every((q) => has(l, q))));
    for (const t of star) {
      const y = t.split('-').find((c) => c !== X), hr = holdsFor({ D: X, R: y })[0], hf = holdsFor({ D: X, F: y })[0];
      const useR = !lifts(hr, 'R');
      const way = useR ? [hr, 'R', "R'"] : [hf, "F'", 'F'];
      if (useR) rFirst++; else { fFirst++; fNames.push(t); check(!lifts(hf, "F'"), 'step 3: ' + t + ': F\' does not lift a finished piece'); }
      for (const ins of [IR, IR2]) check(keeps(way[0], way[1] + ' ' + ins + ' ' + way[2], t), 'step 3: star piece ' + t + ' with ' + way[1] + ' first and ' + ins + ' keeps everything done');
      const m = ap(st(way[0]), way[1]); check(place(m, t) === 'F-R', 'step 3: ' + t + ': after ' + way[1] + ' its place is at the front right');
      done.add(t); places++;
    }
    for (const t of corners) {
      const [a, b] = t.split('-').filter((c) => c !== X), h = holdsFor({ D: X, F: a, R: b })[0] || holdsFor({ D: X, F: b, R: a })[0];
      check(!!h, 'step 3: a hold for corner ' + t);
      for (const k of [1, 3, 5]) check(keeps(h, rep(M4, k), t), 'step 3: corner ' + t + ' with the 4 moves ' + k + ' times keeps everything done');
      done.add(t); places++;
    }
    for (const t of edges) {
      const [a, b] = t.split('-'), h = holdsFor({ D: X, F: a, R: b })[0] || holdsFor({ D: X, F: b, R: a })[0];
      check(!!h, 'step 3: a hold for edge ' + t);
      for (const ins of [IR, IR2]) check(keeps(h, ins, t), 'step 3: edge ' + t + ' with ' + ins + ' keeps everything done');
      done.add(t); places++;
    }
  }
  check(places === 25, 'step 3: every place of the five faces checked (' + places + ')');
  check(labels.filter((l) => !has(l, 'Gy') && kind(l) > 1).every((l) => done.has(l)), 'step 3: after the five faces only the grey pieces are left');
  console.log('step 3: ' + places + ' places; star pieces with R first ' + rFirst + ', with F\' first ' + fFirst + ' (' + fNames.join(' ') + ')');
  // the examples
  { const m = startOf(3, 'Star piece: R first'); check(place(m, 'LG-Y') === 'F-U', 'step 3 card: R first, the piece starts at the front of the top'); }
  { const m = startOf(3, 'Star piece: F first'); check(place(m, 'B-LG') === 'R-U', 'step 3 card: F first, the piece starts at the right of the top'); }
}

// ----- 4. grey star (grey on top)
const GT = "x x y y x'", GB = "y' x y'";
const greyE = labels.filter((l) => kind(l) === 2 && has(l, 'Gy')), greyC = labels.filter((l) => kind(l) === 3 && has(l, 'Gy'));
const nonGrey = labels.filter((l) => !has(l, 'Gy') && kind(l) > 1);
{
  const STAR = "F U R U' R' F'", STAR2 = "F R U R' U' F'";
  const flipped = (m) => greyE.filter((e) => where(m, e).Gy !== 'U').map((e) => place(m, e)).sort().join(' ');
  check(flipped(st(GT + ' ' + inv(STAR))) === 'F-U R-U', 'step 4: F U R U\' R\' F\' flips the front and right edges');
  check(flipped(st(GT + ' ' + inv(STAR2))) === 'BR-U F-U', 'step 4: F R U R\' U\' F\' flips the front and back right edges');
  check(flipped(startOf(4, 'Four wrong')).split(' ').length === 4, 'step 4: the "four wrong" card starts with four');
  for (const a of [STAR, STAR2]) { const m = st(GT + ' ' + a); check(nonGrey.every((l) => ok(m, l)), 'step 4: ' + a + ' moves only grey pieces'); }
  const RING = ['F', 'R', 'BR', 'BL', 'L'];
  const patterns = new Map();
  for (let t = 0; t < 400; t++) { const a = []; for (let i = 0; i < 6; i++) a.push([STAR, STAR2, 'U', "U'"][rnd(4)]); const m = st(GT + ' ' + a.join(' ')); const f = flipped(m); if (!patterns.has(f)) patterns.set(f, m); }
  let most = 0;
  for (const [f, ms] of patterns) {
    const m = clone(ms); let seqs = 0;
    while (flipped(m) && seqs < 4) {
      const wrong = () => RING.filter((s) => greyE.some((e) => place(m, e) === ['U', s].sort().join('-') && where(m, e).Gy !== 'U'));
      let did = false;
      for (let k = 0; k < 5 && !did; k++) { const w = wrong(); if (w.includes('F') && w.includes('R')) { ap(m, STAR); did = true; } else if (w.includes('F') && w.includes('BR')) { ap(m, STAR2); did = true; } else ap(m, 'U'); }
      if (!did) break; seqs++;
    }
    most = Math.max(most, seqs);
    check(!flipped(m) && nonGrey.every((l) => ok(m, l)), 'step 4: the rule makes the star from ' + (f || 'none'));
  }
  check(patterns.size === 16, 'step 4: all 16 patterns of flipped edges reached (' + patterns.size + ')');
  console.log('step 4: ' + patterns.size + ' patterns, at most ' + most + ' sequences');
}

// ----- 5. line up the star (grey on top)
{
  const LINE = "R U R' U R U3 R'", RING = ['F', 'R', 'BR', 'BL', 'L'];
  const Uk = (k) => ['', 'U', 'U2', 'U3', 'U4'][((k % 5) + 5) % 5], Yk = (k) => ['', 'y', 'y2', "y'2", "y'"][((k % 5) + 5) % 5];
  const right = (m) => RING.filter((f) => { const e = greyE.find((l) => place(m, l) === ['U', f].sort().join('-')); return e && ok(m, e); });
  const nAfter = (m, a) => right(ap(clone(m), a)).length;
  { const m = st(GT + ' ' + inv(LINE)); check(right(m).join() === 'F,L', 'step 5: the sequence keeps the front and left edges (start: ' + right(m).join() + ')'); }
  { const m = st(GT + ' ' + LINE); check(nonGrey.every((l) => ok(m, l)), 'step 5: the sequence moves only grey pieces'); }
  const kindOf = (m) => { let bn = -1, bk = 0; for (let k = 0; k < 5; k++) { const v = nAfter(m, Uk(k)); if (v > bn) { bn = v; bk = k; } } const r = right(ap(clone(m), Uk(bk))), i = RING.indexOf(r[0]), j = RING.indexOf(r[1]); return bn === 5 ? 'done' : bn === 2 ? ((i - j + 5) % 5 === 1 || (j - i + 5) % 5 === 1 ? 'next' : 'across') : 'one'; };
  { const m = startOf(5, 'Two next to each other, once'); check(kindOf(m) === 'next' && right(m).join() === 'F,L', 'step 5 card: two next to each other at the front and left'); }
  { const m = startOf(5, 'Two next to each other, twice'); check(right(m).join() === 'F,L' && !allOk(ap(clone(m), LINE)), 'step 5 card: two at the front and left, not solved after once'); }
  { const m = startOf(5, 'Two not next to each other'); check(kindOf(m) === 'across' && right(ap(clone(m), 'U')).join() === 'F', 'step 5 card: two across, U makes one match at the front'); }
  function run(m) {
    let seqs = 0, acrossSeqs = 0;
    for (let guard = 0; guard < 10; guard++) {
      let bk = 0, best = -1; for (let k = 0; k < 5; k++) { const v = nAfter(m, Uk(k)); if (v > best) { best = v; bk = k; } }
      ap(m, Uk(bk)); if (best === 5) return { seqs, acrossSeqs };
      const r = right(m), i = RING.indexOf(r[0]), j = RING.indexOf(r[1]);
      if (best === 2 && ((i - j + 5) % 5 === 1 || (j - i + 5) % 5 === 1)) { // hold them at the front and the left
        ap(m, Yk((i - j + 5) % 5 === 1 ? i : j)); ap(m, LINE); seqs++;
        if (Math.max(...[0, 1, 2, 3, 4].map((k) => nAfter(m, Uk(k)))) < 5) { ap(m, LINE); seqs++; }
        continue;
      }
      if (best === 2) { // across: one step to the right or to the left gives exactly one
        const u = ['U', "U'"].filter((x) => nAfter(m, x) === 1); if (!u.length) return null;
        ap(m, u[0]); ap(m, Yk(RING.indexOf(right(m)[0])));
        let g = 0; for (; g < 2; g++) { ap(m, LINE); seqs++; acrossSeqs++; const rr = right(m); if (rr.includes('F') && (rr.includes('R') || rr.includes('L'))) break; }
        if (g === 2) return null;
        continue;
      }
      ap(m, LINE); seqs++;
    }
    return null;
  }
  const kinds = {}; let most = 0, mostAcross = 0, solved = 0; const N = 300;
  for (let t = 0; t < N; t++) {
    const a = []; for (let i = 0; i < 8; i++) a.push(rnd(2) ? LINE : ['U', 'U2', "U'", 'y', "y'"][rnd(5)]);
    const m = st(GT + ' ' + a.join(' ')); kinds[kindOf(m)] = (kinds[kindOf(m)] || 0) + 1;
    const r = run(m);
    if (r && greyE.every((e) => ok(m, e)) && nonGrey.every((l) => ok(m, l))) { solved++; most = Math.max(most, r.seqs); mostAcross = Math.max(mostAcross, r.acrossSeqs); }
  }
  check(solved === N, 'step 5: the text solves every position (' + solved + ' of ' + N + ')');
  check(kinds.next && kinds.across && kinds.one, 'step 5: all three kinds seen ' + JSON.stringify(kinds));
  console.log('step 5: ' + solved + ' of ' + N + ' solved, at most ' + most + ' sequences (across part at most ' + mostAcross + '), ' + JSON.stringify(kinds));
}

// ----- 6 and 7 (grey at the bottom)
{
  const SX = "R U R' U'", FWD = "R U R'", BWD = "R U' R'";
  const D = (k) => ['', 'D', 'D2', 'D3', 'D4'][((k % 5) + 5) % 5];
  const at = (m, list, pl) => list.find((l) => place(m, l) === pl);
  const down = (m, l) => where(m, l).Gy === 'D';
  const upToD = (m) => { for (let k = 0; k < 5; k++) if (allOk(ap(clone(m), D(k)))) return true; return false; };
  const slotRight = (m, pl) => { const c = at(m, greyC, pl); if (!c) return false; const [a, b] = pl.split('-').filter((x) => x !== 'D'); const ea = at(m, greyE, ['D', a].sort().join('-')), eb = at(m, greyE, ['D', b].sort().join('-')); const want = c.split('-').filter((x) => x !== 'Gy').sort().join(); return [ea, eb].map((e) => e && e.split('-').find((x) => x !== 'Gy')).sort().join() === want && down(m, c); };
  const SLOTS = []; { const m = st(''); for (const l of labels) { const p = place(m, l); if (kind(l) === 3 && p.split('-').includes('D')) SLOTS.push(p); } }
  check(SLOTS.length === 5, 'the bottom has 5 corner places');
  const allRight = (m) => SLOTS.every((pl) => slotRight(m, pl));
  // positions where only the grey part is mixed: made from moves that touch only the grey part (checked)
  const TW = "R' D' R D R' D' R D U R' D' R D R' D' R D R' D' R D R' D' R D U'";
  const LL = ["L' U2 R U'2 L U2 R' U'2", "R U'2 L' U2 R' U'2 L U2", TW, 'U', "U'", "R U R' U R U3 R' U", "U' R U2 R' U' R U' R'"];
  for (const a of LL) { const m = st(GT + ' ' + a); check(nonGrey.every((l) => ok(m, l)), 'a mixing sequence touches only the grey part: ' + a); }
  const TO_DOWN = "x' x'";
  check(centreCol(st(GT + ' ' + TO_DOWN), 'D') === 'Gy', 'turning over puts grey at the bottom');
  { const m = startOf(6, 'Grey faces right'); check(where(m, at(m, greyC, 'D-F-R')).Gy === 'R', 'step 6 card: grey faces right'); }
  { const m = startOf(6, 'Grey faces you'); check(where(m, at(m, greyC, 'D-F-R')).Gy === 'F', 'step 6 card: grey faces you'); }
  { const m = st(GB); ap(m, FWD); check(!place(m, 'Gy-LB-O').includes('D'), 'step 7: forward takes the corner at the front right of the bottom up'); }
  { const m = startOf(7, 'Backward'); check(!place(m, 'Gy-LB-O').includes('D'), 'step 7: backward brings a corner from the top down'); }
  function step6(m) {
    for (let guard = 0; guard < 20 && greyC.some((l) => !down(m, l)); guard++) {
      let g = 0; while (down(m, at(m, greyC, 'D-F-R')) && g++ < 5) ap(m, 'D'); // turn only the bottom
      const c0 = at(m, greyC, 'D-F-R'); let r = 0;
      do { ap(m, SX); r++; } while (!(place(m, c0) === 'D-F-R' && down(m, c0)) && r < 7);
      if (r !== 2 && r !== 4) return false;
    }
    return greyC.every((l) => down(m, l));
  }
  const looks = (m) => { const near = nonGrey.filter((l) => Object.values(where(m, l)).includes('U')); return near.filter((l) => ok(m, l)).length / near.length; }; // how much of the top face looks solved (its pieces that are not grey)
  function step7(m, hint) {
    let next = 'f', k = 0;
    for (let guard = 0; guard < 60 && !allRight(m); guard++) {
      const up = greyC.find((l) => !place(m, l).split('-').includes('D'));
      if (up) {
        const want = up.split('-').filter((x) => x !== 'Gy').sort().join(); let g = 0;
        const gap = () => ['D-F', 'D-R'].map((pl) => { const e = at(m, greyE, pl); return e && e.split('-').find((x) => x !== 'Gy'); }).sort().join();
        while (gap() !== want && g++ < 5) ap(m, 'D');
        if (gap() !== want) return null;
      } else { let g = 0; while (slotRight(m, 'D-F-R') && g++ < 5) ap(m, 'D'); }
      hint.push([next, looks(m)]);
      ap(m, next === 'f' ? FWD : BWD); next = next === 'f' ? 'b' : 'f'; k++;
    }
    return allRight(m) && upToD(m) ? k : null;
  }
  let ok6 = 0, ok7 = 0, most7 = 0, hintBad = 0, hintN = 0; const N = 150, reps = new Set();
  for (let t = 0; t < N; t++) {
    const a = []; for (let i = 0; i < 20; i++) a.push(LL[rnd(5)]);
    const m = st(GT + ' ' + a.join(' ') + ' ' + TO_DOWN);
    if (!step6(m)) { check(false, 'step 6: the 4 moves did not take 2 or 4 times'); continue; }
    if (!nonGrey.every((l) => ok(m, l))) { check(false, 'step 6: after the last corner, the rest is not back'); continue; }
    ok6++;
    const hint = [], r = step7(m, hint);
    if (r !== null) { ok7++; most7 = Math.max(most7, r); } else check(false, 'step 7: the text did not solve a position');
    for (const [nx, l] of hint.slice(1)) { hintN++; if ((nx === 'b') !== (l < 0.5)) hintBad++; }
  }
  check(ok6 === N, 'step 6: ' + ok6 + ' of ' + N + ' positions end with all grey down and everything else back');
  check(ok7 === ok6, 'step 7: ' + ok7 + ' of ' + ok6 + ' solved');
  console.log('step 6: ' + ok6 + ' of ' + N + '; step 7: ' + ok7 + ' solved, at most ' + most7 + ' move groups; the "forgot" hint is right ' + (hintN - hintBad) + ' of ' + hintN + ' times');
  check(hintBad === 0, 'step 7: the "forgot which one is next" hint is wrong ' + hintBad + ' of ' + hintN + ' times');
}

console.log((bad ? bad + ' problems' : '0 problems') + ' in ' + n + ' checks (Megaminx course)');
process.exitCode = bad ? 1 : 0;
