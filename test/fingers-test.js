// Proof for the finger tricks lesson (data/learn.js, course FingerTricks). Run from the project folder:  node test/fingers-test.js
// The cube has no hands, so the lesson draws one finger on the sticker it touches. This test checks, on the site's own cube engine:
// 1. Every drawn finger touches a sticker that faces the viewer of its picture (nothing is drawn on a hidden side).
// 2. In every picture with a finger and a turn, the touched piece is part of the layer that turns, and it goes where the text says
//    (U pulls the back right corner to the front, a push sends it sideways, F pushes the top right corner down, ...).
// 3. Every algorithm of the lesson (example cards and animations) is an algorithm of one of the site's sets, which are proven
//    by the other tests, or the right 4 moves of the beginner course. Every animation ends on the solved cube, and has one
//    finger line for each move.
// 4. Every picture can be drawn.
const fs = require('fs'), vm = require('vm');
const dir = process.cwd();
const ctx = { console }; ctx.window = ctx; vm.createContext(ctx);
const loader = fs.readFileSync(dir + '/tt-load.js', 'utf8');
const files = [...new Set([...loader.matchAll(/'(data\/[a-z0-9]+\.js)'/g)].map((m) => m[1]))];
for (const f of ['cube.js', ...files, 'data/site.js', 'print/picture.js']) vm.runInContext(fs.readFileSync(dir + '/' + f, 'utf8'), ctx, { filename: f });
const C = ctx.Cube, S = ctx.TT_SITE, COURSE = S.COURSES.find((c) => c.id === 'FingerTricks');
let bad = 0, checks = 0;
const fail = (m) => { bad++; console.log('PROBLEM ' + m); };
const check = (cond, m) => { checks++; if (!cond) fail(m); };
check(!!COURSE, 'the course FingerTricks is missing');
const P = (s) => C.parseAlg(s, 3);
const DV = { R: [1, 0, 0], L: [-1, 0, 0], U: [0, 1, 0], D: [0, -1, 0], F: [0, 0, 1], B: [0, 0, -1] };
const posOf = (name) => { const p = [0, 0, 0]; for (const ch of name) DV[ch].forEach((v, i) => { if (v) p[i] = v; }); return p; };
const nameOf = (p) => ['U', 'D', 'F', 'B', 'R', 'L'].filter((ch) => DV[ch].some((v, i) => v && p[i] === v)).join('');
const same = (a, b) => a.split('').sort().join('') === b.split('').sort().join('');
const goesTo = (turn, at) => { const c = C.solved(3), x = c.find((y) => y.pos.join() === posOf(at).join()); C.applyMoves(c, P(turn)); return nameOf(x.pos); };
const norm = (a) => a.replace(/[()]/g, ' ').trim().split(/\s+/).join(' ');

// where each picture's touched piece must go: turn + piece -> place (as the text of the step says)
const WANT = { "U UBR": 'UFR', "U' UBL": 'UFL', "U UBL": 'UBR', "U' UBR": 'UBL', 'F UFR': 'DFR', "F' DFR": 'UFR', 'D DBL': 'DFL', "D' DBR": 'DFR', "M' DB": 'DF',
  'R DFR': 'UFR', "R' DFR": 'DBR', "L' DFL": 'UFL', 'L DFL': 'DBL' };
let pics = 0, fingers = 0;
for (const g of COURSE.g) for (const pic of g.pics || []) for (const fr of pic.f || []) {
  pics++;
  const yaw = fr.yaw != null ? fr.yaw : fr.side === 'L' ? 0.6 : fr.side === 'B' ? -2.54 : -0.6, pitch = fr.pitch != null ? fr.pitch : fr.under ? -0.5 : 0.5, cam = C.camAt(yaw, pitch, 1);
  try { const sv = new ctx.TT_PICTURE.SvgCtx(72, 72); C.drawPic(sv, 72, 72, fr, 'yellow'); check(sv.svg().length > 200, g.n + ': an empty picture'); } catch (e) { fail(g.n + ': picture "' + fr.cap + '" cannot be drawn: ' + e.message); }
  for (const f of fr.fingers || []) {
    fingers++;
    check(C.fingerSeen(f, 1, cam), g.n + ': the finger on ' + f.at + ' (' + f.d + ') touches a sticker the picture does not show');
    check(f.at.includes(f.d), g.n + ': the piece ' + f.at + ' has no sticker on side ' + f.d);
    if (fr.turn) { const key = fr.turn + ' ' + f.at, to = goesTo(fr.turn, f.at); check(!!WANT[key], g.n + ': no expected place for ' + key); if (WANT[key]) check(same(to, WANT[key]), g.n + ': ' + key + ' goes to ' + to + ', the text needs ' + WANT[key]); }
  }
}
// 3. algorithms
const known = new Set(["R U R' U'"]);
for (const s of S.SETS) for (const g of s.g) for (const k of g.c) for (const a of k.a || []) known.add(norm(a.m));
let algs = 0;
for (const g of COURSE.g) {
  for (const k of g.c || []) for (const a of k.a) { algs++; check(known.has(norm(a.m)), g.n + ': "' + a.m + '" is not an algorithm of the site\'s sets'); }
  for (const pic of g.pics || []) if (pic.play) {
    algs++;
    check(known.has(norm(pic.play)), g.n + ': animation "' + pic.play + '" is not an algorithm of the site\'s sets');
    check((pic.who || []).length === P(pic.play).length && pic.play.split(' ').length === P(pic.play).length, g.n + ': the animation needs one finger line per move');
    if (pic.s) { const c = C.solved(3); C.applyMoves(c, P(pic.s)); C.applyMoves(c, P(pic.play)); check(C.isSolvedOriented(c), g.n + ': the animation does not end solved'); }
  }
}
console.log(`finger tricks lesson: ${COURSE ? COURSE.g.length : 0} parts, ${pics} pictures, ${fingers} drawn fingers, ${algs} algorithms, ${checks} checks: ${bad} problems`);
process.exitCode = bad ? 1 : 0;
