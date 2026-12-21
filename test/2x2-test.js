// Proof for the 2x2 course (data/more.js, id '2x2'). Run from the project folder:  node test/2x2-test.js
// The course follows the written 2x2 beginner tutorial of its video, step by step. This test checks, on the site's own cube engine (cube.js):
// 1. The method works. Each step's rules, done exactly as the course says them, are run as a small program:
//    step 1 from 3000 mixed-up cubes, step 2 from every possible top layer (648) along every way the rules allow,
//    step 3 from every possible way the yellow pieces can be turned (27). Every loop must end, reach the step's goal
//    and keep what the earlier steps built. The numbers the text gives ("1, 3 or 5 times", "2 or 4 times", "2, 3 or 4 of them") are checked.
// 2. Every example card starts from a position a learner really has at that step and ends where its hint says.
// 3. Every small picture can be built, names only pieces that exist, and shows what its caption says.
global.window = {};
const dir = process.cwd();
require(dir + '/cube.js');
require(dir + '/data/more.js');
require(dir + '/data/stepvideos.js');
const C = window.Cube, COURSE = window.MORE_SETS.find((s) => s.id === '2x2');
let bad = 0, checks = 0;
const fail = (m) => { bad++; if (bad <= 60) console.log('PROBLEM ' + m); };
const check = (cond, m) => { checks++; if (!cond) fail(m); };

// ---------- helpers: positions named by where they are as the cube is held ----------
const P = (s) => C.parseAlg(s, 2);
const DV = { R: [1, 0, 0], L: [-1, 0, 0], U: [0, 1, 0], D: [0, -1, 0], F: [0, 0, 1], B: [0, 0, -1] }, DI = { R: 0, L: 1, U: 2, D: 3, F: 4, B: 5 };
const posOf = (name) => { const p = [0, 0, 0]; for (const ch of name) DV[ch].forEach((v, i) => { if (v) p[i] = v / 2; }); return p; };
const nameOf = (p) => (p[1] > 0 ? 'U' : 'D') + (p[2] > 0 ? 'F' : 'B') + (p[0] > 0 ? 'R' : 'L');
const st = (m) => { const c = C.solved(2); if (m) C.applyMoves(c, P(m)); return c; };
const apply = (c, m) => { if (m) C.applyMoves(c, P(m)); return c; };
const clone = (c) => C.clone(c);
const at = (c, name) => { const p = posOf(name); return c.find((x) => x.pos.every((v, i) => v === p[i])); };
const byHome = (c, home) => c.find((x) => x.home.join() === home.join());
const col = (c, name, d) => C.facelet(c, posOf(name), DI[d], 'full'); // the colour seen there (the letter of the side it belongs to)
const colours = (c, name) => name.split('').map((d) => col(c, name, d));
const W = 'D', Yc = 'U'; // the engine names colours by their home side: white is D, yellow is U
const sameRot = (a, b) => a.rot.every((v, i) => v === b.rot[i]);
const mul = (M, v) => [0, 1, 2].map((i) => M[i * 3] * v[0] + M[i * 3 + 1] * v[1] + M[i * 3 + 2] * v[2]);
const TOP = ['UFR', 'UFL', 'UBL', 'UBR'], BOT = ['DFR', 'DFL', 'DBL', 'DBR'];
const isWhite = (x) => x.home[1] < 0;
const whiteDown = (x) => mul(x.rot, [0, -1, 0]).join() === '0,-1,0';
const allSolved = (c) => c.every((x) => sameRot(x, c[0])); // a 2x2 is solved when every piece is turned the same way
// "solved next to the reference piece": turned the same way as it (then it also sits where it belongs round it)
const frameOf = (c) => byHome(c, [-0.5, -0.5, -0.5]).rot; // the white piece at the back left, kept in steps 2 and 3
const placeOf = (c, x, M) => mul(M || frameOf(c), x.home); // where a piece belongs
const correct = (c, n, M) => { const x = at(c, n); return placeOf(c, x, M).join() === x.pos.join(); }; // right place, maybe turned
const whiteLayer = (c) => c.filter(isWhite).every((x) => sameRot(x, c.filter(isWhite)[0]));
const R4 = "R U R' U'", N6 = "U R U' L' U R' U' L";
const ROT24 = []; for (const a of ['', 'x', 'x2', "x'", 'z', "z'"]) for (const b of ['', 'y', 'y2', "y'"]) ROT24.push((a + ' ' + b).trim());
let seed = 20261221;
const rnd = (n) => { seed = (seed * 1103515245 + 12345) % 2147483648; return (seed >> 8) % n; };
const scramble = (n) => { const f = 'RUF', o = []; let last = ''; for (let i = 0; i < n; i++) { let x; do x = f[rnd(3)]; while (x === last); last = x; o.push(x + ['', "'", '2'][rnd(3)]); } return o.join(' '); };

// ---------- 1. the method, as a program ----------
const reps1 = new Set(), reps3 = new Set(), left3 = new Set();
let ruleChecks = 0, stuckSeen = 0;
// Step 1: hold any white piece white-down; with it always at the bottom, place each top white piece by the colour rule
function step1(c) {
  const first = c.find(isWhite);
  apply(c, ROT24.find((r) => whiteDown(byHome(apply(clone(c), r), first.home))));
  const ref = () => byHome(c, first.home);
  for (let guard = 0; guard < 30; guard++) {
    const M = ref().rot;
    if (c.filter(isWhite).every((q) => sameRot(q, ref()))) return ref().pos[1] < 0;
    const q = c.find((x) => isWhite(x) && x.pos[1] > 0);
    if (q) {
      const target = mul(M, q.home);
      // the course's words: share a colour besides white -> next to the first piece, on the side with that colour; none -> across
      const r0 = ref(), rn = nameOf(r0.pos), rc = colours(c, rn).filter((x) => x !== W), qc = colours(c, nameOf(q.pos)).filter((x) => x !== W);
      const shared = rc.filter((x) => qc.includes(x));
      const rule = r0.pos.slice();
      if (!shared.length) { rule[0] = -rule[0]; rule[2] = -rule[2]; } else { const side = rn.split('').find((d) => d !== 'D' && col(c, rn, d) === shared[0]); if (side === 'F' || side === 'B') rule[0] = -rule[0]; else rule[2] = -rule[2]; }
      ruleChecks++; check(rule.join() === target.join() && shared.length <= 1, 'step 1: the colour rule points to the wrong place');
      for (let k = 0; k < 4 && !(q.pos[0] === target[0] && q.pos[2] === target[2]); k++) apply(c, 'U'); // turn the top until it is above its place
      const t = () => byHome(c, q.home);
      for (let k = 0; k < 4 && !(t().pos[0] > 0 && t().pos[2] > 0); k++) apply(c, 'y'); // hold it at the front right
      if (t().pos.join() !== '0.5,0.5,0.5') return false;
      let n = 0; while (!sameRot(t(), ref()) && n < 8) { apply(c, R4); n++; }
      reps1.add(n);
      if (n > 5) return false;
      continue;
    }
    // stuck in the bottom layer: hold it at the front right, the 4 moves once bring it up
    const s = c.find((x) => isWhite(x) && !sameRot(x, ref()));
    for (let k = 0; k < 4 && !(s.pos[0] > 0 && s.pos[2] > 0); k++) apply(c, 'y');
    apply(c, R4); stuckSeen++;
    if (!(byHome(c, s.home).pos[1] > 0)) return false;
  }
  return false;
}
let done1 = 0;
for (let i = 0; i < 3000; i++) { const s = scramble(25), c = st(s); if (step1(c) && whiteLayer(c)) done1++; else fail('step 1 does not finish from ' + s); }
check([...reps1].sort().join() === '1,3,5', 'step 1: "it takes 1, 3 or 5 times" is wrong: ' + [...reps1]);
check(stuckSeen > 0 && ruleChecks > 1000, 'step 1: the cases were not all met');

// every top layer with the white layer built (held the normal way), found by turning the top and doing the step 2 moves and a twist
const TW = "z2 R U R' U' R U R' U' D R U R' U' R U R' U' R U R' U' R U R' U' D' z2";
const keyOf = (c) => TOP.map((n) => { const x = at(c, n); return x.home.join() + '/' + x.rot.join(); }).join('|');
const tops = new Map([[keyOf(st('')), '']]);
for (let front = ['']; front.length;) { const nx = []; for (const s of front) for (const m of ['U', N6, 'y ' + N6 + " y'", TW]) { const t = (s + ' ' + m).trim(), k = keyOf(st(t)); if (!tops.has(k)) { tops.set(k, t); nx.push(t); } } front = nx; }
check(tops.size === 648, 'step 2: expected 648 possible top layers, found ' + tops.size);
const ident = (c) => [1, 0, 0, 0, 1, 0, 0, 0, 1];
const count = (c) => TOP.filter((n) => correct(c, n, ident()));
// the course's words: "its 2 side colours match the colours of the bottom layer right under it"
const byColour = (c, n) => n.slice(1).split('').every((d) => colours(c, n).includes(col(c, 'D' + n.slice(1), d)));
const nextTo = (a, b) => [...a].filter((ch, i) => ch !== b[i]).length === 1;
const HOLD = { UFR: '', UFL: "y'", UBL: 'y2', UBR: 'y' }, BACK = { '': '', "y'": 'y', y2: 'y2', y: "y'" };
function step2(c, rounds) { // every way the rules allow; returns the most rounds of the moves, or -1
  if (rounds > 6) return -1;
  for (const n of TOP) if (correct(c, n, ident()) !== byColour(c, n)) { fail('step 2: the colour rule and the right place differ'); return -1; }
  const k = count(c);
  if (k.length === 4) return 0;
  if (k.length === 3) { fail('step 2: 3 in their places'); return -1; }
  const turns = (want) => ['U', 'U2', "U'"].map((u) => apply(clone(c), u)).filter((t) => want(count(t).length));
  let next = [];
  if (k.length === 0) next = turns((n) => n >= 1).map((t) => [t, 0]); // none: turn the top until at least 1 is right
  else if (k.length === 2 && nextTo(k[0], k[1])) next = turns((n) => n === 1).map((t) => [t, 0]); // two next to each other: until only 1
  else for (const n of k) { // one, or two across: hold one at the front right, do the moves
    const t = apply(apply(apply(clone(c), HOLD[n]), N6), BACK[HOLD[n]]);
    if (!whiteLayer(t) || !t.filter(isWhite).every((x) => x.pos[1] < 0)) { fail('step 2: the moves break the white layer'); return -1; }
    if (!correct(t, n, ident())) { fail('step 2: the piece held at the front right moved'); return -1; }
    next.push([t, 1]);
  }
  if (!next.length) { fail('step 2: a rule cannot be followed'); return -1; }
  let worst = 0;
  for (const [t, r] of next) { const x = step2(t, rounds + r); if (x < 0) return -1; worst = Math.max(worst, x + r); }
  return worst;
}
let most2 = 0;
for (const [, s] of tops) { const r = step2(st(s), 0); if (r < 0) fail('step 2 does not finish from ' + s); most2 = Math.max(most2, r); }
// step 3 from every way the yellow pieces can be turned (all in their places)
let n3 = 0;
for (const [, s] of tops) {
  const c = st(s); if (count(c).length !== 4) continue; n3++;
  left3.add(TOP.filter((n) => col(c, n, 'U') !== Yc).length);
  apply(c, 'z2'); // upside down, the same side facing you
  const down = () => col(c, 'DFR', 'D') === Yc;
  for (let guard = 0; guard < 12 && !BOT.every((n) => col(c, n, 'D') === Yc); guard++) {
    if (!down()) { let m = 0; while (!down() && m < 6) { apply(c, R4); m++; } reps3.add(m); }
    else for (let d = 0; d < 4 && down(); d++) apply(c, 'D'); // turn only the bottom to the next piece
  }
  for (let d = 0; d < 4 && !allSolved(c); d++) apply(c, 'D');
  check(allSolved(c), 'step 3 does not solve ' + s);
}
check(n3 === 27, 'step 3: expected 27 ways the yellow pieces can be turned, found ' + n3);
check([...reps3].sort().join() === '2,4', 'step 3: "it takes 2 or 4 times" is wrong: ' + [...reps3]);
check([...left3].sort().join() === '0,2,3,4', 'step 3: "there can be 2, 3 or 4 of them" is wrong: ' + [...left3]);
const twisted1 = C.picState({ n: 2, s: '', twist: 'UFR' }); check(TOP.filter((n) => col(twisted1, n, 'U') !== Yc).length === 1, 'one turned piece can be drawn');
check(!tops.has(keyOf(twisted1)), 'step 3: a cube with only 1 piece turned can be reached by turning (it should be impossible)');

// ---------- 2. the course and its example cards ----------
check(COURSE.g.length === 3, 'the course has the 3 steps of the tutorial');
COURSE.g.forEach((g, i) => check(new RegExp('^2x2 · Step ' + (i + 1) + ' · ').test(g.n), 'step names: ' + g.n));
check(!COURSE.vnote && COURSE.v && COURSE.v[0].id === 'GANnG5a19kg', 'the course links the video of its tutorial, without the note that it differs');
const sv = window.STEP_VIDEOS['2x2'];
check(sv && sv.steps[1][1] === 60 && sv.steps[2][1] === 180 && sv.steps[3][1] === 287 && [1, 2, 3].every((i) => sv.steps[i][0].id === 'GANnG5a19kg'), 'the steps open the video at its chapters');
check(!COURSE.intro.some((t) => /3x3|big cube first|beginner course/i.test(t)) || COURSE.intro.some((t) => /do not need/.test(t)), 'the course does not send the learner to the 3x3 first');
for (const g of COURSE.g) for (const k of g.c) {
  check(typeof k.pre === 'string' && k.pre.length > 0, g.n + ' · ' + k.n + ': no start position');
  for (const a of k.a) try { P(a.m); } catch (e) { fail(g.n + ' · ' + k.n + ': cannot read ' + a.m); }
}
const cardStart = (k) => { const mv = P(k.a[0].m); mv.pre = P(k.pre); return C.startState(mv, 2); };
const cardEnd = (k) => apply(cardStart(k), k.a[0].m);
const card = (i, n) => { const k = COURSE.g[i].c.find((x) => x.n === n); if (!k) fail('no card "' + n + '" in step ' + (i + 1)); return k; };
// step 1
{
  const k = card(0, 'Right 4 moves'); if (k) check(allSolved(cardStart(k)), 'Right 4 moves starts from a solved cube');
  const REF = [-0.5, -0.5, 0.5]; // the first piece: front left at the bottom
  for (const [n, face, times] of [['White faces right', 'R', 1], ['White faces up', 'U', 3], ['White faces you', 'F', 5]]) {
    const c = card(0, n); if (!c) continue; const a = cardStart(c), b = cardEnd(c), ref = byHome(a, REF);
    const q = at(a, 'UFR');
    check(ref.pos.join() === REF.join() && whiteDown(ref) && isWhite(q) && col(a, 'UFR', face) === W, n + ': the first piece at the front left, the new piece at the front right with white facing ' + face);
    check(placeOf(a, q, ref.rot).join() === posOf('DFR').join(), n + ': the new piece belongs right under it');
    check((c.a[0].m.match(/R U R' U'/g) || []).length === times && sameRot(at(b, 'DFR'), byHome(b, REF)) && byHome(b, q.home).pos.join() === posOf('DFR').join(), n + ': after ' + times + ' times the 4 moves it is in its place');
    check(!a.filter(isWhite).every((x) => sameRot(x, ref)) && !allSolved(b), n + ': the rest of the cube stays mixed');
    check(c.focus === 'UFR', n + ': the example marks the piece it works on');
  }
  const s = card(0, 'Stuck in the bottom'); if (s) { const a = cardStart(s), b = cardEnd(s), x = at(a, 'DFR'), ref = byHome(a, REF);
    check(isWhite(x) && !sameRot(x, ref) && byHome(b, x.home).pos[1] > 0 && s.focus === 'DFR', 'Stuck in the bottom: a white piece wrong at the front right comes up with 1 time the 4 moves'); }
}
// step 2
{
  const base = (a) => whiteLayer(a) && a.filter(isWhite).every((x) => x.pos[1] < 0) && sameRot(a.filter(isWhite)[0], { rot: ident() });
  const cases = [
    ['None in its place', 0, (b) => count(b).length === 1 && correct(b, 'UFR', ident())],
    ['One in its place', 1, (b) => count(b).length === 4],
    ['One in its place, again', 1, (b) => count(b).length === 1 && correct(b, 'UFR', ident())],
    ['Two next to each other', 2, (b) => count(b).length === 1],
    ['Two across', 2, (b) => { const k = count(b); return k.length === 2 && nextTo(k[0], k[1]); }],
  ];
  for (const [n, have, after] of cases) {
    const c = card(1, n); if (!c) continue; const a = cardStart(c), b = cardEnd(c), k = count(a);
    check(base(a) && base(b), n + ': the white layer is done (and stays)');
    check(k.length === have && (have !== 1 || k[0] === 'UFR') && (n !== 'Two next to each other' || nextTo(k[0], k[1])) && (n !== 'Two across' || (k.includes('UFR') && !nextTo(k[0], k[1]))), n + ': the start does not show what the name says (' + k + ')');
    check(after(b), n + ': the end is not what the hint says (' + count(b) + ')');
    check(TOP.some((x) => col(a, x, 'U') !== Yc), n + ': yellow is not all on top yet (realistic)');
  }
}
// step 3: upside down
{
  for (const [n, face] of [['Yellow faces right', 'R'], ['Yellow faces you', 'F']]) {
    const c = card(2, n); if (!c) continue; const a = cardStart(c), b = cardEnd(c);
    check(BOT.every((x) => colours(a, x).includes(Yc)) && col(a, 'DFR', face) === Yc && col(b, 'DFR', 'D') === Yc && !allSolved(b), n + ': yellow at the bottom, the piece turns until yellow faces down');
  }
  let c = card(2, 'Next piece: turn the bottom'); if (c) { const a = cardStart(c), b = cardEnd(c); check(col(a, 'DFR', 'D') === Yc && col(b, 'DFR', 'D') !== Yc && c.a[0].m === 'D', 'step 3: only the bottom turns, the next piece comes to the front right'); }
  c = card(2, 'The last piece'); if (c) { const a = cardStart(c), b = cardEnd(c); check(BOT.filter((x) => col(a, x, 'D') === Yc).length === 3 && col(a, 'DFR', 'D') !== Yc && allSolved(b), 'step 3: the last piece, then solved'); }
  for (const k of COURSE.g[2].c) { check(k.focus === 'DFR', k.n + ': the example does not mark the piece it works on'); const a = cardStart(k), b = cardEnd(k), x = k.focusEnd ? b : a; check(colours(x, 'DFR').includes(Yc) && (!k.focusEnd || col(x, 'DFR', 'D') !== Yc), k.n + ': the marked piece is not one to work on'); }
}

// ---------- 3. the text ----------
for (const g of COURSE.g) {
  const moves = g.t.findIndex((t) => /[RLUDFB]'? [RLUDFB]|4 moves|twice|\([UDRLFBy]'?\)/.test(t)), done = g.t.findIndex((t) => /\balready\b/.test(t));
  check(done >= 0 && (moves < 0 || done < moves), g.n + ': no sentence before the moves says what to do if this step is already done');
  check(!g.t.some((t) => /without yellow|3x3/i.test(t)), g.n + ': the text says "without yellow" or sends to the 3x3');
}
{ const c = st(''); for (let i = 0; i < 6; i++) apply(c, R4); check(allSolved(c), 'the 4 moves 6 times are not back to the start'); }

// ---------- 4. the pictures ----------
let pics = 0, turns = 0;
const NAME = /^[UDFBRL]{3}$/;
const fakeCtx = new Proxy({}, { get: (t, k) => (k in t ? t[k] : () => {}), set: (t, k, v) => { t[k] = v; return true; } });
const WORDS = { R: ['F', [0, 1, 0]], "R'": ['F', [0, -1, 0]], L: ['F', [0, -1, 0]], "L'": ['F', [0, 1, 0]], U: ['F', [-1, 0, 0]], "U'": ['F', [1, 0, 0]], D: ['F', [1, 0, 0]] };
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const sideOf = (p, axis) => { let k = -1; for (let i = 0; i < 3; i++) if (i !== axis && (k < 0 || Math.abs(p[i]) > Math.abs(p[k]))) k = i; const n = [0, 0, 0]; n[k] = Math.sign(p[k]); return n; };
for (const g of COURSE.g) for (const p of g.pics || []) {
  check(Number.isInteger(p.at) && p.at >= 0 && p.at < g.t.length, g.n + ': a picture after sentence ' + p.at + ' that does not exist');
  if (p.play) {
    check(p.n === 2 && g.t[p.at].includes(p.play), g.n + ': the animation ' + p.play + ' is not the moves of its sentence (or not a 2x2)');
    check(p.f.filter((fr) => fr.turn).map((fr) => fr.turn).join(' ') === p.play && p.f.every((fr, i) => (fr.s || '') === p.play.split(' ').slice(0, i).join(' ')), g.n + ': the still pictures of ' + p.play + ' are not its moves one by one');
  }
  for (const fr of p.f) {
    pics++;
    check(fr.n === 2, g.n + ' · ' + fr.cap + ': not drawn as a 2x2');
    let c; try { c = C.picState(fr); } catch (e) { fail(g.n + ' · ' + fr.cap + ': cannot build (' + e.message + ')'); continue; }
    for (const n of [...(fr.lit || []), ...(fr.ring || [])]) check(NAME.test(n) && !!at(c, n), g.n + ' · ' + fr.cap + ': no piece at ' + n);
    check(typeof fr.cap === 'string' && fr.cap.length > 0, g.n + ': a picture without a caption');
    const cap = fr.cap, ref = at(c, 'DFL');
    if (cap === 'a corner: 3 colours') check(colours(c, 'UFR').length === 3, 'picture "' + cap + '"');
    if (cap === 'a white piece') check(colours(c, 'UFR').includes(W) && col(c, 'UFR', 'D') !== W, 'picture "' + cap + '"');
    if (cap === 'white down: your first piece') check(col(c, 'DFL', 'D') === W, 'picture "' + cap + '"');
    if (cap === 'they share a colour' || cap === 'no colour shared') {
      const shared = colours(c, 'DFL').filter((x) => x !== W && colours(c, 'UFR').includes(x)), goal = placeOf(c, at(c, 'UFR'), ref.rot);
      check(whiteDown(ref) && colours(c, 'UFR').includes(W) && (cap === 'no colour shared' ? !shared.length && goal.join() === posOf('DBR').join() : shared.length === 1 && goal.join() === posOf('DFR').join()), 'picture "' + cap + '"');
    }
    if (cap === 'next to it') check(sameRot(at(c, 'DFR'), ref) && colours(c, 'DFR').includes(W), 'picture "' + cap + '"');
    if (cap === 'across') check(sameRot(at(c, 'DBR'), ref) && colours(c, 'DBR').includes(W), 'picture "' + cap + '"');
    if (cap === 'above its place') check(placeOf(c, at(c, 'UFR'), ref.rot).join() === posOf('DFR').join() && sameRot(at(c, 'DFL'), byHome(c, [-0.5, -0.5, 0.5])), 'picture "' + cap + '"');
    if (cap === 'turn the top') { const t = apply(clone(c), fr.arrow); check(fr.arrow === "U'" && placeOf(t, at(t, 'UFR'), ref.rot).join() === posOf('DFR').join(), 'picture "' + cap + '"'); }
    if (/^white (right|up|front)/.test(cap)) { const f = { right: 'R', up: 'U', front: 'F' }[cap.split(' ')[1].replace(':', '')]; check(col(c, 'UFR', f) === W && placeOf(c, at(c, 'UFR'), ref.rot).join() === posOf('DFR').join(), 'picture "' + cap + '"'); }
    if (cap === 'stuck') check(colours(c, 'DFR').includes(W) && !sameRot(at(c, 'DFR'), ref), 'picture "stuck"');
    if (cap === 'now on top') check(colours(c, 'UFR').includes(W), 'picture "now on top"');
    if (cap === 'in its place, only turned') check(correct(c, 'UFR', ident()) && col(c, 'UFR', 'U') !== Yc && byColour(c, 'UFR'), 'picture "' + cap + '"');
    if (cap === 'not in its place') check(!correct(c, 'UFL', ident()) && !byColour(c, 'UFL'), 'picture "' + cap + '"');
    if (cap === 'yellow on top') check(TOP.every((x) => correct(c, x, ident()) && colours(c, x).includes(Yc)), 'picture "' + cap + '"');
    if (cap === 'upside down') check(BOT.every((x) => colours(c, x).includes(Yc)), 'picture "upside down"');
    if (cap === 'yellow right: 2 times') check(col(c, 'DFR', 'R') === Yc, 'picture "yellow right"');
    if (cap === 'yellow front: 4 times') check(col(c, 'DFR', 'F') === Yc, 'picture "yellow front"');
    if (cap === 'yellow down: done') check(col(c, 'DFR', 'D') === Yc && !allSolved(c), 'picture "yellow down"');
    if (cap === 'only the bottom (D)') check(fr.arrow === 'D', 'picture "' + cap + '"');
    if (cap === '1 piece turned: impossible') check(BOT.filter((x) => col(c, x, 'D') !== Yc).length === 1 && c.filter((x) => !sameRot(x, c.find((y) => y !== at(c, 'DFR')))).length === 1, 'picture "' + cap + '"');
    if (fr.turn) { // one turn: the lit layer is the letter's layer; the big arrow lies on seen sides, runs the true way and the way the text says
      turns++;
      const name = g.n + ' · ' + fr.cap, d = C.drawPic(fakeCtx, 100, 100, fr, 'yellow'), t = d.turn, mv = P(fr.turn)[0];
      check(t && t.mv.axis === mv.axis && t.mv.layers.join() === mv.layers.join() && t.mv.q === mv.q, name + ': the lit layer is not the layer of ' + fr.turn);
      check(fr.cap.split(' ')[0] === fr.turn, name + ': the caption does not name the turn ' + fr.turn);
      if (!t) continue;
      const pts = t.pts, a = pts[0], z = pts[pts.length - 1];
      check(pts.every((q) => { const n = sideOf(q, mv.axis); return dot(n, [t.cam[0] - q[0], t.cam[1] - q[1], t.cam[2] - q[2]]) > 0; }), name + ': the arrow runs over a side the picture does not show');
      const turned = (q, sign) => { const x = [{ home: [0, 0, 0], pos: q.slice(), rot: [1, 0, 0, 0, 1, 0, 0, 0, 1], e: 0.5 }]; C.applyMove(x, { axis: mv.axis, layers: [q[mv.axis]], q: sign }); return x[0].pos; };
      const ang = (u, v) => { const i = (mv.axis + 1) % 3, j = (mv.axis + 2) % 3; return Math.acos(Math.max(-1, Math.min(1, (u[i] * v[i] + u[j] * v[j]) / Math.hypot(u[i], u[j]) / Math.hypot(v[i], v[j])))) * 180 / Math.PI; };
      const sign = mv.q > 0 ? 1 : -1;
      check(ang(turned(a, sign), z) < 20 && ang(turned(a, -sign), z) > 150 && ang(a, z) > 80 && ang(a, z) < 120, name + ': the arrow is not a quarter turn the way the engine turns ' + fr.turn);
      const w = WORDS[fr.turn];
      if (w && fr.side !== 'L') { const n = DV[w[0]]; let seen = 0, right = 0;
        for (let i = 1; i < pts.length; i++) { const q = pts[i]; if (sideOf(q, mv.axis).join() !== n.join()) continue; seen++; const dd = [q[0] - pts[i - 1][0], q[1] - pts[i - 1][1], q[2] - pts[i - 1][2]]; if (dot(dd, w[1]) > 0) right++; }
        check(seen >= 5 && right === seen, name + ': the arrow does not go the way the text says'); }
    }
  }
}
check(turns >= 14, 'the turn pictures are missing (' + turns + ')');
console.log('method: step 1 finished from ' + done1 + '/3000 mixed cubes, step 2 from all ' + tops.size + ' top layers (at most ' + most2 + ' rounds), step 3 from all ' + n3 + ' turns');
// ---------- step 2: the 3D examples mark only the top pieces that are in their right place ----------
{
  // in place, found by colour: both side colours of the top piece match the bottom piece right under it
  const byColour = (c) => TOP.filter((n) => { const top = colours(c, n), b = 'D' + n.slice(1); // yellow may point any way: compare the 2 other colours as a pair
    return top.includes(Yc) && top.filter((x) => x !== Yc).sort().join() === n.slice(1).split('').map((d) => col(c, b, d)).sort().join(); }).sort();
  const byEngine = (c) => C.topPlaced(c, 2).map((x) => nameOf(x.pos)).sort();
  const across = (l) => l.length === 2 && l[0][1] !== l[1][1] && l[0][2] !== l[1][2];
  const g2 = COURSE.g.find((g) => /Step 2/.test(g.n));
  const follow = (c0) => { // do what the step says, round after round: count, turn or hold, do the moves; true when all 4 are in place
    let c = clone(c0);
    for (let round = 0; round < 6; round++) {
      let l = byColour(c);
      if (l.length === 4) return true;
      if (l.length === 0 || (l.length === 2 && !across(l))) { const u = ['U', 'U2', "U'"].find((x) => byColour(apply(clone(c), x)).length === 1); if (!u) return false; c = apply(c, u); l = byColour(c); }
      if (l.length === 1) { const y = ['', 'y', 'y2', "y'"].find((x) => byColour(apply(clone(c), x)).join() === 'UFR'); c = apply(c, y); }
      c = apply(c, N6);
    }
    return false;
  };
  const want = { 'None in its place': [0, 1], 'One in its place': [1, 4], 'One in its place, again': [1, 1], 'Two next to each other': [2, 1], 'Two across': [2, 2] };
  for (const k of g2.c) {
    check(k.placed === true, k.n + ': the example marks the pieces in their right place');
    const mv = P(k.a[0].m); mv.pre = P(k.pre);
    const c0 = C.startState(mv, 2), c1 = apply(clone(c0), k.a[0].m);
    for (const [c, when] of [[c0, 'at the start'], [c1, 'at the end']]) {
      check(c.filter(isWhite).every((x) => x.pos[1] < 0) && whiteLayer(c), k.n + ' ' + when + ': the white layer is at the bottom and done');
      check(byEngine(c).join() === byColour(c).join(), k.n + ' ' + when + ': the marked pieces (' + byEngine(c) + ') are not the ones in their right place (' + byColour(c) + ')');
    }
    const [a0, a1] = want[k.n] || [];
    check(byColour(c0).length === a0 && byColour(c1).length === a1, k.n + ': in place at the start / end: ' + byColour(c0) + ' / ' + byColour(c1));
    if (k.n.startsWith('One')) check(byColour(c0).join() === 'UFR', k.n + ': the one in place is at the front right');
    if (k.n === 'None in its place') check(byColour(c1).join() === 'UFR', k.n + ': after U the one at the front right is in place, as the hint says');
    if (k.n === 'Two next to each other') check(!across(byColour(c0)), k.n + ': the two are next to each other');
    if (k.n === 'Two across') {
      check(across(byColour(c0)), k.n + ': the two are across from each other');
      check(['', 'U', 'U2', "U'"].every((u) => byColour(apply(clone(c0), u)).length !== 1), k.n + ': turning the top cannot give exactly 1 (as the text says)');
      for (const y of ['', 'y', 'y2', "y'"]) { // "hold any piece at the front right": from every hold the moves lead on (never back to two across, never none)
        const c = apply(apply(clone(c0), y), N6), l = byColour(c);
        check(!across(l) && follow(c), k.n + ' held with ' + (y || 'no turn') + ': after the moves ' + (l.join() || 'none') + ' are in place, and the counting rules finish the step from there');
      }
    }
  }
  // what the moves do: the front right top piece stays in its place, the other 3 top pieces move round, the bottom layer comes back
  for (let i = 0; i < 40; i++) {
    const c = st(scramble(12)), d = apply(clone(c), N6);
    check(at(d, 'UFR').home.join() === at(c, 'UFR').home.join(), 'the moves keep the front right top piece in its place');
    check(['UFL', 'UBL', 'UBR'].every((n) => at(d, n).home.join() !== at(c, n).home.join()) && BOT.every((n) => at(d, n).home.join() === at(c, n).home.join() && sameRot(at(d, n), at(c, n))), 'the other 3 top pieces move round, the bottom stays');
  }
  const ba = g2.pics.find((p) => p.at === g2.t.findIndex((t) => t.startsWith('What the moves do')));
  check(ba && ba.f.length === 2, 'the sentence about what the moves do has a before / after picture');
  if (ba) {
    const b = st(ba.f[0].s), af = st(ba.f[1].s);
    check(byColour(b).join() === 'UFR' && ba.f[0].ring.join() === 'UFR', 'before: only the front right one is in its place, and it is ringed');
    check(byColour(af).length === 4 && ba.f[1].ring.length === 4 && apply(clone(b), N6).every((x, j) => x.pos.join() === af[j].pos.join()), 'after: the moves put all 4 in place, and all 4 are ringed');
  }
  const app = require('fs').readFileSync(dir + '/app.js', 'utf8');
  check(/if \(can && S\.kase\.placed\) return placedFrame\(now\);/.test(app) && /C\.topPlaced\(S\.cubies, sizeOf\(k\)\)/.test(app), 'the 3D player marks the pieces Cube.topPlaced finds, for cases with placed');
  const iL = g2.t.findIndex((t) => t.startsWith('The moves below use a new letter: L')), iN = g2.t.findIndex((t) => t.startsWith('Do U R U'));
  check(iL > 0 && iN === iL + 2 && g2.pics.some((p) => p.at === iL + 1 && p.f.map((f) => f.turn).join() === "L,L'"), 'the new letter L is explained, with L and L\' pictures, right before the moves');
  check(/^After the moves, look again\. Are all 4 pieces in their places\? Then this step is done\./.test(g2.t[g2.t.length - 1]), 'the step ends with: look again after the moves');
}
console.log(`${checks} checks, ${pics} pictures (${turns} of one turn): ${bad} problems`);
process.exitCode = bad ? 1 : 0;
