// Tests for the Advanced F2L set (data/sets11.js): one piece of a pair is stuck in another slot, the other piece is on top.
// Run from the project folder:  node test/advanced-f2l-test.js
// For every algorithm, on the cube engine:
// 1. It can be read, and the case it starts from has the cross solved and is not solved already.
// 2. The case is what its group says: one piece of exactly one pair sits in another slot (edge: in the middle layer, corner: in the
//    bottom layer), and the other piece of that pair is in the top layer. Next slot / far slot as the group name says.
// 3. The two slots that are neither the pair's own slot nor the slot with the stuck piece are solved at the start.
// 4. After the algorithm the pair is solved, and the cross and those two slots are still solved (the whole cube ends solved).
// 5. Every other algorithm of a case, done from the case of the first one, also solves the pair and keeps the cross and the two slots.
// 6. The picture: only the centres, the cross, the pair and the two solved slots are in colour (the case's mask).
// And for the set: 36 cases, all different, 18 with the edge stuck and 18 with the corner stuck, which is every such case
// (3 other slots x 2 ways round x 3 turns of the corner on top; 3 other slots x 3 ways round x 2 turns of the edge on top).
global.window = { ALG_SETS: [], MORE_SETS: [] };
const dir = process.cwd();
for (const f of ['cube.js', 'data/sets11.js']) require(dir + '/' + f);
const C = window.Cube, set = window.ALG_SETS.find((s) => s.id === 'Advanced-F2L');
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
// the pairs with one piece on top and the other stuck in another slot
function stuck(S) {
  const out = [];
  for (let s = 0; s < 4; s++) {
    const k = corner(S, s), e = edge(S, s);
    if (k.pos[1] === 1 && e.pos[1] === 0 && slotOf(e.pos) !== s) out.push({ kind: 'edge', t: s, x: slotOf(e.pos) });
    if (e.pos[1] === 1 && k.pos[1] === -1 && slotOf(k.pos) !== s) out.push({ kind: 'corner', t: s, x: slotOf(k.pos) });
  }
  return out;
}
const placed = (S, t) => [corner(S, t), edge(S, t)].map((c) => c.pos.join() + ':' + DN.map((f) => dirOf(S, c, f) || '-').join('')).join(' ');
// the case, told from the pair's own slot, so that the same case in another slot gives the same words
function words(S, q) {
  const k = corner(S, q.t), e = edge(S, q.t), rel = (q.x - q.t + 4) % 4, first = FACES[(q.t + 1) % 4];
  const side = (d) => (d === 'U' || d === 'D' ? d : 'side' + ((FACES.indexOf(d) - q.t + 4) % 4));
  if (q.kind === 'edge') { const w = dirOf(S, k, 'D'), at = slotOf(k.pos); return ['edge', rel, side(dirOf(S, e, first)), w === 'U' ? 'up' : (FACES.indexOf(w) - at + 4) % 4 === 0 ? 'a' : 'b'].join(' '); }
  return ['corner', rel, side(dirOf(S, k, 'D')), dirOf(S, e, first) === 'U' ? 'a' : 'b'].join(' ');
}
const GROUPS = { 'Edge stuck in the next slot': ['edge', false], 'Edge stuck in the far slot': ['edge', true], 'Corner stuck in the next slot': ['corner', false], 'Corner stuck in the far slot': ['corner', true] };
const seen = new Map();
let cases = 0;
if (!set) fail('the set Advanced-F2L is missing'); else for (const g of set.g) {
  const want = GROUPS[g.n];
  if (!want) { fail(`unknown group "${g.n}"`); continue; }
  if (!g.t || !g.t.length) fail(`${g.n}: no text`);
  for (const k of g.c) {
    cases++;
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
      if (!i) { // the case of the picture
        const q = stuck(S).filter((x) => x.kind === want[0]);
        const fit = q.filter((x) => [0, 1, 2, 3].filter((s) => s !== x.t && s !== x.x).every((s) => slotOk(S, s)));
        if (fit.length !== 1) { fail(`${at}: ${fit.length} pairs fit "${g.n}" at the start`); return; }
        ref = Object.assign({ S }, fit[0]);
        if ((((ref.x - ref.t + 4) % 4) === 2) !== want[1]) fail(`${at}: the stuck piece is in the ${want[1] ? 'next' : 'far'} slot, not as the group says`);
        const w = words(S, ref);
        if (seen.has(w)) fail(`${k.n} is the same case as ${seen.get(w)}`); else seen.set(w, k.n);
        const others = [0, 1, 2, 3].filter((s) => s !== ref.t && s !== ref.x);
        const mask = 'only:c eD ' + [ref.t, ...others].map((s) => 'kD' + SN[s] + ' e' + SN[s]).join(' ');
        if (k.mask !== mask) fail(`${k.n}: mask "${k.mask}" should be "${mask}"`);
        // the picture shows the pair and the two solved slots in colour, and no piece of the open slot or the top layer
        for (const c of S) { const shown = [0, 1, 2, 3, 4, 5].some((hd) => C.facelet(S, c.pos, hd, k.mask) && C.facelet(S, c.pos, hd, k.mask) !== '-');
          const should = zeros(c) === 2 || (zeros(c) === 1 && c.home[1] === -1) || ((isCorner(c) || isEdge(c)) && slotOf(c.home) !== ref.x);
          if (zeros(c) < 3 && shown !== should) fail(`${k.n}: the piece that belongs at ${c.home.join()} is ${shown ? '' : 'not '}in colour`); }
      }
      if (!ref) return;
      // from the case of the picture: the pair gets solved, the cross and the two other slots stay
      const others = [0, 1, 2, 3].filter((s) => s !== ref.t && s !== ref.x);
      const R = C.clone(ref.S); C.applyMoves(R, mv); C.normalize(R);
      if (!slotOk(R, ref.t)) fail(`${at}: does not solve the pair of ${k.n}`);
      if (!crossOk(R)) fail(`${at}: breaks the cross`);
      for (const s of others) if (!slotOk(R, s)) fail(`${at}: breaks the ${SN[s]} slot`);
      // its own start shows the same pair in the same places, with the same two slots solved
      if (placed(S, ref.t) !== placed(ref.S, ref.t)) fail(`${at}: its own start shows the pair in other places than the picture of ${k.n}`);
      for (const s of others) if (!slotOk(S, s)) fail(`${at}: the ${SN[s]} slot is not solved at its start`);
    });
  }
}
const kinds = [...seen.keys()].map((w) => w.split(' ')[0]);
if (cases !== 36 || seen.size !== 36) fail(`${cases} cases, ${seen.size} different (36 expected)`);
if (kinds.filter((x) => x === 'edge').length !== 18 || kinds.filter((x) => x === 'corner').length !== 18) fail('not 18 edge cases and 18 corner cases');
console.log(`Advanced F2L: ${cases} cases (${seen.size} different), ${n} algorithms: ${bad} problems`);
process.exitCode = bad ? 1 : 0;
