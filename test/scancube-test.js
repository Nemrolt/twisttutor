// Tests the camera scan of the 2x2, 4x4 and 5x5 (scan.js Detect, scancube.js, the scan window's logic in scanlive.js)
// with generated pictures. Run from the project folder: node test/scancube-test.js <size> [picturesPerLevel] [cubesPerLevel]
// A: is one side found in one picture? B: whole cubes from one picture per side. C: the scan window's own flow, frame by
//    frame like a video, with one side shown twice, until it hands over a cube.
require('../scan.js');
require('../scancube.js');
const Sy = require('./scan-synth.js');
require('../scanlive.js');
const SC = globalThis.ScanCube, D = globalThis.Detect, Live = globalThis.ScanLive, M = globalThis.CubeModel;
const n = +process.argv[2] || 2, NF = +process.argv[3] || 40, NC = +process.argv[4] || 15, S = 480;
const sch = M.SCHEMES.yellow, rnd = Sy.rng(1234 + n), m = SC.model(n), e = m.e, LET = 'RLUDFB';
const DIRS = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
let problems = 0;
const say = (t) => console.log(t);
// the true cube turned the way the scan hands it over (5x5 centres in place; even cubes: bottom-back-left corner in place)
const normal = (st) => {
  for (const map of m.turnMaps) {
    const o = new Array(st.length); st.forEach((v, i) => { o[map[i]] = v; });
    const ok = n % 2 ? LET.split('').every((f, d) => o[m.loc(DIRS[d].map((v) => v * e), d)] === f) : [1, 3, 5].every((d) => o[m.loc([-e, -e, -e], d)] === LET[d]);
    if (ok) return o;
  }
  return null;
};
function geomOK(det, truth) {
  if (!det) return false;
  const sp = Math.hypot(truth.cells[0][0] - truth.cells[1][0], truth.cells[0][1] - truth.cells[1][1]), ID = Array.from({ length: n * n }, (_, i) => i);
  for (let k = 0; k < 4; k++) { const idx = SC.rotN(ID, n, k); if (det.cells.every((c, j) => Math.hypot(c[0] - truth.cells[idx[j]][0], c[1] - truth.cells[idx[j]][1]) < 0.3 * sp)) return true; }
  return false;
}
const pic = (st, face, o) => Sy.render(st, sch, face, Object.assign({ W: S, H: S, n }, o));
say(n + 'x' + n + ' camera scan, generated pictures');

// 0. the scan's stickers are the colour entry's / solver's stickers
{
  const V = n === 4 ? require('../solver4.js') : n === 5 ? require('../solver5.js') : null;
  if (V) { const same = V.LOCS.length === m.stickers.length && m.stickers.every((q) => V.loc(q.p, q.d) !== undefined); say('Every sticker exists in the solver: ' + (same ? 'yes' : 'NO')); if (!same) problems++; }
}

say('\nA. One picture: side found with all tiles in place (found & right / found but wrong / not found)');
const minA = { 2: 0.95, 4: 0.9, 5: 0.85 }[n];
for (let level = 1; level <= 7; level++) for (const sl of [false, true]) {
  let ok = 0, wrong = 0, miss = 0;
  for (let k = 0; k < NF; k++) {
    const img = pic(SC.randomCube(n, rnd), LET[k % 6], { level, seed: 900 * level + k + (sl ? 450 : 0), stickerless: sl, spin: k % 4 });
    const det = D.detect(img, { n });
    if (!det || det.found < Math.ceil(n * n * 0.55)) miss++; else if (geomOK(det, img.truth)) ok++; else wrong++;
  }
  say(`level ${level} ${Sy.LEVELS[level].name.split(',')[0]} · ${sl ? 'stickerless' : 'stickers'}: ${ok}/${NF} · ${wrong} · ${miss}`);
  if (level <= 4 && ok < NF * minA) problems++;
}

say('\nB. Whole cubes, one picture per side (up to 4 tries per side): six sides exactly right · right after checking the ringed stickers' + (n === 2 ? ' · five sides: finished and right / finished but wrong / asked for the sixth' : ''));
for (let level = 1; level <= 6; level++) for (const sl of [false, true]) {
  let six = 0, ringOK = 0, five = 0, fiveWrong = 0, fiveMore = 0, done = 0;
  for (let c = 0; c < NC; c++) {
    const st = SC.randomCube(n, rnd), truth = normal(st), order = LET.split('').sort(() => rnd() - 0.5), sides = [];
    for (const [q, face] of order.entries()) {
      let det = null;
      for (let t = 0; t < 4 && !det; t++) { const img = pic(st, face, { level, seed: 31 + c * 37 + q * 5 + t * 1001 + level * 100000 + (sl ? 7 : 0), stickerless: sl, spin: Math.floor(rnd() * 4) }); const d = D.detect(img, { n }); if (d && d.found >= Math.ceil(n * n * 0.55) && geomOK(d, img.truth)) det = d; }
      if (!det) break;
      sides.push({ rgb: det.colours });
    }
    if (sides.length < 6) continue;
    done++;
    const r = SC.resolve(n, sides, sch), bad = r.st ? r.st.map((v, i) => (v !== truth[i] ? i : -1)).filter((i) => i >= 0) : [0];
    if (!bad.length) six++;
    if (r.st && bad.every((i) => r.check.includes(i))) ringOK++;
    if (n === 2) {
      const r5 = SC.resolve(n, sides.slice(0, 5), sch);
      if (r5.decided) { if (r5.st.every((v, i) => v === truth[i])) five++; else fiveWrong++; } else fiveMore++;
    }
  }
  say(`level ${level} · ${sl ? 'stickerless' : 'stickers'}: ${six}/${done} · ${ringOK}/${done}` + (n === 2 ? ` · ${five} / ${fiveWrong} / ${fiveMore}` : '') + (done < NC ? ` (${NC - done} cubes had a side never found)` : ''));
  if (level <= 4 && ringOK < done) problems++;
  if (fiveWrong > 0 && level <= 4) problems++;
}

say('\nC. The scan window\'s flow, like a video: 8 still frames per side, then 3 frames of turning; the 2nd side is shown again');
say('   cube handed over · exactly right · right after checking rings · finished from 5 sides · "already scanned" shown');
for (const level of [2, 4, 6]) {
  let handed = 0, right = 0, ringOK = 0, fromFive = 0, dup = 0, runs = 0;
  for (let c = 0; c < 12; c++) {
    const st = SC.randomCube(n, rnd), truth = normal(st), order = LET.split('').sort(() => rnd() - 0.5);
    order.splice(3, 0, order[1]);
    const flow = Live.Flow('yellow', n);
    let res = null, sawDup = false;
    for (let pass = 0; pass < 2 && !res; pass++) for (const [q, face] of order.entries()) {
      if (res) break;
      const base = pic(st, face, { level, seed: 5000 + c * 50 + q + level * 7777 + pass * 333, spin: (q + pass) % 4, stickerless: c % 2 === 1 });
      for (let f = 0; f < 8 && !res; f++) {
        const img = { width: S, height: S, data: new Uint8ClampedArray(base.data) };
        for (let i = 0; i < img.data.length; i += 4) for (let ch = 0; ch < 3; ch++) img.data[i + ch] += (rnd() - 0.5) * 10;
        const out = flow.feed(img);
        if (out.out && out.out.state === 'duplicate') sawDup = true;
        if (out.done) res = out.done;
      }
      for (let f = 0; f < 3 && !res; f++) flow.feed({ width: S, height: S, data: new Uint8ClampedArray(S * S * 4).fill(90) });
    }
    runs++; if (sawDup) dup++;
    if (res) {
      handed++;
      const bad = res.st.map((v, i) => (v !== truth[i] ? i : -1)).filter((i) => i >= 0);
      if (!bad.length) right++;
      if (bad.every((i) => res.check.includes(i))) ringOK++;
      if (res.how === 'five') fromFive++;
    }
  }
  say(`level ${level}: ${handed}/${runs} · ${right}/${runs} · ${ringOK}/${runs} · ${fromFive}/${runs} · ${dup}/${runs}`);
  if (level <= 4 && ringOK < runs * 0.9) problems++;
}
say('\n' + (problems ? problems + ' problem(s)' : 'No problems'));
process.exitCode = problems ? 1 : 0;
