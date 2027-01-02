// Tests for the data files the other tests do not cover: data/algs.js, data/more.js, data/learn.js, data/sq1.js, data/extra5.js.
// Run from the project folder:  node test/sets-test.js
// 1. Every cube algorithm (algs.js, the 2x2/4x4/5x5/6x6 courses in more.js, the beginner course in learn.js) starts from a position
//    that is not solved and ends solved on the cube engine.
// 2. Every alternative algorithm, done after a turn of the top, solves the case shown for the first algorithm (checked with the end
//    state of that set: PLL solved, OLL top yellow, F2L first two layers...; the edge cases of 2-look OLL: the yellow cross).
//    Alternatives labelled "the other way round" are skipped.
// 3. F2L: each alternative's label (Front Right, Front Left, Back Right, Back Left) names the slot that is open at its start.
// 4. Square-1 (sq1.js): every algorithm can be done move by move (no piece across the cut), and ends solved on the Square-1 model.
// 5. Courses (more.js, learn.js, sq1.js, extra5.js): every step has a name and text, and every course text, case name and hint has a
//    translation in all seven languages.
global.window = { ALG_SETS: [], MORE_SETS: [] };
const dir = process.cwd(), fs = require('fs');
for (const f of ['cube.js', 'puzzles.js', 'data/algs.js', 'data/more.js', 'data/learn.js', 'data/sq1.js', 'data/extra5.js']) require(dir + '/' + f);
const C = window.Cube, Z = window.Puzzles;
let n = 0, bad = 0;
const fail = (m) => { bad++; if (bad <= 50) console.log('PROBLEM ' + m); };
const FACE = ['R', 'L', 'U', 'D', 'F', 'B'];
const P = (s, size) => C.parseAlg(s, size);
const stick = (st) => { const R = []; for (const c of st) for (let d = 0; d < 6; d++) { const f = C.facelet(st, c.pos, d, 'full'); if (f) R.push({ pos: c.pos, d, col: f }); } return R; };
const okR = (S, p) => S.filter((x) => p(x.pos)).every((x) => x.col === FACE[x.d]);
const upTo = (st, size, test) => ['', 'U', 'U2', "U'"].some((q) => { const t = C.clone(st); C.applyMoves(t, P(q, size)); C.normalize(t); return test(stick(t), t); });
const cubeSets = window.ALG_SETS.concat(window.MORE_SETS).filter((s) => !s.puzzle).concat([window.LEARN_SET]);

// the state each kind of set must reach
function endTest(id, size) {
  const e = (size - 1) / 2, below = (p) => p[1] < e, top = (p) => p[1] === e;
  const topU = (S) => S.filter((x) => top(x.pos) && x.d === 2).every((x) => x.col === 'U');
  const cornersLL = (S) => okR(S, (p) => top(p) && p.every((v) => v !== 0));
  if (id === 'F2L') return (st) => okR(stick(C.normalize(C.clone(st))), (p) => p[1] < 1);
  if (/OLL|OCLL|Winter|Summer|VLS|CLS/.test(id) && !/PLL|OLLCP|COLL/.test(id)) return (st) => upTo(st, size, (S) => okR(S, below) && topU(S));
  if (/COLL|OLLCP/.test(id)) return (st) => upTo(st, size, (S) => okR(S, below) && topU(S) && cornersLL(S));
  return (st) => upTo(st, size, (S, t) => C.looksSolved(t));
}
// the first look of 2-look OLL (cases with mask 'eoll') only has to make the yellow cross: the corners may end any way
const crossTest = (size) => (st) => upTo(st, size, (S) => okR(S, (p) => p[1] < 1) && S.filter((x) => x.pos[1] === 1 && x.d === 2 && x.pos.some((v) => v === 0)).every((x) => x.col === 'U'));

// 1 and 2
for (const set of cubeSets) {
  const size = set.size || 3, T = endTest(set.id, size);
  for (const g of set.g) for (const k of g.c) {
    for (const a of k.a) {
      n++;
      let mv; try { mv = P(a.m, size); } catch (e) { fail(`${set.id} · ${k.n}: cannot read "${a.m}"`); continue; }
      if (k.pre) mv.pre = P(k.pre, size);
      const st = C.startState(mv, size);
      if (C.looksSolved(st) && mv.length > 1 && !((set === window.LEARN_SET || set.id === '2x2' || set.id === '4x4' || set.id === '5x5' || set.id === '6x6') && k.pre === a.m)) fail(`${set.id} · ${k.n}: "${a.m}" starts solved`); // the beginner, 2x2, 4x4, 5x5 and 6x6 courses show the 4 moves on a solved cube on purpose (beginner-test.js and 2x2-test.js check their cards)
      C.applyMoves(st, mv);
      if (!k.pre && !C.looksSolved(st)) fail(`${set.id} · ${k.n}: "${a.m}" does not end solved`);
    }
    if (k.a.length < 2 || k.fwd) continue;
    const mv0 = P(k.a[0].m, size);
    k.a.forEach((a, i) => {
      if (!i || /other way round/.test(a.l || '')) return;
      let good = false;
      for (const r of set.id === 'F2L' ? ['', 'y', 'y2', "y'"] : ['']) { // F2L: the same case moved to the alternative's own slot
        const back = r ? { y: "y'", y2: 'y2', "y'": 'y' }[r] : '';
        const base = C.startState([...P(r, size), ...mv0, ...P(back, size)], size);
        for (const q of ['', 'U', 'U2', "U'"]) { const t = C.clone(base); C.applyMoves(t, P(q + ' ' + a.m, size)); if ((k.mask === 'eoll' ? crossTest(size) : T)(t)) good = true; }
      }
      if (!good) fail(`${set.id} · ${g.n} · ${k.n}: alternative ${i + 1} "${a.m}" does not solve the case of "${k.a[0].m}"`);
    });
  }
}

// 3
const SLOT = { 'Front Right': [1, 1], 'Front Left': [-1, 1], 'Back Right': [1, -1], 'Back Left': [-1, -1] };
const f2l = window.ALG_SETS.find((s) => s.id === 'F2L');
let slots = 0;
for (const g of f2l.g) for (const k of g.c) for (const a of k.a) {
  if (!SLOT[a.l]) continue; slots++;
  const st = C.normalize(C.startState(P(a.m, 3), 3)), S = stick(st);
  const open = Object.keys(SLOT).filter((l) => { const [x, z] = SLOT[l]; return !okR(S, (p) => p[1] < 1 && p[0] === x && p[2] === z); });
  if (open.length !== 1 || open[0] !== a.l) fail(`F2L · ${k.n}: "${a.m}" is labelled ${a.l} but the open slot is ${open.join(', ') || 'none'}`);
}

// 4
const pic = (m) => m.st.map((x) => Z._test.mid(x.p).map((v) => Math.round(v * 50)).join() + ':' + x.c).sort().join(';');
let sq = 0;
for (const set of window.ALG_SETS.concat(window.MORE_SETS).filter((s) => s.puzzle === 'Square-1')) for (const g of set.g) for (const k of g.c) for (const a of k.a) {
  sq++; n++;
  const name = set.model || set.puzzle, mv = Z.parse(name, a.m), m = Z.start(name, mv, a.end || k.end, set.alt);
  if (!Z.canAll(m, mv)) { fail(`${set.id} · ${k.n}: "${a.m}" is blocked (a piece lies across the cut)`); continue; }
  if (Z.solved(m) && mv.length > 1) fail(`${set.id} · ${k.n}: "${a.m}" starts solved`);
  Z.applyMoves(m, mv); const end = a.end || k.end;
  if (end) { const ref = Z.start(name, [], end, set.alt); if (pic(m) !== pic(ref)) fail(`${set.id} · ${k.n}: "${a.m}" does not end where the step ends`); } // sets that end in a given position (e.g. cube shape only)
  else if (!Z.solved(m)) fail(`${set.id} · ${k.n}: "${a.m}" does not end solved`);
}

// 5
const LANGS = ['de', 'es', 'pt', 'vi', 'hi', 'zh', 'ja', 'fr', 'pl', 'it'], L = {};
for (const l of LANGS) { const s = fs.readFileSync(dir + '/lang/' + l + '.js', 'utf8'); L[l] = JSON.parse(s.slice(s.indexOf('{'), s.lastIndexOf('}') + 1)); }
// as i18n.js does: "A · B" is translated part by part, "Step 3" through the pattern "Step {1}"
const has = (d, s) => !!d[s] || (/^Step \d+$/.test(s) && !!d['Step {1}']) || (s.includes(' · ') && s.split(' · ').slice(1).every((x) => has(d, x))) // the first part is the course name, a name like Vandenbergh may stay;
const courses = window.MORE_SETS.filter((s) => s.intro || /course/i.test(s.n)).concat([window.LEARN_SET], window.EXTRA_COURSES || []);
let texts = 0;
for (const c of courses) {
  const strings = [c.n, ...(c.intro || [])];
  for (const g of c.g) {
    if (!g.n || !g.t || !g.t.length) fail(`${c.id}: a step without name or text`);
    strings.push(g.n, ...(g.t || []));
    for (const k of g.c || []) strings.push(k.n, ...(k.h ? [k.h] : []));
  }
  for (const s of strings) { if (!s) continue; texts++; for (const l of LANGS) if (!has(L[l], s)) fail(`${c.id}: no ${l} translation for "${s.slice(0, 80)}"`); }
}

console.log(`${n} algorithms (${sq} Square-1), ${slots} F2L slot labels, ${texts} course texts in ${courses.length} courses: ${bad} problems`);
process.exitCode = bad ? 1 : 0;
