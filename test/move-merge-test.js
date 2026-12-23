// Tests for "Move my progress": checking moved data and the merge rules (move.js). Run from the project folder:  node test/move-merge-test.js
// 1. Nothing of this device is lost: finished steps, cases, solves, days, own algorithms stay after a merge, in both directions.
// 2. An empty device takes everything over; an empty profile changes nothing.
// 3. Better and newer data wins where the rule says so (learned beats learning, higher trainer box, better daily time, larger counters).
// 4. Merging the same data twice changes nothing (a code may be used more than once).
// 5. Settings: the moved device's settings win; language, theme, region and install marks of this device stay.
// 6. Hostile input is refused: unknown keys, __proto__-style keys, wrong shapes, markup in plain settings, oversized values.
//    Saved progress is not touched by a refused part, and a write that fails is rolled back.
// 7. The result of a merge passes the app's own shape check (cleanSaved in app.js), and the formats are unchanged.
const fs = require('fs'), dir = process.cwd();
global.window = {};
require(dir + '/move.js');
const M = window.Move;
let checks = 0, bad = 0;
const check = (cond, m) => { checks++; if (!cond) { bad++; if (bad <= 40) console.log('PROBLEM ' + m); } };
const eq = (a, b, m) => check(JSON.stringify(a) === JSON.stringify(b), m + ': ' + JSON.stringify(a).slice(0, 160) + ' vs ' + JSON.stringify(b).slice(0, 160));

// the app's own shape check, taken from app.js as it is
const app = fs.readFileSync(dir + '/app.js', 'utf8');
const from = app.indexOf('  const isObj = (v) =>'), to = app.indexOf('  try { // once at the start');
check(from > 0 && to > from, 'cleanSaved found in app.js');
const cleanSaved = new Function(app.slice(from, to) + '; return cleanSaved;')();
check(app.includes("k.startsWith('tt-')"), 'app.js still saves under tt- keys');

const J = JSON.stringify, P = JSON.parse;
const text = (o) => { const d = {}; for (const k of Object.keys(o)) d[k] = typeof o[k] === 'string' ? o[k] : J(o[k]); return d; };
const merged = (local, inc) => { const c = M.checkData(inc, cleanSaved); return Object.assign({}, local, M.merge(local, c.data)); };
const solve = (ms, d, sc) => (sc ? { ms, p: 0, d, sc } : { ms, p: 0, d });

const OLD = text({ // the device that is moved
  'tt-learn': ['Step 1 · The white cross', 'Step 2 · The white corners', 'Step 3 · The middle layer'],
  'tt-favs': ['PLL:T', 'OLL:21'], 'tt-hints': ['a', 'b'], 'tt-badges': ['first', 'week'], 'tt-days': ['2026-12-01', '2026-12-02', '2026-12-10'],
  'tt-status': { 'PLL:T': 'learned', 'PLL:Ua': 'learning', 'OLL:21': 'learned' },
  'tt-srs': { 'PLL:T': { box: 4, due: 5000, t: [900, 800] }, 'PLL:Ua': { box: 1, due: 9000 } },
  'tt-own': { 'PLL:T': ["R U R' U'"] }, 'tt-pairs': { AB: 'apple', CD: 'candle' },
  'tt-times': { '3x3': { solves: [solve(21000, 300, "R U F"), solve(25000, 200), solve(30000, 100)], old: 19000, ss: [150] }, '2x2': { solves: [solve(6000, 50)], old: null, ss: [] } },
  'tt-daily': { '2026-12-01': 22000, '2026-12-02': 30000 }, 'tt-count': { rev: 40, quiz: 3, run: 9 }, 'tt-xp': { xp: 120, lv: 2 },
  'tt-freeze': { have: 1, used: ['2026-12-05'] }, 'tt-today': { d: '2026-12-10', n: 4 },
  'tt-quest': { d: '2026-12-10', ids: [0, 2, 3], base: { rev: 1 }, done: [true, false, false] },
  'tt-duels': [{ id: 'aaaa1111', role: 'sent', p: '3x3', s: 'R U', mine: 20000, link: '#duel?x', at: 500 }],
  'tt-guide': { v: 1, learn: 1 }, 'tt-topt': { hold: 300 }, 'tt-train': { mode: 'recall', src: 'learning' }, 'tt-recent': [['PLL', 'Practice']], 'tt-last': ['PLL', 'T'],
  'tt-level': 'fast', 'tt-method': 'CFOP', 'tt-puzzle': '3x3', 'tt-steps': '4', 'tt-lang': 'de', 'tt-theme': 'dark', 'tt-region': 'DE', 'tt-app': '1',
});
const NEW = text({ // the device that receives
  'tt-learn': ['Step 1 · The white cross', '2x2|2x2 · Step 1 · The white layer'],
  'tt-favs': ['PLL:Y'], 'tt-badges': ['first', 'solver'], 'tt-days': ['2026-12-02', '2026-12-11'],
  'tt-status': { 'PLL:T': 'learning', 'PLL:Ua': 'learned', 'PLL:Y': 'learning' },
  'tt-srs': { 'PLL:T': { box: 1, due: 99000 }, 'PLL:Ua': { box: 1, due: 12000, t: [700] }, 'PLL:Y': { box: 2, due: 1 } },
  'tt-own': { 'PLL:T': ["R U R' F'", "R U R' U'"], 'PLL:Y': ['F R U'] }, 'tt-pairs': { AB: 'ant' },
  'tt-times': { '3x3': { solves: [solve(18000, 400), solve(25000, 200)], old: 20000, ss: [350] }, 'Skewb': { solves: [solve(9000, 60)], old: null, ss: [] } },
  'tt-daily': { '2026-12-02': 25000, '2026-12-11': 18000 }, 'tt-count': { rev: 12, quiz: 30, run: 1 }, 'tt-xp': { xp: 60, lv: 1 },
  'tt-freeze': { have: 0, used: ['2026-12-06'] }, 'tt-today': { d: '2026-12-11', n: 2 },
  'tt-quest': { d: '2026-12-11', ids: [1, 2, 4], base: {}, done: [false, false, false] },
  'tt-duels': [{ id: 'bbbb2222', role: 'got', p: '3x3', s: 'F', mine: 1, theirs: 2, who: 'Mia', res: 'won', at: 900 }],
  'tt-guide': { v: 1, solve: 1 }, 'tt-topt': { hold: 0 }, 'tt-level': 'new', 'tt-lang': 'vi', 'tt-theme': 'light',
});

// ---- 1, 3, 5: the new device after the move
{
  const r = merged(NEW, OLD), g = (k) => P(r[k]);
  for (const k of ['tt-learn', 'tt-favs', 'tt-badges', 'tt-days', 'tt-hints']) for (const side of [OLD, NEW]) for (const x of P(side[k] || '[]')) check(g(k).includes(x), k + ' keeps ' + x);
  eq(g('tt-days'), ['2026-12-01', '2026-12-02', '2026-12-10', '2026-12-11'], 'days are sorted, each once');
  eq(g('tt-status'), { 'PLL:T': 'learned', 'PLL:Ua': 'learned', 'OLL:21': 'learned', 'PLL:Y': 'learning' }, 'learned beats learning, both ways');
  check(g('tt-srs')['PLL:T'].box === 4 && g('tt-srs')['PLL:Ua'].due === 12000 && g('tt-srs')['PLL:Y'].box === 2, 'trainer memory: higher box, then later due date');
  eq(g('tt-own'), { 'PLL:T': ["R U R' F'", "R U R' U'"], 'PLL:Y': ['F R U'] }, 'own algorithms joined, this device first, none twice');
  eq(g('tt-pairs'), { AB: 'ant', CD: 'candle' }, 'letter pairs: this device keeps its own, new ones come over');
  const t = g('tt-times');
  eq(t['3x3'].solves.map((s) => s.ms), [18000, 21000, 25000, 30000], '3x3 solves joined, newest first, the shared one once');
  check(t['3x3'].solves[1].sc === 'R U F', 'a scramble comes over with its solve');
  check(t['3x3'].old === 19000, 'the better old best stays');
  eq(t['3x3'].ss, [150, 350], 'session marks joined');
  check(t['2x2'].solves.length === 1 && t.Skewb.solves.length === 1, 'puzzles only one device had are both there');
  eq(g('tt-daily'), { '2026-12-02': 25000, '2026-12-11': 18000, '2026-12-01': 22000 }, 'daily scramble: the better time per day');
  eq(g('tt-count'), { rev: 40, quiz: 30, run: 9 }, 'counters: the larger number each');
  eq(g('tt-xp'), { xp: 120 }, 'bonus XP: the larger number, the level is worked out again');
  eq(g('tt-freeze'), { have: 1, used: ['2026-12-05', '2026-12-06'] }, 'streak freezes');
  eq(g('tt-today'), { d: '2026-12-11', n: 2 }, "today's counter: the newer day");
  check(g('tt-quest').d === '2026-12-11', 'quests: the newer day');
  check(g('tt-duels').length === 2 && g('tt-duels')[0].id === 'bbbb2222', 'challenges joined, newest first');
  eq(g('tt-guide'), { v: 1, solve: 1, learn: 1 }, 'guide marks joined');
  check(r['tt-level'] === 'fast' && r['tt-method'] === 'CFOP' && r['tt-steps'] === '4' && g('tt-topt').hold === 300, "settings: the moved device's win");
  check(r['tt-lang'] === 'vi' && r['tt-theme'] === 'light', 'language and theme of this device stay');
  check(r['tt-region'] === 'DE' && r['tt-app'] === '1', 'a device setting this device does not have yet comes over');
  // 7: the app accepts every merged value unchanged
  for (const k of Object.keys(r)) check(cleanSaved(k, r[k]) === r[k], 'app.js accepts the merged ' + k);
  // 4: a second merge of the same data changes nothing
  eq(M.merge(r, M.checkData(OLD, cleanSaved).data), {}, 'the same code a second time changes nothing');
  // 1 again, other direction: everything of OLD and NEW progress is in both results
  const r2 = merged(OLD, NEW);
  for (const k of ['tt-learn', 'tt-favs', 'tt-badges', 'tt-days', 'tt-status', 'tt-daily', 'tt-count', 'tt-xp', 'tt-freeze']) {
    const a = P(r[k]), b = P(r2[k]);
    eq(Array.isArray(a) ? a.slice().sort() : Object.keys(a).sort().map((x) => [x, a[x]]), Array.isArray(b) ? b.slice().sort() : Object.keys(b).sort().map((x) => [x, b[x]]), k + ' is the same whichever device is moved');
  }
  eq(P(r2['tt-times'])['3x3'].solves.map((s) => s.ms), [18000, 21000, 25000, 30000], 'solves are the same whichever device is moved');
  check(r2['tt-lang'] === 'de' && r2['tt-level'] === 'new', 'other direction: own language stays, moved settings win');
}
// ---- 2: empty device, empty profile
{
  const r = merged({}, OLD);
  const tp = (t) => { try { return J(P(t)); } catch (e) { return t; } };
  for (const k of Object.keys(OLD)) if (k !== 'tt-xp') check(tp(r[k]) === tp(OLD[k]), 'empty device takes ' + k + ' over as it is');
  eq(P(r['tt-xp']), { xp: 120 }, 'empty device: bonus XP');
  eq(M.merge(NEW, M.checkData({}, cleanSaved).data), {}, 'an empty profile changes nothing');
  check(M.checkData({}, cleanSaved).ok === true, 'an empty profile is not an error');
  const s = M.summary(OLD);
  eq(s, { steps: 3, cases: 2, solves: 4, days: 3 }, 'the summary counts steps, learned cases, solves and days');
}
// ---- the first timer's format still comes over
{
  const r = merged(text({ 'tt-times': { '3x3': { solves: [solve(18000, 400)], old: null, ss: [] } } }), text({ 'tt-times': { '3x3': { last: [20000, 22000], best: 15000 } } }));
  const t = P(r['tt-times'])['3x3'];
  check(t.solves.length === 3 && t.old === 15000, "the first timer's format is read and joined");
}
// ---- 6: hostile and damaged input
{
  const keep = J(NEW);
  const hostile = {
    'tt-evil': '"x"', 'other': '1', '__proto__x': '1',
    'tt-learn': '{"not":"a list"}', 'tt-days': J(['2026-12-01', '<img src=x onerror=alert(1)>']), 'tt-status': J({ a: '<b>' }),
    'tt-own': '{"__proto__":{"polluted":true},"PLL:T":["R"]}', 'tt-pairs': J({ AB: 'x'.repeat(61) }),
    'tt-times': J({ '3x3': { solves: [{ ms: 'fast' }, { ms: 5000, p: 0, d: 7, sc: 'R', evil: '<script>' }, { ms: -1 }], old: 'x' }, bad: 5 }),
    'tt-level': '<script>alert(1)</script>', 'tt-method': 'x'.repeat(61), 'tt-lang': '"><img>', 'tt-count': J({ rev: -5 }), 'tt-xp': J({ xp: 'many' }),
    'tt-duels': J([{ id: 'ok', role: 'sent', nested: { a: 1 } }]), 'tt-topt': J({ a: { b: { c: 1 } } }), 'tt-favs': 'not json at all', 'tt-hints': 12345,
    'tt-srs': J({ a: { box: 99, due: 'x', t: ['a'] }, c: { box: 2, due: 5 } }),
  };
  const raw = '{"tt-own":"{\\"constructor\\":{\\"x\\":1}}","__proto__":"{\\"tt-learn\\":\\"[]\\"}","tt-badges":"null"}';
  const c = M.checkData(hostile, cleanSaved);
  eq(Object.keys(c.data).sort(), ['tt-srs', 'tt-times'], 'only the parts that can be repaired pass');
  check(c.left === Object.keys(hostile).length - 2, 'every refused part is counted');
  eq(P(c.data['tt-times']), { '3x3': { solves: [{ ms: 5000, p: 0, d: 7, sc: 'R' }], old: null, ss: [] } }, 'solves: unreadable ones and unknown fields are dropped');
  eq(P(c.data['tt-srs']), { a: { box: 5 }, c: { box: 2, due: 5 } }, 'trainer memory: out-of-range values are cut, unreadable fields are dropped');
  const c2 = M.checkData(P(raw), cleanSaved);
  check(!('tt-own' in c2.data) && !('tt-learn' in c2.data) && c2.data['tt-badges'] === 'null', '__proto__ and constructor keys are refused');
  check(({}).polluted === undefined && ({}).x === undefined, 'no object was polluted');
  const r = Object.assign({}, NEW, M.merge(NEW, c.data));
  for (const k of Object.keys(NEW)) if (k !== 'tt-times' && k !== 'tt-srs') check(r[k] === NEW[k], 'hostile input leaves ' + k + ' untouched');
  check(J(NEW) === keep, 'the saved values themselves were not changed');
  check(M.checkData('text', cleanSaved).ok === false && M.checkData(null, cleanSaved).ok === false && M.checkData([1], cleanSaved).ok === false, 'something that is no profile at all is refused');
  check(M.checkData({ 'tt-evil': '1' }, cleanSaved).ok === false, 'a profile with nothing usable is refused');
  const big = M.checkData({ 'tt-learn': J(Array.from({ length: 2001 }, (_, i) => 's' + i)), 'tt-favs': '["' + 'x'.repeat(12e6) + '"]' }, cleanSaved);
  eq(big.data, {}, 'oversized lists and values are refused');
  const deep = M.checkData({ 'tt-topt': '[[[[[[[[[[[[1]]]]]]]]]]]]', 'tt-guide': J({ a: [[1]] }) }, cleanSaved);
  eq(deep.data, {}, 'deeply nested values are refused');
  // this device has a value the merge cannot read: it stays as it is
  const odd = text({ 'tt-learn': { odd: 1 }, 'tt-days': ['2026-12-01'] });
  const ro = M.merge(odd, M.checkData(OLD, cleanSaved).data);
  check(!('tt-learn' in ro) && 'tt-days' in ro, 'a value of this device the merge cannot read is left alone');
}
// ---- a write that fails is rolled back
{
  const mem = { 'tt-learn': '["a"]', 'tt-favs': '["f"]' };
  let n = 0;
  const store = { getItem: (k) => (k in mem ? mem[k] : null), setItem: (k, v) => { if (++n === 2) throw new Error('full'); mem[k] = v; }, removeItem: (k) => { delete mem[k]; } };
  const ok = M.apply(store, { 'tt-learn': '["a","b"]', 'tt-favs': '["f","g"]', 'tt-days': '["2026-12-01"]' });
  check(ok === false && mem['tt-learn'] === '["a"]' && mem['tt-favs'] === '["f"]' && !('tt-days' in mem), 'a full device: everything is put back');
  const store2 = { getItem: (k) => (k in mem ? mem[k] : null), setItem: (k, v) => { mem[k] = v; }, removeItem: (k) => { delete mem[k]; } };
  check(M.apply(store2, { 'tt-learn': '["a","b"]' }) === true && mem['tt-learn'] === '["a","b"]', 'a normal write goes through');
}
// ---- every key the app saves is known to the move (a new key must be given a rule)
{
  const used = new Set((app.match(/'tt-[a-z0-9]+'/g) || []).map((s) => s.slice(1, -1)));
  for (const k of used) check(M.KEYS.includes(k), 'app.js saves ' + k + ', which has no move rule yet');
}
console.log((bad ? bad + ' problem(s)' : '0 problems') + ' in ' + checks + ' checks (move: check and merge)');
process.exit(bad ? 1 : 0);
