// Blindfolded solving, beginner method (one swap algorithm for edges, one for corners, a letter for every sticker).
// Letters: faces in the order top, left, front, right, back, bottom; on each face clockwise from the top-left sticker.
// Hold the cube with white on top and green in front. Edge buffer: top-right. Corner buffer: top-left-back.
(function () {
  const C = window.Cube;
  const DIR = { R: 0, L: 1, U: 2, D: 3, F: 4, B: 5 }, AX = { R: [0, 1], L: [0, -1], U: [1, 1], D: [1, -1], F: [2, 1], B: [2, -1] };
  // letter -> piece (its faces) and the face the sticker is on
  const EDGES = { A: 'UB', B: 'UR', C: 'UF', D: 'UL', E: 'LU', F: 'LF', G: 'LD', H: 'LB', I: 'FU', J: 'FR', K: 'FD', L: 'FL',
    M: 'RU', N: 'RB', O: 'RD', P: 'RF', Q: 'BU', R: 'BL', S: 'BD', T: 'BR', U: 'DF', V: 'DR', W: 'DB', X: 'DL' };
  const CORNERS = { A: 'ULB', B: 'UBR', C: 'URF', D: 'UFL', E: 'LBU', F: 'LUF', G: 'LFD', H: 'LDB', I: 'FLU', J: 'FUR', K: 'FRD', L: 'FDL',
    M: 'RFU', N: 'RUB', O: 'RBD', P: 'RDF', Q: 'BRU', R: 'BUL', S: 'BLD', T: 'BDR', U: 'DLF', V: 'DFR', W: 'DRB', X: 'DBL' };
  const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWX'.split('');
  const key = (faces) => faces.split('').sort().join('');
  const posOf = (faces) => { const p = [0, 0, 0]; for (const f of faces) p[AX[f][0]] = AX[f][1]; return p; };
  function table(map) { // for each letter: the other letters of the same piece, in the order of the piece's faces as written
    const out = {};
    for (const l of LETTERS) {
      const faces = map[l], rest = [];
      for (let k = 1; k < faces.length; k++) { const want = faces.slice(k) + faces.slice(0, k); rest.push(LETTERS.find((m) => map[m] === want)); }
      out[l] = { faces, pos: posOf(faces), d: DIR[faces[0]], rest, piece: key(faces) };
    }
    return out;
  }
  const E = table(EDGES), K = table(CORNERS);
  // which home sticker sits at every letter's place
  function read(cubies, T) {
    const at = {};
    for (const l of LETTERS) {
      const t = T[l], cols = t.faces.split('').map((f) => C.facelet(cubies, t.pos, DIR[f], 'full'));
      at[l] = LETTERS.find((m) => T[m].piece === key(cols.join('')) && T[m].faces[0] === cols[0]);
    }
    return at;
  }
  function swap(at, T, b, x) { // the sticker at x goes to the buffer sticker b, and the other way round; the rest of the two pieces follows
    const B = [b].concat(T[b].rest), X = [x].concat(T[x].rest);
    for (let k = 0; k < B.length; k++) { const v = at[B[k]]; at[B[k]] = at[X[k]]; at[X[k]] = v; }
  }
  const solved = (at) => LETTERS.every((l) => at[l] === l);
  function memoFor(at0, T, b) { // one correct letter sequence
    const at = Object.assign({}, at0), out = [], mine = [b].concat(T[b].rest);
    for (let guard = 0; guard < 60 && !solved(at); guard++) {
      let t = at[b];
      if (mine.includes(t)) t = LETTERS.find((l) => !mine.includes(l) && at[l] !== l); // the buffer piece is home: start a new round at any piece that is still wrong
      out.push(t);
      swap(at, T, b, t);
    }
    return out;
  }
  function check(at0, T, b, letters) { // does this sequence solve these pieces? -> { ok, bad: index of a letter that cannot be used }
    const at = Object.assign({}, at0), mine = [b].concat(T[b].rest);
    for (let i = 0; i < letters.length; i++) {
      if (!T[letters[i]] || mine.includes(letters[i])) return { ok: false, bad: i };
      swap(at, T, b, letters[i]);
    }
    return { ok: solved(at), left: LETTERS.filter((l) => at[l] !== l).length / (b === 'B' ? 2 : 3) };
  }
  const T_PERM = "R U R' U' R' F R2 U' R' U' R U R' F'", Y_PERM = "R U' R' U' R U R' F' R U R' U' R' F R", PARITY = "R U' R' U' R U R D R' U' R D' R' U2 R' U'";
  // set-up turns that bring a sticker to the swap place (edges: top-left, corners: bottom-front-right) without touching the buffer
  const SETUP_E = { A: "Lw2 D' Lw2", C: 'Lw2 D Lw2', D: '', E: "L Dw' L", F: "Dw' L", G: "L' Dw' L", H: "Dw L'", I: "Lw D' L2", J: 'Dw2 L', K: 'Lw D L2', L: "L'",
    N: 'Dw L', O: "D' Lw D L2", P: "Dw' L'", Q: "Lw' D L2", R: 'L', S: "Lw' D' L2", T: "Dw2 L'", U: "D' L2", V: 'D2 L2', W: 'D L2', X: 'L2' };
  const SETUP_C = { B: "R D'", C: 'F', D: "F R'", F: 'F2', G: 'D2 R', H: 'D2', I: "F' D", J: 'F2 D', K: 'F D', L: 'D', M: "R'", N: 'R2', O: 'R', P: '',
    Q: "R' F", S: "D' R", T: "D'", U: "F'", V: "D' F'", W: "D2 F'", X: "D F'" };
  const undo = (text) => (text ? text.split(' ').reverse().map((m) => (/2$/.test(m) ? m : /'$/.test(m) ? m.slice(0, -1) : m + "'")).join(' ') : '');
  // the turns for a whole memo, as the method does them
  function turns(edges, corners) {
    const out = [];
    for (const l of edges) out.push(SETUP_E[l], T_PERM, undo(SETUP_E[l]));
    if (edges.length % 2) out.push(PARITY);
    for (const l of corners) out.push(SETUP_C[l], Y_PERM, undo(SETUP_C[l]));
    return out.filter(Boolean).join(' ');
  }
  window.BLD = { E, K, LETTERS, read, memoFor, check, turns, undo, T_PERM, Y_PERM, PARITY, SETUP_E, SETUP_C,
    edges: (cubies) => read(cubies, E), corners: (cubies) => read(cubies, K) };
})();
