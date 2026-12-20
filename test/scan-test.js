// Tests the 3x3 camera scan of the site (scan.js + the scan window's logic in scanlive.js) with generated pictures.
// Run from the project folder: node test/scan-test.js [picturesPerLevel] [cubesPerLevel]
// A: is one side found in one picture? B: whole cubes from one picture per side. C: the scan window's own flow,
//    frame by frame like a video, with one side shown twice, until it hands over a cube (from five or six sides).
require('../scan.js');
const Sy = require('./scan-synth.js');
require('../scanlive.js');
const M = globalThis.CubeModel, D = globalThis.Detect, Sc = globalThis.Scanner, Live = globalThis.ScanLive;
const NF = +process.argv[2] || 60, NC = +process.argv[3] || 20, S = 480; // the site reads a 480 x 480 square
const sch = M.SCHEMES.yellow, rnd = Sy.rng(4242);
let problems = 0;
const say = (s) => console.log(s);

function geomOK(det, truth) { // every cell on its true tile, in a turned (never mirrored) order
  if (!det) return false;
  const sp = Math.hypot(truth.cells[0][0] - truth.cells[1][0], truth.cells[0][1] - truth.cells[1][1]);
  for (let k = 0; k < 4; k++) {
    const idx = M.rot([0, 1, 2, 3, 4, 5, 6, 7, 8], k);
    if (det.cells.every((c, j) => Math.hypot(c[0] - truth.cells[idx[j]][0], c[1] - truth.cells[idx[j]][1]) < 0.3 * sp)) return true;
  }
  return false;
}
const pic = (st, face, o) => Sy.render(st, sch, face, Object.assign({ W: S, H: S }, o));

// 0. the scan's sticker order is the solver's
{
  const V = require('../solver.js');
  const same = V.LOCS.length === M.LOCS.length && M.LOCS.every((l, i) => JSON.stringify(l) === JSON.stringify(V.LOCS[i]));
  let solved = 0;
  for (let n = 0; n < 10; n++) { const st = M.randomCube(rnd); const r = V.solve(st); if (r && r.error === undefined) solved++; }
  say('Sticker order same as the solver: ' + (same ? 'yes' : 'NO') + ' · random scan cubes the solver accepts: ' + solved + '/10');
  if (!same || solved < 10) problems++;
}

say('\nA. One picture: side found with all nine tiles in place (found & right / found but wrong / not found)');
for (let level = 1; level <= 7; level++) for (const sl of [false, true]) {
  let ok = 0, wrong = 0, miss = 0;
  for (let n = 0; n < NF; n++) {
    const img = pic(M.randomCube(rnd), M.LET[n % 6], { level, seed: 900 * level + n + (sl ? 450 : 0), stickerless: sl, spin: n % 4 });
    const det = D.detect(img);
    if (!det || det.found < 5) miss++; else if (geomOK(det, img.truth)) ok++; else wrong++;
  }
  say(`level ${level} ${Sy.LEVELS[level].name} · ${sl ? 'stickerless' : 'stickers'}: ${ok}/${NF} · ${wrong} · ${miss}`);
  if (level <= 5 && ok < NF * 0.95) problems++;
}

say('\nB. Whole cubes, one picture per side (up to 4 tries per side): six sides exactly right · five sides right (with the one question when asked)');
for (let level = 1; level <= 6; level++) for (const sl of [false, true]) {
  let six = 0, five = 0, done = 0;
  for (let n = 0; n < NC; n++) {
    const st = M.randomCube(rnd), order = M.LET.split('').sort(() => rnd() - 0.5), sides = [];
    for (const [q, face] of order.entries()) {
      let det = null;
      for (let t = 0; t < 4 && !det; t++) { const img = pic(st, face, { level, seed: 31 + n * 37 + q * 5 + t * 1001 + level * 100000 + (sl ? 7 : 0), stickerless: sl, spin: Math.floor(rnd() * 4) }); const d = D.detect(img); if (d && d.found >= 5 && geomOK(d, img.truth)) det = d; }
      if (!det) break;
      sides.push({ rgb: det.colours });
    }
    if (sides.length < 6) continue;
    done++;
    const r = Sc.resolve(sides, sch);
    if (r.st.every((v, i) => v === st[i])) six++;
    const r5 = Sc.resolve(sides.slice(0, 5), sch);
    let got = r5.st;
    if (r5.ask) got = r5.ask.cands.find((c) => c[r5.ask.tile] === st[r5.ask.tile]) || got; else if (r5.needSixth) got = r.st;
    if (got.every((v, i) => v === st[i])) five++;
  }
  say(`level ${level} · ${sl ? 'stickerless' : 'stickers'}: ${six}/${done} · ${five}/${done}` + (done < NC ? ` (${NC - done} cubes had a side never found)` : ''));
  if (level <= 5 && six < done) problems++;
}

say('\nC. The scan window\'s flow (ScanLive.Flow), like a video: 8 still frames per side, then 3 frames of turning; the 2nd side is shown again');
say('   cube handed over and exactly right · finished from 5 sides · needed the one question · "already scanned" shown');
for (const level of [2, 4, 6]) {
  let right = 0, fromFive = 0, asked = 0, dup = 0, runs = 0;
  for (let n = 0; n < 20; n++) {
    const st = M.randomCube(rnd), order = M.LET.split('').sort(() => rnd() - 0.5);
    order.splice(3, 0, order[1]);
    const flow = Live.Flow('yellow');
    let res = null, sawDup = false;
    // a learner shows the sides; if the window asks the one question they answer it, else they show sides until it is done
    for (let pass = 0; pass < 2 && !res; pass++) for (const [q, face] of order.entries()) {
      if (res) break;
      const base = pic(st, face, { level, seed: 5000 + n * 50 + q + level * 7777 + pass * 333, spin: (q + pass) % 4, stickerless: n % 2 === 1 });
      for (let f = 0; f < 8 && !res; f++) {
        const img = { width: S, height: S, data: new Uint8ClampedArray(base.data) };
        for (let i = 0; i < img.data.length; i += 4) for (let c = 0; c < 3; c++) img.data[i + c] += (rnd() - 0.5) * 10;
        const out = flow.feed(img);
        if (out.out && out.out.state === 'duplicate') sawDup = true;
        if (out.done) res = out.done;
        else if (out.ask && !res) { res = flow.answer(st[out.ask.tile]); asked++; }
      }
      for (let f = 0; f < 3 && !res; f++) { const blank = { width: S, height: S, data: new Uint8ClampedArray(S * S * 4).fill(90) }; flow.feed(blank); }
    }
    runs++; if (sawDup) dup++;
    if (res && res.st.every((v, i) => v === st[i])) right++;
    if (res && res.how !== 'six') fromFive++;
  }
  say(`level ${level}: ${right}/${runs} · ${fromFive}/${runs} · ${asked}/${runs} · ${dup}/${runs}`);
  if (level <= 4 && right < runs * 0.9) problems++;
}

say('\n' + (problems ? problems + ' problem(s)' : 'No problems'));
process.exitCode = problems ? 1 : 0;
