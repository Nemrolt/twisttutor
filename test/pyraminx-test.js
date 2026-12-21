// Tests for the Pyraminx course (data/other.js). Run from the project folder:  node test/pyraminx-test.js
// Every example is replayed on the Pyraminx model of puzzles.js, and every rule of the course is followed by a small program:
//  0. the letters: R' takes the right big tip down, L the left one; the 4 moves (right and left version)
//  1. small tips: a tip turn moves only the tip
//  2. three big tips carry yellow, one does not; turning them brings the three yellow centres together
//  3. yellow edges: both inserts start from the place the text says; "other colour faces you" -> U, then the left version; kicking out;
//     following the text finishes the yellow face from 2000 mixed puzzles
//  4. last three edges: all 12 positions, the three cases as the text names them, and following the text solves every one
global.window = { MORE_SETS: [] };
const dir = process.cwd();
for (const f of ['puzzles.js', 'data/other.js']) require(dir + '/' + f);
const PZ = window.Puzzles, T = PZ._test, Z = 'Pyraminx';
let n = 0, bad = 0;
const check = (ok, msg) => { n++; if (!ok) { bad++; if (bad <= 60) console.log('PROBLEM ' + msg); } };

// ----- the model, seen as pieces with colours
const P = PZ.pieces(Z), m0 = T.MODEL[Z]();
const LET = { '#1faa4b': 'G', '#1565d8': 'B', '#d92b2b': 'R', '#ffd500': 'Y' };
const st = (a) => { const m = T.MODEL[Z](); if (a && a.trim()) PZ.parse(Z, a).forEach((mv) => PZ.applyMove(m, mv)); return m; };
const ap = (m, a) => { if (a && a.trim()) PZ.parse(Z, a).forEach((mv) => PZ.applyMove(m, mv)); return m; };
const FN = ['G', 'B', 'R', 'Y']; // faces by their colour when solved: front G, right-back B, left-back R, bottom Y
const nrm = (s) => { const q = s.p; return T.unit(T.cross(T.sub(q[1], q[0]), T.sub(q[2], q[0]))); };
const homeN = {}; for (const s of m0.st) { const c = LET[s.c]; if (!homeN[c]) homeN[c] = nrm(s); }
const faceOf = (s) => { const v = nrm(s); let b = -2, f = null; for (const k of FN) { const d = T.dot(v, homeN[k]); if (d > b) { b = d; f = k; } } return f; };
const kind = (i) => (P.list[i].length === 2 ? 'edge' : P.cent(i) ? 'centre' : 'tip');
const where = (m, i) => { const o = {}; for (const s of P.list[i]) o[LET[m.st[s].c]] = faceOf(m.st[s]); return o; };
const faceCol = (m, f) => { const cnt = {}; P.list.forEach((l, i) => { if (kind(i) !== 'centre') return; for (const s of l) if (faceOf(m.st[s]) === f) { const c = LET[m.st[s].c]; cnt[c] = (cnt[c] || 0) + 1; } }); return Object.keys(cnt).sort((a, b) => cnt[b] - cnt[a])[0]; };
const okPiece = (m, i) => { const w = where(m, i); return Object.keys(w).every((c) => faceCol(m, w[c]) === c); };
const at = (m, i) => Object.values(where(m, i)).sort().join('-');
const inv = (a) => a.split(' ').filter(Boolean).reverse().map((t) => (t.endsWith("'") ? t.slice(0, -1) : t + "'")).join(' ');
const solved = (m) => PZ.solved(m);
const clone = (m) => { const c = T.MODEL[Z](); c.st.forEach((s, i) => { s.p = m.st[i].p.map((q) => q.slice()); }); return c; };
const idx = (name, k) => P.list.findIndex((_, i) => P.name[i] === name && kind(i) === k);
const E = (name) => idx(name, 'edge');
const Y = "U Dw'"; // the whole puzzle, turned round the top (checked below)
const RI = "R' L R L'", LI = "L R' L' R", RV = RI + " U' L' U L", LV = LI + " U R U' R'";
let seed = 5; const rnd = (k) => { seed = (seed * 16807) % 2147483647; return seed % k; };

check(P.list.filter((_, i) => kind(i) === 'tip').length === 4 && P.list.filter((_, i) => kind(i) === 'centre').length === 4 && P.list.filter((_, i) => kind(i) === 'edge').length === 6, 'the model has 4 tips, 4 centres and 6 edges');
check(solved(st(Y)) && solved(st([Y, Y, Y].join(' '))) && !solved(st('U')), 'U Dw\' turns the whole puzzle');

// ----- the course
const C = window.MORE_SETS.find((s) => s.id === 'Pyraminx');
check(!!C && C.g.length === 5, 'the Pyraminx course has 5 parts');
const card = (gi, name) => { const k = C.g[gi].c.find((x) => x.n === name); check(!!k, 'card "' + name + '"'); return k || { a: [{ m: '' }] }; };
const startOf = (gi, name) => { const k = card(gi, name); return st((k.end || '') + ' ' + inv(k.a[0].m)); };
check(!JSON.stringify(C).toLowerCase().includes('confirmed'), 'no "not confirmed" mark');
for (const g of C.g) for (const k of g.c) for (const a of k.a) {
  let mv = null; try { mv = PZ.parse(Z, a.m); } catch (e) { check(false, k.n + ': ' + e.message); continue; }
  const m = PZ.start(Z, mv, a.end || k.end, false), e = clone(m); mv.forEach((x) => PZ.applyMove(e, x));
  check(!solved(m), g.n + ' / ' + k.n + ': the start is not solved');
  check(k.n === 'Case 3' ? !solved(e) : solved(e), g.n + ' / ' + k.n + ': the moves end ' + (k.n === 'Case 3' ? 'in case 1' : 'solved'));
}
for (const g of C.g) for (const pic of g.pics || []) {
  const frames = pic.play ? [{ s: pic.s, mask: pic.mask }] : pic.f;
  if (pic.play) { try { PZ.parse(Z, pic.play); } catch (e) { check(false, g.n + ': animation ' + pic.play); } }
  for (const fr of frames) {
    try { st(fr.s || ''); } catch (e) { check(false, g.n + ': picture moves ' + fr.s); }
    for (const r of fr.ring || []) check(PZ.pieceAt(Z, r) >= 0, g.n + ': piece ' + r + ' exists');
    if (fr.turn) { try { PZ.parse(Z, fr.turn); } catch (e) { check(false, g.n + ': turn ' + fr.turn); } }
  }
}

// ----- 0. letters and the 4 moves
check(at(st("R'"), E('B-G')) === 'G-Y', "R': the right big tip goes down (the top right edge of the front goes to the bottom)");
check(at(st('L'), E('G-R')) === 'G-Y', 'L: the left big tip goes down (the top left edge of the front goes to the bottom)');
check(at(st('R'), E('G-Y')) === 'B-G' && at(st("L'"), E('G-Y')) === 'G-R', "R and L': back up");
check(card(0, 'The 4 moves, right version').a[0].m === RI && card(0, 'The 4 moves, left version').a[0].m === LI, 'the 4 moves: right and left version');
check(C.g[3].c.concat(C.g[4].c).every((k) => k.a.every((a) => a.m.split(' ').every((t) => /^[ULR]'?$/.test(t)))), 'steps 3 and 4 use only U, L and R');

// ----- 1. small tips
for (const t of ['u', 'l', 'r', 'b']) { const m = st(t); check(P.list.every((_, i) => kind(i) === 'tip' || okPiece(m, i)), 'the tip turn ' + t + ' moves only its tip'); }

// ----- 2. choose the yellow face
{
  const withY = ['B-G-R', 'G-R-Y', 'B-G-Y', 'B-R-Y'].filter((nm) => nm.split('-').includes('Y'));
  check(withY.length === 3, 'three of the four big tips carry yellow');
  const m = startOf(2, 'Three centres to turn');
  check(withY.every((nm) => where(m, idx(nm, 'centre')).Y !== 'Y'), 'step 2 card: no yellow centre at the bottom at the start');
  const e = clone(m); for (const [t, nm] of [['L', 'G-R-Y'], ['R', 'B-G-Y'], ['B', 'B-R-Y']]) { let g = 0; while (where(e, idx(nm, 'centre')).Y !== 'Y' && g++ < 3) ap(e, t); }
  check(withY.every((nm) => where(e, idx(nm, 'centre')).Y === 'Y'), 'step 2: turning each big tip brings all three yellow centres to the bottom');
}

// ----- 3. yellow edges
const tips = { u: 'B-G-R', l: 'G-R-Y', r: 'B-G-Y', b: 'B-R-Y' };
const tipOk = (m, t) => { const wt = where(m, idx(tips[t], 'tip')), wc = where(m, idx(tips[t], 'centre')); return Object.keys(wt).every((c) => wt[c] === wc[c]); };
const centreDown = (m, nm) => where(m, idx(nm, 'centre')).Y === 'Y';
const yE = ['G-Y', 'B-Y', 'R-Y'].map(E);
{
  const yFront = (m) => where(m, E('G-Y')).Y === 'G';
  { const m = startOf(3, 'Edge on the right'); check(at(m, E('G-Y')) === 'B-G' && yFront(m), 'step 3: right version: the edge on the right of the top, yellow facing you'); }
  { const m = startOf(3, 'Edge on the left'); check(at(m, E('G-Y')) === 'G-R' && yFront(m), 'step 3: left version: the edge on the left of the top, yellow facing you'); }
  { const m = startOf(3, 'Yellow does not face you'); check(at(m, E('G-Y')) === 'B-G' && !yFront(m) && (() => { const e = ap(clone(m), 'U'); return at(e, E('G-Y')) === 'G-R' && yFront(e); })(), 'step 3: other colour facing you on the right: U brings it to the left with yellow facing you'); }
  { const m = startOf(3, 'Flipped in its place'); check(at(m, E('G-Y')) === 'G-Y' && !okPiece(m, E('G-Y')) && (() => { const e = ap(clone(m), RI); return at(e, E('G-Y')) !== 'G-Y' && !at(e, E('G-Y')).includes('Y'); })(), 'step 3: flipped in its place: the right version kicks it into the top layer'); }
  // "the side that holds the edge goes down first": the right version starts with R' (right down), the left with L (left down)
  check(RI.startsWith("R'") && LI.startsWith('L '), 'step 3: the side that holds the edge goes down first');
  // the inserts touch only the top layer and the place they fill
  for (const a of [RI, LI]) { const m = st(inv(a)); check(P.list.every((_, i) => okPiece(m, i) || kind(i) === 'edge' && !at(st(''), i).includes('Y') || i === E('G-Y')), 'step 3: ' + a + ' moves only top edges and the edge it puts in'); }
  // every edge in the top, either way round, has a way in
  let ways = 0;
  for (const pre of ['', 'U', "U'"]) for (const flip of [false, true]) {
    const m = st(inv(flip ? 'U ' + LI : RI) + ' ' + pre); const e = clone(m); let u = 0;
    while (!((at(e, E('G-Y')) === 'B-G' || at(e, E('G-Y')) === 'G-R') && where(e, E('G-Y')).Y === 'G') && u++ < 3) ap(e, 'U');
    ap(e, at(e, E('G-Y')) === 'B-G' ? RI : LI); if (okPiece(e, E('G-Y')) && yE.filter((x) => x !== E('G-Y')).every((x) => okPiece(e, x))) ways++;
  }
  check(ways === 6, 'step 3: from all 3 top places, either way round, the edge goes in (' + ways + ' of 6)');
  // following the text, from mixed puzzles: tips, yellow centres, then the edges
  const MV = ['U', "U'", 'L', "L'", 'R', "R'", 'B', "B'", 'u', 'l', 'r', 'b'];
  const inTop = (m, e) => !at(m, e).includes('Y');
  let ok = 0, most = 0, mostK = 0; const N = 2000;
  for (let t = 0; t < N; t++) {
    const a = []; for (let i = 0; i < 25; i++) a.push(MV[rnd(MV.length)]);
    const m = st(a.join(' '));
    for (const tp of ['u', 'l', 'r', 'b']) { let g = 0; while (!tipOk(m, tp) && g++ < 3) ap(m, tp); }
    for (const [c, nm] of [['L', 'G-R-Y'], ['R', 'B-G-Y'], ['B', 'B-R-Y']]) { let g = 0; while (!centreDown(m, nm) && g++ < 3) ap(m, c); }
    let ins = 0, kicks = 0, fail = false;
    for (let g = 0; g < 20 && !yE.every((e) => okPiece(m, e)); g++) {
      const e = yE.find((x) => inTop(m, x));
      if (e) {
        const col = P.name[e].split('-').find((c) => c !== 'Y'); let r = 0;
        while (faceCol(m, 'G') !== col && r++ < 3) ap(m, Y); // its place at the bottom of the face towards you
        const yF = () => where(m, e).Y === 'G'; let u = 0;
        while (!((at(m, e) === 'B-G' || at(m, e) === 'G-R') && yF()) && u++ < 3) ap(m, 'U');
        if (!yF()) { fail = true; break; }
        ap(m, at(m, e) === 'B-G' ? RI : LI); ins++;
        if (!okPiece(m, e)) { fail = true; break; }
        continue;
      }
      const wrong = yE.find((x) => !okPiece(m, x)); let r = 0;
      while (at(m, wrong) !== 'G-Y' && r++ < 3) ap(m, Y);
      ap(m, RI); kicks++;
    }
    if (!fail && yE.every((e) => okPiece(m, e)) && ['l', 'r', 'b'].every((tp) => tipOk(m, tp)) && ['G-R-Y', 'B-G-Y', 'B-R-Y'].every((nm) => centreDown(m, nm))) { ok++; most = Math.max(most, ins); mostK = Math.max(mostK, kicks); }
  }
  check(ok === N, 'step 3: the text finishes the yellow face (' + ok + ' of ' + N + ')');
  console.log('steps 1-3: ' + ok + ' of ' + N + ' mixed puzzles get the yellow face, at most ' + most + ' inserts and ' + mostK + ' kicks');
}

// ----- 4. the last three edges
{
  const TOP = ['B-G', 'G-R', 'B-R'].map(E); // places: B-G front right, G-R front left, B-R back
  const info = (m) => { const o = {}; for (const i of TOP) { const w = where(m, i); const c = Object.keys(w).find((k) => w[k] === 'G'); o[at(m, i)] = { match: Object.keys(w).filter((k) => faceCol(m, w[k]) === k).length, frontOk: c ? faceCol(m, 'G') === c : null }; } return o; };
  const caseOf = (m) => ({ '222': 'solved', '011': 'case1', '002': 'case2', '000': 'case3' })[Object.values(info(m)).map((x) => x.match).sort().join('')] || 'other';
  // every last-layer position: made from moves that keep the yellow face (checked), with the top lined up
  const LLA = ["R' U' R U' R' U' R", "R U R' U R U R'", "L R' L' R U' R U R'", 'U', "U'"];
  const key = (m) => TOP.map((i) => at(m, i) + JSON.stringify(where(m, i))).join('|');
  const seen = new Map([[key(st('')), '']]), todo = [''];
  while (todo.length) { const a = todo.shift(); for (const x of LLA) { const b = (a + ' ' + x).trim(), m = st(b); const k = key(m); if (!seen.has(k)) { seen.set(k, b); todo.push(b); } } }
  for (const x of LLA) { const m = st(x); check(yE.every((e) => okPiece(m, e)), 'a mixing sequence keeps the yellow face: ' + x); }
  const topC = idx('B-G-R', 'centre');
  const LL = [...seen.values()].filter((a) => okPiece(st(a), topC));
  check(LL.length === 12, 'step 4: 12 positions of the last three edges (' + LL.length + ')');
  const kinds = {}; for (const a of LL) { const k = caseOf(st(a)); kinds[k] = (kinds[k] || 0) + 1; }
  check(kinds.solved === 1 && kinds.case1 === 6 && kinds.case2 === 3 && kinds.case3 === 2, 'step 4: every position is solved or one of the three cases ' + JSON.stringify(kinds));
  // the cards
  { const m = startOf(4, 'Case 1, right'), I = info(m); check(caseOf(m) === 'case1' && I['B-R'].match === 0 && I['B-G'].frontOk === false, 'case 1 right: nothing matches at the back, the wrong one is on the right of the front'); }
  { const m = startOf(4, 'Case 1, left'), I = info(m); check(caseOf(m) === 'case1' && I['B-R'].match === 0 && I['G-R'].frontOk === false, 'case 1 left: nothing matches at the back, the wrong one is on the left of the front'); }
  { const m = startOf(4, 'Case 2'), I = info(m); check(caseOf(m) === 'case2' && I['B-G'].match === 2 && I['G-R'].match === 0, 'case 2 card: solved edge on the right, wrong one on the left'); const e = ap(clone(m), LV); check(caseOf(e) === 'case1', 'case 2 card: after the left moves it is case 1'); }
  { const m = startOf(4, 'Case 3'); check(caseOf(m) === 'case3' && caseOf(ap(clone(m), RV)) === 'case1', 'case 3 card: after the right moves it is case 1'); }
  { const m = st(inv(RV)); check(caseOf(ap(clone(m), RI)) !== 'solved' && !yE.every((e) => okPiece(ap(clone(m), RI), e)), 'case 1: the first 4 moves take a yellow edge out'); }
  // following the text from every position, every way the puzzle is held, both choices in case 2
  let most = 0, runs = 0, good = 0;
  for (const a of LL) for (let h = 0; h < 3; h++) for (const pick of ['R', 'L']) {
    const m = st(a + ' ' + Array(h).fill(Y).join(' ')); let seqs = 0, okRun = false; runs++;
    for (let g = 0; g < 10; g++) {
      const k = caseOf(m);
      if (k === 'solved') { okRun = true; break; }
      if (k === 'case1') { let r = 0; while (info(m)['B-R'].match !== 0 && r++ < 3) ap(m, Y); ap(m, info(m)['B-G'].frontOk ? LV : RV); seqs++; continue; }
      if (k === 'case2') { const solvedAt = pick === 'R' ? 'G-R' : 'B-G'; let r = 0; while (info(m)[solvedAt].match !== 2 && r++ < 3) ap(m, Y); ap(m, pick === 'R' ? RV : LV); seqs++; continue; }
      if (k === 'case3') { ap(m, RV); seqs++; continue; }
      break;
    }
    if (okRun && solved(m)) { good++; most = Math.max(most, seqs); }
  }
  check(good === runs, 'step 4: the text solves every position (' + good + ' of ' + runs + ')');
  check(most <= 3, 'step 4: never more than 3 move groups (' + most + ')');
  console.log('step 4: ' + good + ' of ' + runs + ' runs solved (12 positions x 3 holds x 2 choices), at most ' + most + ' move groups; ' + JSON.stringify(kinds));
}

console.log((bad ? bad + ' problems' : '0 problems') + ' in ' + n + ' checks (Pyraminx course)');
process.exitCode = bad ? 1 : 0;
