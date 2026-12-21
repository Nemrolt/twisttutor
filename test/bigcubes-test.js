// Proof for the 5x5 and 6x6 courses (data/more.js, ids '5x5' and '6x6'). Run from the project folder:  node test/bigcubes-test.js
// Both courses stand alone, like the 4x4 course: the letters first, steps 1 to 4 build the centres and join the edges (each course's
// own tutorial), steps 5 to 11 solve the cube like a 3x3 (the 3x3 beginner course's steps 1 to 7, done on the big cube). This test checks
// on the site's own cube engine (cube.js):
// 1. The shape: the letters and 11 steps, a "look first / already done" line in every step, a goal picture in steps 5 to 11.
// 2. Steps 5 to 11 are the 3x3 beginner course's steps: the same words, examples and pictures (every sticker the same colour).
// 3. Steps 5 to 11 as a program: from cubes that look like a 3x3 (on the 6x6 also with a flipped edge or 2 swapped edges, as a real
//    6x6 can have), the rules done as the words say, with only the course's own sequences, finish every cube. On the 5x5 no parity
//    case ever comes up (its tutorial says so); on the 6x6 both fixes work where the course puts them (steps 8 and 10).
// 4. The examples of steps 1 to 4 start where their words say (which pieces are wrong) and end solved. On the 5x5 every example is
//    replayed move by move and each move is checked against its sentence (where the white or yellow pieces are, which columns
//    swap, which edge is joined or open); following step 3's trick rule solves all 4900 ways the last 2 centres can be mixed.
// 5. Every letter the course uses is taught before step 1; every picture can be built and outlines only pieces that can be seen;
//    videos; nothing sends the learner to another course first.
global.window = {};
const fs = require('fs');
const dir = process.cwd();
require(dir + '/cube.js');
require(dir + '/data/learn.js');
require(dir + '/data/more.js');
require(dir + '/data/stepvideos.js');
const C = window.Cube, BEGIN = window.LEARN_SET;
let bad = 0, checks = 0;
const fail = (m) => { bad++; if (bad <= 80) console.log('PROBLEM ' + m); };
const check = (cond, m) => { checks++; if (!cond) fail(m); };
const DI = { R: 0, L: 1, U: 2, D: 3, F: 4, B: 5 }, AX = { R: [0, 1], L: [0, -1], U: [1, 1], D: [1, -1], F: [2, 1], B: [2, -1] };
const DV = { R: [1, 0, 0], L: [-1, 0, 0], U: [0, 1, 0], D: [0, -1, 0], F: [0, 0, 1], B: [0, 0, -1] };
const inv = (m) => m.split(' ').filter(Boolean).reverse().map((t) => (t.endsWith("'") ? t.slice(0, -1) : t.endsWith('2') ? t : t + "'")).join(' ');
const names3 = []; for (const a of ['U', 'D', '']) for (const b of ['F', 'B', '']) for (const d of ['R', 'L', '']) { const n = a + b + d; if (n) names3.push(n); }
const stats = {};
let frames = 0, sims = 0;

function run(N) {
  const COURSE = window.MORE_SETS.find((s) => s.id === N + 'x' + N), steps = COURSE.g, L = N + 'x' + N + ': ';
  const E = (N - 1) / 2, MID = N % 2 ? 0 : 0.5; // MID: a coordinate inside every edge and centre (on the 6x6 the pieces next to the middle)
  const P = (s) => C.parseAlg(s, N);
  const st = (m) => { const c = C.solved(N); if (m) C.applyMoves(c, P(m)); return c; };
  const apply = (c, m) => { if (m) C.applyMoves(c, P(m)); return c; };
  const clone = (c) => C.clone(c);
  const same = (a, b) => a.every((x, i) => x.pos.join() === b[i].pos.join() && x.rot.join() === b[i].rot.join());
  const at = (c, p) => c.find((x) => x.pos.join() === p.join());
  const outer = (x) => x.home.filter((v) => Math.abs(v) === E).length; // 1 centre, 2 edge, 3 corner
  const homeFace = (x) => Object.keys(AX).find((f) => x.home[AX[f][0]] === AX[f][1] * E);
  const byName = (n) => { for (const g of steps) for (const k of g.c) if (k.n === n) return k; fail(L + 'no example named ' + n); return null; };
  const startOf = (k) => apply(st(k.pre || ''), inv(k.a[0].m));
  const endOf = (k) => st(k.pre || '');
  // the cube looks like a 3x3: every centre one colour, the pieces of every edge together (turned the same way)
  function looks3(c) {
    const groups = new Map();
    for (const x of c) { const k = outer(x); if (k === 3) continue; const key = x.home.map((v) => (Math.abs(v) === E ? v : 0)).join(); (groups.get(key) || groups.set(key, []).get(key)).push(x); }
    for (const [key, g] of groups) {
      if (outer(g[0]) === 1) { const f = (x) => Object.keys(AX).find((q) => x.pos[AX[q][0]] === AX[q][1] * E); if (!g.every((x) => f(x) === f(g[0]))) return false; }
      else if (!g.every((x) => x.rot.join() === g[0].rot.join())) return false;
    }
    return true;
  }
  // a place on the 3x3 the cube looks like, and the colour there (read from one of the big cube's pieces at that place)
  const pos = (name) => { const p = [MID, MID, MID]; for (const ch of name) DV[ch].forEach((v, i) => { if (v) p[i] = v * E; }); return p; };
  const col = (c, name, d) => C.facelet(c, pos(name), DI[d], 'full');
  const ctr = (c, d) => col(c, d, d);
  const ok = (c, name) => name.split('').every((d) => col(c, name, d) === ctr(c, d));
  const colours = (c, name) => name.split('').map((d) => col(c, name, d));
  const inPlace = (c, name) => colours(c, name).sort().join() === name.split('').map((d) => ctr(c, d)).sort().join();
  const has = (c, name, colour) => colours(c, name).includes(colour);
  const looksSolved = (c) => Object.keys(DI).every((f) => { const out = []; for (const x of c) { if (x.pos[AX[f][0]] !== AX[f][1] * E) continue; const v = C.facelet(c, x.pos, DI[f], 'full'); if (v) out.push(v); } return out.every((v) => v === out[0]); });

  // ---------- 1. the shape ----------
  check(steps.length === 12, L + 'the letters and 11 steps');
  check(steps[0].n === N + 'x' + N + ' · Before you start · Letters and the 4 moves' && steps.slice(1).every((g, i) => g.n.startsWith(N + 'x' + N + ' · Step ' + (i + 1) + ' · ')), L + 'step names and order');
  const stageNames = ['The white cross', 'The white corners', 'The middle layer', 'The yellow cross', 'Match the cross colours', 'Yellow corners to their places', 'Turn the last corners'];
  steps.slice(5).forEach((g, i) => check(g.n.endsWith(stageNames[i]), L + g.n + ' should be ' + stageNames[i]));
  for (const g of steps.slice(1, 5)) check(g.t.slice(0, 2).some((t) => /^Look first/.test(t) && /already/.test(t) && /done/.test(t)), L + g.n + ': one of the first 2 sentences says how to see that the step is already done');
  for (const g of steps.slice(5)) check(g.t.slice(0, 7).some((t) => /already (done|solved)/.test(t)), L + g.n + ': one of the first sentences says how to see that the step is already done');
  for (const g of steps.slice(5)) check((g.pics || []).some((p) => p.at === 0), L + g.n + ': a picture of the goal after the first sentence');
  check(/Then go on to step 1/.test(steps[0].t[1]), L + 'letters: a sentence for those who know them already');

  // ---------- 2. steps 5 to 11 are the 3x3 beginner course's steps 1 to 7 ----------
  const PARITY = new Set(['One edge flipped (OLL parity)', 'Exactly 2 corners in place (PLL parity)']);
  for (let i = 0; i < 7; i++) {
    const g = steps[5 + i], b = BEGIN.g[1 + i];
    check(g.n.split(' · ')[2] === b.n.split(' · ')[1], L + g.n + ': not the same step as ' + b.n);
    const own = g.c.filter((k) => !PARITY.has(k.n));
    check(own.length === b.c.length, L + g.n + ': not the same examples as ' + b.n);
    for (const k of own) { const m = b.c.find((x) => x.n === k.n);
      check(!!m && m.a[0].m === k.a[0].m && (m.pre || '') === (k.pre || '') && m.h === k.h && (m.mask === k.mask || (m.mask === 'cross' && k.mask === 'only:c eD')), L + g.n + ' / ' + k.n + ': not the 3x3 course\'s example');
      check(!/w|(^|\s)[23][RLUDFB]/.test(k.a[0].m + ' ' + (k.pre || '')), L + k.n + ': only outer turns in steps 5 to 11'); }
    check(g.t.filter((t) => b.t.includes(t)).length >= b.t.length - 3, L + g.n + ': the words are not the 3x3 course\'s');
    check(!g.t.some((t) => /[23]?[RLUDFB]w|(^|\s)[23][RLUDFB]/.test(t)) || g.c.some((k) => PARITY.has(k.n)), L + g.n + ': no wide or inner turn in a step without a parity case');
  }
  // the pictures show the same as the 3x3 course's pictures: every sticker the same colour (or grey), the same pieces outlined
  { const p3 = (n) => { const p = [0, 0, 0]; for (const ch of n) DV[ch].forEach((v, i) => { if (v) p[i] = v; }); return p; };
    let compared = 0;
    for (let i = 0; i < 7; i++) {
      const g = steps[5 + i], b = BEGIN.g[1 + i];
      for (const pic of g.pics) for (const fr of pic.f) {
        const bp = b.pics.map((x) => x.f.find((y) => y.cap === fr.cap && y.s === fr.s)).find(Boolean);
        if (!bp) continue;
        compared++;
        const cN = C.picState(fr), c3 = C.picState(Object.assign({}, bp, { n: 3 }));
        const mask3 = (m) => (m === 'cross' ? 'only:c eD' : m || 'full');
        const diff = names3.filter((n) => n.split('').some((d) => C.facelet(cN, pos(n), DI[d], fr.mask || 'full') !== C.facelet(c3, p3(n), DI[d], mask3(bp.mask))));
        check(!diff.length, L + g.n + ' / ' + fr.cap + ': not the same as the 3x3 course\'s picture at ' + diff.join(' '));
        const norm = (f) => JSON.stringify(Object.keys(f).filter((x) => x !== 'n').sort().map((x) => [x, (x === 'ring' || x === 'lit') ? f[x].map((q) => String(q).replace(/:[ce]$/, '')) : x === 'mask' ? mask3(f[x]) : f[x]]));
        check(norm(fr) === norm(bp), L + g.n + ' / ' + fr.cap + ': drawn differently from the 3x3 course');
      }
    }
    check(compared >= 40, L + 'pictures of steps 5-11 compared with the 3x3 course: ' + compared); }
  // the 3x3 course's own masks also mean the same on the big cube: 'only:c eD' shows the centres and the white edges (the 3x3 'cross')
  check(st('').every((x) => C.stickerShown(x, 0, 'only:c eD') === (outer(x) === 1 || (outer(x) === 2 && x.home[1] === -E))), L + 'the cross mask');

  // ---------- 3. steps 5 to 11 as a program ----------
  const S = stats[N] = { oll: 0, pll: 0 };
  const E4 = (l) => ['F', 'R', 'B', 'L'].map((s) => l + s), C4 = (l) => ['FR', 'FL', 'BR', 'BL'].map((s) => l + s);
  const MIDE = ['FR', 'FL', 'BR', 'BL'], Y = ['', 'y', 'y2', "y'"], W = 'D', Yc = 'U';
  const R4 = "R U R' U'", A4 = "F R U R' U' F'", S5 = "R U R' U R U2 R' U", N6 = "U R U' L' U R' U' L";
  const RI = "U R U R' U' y L' U' L U", LI = "U' L' U' L U y' R U R' U'";
  const OLLK = steps[8].c.find((k) => k.n === 'One edge flipped (OLL parity)'), PLLK = steps[10].c.find((k) => k.n === 'Exactly 2 corners in place (PLL parity)');
  check(N === 5 ? !OLLK && !PLLK : !!OLLK && !!PLLK, L + (N === 5 ? 'no parity fix in steps 5 to 11 (the 5x5 has none there)' : 'both parity fixes: in step 8 and in step 10'));
  const OLLP = OLLK && OLLK.a[0].m, PLLP = PLLK && PLLK.a[0].m;
  const text = steps.slice(5).map((g) => g.t.join(' ')).join(' ');
  for (const m of [R4, A4, "R U R' U R U2 R'", N6, "F U' R U", "R' D' R"].concat(N === 6 ? [OLLP, PLLP] : [])) check(text.includes(m), L + 'steps 5-11 write ' + m);
  const hold = (c, test) => { for (const y of Y) { const t = clone(c); apply(t, y); if (test(t)) { apply(c, y); return true; } } return false; };
  const crossUp = (c) => E4('U').every((n) => ok(c, n)), crossDown = (c) => E4('D').every((n) => ok(c, n));
  const layer1 = (c) => [...E4('D'), ...C4('D')].every((n) => ok(c, n));
  const twoLayers = (c) => layer1(c) && MIDE.every((n) => ok(c, n));
  const pat = (c) => ['UB', 'UL', 'UR', 'UF'].map((n) => (col(c, n, 'U') === Yc ? 1 : 0)).join('');
  const yellowCount = (c) => pat(c).split('').filter((x) => x === '1').length;
  const match = (c) => E4('U').map((n) => (col(c, n, n[1]) === ctr(c, n[1]) ? 1 : 0));
  // step 5: the white cross, held white up (as the 3x3 course's step 1)
  function step5(c) {
    for (let guard = 0; guard < 40; guard++) {
      if (crossUp(c)) return true;
      if (E4('D').some((n) => has(c, n, W))) {
        let side = null;
        for (let k = 0; k < 4 && !side; k++) { for (const m of E4('D')) { if (!has(c, m, W)) continue; if (colours(c, m).find((x) => x !== W) === ctr(c, m[1])) side = m[1]; } if (!side) apply(c, 'D'); }
        if (!side) return false;
        apply(c, side + '2');
        if (col(c, 'U' + side, 'U') !== W) { hold(c, (t) => col(t, 'UF', 'F') === W && colours(t, 'UF').includes(W)); apply(c, "F U' R U"); }
        continue;
      }
      const mid = MIDE.find((n) => has(c, n, W));
      if (mid) { hold(c, (t) => has(t, 'FR', W)); apply(c, "R' D' R"); continue; }
      const top = E4('U').find((n) => has(c, n, W) && !ok(c, n));
      if (!top) return false;
      if (inPlace(c, top)) { hold(c, (t) => has(t, 'UF', W) && inPlace(t, 'UF') && !ok(t, 'UF')); apply(c, "F U' R U"); }
      else apply(c, top[1] + '2');
    }
    return false;
  }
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
  function step8(c) {
    for (let r = 0; r < 6; r++) {
      if (yellowCount(c) % 2) { if (!OLLP) return false; S.oll++; let k = 0; while (col(c, 'UF', 'U') === Yc && k < 4) { apply(c, 'U'); k++; }
        const before = yellowCount(c); apply(c, OLLP); if (!twoLayers(c) || !looks3(c) || yellowCount(c) !== before + 1) return false; continue; }
      const p = pat(c); if (p === '1111') return true;
      if (p !== '0000') { let held = false; for (const u of ['', 'U', 'U2', "U'"]) { if (['1100', '0110'].includes(pat(apply(clone(c), u)))) { apply(c, u); held = true; break; } } if (!held) return false; }
      apply(c, A4); if (!twoLayers(c)) return false;
    }
    return false;
  }
  function step9(c) {
    for (let r = 0; r < 6; r++) {
      let best = null; for (const u of ['', 'U', 'U2', "U'"]) { const n = match(apply(clone(c), u)).reduce((a, b) => a + b, 0); if (!best || n > best.n) best = { u, n }; }
      apply(c, best.u); if (best.n === 4) return true; if (best.n !== 2) return false;
      hold(c, (t) => { const m = match(t); return m[1] && m[2]; }); apply(c, S5); if (!twoLayers(c) || pat(c) !== '1111') return false;
    }
    return false;
  }
  function step10(c) {
    for (let r = 0; r < 8; r++) {
      const good = C4('U').filter((n) => inPlace(c, n));
      if (good.length === 4) return true;
      if (good.length === 3) return false;
      if (good.length === 2) { if (!PLLP) return false; S.pll++; apply(c, PLLP); if (!looks3(c) || !twoLayers(c) || pat(c) !== '1111' || match(c).reduce((a, b) => a + b, 0) === 4) return false; if (!step9(c)) return false; continue; }
      if (good.length === 1) hold(c, (t) => inPlace(t, 'UFR'));
      apply(c, N6); if (!twoLayers(c) || !E4('U').every((n) => ok(c, n))) return false;
    }
    return false;
  }
  function step11(c) {
    apply(c, 'z2');
    for (let i = 0; i < 4; i++) {
      let k = 0; while (col(c, 'DFR', 'D') !== Yc && k < 6) { apply(c, R4); k++; } if (k % 2) return false;
      if (C4('D').every((n) => col(c, n, 'D') === Yc)) break;
      let t = 0; while (col(c, 'DFR', 'D') === Yc && t < 4) { apply(c, 'D'); t++; }
    }
    for (const d of ['', 'D', 'D2', "D'"]) if (looksSolved(apply(clone(c), d))) return true;
    return false;
  }
  let seed = 5000 + N, done = 0;
  const rnd = (n) => { seed = (seed * 1103515245 + 12345) % 2147483648; return (seed >> 8) % n; };
  const scramble = (n) => { const f = 'RLUDFB', out = []; let last = ''; for (let i = 0; i < n; i++) { let x; do x = f[rnd(6)]; while (x === last); last = x; out.push(x + ['', "'", '2'][rnd(3)]); } return out.join(' '); };
  const kinds = N === 6 ? [[], [OLLP], [PLLP], [OLLP, PLLP]] : [[]];
  const NS = 400;
  for (let i = 0; i < NS; i++) {
    const c = st(scramble(25)); for (const p of kinds[i % kinds.length]) apply(c, p + ' ' + scramble(20));
    if (!looks3(c)) { fail(L + 'the mixed cube does not look like a 3x3 (#' + i + ')'); continue; }
    apply(c, 'z2'); // held white up for step 5
    if (!step5(c)) { fail(L + 'step 5 does not finish (#' + i + ')'); continue; }
    apply(c, 'z2'); C.normalize(c); // "Turn the cube over": the white cross goes to the bottom
    if (!crossDown(c)) { fail(L + 'no white cross at the bottom after turning the cube over (#' + i + ')'); continue; }
    let okAll = true; for (const [n, f] of [['6', step6], ['7', step7], ['8', step8], ['9', step9], ['10', step10], ['11', step11]]) { if (!f(c)) { fail(L + 'step ' + n + ' does not finish (#' + i + ')'); okAll = false; break; } }
    if (okAll) done++;
  }
  sims += done;
  check(done === NS, L + 'steps 5 to 11 finish every cube');
  if (N === 6) check(S.oll > 50 && S.pll > 50, L + 'both parity cases came up (' + S.oll + ' and ' + S.pll + ')');
  else check(S.oll === 0 && S.pll === 0, L + 'no parity case came up');
  console.log(L + 'steps 5-11 finished ' + done + ' of ' + NS + ' cubes that look like a 3x3' + (N === 6 ? ' (' + S.oll + ' times the flipped edge fix in step 8, ' + S.pll + ' times the corner fix in step 10)' : ''));

  // the parity examples of the 6x6 do what their words say; on a cube that looks like a 3x3 they do what the 4x4 course's fixes do
  if (N === 6) {
    const img = (n, alg) => { const e = (n - 1) / 2, m = n % 2 ? 0 : 0.5, c = C.solved(n); if (alg) C.applyMoves(c, C.parseAlg(alg, n)); let s = '';
      for (const f of 'URFDLB') { const [a, sg] = AX[f], o = [0, 1, 2].filter((i) => i !== a); for (const u of [-1, 0, 1]) for (const v of [-1, 0, 1]) { const p = [0, 0, 0]; p[a] = sg * e; p[o[0]] = u ? u * e : m; p[o[1]] = v ? v * e : m; s += C.facelet(c, p, DI[f], 'full'); } } return s; };
    const four = window.MORE_SETS.find((s) => s.id === '4x4'), k4 = (n) => { for (const g of four.g) for (const k of g.c) if (k.n === n) return k; };
    const O4 = k4('One edge flipped (OLL parity)').a[0].m, P4 = k4('Exactly 2 corners in place (PLL parity)');
    check(img(6, OLLP) === img(4, O4), L + 'the flip does on a 3x3-looking cube what the 4x4 course\'s flip does');
    check(img(6, PLLP + ' U2') === img(4, P4.a[0].m), L + 'the corner fix and then U2 do what the 4x4 course\'s corner fix does');
    check(img(6, PLLK.a[1].m) === img(6, PLLP), L + 'the second way of the corner fix does the same');
    check(looks3(st(OLLP)) && looks3(st(PLLP)) && looks3(st(PLLK.a[1].m)), L + 'the fixes keep every centre and edge whole');
    const p6 = PLLK.pre.slice(0, -PLLP.length - 1), c = st(p6);
    check(img(6, p6) === img(4, P4.pre.slice(0, -P4.a[0].m.length - 1)), L + 'the step 10 example position is the 4x4 course\'s');
    check(C4('U').filter((n) => inPlace(c, n)).length === 2 && E4('U').every((n) => ok(c, n)) && twoLayers(c), L + 'step 10 example: exactly 2 corners in place, the cross colours match');
    const d = apply(clone(c), PLLP); check(E4('U').filter((n) => !ok(d, n)).sort().join() === 'UB,UF' && col(d, 'UF', 'F') === ctr(d, 'B') && col(d, 'UB', 'B') === ctr(d, 'F'), L + 'step 10: after the moves the front and the back edge on top are swapped');
    const ring = steps[10].pics.flatMap((p) => p.f).find((f) => f.cap === 'after the moves: 2 edges swapped').ring; check(ring.join() === 'UF:e,UB:e', L + 'the picture outlines the 2 swapped edges');
    const o = apply(st(OLLK.pre), inv(OLLP)); check(col(o, 'UF', 'U') !== Yc && yellowCount(o) % 2 === 1 && col(st(OLLK.pre), 'UF', 'U') === Yc, L + 'step 8 example: the front edge has no yellow on top, after the moves it has');
    // step 5's line for the 6x6: the colour check of step 2 keeps every edge joined
    for (const n of ['Swap front and back centres', 'Swap top and front centres']) { const k = byName(n); if (!k) continue; const c2 = st(scramble(20)); apply(c2, k.a[0].m); check(looks3(c2), L + n + ': keeps every edge joined (step 5 says so)'); }
  }

  // ---------- 4. the examples of steps 1 to 4 ----------
  // which centre pieces are wrong at the start, as the words say: [example, pieces of the top centre at the front, of the front centre on top]
  const CENTRE = N === 5 ? [] : [['Swap a column', 3], ['One piece swapped', 1]];
  for (const [n, k] of CENTRE) { const x = byName(n); if (!x) continue; const c = startOf(x);
    const on = (f, h) => C.posList(f + ':c', E).filter((p) => homeFace(at(c, p)) === h).length;
    check(on('F', 'U') === k && on('U', 'F') === k, L + n + ': ' + k + ' piece(s) of the top centre at the front and of the front centre on top');
    check(['R', 'L', 'D', 'B'].every((f) => on(f, f) === C.posList(f + ':c', E).length), L + n + ': the other centres are whole');
    check(same(apply(clone(c), x.a[0].m), endOf(x)) && endOf(x).every((y) => outer(y) !== 1 || homeFace(y) === Object.keys(AX).find((f) => y.pos[AX[f][0]] === AX[f][1] * E)), L + n + ': all centres whole at the end'); }
  if (N === 6) for (const n of ['Swap front and back centres', 'Swap top and front centres']) { const x = byName(n); if (!x) continue; const c = startOf(x), sides = n.match(/top|front|back/g).map((w) => ({ top: 'U', front: 'F', back: 'B' })[w]);
    const whole = (f) => C.posList(f + ':c', E).map((p) => homeFace(at(c, p)));
    check(whole(sides[0]).every((h) => h === sides[1]) && whole(sides[1]).every((h) => h === sides[0]), L + n + ': the 2 centres are in each other\'s places'); }
  // the edge examples
  const edgePieces = (c, e) => c.filter((x) => outer(x) === 2 && e.split('').every((f) => x.home[AX[f][0]] === AX[f][1] * E));
  const homeAt = (c, e) => C.posList(e + ':e', E).map((p) => at(c, p)); // the pieces now in that edge, in order along it
  if (N === 6) { const x = byName('Flip an edge'); if (x) { const c = startOf(x), fr = edgePieces(c, 'FR');
    check(fr.every((y) => y.home[0] === E && y.home[2] === E ? y.pos[0] === E && y.pos[2] === E : true) && fr.every((y) => y.rot.join() !== '1,0,0,0,1,0,0,0,1') && fr.every((y) => y.rot.join() === fr[0].rot.join()), L + 'Flip an edge: the front right edge is whole, in its place, the wrong way round');
    check(c.every((y) => y.home[1] !== -E || outer(y) === 3 || y.pos.join() === y.home.join()), L + 'Flip an edge: the bottom edges and the bottom centre stay'); } }
  if (N === 5) five(steps, { st, apply, clone, same, at, outer, homeFace, byName, startOf, endOf, looks3, E, L });
  if (N === 6) {
    for (const [n, xs] of [['Outer pieces swapped', [1.5, -1.5]], ['Inner pieces swapped', [0.5, -0.5]]]) { const x = byName(n); if (!x) continue;
      for (const m of x.a.map((a) => a.m)) { const c = apply(st(''), inv(m)), uf = homeAt(c, 'UF');
        check(uf.every((y) => y.home[1] === E && y.home[2] === E && (xs.includes(y.pos[0]) ? y.home[0] === -y.pos[0] : y.home.join() === y.pos.join())), L + n + ' (' + m + '): only those two pieces of the top front edge are swapped');
        check(c.filter((y) => outer(y) === 2 && !(y.home[1] === E && y.home[2] === E)).every((y) => y.pos.join() === y.home.join()), L + n + ' (' + m + '): every other edge stays'); } }
    { const x = byName('One inner piece in the wrong edge'); if (x) { const c = startOf(x), uf = homeAt(c, 'UF'), ub = homeAt(c, 'UB');
      const wrongF = uf.filter((y) => y.home[2] !== E), wrongB = ub.filter((y) => y.home[2] !== -E);
      check(wrongF.length === 1 && wrongB.length === 1 && Math.abs(wrongF[0].pos[0]) === 0.5 && wrongF[0].home[2] === -E && wrongB[0].home[2] === E, L + 'One inner piece in the wrong edge: the top front and the top back edge each have one inner piece of the other'); } }
  }

  // ---------- 5. letters, pictures, videos, links ----------
  { const t = steps[0].t.join(' ');
    const tokens = new Set();
    for (const g of steps) { for (const k of g.c) for (const a of k.a) for (const tk of a.m.replace(/[()]/g, '').split(' ')) tokens.add(tk.replace(/['2]$/, '').replace(/2$/, ''));
      for (const s of g.t) for (const m of s.match(/(^|[\s(])([23]?[RLUDFBMxyz]w?)(?=['2]?[\s.,):]|$)/g) || []) tokens.add(m.trim().replace(/^\(/, '')); }
    for (const u of tokens) check(new RegExp('(^|[^\\w])' + u + '([^\\w]|$)').test(t) || u === 'z', L + 'letters: ' + u + ' is used but not explained before step 1');
    for (const w of ['R', 'L', 'U', 'D', 'F', 'B', "R'", 'Rw', 'Uw', 'Lw', '2R', '2R2', '3Rw', 'x', 'y'].concat(N === 5 ? ['M'] : ['3R', '3L', '3Lw', '3Uw', '3Dw'])) check(new RegExp('(^|[^\\w])' + w.replace(/'/g, "\\'") + '([^\\w]|$)').test(t), L + 'letters: ' + w + ' is not explained');
    check(steps[0].go.some((x) => x[0] === 'DRILL'), L + 'letters: a button to the move practice');
    const r4 = steps[0].pics.find((p) => p.play === "R U R' U'"), l4 = steps[0].pics.find((p) => p.play === "L' U' L U");
    check(!!r4 && !!l4 && r4.seq && l4.seq && r4.n === N, L + 'letters: the right and left 4 moves play as a loop, on the ' + N + 'x' + N);
    // the letter examples turn what their words say
    const moved = (m) => { const c = st(m); return c.filter((x) => x.pos.join() !== x.home.join()); };
    const layersOf = (m) => [...new Set(moved(m).map((x) => x.home[0]))].sort((a, b) => a - b).join();
    check(layersOf('Rw') === [E - 1, E].join() && layersOf('2R') === String(E - 1) && layersOf('3Rw') === [E - 2, E - 1, E].join(), L + 'Rw, 2R and 3Rw turn the layers their words say');
    if (N === 5) check(layersOf('M') === '0' && same(st('M'), st("3Lw Lw'")), L + 'M is the middle layer, turning like L');
    if (N === 6) check(layersOf('3R') === '0.5' && layersOf('3Rw') === '0.5,1.5,2.5', L + '3R is the layer just right of the middle; 3Rw is half the cube');
    check(/steps 1 to 4/.test(t) && /From step 5 on/.test(t), L + 'letters: wide and inner turns are for steps 1 to 4'); }
  // every picture can be built, has a caption, outlines only pieces that exist, are in colour and can be seen
  steps.forEach((g) => {
    for (const pic of g.pics || []) {
      check(pic.at >= 0 && pic.at < g.t.length, L + g.n + ': a picture after a sentence that does not exist');
      if (pic.play) { try { P(pic.play); if (pic.s) P(pic.s); } catch (e) { fail(L + g.n + ': animation cannot be read: ' + pic.play); } check(pic.n === N, L + g.n + ': animation of the right cube'); }
      for (const fr of pic.f || []) {
        frames++;
        check(fr.n === N, L + g.n + ': picture of the ' + N + 'x' + N);
        let c; try { c = C.picState(fr); if (fr.turn) P(fr.turn); if (fr.arrow) P(fr.arrow); } catch (e) { fail(L + g.n + ' / ' + fr.cap + ': cannot be built (' + e.message + ')'); continue; }
        check(typeof fr.cap === 'string' && fr.cap.length > 0, L + g.n + ': a picture needs a caption');
        // a picture of one turn draws only the turning layer in colour: an outlined piece must be in that layer
        const lit = fr.turn && !fr.full ? (() => { const t = st(fr.turn); return (p) => { const x = at(t, p); return x.pos.join() !== x.home.join() || x.rot.join() !== '1,0,0,0,1,0,0,0,1'; }; })() : null;
        for (const name of fr.ring || []) {
          const ps = C.posList(name, E);
          if (lit) for (const p of ps) check(lit(p), L + g.n + ' / ' + fr.cap + ': an outlined piece is not in the turning layer (drawn grey): ' + p.join());
          check(ps.length > 0, L + g.n + ' / ' + fr.cap + ': ring ' + JSON.stringify(name) + ' names no place');
          for (const p of ps) { const x = at(c, p); check(!!x, L + g.n + ' / ' + fr.cap + ': no piece at ' + p.join()); if (!x) continue;
            check(Object.keys(DI).some((f) => { const v = C.facelet(c, p, DI[f], fr.mask || 'full'); return v && v !== '-'; }), L + g.n + ' / ' + fr.cap + ': a grey piece is outlined at ' + p.join());
            if (!fr.top) { const seen = fr.side === 'L' ? ['L', 'U', 'F'] : fr.under ? ['D', 'F', 'R'] : ['R', 'U', 'F']; check(seen.some((f) => x.pos[AX[f][0]] === AX[f][1] * E), L + g.n + ' / ' + fr.cap + ': an outlined piece cannot be seen: ' + p.join()); } }
        }
        if (fr.mask) check(/^(only:[cek][RLUDFB]{0,2}( [cek][RLUDFB]{0,2})*|full|reduced|centres|llcross|lledges|f2l|layer1|oll)$/.test(fr.mask), L + g.n + ': unknown mask ' + fr.mask);
      }
    }
  });
  // the top views are drawn for this cube (N x N stickers on top)
  { const fake = () => { const fills = []; let cur = null; return { fills, beginPath() {}, rect() {}, roundRect() {}, stroke() {}, fill() { fills.push(this.fillStyle); }, set fillStyle(v) { cur = v; }, get fillStyle() { return cur; } }; };
    const a = fake(); C.drawPic(a, 200, 200, { n: N, top: true, cap: 'x' }); const b = fake(); C.drawPic(b, 200, 200, { n: N, top: 'net', cap: 'x' });
    check(a.fills.length === N * N + 4 * N, L + 'top view: ' + N * N + ' top stickers and the side strips, found ' + a.fills.length);
    check(b.fills.length === N * N + 4 * N * 2, L + 'flat top picture: ' + N * N + ' top stickers and 2 rows on each side, found ' + b.fills.length); }
  // videos: steps 1 to 4 the course's own video, in order; steps 5 to 11 the 3x3 course's same step (the 6x6 parity steps: its own video)
  { const sv = window.STEP_VIDEOS[N + 'x' + N], bv = window.STEP_VIDEOS.Beginner.steps;
    check(JSON.stringify(Object.keys(sv.steps)) === JSON.stringify(['1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11']), L + 'step videos for steps 1 to 11');
    check([1, 2, 3, 4].every((i) => sv.steps[i][0] === sv.v) && [1, 2, 3].every((i) => sv.steps[i][1] < sv.steps[i + 1][1]), L + 'steps 1 to 4: the course\'s own video, in order');
    for (let i = 5; i <= 11; i++) { if (N === 6 && (i === 8 || i === 10)) { check(sv.steps[i][0] === sv.v && sv.steps[i][1] >= 537, L + 'step ' + i + ': the parity chapter of the 6x6 video'); continue; }
      check(sv.steps[i][0] === bv[i - 4][0] && sv.steps[i][1] === bv[i - 4][1], L + 'step ' + i + ': the same part of the 3x3 video as the 3x3 course\'s step ' + (i - 4)); } }
  // nothing sends the learner to another course first
  { const all = JSON.stringify(COURSE.intro) + steps.map((g) => g.t.join(' ')).join(' ');
    check(!/3x3 beginner course|need the 3x3|course first|4x4 course helps|method you know|learn (it|them|this) first/i.test(all), L + 'no sentence sends the learner to another course first');
    const links = []; steps.forEach((g, i) => (g.go || []).forEach((x) => { if (/^Beginner/.test(x[0])) links.push([i, x]); }));
    check(links.length === 1 && links[0][0] === 11 && /only if you like/.test(links[0][1][1]), L + 'only one optional link to the 3x3 course, at the very end');
    const row = (fs.readFileSync(dir + '/data/site.js', 'utf8').match(new RegExp("\\{ id: '" + N + 'x' + N + "', fam: '" + N + 'x' + N + "'[^\\n]*")) || [''])[0];
    check(/first: \[\]/.test(row) && /You need no other course first/.test(row) && !/Like the 4x4/.test(row), L + 'course list: nothing to learn first');
    check(!/by: |J Perm|jperm/i.test(steps.map((g) => g.t.join(' ')).join(' ')), L + 'no credits on the learning pages'); }
}

// ---------- 5x5 steps 1 to 4: every example move by move, as its words say (jperm.net/5x5's steps; the examples are the site's own) ----------
function five(steps, T) {
  const { st, apply, same, at, outer, homeFace, byName, startOf, endOf, looks3, E, L } = T;
  const fP = (c, f) => C.posList(f + ':c', E); // the 9 centre places of a side, any order
  const place = (f, i) => C.posList(f + ':c' + i, E)[0];
  // which places (reading order 1..9) of side f hold centre pieces of colour h (a colour = the home side of the piece)
  const cells = (c, f, h) => [1, 2, 3, 4, 5, 6, 7, 8, 9].filter((i) => homeFace(at(c, place(f, i))) === h).join('');
  const whole = (c, f) => fP(c, f).every((p) => homeFace(at(c, p)) === homeFace(at(c, place(f, 5))));
  const colourOf = (hold, f) => homeFace(at(st(hold), place(f, 5))); // which colour is on side f when the cube is held so
  const tokens = (m) => m.split(' ').filter(Boolean);
  const stepOf = (k) => steps[k];
  const playOf = (g, at) => (g.pics || []).find((p) => p.play && p.at === at);
  // a list of [moves, check(cube after)] from a start: checks each group, and that the data's animation is the same moves
  function walk(name, start, groups) {
    let c = st(start); let i = 0;
    for (const [m, fn, words] of groups) { i++; apply(c, m); check(fn(c), L + name + ', move ' + i + ' (' + m + '): ' + words); }
    return c;
  }

  // ----- step 1: the white centre (white on top) -----
  { const g = stepOf(1), W = colourOf('z2', 'U'), M1 = ['2R', 'U2', 'F2', '2R', 'U', '2D', "F'", '2R', 'U2', '2U', 'F', '2R'];
    const play = playOf(g, 14); check(!!play && play.play === M1.join(' ') && apply(st(play.s), play.play) && true, L + 'step 1: the animation plays the example');
    const S = play ? play.s : 'z2';
    const s0 = st(S);
    check(W === 'D' && cells(s0, 'U', W) === '5', L + 'step 1: white on top; at the start only the white middle piece is on top');
    check(cells(s0, 'F', W) === '46' && cells(s0, 'L', W) === '789' && cells(s0, 'R', W) === '123', L + 'step 1: the white pieces of the example: 2 on the front, a bar on the left side (bottom row) and one on the right side (top row)');
    walk('step 1', S, [
      ['2R', (c) => cells(c, 'U', W) === '56', 'the piece in the middle of the right column goes up, next to the middle piece'],
      ['U2', (c) => cells(c, 'U', W) === '45', 'U2: it goes to the other side'],
      ['F2', (c) => cells(c, 'F', W) === '6', 'F2: the next piece is in the middle of the right column'],
      ['2R', (c) => cells(c, 'U', W) === '456', '2R: the middle bar'],
      ['U', (c) => cells(c, 'U', W) === '258', 'U: the middle bar points to you'],
      ['2D', (c) => cells(c, 'F', W) === '789' && cells(c, 'L', W) === '', '2D: the bar of the left side comes to the front'],
      ["F'", (c) => cells(c, 'F', W) === '369', "F': it stands up in the right column"],
      ['2R', (c) => cells(c, 'U', W) === '235689', '2R: up, next to the middle bar'],
      ['U2', (c) => cells(c, 'U', W) === '124578', 'U2: the done part goes to the left'],
      ['2U', (c) => cells(c, 'F', W) === '123' && cells(c, 'R', W) === '', '2U: the bar of the right side comes to the front'],
      ['F', (c) => cells(c, 'F', W) === '369', 'F: it stands up in the right column'],
      ['2R', (c) => cells(c, 'U', W) === '123456789', '2R: the white centre is done'],
    ]);
    // the words about turns: F moves centre pieces round on the front; 2R to another side; 2U and 2D never touch the top
    { const c = apply(st(''), 'F'); check(c.filter((x) => outer(x) === 1 && x.pos.join() !== x.home.join()).every((x) => homeFace(x) === 'F' && x.pos[2] === E), L + 'F moves centre pieces only round on the front'); }
    for (const m of ['2U', '2D', "2U'", '2D2']) { const c = apply(st(''), m); check(fP(c, 'U').every((p) => at(c, p).home.join() === p.join()) && fP(c, 'D').every((p) => at(c, p).home.join() === p.join()), L + m + ' never touches the top or the bottom centre'); }
    { const c = st('2R'); check(cells(c, 'U', 'F') === '369', L + '2R takes the right column of the front up'); }
    // the bottom tip: a white piece in the bottom's right column comes to the front with 2R; the top's right column goes away
    { const c = st('2R'); check(cells(c, 'F', 'D') === '369' && cells(c, 'B', 'U') !== '', L + 'step 1: 2R brings the bottom\'s right column to the front (and takes the top\'s right column away)'); }
    for (const [n, k] of [['The middle bar', 4], ['A bar from the left side', 8], ['The last bar', 12]]) { const x = byName(n); if (!x) continue;
      check(same(st(x.pre), st(S + ' ' + M1.slice(0, k).join(' '))), L + 'step 1 example "' + n + '": ends where the animation is after ' + k + ' moves'); }
  }

  // ----- step 2: the yellow centre (white at the bottom) -----
  { const g = stepOf(2), Y = 'U', LIFT = "2R U2 2R'", LIFTL = "2L' U2 2L";
    const wOK = (c) => whole(c, 'D') && homeFace(at(c, place('D', 5))) === 'D';
    // the lift: swaps the right column of the front with the left column of the top; nothing else moves (white stays)
    { const c = st(LIFT); const moved = c.filter((x) => outer(x) === 1 && x.pos.join() !== x.home.join());
      check(cells(c, 'U', 'F') === '147' && cells(c, 'F', 'U') === '369' && moved.every((x) => x.pos[1] === E || x.pos[2] === E) && moved.length === 8, L + 'the lift swaps the right column of the front with the left column of the top (and turns the top\'s middle column round), nothing else'); }
    { const c = st(LIFTL); check(cells(c, 'U', 'F') === '369' && cells(c, 'F', 'U') === '147' && whole(c, 'D'), L + "2L' U2 2L swaps the left column of the front with the right column of the top"); }
    { const c = st('2R'); check(!whole(c, 'D'), L + 'step 2: 2R alone breaks the white centre'); }
    const M2 = [LIFT, 'U2', "F'", LIFT, 'U', '2D', "F'", LIFT, '2D', 'F', LIFTL];
    const play = playOf(g, 12); check(!!play && play.play === M2.join(' '), L + 'step 2: the animation plays the example');
    const S = play ? play.s : '';
    const s0 = st(S); check(wOK(s0) && cells(s0, 'U', Y) === '5' && cells(s0, 'F', Y) === '68', L + 'step 2: at the start white is whole and only the yellow middle piece is on top; 2 yellow pieces on the front');
    walk('step 2', S, [
      [LIFT, (c) => wOK(c) && cells(c, 'U', Y) === '45', 'the lift: the piece goes up next to the middle piece, white stays'],
      ['U2', (c) => cells(c, 'U', Y) === '56', 'U2: to the other side'],
      ["F'", (c) => cells(c, 'F', Y) === '6', "F': the next piece is in the middle of the right column"],
      [LIFT, (c) => wOK(c) && cells(c, 'U', Y) === '456', 'lift again: the middle bar'],
      ['U', (c) => cells(c, 'U', Y) === '258', 'U: it points to you'],
      ['2D', (c) => wOK(c) && cells(c, 'F', Y) === '789', '2D: the yellow bar of the left side comes to the front'],
      ["F'", (c) => cells(c, 'F', Y) === '369', "F': it stands up in the right column"],
      [LIFT, (c) => wOK(c) && cells(c, 'U', Y) === '124578', 'lift: the bar goes up to the left column of the top'],
      ['2D', (c) => wOK(c) && cells(c, 'F', Y) === '789', '2D: the last bar at the front'],
      ['F', (c) => cells(c, 'F', Y) === '147', 'F: it stands up on the left, under the done part of the top'],
      [LIFTL, (c) => wOK(c) && cells(c, 'U', Y) === '123456789', "2L' U2 2L: the yellow centre is done, white still whole"],
    ]);
    { const c = st(S + ' ' + M2.slice(0, 5).join(' ')); check(cells(c, 'L', Y) === '789', L + 'step 2: the first bar is on the left side before 2D'); }
    { const c = st(S + ' ' + M2.slice(0, 8).join(' ')); check(cells(c, 'L', Y) === '789', L + 'step 2: the last bar is on the left side before 2D'); }
    for (const [n, k] of [['The lift', 1], ['The second piece of the middle bar', 4], ['A bar of 3 to the top', 8], ['The last bar on the left', 11]]) { const x = byName(n); if (!x) continue;
      check(same(st(x.pre), st(S + ' ' + M2.slice(0, k).join(' '))), L + 'step 2 example "' + n + '": ends where the animation is after ' + k + ' parts');
      check(same(startOf(x), st(S + ' ' + M2.slice(0, k).join(' ') + ' ' + inv(x.a[0].m))), L + 'step 2 example "' + n + '": its moves are the animation\'s'); }
  }

  // ----- step 3: the last four centres (white on the left, yellow on the right) -----
  { const H = 'z', LIFT = "2R U2 2R'";
    check(colourOf(H, 'L') === 'D' && colourOf(H, 'R') === 'U', L + 'step 3: white on the left, yellow on the right');
    const wy = (c) => whole(c, 'L') && whole(c, 'R') && homeFace(at(c, place('L', 5))) === 'D' && homeFace(at(c, place('R', 5))) === 'U';
    for (const m of ['U', 'F', 'D', 'B', 'R', 'L', "U'", 'F2', LIFT, "2L' U2 2L", '2R2 U2 2R2', 'y2']) { const c = st(H + ' ' + m); check(m === 'y2' ? whole(c, 'L') && whole(c, 'R') && homeFace(at(c, place('L', 5))) === 'U' : wy(c), L + 'step 3: ' + m + ' keeps white and yellow whole' + (m === 'y2' ? ' (they swap sides)' : '')); }
    for (const m of ['2U', '2D']) check(!wy(st(H + ' ' + m)), L + 'step 3: ' + m + ' breaks white and yellow');
    // the bar from the bottom: swaps the bottom's right column with the top's left column; the front and the back stay
    { const x = byName('A bar from the bottom'); if (x) { const c = startOf(x), top = colourOf(H, 'U'), bot = colourOf(H, 'D');
      check(x.a[0].m === '2R2 U2 2R2' && cells(c, 'U', top) === '235689' && cells(c, 'D', bot) === '124578' && cells(c, 'D', top) === '369' && whole(c, 'F') && whole(c, 'B') && wy(c), L + 'step 3 "A bar from the bottom": the top misses its left column, the bar is in the bottom\'s right column, the front and the back whole');
      check(same(apply(startOf(x), x.a[0].m), endOf(x)) && ['U', 'D', 'F', 'B', 'L', 'R'].every((f) => whole(endOf(x), f)), L + 'step 3 "A bar from the bottom": all centres whole after'); } }
    // x: the done top goes to the back; x twice: the 2 done centres at the back and at the bottom
    check(colourOf(H + ' x', 'B') === colourOf(H, 'U') && colourOf(H + ' x x', 'D') === colourOf(H, 'U') && colourOf(H + ' x x', 'B') === colourOf(H + ' x', 'U'), L + 'step 3: x takes the done top to the back; after x again the 2 done centres are at the back and at the bottom');
    // the last 2 centres: the trick (and turns of U and F) touch only the top and the front
    const TRC = "2R' F 2L F' 2R F 2L'", TRW = "2R' F M F' 2R F M'", HL = 'z x x';
    for (const m of [TRC, TRW, 'U', 'F']) { const c = st(HL + ' ' + m); check(['B', 'D', 'L', 'R'].every((f) => whole(c, f)), L + 'step 3: ' + m + ' keeps the 4 done centres whole'); }
    // the trick moves exactly 3 centre pieces: the top piece at the matching place goes into the front's place (the front then turned by F)
    { const top = colourOf(HL, 'U'), fr = colourOf(HL, 'F');
      for (const [m, k, nm] of [[TRC, 9, 'corner'], [TRW, 6, 'next to the middle']]) {
        const c = st(HL + ' ' + inv(m)); // the start: the front misses its piece at place k, the top holds it at place k
        check(cells(c, 'U', fr) === String(k) && cells(c, 'F', top) === String(k) && ['B', 'D', 'L', 'R'].every((f) => whole(c, f)), L + 'step 3 trick (' + nm + '): the front misses place ' + k + ' and the top holds its piece at the same place ' + k);
        { const d = apply(st(HL + ' ' + inv(m)), m); const bad = ['U', 'D', 'F', 'B', 'L', 'R'].filter((f) => !whole(d, f)); check(!bad.length, L + 'step 3 trick (' + nm + '): ' + m + ' brings the piece in, all centres whole (not whole: ' + bad.join('') + '; inv ' + inv(m) + ')'); }
        const x = byName(k === 9 ? 'The trick: a corner piece' : 'The trick: a piece next to the middle');
        check(x && x.a[0].m === m && same(startOf(x), c), L + 'step 3 trick (' + nm + '): the example card is this case'); } }
    // following the step's rule solves every one of the 4900 ways the last 2 centres can be mixed
    { const MAC = [TRC, TRW, 'U', 'F'];
      const pl = []; for (const f of ['U', 'F']) for (let i = 1; i <= 9; i++) pl.push(place(f, i).join());
      const base = st(HL); const idx = (c) => pl.map((p) => base.findIndex((y) => y.home.join() === c.find((z) => z.pos.join() === p).home.join()));
      const perms = MAC.map((m) => { const c = st(HL + ' ' + m); return idx(c).map((j) => pl.indexOf(base[j].pos.join())); });
      const mv = (s, i) => perms[i].map((j) => s[j]).join('');
      const s0 = pl.map((p, i) => (i < 9 ? 'a' : 'b')).join(''); const seen = new Set([s0]); const q = [s0];
      while (q.length) { const s = q.shift(); for (let i = 0; i < 4; i++) { const t = mv(s, i); if (!seen.has(t)) { seen.add(t); q.push(t); } } }
      check(seen.size === 4900, L + 'step 3: the trick, U and F reach all 4900 ways the last 2 centres can be mixed (found ' + seen.size + ')');
      // the rule: a wrong corner on the front -> F until it is at place 9, U until a front piece is at the top's place 9, the trick; else the same for the pieces next to the middle with place 6
      let ok = 0, most = 0;
      for (const s1 of seen) { let s = s1, n = 0, guard = 0;
        while (s.slice(9) !== 'bbbbbbbbb' && guard++ < 400) {
          const corner = [9, 11, 15, 17].some((i) => s[i] === 'a'); const k = corner ? 8 : 5;
          let g = 0; while (s[9 + k] !== 'a' && g++ < 4) s = mv(s, 3);
          g = 0; while (s[k] !== 'b' && g++ < 4) s = mv(s, 2);
          if (s[9 + k] !== 'a' || s[k] !== 'b') { guard = 999; break; }
          s = mv(s, corner ? 0 : 1); n++; }
        if (s === s0 || (s.slice(0, 9) === 'aaaaaaaaa' && s.slice(9) === 'bbbbbbbbb')) { ok++; most = Math.max(most, n); } }
      check(ok === 4900, L + 'step 3: following the step\'s words (find a wrong piece, line both up, the trick) solves all 4900 cases (solved ' + ok + ', at most ' + most + ' tricks)');
      console.log('5x5 step 3: the trick solves all ' + ok + ' last-two-centres cases, at most ' + most + ' tricks'); }
  }

  // ----- step 4: the edges -----
  { const FLIP = "R U R' F R' F' R";
    const centresWhole = (c) => ['U', 'D', 'F', 'B', 'L', 'R'].every((f) => whole(c, f));
    const SL = ['UF', 'UR', 'UB', 'UL', 'DF', 'DR', 'DB', 'DL', 'FR', 'FL', 'BR', 'BL'];
    const inEdge = (s) => C.posList(s + ':e', E).map((p) => p.join());
    const homeSlot = (y) => SL.find((s) => inEdge(s).includes(y.home.join()));
    const pcs = (c, s) => [1, 2, 3].map((i) => at(c, C.posList(s + ':e' + i, E)[0])); // in order along the edge (front right: top, middle, bottom)
    const fits = (a, b) => homeSlot(a) === homeSlot(b) && a.rot.join() === b.rot.join();
    const joined = (c, s) => { const p = pcs(c, s); return p.every((y) => fits(y, p[0])); };
    const open = (c) => SL.filter((s) => !joined(c, s));
    check(C.posList('FR:e1', E)[0][1] === 1 && C.posList('FR:e3', E)[0][1] === -1, L + 'step 4: FR:e1 is the top piece, FR:e3 the bottom piece');
    // the flip: turns the front right edge over in its place; the front left edge, the bottom and the centres stay
    { const c = st(FLIP), fr = pcs(c, 'FR');
      check(fr[0].home[1] === -1 && fr[2].home[1] === 1 && fr.every((y) => homeSlot(y) === 'FR') && pcs(c, 'FL').every((y) => y.pos.join() === y.home.join() && y.rot.join() === '1,0,0,0,1,0,0,0,1') && centresWhole(c), L + 'the flip turns the front right edge over, the front left edge and the centres stay'); }
    { const x = byName('Join, put away, undo'); if (x) { const c = startOf(x), fr = pcs(c, 'FR'), fl = pcs(c, 'FL'), m = x.a[0].m;
      check(m === "Uw' R U R' Uw", L + 'step 4 "Join, put away, undo": the moves');
      check(centresWhole(c) && fits(fr[1], fr[2]) && !fits(fr[0], fr[1]) && homeSlot(fl[0]) === homeSlot(fr[1]), L + 'step 4 "Join, put away, undo": the middle and the bottom piece match at the front right, the piece they need is at the front left in the top row');
      const c1 = apply(startOf(x), "Uw'"); check(joined(c1, 'FR') && !joined(c1, 'UB'), L + "step 4 \"Join, put away, undo\": Uw' joins; the edge at the back of the top is open");
      const c2 = apply(c1, "R U R'"); check(joined(c2, 'UF') && homeSlot(pcs(c2, 'UF')[1]) === homeSlot(fr[1]) && !joined(c2, 'FR'), L + "step 4 \"Join, put away, undo\": R U R' puts the joined edge up and brings an open edge down");
      const c3 = apply(c2, 'Uw'); check(centresWhole(c3) && same(c3, endOf(x)), L + 'step 4 "Join, put away, undo": Uw makes the centres whole');
      check(joined(c3, 'UL') && homeSlot(pcs(c3, 'UL')[1]) === homeSlot(fr[1]), L + 'step 4 "Join, put away, undo": after Uw the joined edge is at the top left (its picture outlines it there)'); } }
    { const x = byName('In the full row: flip first'); if (x) { const c = startOf(x), fr = pcs(c, 'FR'), fl = pcs(c, 'FL');
      check(x.a[0].m === FLIP + " Dw R U R' Dw'", L + 'step 4 "In the full row": the moves');
      check(centresWhole(c) && fits(fr[1], fr[2]) && !fits(fr[0], fr[1]) && homeSlot(fl[2]) === homeSlot(fr[1]), L + 'step 4 "In the full row": at the front right the middle and the bottom piece match (the bottom row is full); the piece they need is at the front left in the bottom row');
      check(["Uw'", 'Uw', 'Dw', "Dw'"].every((m) => !joined(apply(startOf(x), m), 'FR')), L + 'step 4 "In the full row": no join move works before the flip');
      const c1 = apply(startOf(x), FLIP), f1 = pcs(c1, 'FR'); check(fits(f1[0], f1[1]) && !fits(f1[1], f1[2]) && homeSlot(f1[1]) === homeSlot(fr[1]), L + 'step 4 "In the full row": after the flip the bottom row is open');
      const c2 = apply(c1, 'Dw'); check(joined(c2, 'FR') && !joined(c2, 'UB'), L + 'step 4 "In the full row": Dw joins; an open edge is at the back of the top');
      const c3 = apply(c2, "R U R' Dw'"); check(centresWhole(c3) && joined(c3, 'UF') && !joined(c3, 'FR'), L + 'step 4 "In the full row": put away, centres whole'); } }
    { const x = byName('The last 2 edges: slice, flip, slice'); if (x) { const c = startOf(x);
      check(x.a[0].m === "Uw' " + FLIP + ' Uw', L + 'step 4 slice-flip-slice: the moves');
      check(centresWhole(c) && open(c).join() === 'FR,FL', L + 'step 4 slice-flip-slice: only the front right and the front left edge are open');
      check(looks3(endOf(x)) && same(apply(startOf(x), x.a[0].m), endOf(x)), L + 'step 4 slice-flip-slice: every edge joined after'); } }
    { const x = byName('The edge fix'); if (x) { const c = startOf(x), uf = pcs(c, 'UF');
      check(x.a[0].m === "Rw U2 x Rw U2 Rw U2 3Rw' U2 Lw U2 Rw' U2 Rw U2 Rw' U2 Rw'", L + 'step 4: the edge fix as written on jperm.net/5x5');
      check(open(c).join() === 'UF' && uf[1].home.join() === uf[1].pos.join() && uf[0].home[0] === -uf[0].pos[0] && uf[2].home[0] === -uf[2].pos[0] && uf.every((y) => homeSlot(y) === 'UF') && centresWhole(c), L + 'step 4 edge fix: only the top front edge is open, its 2 side pieces swapped, its middle piece in place');
      check(pcs(c, 'UL').every((y) => homeSlot(y) === 'UR') && pcs(c, 'UR').every((y) => homeSlot(y) === 'UL'), L + 'step 4 edge fix: it also swaps the left and the right edge on top');
      check(looks3(endOf(x)), L + 'step 4 edge fix: every edge joined after'); } }
    // the animations play the examples' own moves from the examples' starts
    for (const p of stepOf(4).pics.filter((q) => q.play)) { const k = stepOf(4).c.find((x) => x.a[0].m === p.play); check(!!k && same(st(p.s), startOf(k)), L + 'step 4: the animation ' + p.play + ' is an example, from its start'); }
  }
}

run(5);
run(6);
console.log((bad ? bad + ' problem(s)' : '0 problems') + ' in ' + checks + ' checks (' + frames + ' pictures, ' + sims + ' cubes solved)');
process.exitCode = bad ? 1 : 0;
