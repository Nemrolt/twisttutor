// Tests for "Challenge a friend" (duel.js). Run from the project folder:  node test/duel-test.js
// 1. A challenge link and a result link are read back exactly as they were made, for every puzzle of the timer.
// 2. Old links (#duel=<seed>-<ms>, made before v53) still open as a 3x3 challenge.
// 3. Broken or changed links are refused: unknown puzzle, letters a scramble never has, a time that cannot be, a missing id.
// 4. A link holds only the puzzle, the scramble, the time(s), a random id and the optional first name (at most 20 letters).
// 5. Who won: the faster time; a DNF never wins; equal times are a tie.
// 6. app.js offers the same puzzles, reads both kinds of link, and counts the first solve (with +2 or DNF).
const fs = require('fs'), dir = process.cwd();
global.window = {};
require(dir + '/duel.js'); require(dir + '/puzzles.js');
const D = window.Duel;
let checks = 0, bad = 0;
const check = (cond, m) => { checks++; if (!cond) { bad++; if (bad <= 40) console.log('PROBLEM ' + m); } };
const app = fs.readFileSync(dir + '/app.js', 'utf8');

// the puzzles of the timer, as app.js lists them
const list = /const PUZZLES = (\[[^\]]+\]);/.exec(app);
check(list && JSON.stringify(eval(list[1])) === JSON.stringify(D.PUZ), 'duel.js knows the same puzzles as the timer');

// real scrambles of every kind (the shapes app.js and puzzles.js make)
let seed = 7; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const SCR = {
  '3x3': "R U2 F' L2 D B' R2 U' F2 L D2 B U R' F L2 D' B2 R U'", '2x2': "R U' F2 R' U F' R2 U' F",
  '4x4': "Rw U2 3Fw' L Uw2 R' F2 Dw B' r2 U F' L2 D Rw2 B", '5x5': "3Rw2 Lw' U 3Bw D' f2 R", '6x6': "3Uw' 2R2 Fw B' 3Lw2 D",
  Pyraminx: "U L' R B' L U' R' b' l", Skewb: "R U' L B R' U L' B'",
  Megaminx: "R++ D-- R++ D++ R-- D-- R++ D++ R-- D++ U'\nR-- D++ R++ D-- R++ D++ R-- D-- R++ D++ U",
  'Square-1': window.Puzzles.scramble('Square-1', rnd, 12), Clock: window.Puzzles.scramble('Clock', rnd),
  '3x3 last layer': "R U R' U R U2 R' U2 F R U R' U' F'", '2x2–4x4 relay': "2x2: R U F' R2\n3x3: R U2 F' L2 D B'\n4x4: Rw U2 3Fw' L Uw2 R'",
};
for (const p of D.PUZ) {
  const s = SCR[p];
  check(!!s, p + ': has a sample scramble');
  const id = D.newId();
  check(/^[a-z0-9]{8}$/.test(id), 'a new id is 8 letters and digits: ' + id);
  const ch = D.make({ p, s, t: 12345, id, n: 'Anna' }), r1 = D.read(ch);
  check(r1 && r1.kind === 'challenge' && r1.p === p && r1.s === s && r1.t === 12345 && r1.id === id && r1.n === 'Anna', p + ': the challenge link reads back: ' + JSON.stringify(r1));
  const res = D.make({ r: id, p, s, t: 12345, f: 9876, n: 'Ben' }), r2 = D.read(res);
  check(r2 && r2.kind === 'result' && r2.id === id && r2.t === 12345 && r2.f === 9876 && r2.n === 'Ben' && r2.s === s, p + ': the result link reads back: ' + JSON.stringify(r2));
  const dnf = D.read(D.make({ r: id, p, s, t: 12345, f: 'dnf' }));
  check(dnf && dnf.f === 'dnf' && dnf.n === '', p + ': a DNF result without a name reads back');
  // what a link holds, and nothing else
  const keys = [...new URLSearchParams(ch.slice(6)).keys()].sort().join(), keys2 = [...new URLSearchParams(res.slice(6)).keys()].sort().join();
  check(keys === 'id,n,p,s,t' && keys2 === 'f,n,p,r,s,t', p + ': a link holds only puzzle, scramble, time(s), id and name: ' + keys + ' / ' + keys2);
  check(/^#duel\?/.test(ch) && ch.length < 2000, p + ': the link is short enough for a message (' + ch.length + ' letters)');
}
// old links
const o1 = D.read('#duel=12345-20000'), o2 = D.read('#duel=987654321');
check(o1 && o1.kind === 'challenge' && o1.old && o1.seed === 12345 && o1.t === 20000 && o1.p === '3x3' && o1.id, 'an old link with a time still opens as a 3x3 challenge');
check(o2 && o2.kind === 'challenge' && o2.old && o2.seed === 987654321 && o2.t === null, 'an old link without a time still opens');
// broken links are refused, other addresses are left alone
const good = new URLSearchParams(D.make({ p: '3x3', s: SCR['3x3'], t: 5000, id: 'abcd1234' }).slice(6));
const change = (k, v) => { const q = new URLSearchParams(good); if (v === null) q.delete(k); else q.set(k, v); return '#duel?' + q.toString(); };
for (const [what, h] of [
  ['an unknown puzzle', change('p', '9x9')], ['a scramble with <script>', change('s', 'R <script>')], ['an empty scramble', change('s', '')],
  ['a scramble that is far too long', change('s', 'R '.repeat(900))], ['a time of 0', change('t', '0')], ['a time over an hour', change('t', '3600001')],
  ['a time that is not a number', change('t', '12.5s')], ['no id', change('id', null)], ['an id with odd letters', change('id', 'ab"cd<1')],
  ['a result without the friend\'s time', '#duel?r=abcd1234&p=3x3&s=R&t=5000'], ['a result with a bad time', '#duel?r=abcd1234&p=3x3&s=R&t=5000&f=-3'],
  ['a broken old link', '#duel=12x'],
]) { const r = D.read(h); check(r && r.bad === true, what + ' is refused: ' + JSON.stringify(r)); }
check(D.read('#solve=abc') === null && D.read('') === null && D.read('#duelx') === null, 'other addresses are not challenge links');
// the first name: at most 20 letters, no markup, no line breaks
check(D.cleanName('  Anna  ') === 'Anna' && D.cleanName('<b>Tom</b>') === 'bTom/b' && D.cleanName('A\nB') === 'AB' && D.cleanName('x'.repeat(40)).length === 20, 'names are cleaned and kept short');
check(D.read(change('n', '<img src=x>')).n === 'img src=x', 'a name in a link is cleaned when it is read');
check(D.make({ p: '3x3', s: 'R', t: 1, id: 'abcd1234', n: '' }).indexOf('n=') < 0, 'no name: the link has no n=');
// who won
check(D.outcome(1000, 2000) === 'won' && D.outcome(2000, 1000) === 'lost' && D.outcome(1500, 1500) === 'tie', 'the faster time wins, equal is a tie');
check(D.outcome('dnf', 2000) === 'lost' && D.outcome(2000, 'dnf') === 'won' && D.outcome('dnf', 'dnf') === 'tie', 'a DNF never wins');
// app.js
check(/window\.Duel\.read\(hash\)/.test(app) && /#duel\[=\?\]/.test(app), 'app.js reads both kinds of challenge link, old and new');
check(/else if \(duel\) duelDone\(duel, solve\)/.test(app) && /const v = eff\(solve\) === Infinity \? 'dnf' : Math\.round\(eff\(solve\)\)/.test(app), 'the first solve ends the challenge and counts with its +2 or DNF');
check(/navigator\.share\(\{ title: 'TwistMentor', text, url: link \}\)/.test(app) && /copyText\(text \+ ' ' \+ link/.test(app), 'a phone opens the share sheet, a computer copies the link');
check(/'I solved the \{p\} in \{t\}\. Can you beat me\?'/.test(app), 'the shared message says plainly what it is');
const sw = fs.readFileSync(dir + '/sw.js', 'utf8'), html = fs.readFileSync(dir + '/index.html', 'utf8');
{ const load = fs.readFileSync(dir + '/tt-load.js', 'utf8'), start = (load.match(/start: \[[^\n]*/) || [''])[0];
  // duel.js is fetched when first used (a challenge link, the timer): its own part, saved by the service worker at install (TT_PARTS.later)
  check(/importScripts\('tt-load\.js'\)/.test(sw) && /TT_PARTS\.later/.test(sw) && /src="tt-load\.js(\?v=[0-9a-f]+)?"/.test(html) && start.indexOf("'duel.js'") < 0 && /duel: \['duel\.js'\]/.test(load) && /later: \[[^\]]*'duel\.js'/.test(load) && /withPart\('duel'/.test(app), 'duel.js is fetched when used and kept for offline use'); }
console.log(`${checks} checks: ${bad} problems`);
process.exitCode = bad ? 1 : 0;
