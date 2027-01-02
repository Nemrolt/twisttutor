// A step clip: a short "video" made live on the site's own 3D cube. A scene (camera, slow turns, lights, small sounds, captions)
// plays together with one voice file. Nothing is filmed: the clip is a list of timings, so it stays sharp at every size,
// weighs little, and another language only needs another voice file and its timing list (tools/clip-audio.mjs makes both).
//   TTClip.open({ id: 'b3-find', pic: <the course's picture entry>, title, scheme, base: <address of the site's root>, lang })
// The scene of a clip is a function of the time: draw(t) always gives the same picture for the same t. The voice file is the clock.
(function () {
  'use strict';
  const C = window.Cube;
  const tr = (text) => (window.i18n ? window.i18n.t(text) : text);
  const clamp = (x) => Math.max(0, Math.min(1, x));
  const ease = (f) => { f = clamp(f); return f < 0.5 ? 2 * f * f : 1 - Math.pow(-2 * f + 2, 2) / 2; };
  const ramp = (t, a, b) => ease((t - a) / (b - a)); // 0 before a, 1 after b
  const band = (t, a, b, fade) => Math.min(ramp(t, a, a + fade), 1 - ramp(t, b, b + fade)); // 1 between a and b
  const pop = (t, t0) => (t < t0 || t > t0 + 0.9 ? 0 : Math.sin(Math.PI * Math.pow((t - t0) / 0.9, 0.55))); // a quick swell that settles
  const F = 4, U = 2; // the numbers of the front and the top side in cube.js (R L U D F B)
  const key = (p) => p.join();
  const SLOT_UF = [[-0.5, 1.5, 0.5], [0.5, 1.5, 0.5], [0.5, 1.5, 1.5], [0.5, 0.5, 1.5], [-0.5, 0.5, 1.5], [-0.5, 1.5, 1.5]]; // the outline of the place at the top front (its top tile and its front tile)

  // ---------- the scenes ----------
  // A scene gets the timing list T (lines and cues of the voice file) and the course's own picture entry, and gives back
  // at(t): what the cube looks like at time t. Every time in it hangs on a cue of the voice, so a new voice moves the scene with it.
  // lights: groups of tiles that are lit together. Each group gets ONE frame round all its tiles (never frame over frame).
  //   { tiles: [{ home } (every tile of that piece) or { pos, d } (one tile)], a: 0..1, pop: 0..1 (swell), sheen: 0..1 (a band of light passing over) }
  const SCENES = {
    // Beginner course, Step 3: find the edge with no yellow, turn the top until it matches, the upside-down T.
    'b3-find': function (T, pic, look) {
      const q = T.cues, A = T.lines[0], B = T.lines[1], Cn = T.lines[2];
      const start = C.solved(3); C.applyMoves(start, C.parseAlg(pic.f[0].s, 3)); // the course's first picture: the edge is on the left
      const mv = C.parseAlg(pic.f[0].arrow, 3)[0]; // the turn the course shows there
      const end = C.clone(start); C.applyMove(end, mv); // the course's second picture: the upside-down T
      const edge = start.find((c) => key(c.pos) === '-1,1,0').home; // the edge with no yellow
      const tee = [[-1, -1, 1], [0, -1, 1], [1, -1, 1], [0, 0, 1], [0, 1, 1]];
      const found = A.t1 + 0.05, zoomIn = A.t1, zoomOut = A.t1 + 2.0, zoomEnd = A.t1 + 2.7;
      const turn0 = q.turn + 0.85, turn1 = Math.max(q.match + 0.35, turn0 + 1.8), match = turn1 + 0.14, centre = Math.max(q.centre, match + 0.2);
      const cam = [[0, -0.6, 0.5], [A.t0, -0.6, 0.5], [q.noyellow, 0.75, 0.55], [zoomEnd, 0.75, 0.55], [B.t0 + 0.8, -0.5, 0.5], [Cn.t0, -0.5, 0.5], [Cn.t0 + 1.7, 0, 0.22], [T.length, 0, 0.22]];
      // while the top turns it ticks like an old machine: one tick for every sixth of the way (the turn is slow at both ends, so are the ticks)
      const ticks = [1, 2, 3, 4, 5].map((k) => { const f = k / 6, x = f < 0.5 ? Math.sqrt(f / 2) : 1 - Math.sqrt((1 - f) / 2); return { t: turn0 + (turn1 - turn0) * x, name: 'tick' }; });
      return {
        length: T.length,
        sounds: [...ticks, { t: A.t0, name: 'whooshLong' }, { t: zoomIn, name: 'whoosh' }, { t: found + 0.25, name: 'found' }, { t: zoomEnd, name: 'whoosh' },
          { t: turn1 - 0.03, name: 'click' }, { t: match, name: 'match' }, { t: Cn.t0, name: 'whooshLong' }, { t: q.tee, name: 'shape' }],
        at(t) {
          const o = { cubies: t >= turn1 ? end : start, anim: null, lights: [], ghost: null, black: !!look.black, soft: look.soft !== false };
          let i = 0; while (i < cam.length - 2 && t >= cam[i + 1][0]) i++;
          const f = ramp(t, cam[i][0], cam[i + 1][0]);
          o.yaw = cam[i][1] + (cam[i + 1][1] - cam[i][1]) * f; o.pitch = cam[i][2] + (cam[i + 1][2] - cam[i][2]) * f;
          // a little zoom on the edge once it is found, then back out
          const z = Math.min(ramp(t, zoomIn, zoomIn + 0.7), 1 - ramp(t, zoomOut, zoomEnd));
          o.zoom = 1 + 0.55 * z; o.focus = { pos: [-1, 1, 0], d: U, k: 0.8 * z };
          // the slow turn of the top; a dashed frame shows the place the edge goes to, until it arrives there
          const g = t < turn0 ? 0 : ease((t - turn0) / (turn1 - turn0));
          if (t >= turn0 && t < turn1) o.anim = { axis: mv.axis, layers: mv.layers, angle: mv.q * Math.PI / 2 * g };
          const way = Math.min(ramp(t, q.turn, q.turn + 0.5), 1 - ramp(t, turn1 - 0.35, turn1 - 0.05));
          if (way > 0.01) o.ghost = { place: SLOT_UF, a: way, beat: 0.5 + 0.5 * Math.sin((t - q.turn) * 5) };
          // what stays bright: the top layer, then only the edge, the top layer and the front centre while it turns, the edge and that centre
          // at the match, at the end only the T. Each part starts exactly while the one before ends, so a tile that is dark in both
          // stays dark in between (nothing gets bright again for a moment). From the first highlight on the rest stays dimmed to the end.
          const teeKeys = tee.map(key), isEdge = (c) => key(c.home) === key(edge), mid = (c, d) => d === F && key(c.pos) === '0,0,1', depth = look.black ? 1 : 0.64;
          const ph = [[q.top, q.noyellow, (c) => c.pos[1] === 1], [q.noyellow, q.turn, isEdge], [q.turn, turn1, (c, d) => c.pos[1] === 1 || mid(c, d)],
            [turn1, q.tee - 0.1, (c, d) => isEdge(c) || mid(c, d)], [q.tee - 0.1, 1e9, (c, d) => d === F && teeKeys.includes(key(c.pos))]].map((p) => [band(t, p[0], p[1], 0.35), p[2]]);
          o.dim = (c, d) => { let all = 0, lit = 0; for (const [s, keep] of ph) { all += s; if (keep(c, d)) lit += s; } return depth * Math.max(0, Math.min(1, all) - Math.min(1, lit)); };
          // the edge is lit from the moment it is found until it has arrived
          const eA = Math.min(ramp(t, q.noyellow, q.noyellow + 0.35), 1 - ramp(t, turn1 + 0.25, turn1 + 0.6)); // it goes only after the frame of the match is fully there
          if (eA > 0.01) o.lights.push({ tiles: [{ home: edge }], a: eA, pop: Math.max(pop(t, found + 0.25), 0.6 * pop(t, found + 0.95)), sheen: clamp((t - found - 0.25) / 0.8) });
          // the match: the front colour of the edge, then the centre below it joins the same frame
          const mA = Math.min(ramp(t, turn1, turn1 + 0.25), 1 - ramp(t, q.tee + 0.3, q.tee + 0.7)); // it goes only after the frame of the T is fully there
          if (mA > 0.01) o.lights.push({ tiles: t >= centre ? [{ pos: [0, 1, 1], d: F }, { pos: [0, 0, 1], d: F }] : [{ pos: [0, 1, 1], d: F }], a: mA, pop: Math.max(pop(t, match), pop(t, centre)), sheen: clamp((t - centre) / 0.8) });
          // the upside-down T: one frame round all five tiles
          if (t >= q.tee - 0.1) o.lights.push({ tiles: tee.map((p) => ({ pos: p, d: F })), a: ramp(t, q.tee - 0.1, q.tee + 0.3), pop: pop(t, q.tee), sheen: clamp((t - q.tee) / 1.0) });
          return o;
        },
      };
    },
  };

  // ---------- scenes made of "shots": one move per shot, shown from a fitting side ----------
  // A shot starts from the solved cube (the picture fades from one shot to the next, like a cut in a film). Its parts, all optional but mv:
  //   { t0, t1, mv, d: the side that turns (its number), label: the letter shown in the corner, before: the letter shown before tFace,
  //     tFace: when the side lights up, tTurn + dur: the slow turn, row + rowD: the three tiles the voice talks about ("its top"),
  //     cam(t): [yaw, pitch], quiet: the side is lit from the start (no bell) }
  function shotScene(T, shots) {
    const base = C.solved(3), sounds = [];
    shots.forEach((s, i) => {
      s.end = C.clone(base); C.applyMove(s.end, s.mv);
      s.first = i === 0; s.last = i === shots.length - 1;
      s.inLayer = (c) => s.mv.layers.indexOf(c.pos[s.mv.axis]) >= 0;
      s.face = base.filter(s.inLayer).map((c) => ({ home: c.home, hd: s.d })); // on the solved cube a tile's own side is the side it shows
      s.rowTiles = (s.row || []).map((p) => ({ home: p, hd: s.rowD }));
      if (s.tTurn == null) s.tTurn = 1e9;
      if (!s.first) sounds.push({ t: Math.max(0, s.t0 - 0.1), name: 'whoosh' });
      if (!s.quiet) sounds.push({ t: s.tFace, name: 'note' });
      if (s.tTurn < 1e8) {
        const n = Math.abs(s.mv.q) === 2 ? 6 : 4; // a tick for every part of the way; a half turn has more
        for (let k = 1; k < n; k++) { const f = k / n, x = f < 0.5 ? Math.sqrt(f / 2) : 1 - Math.sqrt((1 - f) / 2); sounds.push({ t: s.tTurn + s.dur * x, name: 'tick' }); }
        sounds.push({ t: s.tTurn + s.dur - 0.03, name: 'click' });
      }
    });
    return {
      length: T.length, sounds,
      at(t) {
        let s = shots[0]; for (const x of shots) if (t >= x.t0 - 0.08) s = x;
        const turn1 = s.tTurn + s.dur, o = { cubies: t >= turn1 ? s.end : base, anim: null, lights: [], ghost: null, soft: true, zoom: 1, focus: null };
        if (t >= s.tTurn && t < turn1) o.anim = { axis: s.mv.axis, layers: s.mv.layers, angle: s.mv.q * Math.PI / 2 * ease((t - s.tTurn) / s.dur) };
        const cam = s.cam ? s.cam(t) : [-0.6, 0.5]; o.yaw = cam[0]; o.pitch = cam[1];
        o.fade = Math.min(s.first ? 1 : ramp(t, s.t0 - 0.08, s.t0 + 0.25), s.last ? 1 : 1 - ramp(t, s.t1 - 0.45, s.t1 - 0.1));
        const lit = s.quiet ? 1 : ramp(t, s.tFace, s.tFace + 0.35);
        o.dim = (c) => (s.inLayer(c) ? 0 : 0.64 * lit);
        const hasRow = s.rowTiles.length > 0;
        const fA = Math.min(lit, hasRow ? 1 - ramp(t, s.tTurn, s.tTurn + 0.3) : 1); // the frame of the row is fully there before the frame of the side goes
        if (fA > 0.01) o.lights.push({ tiles: s.face, a: fA, pop: s.quiet ? 0 : pop(t, s.tFace), sheen: 0 });
        if (hasRow) { const rA = ramp(t, s.tTurn - 0.35, s.tTurn - 0.05); if (rA > 0.01) o.lights.push({ tiles: s.rowTiles, a: rA, pop: pop(t, s.tTurn - 0.3), sheen: 0 }); }
        const after = s.quiet || t >= s.tFace;
        o.badge = { text: after ? s.label : s.before || '', pop: s.quiet ? 0 : pop(t, s.tFace) };
        return o;
      },
    };
  }
  const R = 0, L = 1, D = 3, B = 5;
  const VIEW = { F: [-0.6, 0.5], R: [-0.6, 0.5], U: [-0.6, 0.5], L: [0.6, 0.5], D: [-0.6, -0.5] };
  // the three tiles each line of the course talks about ("its top goes to the right", "its front goes up" ...)
  const ROW = {
    F: [[[-1, 1, 1], [0, 1, 1], [1, 1, 1]], F], R: [[[1, 1, 1], [1, 0, 1], [1, -1, 1]], R], U: [[[-1, 1, 1], [0, 1, 1], [1, 1, 1]], U],
    L: [[[-1, 1, 1], [-1, 0, 1], [-1, -1, 1]], L], D: [[[-1, -1, 1], [0, -1, 1], [1, -1, 1]], D], B: [[[-1, 1, -1], [0, 1, -1], [1, 1, -1]], U],
  };
  const SIDE = { F, R, U, L, D, B };
  // Beginner course, before you start: the six moves F R U L D B, one shot each (the course's pictures give the moves).
  SCENES['b0-moves'] = function (T, pic) {
    const q = T.cues;
    return shotScene(T, pic.f.map((fr, i) => {
      const name = fr.turn, mv = C.parseAlg(name, 3)[0], tFace = q['f' + i], tTurn = q['r' + i], t0 = T.lines[i].t0, t1 = i + 1 < T.lines.length ? T.lines[i + 1].t0 : T.length;
      const s = { t0, t1, mv, d: SIDE[name], label: name, tFace, tTurn, dur: 1.9, row: ROW[name][0], rowD: ROW[name][1], cam: () => VIEW[name] };
      // the back: first seen from behind, then from above and the front, because the course says which way its top goes "seen from the front"
      if (name === 'B') s.cam = (t) => { const f = ramp(t, tFace + 1.0, tTurn - 0.15); return [-2.54 + (-0.45 + 2.54) * f, 0.5 + 0.5 * f]; };
      return s;
    }));
  };
  // Beginner course, before you start: the dash (R') and the 2 (R2).
  SCENES['b0-prime'] = function (T) {
    const q = T.cues, ln = T.lines, P = (m) => C.parseAlg(m, 3)[0];
    return shotScene(T, [
      { t0: ln[0].t0, t1: ln[1].t0, mv: P("R'"), d: R, before: 'R', label: "R'", tFace: q.dash },
      { t0: ln[1].t0, t1: ln[2].t0, mv: P("R'"), d: R, label: "R'", tFace: q.f1, tTurn: q.r1, dur: 1.9, row: ROW.R[0], rowD: R },
      { t0: ln[2].t0, t1: q.both, mv: P('R2'), d: R, label: 'R2', tFace: q.two, tTurn: q.twice + 0.1, dur: Math.max(1.6, Math.min(2.4, q.both - 0.6 - (q.twice + 0.1))) }, // done before the picture fades to the other way
      { t0: q.both, t1: T.length, mv: P("R2'"), d: R, label: 'R2', quiet: true, tTurn: q.both + 0.5, dur: 2.3 }, // the half turn the other way: it ends the same
    ]);
  };

  // ---------- scenes told as a small story: a real position, the camera, slow turns, what is lit, what is dimmed ----------
  // story(T, parts): each part starts from its own position (the picture fades between parts). A part:
  //   { t0, t1, start: the moves that build the position, mask: the course's mask for this step (grey tiles),
  //     cam: [[t, yaw, pitch], ...], zooms: [{ t0, out, focus: { pos, d } }],
  //     turns: [{ alg, t0, dur }] (an alg of several moves is split evenly; each move ticks and clicks), showMoves: the letter of the move in the corner,
  //     phases: [[t, keep(c, d)], ...] what stays bright from t on (each phase starts exactly while the one before ends: nothing flashes bright in between),
  //     lights: [{ tiles, t0, t1, pops: [t, ...], sheen: t }], ghosts: [{ place, t0, t1 }] (a dashed frame on the place a piece goes to),
  //     sounds: [{ t, name }] }
  const NORMAL = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
  function slot(p) { // the outline of an edge place (its two tiles), for a ghost frame
    const ax = [0, 1, 2].filter((i) => p[i] !== 0), f = [0, 1, 2].find((i) => p[i] === 0), na = [0, 0, 0], nb = [0, 0, 0], uf = [0, 0, 0];
    na[ax[0]] = p[ax[0]]; nb[ax[1]] = p[ax[1]]; uf[f] = 1;
    const e = p.map((v, i) => v + 0.5 * na[i] + 0.5 * nb[i]), pt = (a, b, s) => e.map((v, i) => v - a * na[i] - b * nb[i] + s * 0.5 * uf[i]);
    return [pt(0, 1, -1), pt(0, 1, 1), pt(0, 0, 1), pt(1, 0, 1), pt(1, 0, -1), pt(0, 0, -1)];
  }
  const build = (moves) => { const c = C.solved(3); if (moves) C.applyMoves(c, C.parseAlg(moves, 3)); return c; };
  const homeAt = (state, p) => state.find((c) => key(c.pos) === key(p)).home;
  function story(T, parts) {
    const sounds = [];
    parts.forEach((p, i) => {
      p.first = i === 0; p.last = i === parts.length - 1;
      p.base = p.base || build(p.start);
      p.moves = [];
      for (const tn of p.turns || []) { const ms = C.parseAlg(tn.alg, 3), each = tn.dur / ms.length; ms.forEach((mv, j) => p.moves.push({ mv, quiet: tn.quiet, label: tn.label, a: tn.t0 + j * each, b: tn.t0 + (j + 1) * each - (ms.length > 1 ? Math.min(0.28, each * 0.25) : 0) })); }
      p.states = [p.base];
      for (const m of p.moves) { const s = C.clone(p.states[p.states.length - 1]); C.applyMove(s, m.mv); p.states.push(s); }
      for (const m of p.moves) {
        if (m.quiet) continue;
        const n = Math.abs(m.mv.q) === 2 ? 6 : 4;
        for (let k = 1; k < n; k++) { const f = k / n, x = f < 0.5 ? Math.sqrt(f / 2) : 1 - Math.sqrt((1 - f) / 2); sounds.push({ t: m.a + (m.b - m.a) * x, name: 'tick' }); }
        sounds.push({ t: m.b - 0.03, name: 'click' });
      }
      if (!p.first) sounds.push({ t: Math.max(0, p.t0 - 0.1), name: 'whoosh' });
      for (const s of p.sounds || []) sounds.push(s);
    });
    sounds.sort((a, b) => a.t - b.t);
    return {
      length: T.length, sounds,
      at(t) {
        let p = parts[0]; for (const x of parts) if (t >= x.t0 - 0.08) p = x;
        let k = 0, cur = null; for (const m of p.moves) { if (t >= m.b) k++; else if (t >= m.a) cur = m; }
        const o = { cubies: p.states[k], anim: null, lights: [], ghost: null, soft: true, zoom: 1, focus: null, mask: 'full' }; // always the whole cube in colour (the owner's wish): what is not talked about is dimmed, never grey
        if (cur) o.anim = { axis: cur.mv.axis, layers: cur.mv.layers, angle: cur.mv.q * Math.PI / 2 * ease((t - cur.a) / (cur.b - cur.a)) };
        const cam = p.cam; let i = 0; while (i < cam.length - 2 && t >= cam[i + 1][0]) i++;
        const nx = cam[Math.min(i + 1, cam.length - 1)], f = cam.length > 1 ? ramp(t, cam[i][0], nx[0]) : 0;
        o.yaw = cam[i][1] + (nx[1] - cam[i][1]) * f; o.pitch = cam[i][2] + (nx[2] - cam[i][2]) * f;
        for (const zm of p.zooms || []) { const z = Math.min(ramp(t, zm.t0, zm.t0 + 0.7), 1 - ramp(t, zm.out, zm.out + 0.7)); if (z > 0.001) { o.zoom = 1 + 0.5 * z; o.focus = { pos: zm.focus.pos, d: zm.focus.d, k: 0.8 * z }; } }
        const ph = (p.phases || []).map((x, j, all) => [band(t, x[0], j + 1 < all.length ? all[j + 1][0] : 1e9, 0.35), x[1]]);
        o.dim = (c, d) => { let all = 0, lit = 0; for (const [s, keep] of ph) { all += s; if (keep(c, d)) lit += s; } return 0.64 * Math.max(0, Math.min(1, all) - Math.min(1, lit)); };
        for (const l of p.lights || []) {
          const a = Math.min(ramp(t, l.t0, l.t0 + 0.3), 1 - ramp(t, l.t1, l.t1 + 0.3));
          if (a > 0.01) o.lights.push({ tiles: l.tiles, a, pop: Math.max(0, ...(l.pops || []).map((x) => pop(t, x))), sheen: l.sheen == null ? 0 : clamp((t - l.sheen) / 0.8) });
        }
        for (const g of p.ghosts || []) { const a = Math.min(ramp(t, g.t0, g.t0 + 0.5), 1 - ramp(t, g.t1 - 0.35, g.t1 - 0.05)); if (a > 0.01) o.ghost = { place: g.place, a, beat: 0.5 + 0.5 * Math.sin((t - g.t0) * 5) }; }
        if (p.extra) p.extra(t, o);
        if (p.showMoves && cur) o.badge = { text: (cur.label || cur.mv.text).trim(), pop: pop(t, cur.a) };
        o.fade = Math.min(p.first ? 1 : ramp(t, p.t0 - 0.08, p.t0 + 0.25), p.last ? 1 : 1 - ramp(t, p.t1 - 0.45, p.t1 - 0.1));
        return o;
      },
    };
  }
  // Step 1 is the first step: the rest of the cube is mixed up (MIX moves every piece but the white edges and the centres), so it does not look half solved
  const MIX = "R U R' U2 L' U L U' B U B' U F' U2 F R' U' R U2 L U' L' B' U B U' F U F' ";
  const isAt = (p, dd) => { const k = key(p); return (c, d) => d === dd && key(c.pos) === k; };
  // Beginner course, Step 1: a white edge in the bottom layer. Turn the bottom under its colour, then turn that side twice.
  SCENES['b1-bottom'] = function (T) {
    const q = T.cues, ln = T.lines, base = build(MIX + 'z2 F2 D'), E = homeAt(base, [1, -1, 0]), isE = (c) => key(c.home) === key(E);
    const Fc = isAt([0, 0, 1], F), Uc = isAt([0, 1, 0], U);
    const found = q.bottom + 0.7, zo = ln[0].t1 + 1.2, d0 = q.turnb + 0.9, d1 = Math.max(q.under + 0.4, d0 + 1.8), up0 = ln[2].t0 - 0.1, f0 = Math.max(q.twice + 0.9, up0 + 1.1), f1 = f0 + 2.4;
    return story(T, [{
      t0: 0, t1: T.length, base, mask: 'cross',
      cam: [[0, -0.6, 0.5], [ln[0].t0, -0.6, 0.5], [found - 0.1, -0.7, -0.32], [up0, -0.7, -0.32], [up0 + 1.0, -0.6, 0.5]],
      zooms: [{ t0: found, out: zo, focus: { pos: [1, -1, 0], d: R } }],
      turns: [{ alg: "D'", t0: d0, dur: d1 - d0 }, { alg: 'F2', t0: f0, dur: 2.4 }],
      phases: [[q.bottom, (c) => c.pos[1] === -1], [found, isE], [q.turnb, (c, d) => c.pos[1] === -1 || Fc(c, d)], [d1, (c, d) => isE(c) || Fc(c, d)], [q.twice, (c, d) => c.pos[2] === 1 || Uc(c, d)], [f1, (c, d) => isE(c) || Uc(c, d)]],
      lights: [{ tiles: [{ home: E }], t0: found, t1: d1 + 0.3, pops: [found + 0.2, q.other + 0.15], sheen: q.other + 0.15 },
        { tiles: [{ pos: [0, -1, 1], d: F }, { pos: [0, 0, 1], d: F }], t0: d1, t1: q.twice + 0.55, pops: [d1 + 0.14], sheen: d1 + 0.14 },
        { tiles: [{ home: E }], t0: q.twice + 0.25, t1: f1 + 0.3 },
        { tiles: [{ pos: [0, 1, 1], d: U }, { pos: [0, 1, 0], d: U }], t0: f1, t1: 1e9, pops: [f1 + 0.15], sheen: f1 + 0.15 }],
      ghosts: [{ place: slot([0, -1, 1]), t0: q.turnb, t1: d1 }],
      sounds: [{ t: ln[0].t0, name: 'whooshLong' }, { t: found + 0.2, name: 'found' }, { t: d1 + 0.14, name: 'match' }, { t: up0, name: 'whooshLong' }, { t: f1 + 0.15, name: 'shape' }],
    }]);
  };
  // Beginner course, Step 1: the edge came up flipped (white faces out to the side). F U' R U turns it the right way.
  SCENES['b1-flip'] = function (T) {
    const q = T.cues, ln = T.lines, base = build(MIX + "z2 U' R' U F'"), E = homeAt(base, [0, 1, 1]), isE = (c) => key(c.home) === key(E), Uc = isAt([0, 1, 0], U);
    const alg = "F U' R U", ms = C.parseAlg(alg, 3), m0 = ln[1].t1 + 0.25, dur = 1.3 * ms.length, m1 = m0 + dur;
    const layer = (mv) => (c) => mv.layers.indexOf(c.pos[mv.axis]) >= 0 || isE(c);
    return story(T, [{
      t0: 0, t1: T.length, base, mask: 'cross', showMoves: true,
      cam: [[0, -0.6, 0.5]],
      zooms: [{ t0: q.white - 0.2, out: ln[0].t1 + 0.9, focus: { pos: [0, 1, 1], d: F } }],
      turns: [{ alg, t0: m0, dur }],
      phases: [[q.white - 0.2, isE], ...ms.map((mv, i) => [m0 + i * 1.3 - 0.15, layer(mv)]), [m1 - 0.2, (c, d) => isE(c) || Uc(c, d)]],
      lights: [{ tiles: [{ home: E }], t0: q.white - 0.2, t1: m1 + 0.1, pops: [q.white, q.flipped], sheen: q.flipped },
        { tiles: [{ pos: [0, 1, 1], d: U }, { pos: [0, 1, 0], d: U }], t0: m1 - 0.2, t1: 1e9, pops: [q.up], sheen: q.up }],
      sounds: [{ t: q.white - 0.2, name: 'whoosh' }, { t: q.white, name: 'found' }, { t: q.up, name: 'shape' }],
    }]);
  };
  // Beginner course, Step 1: a white edge in the middle layer (R' D' R), and a white edge on top in the wrong place (turn that side twice).
  SCENES['b1-other'] = function (T) {
    const q = T.cues, ln = T.lines;
    const b1 = build(MIX + "z2 B2 D2 R' D R"), E1 = homeAt(b1, [1, 0, 1]), is1 = (c) => key(c.home) === key(E1); // this edge belongs at the back: no single turn puts it right, so the three moves are really needed
    const b2 = build(MIX + 'z2 F2 D R2'), E2 = homeAt(b2, [1, 1, 0]), is2 = (c) => key(c.home) === key(E2), Rc = isAt([1, 0, 0], R);
    const alg = "R' D' R", ms = C.parseAlg(alg, 3), m0 = ln[1].t1 + 0.25, dur = 1.3 * ms.length, m1 = m0 + dur;
    const layer = (mv, isE) => (c) => mv.layers.indexOf(c.pos[mv.axis]) >= 0 || isE(c);
    const r0 = q.twice + 0.8, r1 = r0 + 2.4;
    // "why not one turn": the turn is shown, the white edges that are already right are lit and get moved away, then the turn goes back
    const why = (line, base, E, isE, turn, back, good, tw) => {
      const isG = (c) => good.some((g) => key(c.home) === key(g)), x0 = tw + 0.2, x1 = x0 + 3.6;
      return {
        t0: line.t0, t1: line.t1 + 1.6, base, mask: 'cross', showMoves: true, cam: [[line.t0, -0.6, 0.55]],
        turns: [{ alg: turn, t0: x0, dur: 1.4 }, { alg: back, t0: x0 + 2.3, dur: 1.3 }],
        phases: [[line.t0 + 0.3, isE], [x0 - 0.5, (c) => isE(c) || isG(c)]],
        lights: [{ tiles: [{ home: E }], t0: line.t0 + 0.3, t1: 1e9, pops: [line.t0 + 0.5] }, ...good.map((g) => ({ tiles: [{ home: g }], t0: x0 - 0.5, t1: 1e9, pops: [x0 - 0.3, x0 + 1.5] }))],
      };
    };
    const w1 = why(ln[3], b1, E1, is1, 'R', "R'", [homeAt(b1, [1, 1, 0])], q.one);
    const w2 = why(ln[7], b2, E2, is2, 'U', "U'", [homeAt(b2, [-1, 1, 0]), homeAt(b2, [0, 1, -1])], q.one2);
    w1.t1 = ln[4].t0; w2.t1 = T.length;
    return story(T, [{
      t0: 0, t1: w1.t0, base: b1, mask: 'cross', showMoves: true,
      cam: [[0, -1.35, 0.5], [q.turnc, -1.35, 0.5], [q.turnc + 1.7, -0.6, 0.5], [m1 - 0.1, -0.6, 0.5], [m1 + 0.8, -0.6, -0.26]], // the cube is turned until the edge is at the front right
      turns: [{ alg, t0: m0, dur }],
      phases: [[q.mid, (c) => c.pos[1] === 0], [q.mid + 0.8, is1], ...ms.map((mv, i) => [m0 + i * 1.3 - 0.15, layer(mv, is1)]), [m1 - 0.2, is1]],
      lights: [{ tiles: [{ home: E1 }], t0: q.mid + 0.8, t1: 1e9, pops: [q.mid + 1.0, q.b1], sheen: q.b1 }],
      sounds: [{ t: q.mid + 1.0, name: 'found' }, { t: q.turnc, name: 'whooshLong' }, { t: m1 - 0.1, name: 'whoosh' }, { t: q.b1, name: 'match' }],
    }, w1, {
      t0: ln[4].t0, t1: w2.t0, base: b2, mask: 'cross',
      cam: [[ln[4].t0, -0.6, 0.5], [r1 - 0.1, -0.6, 0.5], [r1 + 0.8, -0.6, -0.26]],
      turns: [{ alg: 'R2', t0: r0, dur: 2.4 }],
      phases: [[q.top, (c) => c.pos[1] === 1], [q.wrong, (c, d) => is2(c) || Rc(c, d)], [q.twice, (c) => c.pos[0] === 1], [r1 - 0.2, is2]],
      lights: [{ tiles: [{ home: E2 }], t0: q.top + 0.4, t1: 1e9, pops: [q.wrong, q.b2], sheen: q.b2 }],
      sounds: [{ t: q.wrong, name: 'found' }, { t: r1 - 0.1, name: 'whoosh' }, { t: q.b2, name: 'match' }],
    }, w2]);
  };

  // "Why not the easy turn?": back at the position, the easy turn is shown, the pieces that are already right (good) are lit and get moved away, then the turn goes back.
  function whyPart(line, base, mask, E, turn, back, good, tw, cam) {
    const isE = (c) => key(c.home) === key(E), isG = (c) => good.some((g) => key(c.home) === key(g)), x0 = tw + 0.2;
    return {
      t0: line.t0, t1: line.t1 + 1.6, base, mask, showMoves: true, cam: [[line.t0, cam ? cam[0] : -0.6, cam ? cam[1] : 0.55]],
      turns: [{ alg: turn, t0: x0, dur: 1.4 }, { alg: back, t0: x0 + 2.3, dur: 1.3 }],
      phases: [[line.t0 + 0.3, isE], [x0 - 0.5, (c) => isE(c) || isG(c)]],
      lights: [{ tiles: [{ home: E }], t0: line.t0 + 0.3, t1: 1e9, pops: [line.t0 + 0.5] }, ...good.map((g) => ({ tiles: [{ home: g }], t0: x0 - 0.5, t1: 1e9, pops: [x0 - 0.3, x0 + 1.5] }))],
    };
  }
  const R4 = "R U R' U'";
  // Beginner course, Step 2: turn the cube over, find a white corner on top, turn the top until it is above its place, do the right 4 moves.
  SCENES['b2-corner'] = function (T, pic) {
    const q = T.cues, ln = T.lines, P = pic.f[0].s, base = build(P + ' z2'), S = build(P), K = homeAt(S, [-1, 1, 1]), isK = (c) => key(c.home) === key(K);
    const Fc = isAt([0, 0, 1], F), Rc = isAt([1, 0, 0], R), place = (c) => key(c.pos) === '1,-1,1';
    const o0 = q.over + 0.3, o1 = o0 + 2.2, found = q.top + 0.8, u0 = q.turn + 0.9, u1 = Math.max(q.above + 0.3, u0 + 1.8);
    const ms = C.parseAlg(R4, 3), m0 = ln[4].t1 + 0.25, m1 = m0 + 4.8, layer = (mv) => (c) => mv.layers.indexOf(c.pos[mv.axis]) >= 0 || isK(c);
    const above = build(P + " U'"), w = whyPart(ln[6], above, 'layer1', K, "R'", 'R', [homeAt(above, [1, -1, 0])], q.brk, [-0.65, 0.4]);
    w.t1 = T.length;
    return story(T, [{
      t0: 0, t1: w.t0, base, mask: 'layer1', showMoves: true,
      cam: [[0, -0.3, 0.5], [ln[3].t0, -0.3, 0.5], [ln[3].t0 + 1.4, -0.65, 0.5], [q.in - 0.4, -0.65, 0.5], [q.in + 0.6, -0.65, -0.28]],
      zooms: [{ t0: found, out: ln[1].t1 + 0.9, focus: { pos: [-1, 1, 1], d: F } }],
      turns: [{ alg: 'z2', t0: o0, dur: 2.2, quiet: true, label: ' ' }, { alg: "U'", t0: u0, dur: u1 - u0, label: ' ' }, { alg: R4, t0: m0, dur: 4.8 }],
      phases: [[q.top, (c) => c.pos[1] === 1], [found, isK], [q.turn, (c, d) => c.pos[1] === 1 || place(c)], [u1, (c, d) => isK(c) || place(c) || Fc(c, d) || Rc(c, d)], ...ms.map((mv, i) => [m0 + i * 1.2 - 0.15, layer(mv)]), [m1 - 0.2, isK]],
      lights: [{ tiles: [{ home: K }], t0: found, t1: 1e9, pops: [found + 0.2, u1 + 0.14, q.in], sheen: q.in },
        { tiles: [{ pos: [1, -1, 1], d: F }, { pos: [1, -1, 1], d: R }], t0: q.turn, t1: m0, pops: [q.turn + 0.2, u1 + 0.14] }],
      sounds: [{ t: o0, name: 'whooshLong' }, { t: found + 0.2, name: 'found' }, { t: u1 + 0.14, name: 'match' }, { t: ln[3].t0, name: 'whoosh' }, { t: q.in - 0.4, name: 'whoosh' }, { t: q.in, name: 'shape' }],
    }, w]);
  };
  // Beginner course, Step 2: the corner is not right after the 4 moves: do them again (here white faces up: 3 times).
  SCENES['b2-again'] = function (T, pic) {
    const q = T.cues, ln = T.lines, base = build(pic.f[1].s), K = homeAt(base, [1, 1, 1]), isK = (c) => key(c.home) === key(K);
    const Fc = isAt([0, 0, 1], F), Rc = isAt([1, 0, 0], R), keep = (c, d) => isK(c) || Fc(c, d) || Rc(c, d);
    const r1 = ln[0].t1 + 0.2, r2 = ln[2].t1 + 0.2, r3 = r2 + 2.8, end = r3 + 2.2;
    return story(T, [{
      t0: 0, t1: T.length, base, mask: 'layer1', showMoves: true,
      cam: [[0, -0.65, 0.5], [q.done - 0.3, -0.65, 0.5], [q.done + 0.7, -0.65, -0.28]],
      zooms: [{ t0: q.up - 0.2, out: ln[0].t1 - 0.5, focus: { pos: [1, 1, 1], d: U } }],
      turns: [{ alg: R4, t0: r1, dur: 2.2, label: '1\u00d7' }, { alg: R4, t0: r2, dur: 2.2, label: '2\u00d7' }, { alg: R4, t0: r3, dur: 2.2, label: '3\u00d7' }],
      phases: [[q.up - 0.2, keep]],
      lights: [{ tiles: [{ home: K }], t0: q.up - 0.2, t1: 1e9, pops: [q.up, q.not, end + 0.1, q.done], sheen: q.done }],
      sounds: [{ t: q.up, name: 'found' }, { t: q.done - 0.3, name: 'whoosh' }, { t: q.done, name: 'shape' }],
    }]);
  };
  // Beginner course, Step 2: a white corner stuck in the bottom layer. The right 4 moves once bring it to the top.
  SCENES['b2-stuck'] = function (T, pic) {
    const q = T.cues, ln = T.lines, base = build(pic.f[0].s), K = homeAt(base, [1, -1, 1]), isK = (c) => key(c.home) === key(K);
    const ms = C.parseAlg(R4, 3), m0 = ln[1].t1 + 0.25, m1 = m0 + 4.8, layer = (mv) => (c) => mv.layers.indexOf(c.pos[mv.axis]) >= 0 || isK(c);
    return story(T, [{
      t0: 0, t1: T.length, base, mask: 'layer1', showMoves: true,
      cam: [[0, -0.25, 0.25], [ln[1].t0, -0.25, 0.25], [ln[1].t0 + 1.4, -0.65, 0.5]],
      zooms: [{ t0: q.stuck, out: ln[0].t1 + 0.6, focus: { pos: [1, -1, 1], d: F } }],
      turns: [{ alg: R4, t0: m0, dur: 4.8 }],
      phases: [[q.stuck - 0.5, (c) => c.pos[1] === -1], [q.stuck, isK], ...ms.map((mv, i) => [m0 + i * 1.2 - 0.15, layer(mv)]), [m1 - 0.2, isK]],
      lights: [{ tiles: [{ home: K }], t0: q.stuck, t1: 1e9, pops: [q.stuck + 0.2, q.top], sheen: q.top }],
      sounds: [{ t: q.stuck + 0.2, name: 'found' }, { t: ln[1].t0, name: 'whoosh' }, { t: q.top, name: 'match' }],
    }]);
  };

  // Beginner course, Step 3: the edge goes into the middle layer, to the right (side 1) or to the left (side -1, everything mirrored).
  function middleScene(T, pic, side) {
    const q = T.cues, ln = T.lines, base = build(pic.f[0].s), E = homeAt(base, [0, 1, 1]), K = homeAt(base, [side, -1, 1]);
    const isE = (c) => key(c.home) === key(E), isK = (c) => key(c.home) === key(K), both = (c) => isE(c) || isK(c);
    const Fc = isAt([0, 0, 1], F), Sc = isAt([side, 0, 0], side > 0 ? 0 : 1), v = -0.6 * side;
    const first = side > 0 ? "R U R' U'" : "L' U' L U", second = side > 0 ? "L' U' L U" : "R U R' U'";
    const a0 = q.away + 0.5, m0 = ln[2].t1 + 0.25, y0 = q.whole + 0.4, n0 = ln[5].t1 + 0.25, per = (alg, t0) => C.parseAlg(alg, 3).map((mv, i) => [t0 + i * 1.2 - 0.15, (c) => mv.layers.indexOf(c.pos[mv.axis]) >= 0 || both(c)]);
    return story(T, [{
      t0: 0, t1: T.length, base, mask: 'f2l', showMoves: true,
      cam: [[0, v, 0.5], [y0, v, 0.5], [y0 + 1.6, -v, 0.5]], // the cube turns, and the view goes to the other side, so the place of the edge stays in sight
      turns: [{ alg: side > 0 ? 'U' : "U'", t0: a0, dur: 1.5 }, { alg: first, t0: m0, dur: 4.8 }, { alg: side > 0 ? 'y' : "y'", t0: y0, dur: 1.6, quiet: true, label: ' ' }, { alg: second, t0: n0, dur: 4.8 }],
      phases: [[0.3, (c, d) => isE(c) || Fc(c, d)], [q.topc, (c, d) => isE(c) || Fc(c, d) || Sc(c, d)], [q.away, (c) => c.pos[1] === 1], [a0 + 1.6, isE], ...per(first, m0), [m0 + 4.7, both], ...per(second, n0), [n0 + 4.7, both]],
      lights: [{ tiles: [{ home: E }], t0: 0.3, t1: 1e9, pops: [q.topc, a0 + 1.6, q.down], sheen: q.down },
        { tiles: [{ pos: [side, 0, 0], d: side > 0 ? 0 : 1 }], t0: q.sidec - 0.1, t1: q.away, pops: [q.sidec] },
        { tiles: [{ home: K }], t0: q.corner - 0.3, t1: 1e9, pops: [q.corner, q.down] }],
      ghosts: [{ place: slot([side, 0, 1]), t0: q.goes, t1: y0 }, { place: slot([-side, 0, 1]), t0: y0 + 1.6, t1: n0 + 4.6 }],
      sounds: [{ t: q.topc, name: 'found' }, { t: q.sidec, name: 'match' }, { t: y0, name: 'whooshLong' }, { t: q.down, name: 'shape' }],
    }]);
  }
  SCENES['b3-right'] = (T, pic) => middleScene(T, pic, 1);
  SCENES['b3-left'] = (T, pic) => middleScene(T, pic, -1);
  // Beginner course, Step 3: an edge stuck in the middle layer. A yellow edge goes in with the moves for the right, the stuck edge comes up.
  SCENES['b3-stuck'] = function (T, pic) {
    const q = T.cues, ln = T.lines, base = build(pic.f[0].s), E = homeAt(base, [1, 0, 1]), Y = homeAt(base, [0, 1, 1]);
    const isE = (c) => key(c.home) === key(E), isY = (c) => key(c.home) === key(Y), both = (c) => isE(c) || isY(c);
    const a0 = ln[2].t1 + 0.25, y0 = a0 + 5 * 0.95 + 0.2, n0 = y0 + 1.6, end = n0 + 4 * 0.95;
    return story(T, [{
      t0: 0, t1: T.length, base, mask: 'full', showMoves: true,
      cam: [[0, -0.6, 0.5], [y0, -0.6, 0.5], [y0 + 1.5, 0.6, 0.5], [q.up - 0.3, 0.6, 0.5], [q.up + 0.8, 0.45, 0.75]],
      zooms: [{ t0: q.stuck, out: ln[0].t1 + 0.5, focus: { pos: [1, 0, 1], d: F } }],
      turns: [{ alg: "U R U R' U'", t0: a0, dur: 5 * 0.95 }, { alg: 'y', t0: y0, dur: 1.4, quiet: true, label: ' ' }, { alg: "L' U' L U", t0: n0, dur: 4 * 0.95 }],
      phases: [[q.stuck - 0.4, (c) => c.pos[1] === 0], [q.stuck, isE], [q.any - 0.2, both]],
      lights: [{ tiles: [{ home: E }], t0: q.stuck, t1: 1e9, pops: [q.stuck + 0.2, q.up], sheen: q.up }, { tiles: [{ home: Y }], t0: q.any - 0.2, t1: 1e9, pops: [q.any] }],
      sounds: [{ t: q.stuck + 0.2, name: 'found' }, { t: q.any, name: 'note' }, { t: y0, name: 'whooshLong' }, { t: q.up, name: 'match' }],
    }]);
  };

  // Beginner course, Step 4: the yellow cross. Seen from above; only the centre and the 4 edges of the top count, so the rest is dimmed.
  // LLMIX mixes the corners of the top first (the yellow shape of the edges stays the same), so the cube is not solved when the cross is there
  const A4 = "F R U R' U' F'", LLMIX = "R U R' U R U2 R' U ", LINE = LLMIX + "F U R U' R' F'", DOT = LINE + " F U R U' R' F' U2 F U R U' R' F'";
  const TOPX = [[0, 1, 0], [0, 1, -1], [-1, 1, 0], [1, 1, 0], [0, 1, 1]];
  const plus = (c, d) => d === U && c.pos[1] === 1 && Math.abs(c.pos[0]) + Math.abs(c.pos[2]) <= 1; // the tiles of the plus sign on top
  const yellowUp = (state) => TOPX.filter((p) => C.facelet(state, p, U, 'full') === 'U').map((p) => ({ pos: p, d: U })); // the yellow shape on top
  // stages: [{ from, to, state }]: the shape that is lit in that time
  const shapeLights = (stages) => stages.map((s) => ({ tiles: yellowUp(build(s.state)), t0: s.from, t1: s.to, pops: [s.from + 0.1].concat(s.pops || []), sheen: s.sheen }));
  SCENES['b4-line'] = function (T) {
    const q = T.cues, ln = T.lines, y0 = q.hold + 0.3, y1 = y0 + 1.6, m0 = ln[2].t1 + 0.25, m1 = m0 + 6.6;
    return story(T, [{
      t0: 0, t1: T.length, base: build(LINE + ' y'), showMoves: true,
      cam: [[0, -0.6, 0.5], [q.top - 0.3, -0.6, 0.5], [q.top + 1.0, -0.35, 0.95]],
      turns: [{ alg: "y'", t0: y0, dur: 1.6, quiet: true, label: ' ' }, { alg: A4, t0: m0, dur: 6.6 }],
      phases: [[q.top + 0.6, plus]],
      lights: shapeLights([{ from: q.line - 0.1, to: y0 - 0.3, state: LINE + ' y' }, { from: y1, to: m0 - 0.2, state: LINE }, { from: m1, to: 1e9, state: LINE + ' ' + A4, pops: [q.cross], sheen: q.cross }]),
      sounds: [{ t: q.top - 0.3, name: 'whooshLong' }, { t: q.line, name: 'found' }, { t: y0, name: 'whoosh' }, { t: q.cross, name: 'shape' }],
    }]);
  };
  SCENES['b4-shapes'] = function (T) {
    const q = T.cues, ln = T.lines, d = 4.5, a0 = ln[0].t1 + 0.2, y0 = q.hold + 0.3, y1 = y0 + 1.6, b0 = ln[3].t1 + 0.2, c0 = ln[5].t1 + 0.2;
    const s1 = DOT + ' ' + A4, s2 = s1 + ' y2', s3 = s2 + ' ' + A4, s4 = s3 + ' ' + A4;
    return story(T, [{
      t0: 0, t1: T.length, base: build(DOT), showMoves: true,
      cam: [[0, -0.35, 0.95]],
      turns: [{ alg: A4, t0: a0, dur: d }, { alg: 'y2', t0: y0, dur: 1.6, quiet: true, label: ' ' }, { alg: A4, t0: b0, dur: d }, { alg: A4, t0: c0, dur: d }],
      phases: [[0.2, plus]],
      lights: shapeLights([{ from: q.dot - 0.1, to: a0 - 0.2, state: DOT }, { from: a0 + d, to: y0 - 0.3, state: s1, pops: [q.ell] }, { from: y1, to: b0 - 0.2, state: s2 },
        { from: b0 + d, to: c0 - 0.2, state: s3, pops: [q.lin] }, { from: c0 + d, to: 1e9, state: s4, pops: [q.cross], sheen: q.cross }]),
      sounds: [{ t: q.dot, name: 'found' }, { t: q.ell, name: 'match' }, { t: y0, name: 'whoosh' }, { t: q.lin, name: 'match' }, { t: q.cross, name: 'shape' }],
    }]);
  };

  // Beginner course, Step 5: match the colours of the yellow cross. What counts: the side colour of each top edge and the centre below it.
  const S5 = "R U R' U R U2 R' U";
  const SIDES = { F: [[0, 1, 1], [0, 0, 1], 4], R: [[1, 1, 0], [1, 0, 0], 0], B: [[0, 1, -1], [0, 0, -1], 5], L: [[-1, 1, 0], [-1, 0, 0], 1] };
  const pairKeep = (c, d) => d !== U && c.pos[1] >= 0 && (c.pos[0] === 0) !== (c.pos[2] === 0); // the 4 top edges (their side tile) and the 4 side centres
  const pairs = (names, t0, t1, pops) => names.split('').map((n) => ({ tiles: [{ pos: SIDES[n][0], d: SIDES[n][2] }, { pos: SIDES[n][1], d: SIDES[n][2] }], t0, t1, pops }));
  const peek = (t, v, fast) => (fast ? [[t, v, 0.45], [t + 0.7, v - 1.57, 0.45], [t + 1.2, v - 1.57, 0.45], [t + 1.8, v, 0.45]] : [[t, v, 0.45], [t + 1.0, v - 1.57, 0.45], [t + 2.0, v - 1.57, 0.45], [t + 3.0, v, 0.45]]); // a look at the back and the right side, then back
  const round = (t, v) => [[t, v, 0.45], [t + 1.1, v - 2.1, 0.45], [t + 2.2, v - 4.2, 0.45], [t + 3.3, v - 6.2832, 0.45]]; // the camera goes once round the cube
  SCENES['b5-match'] = function (T, pic, look) {
    const q = T.cues, ln = T.lines, base = build(pic.f[0].s + ' y U'), u0 = q.turn + 0.6, u1 = Math.max(u0 + 1.5, q.two - 0.1), y0 = q.hold + 0.4, y1 = y0 + 1.6, o0 = q.all + 0.6;
    const g = [["R U R'", 3.0], ['U', 1.2], ["R U2 R'", 3.3], ['U', 1.2]].map((x, i) => ({ alg: x[0], t0: ln[2 + i].t1 + 0.2, dur: x[1] })), m0 = g[0].t0, m1 = g[3].t0 + g[3].dur;
    // how the matching edge at the back is shown (tt-clip-look, for choosing): xray = seen through the cube, mirror = a small picture of the back side, map = the top from above, round = the camera goes once round
    const way = /mirror|map|round/.exec((look && look.raw) || '') ? /mirror|map|round/.exec(look.raw)[0] : 'xray', s0 = y1 + 0.1, s1 = ln[2].t0 - 0.5, on = (t) => Math.min(ramp(t, s0, s0 + 0.4), 1 - ramp(t, s1, s1 + 0.4));
    return story(T, [{
      t0: 0, t1: T.length, base, showMoves: true,
      cam: [[0, -0.6, 0.45], ...(way === 'round' ? [[s0, -0.6, 0.45], [s0 + 1.3, -0.6 - 2.1, 0.45], [s0 + 2.6, -0.6 - 4.2, 0.45], [s0 + 3.9, -0.6 - 6.2832, 0.45], ...round(o0, -0.6 - 6.2832)] : round(o0, -0.6))],
      turns: [{ alg: "U'", t0: u0, dur: u1 - u0, label: ' ' }, { alg: "y'", t0: y0, dur: 1.6, quiet: true, label: ' ' }, ...g],
      phases: [[0.3, pairKeep]],
      lights: [...pairs('FR', u1, y0 - 0.2, [u1 + 0.1]), ...pairs('RB', y1, m0 - 0.2, [y1 + 0.1]), ...pairs('FRBL', Math.max(m1, q.all - 0.1), 1e9, [q.all])],
      extra(t, o) {
        const a = on(t); if (a < 0.01) return;
        if (way === 'xray') o.xray = { a, text: 'back', tiles: [{ pos: SIDES.B[0], d: 5 }, { pos: SIDES.B[1], d: 5 }] };
        else if (way === 'mirror') o.inset = { kind: 'back', a, title: 'back side' };
        else if (way === 'map') o.inset = { kind: 'map', a, title: 'from above', lit: 'RB' };
      },
      sounds: [{ t: u1 + 0.1, name: 'match' }, { t: y0, name: 'whoosh' }, { t: s0 + 0.1, name: way === 'round' ? 'whooshLong' : 'note' }, { t: q.all, name: 'shape' }, { t: o0, name: 'whooshLong' }],
    }]);
  };
  SCENES['b5-across'] = function (T, pic) {
    const q = T.cues, ln = T.lines, base = build(pic.f[0].s), d = 6.4, o0 = q.across + 0.4, a0 = ln[1].t1 + 0.2, u0 = q.turn + 0.5, u1 = Math.max(u0 + 1.4, q.two - 0.1);
    return story(T, [{
      t0: 0, t1: T.length, base, showMoves: true,
      cam: [[0, -0.6, 0.45], ...round(o0, -0.6)],
      turns: [{ alg: S5, t0: a0, dur: d }, { alg: "U'", t0: u0, dur: u1 - u0, label: ' ' }],
      phases: [[0.3, pairKeep]],
      lights: [...pairs('FB', q.across - 0.1, a0 - 0.2, [q.across]), ...pairs('FR', u1, 1e9, [u1 + 0.1, q.next])],
      sounds: [{ t: q.across, name: 'found' }, { t: o0, name: 'whooshLong' }, { t: u1 + 0.1, name: 'match' }, { t: q.next, name: 'shape' }],
    }]);
  };

  // Beginner course, Step 6: the yellow corners go to their places. A corner is in its place when its 3 colours are the 3 centres around it.
  const N6 = "U R U' L' U R' U' L", N6I = "L' U R U' L U R' U'";
  const cornerKeep = (c) => (c.pos[1] === 1 && c.pos[0] !== 0 && c.pos[2] !== 0) || c.pos.filter((v) => v === 0).length === 2; // the 4 top corners and the centres
  const cen = (names, t0, t1, pops) => names.split('').map((n) => ({ tiles: [n === 'U' ? { pos: [0, 1, 0], d: U } : { pos: SIDES[n][1], d: SIDES[n][2] }], t0, t1, pops }));
  SCENES['b6-place'] = function (T, pic) {
    const q = T.cues, ln = T.lines, base = build(pic.f[0].x6 + ' ' + N6I), end = build(pic.f[0].x6);
    // the 4 corners are checked one after the other; the camera goes round the cube once, in one direction, and ends at the corner that is right
    const CK = [{ p: [-1, 1, 1], cs: 'UFL', yaw: -5.31 }, { p: [-1, 1, -1], cs: 'UBL', yaw: -3.74 }, { p: [1, 1, -1], cs: 'UBR', yaw: -2.17 }, { p: [1, 1, 1], cs: 'UFR', yaw: -0.6 }];
    CK.forEach((k, i) => { k.t = q['c' + (i + 1)]; k.x = q['x' + (i + 1)]; k.end = i < 3 ? q['c' + (i + 2)] - 1.3 : q.hold - 0.2; k.home = homeAt(base, k.p); k.cen = k.cs.split('').map((n) => (n === 'U' ? '0,1,0' : key(SIDES[n][1]))); });
    const K = CK[3].home;
    const g = [['U R', 2.4], ["U' L'", 2.4], ["U R'", 2.4], ["U' L", 2.4]].map((x, i) => ({ alg: x[0], t0: ln[7 + i].t1 + 0.2, dur: x[1] })), m0 = g[0].t0, m1 = g[3].t0 + 2.4, o0 = q.all + 1.0;
    const cam = [[0, -6.883, 0.55], [CK[0].t - 1.3, -6.883, 0.55]];
    CK.forEach((k, i) => { cam.push([k.t - 0.1, k.yaw, 0.55]); if (i < 3) cam.push([CK[i + 1].t - 1.3, k.yaw, 0.55]); });
    return story(T, [{
      t0: 0, t1: T.length, base, showMoves: true,
      cam: [...cam, ...round(o0, -0.6).map((k) => [k[0], k[1], 0.55])],
      turns: g,
      phases: [[0.3, cornerKeep], ...CK.map((k) => [k.t - 0.2, (c) => key(c.home) === key(k.home) || k.cen.indexOf(key(c.pos)) >= 0]), [ln[6].t0 - 0.2, cornerKeep]],
      lights: [...CK.slice(0, 3).map((k) => ({ tiles: [{ home: k.home }], t0: k.t - 0.1, t1: k.end, pops: [k.t] })), ...[].concat(...CK.map((k) => cen(k.cs, k.t + 0.5, k.end, [k.t + 0.6]))),
        { tiles: [{ home: K }], t0: CK[3].t - 0.1, t1: m0 - 0.2, pops: [CK[3].t, CK[3].x, q.hold] },
        ...[[1, 1, 1], [-1, 1, 1], [1, 1, -1], [-1, 1, -1]].map((p) => ({ tiles: [{ home: homeAt(end, p) }], t0: Math.max(m1, q.all - 0.1), t1: 1e9, pops: [q.all] }))],
      extra(t, o) { const i = CK.findIndex((k) => t >= k.x && t < k.end + 0.2); if (i >= 0) o.badge = { text: i < 3 ? '\u2717' : '\u2713', pop: pop(t, CK[i].x) }; }, // wrong / right
      sounds: [...CK.map((k, i) => ({ t: k.t - 1.2, name: 'whoosh' })), ...CK.map((k, i) => ({ t: k.x, name: i < 3 ? 'click' : 'found' })), { t: q.all, name: 'shape' }, { t: o0, name: 'whooshLong' }],
    }]);
  };
  SCENES['b6-none'] = function (T, pic) {
    const q = T.cues, ln = T.lines, base = build(pic.f[0].s + ' ' + N6I + " y' " + N6I + ' y'), a0 = ln[0].t1 + 0.2, d = 6.4, y0 = q.hold + 0.3, y1 = y0 + 1.6;
    const after = build(pic.f[0].s + ' ' + N6I + " y' " + N6I + ' y ' + N6), K = homeAt(after, [1, 1, -1]), isK = (c) => key(c.home) === key(K);
    return story(T, [{
      t0: 0, t1: T.length, base, showMoves: true,
      cam: [[0, -0.6, 0.5]],
      turns: [{ alg: N6, t0: a0, dur: d }, { alg: 'y', t0: y0, dur: 1.6, quiet: true, label: ' ' }],
      phases: [[0.3, cornerKeep], [q.one, (c) => isK(c) || c.pos.filter((v) => v === 0).length === 2]],
      lights: [{ tiles: [{ home: K }], t0: q.one - 0.1, t1: 1e9, pops: [q.one, y1 + 0.1] }, ...cen('UFR', y1, 1e9, [y1 + 0.1])],
      sounds: [{ t: q.one, name: 'found' }, { t: y0, name: 'whoosh' }, { t: y1 + 0.1, name: 'match' }],
    }]);
  };

  // Beginner course, Step 7: turn the last corners. The cube is upside down (yellow at the bottom) and seen a little from below.
  const TW7 = "z2 R U R' U' R U R' U' D R U R' U' R U R' U' R U R' U' R U R' U' D' z2"; // two top corners turned in place, all else solved
  const lowCorner = (c) => c.pos[1] === -1 && c.pos[0] !== 0 && c.pos[2] !== 0;
  const rounds = (n, t0, each, gap) => Array.from({ length: n }, (x, i) => ({ alg: R4, t0: t0 + i * (each + gap), dur: each, label: (i + 1) + '\u00d7' }));
  SCENES['b7-turn'] = function (T) {
    const q = T.cues, ln = T.lines, base = build(TW7), flipped = build(TW7 + ' z2'), K = homeAt(flipped, [1, -1, 1]), isK = (c) => key(c.home) === key(K);
    const o0 = q.over + 0.4, o1 = o0 + 2.4, r0 = ln[3].t1 + 0.25, rs = rounds(4, r0, 2.1, 0.35), r1 = r0 + 4 * 2.45;
    return story(T, [{
      t0: 0, t1: T.length, base, showMoves: true,
      cam: [[0, -0.6, 0.5], [o1 - 0.4, -0.6, 0.5], [o1 + 0.9, -0.6, -0.3]],
      zooms: [{ t0: q.side, out: q.hold + 1.2, focus: { pos: [1, -1, 1], d: F } }],
      turns: [{ alg: 'z2', t0: o0, dur: 2.4, quiet: true, label: ' ' }, ...rs],
      phases: [[ln[1].t0, lowCorner], [q.side, isK], [q.broken - 0.3, () => true]],
      lights: [{ tiles: [{ home: K }], t0: q.side, t1: 1e9, pops: [q.side + 0.1, q.hold, q.done], sheen: q.done }],
      sounds: [{ t: o0, name: 'whooshLong' }, { t: o1 - 0.4, name: 'whoosh' }, { t: q.side + 0.1, name: 'found' }, { t: q.done, name: 'shape' }],
    }]);
  };
  SCENES['b7-next'] = function (T) {
    const q = T.cues, ln = T.lines, s0 = TW7 + ' z2 ' + [R4, R4, R4, R4].join(' '), base = build(s0), s1 = s0 + ' D', K = homeAt(build(s1), [1, -1, 1]), isK = (c) => key(c.home) === key(K);
    const d0 = q.bottom + 0.5, d1 = Math.max(d0 + 1.6, q.next - 0.2), r0 = ln[2].t1 + 0.25, rs = rounds(2, r0, 2.1, 0.35), r1 = r0 + 2 * 2.45, s2 = s1 + ' ' + R4 + ' ' + R4;
    const w = ln[4], y0 = w.t0 + 0.8, f0 = q.last + 0.6, f1 = Math.max(f0 + 1.6, q.solved - 0.2), o0 = q.solved + 0.5;
    return story(T, [{
      t0: 0, t1: w.t0, base, showMoves: true,
      cam: [[0, -0.6, -0.3]],
      turns: [{ alg: 'D', t0: d0, dur: d1 - d0 }, ...rs],
      phases: [[0.3, (c) => c.pos[1] === -1], [d1, isK], [q.all - 0.2, lowCorner]],
      lights: [{ tiles: [{ home: K }], t0: d1 - 0.1, t1: q.all - 0.3, pops: [d1 + 0.1, r1 + 0.1] }],
      sounds: [{ t: d1 + 0.1, name: 'found' }, { t: r1 + 0.1, name: 'match' }],
    }, { // the mistake: the whole cube is turned to get to the next corner
      t0: w.t0, t1: ln[5].t0, base,
      cam: [[w.t0, -0.6, -0.3]],
      turns: [{ alg: 'y', t0: y0, dur: 1.6, quiet: true }, { alg: "y'", t0: q.wrong + 2.6, dur: 1.4, quiet: true }],
      phases: [],
      extra(t, o) { if (t >= y0 + 0.3 && t < q.wrong + 2.6) o.badge = { text: '\u2717', pop: pop(t, y0 + 0.3) }; },
      sounds: [{ t: y0, name: 'whooshLong' }, { t: y0 + 0.5, name: 'click' }, { t: q.wrong + 2.6, name: 'whoosh' }],
    }, {
      t0: ln[5].t0, t1: T.length, base: build(s2), showMoves: true,
      cam: [[ln[5].t0, -0.6, -0.3], [o0, -0.6, -0.3], [o0 + 1.2, -2.7, 0.1], [o0 + 2.4, -4.8, 0.4], [o0 + 3.6, -6.8832, 0.5]],
      turns: [{ alg: "D'", t0: f0, dur: f1 - f0 }],
      phases: [],
      sounds: [{ t: q.solved, name: 'shape' }, { t: o0, name: 'whooshLong' }, { t: o0 + 3.4, name: 'found' }],
    }]);
  };

  // ---------- drawing one moment of a scene ----------
  const BODY = [11, 16, 32], BLACK = [7, 8, 11]; // BLACK: a tile that is not in use, in the look with black tiles
  const LIGHT = '#FF3D9A', CORE = '#FFF2F8'; // the colour of the light: a pink that is on no side of the cube, so it shows on every colour
  const rgb = (hex) => [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)];
  function draw(ctx, w, h, o, scheme) {
    const colors = C.SCHEMES[scheme || 'yellow'], by = new Map();
    for (const c of o.cubies) by.set(key(c.pos), c);
    const quads = [];
    const opts = {
      yaw: o.yaw, pitch: o.pitch, scheme, mask: 'full', zoom: 0.93, anim: o.anim, quads,
      paint(pos, d) { // the real colour of every sticker, darker where the scene does not look
        const c = by.get(key(pos)), col = rgb(colors[C.facelet(o.cubies, pos, d, o.mask || 'full')] || '#454C5C'), k = c ? o.dim(c, d) : 0;
        return 'rgb(' + col.map((v, i) => Math.round(v + ((o.black ? BLACK[i] : BODY[i] + 20) - v) * k)).join(',') + ')';
      },
    };
    const find = (s) => quads.find((x) => x.d === s.d && key(x.c.pos) === key(s.pos));
    const mid = (pts) => [(pts[0][0] + pts[2][0]) / 2, (pts[0][1] + pts[2][1]) / 2];
    ctx.clearRect(0, 0, w, h);
    ctx.save();
    ctx.translate(0, -h * 0.045); // a little room under the cube for the caption
    if (o.zoom > 1.001 && o.focus) { // zoom towards one sticker: find where it is on screen, then draw again, bigger and moved
      C.draw3D(ctx, w, h, o.cubies, opts);
      const at = find(o.focus), p = at ? mid(at.at(0.5)) : [w / 2, h / 2];
      ctx.clearRect(0, 0, w, h * 1.1); quads.length = 0;
      const fx = w / 2 + (p[0] - w / 2) * o.focus.k, fy = h / 2 + (p[1] - h / 2) * o.focus.k;
      ctx.translate(w / 2, h / 2); ctx.scale(o.zoom, o.zoom); ctx.translate(-fx, -fy);
    }
    C.draw3D(ctx, w, h, o.cubies, opts);
    const unit = Math.min(w, h) * 0.93 * 1.75 / 11;
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    // where the edge has to go: a quiet dashed frame on that place, which breathes a little
    if (o.ghost && o.ghost.a > 0.01 && quads.project) {
      const pts = o.ghost.place.map(quads.project), dash = unit * 0.16;
      const path = () => { ctx.beginPath(); pts.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]))); ctx.closePath(); };
      ctx.save();
      ctx.globalAlpha = o.ghost.a * (0.7 + 0.3 * o.ghost.beat);
      ctx.fillStyle = 'rgba(255,61,154,0.16)'; path(); ctx.fill();
      ctx.setLineDash([dash, dash * 1.1]);
      ctx.shadowColor = LIGHT; ctx.shadowBlur = unit * 0.35;
      ctx.strokeStyle = LIGHT; ctx.lineWidth = unit * 0.09; path(); ctx.stroke();
      ctx.shadowBlur = 0;
      ctx.strokeStyle = CORE; ctx.lineWidth = unit * 0.035; path(); ctx.stroke();
      ctx.restore();
    }
    // the lights: every group of tiles gets a soft shine and one frame round the whole group
    for (const g of o.lights) {
      const tiles = [];
      for (const s of g.tiles) {
        if (s.home) { for (const x of quads) if (key(x.c.home) === key(s.home) && (s.hd == null || x.hd === s.hd)) tiles.push(x); } // hd: only the tile of that piece that belongs to this side
        else { const x = find(s); if (x) tiles.push(x); }
      }
      if (!tiles.length || g.a <= 0.01) continue;
      const cells = tiles.map((x) => x.at(0.5)), inner = tiles.map((x) => x.at(0.44));
      const path = (pts) => pts.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])));
      ctx.save();
      ctx.globalAlpha = g.a;
      // 1. the tiles themselves get a little brighter, and a band of light passes over them once
      ctx.save();
      ctx.beginPath(); for (const q of inner) { path(q); ctx.closePath(); }
      ctx.clip();
      ctx.fillStyle = 'rgba(255,255,255,' + (0.1 + 0.16 * g.pop).toFixed(3) + ')'; ctx.fillRect(-w, -h, 3 * w, 3 * h);
      if (g.sheen > 0 && g.sheen < 1) {
        let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
        for (const q of cells) for (const p of q) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); }
        const span = (x1 - x0) + (y1 - y0), c = x0 + y0 - span * 0.3 + span * 1.6 * ease(g.sheen), wd = span * 0.28;
        const gr = ctx.createLinearGradient((c - wd) / 2, (c - wd) / 2, (c + wd) / 2, (c + wd) / 2);
        gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.5, 'rgba(255,255,255,0.7)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = gr; ctx.fillRect(-w, -h, 3 * w, 3 * h);
      }
      ctx.restore();
      // 2. one frame round the group: only the sides that no other tile of the group shares
      const sides = new Map(), r = (p) => Math.round(p[0] * 2) + ',' + Math.round(p[1] * 2);
      for (const q of cells) for (let i = 0; i < 4; i++) { const a = q[i], b = q[(i + 1) % 4], k = [r(a), r(b)].sort().join('|'); if (sides.has(k)) sides.get(k).n++; else sides.set(k, { a, b, n: 1 }); }
      const frame = () => { ctx.beginPath(); for (const s of sides.values()) if (s.n === 1) { ctx.moveTo(s.a[0], s.a[1]); ctx.lineTo(s.b[0], s.b[1]); } };
      const swell = 1 + 0.9 * g.pop;
      if (o.soft) { // the softer frame: no solid line, only a glow with a thin line of light in it
        ctx.shadowColor = LIGHT; ctx.shadowBlur = unit * 0.7 * swell;
        ctx.strokeStyle = 'rgba(255,61,154,0.32)'; ctx.lineWidth = unit * 0.1 * swell; frame(); ctx.stroke();
        ctx.shadowBlur = unit * 0.3 * swell; ctx.stroke();
        ctx.shadowBlur = 0;
        ctx.strokeStyle = 'rgba(255,236,246,0.8)'; ctx.lineWidth = unit * 0.028 * (1 + 0.5 * g.pop); frame(); ctx.stroke();
      } else {
        ctx.shadowColor = LIGHT; ctx.shadowBlur = unit * 0.55 * swell;
        ctx.strokeStyle = LIGHT; ctx.lineWidth = unit * 0.13 * swell; frame(); ctx.stroke();
        ctx.shadowBlur = unit * 0.25 * swell; ctx.stroke(); // a second, tighter glow
        ctx.shadowBlur = 0;
        ctx.strokeStyle = CORE; ctx.lineWidth = unit * 0.05 * (1 + 0.4 * g.pop); frame(); ctx.stroke();
      }
      ctx.restore();
    }
    ctx.restore();
    const NRM = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
    const shade = (pos, d, k) => { const col = rgb(colors[C.facelet(o.cubies, pos, d, 'full')] || '#454C5C'); return 'rgb(' + col.map((v, i) => Math.round(v + (BODY[i] + 20 - v) * k)).join(',') + ')'; };
    if (o.xray && o.xray.a > 0.01 && quads.project) { // tiles on a hidden side, seen through the cube: their colour, a dashed frame, a small word
      ctx.save(); ctx.translate(0, -h * 0.045); ctx.globalAlpha = o.xray.a; ctx.lineJoin = 'round';
      const all = [];
      for (const s of o.xray.tiles) {
        const n = NRM[s.d], ax = [0, 1, 2].filter((i) => n[i] === 0), pts = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => { const p = s.pos.map((v, i) => v + 0.5 * n[i]); p[ax[0]] += 0.43 * a; p[ax[1]] += 0.43 * b; return quads.project(p); });
        ctx.beginPath(); pts.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]))); ctx.closePath();
        ctx.fillStyle = shade(s.pos, s.d, 0); ctx.globalAlpha = o.xray.a * 0.78; ctx.fill(); ctx.globalAlpha = o.xray.a;
        ctx.setLineDash([unit * 0.13, unit * 0.1]); ctx.shadowColor = LIGHT; ctx.shadowBlur = unit * 0.3; ctx.strokeStyle = CORE; ctx.lineWidth = unit * 0.05; ctx.stroke(); ctx.shadowBlur = 0; ctx.setLineDash([]);
        all.push(...pts);
      }
      if (o.xray.text) { const x = all.reduce((m, p) => m + p[0], 0) / all.length, y = Math.min(...all.map((p) => p[1])) - unit * 0.28; ctx.font = '700 ' + (unit * 0.34).toFixed(1) + 'px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.lineWidth = unit * 0.1; ctx.strokeStyle = 'rgba(8,10,18,0.9)'; ctx.strokeText(o.xray.text, x, y); ctx.fillStyle = '#fff'; ctx.fillText(o.xray.text, x, y); }
      ctx.restore();
    }
    if (o.inset && o.inset.a > 0.01) { // a small flat picture in the corner: the back side (as in a mirror) or the top seen from above with the 4 sides folded out
      const I = o.inset, map = I.kind === 'map', cell = Math.min(w, h) * (map ? 0.058 : 0.075), gap = cell * 0.1, n = map ? 7 : 3, pad = cell * 0.35, size = n * cell + pad * 2, x0 = w - size - Math.min(w, h) * 0.04, y0 = Math.min(w, h) * 0.04, head = cell * 0.62;
      ctx.save(); ctx.globalAlpha = I.a;
      ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(x0, y0, size, size + head, cell * 0.35); else ctx.rect(x0, y0, size, size + head);
      ctx.fillStyle = 'rgba(8,10,18,0.9)'; ctx.fill();
      ctx.fillStyle = '#fff'; ctx.font = '700 ' + (cell * 0.46).toFixed(1) + 'px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(I.title, x0 + size / 2, y0 + head * 0.62);
      const put = (i, j, pos, d, lit) => { ctx.fillStyle = shade(pos, d, lit ? 0 : 0.6); ctx.beginPath(); const X = x0 + pad + i * cell + gap / 2, Y = y0 + head + pad + j * cell + gap / 2; if (ctx.roundRect) ctx.roundRect(X, Y, cell - gap, cell - gap, cell * 0.16); else ctx.rect(X, Y, cell - gap, cell - gap); ctx.fill(); };
      const frame = (i, j, ni, nj) => { ctx.beginPath(); const X = x0 + pad + i * cell, Y = y0 + head + pad + j * cell; if (ctx.roundRect) ctx.roundRect(X, Y, ni * cell, nj * cell, cell * 0.2); else ctx.rect(X, Y, ni * cell, nj * cell); ctx.shadowColor = LIGHT; ctx.shadowBlur = cell * 0.5; ctx.strokeStyle = LIGHT; ctx.lineWidth = cell * 0.13; ctx.stroke(); ctx.shadowBlur = 0; ctx.strokeStyle = CORE; ctx.lineWidth = cell * 0.05; ctx.stroke(); };
      const lit = I.lit || '';
      if (map) { // the top in the middle; on each side the edge's side tile and the centre below it, folded out
        for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) put(2 + i, 2 + j, [i - 1, 1, j - 1], 2, true);
        put(3, 1, [0, 1, -1], 5, lit.includes('B')); put(3, 0, [0, 0, -1], 5, lit.includes('B')); put(3, 5, [0, 1, 1], 4, lit.includes('F')); put(3, 6, [0, 0, 1], 4, lit.includes('F'));
        put(1, 3, [-1, 1, 0], 1, lit.includes('L')); put(0, 3, [-1, 0, 0], 1, lit.includes('L')); put(5, 3, [1, 1, 0], 0, lit.includes('R')); put(6, 3, [1, 0, 0], 0, lit.includes('R'));
        if (lit.includes('B')) frame(3, 0, 1, 2); if (lit.includes('F')) frame(3, 5, 1, 2); if (lit.includes('L')) frame(0, 3, 2, 1); if (lit.includes('R')) frame(5, 3, 2, 1);
      } else { // the back side as you see it when you look at it from behind
        for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) put(i, j, [1 - i, 1 - j, -1], 5, i === 1 && j < 2);
        frame(1, 0, 1, 2);
      }
      ctx.restore();
    }
    if (o.badge && o.badge.text) { // the letter of the move, big, in the corner
      const sz = Math.min(w, h) * 0.15 * (1 + 0.18 * o.badge.pop), pad = sz * 0.32;
      ctx.save();
      ctx.font = '800 ' + sz.toFixed(1) + 'px system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
      const tw = ctx.measureText(o.badge.text).width, x = Math.min(w, h) * 0.05, y = Math.min(w, h) * 0.05, bw = tw + pad * 2, bh = sz * 1.3, r = bh * 0.28;
      ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(x, y, bw, bh, r); else ctx.rect(x, y, bw, bh);
      ctx.fillStyle = 'rgba(8,10,18,0.86)'; ctx.fill();
      if (o.badge.pop > 0.01) { ctx.shadowColor = LIGHT; ctx.shadowBlur = sz * 0.5 * o.badge.pop; ctx.strokeStyle = 'rgba(255,61,154,' + (0.8 * o.badge.pop).toFixed(3) + ')'; ctx.lineWidth = sz * 0.05; ctx.stroke(); ctx.shadowBlur = 0; }
      ctx.fillStyle = '#fff'; ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
      ctx.fillText(o.badge.text, x + pad, y + bh / 2 + sz * 0.04);
      ctx.restore();
    }
  }

  // ---------- the small sounds, made here (no sound files) ----------
  // Every sound is worked out as plain numbers, so the player and the recording tool get exactly the same sound.
  function render(name, rate) {
    const len = { tick: 0.09, note: 0.9, found: 1.6, match: 1.7, shape: 2.2, click: 0.16, whoosh: 0.6, whooshLong: 1.3 }[name] || 1, n = Math.round(len * rate), out = new Float32Array(n);
    let seed = 12345; const rnd = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x3fffffff - 1; };
    // a soft bell: a tone with a few quieter tones above it that fade faster
    const bell = (hz, at, gain, ring) => {
      const i0 = Math.round(at * rate);
      for (const [mul, g, rr] of [[1, 1, 1], [2, 0.28, 0.55], [3.01, 0.1, 0.35], [4.1, 0.04, 0.2]]) {
        const k = 6.9 / (ring * rr), w = 2 * Math.PI * hz * mul / rate;
        for (let i = 0; i0 + i < n; i++) { const t = i / rate; out[i0 + i] += Math.sin(w * i) * gain * g * Math.min(1, t / 0.006) * Math.exp(-k * t); }
      }
    };
    // moving air: soft noise through a filter that opens and closes
    const air = (gain, lo, hi) => {
      let low = 0, bandv = 0;
      for (let i = 0; i < n; i++) {
        const x = i / n, fc = lo + (hi - lo) * Math.sin(Math.PI * x), fq = 2 * Math.sin(Math.PI * fc / rate), env = Math.pow(Math.sin(Math.PI * x), 2);
        const high = rnd() - low - 0.9 * bandv; bandv += fq * high; low += fq * bandv;
        out[i] += bandv * gain * env;
      }
    };
    if (name === 'note') bell(880, 0, 0.2, 0.7); // one soft note: a side lights up
    else if (name === 'found') { bell(987.8, 0, 0.26, 1.0); bell(1318.5, 0.11, 0.24, 1.3); } // two notes going up
    else if (name === 'match') { bell(783.99, 0, 0.2, 0.8); bell(987.77, 0.09, 0.2, 0.9); bell(1174.7, 0.18, 0.2, 1.0); bell(1568, 0.29, 0.22, 1.3); } // a small run up
    else if (name === 'shape') { for (const hz of [523.25, 659.25, 783.99]) bell(hz, 0, 0.13, 1.9); bell(1046.5, 0.16, 0.15, 1.8); } // a soft chord
    else if (name === 'click') { // the layer snaps into place: two tiny ticks and a low knock
      for (const at of [0, 0.022]) { const i0 = Math.round(at * rate); let prev = 0; for (let i = 0; i0 + i < n && i < rate * 0.03; i++) { const v = rnd(), t = i / rate; out[i0 + i] += (v - prev) * 0.32 * Math.exp(-t / 0.004); prev = v; } }
      for (let i = 0; i < n; i++) { const t = i / rate; out[i] += Math.sin(2 * Math.PI * 170 * t) * 0.3 * Math.exp(-t / 0.028) + Math.sin(2 * Math.PI * 2100 * t) * 0.1 * Math.exp(-t / 0.005); }
    }
    else if (name === 'tick') { // one tooth of a ratchet: a short dry tick with a little wooden body
      let prev = 0; for (let i = 0; i < n; i++) { const v = rnd(), t = i / rate; out[i] += (v - prev) * 0.2 * Math.exp(-t / 0.003) + Math.sin(2 * Math.PI * 1250 * t) * 0.13 * Math.exp(-t / 0.007) + Math.sin(2 * Math.PI * 320 * t) * 0.12 * Math.exp(-t / 0.012); prev = v; }
    }
    else if (name === 'whoosh') air(0.16, 350, 1500);
    else if (name === 'whooshLong') air(0.13, 250, 1100);
    return out;
  }
  let AC = null; const BUF = {};
  function beep(name) {
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext; if (!Ctx) return;
      if (!AC) AC = new Ctx();
      if (AC.state === 'suspended') AC.resume();
      if (!BUF[name]) { const d = render(name, AC.sampleRate), b = AC.createBuffer(1, d.length, AC.sampleRate); b.getChannelData(0).set(d); BUF[name] = b; }
      const src = AC.createBufferSource(); src.buffer = BUF[name]; src.connect(AC.destination); src.start();
    } catch (e) { /* no sound on this device: the clip still plays */ }
  }

  // ---------- the player ----------
  const ICON = {
    play: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg>',
    pause: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5h4v14H7zM13 5h4v14h-4z"/></svg>',
    again: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5a7 7 0 1 1-6.6 4.7" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/><path d="M3 4.5 5.6 10l5-2.6z"/></svg>',
  };
  let open = null;
  function close() { if (open) open.close(); }
  function openClip(a) {
    close();
    const el = (tag, cls, text, to) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; if (to) to.appendChild(e); return e; };
    const m = el('div'), box = el('div', 'clipbox', '', m), head = el('div', 'cliphead', '', box);
    m.id = 'clip'; m.setAttribute('role', 'dialog'); m.setAttribute('aria-modal', 'true'); m.setAttribute('aria-label', a.title || 'Clip');
    el('b', 'notr', a.title || '', head);
    const x = el('button', 'btn', '✕ Close', head); x.type = 'button';
    const stage = el('div', 'clipstage', '', box), cv = el('canvas', '', '', stage), cap = el('div', 'clipcap notr', '', stage), big = el('button', 'clipbig', '', stage);
    big.type = 'button'; big.innerHTML = ICON.play; big.setAttribute('aria-label', tr('Play'));
    const bar = el('div', 'clipbar', '', box), bPlay = el('button', 'clipctl', '', bar), bAgain = el('button', 'clipctl', '', bar), prog = el('div', 'clipprog', '', bar), fill = el('i', '', '', prog), time = el('span', 'cliptime notr', '', bar), bCap = el('button', 'clipctl clipcc notr', 'CC', bar);
    bPlay.type = bAgain.type = bCap.type = 'button';
    bAgain.innerHTML = ICON.again; bAgain.setAttribute('aria-label', tr('Play again'));
    bCap.setAttribute('aria-label', tr('Captions'));
    prog.setAttribute('role', 'slider'); prog.tabIndex = 0; prog.setAttribute('aria-label', tr('Position'));
    const note = el('small', 'clipnote notr', '', box);
    const from = document.activeElement;
    document.body.appendChild(m);

    const st = { t: 0, playing: false, raf: 0, last: 0, scene: null, T: null, audio: null, sound: false, cc: true, shut: false };
    try { st.cc = localStorage.getItem('tt-clip-cc') !== '0'; } catch (e) { /* blocked */ }
    const fmt = (s) => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
    function paint() {
      if (!st.scene) return;
      const r = cv.getBoundingClientRect(), dpr = window.devicePixelRatio || 1, w = Math.max(50, Math.round(r.width)), h = Math.max(50, Math.round(r.height));
      if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }
      const ctx = cv.getContext('2d');
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      try { const o = st.scene.at(st.t); draw(ctx, w, h, o, a.scheme); cv.style.opacity = o.fade == null ? '' : String(o.fade); } catch (e) { /* nothing to draw */ }
      const ln = st.T.lines.filter((l) => st.t >= l.t0 - 0.15).pop(), on = st.cc && ln && st.t < st.scene.length;
      cap.hidden = !on;
      if (on && cap._ln !== ln) { // the line as words, so the word that is being said can light up
        cap._ln = ln; cap.textContent = ''; cap._w = [];
        const ws = ln.words && ln.words.length ? ln.words : [[0, ln.t0]];
        ws.forEach((wd, i) => { const sp = document.createElement('span'); sp.className = 'notr'; /* notr: the page's translator must not swap single words of the English caption */ sp.textContent = ln.text.slice(wd[0], i + 1 < ws.length ? ws[i + 1][0] : ln.text.length).trim(); cap.appendChild(sp); cap.appendChild(document.createTextNode(' ')); cap._w.push([sp, wd[1]]); });
      }
      if (on) { let now = -1; cap._w.forEach((x, i) => { if (st.t >= x[1] - 0.04) now = i; }); const over = st.t > ln.t1 + 0.25; cap._w.forEach((x, i) => { x[0].className = 'notr' + (over || i < now ? ' said' : i === now ? ' now' : ''); }); }
      fill.style.width = (100 * clamp(st.t / st.scene.length)).toFixed(2) + '%';
      time.textContent = fmt(st.t) + ' / ' + fmt(st.scene.length);
      prog.setAttribute('aria-valuenow', String(Math.round(st.t))); prog.setAttribute('aria-valuemax', String(Math.round(st.scene.length)));
    }
    function label() {
      const end = st.scene && st.t >= st.scene.length;
      bPlay.innerHTML = st.playing || st.pretend ? ICON.pause : ICON.play; bPlay.setAttribute('aria-label', tr(st.playing ? 'Pause' : 'Play'));
      big.hidden = st.playing || st.t > 0; // the big button only before the clip starts: later it would hide the cube
      bCap.setAttribute('aria-pressed', st.cc ? 'true' : 'false');
    }
    function tick(now) {
      st.raf = 0;
      if (!st.playing || st.shut) return;
      const before = st.t, au = st.audio;
      st.t += Math.min(0.1, (now - st.last) / 1000); st.last = now;
      // the voice file is the clock: if the picture has run away from it, it steps back in line
      if (st.sound && au && !au.paused && !au.ended && Math.abs(au.currentTime - st.t) > 0.09) st.t = au.currentTime;
      for (const s of st.scene.sounds) if (s.t > before && s.t <= st.t) beep(s.name);
      if (st.t >= st.scene.length) { st.t = st.scene.length; st.playing = false; label(); }
      paint();
      if (st.playing) st.raf = requestAnimationFrame(tick);
    }
    function play() {
      if (!st.scene || st.playing) return;
      if (st.t >= st.scene.length) st.t = 0;
      st.playing = true; st.last = performance.now();
      const au = st.audio;
      if (au) { try { au.currentTime = Math.min(st.t, au.duration || st.t); } catch (e) { /* not ready */ }
        const p = st.t < (au.duration || 1e9) ? au.play() : null; st.sound = true;
        if (p && p.catch) p.catch(() => { st.sound = false; }); } // sound blocked or missing: the clip plays with captions only
      try { if (AC && AC.state === 'suspended') AC.resume(); else if (!AC) beepInit(); } catch (e) { /* no sound */ }
      label();
      if (!st.raf) st.raf = requestAnimationFrame(tick);
    }
    function beepInit() { const Ctx = window.AudioContext || window.webkitAudioContext; if (Ctx) AC = new Ctx(); }
    function pause() { st.playing = false; if (st.audio) st.audio.pause(); cancelAnimationFrame(st.raf); st.raf = 0; label(); paint(); }
    function seek(t) { st.t = Math.max(0, Math.min(st.scene.length, t)); if (st.audio) { try { st.audio.currentTime = Math.min(st.t, st.audio.duration || st.t); } catch (e) { /* not ready */ } } st.last = performance.now(); label(); paint(); }
    const toggle = () => (st.playing ? pause() : play());
    bPlay.onclick = toggle; big.onclick = toggle; cv.onclick = toggle;
    bAgain.onclick = () => { seek(0); play(); };
    bCap.onclick = () => { st.cc = !st.cc; try { localStorage.setItem('tt-clip-cc', st.cc ? '1' : '0'); } catch (e) { /* blocked */ } label(); paint(); };
    const seekAt = (e) => { const r = prog.getBoundingClientRect(); seek((e.clientX - r.left) / r.width * st.scene.length); };
    prog.onpointerdown = (e) => { if (!st.scene) return; prog.setPointerCapture(e.pointerId); seekAt(e); prog.onpointermove = seekAt; };
    prog.onpointerup = prog.onpointercancel = () => { prog.onpointermove = null; };
    const onKey = (e) => {
      if (e.key === 'Escape') { e.preventDefault(); shut(); }
      else if ((e.key === ' ' || e.key === 'k') && e.target.tagName !== 'BUTTON') { e.preventDefault(); toggle(); }
      else if (e.key === 'ArrowRight' && st.scene) seek(st.t + 2); else if (e.key === 'ArrowLeft' && st.scene) seek(st.t - 2);
    };
    const onSize = () => paint();
    function shut() {
      if (st.shut) return;
      st.shut = true; st.playing = false; cancelAnimationFrame(st.raf);
      if (st.audio) { st.audio.pause(); st.audio.removeAttribute('src'); }
      document.removeEventListener('keydown', onKey, true); window.removeEventListener('resize', onSize);
      m.remove(); document.body.classList.remove('clipopen'); open = null;
      if (from && from.focus && from.isConnected) from.focus({ preventScroll: true });
    }
    x.onclick = shut; m.onclick = (e) => { if (e.target === m) shut(); };
    document.addEventListener('keydown', onKey, true); window.addEventListener('resize', onSize);
    document.body.classList.add('clipopen');
    open = { close: shut };
    setTimeout(() => { if (!st.shut) bPlay.focus({ preventScroll: true }); }, 0);
    try { beepInit(); } catch (e) { /* no sound */ } // made inside the tap that opened the clip, so phones allow the sounds

    // the timing list and the voice file of the page's language (English until a language has its own)
    const base = (a.base || '') + 'clips/' + a.id + '.';
    const CLIP_LANGS = ['en']; // the languages that have their own voice files
    const load = (lang) => fetch(base + lang + '.json').then((r) => { if (!r.ok) throw new Error('no clip'); return r.json(); });
    (a.timing ? Promise.resolve(a.timing) : load(CLIP_LANGS.indexOf(a.lang) >= 0 ? a.lang : 'en')).then((T) => {
      if (st.shut) return;
      let look = a.look || {}; try { const l = localStorage.getItem('tt-clip-look') || ''; if (l) look = { black: /black/.test(l), soft: !/solid/.test(l), raw: l }; } catch (e) { /* blocked */ } // tt-clip-look: only for comparing looks while testing
      st.T = T; st.scene = SCENES[a.id](T, a.pic, look);
      note.textContent = T.standIn ? 'Test voice: this is the computer voice. The real voice comes later.' : '';
      note.hidden = !T.standIn;
      if (T.audio && !a.silent) { st.audio = new Audio(base.replace(/[^/]*$/, '') + T.audio); st.audio.preload = 'auto'; fetch(st.audio.src).catch(() => {}); } // the fetch saves a whole copy for use without internet (sw.js clipSound)
      label(); paint();
      if (!a.still) play();
    }, () => { cap.textContent = tr('This part of the app could not be loaded. Check your internet connection and try again.'); cap.hidden = false; });
    label();
    // for the tests and the screen recording: show any moment of the clip
    open.debug = { seek: (t) => { if (st.playing) pause(); st.pretend = true; seek(t); }, length: () => (st.scene ? st.scene.length : 0), state: st, play, pause };
    return open;
  }
  window.TTClip = { open: openClip, close, has: (id) => !!SCENES[id], current: () => open, render };
})();
