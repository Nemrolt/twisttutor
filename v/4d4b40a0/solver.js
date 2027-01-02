// Whole-cube solver that works the way the beginner course teaches: cross, corners, middle ring, then the top in four steps.
// A cube is an array of 54 face letters (R L U D F B), one per sticker, in the order of Solver.LOCS.
(function (root) {
  'use strict';
  const C = root.Cube || require('./cube.js');
  const DIRS = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
  const QPOS = [[1, 0, 0, 0, 0, -1, 0, 1, 0], [0, 0, 1, 0, 1, 0, -1, 0, 0], [0, -1, 0, 1, 0, 0, 0, 0, 1]]; // +90 degrees about x, y, z
  const mul = (m, v) => [m[0] * v[0] + m[1] * v[1] + m[2] * v[2], m[3] * v[0] + m[4] * v[1] + m[5] * v[2], m[6] * v[0] + m[7] * v[1] + m[8] * v[2]];
  const LOCS = [], IDX = new Map(), PIECES = []; // PIECES: sticker indices per position
  for (let x = -1; x <= 1; x++) for (let y = -1; y <= 1; y++) for (let z = -1; z <= 1; z++) {
    const own = [];
    DIRS.forEach((n, d) => {
      if (n[0] * x + n[1] * y + n[2] * z !== 1) return;
      IDX.set(x + ',' + y + ',' + z + '|' + d, LOCS.length);
      own.push(LOCS.length);
      LOCS.push({ p: [x, y, z], d });
    });
    if (own.length) PIECES.push({ p: [x, y, z], s: own });
  }
  const loc = (p, d) => IDX.get(p[0] + ',' + p[1] + ',' + p[2] + '|' + d);
  const SOLVED = LOCS.map(({ d }) => 'RLUDFB'[d]);
  const IDENT = LOCS.map((_, i) => i);

  // perm[i] = which old sticker ends up at place i
  function permOf(text) {
    let cur = IDENT.slice();
    for (const mv of C.parseAlg(text)) {
      const turns = ((mv.q % 4) + 4) % 4;
      for (let t = 0; t < turns; t++) {
        const next = cur.slice();
        LOCS.forEach(({ p, d }, i) => {
          if (!mv.layers.includes(p[mv.axis])) return;
          const p2 = mul(QPOS[mv.axis], p).map((v) => v + 0), n2 = mul(QPOS[mv.axis], DIRS[d]).map((v) => v + 0);
          next[loc(p2, DIRS.findIndex((n) => n[0] === n2[0] && n[1] === n2[1] && n[2] === n2[2]))] = cur[i];
        });
        cur = next;
      }
    }
    return cur;
  }
  const apply = (s, perm) => perm.map((j) => s[j]);
  const fromMoves = (text) => apply(SOLVED, permOf(text));

  // the same moves seen from another side: turn the cube like U, k times
  const TURN = { R: 'B', B: 'L', L: 'F', F: 'R' };
  function side(text, k) {
    let out = text;
    for (let i = 0; i < k; i++) out = out.replace(/[RBLF]/g, (f) => TURN[f]);
    return out;
  }
  const macro = (text) => ({ text, perm: permOf(text), u: /^U['2]?$/.test(text) });
  const TOP = ['U', "U'", 'U2'].map(macro);
  const around = (list) => [].concat(...[0, 1, 2, 3].map((k) => list.map((t) => macro(side(t, k)))));

  const at = (x, y, z) => PIECES.find((q) => q.p[0] === x && q.p[1] === y && q.p[2] === z);
  const done = (s, piece) => piece.s.every((i) => s[i] === SOLVED[i]);
  const CROSS = [at(0, -1, 1), at(1, -1, 0), at(0, -1, -1), at(-1, -1, 0)]; // front, right, back, left (the order C.solveCross wants)
  const CORNERS = [at(1, -1, 1), at(1, -1, -1), at(-1, -1, -1), at(-1, -1, 1)];
  const RING = [at(1, 0, 1), at(1, 0, -1), at(-1, 0, -1), at(-1, 0, 1)];
  const TOPC = [at(1, 1, 1), at(1, 1, -1), at(-1, 1, -1), at(-1, 1, 1)];
  const UP = PIECES.filter((q) => q.p[1] === 1).map((q) => loc(q.p, 2));
  const UPEDGES = PIECES.filter((q) => q.p[1] === 1 && q.s.length === 2).map((q) => loc(q.p, 2));
  const count = (s, list) => list.filter((q) => done(s, q)).length;
  const all = (s, list) => list.every((q) => done(s, q));

  // shortest chain of macros that reaches the goal (tries 1, then 2, ... up to max)
  function search(s, goal, macros, max) {
    if (goal(s)) return [];
    const path = [];
    const dfs = (st, depth, lastU) => {
      for (const m of macros) {
        if (m.u && lastU) continue;
        const t = apply(st, m.perm);
        if (depth === 1 ? goal(t) : dfs(t, depth - 1, m.u)) { path.unshift(m); return true; }
      }
      return false;
    };
    for (let depth = 1; depth <= max; depth++) if (dfs(s, depth, false)) return path;
    return null;
  }
  // "U U R" -> "U2 R"
  function tidy(text) {
    const out = [];
    for (const t of text.split(/\s+/).filter(Boolean)) {
      const f = t[0], q = t[1] === '2' ? 2 : t[1] === "'" ? 3 : 1, last = out[out.length - 1];
      if (last && last.f === f) { last.q = (last.q + q) % 4; if (!last.q) out.pop(); } else out.push({ f, q });
    }
    return out.map((m) => m.f + ['', '', '2', "'"][m.q]).join(' ');
  }

  // '' when the stickers can belong to a real cube, otherwise { type, faces }
  function check(s) {
    const seen = new Set();
    for (const q of PIECES) {
      if (q.s.length === 1) continue;
      const faces = q.s.map((i) => s[i]);
      if (faces.some((f) => !f)) return { type: 'empty' };
      const key = faces.slice().sort().join('');
      const bad = faces.some((f, i) => faces.some((g, j) => i !== j && (f === g || 'RLUDFB'.indexOf(f) >> 1 === 'RLUDFB'.indexOf(g) >> 1)));
      if (bad) return { type: 'piece', faces: key, p: q.p };
      if (seen.has(key)) return { type: 'twice', faces: key, p: q.p };
      seen.add(key);
    }
    return '';
  }

  const STEPS = [
    ['Step 2 · The white cross', 'Bring the four white edges to the bottom, each next to its matching centre.'],
    ['Step 3 · The white corners', 'Put each white corner above its spot, then drop it in.'],
    ['Step 4 · The middle ring', 'Slot the four middle edges in from the top.'],
    ['Step 5 · The yellow cross', 'Turn the yellow edges face up: F, the right-hand trigger, F back.'],
    ['Step 6 · The yellow face', 'Turn the yellow corners face up with the Sune sequence.'],
    ['Step 7 · Corners into place', 'Move the top corners to their spots.'],
    ['Step 8 · Last edges', 'Cycle the last edges — solved.'],
  ];
  let M = null;
  function solve(start) {
    if (!M) {
      M = {
        corners: TOP.concat(around(["R U R'", "F' U' F", "R U2 R' U' R U R'"])),
        ring: TOP.concat(around(["U R U' R' U' F' U F", "U' L' U L U F U' F'"])),
        cross: TOP.concat(["F R U R' U' F'", "F U R U' R' F'"].map(macro)),
        face: TOP.concat([macro("R U R' U R U2 R'")]),
        place: TOP.concat([macro("R' F R' B2 R F' R' B2 R2")]),
        edges: TOP.concat(["R U' R U R U R U' R' U' R2", "R2 U R U R' U' R' U' R' U R'"].map(macro)),
      };
    }
    let s = start.slice();
    const steps = [];
    const add = (i, text) => { const m = tidy(text); steps.push({ name: STEPS[i][0], how: STEPS[i][1], moves: m }); s = apply(s, permOf(m)); };
    const run = (i, goals, macros, max) => {
      let text = '', t = s;
      for (const goal of goals) {
        const path = search(t, goal, macros, max);
        if (!path) return false;
        for (const m of path) { text += ' ' + m.text; t = apply(t, m.perm); }
      }
      add(i, text);
      return true;
    };
    // cross: the shortest way, found by the cross solver
    const placements = CROSS.map((home) => {
      const want = home.s.map((i) => SOLVED[i]).sort().join('');
      const q = PIECES.find((x) => x.s.length === 2 && x.s.map((i) => s[i]).sort().join('') === want);
      return { pos: q.p, d: LOCS[q.s.find((i) => s[i] === 'D')].d };
    });
    const cross = C.solveCross(placements);
    if (cross === null) return { error: 0 };
    add(0, cross);
    const more = (list, also) => [1, 2, 3, 4].map((n) => (t) => all(t, CROSS) && also(t) && count(t, list) >= n);
    if (!run(1, more(CORNERS, () => true), M.corners, 5)) return { error: 1 };
    if (!run(2, more(RING, (t) => all(t, CORNERS)), M.ring, 5)) return { error: 2 };
    if (!run(3, [(t) => UPEDGES.every((i) => t[i] === 'U')], M.cross, 7)) return { error: 3 };
    if (!run(4, [(t) => UP.every((i) => t[i] === 'U')], M.face, 9)) return { error: 4 };
    if (!run(5, [(t) => all(t, TOPC)], M.place, 7)) return { error: 5 };
    if (!run(6, [(t) => t.every((f, i) => f === SOLVED[i])], M.edges, 7)) return { error: 6 };
    return { steps: steps.filter((x) => x.moves) };
  }

  const api = { LOCS, SOLVED, loc, fromMoves, apply, permOf, check, solve };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.Solver = api;
})(typeof window !== 'undefined' ? window : globalThis);
