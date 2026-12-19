// Solve analysis: replays a 3x3 solve (scramble + solution) and splits it into the CFOP stages
// (cross, four F2L pairs, OLL, PLL) by looking at the cube after every turn. Any colour may be on the bottom,
// and the solver may turn the whole cube (x y z) or use slice and wide turns. No dependencies but cube.js; also loads in Node.
(function (root) {
  'use strict';
  const C = root.Cube;
  const DIRS = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
  const dirOf = (v) => DIRS.findIndex((d) => d[0] === v[0] && d[1] === v[1] && d[2] === v[2]);
  const addv = (...vs) => vs.reduce((a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], [0, 0, 0]);
  const neg = (v) => [-v[0], -v[1], -v[2]];
  const crossv = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const ROT = /^[xyz]/;

  // The colour (home face letter) of every sticker, looked up by position and direction.
  function look(cubies) {
    const at = new Map();
    for (const c of cubies) at.set(c.pos.join(), c);
    return (pos, d) => {
      const c = at.get(pos.join());
      return c ? C.facelet([c], pos, d, 'full') : null;
    };
  }
  const sidesOf = (d) => [0, 1, 2, 3, 4, 5].filter((s) => s >> 1 !== d >> 1);

  // Everything about one cube state: per colour, is its cross done, which F2L slots, is the opposite side all one colour.
  function stateInfo(cubies) {
    const col = look(cubies), centre = (d) => col(DIRS[d], d), out = {};
    const solved = C.looksSolved(cubies);
    for (let b = 0; b < 6; b++) { // b: the direction the cross colour faces
      const colour = centre(b), sides = sidesOf(b);
      const cross = sides.every((s) => { const p = addv(DIRS[b], DIRS[s]); return col(p, b) === colour && col(p, s) === centre(s); });
      const slots = [];
      for (let i = 0; i < 4; i++) for (let j = i + 1; j < 4; j++) {
        const s1 = sides[i], s2 = sides[j];
        if (s1 >> 1 === s2 >> 1) continue; // opposite sides: no slot between them
        const cp = addv(DIRS[b], DIRS[s1], DIRS[s2]), ep = addv(DIRS[s1], DIRS[s2]);
        if (col(cp, b) === colour && col(cp, s1) === centre(s1) && col(cp, s2) === centre(s2) && col(ep, s1) === centre(s1) && col(ep, s2) === centre(s2)) slots.push(s1 + '' + s2);
      }
      const t = b ^ 1, top = centre(t); // the last layer faces the other way
      let oriented = true;
      for (const a of [-1, 0, 1]) for (const c of [-1, 0, 1]) {
        const s = sides.filter((x) => !(x & 1)), p = addv(DIRS[t], DIRS[s[0]].map((v) => v * a), DIRS[s[1]].map((v) => v * c));
        if (col(p, t) !== top) oriented = false;
      }
      out[colour] = { b, cross, slots, oriented };
    }
    return { by: out, solved };
  }

  // The last layer read in a fixed order, seen from one of its four sides. up: direction index of the last layer.
  function llStrings(cubies, up) {
    const col = look(cubies), U = DIRS[up], centre = (v) => col(v, dirOf(v)), top = centre(U), res = [];
    for (const f0 of sidesOf(up)) {
      const F = DIRS[f0], R = crossv(U, F), sideVec = [F, R, neg(F), neg(R)], sideCol = sideVec.map(centre);
      const at = (x, z) => addv(U, R.map((v) => v * x), F.map((v) => v * z));
      const tops = [], sides = [];
      for (const z of [-1, 0, 1]) for (const x of [-1, 0, 1]) if (x || z) tops.push(col(at(x, z), up) === top ? '1' : '0');
      const ring = [[[-1, 1], [0, 1], [1, 1]], [[1, 1], [1, 0], [1, -1]], [[1, -1], [0, -1], [-1, -1]], [[-1, -1], [-1, 0], [-1, 1]]];
      ring.forEach((three, k) => {
        for (const [x, z] of three) {
          const c = col(at(x, z), dirOf(sideVec[k]));
          sides.push(c);
        }
      });
      const oll = tops.join('') + sides.map((c) => (c === top ? '1' : '0')).join('');
      const pll = sides.map((c, i) => { const k = sideCol.indexOf(c); return k < 0 ? 'x' : String((k - Math.floor(i / 3) + 4) % 4); }).join('');
      res.push({ oll, pll });
    }
    return res;
  }
  const minOf = (list) => list.slice().sort()[0];
  const ollSig = (cubies, up) => minOf(llStrings(cubies, up).map((s) => s.oll));
  const pllSig = (cubies, up) => minOf(llStrings(cubies, up).map((s) => s.pll));

  // Tables of the site's own OLL and PLL cases: signature -> case. cases: [{ name, alg, ref }]
  let OLL = null, PLL = null;
  function setCases(oll, pll) {
    OLL = new Map(); PLL = new Map();
    const U = C.parseAlg('U')[0];
    for (const [list, table, sig] of [[oll, OLL, ollSig], [pll, PLL, pllSig]]) for (const k of list || []) {
      let st;
      try { st = C.startState(C.parseAlg(k.alg)); } catch (e) { continue; }
      for (let b = 0; b < 4; b++) { const s = sig(st, 2); if (!table.has(s)) table.set(s, k); C.applyMove(st, U); }
    }
  }

  // tokens: the solution as written, comments (after //) removed, (R U)2 unfolded. Returns [moves] or throws with the bad token.
  const TOKEN = /^(?:[RLUDFBMESrludfbxyz]|[RLUDFB]w)(?:2|'|2')?$/;
  function tokens(text) {
    let t = String(text || '').replace(/\/\/[^\n]*/g, ' ').replace(/[’`´]/g, "'").replace(/\[/g, '(').replace(/\]/g, ')');
    for (let i = 0; i < 6 && /\(/.test(t); i++) t = t.replace(/\(([^()]*)\)\s*(\d?)/g, (m, inner, n) => (' ' + inner + ' ').repeat(Math.min(+n || 1, 9)));
    const out = t.replace(/[(),;.]/g, ' ').split(/\s+/).filter(Boolean).map((x) => x.replace(/^([RLUDFBMESrludfbxyz]w?)'2$/, "$12'"));
    const bad = out.find((x) => !TOKEN.test(x));
    if (bad) { const e = new Error('bad'); e.token = bad; throw e; }
    return out;
  }

  const STAGES = ['Cross', 'Pair 1', 'Pair 2', 'Pair 3', 'Pair 4', 'OLL', 'PLL'];
  // scramble, solution: text. opts: { total: ms, at: [ms after the start, one per solution move] }
  function analyse(scramble, solution, opts) {
    opts = opts || {};
    const sTok = tokens(scramble), mTok = tokens(solution);
    if (!mTok.length) { const e = new Error('empty'); e.empty = true; throw e; }
    const cube = C.solved(3);
    C.applyMoves(cube, C.parseAlg(sTok.join(' ')));
    const start = C.clone(cube), moves = C.parseAlg(mTok.join(' '));
    const info = [stateInfo(cube)], states = [C.clone(cube)];
    for (const mv of moves) { C.applyMove(cube, mv); info.push(stateInfo(cube)); states.push(C.clone(cube)); }
    const n = moves.length, endSolved = info[n].solved;
    // the cross colour: the one whose cross is finished first (then: the one that gets furthest with F2L)
    const first = (test, from) => { for (let i = from || 0; i <= n; i++) if (test(info[i], i)) return i; return -1; };
    let colour = null, best = null;
    for (const c of 'UDFBRL') {
      const ic = first((x) => x.by[c].cross);
      if (ic < 0) continue;
      const f4 = first((x) => x.by[c].cross && x.by[c].slots.length === 4, ic), key = [ic, f4 < 0 ? 1e9 : f4];
      if (!best || key[0] < best[0] || (key[0] === best[0] && key[1] < best[1])) { best = key; colour = c; }
    }
    const idx = [];
    if (colour) {
      idx.push(best[0]);
      for (let k = 1; k <= 4; k++) idx.push(first((x) => x.by[colour].cross && x.by[colour].slots.length >= k, idx[k - 1]));
      if (idx[4] >= 0) idx.push(first((x) => x.by[colour].cross && x.by[colour].slots.length === 4 && x.by[colour].oriented, idx[4]));
      if (idx[5] >= 0 && idx[5] !== undefined) idx.push(first((x) => x.solved, idx[5]));
    }
    while (idx.length && idx[idx.length - 1] < 0) idx.pop();
    const turnsIn = (a, b) => mTok.slice(a, b).filter((t) => !ROT.test(t)).length, rotsIn = (a, b) => mTok.slice(a, b).filter((t) => ROT.test(t)).length;
    const at = opts.at && opts.at.length === n ? opts.at : null;
    const timeAt = (i) => (i <= 0 ? 0 : at[i - 1]);
    const stages = idx.map((end, k) => {
      const from = k ? idx[k - 1] : 0, st = { name: STAGES[k], from, to: end, turns: turnsIn(from, end), rots: rotsIn(from, end), moves: mTok.slice(from, end) };
      if (at) { st.ms = timeAt(end) - (k ? timeAt(from) : 0); st.tps = st.ms > 0 ? st.turns / (st.ms / 1000) : null; }
      return st;
    });
    // pair slots, OLL and PLL case names
    if (colour) stages.slice(1, 5).forEach((st) => { const was = info[st.from].by[colour].slots, now = info[st.to].by[colour].slots; st.slot = now.filter((x) => !was.includes(x)); });
    let ollCase = null, pllCase = null;
    if (idx.length > 5) {
      const s0 = states[idx[4]];
      const upNow = (state) => stateInfo(state).by[colour].b ^ 1;
      if (idx[5] === idx[4]) ollCase = { skip: true };
      else { const sig = ollSig(s0, upNow(s0)); ollCase = (OLL && OLL.get(sig)) || { unknown: true }; }
      if (idx.length > 6) {
        const s1 = states[idx[5]], sig = pllSig(s1, upNow(s1));
        if (/^(0{12}|1{12}|2{12}|3{12})$/.test(sig)) pllCase = { skip: true };
        else pllCase = (PLL && PLL.get(sig)) || { unknown: true };
      }
    }
    const turns = mTok.filter((t) => !ROT.test(t)).length, rots = n - turns;
    // pauses: only known when every move has a time
    let pauses = null;
    if (at) {
      pauses = { list: [] };
      for (let i = 1; i < n; i++) { const gap = at[i] - at[i - 1]; if (gap >= 1000) pauses.list.push({ i, ms: gap, stage: stages.findIndex((s) => i >= s.from && i < s.to) }); }
      pauses.total = pauses.list.reduce((a, p) => a + p.ms, 0);
    }
    const total = opts.total || (at ? at[n - 1] : null);
    // CFOP or not: no cross at all, or two or more pairs finished with the same turn as the cross (blocks built first, as in Roux)
    const cfop = !!colour && !(idx.length > 2 && idx[2] === idx[0]);
    return { colour, stages, ollCase, pllCase, endSolved, turns, rots, n, total, tps: total ? turns / (total / 1000) : null, pauses, cfop, start, moves, tokens: mTok, scramble: sTok };
  }

  // One or two sentences of advice: the stage that took the largest share (of the time when known, else of the turns).
  function advice(r) {
    if (!r.cfop || !r.endSolved || r.stages.length < 7) return [];
    const parts = { cross: r.stages[0], f2l: r.stages.slice(1, 5), oll: r.stages[5], pll: r.stages[6] };
    const timed = r.stages.every((s) => s.ms !== undefined);
    const v = (s) => (timed ? s.ms : s.turns), f2l = parts.f2l.reduce((a, s) => a + v(s), 0) / 4; // F2L counts per pair, so it compares with one stage
    const share = { cross: v(parts.cross), f2l, oll: v(parts.oll), pll: v(parts.pll) };
    const top = Object.keys(share).sort((a, b) => share[b] - share[a])[0];
    const out = [{
      cross: 'The cross took the largest share. Plan the whole cross during inspection, before your first turn.',
      f2l: 'The F2L pairs took the largest share. Look for the next pair while you put in the current one.',
      oll: 'OLL took the largest share. Learning more OLL cases turns it into one short algorithm.',
      pll: 'PLL took the largest share. Learning all PLL cases and doing them smoothly saves time here.',
    }[top]];
    if (parts.cross.turns > 10) out.push('Your cross used more than 10 turns. Most crosses can be done in 8 turns or fewer.');
    else if (r.pauses && r.pauses.list.length) out.push(r.pauses.list.length === 1 ? 'You stopped once for a second or more. Turning a little slower but without stopping is often faster.'
      : 'You stopped several times for a second or more. Turning a little slower but without stopping is often faster.');
    else if (r.ollCase && r.ollCase.unknown === undefined && !r.ollCase.skip && parts.oll.turns > 14) out.push('Your OLL used many turns: it may have been done in two steps.');
    return out.slice(0, 2);
  }

  const api = { analyse, advice, setCases, tokens, stateInfo, STAGES };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.SolveAnalysis = api;
})(typeof window !== 'undefined' ? window : globalThis);
