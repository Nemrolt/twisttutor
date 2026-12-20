// Tests the camera scan of the Pyraminx, Skewb and Megaminx (scanpuz.js, the scan window's logic in scanlive.js) with
// generated pictures. Run from the project folder: node test/scanpuz-test.js <Pyraminx|Skewb|Megaminx> [picturesPerLevel] [puzzlesPerLevel]
// A: is one side found in one picture? B: whole puzzles from one picture per side. C: the scan window's own flow, frame by
//    frame like a video, with one side shown twice, until it hands over a puzzle.
globalThis.window = globalThis;
require('../puzzles.js');
require('../megasolver.js');
require('../scan.js');
require('../scancube.js');
require('../scanpuz.js');
require('../scanlive.js');
const Sy = require('./scan-synth.js'), PS = require('./scanpuz-synth.js');
const SP = globalThis.ScanPuz, Live = globalThis.ScanLive, Z = globalThis.Puzzles;
const name = process.argv[2] || 'Skewb', NF = +process.argv[3] || 30, NC = +process.argv[4] || 10, S = 480;
const M = SP.model(name), rnd = Sy.rng(4321 + name.length);
let problems = 0;
const say = (t) => console.log(t);
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], mul = (a, k) => a.map((v) => v * k);
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a) => mul(a, 1 / Math.sqrt(dot(a, a))), mid = (p) => mul(p.reduce(add), 1 / p.length);

// the puzzle turned as a whole, as sticker maps: the scan may hand the puzzle over held any way
const base = Z.start(name, [], '', false), home = base.st.map((s) => mid(s.p)), turns = [];
const frameOf = (f, v) => { const o = M.faces[f].o, n = M.faces[f].n, u = unit(sub(base.faces[f][v], o)); return [u, cross(n, u), n]; };
for (let f = 0; f < M.total; f++) for (let v = 0; v < M.m; v++) {
  const [a1, a2, a3] = frameOf(0, 0), [b1, b2, b3] = frameOf(f, v);
  const map = home.map((h) => { const c = [dot(h, a1), dot(h, a2), dot(h, a3)], q = add(add(mul(b1, c[0]), mul(b2, c[1])), mul(b3, c[2])); return home.findIndex((x) => Math.abs(x[0] - q[0]) + Math.abs(x[1] - q[1]) + Math.abs(x[2] - q[2]) < 1e-6); });
  if (map.every((i) => i >= 0)) turns.push(map);
}
// the stickers that are wrong (scan numbering), for the turn and colour naming that fit best. The solver only looks at
// which stickers share a colour, so a different naming of the colours is not an error.
function wrong(got, truth) {
  let best = null;
  for (const map of turns) {
    const votes = new Map();
    truth.forEach((y, i) => { const x = got[map[i]]; if (!votes.has(x)) votes.set(x, new Map()); votes.get(x).set(y, (votes.get(x).get(y) || 0) + 1); });
    const nm = new Map([...votes].map(([x, m]) => [x, [...m].sort((a, b) => b[1] - a[1])[0][0]]));
    const bad = truth.map((y, i) => (nm.get(got[map[i]]) !== y ? map[i] : -1)).filter((i) => i >= 0);
    if (!best || bad.length < best.length) best = bad;
  }
  return best;
}
// right after checking the rings: the learner sets every ringed sticker to its real colour; are all the others right,
// for some turn of the whole puzzle and some naming of the colours?
function ringsCover(got, truth, check) {
  const ringed = new Set(check);
  return turns.some((map) => {
    const nm = new Map();
    return truth.every((y, i) => { const j = map[i]; if (ringed.has(j)) return true; const x = got[j]; if (!nm.has(x)) nm.set(x, y); return nm.get(x) === y; });
  });
}
function geomOK(det, truth) { // the side's stickers sit on a side of the puzzle in the picture (the one in front or one beside it)
  if (!det) return false;
  for (const cs of [truth.cells, ...truth.others.map((x) => x.cells)]) for (const rot of M.T.rots) {
    if (Math.max(...rot.map((ri, k) => Math.hypot(det.cells[ri][0] - cs[k][0], det.cells[ri][1] - cs[k][1]))) < 0.12 * det.size) return true;
  }
  return false;
}
const pic = (st, face, o) => PS.render(name, st, face, Object.assign({ W: S, H: S }, o));
const minFound = Math.ceil(M.K * 0.6);
say(name + ' camera scan, generated pictures: ' + M.total + ' sides of ' + M.K + ' stickers');

say('\nA. One picture: side found (found & right / found but wrong / not found)');
for (let level = 1; level <= 7; level++) for (const sl of [false, true]) {
  let ok = 0, bad = 0, miss = 0;
  for (let k = 0; k < NF; k++) {
    const img = pic(PS.randomPuzzle(name, rnd), k % M.total, { level, seed: 900 * level + k + (sl ? 450 : 0), stickerless: sl, spin: k % M.m });
    const det = SP.detect(img, name);
    if (!det || det.found < minFound) miss++; else if (geomOK(det, img.truth)) ok++; else bad++;
  }
  say(`level ${level} ${Sy.LEVELS[level].name.split(',')[0]} · ${sl ? 'stickerless' : 'stickers'}: ${ok}/${NF} · ${bad} · ${miss}`);
  if (level <= 4 && ok < NF * 0.85) problems++;
  if (level <= 5 && bad > NF * 0.05) problems++;
}

say('\nB. Whole puzzles, one picture per side (up to 4 tries per side): exactly right · right after checking the ringed stickers · nothing fits');
for (let level = 1; level <= 6; level++) for (const sl of [false, true]) {
  let exact = 0, ringOK = 0, none = 0, done = 0;
  for (let c = 0; c < NC; c++) {
    const st = PS.randomPuzzle(name, rnd), order = M.faces.map((_, i) => i).sort(() => rnd() - 0.5), sides = [];
    for (const [q, face] of order.entries()) {
      let det = null;
      for (let t = 0; t < 4 && !det; t++) { const img = pic(st, face, { level, seed: 31 + c * 37 + q * 5 + t * 1001 + level * 100000 + (sl ? 7 : 0), stickerless: sl, spin: Math.floor(rnd() * M.m) }); const d = SP.detect(img, name); if (d && d.found >= minFound && geomOK(d, img.truth)) det = d; }
      if (!det) break;
      sides.push({ rgb: det.colours, miss: det.info.map((x) => !!x.miss) });
    }
    if (sides.length < M.total) continue;
    done++;
    const r = SP.resolve(name, sides);
    if (!r) { none++; continue; }
    const bad = wrong(r.st, st);
    if (!bad.length) exact++;
    if (ringsCover(r.st, st, r.check)) ringOK++;
  }
  say(`level ${level} · ${sl ? 'stickerless' : 'stickers'}: ${exact}/${done} · ${ringOK}/${done} · ${none}` + (done < NC ? ` (${NC - done} puzzles had a side never found)` : ''));
  if (level <= 4 && ringOK < done) problems++;
}

say('\nC. The scan window\'s flow, like a video: 8 still frames per side, then 3 frames of turning; the 2nd side is shown again');
say('   puzzle handed over · exactly right · right after checking rings · "already scanned" shown · scanned again (nothing fit)');
for (const level of [2, 4, 6]) {
  let handed = 0, right = 0, ringOK = 0, dup = 0, again = 0, runs = 0;
  for (let c = 0; c < NC; c++) {
    const st = PS.randomPuzzle(name, rnd), order = M.faces.map((_, i) => i).sort(() => rnd() - 0.5);
    order.splice(3, 0, order[1]);
    const flow = Live.Flow('yellow', 3, name);
    let res = null, sawDup = false, sawAgain = false;
    for (let pass = 0; pass < 3 && !res; pass++) for (const [q, face] of order.entries()) {
      if (res) break;
      const base0 = pic(st, face, { level, seed: 5000 + c * 50 + q + level * 7777 + pass * 333, spin: (q + pass) % M.m, stickerless: c % 2 === 1 });
      for (let f = 0; f < 8 && !res; f++) {
        const img = { width: S, height: S, data: new Uint8ClampedArray(base0.data) };
        for (let i = 0; i < img.data.length; i += 4) for (let ch = 0; ch < 3; ch++) img.data[i + ch] += (rnd() - 0.5) * 10;
        const out = flow.feed(img);
        if (out.out && out.out.state === 'duplicate') sawDup = true;
        if (/did not fit/.test(out.status)) sawAgain = true;
        if (out.done) res = out.done;
      }
      for (let f = 0; f < 3 && !res; f++) flow.feed({ width: S, height: S, data: new Uint8ClampedArray(S * S * 4).fill(90) });
    }
    runs++; if (sawDup) dup++; if (sawAgain) again++;
    if (res) {
      handed++;
      const bad = wrong(res.st, st);
      if (!bad.length) right++;
      if (ringsCover(res.st, st, res.check)) ringOK++;
    }
  }
  say(`level ${level}: ${handed}/${runs} · ${right}/${runs} · ${ringOK}/${runs} · ${dup}/${runs} · ${again}/${runs}`);
  if (level <= 4 && ringOK < runs * 0.9) problems++;
}
say('\n' + (problems ? problems + ' problem(s)' : 'No problems'));
process.exitCode = problems ? 1 : 0;
