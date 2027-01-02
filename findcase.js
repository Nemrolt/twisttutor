// Find my case: which case of a 3x3 algorithm set an entered cube shows.
// A cube is 54 face letters in the order of Solver.LOCS (as the colour entry and the camera scan give it), centres in their places.
// For each set we compare only the stickers that matter for its step. Each piece of the cube is, by its colours, one of:
//   'f' it must be exactly where and how the case has it, 't' only the direction of its top (or bottom) colour counts,
//   '.' it does not matter. Both the case and the entered cube are turned into one string by these rules; equal strings = a match.
// The entered cube may be held any way round (any colour at the bottom, any side in front), the top may be turned before the
// algorithm (and after it), and for the Roux sets the middle slice may be turned. Mirror cases stay apart, as the sets have them.
// Loadable in the browser (window.FindCase) and from Node for the tests.
(function (root) {
  'use strict';
  const C = root.Cube || require('./cube.js');
  const V = root.Solver || require('./solver.js');
  const N = V.LOCS.length;
  const SOLVED = V.SOLVED;
  const DIR = { R: [1, 0, 0], L: [-1, 0, 0], U: [0, 1, 0], D: [0, -1, 0], F: [0, 0, 1], B: [0, 0, -1] };
  const CENTRE = {}; for (const f of 'RLUDFB') CENTRE[f] = V.loc(DIR[f], 'RLUDFB'.indexOf(f));
  // the pieces: their sticker places, and the piece that belongs there (its colours, sorted: 'FRU', 'DF', 'U')
  const PIECES = [];
  { const at = new Map(); V.LOCS.forEach((l, i) => { const k = l.p.join(); if (!at.has(k)) { at.set(k, { p: l.p, idx: [] }); PIECES.push(at.get(k)); } at.get(k).idx.push(i); });
    for (const q of PIECES) q.home = q.idx.map((i) => SOLVED[i]).sort().join(''); }
  const BYHOME = new Map(PIECES.map((q) => [q.home, q]));
  const perm = (text) => V.permOf(text);
  const ROTS = [];
  for (const a of ['', 'x', 'x2', "x'", 'z', "z'"]) for (const b of ['', 'y', 'y2', "y'"]) ROTS.push(perm((a + ' ' + b).trim()));
  const UP = ['', 'U', 'U2', "U'"].map(perm), MID = ['', 'M', 'M2', "M'"].map(perm);
  const apply = (s, p) => p.map((j) => s[j]);
  const relabel = (s) => { const m = {}; for (const f of 'RLUDFB') m[s[CENTRE[f]]] = f; return s.map((x) => m[x]); };
  const lettersOf = (cubies) => V.LOCS.map(({ p, d }) => C.facelet(cubies, p, d, 'full'));

  // ---------- which pieces matter ----------
  const kind = (h) => (h.length === 1 ? 'ctr' : h.length === 3 ? (h.includes('U') ? 'llc' : 'dc') : h.includes('U') ? 'lle' : h.includes('D') ? 'cross' : 'mid');
  const slotOf = (h) => (kind(h) === 'dc' ? h.replace('D', '') : kind(h) === 'mid' ? h : null); // 'FR' for the corner DFR and the edge FR
  const LEFT = ['DL', 'FL', 'BL', 'DFL', 'BDL', 'L'], RIGHT = ['DR', 'FR', 'BR', 'DFR', 'BDR', 'R']; // the two Roux blocks
  const spec = (name, fn) => { const m = {}; for (const q of PIECES) m[q.home] = fn(q.home, kind(q.home)); return { name, m }; };
  const SPECS = {
    all: spec('all', () => 'f'),
    oll: spec('oll', (h, k) => (k === 'llc' || k === 'lle' ? 't' : 'f')), // the first two layers solved, the top: only where its colour faces
    eoll: spec('eoll', (h, k) => (k === 'lle' ? 't' : k === 'llc' ? '.' : 'f')), // edges: only which way they face; corners do not matter
    cll: spec('cll', (h, k) => (k === 'lle' ? 't' : 'f')), // corners exactly, edges: only which way they face
    els: spec('els', (h, k) => (h === 'DFR' || k === 'llc' ? '.' : k === 'lle' ? 't' : 'f')), // the slot corner comes in the next step
    tsle: spec('tsle', (h, k) => (h === 'DFR' || k === 'llc' || k === 'lle' ? 't' : 'f')), // ZZ-CT: the five corners only by their twist
    cmll: spec('cmll', (h, k) => (LEFT.includes(h) || RIGHT.includes(h) || k === 'llc' ? 'f' : '.')),
    cmllo: spec('cmllo', (h, k) => (LEFT.includes(h) || RIGHT.includes(h) ? 'f' : k === 'llc' ? 't' : '.')),
    sbls: spec('sbls', (h) => (LEFT.includes(h) || RIGHT.includes(h) ? 'f' : '.')),
  };
  const F2LSPEC = {};
  const f2lSpec = (slots) => { const key = slots.slice().sort().join('+'); return F2LSPEC[key] || (F2LSPEC[key] = spec('f2l:' + key, (h, k) => (k === 'ctr' || k === 'cross' || (slotOf(h) && slots.includes(slotOf(h))) ? 'f' : '.'))); };
  function view(s, sp) {
    let out = '';
    for (const q of PIECES) {
      const t = q.idx.map((i) => s[i]), m = sp.m[t.slice().sort().join('')];
      if (m === 'f') out += t.join('');
      else if (m === 't') for (const x of t) out += x === 'U' || x === 'D' ? 'u' : 'x';
      else out += '..'.slice(0, t.length) + (t.length === 3 ? '.' : '');
      out += '|';
    }
    return out;
  }

  // ---------- the sets ----------
  // fam: which steps the cube is measured in; need: the step that must be done before this set; past: the step this set finishes;
  // next: where to go when the cube is already past this set. Sets that are not here have no Find button.
  const g = (re, a, b) => (k, grp) => (re.test(grp) ? a : b);
  const CFG = {
    'F2L': { fam: 'cfop', need: 'cross', past: 'f2l', next: 'OLL', slot: true },
    // slot 'pair': only the cross and the two pieces of the case's pair count (the pair is the first slot named in the case's mask).
    // The piece that is stuck tells which other slot is open; what else is in the other slots does not matter, the algorithm leaves it alone.
    'Advanced-F2L': { fam: 'cfop', need: 'cross', past: 'f2l', next: 'OLL', slot: 'pair' },
    'Expert-F2L': { fam: 'cfop', need: 'cross', past: 'f2l', next: 'OLL', slot: 'pair' },
    'OLL': { fam: 'cfop', sp: 'oll', need: 'f2l', past: 'oll', next: 'PLL' },
    'OH-OLL': { fam: 'cfop', sp: 'oll', need: 'f2l', past: 'oll', next: 'OH-PLL' },
    '2-Look-OLL': { fam: 'cfop', sp: g(/edges/i, 'eoll', 'oll'), need: 'f2l', past: 'oll', next: '2-Look-PLL' },
    'OCLL': { fam: 'cfop', sp: 'oll', need: 'eo', past: 'oll', next: 'PLL' },
    'PLL': { fam: 'cfop', sp: 'all', need: 'oll', past: 'solved' },
    'OH-PLL': { fam: 'cfop', sp: 'all', need: 'oll', past: 'solved' },
    '2-Look-PLL': { fam: 'cfop', sp: g(/^Corners/, 'cll', 'all'), need: 'oll', past: 'solved' },
    'Winter-Variation': { fam: 'cfop', sp: 'oll', need: 'f2l1', past: 'f2l', next: 'PLL' },
    'Summer-Variation': { fam: 'cfop', sp: 'oll', need: 'f2l1', past: 'f2l', next: 'PLL' },
    'VLS': { fam: 'cfop', sp: 'oll', need: 'f2l1', past: 'f2l', next: 'PLL' },
    'VHLS': { fam: 'cfop', sp: 'eoll', need: 'f2l1', past: 'f2l', next: 'OCLL' },
    'ZBLS': { fam: 'cfop', sp: 'eoll', need: 'f2l1', past: 'f2l', next: 'ZBLL' },
    'CLS': { fam: 'cfop', sp: 'oll', need: 'f2l1', past: 'f2l', next: 'PLL' },
    'ELS': { fam: 'cfop', sp: 'els', need: 'f2l1', past: 'f2l', next: 'CLS' },
    'TSLE': { fam: 'cfop', sp: 'tsle', need: 'f2l1', past: 'f2l', next: 'TTLL' },
    'TTLL': { fam: 'cfop', sp: 'all', need: 'f2l1', past: 'solved' },
    'COLL': { fam: 'cfop', sp: 'cll', need: 'eo', past: 'coll', next: '2-Look-PLL' },
    'COLL-OH': { fam: 'cfop', sp: 'cll', need: 'eo', past: 'coll', next: '2-Look-PLL' },
    'OLLCP': { fam: 'cfop', sp: 'cll', need: 'f2l', past: 'coll', next: '2-Look-PLL' },
    'ZBLL': { fam: 'cfop', sp: 'all', need: 'eo', past: 'solved' },
    '2GLL': { fam: 'cfop', sp: 'all', need: 'eo', past: 'solved' },
    'ELL': { fam: 'cfop', sp: 'all', need: 'coll', past: 'solved' },
    'OELLCP': { fam: 'cfop', sp: 'all', need: 'coll', past: 'solved' },
    'CMLL': { fam: 'roux', sp: 'cmll', need: 'sb', past: 'cmll', next: 'LSE' },
    'CMLL-OH': { fam: 'roux', sp: 'cmll', need: 'sb', past: 'cmll', next: 'LSE' },
    '2-Look-CMLL': { fam: 'roux', sp: g(/^Orient/, 'cmllo', 'cmll'), need: 'sb', past: 'cmll', next: 'LSE' },
    'SBLS': { fam: 'roux', sp: 'sbls', need: 'fb', past: 'sb', next: 'CMLL' },
  };
  // Left out on purpose (no Find button): Patterns (no case to find), Cross (one edge at a time: the cross solver does this better),
  // LSE and EOLR (cases told apart by the middle slice and the centres, which this matcher does not follow), Mehta 6CO (its seven
  // cases do not cover the positions the step leaves), the course case lists, and every set of another puzzle.
  const STAGES = { cfop: ['none', 'cross', 'f2l1', 'f2l', 'eo', 'oll', 'coll', 'solved'], roux: ['none', 'fb', 'sb', 'cmll', 'solved'] };

  const cache = new Map();
  function index(set) { // per rule: the strings of all cases, each with every turn of the top after the algorithm
    if (cache.has(set)) return cache.get(set);
    const cfg = CFG[set.id], groups = new Map();
    for (const grp of set.g) for (const k of grp.c) {
      if (!k.a || !k.a[0] || k.fwd) continue;
      let base;
      try { base = C.parseAlg(k.a[0].m, 3); } catch (e) { continue; }
      if (k.pre) base.pre = C.parseAlg(k.pre, 3);
      const starts = [];
      for (const post of k.pre ? [''] : ['', "U'", 'U2', 'U']) {
        const mv = base.concat(post ? C.parseAlg(post, 3) : []);
        if (k.pre) mv.pre = base.pre;
        starts.push(lettersOf(C.startState(mv, 3)));
      }
      let sp;
      if (cfg.slot === 'pair') { const m = /kD(FR|FL|BL|BR)/.exec(k.mask || ''); sp = f2lSpec([m ? m[1] : 'FR']); }
      else if (cfg.slot) { // F2L: the cross and the pieces of the slot the case is about; the other slots and the top do not matter
        const s0 = starts[0], slots = [];
        for (const q of PIECES) { const sl = slotOf(q.home); if (sl && !slots.includes(sl) && !BYHOME.get(q.home).idx.every((i) => s0[i] === SOLVED[i])) slots.push(sl); }
        sp = f2lSpec(slots.length ? slots : ['FR']);
      } else sp = SPECS[typeof cfg.sp === 'function' ? cfg.sp(k, grp.n) : cfg.sp];
      if (!groups.has(sp.name)) groups.set(sp.name, { sp, table: new Map() });
      const G = groups.get(sp.name), seen = new Set();
      for (const s of starts) {
        const v = view(s, sp);
        if (seen.has(v)) continue;
        seen.add(v);
        if (!G.table.has(v)) G.table.set(v, []);
        G.table.get(v).push({ k, g: grp.n });
      }
    }
    const out = [...groups.values()];
    cache.set(set, out);
    return out;
  }

  // every way to hold the entered cube: [letters as held, how: { rot, mid, top, front, left, bottom }]
  function holds(s, roux) {
    const out = [];
    ROTS.forEach((r, ri) => {
      const turned = apply(s, r);
      // Roux: the middle slice may be turned, so its centres do not tell which colour is at the bottom; each of the four colours of
      // the slice is tried as the bottom colour (the pieces stay where they are, only the names of the colours change)
      for (let m = 0; m < (roux ? 4 : 1); m++) {
        const t = m ? apply(turned, MID[m]) : turned, names = {};
        for (const f of 'RLUDFB') names[t[CENTRE[f]]] = f;
        const l = turned.map((x) => names[x]);
        // which entered colour plays the part of each side
        const col = {}; for (const f of 'RLUDFB') col[f] = t[CENTRE[f]];
        out.push([l, { rot: ri, mid: m, top: col.U, front: col.F, left: col.L, bottom: col.D }]);
      }
    });
    return out;
  }

  // the cases of one set that fit the entered cube; each with how to hold it and the turn of the top before the algorithm
  function match(set, s) {
    const cfg = CFG[set.id];
    if (!cfg || !valid(s)) return [];
    const groups = index(set), found = new Map();
    for (const [l, how] of holds(s, cfg.fam === 'roux')) for (let b = 0; b < 4; b++) {
      const t = b ? apply(l, UP[b]) : l;
      for (const G of groups) {
        const hit = G.table.get(view(t, G.sp));
        if (!hit) continue;
        for (const h of hit) {
          // F2L: one answer per slot (the cube is held as the case's picture shows it); other sets: one answer per case
          const key = h.k.n + '|' + h.g + (cfg.slot ? '|' + how.front + how.bottom : '');
          const r = { k: h.k, g: h.g, top: how.top, front: how.front, left: how.left, bottom: how.bottom, turn: ['', 'U', 'U2', "U'"][b], roux: cfg.fam === 'roux' };
          Object.defineProperty(r, 'held', { value: l }); // the cube as held for this answer (for explain)
          const old = found.get(key);
          if (!old || rank(r) < rank(old)) found.set(key, r);
        }
      }
    }
    const all = [...found.values()].sort((a, b) => rank(a) - rank(b));
    if (!all.length) return all;
    // An almost solved cube can look like a case with more than one colour at the bottom. The first answers are those with the
    // colour that was at the bottom when the cube was entered; when that colour gives none, the colour the cube is solved furthest
    // on. Answers with other bottom colours stay in the list, marked alt (the page shows them only when asked).
    const score = {}, hs = holds(s, cfg.fam === 'roux');
    for (const r of all) if (score[r.bottom] === undefined) score[r.bottom] = Math.max(...hs.filter(([, h]) => h.bottom === r.bottom).map(([l]) => LOWER.filter((q) => solvedPiece(l, q.home)).length));
    const first = score.D !== undefined ? 'D' : Object.keys(score).reduce((a, b) => (score[b] > score[a] ? b : a));
    for (const r of all) r.alt = r.bottom !== first;
    return all.sort((a, b) => a.alt - b.alt || rank(a) - rank(b));
  }
  // the nicest way to hold: the colour that is at the bottom when the cube is entered (white on a yellow-top scheme) stays at the
  // bottom; then no turn of the top; then the colour that faces you when entered stays in front
  const rank = (r) => (r.bottom === 'D' ? 0 : 100) + (r.turn === '' ? 0 : r.turn === 'U2' ? 20 : 10) + (r.front === 'F' ? 0 : 1) + (r.roux && r.left === 'L' ? 0 : r.roux ? 2 : 0);

  const valid = (s) => Array.isArray(s) && s.length === N && s.every((x) => typeof x === 'string' && 'RLUDFB'.includes(x)) && new Set('RLUDFB'.split('').map((f) => s[CENTRE[f]])).size === 6;
  const solvedPiece = (s, h) => BYHOME.get(h).idx.every((i) => s[i] === SOLVED[i]);
  const CROSS = ['DF', 'DR', 'BD', 'DL'], SLOTS = [['DFR', 'FR'], ['BDR', 'BR'], ['BDL', 'BL'], ['DFL', 'FL']];
  const LOWER = PIECES.filter((q) => ['cross', 'dc', 'mid'].includes(kind(q.home)));
  const LLE = PIECES.filter((q) => kind(q.home) === 'lle'), LLC = PIECES.filter((q) => kind(q.home) === 'llc');
  const topIdx = V.LOCS.map((l, i) => i).filter((i) => V.LOCS[i].d === 2);
  // how far the cube is, in the steps of the method: the best over every way to hold it
  function stage(s, fam) {
    if (!valid(s)) return -1;
    let best = 0;
    for (const [l] of holds(s, fam === 'roux')) { const st = stageHeld(l, fam); if (st > best) best = st; }
    return best;
  }
  function stageHeld(l, fam) { // how far the cube is, held this way
    let st;
    if (fam === 'roux') {
      const left = LEFT.every((h) => solvedPiece(l, h)), right = RIGHT.every((h) => solvedPiece(l, h));
      st = left ? 1 : 0;
      if (left && right) { st = 2; if ([0, 1, 2, 3].some((b) => { const t = b ? apply(l, UP[b]) : l; return LLC.every((q) => solvedPiece(t, q.home)); })) st = 3; }
      if (l.every((x, i) => x === SOLVED[i])) st = 4;
    } else {
      if (!CROSS.every((h) => solvedPiece(l, h))) st = 0;
      else {
        const n = SLOTS.filter((p) => p.every((h) => solvedPiece(l, h))).length;
        st = n < 3 ? 1 : n === 3 ? 2 : 3;
        if (st === 3 && LLE.every((q) => q.idx.some((i) => V.LOCS[i].d === 2 && l[i] === 'U'))) st = 4;
        if (st === 4 && topIdx.every((i) => l[i] === 'U')) st = 5;
        if (st === 5 && [0, 1, 2, 3].some((b) => { const t = b ? apply(l, UP[b]) : l; return LLC.every((q) => solvedPiece(t, q.home)); })) st = 6;
        if (l.every((x, i) => x === SOLVED[i])) st = 7;
      }
    }
    return st;
  }
  // F2L: how many slots are still open with this colour at the bottom (to say when a pair has no case because a piece is stuck)
  const openSlots = (s, bottom) => (valid(s) ? Math.min(...holds(s, false).filter(([, h]) => h.bottom === bottom).map(([l]) => SLOTS.filter((p) => !p.every((h) => solvedPiece(l, h))).length)) : 0);
  const isSolved = (s) => valid(s) && holds(s, false).some(([l]) => [0, 1, 2, 3].some((b) => (b ? apply(l, UP[b]) : l).every((x, i) => x === SOLVED[i])));

  // The whole answer for one set: { kind, results, stage, missing, next, others }
  //   found: results lists the cases; solved: nothing to do; need: an earlier step is not done (missing names the step the cube
  //   needs next); past: the cube is already past this set (next: the set to go on with); other / none: no case fits.
  //   others: [{ set, results }] the other supported sets with a case that fits.
  function explain(set, s, allSets) {
    const cfg = CFG[set.id];
    if (!cfg) return { kind: 'unsupported' };
    if (!valid(s)) return { kind: 'invalid' };
    if (isSolved(s)) return { kind: 'solved' };
    const names = STAGES[cfg.fam], st = stage(s, cfg.fam), needAt = names.indexOf(cfg.need), pastAt = names.indexOf(cfg.past);
    // A cube that is past this step held some way (an almost solved cube has a solved cross on several sides) is still a case of
    // this set when a case fits held the way it was entered (the same colour at the bottom: a few corner cases look solved held
    // another way), or held a way in which it is past the step too (some sets have cases with the slot already solved).
    // Answers that need another bottom colour while the cube is not that far held that way don't count.
    let results = st >= pastAt ? match(set, s).filter((r) => r.bottom === 'D' || stageHeld(r.held, cfg.fam) >= pastAt) : match(set, s);
    // Advanced and Expert F2L: a cube with one normal pair left can look like a stuck piece when another colour is taken as the bottom
    // (that cross is whole too). An answer counts when it keeps the bottom colour the cube was entered with, or when no other way to hold the cube has more pairs in.
    if (cfg.slot === 'pair' && results.length) {
      results = results.filter((r) => r.bottom === 'D' || stageHeld(r.held, cfg.fam) >= st);
      if (results.length && results.every((r) => r.alt)) for (const r of results) r.alt = false;
    }
    if (results.length) return { kind: 'found', results };
    const others = [];
    for (const o of allSets || []) {
      if (o === set || !CFG[o.id]) continue;
      const r = match(o, s);
      if (r.length) others.push({ set: o, results: r });
    }
    if (st < needAt) return { kind: 'need', stage: names[st], need: cfg.need, missing: names[st + 1], others, fam: cfg.fam };
    if (st >= pastAt) return { kind: 'past', stage: names[st], next: cfg.next || null, others, fam: cfg.fam };
    return { kind: others.length ? 'other' : 'none', stage: names[st], need: cfg.need, others, fam: cfg.fam };
  }

  const api = { supported: (set) => !!(set && CFG[set.id]), match, explain, stage, openSlots, valid, isSolved, lettersOf, CFG, STAGES, _view: view, _index: index, _holds: holds, PIECES, SPECS, ROTS, UP, MID, relabel, apply };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.FindCase = api;
})(typeof window !== 'undefined' ? window : globalThis);
