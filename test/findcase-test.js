// Tests for Find my case (findcase.js). Run from the project folder:  node test/findcase-test.js
// 1. Every case of every supported set: build its position, then change what the learner may change — hold the cube another way
//    (any colour at the bottom, any side in front), turn the top before (and after) the algorithm, turn the middle slice (Roux),
//    and mix up the pieces the step does not care about — and check that the matcher still names that case.
// 2. Positions from another step: check the answer says why the cube does not fit (earlier step missing, already past, other set).
// 3. Impossible cubes are caught by the same check the Solve tab uses.
global.window = { ALG_SETS: [], MORE_SETS: [] };
const dir = process.cwd();
for (const f of ['cube.js', 'solver.js', 'data/algs.js', 'data/sets2.js', 'data/sets3.js', 'data/sets4.js', 'data/sets5.js', 'data/sets6.js', 'data/sets7.js', 'data/sets8.js', 'data/sets9.js', 'data/sets10.js', 'data/sets11.js', 'data/extra.js', 'data/extra2.js', 'data/extra3.js', 'data/extra4.js', 'data/extra5.js', 'findcase.js']) require(dir + '/' + f);
const C = window.Cube, V = window.Solver, FC = window.FindCase;
// the same merging app.js does: groups of an "into" object join their set
const SETS = window.ALG_SETS.filter((s) => !s.into);
for (const add of window.ALG_SETS.filter((s) => s.into)) { const t = SETS.find((s) => s.id === add.into); if (!t) continue; for (const g of add.g) { const old = t.g.find((x) => x.n === g.n); if (old) old.c.push(...g.c); else t.g.push(g); } }
const byId = (id) => SETS.find((s) => s.id === id);

let seed = 12345;
const rnd = (n) => { seed = (seed * 1103515245 + 12345) % 2147483648; return Math.floor((seed / 2147483648) * n); };
const pick = (a) => a[rnd(a.length)];
const algsOf = (id, re) => { const s = byId(id); return s ? s.g.filter((g) => !re || re.test(g.n)).flatMap((g) => g.c.map((k) => k.a[0].m)) : []; };
const PLLS = algsOf('PLL'), OLLS = algsOf('OLL'), OCLLS = algsOf('OCLL'), EPLLS = algsOf('2-Look-PLL', /^Edges/), CPLLS = algsOf('2-Look-PLL', /^Corners/);
const U = ['U', 'U2', "U'"], M = ['M', 'M2', "M'"];
// moves that only touch what a rule does not care about (applied to the solved cube, before the case is set up)
// Advanced and Expert F2L: the slot a piece of the pair is stuck in (the one slot the case's mask does not name)
const openSlotOf = (k) => { const named = ((k && k.mask) || '').match(/kD(FR|FL|BL|BR)/g); return named && named.length === 3 ? ['FR', 'FL', 'BL', 'BR'].filter((s) => !named.includes('kD' + s)) : []; };
function mixer(specName, k) {
  if (specName.startsWith('f2l:')) {
    const slots = specName.slice(4).split('+').concat(openSlotOf(k)), side = { L: ['FL', 'BL'], B: ['BL', 'BR'], R: ['FR', 'BR'], F: ['FR', 'FL'] };
    const faces = Object.keys(side).filter((f) => !side[f].some((s) => slots.includes(s)));
    const trig = []; for (const f of faces) for (const u of U) trig.push(f + ' ' + u + ' ' + f + "'", f + "' " + u + ' ' + f);
    return [...trig, ...OLLS, ...PLLS, ...U];
  }
  return { all: [], oll: [...PLLS, ...U], eoll: [...PLLS, ...OCLLS, ...U], cll: EPLLS, els: [...PLLS, ...OCLLS, ...U], tsle: [...PLLS, ...U],
    cmll: [...EPLLS, ...M], cmllo: [...CPLLS, ...EPLLS, ...U, ...M], sbls: [...OLLS, ...U, ...M] }[specName];
}
const letters = (c) => FC.lettersOf(c);
// An algorithm may turn the whole cube on the way (x, y, wide moves). As in Cube.startState, the solved cube is first held the
// way round from which undoing the algorithm ends with the centres in their places; the mixing moves are done before that.
const HOLDS = []; for (const a of ['', 'x', 'x2', "x'", 'z', "z'"]) for (const b of ['', 'y', 'y2', "y'"]) HOLDS.push(C.parseAlg((a + ' ' + b).trim(), 3));
const centresHome = (c) => { const l = letters(c); return 'RLUDFB'.split('').every((f, d) => l[V.loc([[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]][d], d)] === f); };
function casePosition(k, mix, post) { // solved, mixed, top turned after the algorithm, then the algorithm undone; held the normal way
  const back = C.invertMoves(C.parseAlg(k.a[0].m, 3));
  let h = [];
  if (!k.pre) h = HOLDS.find((r) => { const c = C.solved(3); C.applyMoves(c, r); C.applyMoves(c, back); return centresHome(c); }) || [];
  const c = C.solved(3);
  if (mix) C.applyMoves(c, C.parseAlg(mix, 3));
  if (k.pre) C.applyMoves(c, C.parseAlg(k.pre, 3));
  else if (post) C.applyMoves(c, C.parseAlg(post, 3));
  C.applyMoves(c, h);
  C.applyMoves(c, back);
  return c; // the top layer is on top; with the middle slice turned (Roux) the centres may be off
}
// the learner's own way: top turned, middle slice turned (Roux); entered as the colour entry wants it (whole cube turned until the
// centres are in their places); and solved with another colour at the bottom / another side in front (the same cube, recoloured)
// keepBottom: the colour that is at the bottom in the case stays at the bottom (only another side in front)
const hold = (c0, roux, keepBottom) => {
  const c = C.clone(c0);
  C.applyMoves(c, C.parseAlg(pick(['', ...U]) || 'U4', 3));
  if (roux) C.applyMoves(c, C.parseAlg(pick(['', ...M]) || 'M4', 3));
  C.normalize(c);
  return FC.relabel(FC.apply(letters(c), FC.ROTS[rnd(keepBottom ? 4 : 24)]));
};
const specOf = (set, k) => { for (const G of FC._index(set)) for (const hits of G.table.values()) if (hits.some((h) => h.k === k)) return G.sp.name; return null; };

let fails = 0, checks = 0;
const fail = (m) => { fails++; if (fails <= 30) console.log('PROBLEM ' + m); };
const TRIES = 6;
console.log('set'.padEnd(18), 'cases'.padStart(5), 'checks'.padStart(7), 'found'.padStart(6), 'first'.padStart(6), ' shares its picture with another case');
const supported = SETS.filter((s) => FC.supported(s));
let totalCases = 0, totalFirst = 0;
for (const set of supported) {
  // the middle slice may be turned only where its pieces do not matter (CMLL); in SBLS the edge may sit in it
  const roux = FC.CFG[set.id].fam === 'roux' && set.id !== 'SBLS';
  let n = 0, ok = 0, cases = 0, first = 0;
  const shared = new Set();
  for (const g of set.g) for (const k of g.c) {
    if (k.fwd) continue;
    cases++;
    const sp = specOf(set, k);
    if (!sp) { fail(set.id + ' · ' + k.n + ': not in the index'); continue; }
    const mixes = mixer(sp, k);
    for (let t = 0; t < TRIES; t++) {
      const mix = mixes.length && t ? Array.from({ length: 1 + rnd(6) }, () => pick(mixes)).join(' ') : '';
      const s = hold(casePosition(k, mix, t ? pick(['', ...U]) : ''), roux);
      n++; checks++;
      const r = FC.match(set, s);
      if (r.some((x) => x.k === k && !x.alt)) first++;
      if (r.some((x) => x.k === k)) ok++; else fail(set.id + ' · ' + k.n + ' not found (mix: ' + (mix || '-') + ')');
      // the whole answer the page shows, for the cube entered as the page pictures the case (the same colour at the bottom):
      // the case must be named, never "already past this step" or "an earlier step is missing"
      checks++;
      const e = FC.explain(set, hold(casePosition(k, mix, t ? pick(['', ...U]) : ''), roux, true), SETS);
      if (e.kind !== 'found' || !e.results.some((x) => x.k === k)) fail(set.id + ' · ' + k.n + ': the page says ' + e.kind + (e.next ? ' (next: ' + e.next + ')' : '') + ' (mix: ' + (mix || '-') + ')');
      for (const x of r) if (!x.alt && x.k !== k && !(FC.CFG[set.id].slot && x.front !== r.find((y) => y.k === k)?.front)) shared.add(k.n + ' = ' + x.k.n);
    }
  }
  totalCases += cases; totalFirst += first;
  const sh = [...shared].filter((x) => { const [a, b] = x.split(' = '); return a < b; });
  console.log(set.id.padEnd(18), String(cases).padStart(5), String(n).padStart(7), String(ok).padStart(6), String(first).padStart(6), ' ' + (sh.length ? sh.length + ': ' + sh.slice(0, 4).join('; ') + (sh.length > 4 ? ' …' : '') : '-'));
}

// ---------- 2. positions from another step ----------
console.log('\nPositions from another step:');
const scrambled = () => { const c = C.solved(3); C.applyMoves(c, C.parseAlg(Array.from({ length: 25 }, () => pick('RLUDFB'.split('')) + pick(['', "'", '2'])).join(' '), 3)); return c; };
const fromCase = (id, n) => { const k = byId(id).g.flatMap((g) => g.c)[n]; return casePosition(k, '', ''); };
const solvedCube = () => C.solved(3);
let reasons = 0;
const expect = (label, setId, s, want) => {
  checks++; reasons++;
  // "past" is about the cube as entered: held another way, an almost solved cube can show a case of an earlier step (a solved
  // cross on another side and one open slot), and then the page names that case. So those cubes are entered the right way up.
  const r = FC.explain(byId(setId), hold(s, FC.CFG[setId].fam === 'roux' && setId !== 'SBLS' && want.kind !== 'solved', want.kind === 'past' || !!want.keep), SETS), got = [r.kind, r.missing || r.next || ''].join(' ');
  const okk = Object.entries(want).every(([key, v]) => (key === 'keep' ? true : key === 'others' ? v.every((id) => (r.others || []).some((o) => o.set.id === id)) : r[key] === v));
  if (!okk) fail(label + ': got ' + got + ' others ' + (r.others || []).map((o) => o.set.id).join(','));
  return okk;
};
let passed = 0;
for (let i = 0; i < 20; i++) {
  passed += expect('F2L page, scrambled cube', 'F2L', scrambled(), { kind: 'need', missing: 'cross' });
  passed += expect('OLL page, scrambled cube', 'OLL', scrambled(), { kind: 'need', missing: 'cross' });
  passed += expect('CMLL page, scrambled cube', 'CMLL', scrambled(), { kind: 'need' });
}
for (let n = 0; n < 41; n++) passed += expect('OLL page, F2L case ' + n, 'OLL', fromCase('F2L', n), { kind: 'need', missing: 'f2l', others: ['F2L'] });
for (let n = 0; n < 41; n++) passed += expect('PLL page, F2L case ' + n, 'PLL', fromCase('F2L', n), { kind: 'need', missing: 'f2l', others: ['F2L'] });
for (let n = 0; n < 57; n++) passed += expect('F2L page, OLL case ' + n, 'F2L', fromCase('OLL', n), { kind: 'past', next: 'OLL', others: ['OLL'] });
for (const id of ['Advanced-F2L', 'Expert-F2L']) { // a normal pair (no piece stuck) is not in these sets: the page sends the learner to F2L
  for (let n = 0; n < 41; n++) passed += expect(id + ' page, F2L case ' + n, id, fromCase('F2L', n), { kind: 'other', others: ['F2L'], keep: 1 }); // keep: entered with the cross at the bottom
  for (let n = 0; n < 57; n++) passed += expect(id + ' page, OLL case ' + n, id, fromCase('OLL', n), { kind: 'past', next: 'OLL', others: ['OLL'] });
  for (let n = 0; n < byId(id).g.flatMap((g) => g.c).length; n++) passed += expect('OLL page, ' + id + ' case ' + n, 'OLL', fromCase(id, n), { kind: 'need', others: [id] });
}
for (let n = 0; n < 57; n++) passed += expect('PLL page, OLL case ' + n, 'PLL', fromCase('OLL', n), { kind: 'need', others: ['OLL'] });
for (let n = 0; n < 21; n++) passed += expect('OLL page, PLL case ' + n, 'OLL', fromCase('PLL', n), { kind: 'past', next: 'PLL', others: ['PLL'] });
for (let n = 0; n < 21; n++) passed += expect('F2L page, PLL case ' + n, 'F2L', fromCase('PLL', n), { kind: 'past', next: 'OLL' });
const eoDone = (s) => V.LOCS.every((l, i) => !(l.d === 2 && (l.p[0] === 0) !== (l.p[2] === 0)) || s[i] === 'U');
for (let n = 0; n < 57; n++) passed += expect('COLL page, OLL case ' + n, 'COLL', fromCase('OLL', n), { kind: eoDone(letters(fromCase('OLL', n))) ? 'found' : 'need' });
for (let n = 0; n < 40; n++) passed += expect('ZBLL page, F2L case ' + n, 'ZBLL', fromCase('F2L', n % 41), { kind: 'need' });
for (let n = 0; n < 65; n++) passed += expect('CMLL page, SBLS case ' + n, 'CMLL', fromCase('SBLS', n), { kind: 'need', missing: 'sb', others: ['SBLS'] });
for (let n = 0; n < 42; n++) passed += expect('SBLS page, CMLL case ' + n, 'SBLS', fromCase('CMLL', n), { kind: 'past', next: 'CMLL', others: ['CMLL'] });
for (const id of supported.map((s) => s.id)) passed += expect(id + ' page, solved cube', id, C.solved(3), { kind: 'solved' });
console.log('  ' + passed + ' of ' + reasons + ' gave the expected reason');

// F2L with several open slots: one answer per slot whose two pieces form one of the 41 cases
let multi = 0, allSlots = 0, someSlots = 0, wrongSlot = 0;
for (let i = 0; i < 300; i++) {
  const c = C.solved(3), trig = []; for (const f of 'LBRF') for (const u of U) trig.push(f + ' ' + u + ' ' + f + "'", f + "' " + u + ' ' + f);
  C.applyMoves(c, C.parseAlg(Array.from({ length: 8 }, () => pick(trig) + ' ' + pick(U)).join(' '), 3));
  const s = letters(c), r = FC.match(byId('F2L'), s).filter((x) => !x.alt);
  const open = ['FR', 'BR', 'BL', 'FL'].filter((sl) => { const ref = letters(C.solved(3)); return FC.PIECES.some((q) => (q.home === sl || q.home === 'D' + sl.split('').sort().join('') || q.home === [...sl, 'D'].sort().join('')) && q.idx.some((j) => s[j] !== ref[j])); });
  if (!open.length) continue;
  multi++;
  // a slot gets an answer when both its pieces are on top or in that slot (the 41 cases); pieces stuck in another slot need a step first
  if (r.length === open.length) allSlots++; else if (r.length) someSlots++;
  checks++;
  if (r.length > open.length) { wrongSlot++; fail('F2L: more answers than open slots'); }
}
console.log('  F2L with several open slots: ' + multi + ' cubes, every open slot answered in ' + allSlots + ', some slots in ' + someSlots + ' (the others have a piece stuck in another slot), too many answers in ' + wrongSlot);

// ---------- 3. impossible cubes ----------
const twist = letters(C.solved(3)); { const q = FC.PIECES.find((p) => p.home === 'FRU'); const v = q.idx.map((i) => twist[i]); q.idx.forEach((i, j) => { twist[i] = v[(j + 1) % 3]; }); }
const flip = letters(C.solved(3)); { const q = FC.PIECES.find((p) => p.home === 'FU'); const v = q.idx.map((i) => flip[i]); q.idx.forEach((i, j) => { flip[i] = v[(j + 1) % 2]; }); }
const twice = letters(C.solved(3)); { const a = FC.PIECES.find((p) => p.home === 'FU'), b = FC.PIECES.find((p) => p.home === 'RU'); a.idx.forEach((i, j) => { twice[i] = twice[b.idx[j]]; }); }
for (const [name, s] of [['a twisted corner', twist], ['a flipped edge', flip], ['a piece twice', twice]]) {
  checks++;
  const bad = V.check(s) || (V.solve(s).error !== undefined);
  if (!bad) fail('impossible cube not caught: ' + name);
}
console.log('  impossible cubes (twisted corner, flipped edge, a piece twice): caught by the Solve tab check');

const hidden = SETS.filter((s) => !s.size && !s.puzzle && !FC.supported(s)).map((s) => s.id);
console.log('\n3x3 sets without the button: ' + hidden.join(', '));
console.log('found: the case is among the answers; first: among the answers shown first (the colour at the bottom as entered,\nor the side the cube is solved furthest on). Not first only when the recoloured test cube also fits with the entered bottom colour.');
// the /find-my-case/ page lists the sets the tool knows (tools/build.mjs): the same list as findcase.js
{ const m = /case 'findcase':[\s\S]*?const ids = (\[[^\]]*\])/.exec(require('fs').readFileSync(require('path').join(dir, 'tools/build.mjs'), 'utf8'));
  const listed = m ? JSON.parse(m[1].replace(/'/g, '"')) : [], known = Object.keys(FC.CFG);
  checks++; if (listed.slice().sort().join() !== known.slice().sort().join()) { fails++; console.log('PROBLEM the sets on the /find-my-case/ page (tools/build.mjs) differ from findcase.js: ' + listed.join(',') + ' vs ' + known.join(',')); } }
// app.js shows the "Find my case" button before findcase.js is fetched, from its own list (FIND_SETS): the same sets as findcase.js
{ const m = /const FIND_SETS = (\[[^\]]*\])/.exec(require('fs').readFileSync(require('path').join(dir, 'app.js'), 'utf8'));
  const listed = m ? JSON.parse(m[1].replace(/'/g, '"')) : [], known = Object.keys(FC.CFG);
  checks++; if (listed.slice().sort().join() !== known.slice().sort().join()) { fails++; console.log('PROBLEM FIND_SETS in app.js differs from findcase.js: ' + listed.join(',') + ' vs ' + known.join(',')); } }
console.log(supported.length + ' sets, ' + totalCases + ' cases, ' + checks + ' checks, ' + fails + ' problems');
process.exitCode = fails ? 1 : 0;
