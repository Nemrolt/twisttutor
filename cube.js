// Cube engine + canvas renderer. No dependencies; also loadable from Node for tests.
(function (root) {
  'use strict';

  // Coordinates: +x = Right, +y = Up, +z = Front (towards the viewer).
  const FACE_OF_DIR = ['R', 'L', 'U', 'D', 'F', 'B']; // index = axis*2 + (negative ? 1 : 0)
  const DIRS = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];

  // Quarter turn of +90 degrees (right-hand rule) about each axis, row-major 3x3.
  const QPOS = [
    [1, 0, 0, 0, 0, -1, 0, 1, 0],
    [0, 0, 1, 0, 1, 0, -1, 0, 0],
    [0, -1, 0, 1, 0, 0, 0, 0, 1],
  ];
  const transpose = (m) => [m[0], m[3], m[6], m[1], m[4], m[7], m[2], m[5], m[8]];
  const QNEG = QPOS.map(transpose);
  const mulMV = (m, v) => [
    m[0] * v[0] + m[1] * v[1] + m[2] * v[2],
    m[3] * v[0] + m[4] * v[1] + m[5] * v[2],
    m[6] * v[0] + m[7] * v[1] + m[8] * v[2],
  ];
  const mulMM = (a, b) => {
    const r = new Array(9);
    for (let i = 0; i < 3; i++)
      for (let j = 0; j < 3; j++)
        r[i * 3 + j] = a[i * 3] * b[j] + a[i * 3 + 1] * b[3 + j] + a[i * 3 + 2] * b[6 + j];
    return r;
  };

  // face letter -> axis, affected layers, direction of a plain (clockwise) turn
  const ALL = [-1, 0, 1];
  const MOVES = {
    R: [0, [1], -1], L: [0, [-1], 1], M: [0, [0], 1], r: [0, [1, 0], -1], l: [0, [-1, 0], 1], x: [0, ALL, -1],
    U: [1, [1], -1], D: [1, [-1], 1], E: [1, [0], 1], u: [1, [1, 0], -1], d: [1, [-1, 0], 1], y: [1, ALL, -1],
    F: [2, [1], -1], B: [2, [-1], 1], S: [2, [0], -1], f: [2, [1, 0], -1], b: [2, [-1, 0], 1], z: [2, ALL, -1],
  };

  // "R U2' (r' F)" -> [{text, axis, layers, q}]  where q = signed quarter turns (right-hand rule)
  // Other cube sizes (2x2, 4x4): layers sit at half steps, e.g. -1.5, -0.5, 0.5, 1.5 on a 4x4.
  const FACES = { R: [0, 1, -1], L: [0, -1, 1], U: [1, 1, -1], D: [1, -1, 1], F: [2, 1, -1], B: [2, -1, 1] };
  function parseAlgN(str, n) {
    const out = [], e = (n - 1) / 2, all = [];
    for (let v = -e; v <= e; v++) all.push(v);
    const tokens = str.replace(/[()\[\],]/g, ' ').replace(/[’`]/g, "'").split(/\s+/).filter(Boolean);
    for (const t of tokens) {
      const mid = /^([MES])(\d?)('?)$/.exec(t);
      if (mid) { // the inner layers: M turns like L, E like D, S like F. On a 4x4 that is both inner layers, on an odd cube the middle one.
        const f = FACES[{ M: 'L', E: 'D', S: 'F' }[mid[1]]], lay = n % 2 ? [0] : [-0.5, 0.5];
        out.push({ text: t, axis: f[0], layers: lay, q: f[2] * (mid[2] ? parseInt(mid[2], 10) : 1) * (mid[3] ? -1 : 1) }); continue;
      }
      const m = /^([2-9]?)([RLUDFBrludfbxyz])(w?)(\d?)('?)$/.exec(t);
      if (!m) throw new Error('Unknown move: ' + t);
      const count = (m[4] ? parseInt(m[4], 10) : 1) * (m[5] ? -1 : 1);
      if ('xyz'.includes(m[2])) { out.push({ text: t, axis: 'xyz'.indexOf(m[2]), layers: all, q: -count }); continue; }
      const wide = !!m[3] || m[2] !== m[2].toUpperCase(), f = FACES[m[2].toUpperCase()];
      if ((wide || m[1]) && n < 4) throw new Error('Unknown move: ' + t);
      const k = m[1] ? parseInt(m[1], 10) : 0; // 3Rw = the three outer layers, 2R = only the second layer
      if (k > n - 1) throw new Error('Unknown move: ' + t);
      const layers = wide ? Array.from({ length: k || 2 }, (_, i) => f[1] * (e - i)) : k ? [f[1] * (e - k + 1)] : [f[1] * e];
      out.push({ text: t, axis: f[0], layers, q: f[2] * count });
    }
    return out;
  }
  function parseAlg(str, size) {
    if (size && size !== 3) return parseAlgN(str, size);
    const out = [];
    const tokens = str.replace(/[()\[\],]/g, ' ').replace(/[’`]/g, "'").split(/\s+/).filter(Boolean);
    for (const t of tokens) {
      const m = /^([RLUDFBMESrludfbxyz])(w?)(\d?)('?)$/.exec(t);
      if (!m) throw new Error('Unknown move: ' + t);
      let face = m[1];
      if (m[2]) face = face.toLowerCase();
      const def = MOVES[face];
      const count = m[3] ? parseInt(m[3], 10) : 1;
      const q = def[2] * count * (m[4] ? -1 : 1);
      out.push({ text: t, axis: def[0], layers: def[1], q });
    }
    return out;
  }
  const invertMove = (mv) => ({ text: mv.text, axis: mv.axis, layers: mv.layers, q: -mv.q });
  const invertMoves = (moves) => moves.slice().reverse().map(invertMove);

  function solved(size) {
    const cubies = [], n = size || 3, e = (n - 1) / 2, all = [];
    for (let v = -e; v <= e; v++) all.push(v);
    for (const x of all) for (const y of all) for (const z of all) {
      if (Math.abs(x) < e && Math.abs(y) < e && Math.abs(z) < e) continue; // inside the cube
      cubies.push({ home: [x, y, z], pos: [x, y, z], rot: [1, 0, 0, 0, 1, 0, 0, 0, 1], e });
    }
    return cubies;
  }
  const clone = (cubies) => cubies.map((c) => ({ home: c.home, pos: c.pos.slice(), rot: c.rot.slice(), e: c.e }));
  const inner = (c) => (Math.abs(c.home[0]) < c.e) + (Math.abs(c.home[1]) < c.e) + (Math.abs(c.home[2]) < c.e); // 2 = centre, 1 = edge, 0 = corner

  function applyMove(cubies, mv) {
    const n = ((mv.q % 4) + 4) % 4;
    if (!n) return;
    for (const c of cubies) {
      if (mv.layers.indexOf(c.pos[mv.axis]) < 0) continue;
      for (let i = 0; i < n; i++) {
        c.pos = mulMV(QPOS[mv.axis], c.pos);
        c.rot = mulMM(QPOS[mv.axis], c.rot);
      }
    }
  }
  const applyMoves = (cubies, moves) => { for (const m of moves) applyMove(cubies, m); };

  // Which sticker of cubie c faces world direction index d? Returns home direction index, or -1 (inner face).
  function homeDirIndex(c, d) {
    const h = mulMV(transpose(c.rot), DIRS[d]);
    const axis = h[0] ? 0 : h[1] ? 1 : 2;
    if (c.home[axis] !== h[axis] * c.e) return -1;
    return axis * 2 + (h[axis] < 0 ? 1 : 0);
  }

  // mask: 'cross' (only centres + bottom edges) | 'full' | 'f2l' (last-layer pieces grey) | 'oll' (last-layer pieces show only their top colour)
  // 'only:cD cU eDF k' (big cubes): only these pieces in colour, named by where they belong when solved. c = all centres, cD = the
  // centre pieces of D, e = all edges, eD = the edge pieces next to D, eDF = the edge pieces between D and F, k = all corners.
  const ONLY = new Map(), FACEAX = { R: [0, 1], L: [0, -1], U: [1, 1], D: [1, -1], F: [2, 1], B: [2, -1] };
  function onlyTest(mask) {
    if (ONLY.has(mask)) return ONLY.get(mask);
    const tests = mask.slice(5).trim().split(/\s+/).map((t) => {
      const kind = t[0], faces = t.slice(1).split('').map((f) => FACEAX[f]), want = { c: 2, e: 1, k: 0 }[kind];
      return (c) => inner(c) === want && faces.every(([a, s]) => c.home[a] === s * c.e);
    });
    const f = (c) => tests.some((t) => t(c));
    ONLY.set(mask, f);
    return f;
  }
  function stickerShown(c, hd, mask) {
    if (c.hidden) return false;
    if (typeof mask === 'string' && mask.startsWith('only:')) return onlyTest(mask)(c);
    if (mask === 'cross') {
      const zeros = (c.home[0] === 0) + (c.home[1] === 0) + (c.home[2] === 0);
      return zeros === 2 || (zeros === 1 && c.home[1] === -1);
    }
    if (mask === 'cmll') { // Roux: the two side blocks and all corners; the middle strip and the top edges are grey
      const zeros = (c.home[0] === 0) + (c.home[1] === 0) + (c.home[2] === 0);
      return zeros === 0 || (c.home[0] !== 0 && !(zeros === 1 && c.home[1] === c.e));
    }
    if (mask === 'layer1') return c.home[1] === -c.e || inner(c) === 2; // centres + the whole bottom layer
    if (mask === 'centres') return inner(c) === 2;
    if (mask === 'reduced') return inner(c) >= 1; // centres and edges, corners grey
    // first look of 2-look OLL: only which way the top edges face matters; every top corner sticker is grey
    if (mask === 'eoll' && c.home[1] === c.e) return inner(c) === 2 || (inner(c) === 1 && hd === 2);
    // corner steps (2-look PLL corners, COLL, OLLCP): the top corners in full colour; of the top edges only the top colour (which
    // way they face), their side colours are grey because where the edges are does not matter yet
    if (mask === 'cll' && c.home[1] === c.e) return inner(c) !== 1 || hd === 2;
    // first step of 2-look CMLL: the two side blocks, and of the top corners only the top colour (which way they face)
    if (mask === 'cmllo') {
      if (c.home[1] === c.e && inner(c) === 0) return hd === 2;
      const zeros = (c.home[0] === 0) + (c.home[1] === 0) + (c.home[2] === 0);
      return zeros === 0 || (c.home[0] !== 0 && !(zeros === 1 && c.home[1] === c.e));
    }
    // ELS: like 'oll', but the corner of the front right slot and the top corners are grey (they come in the next step)
    if (mask === 'els' && ((c.home[0] === c.e && c.home[1] === -c.e && c.home[2] === c.e) || (c.home[1] === c.e && inner(c) === 0))) return false;
    if (mask === 'full' || c.home[1] !== c.e) return true;
    if (mask === 'f2l') return inner(c) === 2; // the top centre (on a 4x4: its 4 pieces)
    if (mask === 'llcross') return inner(c) === 2 || (inner(c) === 1 && hd === 2); // beginner yellow cross: the centre and the yellow of the top edges, top corners grey
    if (mask === 'lledges') return inner(c) >= 1; // beginner cross colours: top edges in full colour, top corners grey
    return hd === 2;
  }

  // Colour letter at a position/direction: face letter, '-' for masked grey, null for inner.
  const faceletOf = (...a) => facelet(...a);
  function facelet(cubies, pos, d, mask) {
    for (const c of cubies) {
      if (c.pos[0] !== pos[0] || c.pos[1] !== pos[1] || c.pos[2] !== pos[2]) continue;
      const hd = homeDirIndex(c, d);
      if (hd < 0) return null;
      return stickerShown(c, hd, mask || 'full') ? FACE_OF_DIR[hd] : '-';
    }
    return null;
  }

  // every piece in its home place (centre twist is invisible, so it is ignored)
  const isSolvedOriented = (cubies) => cubies.every((c) => c.pos.every((v, i) => v === c.home[i]) &&
    ((Math.abs(c.home[0]) + Math.abs(c.home[1]) + Math.abs(c.home[2]) === 1) || c.rot.every((v, i) => v === (i % 4 === 0 ? 1 : 0))));

  // every face shows one colour (works for any size; the cube may be held any way round)
  function looksSolved(cubies) {
    const seen = {};
    for (const c of cubies) for (let d = 0; d < 6; d++) {
      const hd = homeDirIndex(c, d);
      if (hd < 0) continue;
      if (seen[d] === undefined) seen[d] = hd; else if (seen[d] !== hd) return false;
    }
    return true;
  }

  // Turn the whole cube until the centres are back home (undoes x/y/z rotations hidden in an algorithm).
  function normalize(cubies) {
    const e = cubies[0].e, n = 2 * e + 1;
    const centresHome = e === 0.5
      ? () => cubies.some((c) => c.home.every((v) => v === -e) && c.pos.every((v) => v === -e) && c.rot.every((v, i) => v === (i % 4 === 0 ? 1 : 0))) // 2x2: no centres, one corner is the anchor
      : () => cubies.every((c) => inner(c) !== 2 || c.home.every((v, i) => Math.abs(v) < e || c.pos[i] === v));
    const X = parseAlg('x', n)[0], Y = parseAlg('y', n)[0], Z = parseAlg('z', n)[0];
    const seqs = [[], [X], [X, X], [X, X, X], [Z], [Z, Z, Z]];
    for (const s of seqs) {
      for (let k = 0; k < 4; k++) {
        const trial = clone(cubies);
        applyMoves(trial, s);
        for (let i = 0; i < k; i++) applyMove(trial, Y);
        const save = cubies.slice();
        cubies.splice(0, cubies.length, ...trial);
        if (centresHome()) return cubies;
        cubies.splice(0, cubies.length, ...save);
      }
    }
    return cubies;
  }

  // The position an algorithm solves: undo it from a solved cube, held in the normal orientation.
  // An algorithm may turn the whole cube on the way (x y z, or wide moves). Then the cube must start the normal way round and
  // END turned, so we look for the way of holding the solved cube from which undoing the algorithm lands in the normal orientation.
  function startState(moves, size) {
    const n = size || 3, e = (n - 1) / 2, back = invertMoves(moves);
    if (moves.pre) { const c = solved(n); applyMoves(c, moves.pre); applyMoves(c, back); return c; } // a case that does not end on a solved cube
    // anchor 'blocks' (Roux LSE/EOLR): the middle slice may be off, so hold the cube by the four bottom corners (the two side blocks), not by the centres
    const blocks = (cubies) => cubies.every((c) => inner(c) !== 0 || c.home[1] !== -e || (c.pos.every((v, i) => v === c.home[i]) && c.rot.every((v, i) => v === (i % 4 === 0 ? 1 : 0))));
    const home = moves.anchor === 'blocks' ? blocks : (cubies) => (e === 0.5
      ? cubies.some((c) => c.home.every((v) => v === -e) && c.pos.every((v) => v === -e) && c.rot.every((v, i) => v === (i % 4 === 0 ? 1 : 0)))
      : cubies.every((c) => inner(c) !== 2 || c.home.every((v, i) => Math.abs(v) < e || c.pos[i] === v)));
    const X = parseAlg('x', n)[0], Y = parseAlg('y', n)[0], Z = parseAlg('z', n)[0];
    for (const s of [[], [X], [X, X], [X, X, X], [Z], [Z, Z, Z]]) for (let k = 0; k < 4; k++) {
      const c = solved(n);
      applyMoves(c, s);
      for (let i = 0; i < k; i++) applyMove(c, Y);
      applyMoves(c, back);
      if (home(c)) return c;
    }
    const c = solved(n);
    applyMoves(c, back);
    return normalize(c);
  }

  // ---------- what an algorithm moves ----------
  // The pieces a case is about: coloured pieces (shown by the mask) whose place or turn differs between the start and the end
  // of the algorithm. The end is compared the way round that changes the least, so turning the whole cube on the way does not count.
  // A piece whose stickers only swap with same-looking stickers (two white centres of a 4x4, say) does not count either.
  // Returns [{ kind: 0 corner | 1 edge | 2 centre, home, from: [x,y,z], to: [x,y,z], st: [{ from: {pos, d}, to: {pos, d}, shown, face }] }]
  // where st lists the piece's stickers: where each one is now and where it will be.
  function movingPieces(start, moves, mask) {
    mask = mask || 'full';
    const end = clone(start);
    applyMoves(end, moves);
    const slots = (c) => { const out = []; for (let d = 0; d < 6; d++) { const hd = homeDirIndex(c, d); if (hd >= 0) out.push({ d, hd }); } return out; };
    const key = (p, d) => p[0] + ',' + p[1] + ',' + p[2] + '|' + d;
    const picture = (cubies, m) => {
      const pic = new Map();
      for (const c of cubies) for (const s of slots(c)) pic.set(key(c.pos, s.d), stickerShown(c, s.hd, m) ? FACE_OF_DIR[s.hd] : '-');
      return pic;
    };
    const full0 = picture(start, 'full');
    let best = end, bestDiff = Infinity;
    for (const R of ROTS) {
      const turned = end.map((c) => ({ home: c.home, pos: mulMV(R, c.pos).map((v) => v + 0), rot: mulMM(R, c.rot).map((v) => v + 0), e: c.e }));
      let diff = 0;
      for (const [k, v] of picture(turned, 'full')) if (full0.get(k) !== v) diff++;
      if (diff < bestDiff) { bestDiff = diff; best = turned; }
      if (!diff) break;
    }
    const p0 = picture(start, mask), p1 = picture(best, mask), out = [];
    start.forEach((c, i) => {
      const t = best[i];
      if (eq(c.pos, t.pos) && c.rot.every((v, j) => v === t.rot[j])) return;
      const a = slots(c), b = slots(t);
      if (!a.some((s) => stickerShown(c, s.hd, mask))) return; // a grey piece
      const changed = a.some((s) => p0.get(key(c.pos, s.d)) !== p1.get(key(c.pos, s.d))) || b.some((s) => p0.get(key(t.pos, s.d)) !== p1.get(key(t.pos, s.d)));
      if (!changed) return;
      out.push({
        kind: inner(c), home: c.home, from: c.pos.map((v) => v + 0), to: t.pos.slice(),
        st: a.map((s) => ({ from: { pos: c.pos.map((v) => v + 0), d: s.d }, to: { pos: t.pos.slice(), d: b.find((x) => x.hd === s.hd).d }, shown: stickerShown(c, s.hd, mask), face: FACE_OF_DIR[s.hd] })),
      });
    });
    return out;
  }

  // ---------- rendering ----------
  const SCHEMES = {
    yellow: { U: '#ffd500', D: '#f4f4f4', F: '#1565d8', B: '#1faa4b', R: '#d92b2b', L: '#ff8a1c' },
    white: { U: '#f4f4f4', D: '#ffd500', F: '#1faa4b', B: '#1565d8', R: '#d92b2b', L: '#ff8a1c' },
  };
  const GREY = '#454C5C';
  const LETTER = { '#ffd500': 'Y', '#f4f4f4': 'W', '#1565d8': 'B', '#1faa4b': 'G', '#d92b2b': 'R', '#ff8a1c': 'O' }; // for people who cannot tell the colours apart
  const BODY = '#0B1020';

  const FACE_CORNERS = DIRS.map((d) => {
    // two in-plane unit vectors u, v with u x v = d
    const axis = d[0] ? 0 : d[1] ? 1 : 2;
    const s = d[axis];
    const u = [0, 0, 0], v = [0, 0, 0];
    u[(axis + 1) % 3] = 1;
    v[(axis + 2) % 3] = s;
    return { d, u, v };
  });

  /**
   * Draw the cube.
   * opts: { yaw, pitch, scheme, mask, anim: {axis, layers, angle} | null, zoom }
   */
  // a sticker with round corners
  function roundPath(ctx, p) {
    ctx.beginPath();
    if (!ctx.quadraticCurveTo) { p.forEach((q, i) => (i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1]))); ctx.closePath(); return; } // the print sheet draws with plain lines
    for (let i = 0; i < 4; i++) {
      const at = p[i], a = p[(i + 3) % 4], b = p[(i + 1) % 4], k = 0.17;
      const x1 = at[0] + (a[0] - at[0]) * k, y1 = at[1] + (a[1] - at[1]) * k, x2 = at[0] + (b[0] - at[0]) * k, y2 = at[1] + (b[1] - at[1]) * k;
      if (i) ctx.lineTo(x1, y1); else ctx.moveTo(x1, y1);
      ctx.quadraticCurveTo(at[0], at[1], x2, y2);
    }
    ctx.closePath();
  }
  function draw3D(ctx, w, h, cubies, opts) {
    const yaw = opts.yaw, pitch = opts.pitch;
    const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
    const dist = 11;
    const focal = Math.min(w, h) * 1.75 * (opts.zoom || 1);
    const colors = SCHEMES[opts.scheme || 'yellow'];
    const mask = opts.mask || 'full';
    const anim = opts.anim;
    const sc = 3 / (2 * cubies[0].e + 1); // every size is drawn as big as a 3x3

    const view = (q) => {
      const p = [q[0] * sc, q[1] * sc, q[2] * sc];
      const x1 = p[0] * cy + p[2] * sy, z1 = -p[0] * sy + p[2] * cy;
      const y2 = p[1] * cp - z1 * sp, z2 = p[1] * sp + z1 * cp;
      return [x1, y2, z2];
    };
    const project = (p) => {
      const k = focal / (dist - p[2]);
      return [w / 2 + p[0] * k, h / 2 - p[1] * k];
    };
    // camera position in world space (inverse of view rotation applied to (0,0,dist))
    const cam = [-dist * cp * sy / sc, dist * sp / sc, dist * cp * cy / sc];

    let ca = 1, sa = 0, ax = 0;
    if (anim) { ca = Math.cos(anim.angle); sa = Math.sin(anim.angle); ax = anim.axis; }
    const a1 = (ax + 1) % 3, a2 = (ax + 2) % 3;
    const spin = (p) => {
      const r = p.slice();
      r[a1] = p[a1] * ca - p[a2] * sa;
      r[a2] = p[a1] * sa + p[a2] * ca;
      return r;
    };

    const items = cubies.map((c) => {
      const moving = !!anim && anim.layers.indexOf(c.pos[ax]) >= 0;
      const centre = moving ? spin(c.pos) : c.pos;
      const dx = centre[0] - cam[0], dy = centre[1] - cam[1], dz = centre[2] - cam[2];
      return { c, moving, slab: Math.abs(c.pos[ax] - cam[ax]), depth: dx * dx + dy * dy + dz * dz };
    });
    items.sort((p, q) => (q.slab - p.slab) || (q.depth - p.depth));

    ctx.lineJoin = 'round';
    for (const it of items) {
      const c = it.c;
      for (let d = 0; d < 6; d++) {
        const f = FACE_CORNERS[d];
        let n = f.d, u = f.u, v = f.v, centre = c.pos;
        if (it.moving) { n = spin(n); u = spin(u); v = spin(v); centre = spin(centre); }
        const fc = [centre[0] + n[0] * 0.5, centre[1] + n[1] * 0.5, centre[2] + n[2] * 0.5];
        const facing = n[0] * (cam[0] - fc[0]) + n[1] * (cam[1] - fc[1]) + n[2] * (cam[2] - fc[2]);
        if (facing <= 0) continue;
        const quad = (half) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) =>
          project(view([
            fc[0] + (u[0] * a + v[0] * b) * half,
            fc[1] + (u[1] * a + v[1] * b) * half,
            fc[2] + (u[2] * a + v[2] * b) * half,
          ])));
        const path = (pts) => {
          ctx.beginPath();
          ctx.moveTo(pts[0][0], pts[0][1]);
          for (let i = 1; i < 4; i++) ctx.lineTo(pts[i][0], pts[i][1]);
          ctx.closePath();
        };
        path(quad(0.5));
        ctx.fillStyle = BODY;
        ctx.strokeStyle = BODY;
        ctx.lineWidth = 1;
        ctx.fill();
        ctx.stroke();
        const hd = homeDirIndex(c, d);
        if (hd < 0) continue;
        if (opts.hits && !anim) opts.hits.push({ pts: quad(0.5), pos: c.pos.slice(), d });
        if (opts.quads) opts.quads.push({ c, d, hd, at: quad }); // step clips (clip.js): where every tile is on screen, also while a layer turns
        const dim = opts.lit && opts.lit.layers.indexOf(c.pos[opts.lit.axis]) < 0; // a turn picture: only the layer that turns keeps its colours
        const col = opts.paint ? opts.paint(c.pos, d) || GREY : !dim && stickerShown(c, hd, mask) ? colors[FACE_OF_DIR[hd]] : GREY;
        const pts = quad(0.44);
        roundPath(ctx, pts);
        ctx.fillStyle = col;
        ctx.fill();
        if (opts.glow && opts.glow(c, hd)) { // the parts a lesson teaches
          ctx.save();
          ctx.shadowColor = '#FFD14A';
          ctx.shadowBlur = Math.max(4, focal / dist * 0.5 * sc);
          ctx.strokeStyle = '#FFD14A';
          ctx.lineWidth = Math.max(1.5, focal / dist * 0.07 * sc);
          ctx.stroke();
          ctx.restore();
        }
        if (opts.ring && opts.ring(c.pos, d)) { // a sticker to check (camera scan): a white ring with a dark edge, seen on every colour
          const u = focal / dist * sc;
          path(quad(0.47)); ctx.strokeStyle = '#ffffff'; ctx.lineWidth = Math.max(2, u * 0.09); ctx.stroke();
          path(quad(0.36)); ctx.strokeStyle = BODY; ctx.lineWidth = Math.max(1, u * 0.035); ctx.stroke();
        }
        if (opts.letters && LETTER[col]) {
          ctx.font = '700 ' + Math.round(focal / dist * 0.42 * sc) + 'px sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillStyle = col === '#1565d8' || col === '#d92b2b' ? '#fff' : '#000';
          ctx.fillText(LETTER[col], (pts[0][0] + pts[1][0] + pts[2][0] + pts[3][0]) / 4, (pts[0][1] + pts[1][1] + pts[2][1] + pts[3][1]) / 4);
        }
      }
    }
    if (opts.quads) opts.quads.project = (p) => project(view(p));
    if (opts.turn) drawTurnArrow(ctx, turnArrow(opts.turn, cubies[0].e, cam), (p) => project(view(p)), focal / dist * sc);
    if (opts.fingers) drawFingers(ctx, opts.fingers, cubies[0].e, cam, (p) => project(view(p)), focal / dist * sc);
    if (opts.marks && opts.marks.alpha > 0.01) drawMarks(ctx, opts.marks, {
      unit: focal / dist * sc, cam, project, view, cubies,
      spin: (pos) => (anim && anim.layers.indexOf(pos[ax]) >= 0 ? spin : null),
    });
  }

  // Where the camera of draw3D sits, in the cube's own units (e = the outer layer, 1 on a 3x3).
  function camAt(yaw, pitch, e) {
    const sc = 3 / (2 * e + 1), dist = 11;
    return [-dist * Math.cos(pitch) * Math.sin(yaw) / sc, dist * Math.sin(pitch) / sc, dist * Math.cos(pitch) * Math.cos(yaw) / sc];
  }
  // The big arrow of a turn picture: a band that runs round the turning layer, just outside the cube, over the two sides
  // of that layer the camera sees, in the true direction of the turn. A quarter turn covers about a quarter of the way round,
  // a half turn about half of it. Returns the points (cube units) from the tail to the tip.
  function turnArrow(mv, e, cam) {
    const a = mv.axis, a1 = (a + 1) % 3, a2 = (a + 2) % 3, L = mv.layers.reduce((x, y) => x + y, 0) / mv.layers.length;
    const H = e + 0.5 + 0.2, sgn = mv.q > 0 ? 1 : -1, half = Math.abs(mv.q) % 4 === 2;
    const seen = [cam[a1] > e + 0.5, cam[a2] > e + 0.5, cam[a1] < -(e + 0.5), cam[a2] < -(e + 0.5)]; // ring sides at 0, 90, 180, 270 degrees
    let mid = null;
    for (let k = 0; k < 4; k++) if (seen[k] && seen[(k + 1) % 4]) mid = (45 + 90 * k) * Math.PI / 180; // the edge between two seen sides
    if (mid === null) { const k = Math.max(0, seen.indexOf(true)); mid = 90 * k * Math.PI / 180; }
    const span = (half ? 84 : 50) * Math.PI / 180, pts = [];
    for (let i = 0; i <= 40; i++) {
      const phi = mid + sgn * span * (2 * i / 40 - 1), c = Math.cos(phi), s = Math.sin(phi);
      const r = H / Math.pow(Math.pow(Math.abs(c), 8) + Math.pow(Math.abs(s), 8), 1 / 8); // a square with round corners
      const p = [0, 0, 0]; p[a] = L; p[a1] = r * c; p[a2] = r * s;
      pts.push(p);
    }
    pts.half = half;
    return pts;
  }
  // A half turn (pts.half) gets a second arrow head half way: two quarter turns.
  function drawTurnArrow(ctx, pts, toScreen, unit) {
    const sp = pts.map(toScreen), n = sp.length, head = unit * 0.85, wide = unit * 0.62;
    const dirAt = (i) => { const a = sp[i], b = sp[Math.max(0, i - 3)], dx = a[0] - b[0], dy = a[1] - b[1], l = Math.hypot(dx, dy) || 1; return [dx / l, dy / l]; };
    const tips = [n - 1].concat(pts.half ? [Math.round((n - 1) / 2) + 2] : []);
    const [ux, uy] = dirAt(n - 1), base = [sp[n - 1][0] - ux * head, sp[n - 1][1] - uy * head];
    const line = () => { ctx.beginPath(); ctx.moveTo(sp[0][0], sp[0][1]); for (let i = 1; i < n - 3; i++) ctx.lineTo(sp[i][0], sp[i][1]); ctx.lineTo(base[0], base[1]); };
    const tip = (i) => {
      const [vx, vy] = dirAt(i), e = sp[i], b = [e[0] - vx * head, e[1] - vy * head];
      ctx.beginPath(); ctx.moveTo(e[0] + vx * unit * 0.12, e[1] + vy * unit * 0.12); ctx.lineTo(b[0] - vy * wide, b[1] + vx * wide); ctx.lineTo(b[0] + vy * wide, b[1] - vx * wide); ctx.closePath();
    };
    ctx.save();
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    line(); ctx.strokeStyle = CASING; ctx.lineWidth = Math.max(3, unit * 0.42); ctx.stroke();
    for (const i of tips) { tip(i); ctx.fillStyle = CASING; ctx.strokeStyle = CASING; ctx.lineWidth = Math.max(2, unit * 0.26); ctx.fill(); ctx.stroke(); }
    line(); ctx.strokeStyle = CORE; ctx.lineWidth = Math.max(1.5, unit * 0.2); ctx.stroke();
    for (const i of tips) { tip(i); ctx.fillStyle = CORE; ctx.fill(); }
    ctx.restore();
  }

  // Finger pictures (the finger tricks lesson): a finger is drawn as a rounded bar whose tip lies on one sticker.
  // fingers: [{ at: 'UBR' (the piece, by where it is), d: 'B' (which of its stickers), from: [x, y, z] (where the finger comes from,
  // in cube units: 1.5 is the outside of a 3x3), thumb: true (drawn wider) }]. The cube has no hands: the bar only shows which
  // sticker the finger touches and from which side it comes. fingerSeen says whether that sticker faces the camera (the tests ask).
  const SKIN = '#F4C9A4', SKIN_EDGE = '#3A2414', NAIL = '#FBE6D4';
  function fingerTip(f, e) { const p = namedPos(f.at, e), a = NAMEDIR[f.d]; const t = p.slice(); t[a[0]] += a[1] * 0.5; return { p, t, n: [0, 1, 2].map((i) => (i === a[0] ? a[1] : 0)) }; }
  function fingerSeen(f, e, cam) { const { t, n } = fingerTip(f, e); return n[0] * (cam[0] - t[0]) + n[1] * (cam[1] - t[1]) + n[2] * (cam[2] - t[2]) > 0; }
  function drawFingers(ctx, fingers, e, cam, toScreen, unit) {
    ctx.save();
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    const list = fingers.map((f) => { const { t, n } = fingerTip(f, e), tip = [t[0] + n[0] * 0.12, t[1] + n[1] * 0.12, t[2] + n[2] * 0.12]; const d = [0, 1, 2].reduce((s, i) => s + (tip[i] - cam[i]) * (tip[i] - cam[i]), 0); return { f, tip, d }; })
      .sort((a, b) => b.d - a.d); // far fingers first
    for (const { f, tip } of list) {
      const a = toScreen(f.from), b = toScreen(tip), w = unit * (f.thumb ? 0.74 : 0.6);
      const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, ux = dx / l, uy = dy / l;
      const bar = () => { ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); };
      bar(); ctx.strokeStyle = SKIN_EDGE; ctx.lineWidth = w + Math.max(2, unit * 0.12); ctx.stroke();
      bar(); ctx.strokeStyle = SKIN; ctx.lineWidth = w; ctx.stroke();
      // the nail: a short lighter bar near the tip, so the bar reads as a finger
      ctx.beginPath(); ctx.moveTo(b[0] - ux * w * 0.42, b[1] - uy * w * 0.42); ctx.lineTo(b[0] - ux * w * 0.02, b[1] - uy * w * 0.02);
      ctx.strokeStyle = NAIL; ctx.lineWidth = w * 0.52; ctx.stroke();
    }
    ctx.restore();
  }

  // "Show what moves": a bright outline round the pieces the case is about, a dashed outline where they go, and an arrow.
  // marks: { pieces (from movingPieces), alpha 0..1, pulse 0..1, arrows: bool, dest: bool }
  // Every line is drawn twice, dark and wide under light and thin, so it reads on white, yellow and grey stickers and on any page.
  const CASING = 'rgba(12,14,22,0.92)', CORE = '#ffffff';
  function drawMarks(ctx, marks, g) {
    const u = g.unit;
    const slot = (s, moving) => { // where a sticker place is on screen, and whether it faces the viewer
      const f = FACE_CORNERS[s.d], sp = moving ? g.spin(s.pos) : null;
      let n = f.d, a = f.u, b = f.v, c = s.pos;
      if (sp) { n = sp(n); a = sp(a); b = sp(b); c = sp(c); }
      const fc = [c[0] + n[0] * 0.5, c[1] + n[1] * 0.5, c[2] + n[2] * 0.5];
      const facing = n[0] * (g.cam[0] - fc[0]) + n[1] * (g.cam[1] - fc[1]) + n[2] * (g.cam[2] - fc[2]) > 0.05;
      const at = (p) => g.project(g.view(p));
      const quad = (half) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, y]) => at([fc[0] + (a[0] * x + b[0] * y) * half, fc[1] + (a[1] * x + b[1] * y) * half, fc[2] + (a[2] * x + b[2] * y) * half]));
      return { facing, mid: at(fc), out: at([fc[0] + n[0] * 1.1, fc[1] + n[1] * 1.1, fc[2] + n[2] * 1.1]), quad };
    };
    const outline = (pts) => { ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < 4; i++) ctx.lineTo(pts[i][0], pts[i][1]); ctx.closePath(); };
    const small = g.cubies && g.cubies[0] && g.cubies[0].e > 1; // 4x4 and bigger: the pieces are small, so a thinner outline keeps their colour visible
    const wide = Math.max(small ? 2 : 3.5, u * 0.17), thin = Math.max(small ? 1 : 1.8, u * 0.08);
    const pieces = marks.pieces, srcKeys = new Set();
    for (const p of pieces) for (const s of p.st) srcKeys.add(s.from.pos.join() + '|' + s.from.d);
    ctx.save();
    const aAll = Math.max(0, Math.min(1, marks.alpha)), aArrow = aAll * Math.max(0, Math.min(1, marks.arrowAlpha === undefined ? 1 : marks.arrowAlpha));
    ctx.globalAlpha = aArrow;
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    // 1. dashed outline on the places the pieces go (not where another marked piece already has a solid outline)
    if (marks.dest && aArrow > 0.01) for (const p of pieces) for (const s of p.st) {
      if (srcKeys.has(s.to.pos.join() + '|' + s.to.d)) continue;
      const q = slot(s.to, false);
      if (!q.facing) continue;
      const pts = q.quad(0.45), dash = Math.max(4, u * 0.16);
      outline(pts);
      ctx.setLineDash([]); ctx.strokeStyle = CASING; ctx.lineWidth = wide; ctx.stroke();
      ctx.setLineDash([dash, dash * 0.8]); ctx.strokeStyle = CORE; ctx.lineWidth = thin; ctx.stroke();
      ctx.setLineDash([]);
    }
    // 2. one arrow per piece, from one of its stickers to the place that sticker goes. The arrow is an object fixed to the cube:
    //    its sticker and its arc are chosen once, in 3D, and then only projected, so it turns with the cube and never changes shape.
    if (marks.arrows && aArrow > 0.01) {
      const P = (q) => g.project(g.view(q));
      const face = (t) => { const f = FACE_CORNERS[t.d], n = f.d; return { n, u: f.u, c: [t.pos[0] + n[0] * 0.5, t.pos[1] + n[1] * 0.5, t.pos[2] + n[2] * 0.5] }; };
      const dot = (x, y) => x[0] * y[0] + x[1] * y[1] + x[2] * y[2];
      const chosen = [];
      // when two or three pieces share a colour, the arrows start on that colour, so they read as one group
      if (pieces.length > 1 && pieces.common === undefined) {
        let bestF = null, bestV = -1;
        for (const f of 'UDFBRL') {
          const sts = pieces.map((p) => p.st.find((x) => x.face === f && x.shown));
          if (sts.some((x) => !x)) continue;
          const v = sts.reduce((n, x) => n + (slot(x.from, false).facing ? 2 : 0) + (slot(x.to, false).facing ? 1 : 0), 0);
          if (v > bestV) { bestV = v; bestF = f; }
        }
        pieces.common = bestF;
      }
      for (const p of pieces) {
        if (p.arrow === undefined) {
          let best = null, bestScore = -Infinity;
          for (const st of p.st) {
            const A = face(st.from), B = face(st.to);
            const mid = [(A.c[0] + B.c[0]) / 2, (A.c[1] + B.c[1]) / 2, (A.c[2] + B.c[2]) / 2], d = [B.c[0] - A.c[0], B.c[1] - A.c[1], B.c[2] - A.c[2]], dl = Math.hypot(d[0], d[1], d[2]);
            if (dl < 0.3) continue;
            // in view when first shown beats out of sight; a coloured sticker beats a grey one; staying on one side reads best;
            // and not side by side with an arrow already chosen
            const near = chosen.some((m) => Math.hypot(m.mid[0] - mid[0], m.mid[1] - mid[1], m.mid[2] - mid[2]) < 0.9 && dot(m.d, d) / (m.dl * dl) > 0.85);
            const score = (slot(st.from, false).facing ? 200 : 0) + (slot(st.to, false).facing ? 100 : 0) + (st.shown ? 20 : 0) + (st.from.d === st.to.d ? 10 : 0) + (pieces.common && st.face === pieces.common ? 150 : 0) - (near ? 15 : 0) - dl / 10;
            if (score > bestScore) { bestScore = score; best = { st, A, B, mid, d, dl }; }
          }
          if (best) {
            // the arc lifts off the surface: straight up from one side, out over the edge between two sides, round the outside between opposite sides
            const A = best.A, B = best.B, mid = best.mid;
            let w = [A.n[0] + B.n[0], A.n[1] + B.n[1], A.n[2] + B.n[2]], wl = Math.hypot(w[0], w[1], w[2]), lift = 0.45 * best.dl + 0.35;
            if (wl < 0.1) {
              const k = dot(mid, A.n); w = [mid[0] - A.n[0] * k, mid[1] - A.n[1] * k, mid[2] - A.n[2] * k]; wl = Math.hypot(w[0], w[1], w[2]);
              const h = wl; if (wl < 0.1) { w = A.u; wl = Math.hypot(w[0], w[1], w[2]); }
              lift = 2 * (Math.abs(dot(A.c, A.n)) - h + 0.5);
            }
            const C = [mid[0] + w[0] / wl * lift, mid[1] + w[1] / wl * lift, mid[2] + w[2] / wl * lift];
            const off = (f) => [f.c[0] + f.n[0] * 0.04, f.c[1] + f.n[1] * 0.04, f.c[2] + f.n[2] * 0.04];
            const a3 = off(A), b3 = off(B), line = [];
            for (let i = 0; i <= 20; i++) { const t = i / 20, r = 1 - t; line.push([r * r * a3[0] + 2 * r * t * C[0] + t * t * b3[0], r * r * a3[1] + 2 * r * t * C[1] + t * t * b3[1], r * r * a3[2] + 2 * r * t * C[2] + t * t * b3[2]]); }
            p.arrow = { st: best.st, line, mid, d: best.d, dl: best.dl };
          } else p.arrow = null;
        }
        const ar = p.arrow;
        if (!ar) continue;
        chosen.push(ar);
        const fa = slot(ar.st.from, false).facing, fb = slot(ar.st.to, false).facing;
        if (!fa && !fb) continue; // both ends on the far side
        const pts = ar.line.map(P), A2 = pts[0], B2 = pts[pts.length - 1];
        if (Math.hypot(B2[0] - A2[0], B2[1] - A2[1]) < u * 0.3) continue;
        const head = Math.max(9, u * 0.42);
        let k = pts.length - 2; while (k > 0 && Math.hypot(B2[0] - pts[k][0], B2[1] - pts[k][1]) < head * 0.6) k--; // the line stops inside the head
        const tx = B2[0] - pts[k][0], ty = B2[1] - pts[k][1], tl = Math.hypot(tx, ty) || 1, ux = tx / tl, uy = ty / tl;
        const curve = () => { ctx.beginPath(); ctx.moveTo(A2[0], A2[1]); for (let i = 1; i <= k; i++) ctx.lineTo(pts[i][0], pts[i][1]); ctx.lineTo(B2[0] - ux * head * 0.6, B2[1] - uy * head * 0.6); };
        const tip = (grow) => {
          const h = head + grow, w = h * 0.62;
          ctx.beginPath();
          ctx.moveTo(B2[0] + ux * grow * 0.5, B2[1] + uy * grow * 0.5);
          ctx.lineTo(B2[0] - ux * h - uy * w, B2[1] - uy * h + ux * w);
          ctx.lineTo(B2[0] - ux * h + uy * w, B2[1] - uy * h - ux * w);
          ctx.closePath();
        };
        const dash = fa && fb ? [] : [Math.max(5, u * 0.2), Math.max(4, u * 0.14)]; // one end out of sight: dashed
        ctx.setLineDash(dash);
        curve(); ctx.strokeStyle = CASING; ctx.lineWidth = wide + 1.5; ctx.stroke();
        ctx.setLineDash([]);
        tip(2.5); ctx.fillStyle = CASING; ctx.fill();
        ctx.beginPath(); ctx.arc(A2[0], A2[1], wide * 0.75, 0, Math.PI * 2); ctx.fill();
        ctx.setLineDash(dash);
        curve(); ctx.strokeStyle = CORE; ctx.lineWidth = thin + 0.6; ctx.stroke();
        ctx.setLineDash([]);
        tip(0); ctx.fillStyle = CORE; ctx.fill();
        ctx.beginPath(); ctx.arc(A2[0], A2[1], thin * 0.9, 0, Math.PI * 2); ctx.fill();
      }
    }
    // 3. solid outline round every sticker of the pieces that move, on top; it follows a turning layer and pulses gently
    //    (not for marks.plain: a small picture of a whole side turning shows the arrow only)
    if (marks.plain) { ctx.restore(); return; }
    const pulse = marks.pulse || 0;
    ctx.globalAlpha = aAll;
    const now = new Map();
    for (const c of g.cubies) now.set(c.home.join(), c);
    for (const p of pieces) { const c = now.get(p.home.join()); if (!c) continue; for (let d = 0; d < 6; d++) {
      if (homeDirIndex(c, d) < 0) continue;
      const q = slot({ pos: c.pos, d }, true);
      if (!q.facing) continue;
      const pts = q.quad(0.46);
      if (pulse) { outline(pts); ctx.strokeStyle = 'rgba(255,255,255,' + (0.38 * pulse).toFixed(3) + ')'; ctx.lineWidth = wide + u * 0.22 * pulse; ctx.stroke(); }
      outline(pts); ctx.strokeStyle = CASING; ctx.lineWidth = wide; ctx.stroke();
      outline(pts); ctx.strokeStyle = CORE; ctx.lineWidth = thin; ctx.stroke();
    } }
    ctx.restore();
  }

  // Top-down diagram of the last layer: the U face plus the side stickers around it.
  function drawTop(ctx, w, h, cubies, opts) {
    const colors = SCHEMES[opts.scheme || 'yellow'];
    const mask = opts.mask || 'full';
    const e = cubies ? Math.max(...cubies.map((c) => Math.abs(c.pos[0]))) : 1, n = Math.round(2 * e + 1), ks = Array.from({ length: n }, (_, i) => i - e); // any size (no cube given: a 3x3)
    const pad = w * 0.06, strip = w * 0.1, gap = w * 0.075 / n;
    const cell = (w - 2 * pad - 2 * strip - (n + 1) * gap) / n;
    const x0 = pad + strip + gap, y0 = x0;
    const fill = (letter) => (letter === '-' || !letter ? GREY : colors[letter]);
    const facelet = opts.at || ((cs, p, d, m) => faceletOf(cs, p, d, m)); // opts.at(cubies, pos, dir): stickers from elsewhere (an entered cube)
    const rect = (x, y, rw, rh, col) => {
      const r = Math.min(rw, rh) * 0.18;
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(x, y, rw, rh, r); else ctx.rect(x, y, rw, rh);
      ctx.fillStyle = col;
      ctx.fill();
    };
    for (let i = 0; i < n; i++) {
      const p = ks[i], off = i * (cell + gap);
      for (let j = 0; j < n; j++)
        rect(x0 + off, y0 + j * (cell + gap), cell, cell, fill(facelet(cubies, [p, e, ks[j]], 2, mask)));
      rect(x0 + off, pad, cell, strip, fill(facelet(cubies, [p, e, -e], 5, mask)));                       // back
      rect(x0 + off, y0 + n * (cell + gap), cell, strip, fill(facelet(cubies, [p, e, e], 4, mask)));     // front
      rect(pad, y0 + off, strip, cell, fill(facelet(cubies, [-e, e, p], 1, mask)));                      // left
      rect(x0 + n * (cell + gap), y0 + off, strip, cell, fill(facelet(cubies, [e, e, p], 0, mask)));     // right
    }
  }

  // ---------- cross solver ----------
  const eq = (a, b) => a[0] === b[0] && a[1] === b[1] && a[2] === b[2];
  const zeros = (h) => (h[0] === 0) + (h[1] === 0) + (h[2] === 0);
  const CROSS_HOMES = [[0, -1, 1], [1, -1, 0], [0, -1, -1], [-1, -1, 0]]; // front, right, back, left edge
  const ROTS = (() => { // the 24 ways to hold a cube
    const list = [[1, 0, 0, 0, 1, 0, 0, 0, 1]], seen = new Set([list[0].join()]);
    for (let i = 0; i < list.length; i++) for (const q of QPOS) {
      const m = mulMM(q, list[i]).map((v) => v + 0);
      if (!seen.has(m.join())) { seen.add(m.join()); list.push(m); }
    }
    return list;
  })();

  // placements: 4 entries (front, right, back, left cross edge), each null or
  // { pos: [x,y,z] of the edge, d: direction index the cross-colour sticker faces }.
  // Returns a cube showing just those edges (for the picking screen).
  function crossPickState(placements) {
    const edges = solved().filter((c) => zeros(c.home) === 1);
    const all = solved().filter((c) => zeros(c.home) !== 1);
    const used = new Set();
    const rest = [];
    for (const c of edges) {
      const i = CROSS_HOMES.findIndex((h) => eq(h, c.home));
      const pl = i >= 0 ? placements[i] : null;
      if (pl) {
        c.pos = pl.pos.slice();
        c.rot = ROTS.find((r) => eq(mulMV(r, c.home), pl.pos) && eq(mulMV(r, [0, -1, 0]), DIRS[pl.d]));
        used.add(pl.pos.join());
      } else {
        c.hidden = i >= 0;
        rest.push(c);
      }
    }
    const free = edges.map((c) => c.home).filter((h) => !used.has(h.join()));
    for (const c of rest) {
      const p = free.shift();
      c.pos = p.slice();
      c.rot = ROTS.find((r) => eq(mulMV(r, c.home), p));
    }
    return all.concat(edges);
  }

  // Read the four cross-edge placements out of a cube state.
  function crossPlacements(cubies) {
    return CROSS_HOMES.map((h) => {
      const c = cubies.find((k) => eq(k.home, h));
      const n = mulMV(c.rot, [0, -1, 0]);
      return { pos: c.pos.map((v) => v + 0), d: DIRS.findIndex((v) => eq(v, n)) };
    });
  }

  // Shortest way (fewest face turns) to solve the cross from the given placements. Returns e.g. "F R' D2".
  let crossTable = null;
  function solveCross(placements) {
    if (!crossTable) {
      const ids = new Map(), list = [];
      for (const x of ALL) for (const y of ALL) for (const z of ALL) {
        const p = [x, y, z];
        if (zeros(p) !== 1) continue;
        DIRS.forEach((n, d) => {
          if (n[0] * x + n[1] * y + n[2] * z === 1) { ids.set(p.join() + '|' + d, list.length); list.push({ p, d }); }
        });
      }
      const faces = ['F', 'R', 'U', 'L', 'D', 'B'];
      const turn = faces.map((f) => {
        const [axis, layers, dir] = MOVES[f];
        const Q = dir > 0 ? QPOS[axis] : QNEG[axis];
        return list.map(({ p, d }, id) => {
          if (p[axis] !== layers[0]) return id;
          const p2 = mulMV(Q, p).map((v) => v + 0), n2 = mulMV(Q, DIRS[d]);
          return ids.get(p2.join() + '|' + DIRS.findIndex((v) => eq(v, n2)));
        });
      });
      crossTable = { ids, faces, turn };
    }
    const { ids, faces, turn } = crossTable;
    const code = (s) => s[0] + 24 * (s[1] + 24 * (s[2] + 24 * s[3]));
    const decode = (k) => [k % 24, Math.floor(k / 24) % 24, Math.floor(k / 576) % 24, Math.floor(k / 13824)];
    const start = code(placements.map((pl) => ids.get(pl.pos.join() + '|' + pl.d)));
    const goal = code(CROSS_HOMES.map((h) => ids.get(h.join() + '|3')));
    const parent = new Int32Array(24 * 24 * 24 * 24).fill(-1), via = new Uint8Array(parent.length);
    parent[start] = start;
    let queue = [start];
    while (parent[goal] < 0 && queue.length) {
      const next = [];
      for (const k of queue) {
        const s = decode(k);
        for (let f = 0; f < 6; f++) {
          let t = s;
          for (let n = 0; n < 3; n++) {
            t = t.map((id) => turn[f][id]);
            const kk = code(t);
            if (parent[kk] < 0) { parent[kk] = k; via[kk] = f * 3 + n; next.push(kk); }
          }
        }
      }
      queue = next;
    }
    if (parent[goal] < 0) return null;
    const out = [];
    for (let k = goal; k !== start; k = parent[k]) out.push(faces[Math.floor(via[k] / 3)] + ['', '2', "'"][via[k] % 3]);
    return out.reverse().join(' ');
  }

  // ---------- small lesson pictures ----------
  // A picture is built from a real cube: start solved, do the moves s, then (only for the impossible positions) take one piece out
  // and put it back wrong. fr: { s, mask, top, lit: ['UFR', 'F', ...] (only these pieces in colour, named by where they are now),
  // arrow: 'U' (outline and arrow for the pieces that move), ring: ['UF'] (outline only), flip: 'UF', twist: 'UFR', swap: ['UF', 'UR'],
  // side: 'L' (seen from the front left), under: true (seen from below) }
  const NAMEDIR = { R: [0, 1], L: [0, -1], U: [1, 1], D: [1, -1], F: [2, 1], B: [2, -1] };
  function namedPos(name, e) { if (Array.isArray(name)) return name; const p = [0, 0, 0]; for (const ch of name) { const a = NAMEDIR[ch]; if (a) p[a[0]] = a[1] * e; } return p; }
  // A name for a group of places (big cubes): 'F:c' = the centre pieces of the front, 'UF:e' = the edge pieces between top and front,
  // 'F:c3' = one of them (counted from the top left as you look at that side, row by row), [x, y, z] = one place. Else as namedPos.
  function posList(name, e) {
    if (Array.isArray(name)) return [name];
    const m = /^([RLUDFB]+):([ce])(\d{0,2})$/.exec(name);
    if (!m) return [namedPos(name, e)];
    const fixed = m[1].split('').map((ch) => NAMEDIR[ch]), out = [], inn = [];
    for (let v = -e + 1; v <= e - 1; v++) inn.push(v);
    const free = [0, 1, 2].filter((a) => !fixed.some((f) => f[0] === a));
    const rec = (i, p) => { if (i === free.length) { out.push(p.slice()); return; } for (const v of inn) { p[free[i]] = v; rec(i + 1, p); } };
    const p0 = [0, 0, 0]; for (const [a, s] of fixed) p0[a] = s * e;
    if ((m[2] === 'c' && fixed.length !== 1) || (m[2] === 'e' && fixed.length !== 2)) return [];
    rec(0, p0);
    if (!m[3]) return out;
    // reading order on that side: rows from the top, left to right, as seen looking straight at it (top and bottom: front row at the bottom of U, at the top of D)
    const [a, s] = fixed[0], view = { 0: s > 0 ? [[1, -1], [2, -1]] : [[1, -1], [2, 1]], 1: s > 0 ? [[2, 1], [0, 1]] : [[2, -1], [0, 1]], 2: s > 0 ? [[1, -1], [0, 1]] : [[1, -1], [0, -1]] }[a];
    out.sort((P, Q) => (P[view[0][0]] * view[0][1] - Q[view[0][0]] * view[0][1]) || (P[view[1][0]] * view[1][1] - Q[view[1][0]] * view[1][1]));
    return out[+m[3] - 1] ? [out[+m[3] - 1]] : [];
  }
  function picState(fr) { // fr.n: the cube size (default 3)
    const n = fr.n || 3, e = (n - 1) / 2, c = solved(n);
    if (fr.s) applyMoves(c, parseAlg(fr.s, n));
    const at = (name) => { const p = namedPos(name, e); return c.find((x) => eq(x.pos, p)); };
    const turnAbout = (x, axisDir, times) => { // turn one piece in place about the line from the cube centre through it
      const n = axisDir.map((v) => v / Math.hypot(axisDir[0], axisDir[1], axisDir[2]));
      // the 120 degree turn about a body diagonal (corner) or the 180 degree flip of an edge, as a matrix
      let M;
      if (x.pos.every((v) => v !== 0)) { const [a, b, d] = x.pos.map(Math.sign); M = [0, 0, 0, 0, 0, 0, 0, 0, 0]; // cyclic permutation of the axes, with signs
        M[0 * 3 + 2] = a * d; M[1 * 3 + 0] = b * a; M[2 * 3 + 1] = d * b; }
      else { M = [0, 0, 0, 0, 0, 0, 0, 0, 0]; const ax = x.pos.map((v) => (v ? 1 : 0)); // swap the two non-zero axes
        const i = ax.indexOf(1), j = ax.lastIndexOf(1), k = 3 - i - j; M[k * 3 + k] = -1; M[i * 3 + j] = x.pos[i] * x.pos[j]; M[j * 3 + i] = x.pos[i] * x.pos[j]; }
      for (let t = 0; t < times; t++) x.rot = mulMM(M, x.rot).map((v) => v + 0);
    };
    if (fr.flip) { const x = at(fr.flip); if (x) turnAbout(x, x.pos, 1); }
    if (fr.twist) { const x = at(fr.twist); if (x) turnAbout(x, x.pos, 1); }
    if (fr.swap) { const a = at(fr.swap[0]), b = at(fr.swap[1]); if (a && b) { // two pieces change places, each keeps its colours facing the same way relative to the cube
      const pa = a.pos, pb = b.pos, ra = a.rot, rb = b.rot; a.pos = pb; b.pos = pa; const sa = pa.map(Math.sign), sb = pb.map(Math.sign);
      const R = ROTS.filter((m) => eq(mulMV(m, sa), sb)).sort((m, n) => (n[4] * 9 + n[0] + n[8]) - (m[4] * 9 + m[0] + m[8]))[0]; // keep the top on top: a turn about the up-down line first
      a.rot = mulMM(R, ra).map((v) => v + 0);
      const Ri = transpose(R); b.rot = mulMM(Ri, rb).map((v) => v + 0); } }
    return c;
  }
  // The top seen from above with the two upper rows of every side folded out, so each side's centre shows next to the top edge.
  function drawNet(ctx, w, h, cubies, opts) {
    const e = Math.max(...cubies.map((c) => Math.abs(c.pos[0]))), n = Math.round(2 * e + 1), ks = Array.from({ length: n }, (_, i) => i - e), e2 = e - 1; // any size: the top and the 2 rows under it
    const colors = SCHEMES[opts.scheme || 'yellow'], mask = opts.mask || 'full', ring = [].concat(...(opts.ring || []).map((q) => posList(q, e))).map((p) => p.join());
    const gap = w * 0.018 * 3 / n, cell = (w - (n + 5) * gap) / (n + 4);
    const at = (col, row) => [gap + col * (cell + gap), gap + row * (cell + gap)];
    const cells = []; // [col, row, pos, dir]
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) cells.push([2 + i, 2 + j, [ks[i], e, ks[j]], 2]);
    for (let i = 0; i < n; i++) {
      cells.push([2 + i, 1, [ks[i], e, -e], 5], [2 + i, 0, [ks[i], e2, -e], 5]); // back: top row, the row under it
      cells.push([2 + i, n + 2, [ks[i], e, e], 4], [2 + i, n + 3, [ks[i], e2, e], 4]); // front
      cells.push([1, 2 + i, [-e, e, ks[i]], 1], [0, 2 + i, [-e, e2, ks[i]], 1]); // left
      cells.push([n + 2, 2 + i, [e, e, ks[i]], 0], [n + 3, 2 + i, [e, e2, ks[i]], 0]); // right
    }
    for (const [cx, cy, pos, d] of cells) {
      const f = facelet(cubies, pos, d, mask), [x, y] = at(cx, cy), r = cell * 0.18;
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(x, y, cell, cell, r); else ctx.rect(x, y, cell, cell);
      ctx.fillStyle = !f || f === '-' ? GREY : colors[f];
      ctx.fill();
      if (ring.includes(pos.join())) { ctx.lineJoin = 'round'; ctx.strokeStyle = 'rgba(12,14,22,0.92)'; ctx.lineWidth = Math.max(2.5, cell * 0.26); ctx.stroke(); ctx.strokeStyle = '#ffffff'; ctx.lineWidth = Math.max(1.2, cell * 0.11); ctx.stroke(); }
    }
  }
  function drawPic(ctx, w, h, fr, scheme) {
    const c = picState(fr), mask = fr.mask || 'full', size = fr.n || 3, e = (size - 1) / 2;
    if (fr.lit) { const keep = [].concat(...fr.lit.map((n) => posList(n, e))).map((p) => p.join()); for (const x of c) if (!keep.includes(x.pos.join())) x.hidden = true; }
    if (fr.top === 'net') { drawNet(ctx, w, h, c, { scheme, mask, ring: fr.ring }); return c; }
    if (fr.top) { drawTop(ctx, w, h, c, { scheme, mask }); return c; }
    const o = { yaw: fr.yaw != null ? fr.yaw : fr.side === 'L' ? 0.6 : fr.side === 'B' ? -2.54 : -0.6, pitch: fr.pitch != null ? fr.pitch : fr.under ? -0.5 : 0.5, scheme, mask, zoom: fr.zoom || 1.0 };
    if (fr.fingers) o.fingers = fr.fingers; // the finger tricks lesson: which sticker a finger touches
    if (fr.turn) { // one turn: the layer lit, the rest grey (unless full), and one big arrow round that layer
      const mv = parseAlg(fr.turn, size)[0];
      o.turn = mv; if (!fr.full) o.lit = mv;
      c.turn = { mv, cam: camAt(o.yaw, o.pitch, e), pts: turnArrow(mv, e, camAt(o.yaw, o.pitch, e)) };
      draw3D(ctx, w, h, c, o);
      return c;
    }
    let pieces = [];
    if (fr.arrow) pieces = movingPieces(c, parseAlg(fr.arrow, size), mask).filter((p) => { const x = c.find((y) => eq(y.home, p.home)); return x && !x.hidden; });
    if (pieces.length > 3) { // a whole layer turns: outline it, but draw one arrow only, on a piece whose move is easy to see
      const seen = fr.side === 'L' ? [1, 2, 4] : fr.under ? [0, 3, 4] : [0, 2, 4];
      const score = (p) => Math.max(...p.st.map((x) => (seen.includes(x.from.d) ? 2 : 0) + (seen.includes(x.to.d) ? 2 : 0) + (x.from.d !== x.to.d ? 1 : 0))) + (p.kind === 1 ? 0.5 : 0);
      pieces = [pieces.reduce((a, p) => (score(p) > score(a) ? p : a))];
      pieces.layer = true;
    }
    if (fr.ring) for (const p of [].concat(...fr.ring.map((n) => posList(n, e)))) { const x = c.find((y) => eq(y.pos, p)); if (x) pieces.push({ home: x.home, st: [] }); }
    if (pieces.length) o.marks = { pieces, alpha: 1, arrows: !!fr.arrow, dest: !!fr.arrow && !pieces.layer, plain: !!pieces.layer };
    draw3D(ctx, w, h, c, o);
    return c;
  }

  // The top pieces that are in their right place: a top-colour piece whose side colours match the bottom piece right under it
  // (it may still be turned the wrong way). Used by the 2x2 course, step 2. Works however the whole cube is turned round the top.
  function topPlaced(state, n) {
    const e = (n - 1) / 2, near = (a, b) => Math.abs(a - b) < 0.01;
    return state.filter((x) => near(x.pos[1], e) && near(x.home[1], e) && Math.abs(x.pos[0]) === e && Math.abs(x.pos[2]) === e &&
      state.some((b) => near(b.pos[1], -e) && near(b.pos[0], x.pos[0]) && near(b.pos[2], x.pos[2]) && near(b.home[0], x.home[0]) && near(b.home[2], x.home[2])));
  }

  const api = {
    topPlaced,
    picState, drawPic, turnArrow, camAt, posList, stickerShown,
    fingerSeen,
    crossPickState, crossPlacements, solveCross,
    parseAlg, invertMove, invertMoves, solved, clone, applyMove, applyMoves, facelet,
    isSolvedOriented, looksSolved, normalize, startState, draw3D, drawTop, SCHEMES, movingPieces,
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.Cube = api;
})(typeof window !== 'undefined' ? window : globalThis);
