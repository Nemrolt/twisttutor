// Tests for the Expert F2L set (data/sets11.js): both pieces of a pair sit in slots, and one other slot is still open.
// Run from the project folder:  node test/expert-f2l-test.js
// For every algorithm, on the cube engine:
// 1. It can be read, and the case it starts from has the cross solved and is not solved already.
// 2. The pair of the case (the first slot named in the case's mask) is not solved, and both its pieces sit in slots (none on top):
//    in the pair's own slot or in ONE other slot, the open slot. The two remaining slots are solved at the start.
// 3. The case is what its group says (corner solved / pair joined in another slot / edge flipped and corner in the next slot /
//    corner turned and edge in the next slot).
// 4. After the algorithm the pair is solved, and the cross and the two other slots are still solved (the whole cube ends solved).
// 5. Every other algorithm of a case, done from the case of the first one, also solves the pair and keeps the cross and the two slots,
//    and its own start shows the pair in the same places.
// 6. The picture: only the centres, the cross, the pair and the two solved slots are in colour (the case's mask).
// And for the set: 17 cases, all different.
global.window = { ALG_SETS: [], MORE_SETS: [] };
const dir = process.cwd();
for (const f of ['cube.js', 'data/sets11.js']) require(dir + '/' + f);
const C = window.Cube, set = window.ALG_SETS.find((s) => s.id === 'Expert-F2L');
let n = 0, bad = 0;
const fail = (m) => { bad++; if (bad <= 50) console.log('PROBLEM ' + m); };
const same = (a, b) => a.every((v, i) => v === b[i]);
const home = (c) => same(c.pos, c.home) && c.rot.every((v, i) => v === (i % 4 === 0 ? 1 : 0));
const zeros = (c) => c.home.filter((v) => v === 0).length;
const DN = ['R', 'L', 'U', 'D', 'F', 'B'], FACES = ['R', 'F', 'L', 'B'];
const SL = [[1, 1], [-1, 1], [-1, -1], [1, -1]], SN = ['FR', 'FL', 'BL', 'BR']; // the four slots, clockwise seen from above
const slotOf = (p) => SL.findIndex(([x, z]) => p[0] === x && p[2] === z);
const isCorner = (c) => zeros(c) === 0 && c.home[1] === -1, isEdge = (c) => zeros(c) === 1 && c.home[1] === 0;
const corner = (S, s) => S.find((c) => isCorner(c) && slotOf(c.home) === s), edge = (S, s) => S.find((c) => isEdge(c) && slotOf(c.home) === s);
const crossOk = (S) => S.filter((c) => zeros(c) === 1 && c.home[1] === -1).every(home);
const slotOk = (S, s) => home(corner(S, s)) && home(edge(S, s));
const dirOf = (S, c, face) => { for (let d = 0; d < 6; d++) if (C.facelet(S, c.pos, d, 'full') === face) return DN[d]; };
const placed = (S, t) => [corner(S, t), edge(S, t)].map((c) => c.pos.join() + ':' + DN.map((f) => dirOf(S, c, f) || '-').join('')).join(' ');
// where the two pieces of pair t sit, told from the pair's own slot, so that the same case in another slot gives the same words
function words(S, t) {
  const k = corner(S, t), e = edge(S, t), first = FACES[(t + 1) % 4];
  const side = (d) => (d === 'U' || d === 'D' ? d : 'side' + ((FACES.indexOf(d) - t + 4) % 4));
  return 'corner slot' + ((slotOf(k.pos) - t + 4) % 4) + ' ' + side(dirOf(S, k, 'D')) + ' | edge slot' + ((slotOf(e.pos) - t + 4) % 4) + ' ' + side(dirOf(S, e, first));
}
// what each group must show (k: the corner, e: the edge, t: the pair's slot, x: the open slot)
const next = (t, x) => (x - t + 4) % 4 !== 2;
const GROUPS = {
  'Corner solved, edge in another slot': (S, k, e, t, x) => home(k) && slotOf(e.pos) === x,
  'Pair in another slot': (S, k, e, t, x) => slotOf(k.pos) === x && slotOf(e.pos) === x && dirOf(S, k, 'D') === 'D' && FACES.filter((f) => dirOf(S, e, f)).every((f) => dirOf(S, e, f) === dirOf(S, k, f)), // joined: each side colour of the edge faces the same way as on the corner
  'Edge flipped, corner in the next slot': (S, k, e, t, x) => same(e.pos, e.home) && !home(e) && slotOf(k.pos) === x && next(t, x),
  'Corner turned, edge in the next slot': (S, k, e, t, x) => same(k.pos, k.home) && !home(k) && slotOf(e.pos) === x && next(t, x),
};
const seen = new Map();
let cases = 0;
if (!set) fail('the set Expert-F2L is missing'); else for (const g of set.g) {
  const want = GROUPS[g.n];
  if (!want) { fail(`unknown group "${g.n}"`); continue; }
  if (!g.t || !g.t.length) fail(`${g.n}: no text`);
  for (const k of g.c) {
    cases++;
    const m = /^only:c eD kD(FR|FL|BL|BR) e\1 kD(FR|FL|BL|BR) e\2 kD(FR|FL|BL|BR) e\3$/.exec(k.mask || '');
    if (!m) { fail(`${k.n}: mask "${k.mask}" is not of the form of this set`); continue; }
    const t = SN.indexOf(m[1]), others = [SN.indexOf(m[2]), SN.indexOf(m[3])], x = [0, 1, 2, 3].find((s) => s !== t && !others.includes(s));
    if (new Set([t, ...others]).size !== 3) { fail(`${k.n}: the mask names a slot twice`); continue; }
    let ref = null;
    k.a.forEach((a, i) => {
      n++;
      const at = `${k.n} "${a.m}"`;
      let mv; try { mv = C.parseAlg(a.m, 3); } catch (e) { fail(`${at}: cannot be read`); return; }
      const S = C.startState(mv, 3);
      if (C.looksSolved(S)) { fail(`${at}: starts solved`); return; }
      if (!crossOk(S)) fail(`${at}: the cross is not solved at the start`);
      const end = C.clone(S); C.applyMoves(end, mv);
      if (!C.looksSolved(end)) fail(`${at}: does not end solved`);
      const kc = corner(S, t), ke = edge(S, t);
      if (slotOk(S, t)) fail(`${at}: the pair is already solved at the start`);
      for (const c of [kc, ke]) if (c.pos[1] === 1 || ![t, x].includes(slotOf(c.pos))) fail(`${at}: a piece of the pair is not in its own slot or the open slot`);
      for (const s of others) if (!slotOk(S, s)) fail(`${at}: the ${SN[s]} slot is not solved at the start`);
      if (!i) {
        ref = S;
        if (!want(S, kc, ke, t, x)) fail(`${at}: the case is not what the group "${g.n}" says`);
        const w = words(S, t);
        if (seen.has(w)) fail(`${k.n} is the same case as ${seen.get(w)}`); else seen.set(w, k.n);
        for (const c of S) { const shown = [0, 1, 2, 3, 4, 5].some((hd) => C.facelet(S, c.pos, hd, k.mask) && C.facelet(S, c.pos, hd, k.mask) !== '-');
          const should = zeros(c) === 2 || (zeros(c) === 1 && c.home[1] === -1) || ((isCorner(c) || isEdge(c)) && slotOf(c.home) !== x);
          if (zeros(c) < 3 && shown !== should) fail(`${k.n}: the piece that belongs at ${c.home.join()} is ${shown ? '' : 'not '}in colour`); }
      }
      if (!ref) return;
      const R = C.clone(ref); C.applyMoves(R, mv); C.normalize(R);
      if (!slotOk(R, t)) fail(`${at}: does not solve the pair of ${k.n}`);
      if (!crossOk(R)) fail(`${at}: breaks the cross`);
      for (const s of others) if (!slotOk(R, s)) fail(`${at}: breaks the ${SN[s]} slot`);
      if (placed(S, t) !== placed(ref, t)) fail(`${at}: its own start shows the pair in other places than the picture of ${k.n}`);
    });
  }
}
if (cases !== 17 || seen.size !== 17) fail(`${cases} cases, ${seen.size} different (17 expected)`);
console.log(`Expert F2L: ${cases} cases (${seen.size} different), ${n} algorithms: ${bad} problems`);
process.exitCode = bad ? 1 : 0;
