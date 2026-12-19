// "Solve my puzzle" for the Megaminx.
// The puzzle is solved the way the Megaminx course teaches it: the bottom face first, then upwards ring by ring,
// and the last (top) face with the course's own algorithms. The picture is the sticker model from puzzles.js.
(function (root) {
  'use strict';
  const FACES = ['U', 'F', 'R', 'L', 'BR', 'BL', 'D', 'DL', 'DBR', 'DBL', 'DB', 'Bo'];
  const TEXT = (f, k) => FACES[f] + ['', '2', "'2", "'"][k - 1]; // k fifths of a turn clockwise
  let CORE = null;

  function core() {
    if (CORE) return CORE;
    const Z = root.Puzzles, T = Z._test, base = T.MODEL.Megaminx(), n = base.st.length;
    const key = (c) => c.map((v) => Math.round(v * 200)).join();
    const home = base.st.map((s) => T.mid(s.p)), where = new Map(home.map((h, i) => [key(h), i]));
    const colours = [], faceOf = base.st.map((s) => { let i = colours.indexOf(s.c); if (i < 0) { i = colours.length; colours.push(s.c); } return i; }); // colour index = face (in sticker order)
    const nameFace = FACES.map((f) => Math.floor(base.st.findIndex((s, i) => i % 11 === 0 && T.dot(home[i], base.normals[base.names[f]]) > 1) / 11)); // FACES index -> sticker face
    const faceName = []; nameFace.forEach((sf, i) => { faceName[sf] = i; });
    const stFace = (i) => faceName[Math.floor(i / 11)]; // FACES index of the face a sticker slot is on
    // one turn of each face as a map of sticker slots: the sticker at i goes to perm[i]
    const perm = [];
    FACES.forEach((f, fi) => {
      const m = T.MODEL.Megaminx(); Z.applyMove(m, m.read(f));
      const p1 = m.st.map((s) => where.get(key(T.mid(s.p))));
      let p = p1;
      for (let k = 1; k <= 4; k++) { perm[fi * 4 + k - 1] = Uint8Array.from(p); p = p.map((x) => p1[x]); }
    });
    // stickers that sit on the same piece
    const d2 = (a, b) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2;
    const kind = (i) => (i % 11 === 0 ? 0 : (i % 11) % 2 ? 3 : 2); // 0 centre, 3 corner sticker, 2 edge sticker
    const loc = new Array(n).fill(-1), locs = []; // locs: lists of sticker slots; edges first, then corners
    for (const want of [2, 3]) for (let i = 0; i < n; i++) {
      if (kind(i) !== want || loc[i] >= 0) continue;
      const share = (j) => base.st[i].p.some((a) => base.st[j].p.some((b) => d2(a, b) < 1e-9)); // stickers of one piece meet at a point on the rim
      const near = [...home.keys()].filter((j) => kind(j) === want && Math.floor(j / 11) !== Math.floor(i / 11) && share(j));
      if (near.length !== want - 1) throw new Error('piece ' + i);
      let g = [i, ...near];
      if (want === 3) { // clockwise as seen from outside
        const o = g.map((s) => home[s]).reduce((a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]]);
        const u = [1, 2].map((x) => home[g[x]].map((v, q) => v - home[g[0]][q]));
        const cr = [u[0][1] * u[1][2] - u[0][2] * u[1][1], u[0][2] * u[1][0] - u[0][0] * u[1][2], u[0][0] * u[1][1] - u[0][1] * u[1][0]];
        if (T.dot(cr, o) > 0) g = [g[0], g[2], g[1]];
      }
      g.forEach((s) => { loc[s] = locs.length; });
      locs.push(g);
    }
    const NE = 30, NP = 50;
    const prim = locs.map((g) => g[0]); // a piece is followed by its first sticker: the slot of that sticker says where the piece is and how it is turned
    const locMask = locs.map((g) => g.reduce((m, s) => m | (1 << stFace(s)), 0));
    const slotMask = loc.map((l) => (l < 0 ? 0 : locMask[l]));
    const adj = FACES.map((_, a) => FACES.map((_, b) => a !== b && locMask.some((m, l) => l < NE && m === ((1 << a) | (1 << b)))));
    const pieceOf = (mask) => locMask.indexOf(mask);
    // the 60 ways of turning the whole puzzle, as maps of faces (FACES index -> FACES index)
    const N = FACES.map((f) => base.normals[base.names[f]]);
    const rots = [];
    for (let a = 0; a < 12; a++) {
      // the rotation taking U to face a and F to a chosen neighbour of a
      for (const c of FACES.map((_, i) => i).filter((i) => adj[a][i])) {
        const e1 = N[0], e2 = N[1], f1 = N[a], f2 = N[c];
        const cross = (x, y) => [x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]];
        const e3 = cross(e1, e2), f3 = cross(f1, f2);
        // v = p e1 + q e2 + r e3  ->  p f1 + q f2 + r f3 ; solve with the dual basis
        const det = T.dot(e1, cross(e2, e3)), du = [cross(e2, e3), cross(e3, e1), cross(e1, e2)].map((v) => v.map((x) => x / det));
        const map = N.map((v) => { const co = du.map((d) => T.dot(d, v)); const w = [0, 1, 2].map((q) => co[0] * f1[q] + co[1] * f2[q] + co[2] * f3[q]); return N.findIndex((x) => T.dot(x, w) > 0.99); });
        if (map.every((x) => x >= 0)) rots.push(map);
      }
    }
    return (CORE = { n, NE, NP, perm, loc, locs, prim, locMask, slotMask, adj, pieceOf, stFace, colours, faceOf, faceName, nameFace, rots, FACES, TEXT, kind });
  }

  // Ways of putting one piece from the top layer into a slot below it that change nothing else outside the top layer.
  // Found by a computer search (scratch script megalib.js) and checked by the tests; turned to every side of the puzzle they cover every slot.
  const INSERTS = ["F'2 U2 F U F' U2 F2","R2 U'2 R' U' R U'2 R'2","F'2 U'2 F U' F' U'2 F2","F' U F R' F R F'","F R' F' R F' U' F","R2 U2 R' U R U2 R'2","F' U2 F U'2 R U R'","U F R' F' R F' U' F","F U F' R F U' F' R'","R U'2 R' U2 F' U' F","F'2 U2 F2 U2 F'2 U F2","U'2 R U R' U'2 R U R'","U R U' R' U2 R U' R'","U' R U R' U'2 R U R'","U2 R U' R' U2 R U' R'","F'2 U'2 F2 U F'2 U F2","F R' F' R U' R U R'","R U'2 R' U R U R'","R U' R' U2 R U' R'","R U R' U'2 R U R'","F' U2 F U' F' U' F","U F'2 U'2 F2 U F'2 U F2","U' R U' R' U2 R U' R'","F'2 U' F2 U'2 F'2 U'2 F2","U R U R' U'2 R U R'","R' F'2 U F2 U'2 F'2 U' F2 R","R' F' R F U2 F' R' F R","R' F'2 U F2 U2 F'2 U' F2 R","U F' U' F' U F R' F R","R' F' R F' U' F U F U'","R' F' R F U'2 F' R' F R","R' F' R F U' F' R' F R","R' F'2 U F2 U F'2 U' F2 R","U R' F' R F U' F' R' F R","U R U2 R2 F'2 R'2 U'2 R2 F2 R2","F U L' F' U'2 F L U' F'","L F2 U' F'2 U'2 F2 U F'2 L'","F U L' F' U2 F L U' F'","U L F L' F U F' U' F'","F U F U' F' L F' L'","U L F2 U' F'2 U'2 F2 U F'2 L'","L F2 U' F'2 U' F2 U F'2 L'","U F U F U' F' L F' L'","L F L' F U F' U' F'","L F L' F' U2 F L F' L'","U F'2 U2 F2 U' F'2 U' F2","F'2 R U2 R' U' R U' R' F2","F'2 R U R' U' R' F'2 R F'","F R' F R U'2 R U2 R' F'2","U F2 U2 F'2 U2 F2 U F'2 U'","U F'2 U'2 F2 U'2 F'2 U' F2","F'2 U F'2 R' F'2 R F' U' F2","F2 R U2 R' U R U2 R' F'2","U F2 U' F'2 U'2 F2 U'2 F'2 U'","F'2 R U2 F2 U F'2 U2 R' F2","U F2 U'2 F'2 U F2 U F'2 U'","F'2 U F2 U F'2 U'2 F2 U'","F2 R'2 U' F'2 U' F2 U2 R2 F'2","U F'2 U F2 U F'2 U'2 F2 U'","F2 L' U'2 F'2 U' F2 U'2 L F'2"];
  // The last face: the algorithms of the Megaminx course (steps 4 to 7), letters as there.
  const STAR = ["F U R U' R' F'", "F R U R' U' F'"], EDGES = ["R U R' U R U3 R' U", "U' R U2 R' U' R U' R'"];
  const CORNERS = ["L' U2 R U'2 L U2 R' U'2", "R U'2 L' U2 R' U'2 L U2"], TWIST = "R' D' R D";

  const readAlg = (text) => text.split(' ').filter(Boolean).map((t) => {
    const m = /^([A-Za-z]+)('?)([2-4]?)$/.exec(t), f = FACES.indexOf(m[1]), k = +(m[3] || 1);
    return f * 4 + (m[2] ? 5 - k : k) - 1;
  });
  const inv = (m) => (m >> 2) * 4 + 3 - (m & 3);
  function tidy(moves) { // turns of the same face in a row become one
    const out = [];
    for (const m of moves) {
      const last = out[out.length - 1];
      if (last !== undefined && last >> 2 === m >> 2) { const k = ((last & 3) + 1 + (m & 3) + 1) % 5; out.pop(); if (k) out.push((m >> 2) * 4 + k - 1); } else out.push(m);
    }
    return out;
  }
  const say = (moves) => moves.map((m) => TEXT(m >> 2, (m & 3) + 1)).join(' ');

  let LIB = null;
  function lib() {
    if (LIB) return LIB;
    const c = core(); LIB = [];
    const seen = new Set();
    for (const text of INSERTS) {
      const base = readAlg(text);
      for (const r of c.rots) {
        const moves = base.map((m) => r[m >> 2] * 4 + (m & 3)), p = new Uint8Array(c.n);
        for (let i = 0; i < c.n; i++) { let x = i; for (const m of moves) x = c.perm[m][x]; p[i] = x; }
        const k = p.join();
        if (!seen.has(k)) { seen.add(k); LIB.push({ moves, p }); }
      }
    }
    return LIB;
  }

  // ----- what the user painted -> where every piece is
  function read(paint) {
    const c = core();
    if (paint.some((v) => !v)) return { error: { type: 'empty' } };
    const face = new Map(); // colour -> face, from the centres
    for (let i = 0; i < c.n; i += 11) face.set(paint[i], c.stFace(i));
    if (face.size !== 12) return { error: { type: 'centres' } };
    for (const col of face.keys()) if (paint.filter((v) => v === col).length !== 11) return { error: { type: 'count' } };
    const at = new Array(c.NP).fill(-1);
    for (let l = 0; l < c.NP; l++) {
      const g = c.locs[l], fs = g.map((s) => face.get(paint[s])), piece = c.pieceOf(fs.reduce((m, f) => m | (1 << f), 0));
      const bad = { error: { type: 'piece', colours: g.map((s) => paint[s]) } };
      if (piece < 0 || (piece < c.NE) !== (l < c.NE)) return bad;
      if (at[piece] >= 0) return { error: { type: 'twice', colours: g.map((s) => paint[s]) } };
      const h = c.locs[piece], a = fs.indexOf(c.stFace(h[0]));
      if (g.length === 3 && fs[(a + 1) % 3] !== c.stFace(h[1])) return bad; // the three colours go round the wrong way
      at[piece] = g[a];
    }
    return { at };
  }

  // ----- one piece at a time: the cheapest way home that leaves the finished pieces (done) alone
  function route(at, done, piece, deep) {
    const c = core(), P = c.perm, start = at[piece], goal = c.prim[piece];
    if (start === goal) return [];
    const homes = []; for (let p = 0; p < c.NP; p++) if (done[p]) homes.push(c.prim[p]);
    const busyAt = (f) => { let b = 0; for (const h of homes) b |= c.slotMask[f(h)]; return b; };
    const busy0 = busyAt((h) => h), busy1 = []; for (let x = 0; x < 48; x++) busy1.push(busyAt((h) => P[x][h]));
    const busy2 = deep ? busy1.map((_, x) => { const row = []; for (let y = 0; y < 48; y++) row.push(y >> 2 === x >> 2 ? -1 : busyAt((h) => P[y][P[x][h]])); return row; }) : null;
    const tools = lib().filter((t) => homes.every((h) => t.p[h] === h));
    const dist = new Map([[start, 0]]), how = new Map(), closed = new Set();
    for (;;) {
      let s = -1, d = Infinity;
      for (const [k, v] of dist) if (!closed.has(k) && v < d) { s = k; d = v; }
      if (s < 0) return null;
      if (s === goal) break;
      closed.add(s);
      const relax = (t, cost, moves) => { if (t !== s && !(dist.get(t) <= d + cost)) { dist.set(t, d + cost); how.set(t, { from: s, moves }); } };
      for (const t of tools) relax(t.p[s], t.moves.length, t.moves);
      for (let y = 0; y < 48; y++) if (!(busy0 >> (y >> 2) & 1)) relax(P[y][s], 1, [y]);
      for (let x = 0; x < 48; x++) {
        const s1 = P[x][s], xi = inv(x);
        for (let y = 0; y < 48; y++) {
          if (y >> 2 === x >> 2) continue;
          const s2 = P[y][s1];
          if (!(busy1[x] >> (y >> 2) & 1)) { if (s2 !== s1) relax(P[xi][s2], 3, [x, y, xi]); }
          if (!deep) continue;
          const b = busy2[x][y], yi = inv(y);
          for (let z = 0; z < 48; z++) {
            if (z >> 2 === y >> 2 || (b >> (z >> 2) & 1)) continue;
            const s3 = P[z][s2];
            if (s3 !== s2) relax(P[xi][P[yi][s3]], 5, [x, y, z, yi, xi]);
          }
        }
      }
    }
    const out = [];
    for (let s = goal; s !== start; s = how.get(s).from) out.unshift(...how.get(s).moves);
    return out;
  }

  // ----- the last face
  function lastFace(at, steps) {
    const c = core(), P = c.perm, U = [0, 1, 2, 3];
    const top = []; for (let p = 0; p < c.NP; p++) if (c.locMask[p] & 1) top.push(p);
    const uIdx = top.map((p) => c.locs[p].findIndex((s) => c.stFace(s) === 0)); // which sticker of the piece is the top-coloured one
    const uSlot = (st, i) => { const g = c.locs[c.loc[st[top[i]]]]; return g[(g.indexOf(st[top[i]]) + uIdx[i]) % g.length]; };
    const run = (st, moves) => { const o = st.slice(); for (const m of moves) for (let p = 0; p < c.NP; p++) o[p] = P[m][o[p]]; return o; };
    const edges = top.map((p, i) => i).filter((i) => top[i] < c.NE), corners = top.map((p, i) => i).filter((i) => top[i] >= c.NE);
    function search(st, algs, isGoal, keyOf) { // top turns and the step's algorithms until the goal is reached
      const ops = U.map((m) => [m]).concat(algs.map(readAlg));
      const open = [{ st, cost: 0, path: [] }], seen = new Map([[keyOf(st), 0]]);
      while (open.length) {
        let bi = 0; for (let i = 1; i < open.length; i++) if (open[i].cost < open[bi].cost) bi = i;
        const x = open.splice(bi, 1)[0];
        if (isGoal(x.st)) return x.path;
        for (const op of ops) {
          if (op.length === 1 && x.path.length && x.path[x.path.length - 1] >> 2 === 0) continue;
          const st2 = run(x.st, op), k = keyOf(st2), cost = x.cost + op.length;
          if (seen.has(k) && seen.get(k) <= cost) continue;
          seen.set(k, cost);
          open.push({ st: st2, cost, path: x.path.concat(op) });
        }
      }
      return null;
    }
    const eKey = (st) => edges.map((i) => uSlot(st, i)).join(), cKey = (st) => eKey(st) + '|' + corners.map((i) => c.loc[st[top[i]]]).join();
    const stage = (name, how, algs, isGoal, keyOf, fail) => {
      const path = search(at, algs, isGoal, keyOf);
      if (!path) return fail;
      const moves = tidy(path);
      at = run(at, moves);
      if (moves.length) steps.push({ name, how, moves: say(moves) });
      return null;
    };
    let bad = stage('The star on top', 'Turn the top edges so the top colour faces up.', STAR, (st) => edges.every((i) => c.stFace(uSlot(st, i)) === 0), (st) => edges.map((i) => uSlot(st, i)).join(), 'flip');
    bad = bad || stage('Top edges in place', 'Move the top edges round until each matches the side below it.', EDGES, (st) => edges.every((i) => st[top[i]] === c.prim[top[i]]), eKey, 'swap');
    bad = bad || stage('Top corners in place', 'Move the top corners round until each sits between its three colours.', CORNERS, (st) => edges.every((i) => st[top[i]] === c.prim[top[i]]) && corners.every((i) => c.loc[st[top[i]]] === top[i]), cKey, 'swap');
    if (bad) return { error: { type: bad } };
    // twist the corners at the front right, one after the other, turning only the top in between
    const spot = c.pieceOf((1 << 0) | (1 << 1) | (1 << 2)), four = readAlg(TWIST), moves = [];
    let turned = 0;
    for (let n = 0; n < 5; n++) {
      const i = corners.find((q) => c.loc[at[top[q]]] === spot);
      if (c.stFace(uSlot(at, i)) !== 0) {
        let fix = null;
        for (const reps of [2, 4]) { const seq = []; for (let r = 0; r < reps; r++) seq.push(...four); if (c.stFace(uSlot(run(at, seq), i)) === 0) fix = seq; }
        if (!fix) return { error: { type: 'twist' } };
        moves.push(...fix); at = run(at, fix);
      }
      if (corners.every((q) => c.stFace(uSlot(at, q)) === 0)) break;
      moves.push(0); at = run(at, [0]); turned++;
    }
    if (turned % 5) { const back = [(5 - (turned % 5)) - 1]; moves.push(...back); at = run(at, back); }
    if (at.some((s, p) => s !== c.prim[p])) return { error: { type: 'twist' } };
    const t = tidy(moves);
    if (t.length) steps.push({ name: 'Twist the last corners', how: 'The same four moves again and again; only the top turns in between.', moves: say(t) });
    return { at };
  }

  function solve(paint) {
    const c = core(), r = read(paint);
    if (r.error) return r;
    let at = r.at;
    const done = new Array(c.NP).fill(false), steps = [];
    const bit = (name) => 1 << FACES.indexOf(name), BO = bit('Bo'), UP = ['F', 'R', 'BR', 'BL', 'L'].reduce((m, f) => m | bit(f), 0);
    const count = (m) => { let n = 0; for (; m; m &= m - 1) n++; return n; };
    const pick = (test) => { const out = []; for (let p = 0; p < c.NP; p++) if (!(c.locMask[p] & 1) && test(c.locMask[p], p < c.NE)) out.push(p); return out; };
    const STAGES = [
      ['The star on the bottom', 'The five edges around the bottom centre.', pick((m, e) => e && (m & BO))],
      ['The bottom corners', 'The five corners of the bottom face.', pick((m, e) => !e && (m & BO))],
      ['The first ring', 'The edges and corners of the ring above the bottom face.', pick((m, e) => !(m & BO) && (e ? count(m & UP) < 2 : count(m & UP) < 2))],
      ['The second ring', 'The edges and corners just below the top face.', pick((m) => !(m & BO) && count(m & UP) === 2)],
    ];
    for (const [name, how, pieces] of STAGES) {
      const moves = [], left = pieces.slice().sort((a, b) => count(c.locMask[a] & UP) - count(c.locMask[b] & UP) || (a < c.NE ? 0 : 1) - (b < c.NE ? 0 : 1));
      while (left.length) {
        let piece = -1, path = null; // next: the piece that is quickest to bring home
        for (const p of left.length > 10 ? left.slice(0, 1) : left) { const way = route(at, done, p, false); if (way && (!path || way.length < path.length)) { piece = p; path = way; } }
        if (!path) { piece = left[0]; path = route(at, done, piece, true); }
        if (!path) return { error: { type: 'stuck' } };
        left.splice(left.indexOf(piece), 1);
        for (const m of path) for (let p = 0; p < c.NP; p++) at[p] = c.perm[m][at[p]];
        done[piece] = true;
        moves.push(...path);
      }
      const t = tidy(moves);
      if (t.length) steps.push({ name, how, moves: say(t) });
    }
    const last = lastFace(at, steps);
    if (last.error) return last;
    return { steps };
  }

  // the stickers of a puzzle that was mixed with these moves (for tests)
  function fromMoves(text) {
    const c = core(), paint = new Array(c.n);
    const slots = [...paint.keys()].map((i) => i);
    let pos = slots.slice(); // pos[i]: where the sticker that started at i is now
    for (const m of readAlg(text)) pos = pos.map((x) => c.perm[m][x]);
    pos.forEach((to, i) => { paint[to] = c.colours[c.faceOf[i]]; });
    return paint;
  }

  // ----- stickers that can only be one colour (called after every tap)
  function deduce(paint, manual) {
    const c = core(), st = paint.map((v, i) => (manual[i] ? v : null));
    const lastColour = () => {
      const open = c.colours.filter((col) => st.filter((v) => v === col).length < 11);
      if (open.length === 1) for (let i = 0; i < c.n; i++) if (!st[i]) st[i] = open[0];
    };
    const face = new Map();
    for (let i = 0; i < c.n; i += 11) if (st[i]) face.set(st[i], c.stFace(i));
    if (face.size === 12) {
      const colourOf = []; for (const [col, f] of face) colourOf[f] = col;
      const cands = (l) => { // every piece, every way round, as the colours it would show at this place
        const g = c.locs[l], out = [];
        for (let q = l < c.NE ? 0 : c.NE; q < (l < c.NE ? c.NE : c.NP); q++) for (let a = 0; a < g.length; a++) out.push({ q, cols: g.map((_, k) => colourOf[c.stFace(c.locs[q][(k - a + g.length) % g.length])]) });
        return out;
      };
      const all = c.locs.map((_, l) => cands(l));
      for (let again = true; again;) {
        again = false;
        const left = {}; for (const col of c.colours) left[col] = 11 - st.filter((v) => v === col).length;
        const fits = (l, free) => all[l].filter((x) => x.cols.every((col, k) => (st[c.locs[l][k]] ? st[c.locs[l][k]] === col : free && left[col] > 0)));
        const used = new Set();
        for (let l = 0; l < c.NP; l++) if (c.locs[l].every((s) => st[s])) { const f = fits(l, false); if (f.length === 1) used.add(f[0].q); }
        for (let l = 0; l < c.NP; l++) {
          const g = c.locs[l];
          if (g.every((s) => st[s])) continue;
          const f = fits(l, true).filter((x) => !used.has(x.q));
          if (!f.length) continue;
          g.forEach((s, k) => { if (!st[s] && f.every((x) => x.cols[k] === f[0].cols[k])) { st[s] = f[0].cols[k]; left[f[0].cols[k]]--; again = true; } });
        }
      }
    }
    lastColour();
    return st;
  }

  function possible(paint) { // can these stickers be part of a real Megaminx?
    const c = core(), face = new Map();
    let centres = 0;
    for (let i = 0; i < c.n; i += 11) if (paint[i]) { centres++; face.set(paint[i], c.stFace(i)); }
    if (face.size !== centres) return false; // two centres with the same colour
    if (centres < 12) return true;
    const colourOf = []; for (const [col, f] of face) colourOf[f] = col;
    return c.locs.every((g, l) => {
      if (!g.some((s) => paint[s])) return true;
      for (let q = l < c.NE ? 0 : c.NE; q < (l < c.NE ? c.NE : c.NP); q++) for (let a = 0; a < g.length; a++)
        if (g.every((s, k) => !paint[s] || paint[s] === colourOf[c.stFace(c.locs[q][(k - a + g.length) % g.length])])) return true;
      return false;
    });
  }
  const api = { core, FACES, TEXT, solve, read, fromMoves, deduce, possible, get size() { return core().n; }, get colours() { return core().colours; }, per: 11 };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.MegaSolver = api;
})(typeof window !== 'undefined' ? window : globalThis);
