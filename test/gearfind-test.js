// Tests for Find my cube (gearfind.js). Run from the project folder:  node test/gearfind-test.js
// 1. The table of gearfind.js and data/gear.js fit together: every puzzle of the guide has a line, no line is left over.
// 2. The table says nothing the guide's own specs contradict (spot checks against the "Magnets", "MagLev", "Core magnets", "Finish" specs).
// 3. Matching on a small made-up guide: every wish met, no cube with every wish (the closest list and its order), values that are not known.
// 4. Matching on the real guide: the owner's example (3x3, UV coating, ball core, magnets, MagLev).
global.window = {};
const dir = process.cwd();
require(dir + '/data/gear.js');
const GF = require(dir + '/gearfind.js'), GEAR = window.GEAR;
let bad = 0, n = 0;
const ok = (cond, what) => { n++; if (!cond) { bad++; console.log('FAIL: ' + what); } };
const same = (a, b, what) => ok(JSON.stringify(a) === JSON.stringify(b), what + ': ' + JSON.stringify(a) + ' instead of ' + JSON.stringify(b));

// ---- 1. the table and the guide ----
const all = GF.items(GEAR), ids = new Set(all.map((x) => x.p.id));
ok(all.length >= 80, 'the guide has puzzles (' + all.length + ')');
for (const x of all) ok(typeof GF.FACTS[x.p.id] === 'string' && /^[ysn?]{4}$/.test(GF.FACTS[x.p.id]), 'gearfind.js has no line for ' + x.p.id + ' (' + x.p.n + '): read its entry in data/gear.js and add one');
for (const id of Object.keys(GF.FACTS)) ok(ids.has(id), 'gearfind.js has a line for ' + id + ', which is not a puzzle of data/gear.js (any more)');
ok(!all.some((x) => /bundle|timer|mat|lube|bag|stand|cover|display|extras/.test(x.p.cat)), 'only puzzles, no accessories or bundles');
for (const x of all) ok(!!x.puzzle && ['budget', 'mid', 'flagship'].includes(x.level), x.p.id + ' has a puzzle and a price level');
same(GF.puzzles(GEAR), ['3x3', '2x2', '4x4', '5x5', '6x6', '7x7', 'Pyraminx', 'Skewb', 'Megaminx', 'Square-1', 'FTO', 'Clock'], 'the puzzles to choose from');
ok(all.filter((x) => x.f.smart === 'y').length === GEAR.products.filter((p) => p.cat === 'smart').length, 'smart cubes are the products of the smart category');

// ---- 2. the table against the guide's own specs ----
const spec = (p, k) => { const s = (p.specs || []).find((x) => x[0] === k); return s ? s[1] : null; };
for (const x of all) {
  const p = x.p, f = x.f, m = spec(p, 'Magnets'), lev = spec(p, 'MagLev'), core = spec(p, 'Core magnets'), fin = spec(p, 'Finish');
  if (m !== null && /^None\b/.test(m) && !/;/.test(m)) ok(f.magnets === 'n', p.id + ': the guide says no magnets');
  if (m !== null && /^Yes\b/.test(m)) ok(f.magnets === 'y' || f.magnets === 's', p.id + ': the guide says magnets');
  if (lev !== null && /^No\b/.test(lev)) ok(f.maglev === 'n', p.id + ': the guide says no MagLev');
  if (lev !== null && /^Yes\b/.test(lev)) ok(f.maglev === 'y' || f.maglev === 's', p.id + ': the guide says MagLev');
  if (lev === null && !/mag-?lev/i.test(JSON.stringify([p.n, p.versions || [], p.specs || []]))) ok(f.maglev !== 'y' && f.maglev !== 's', p.id + ': MagLev claimed, but name, specs and versions do not say it');
  if (core !== null && /^No\b/.test(core)) ok(f.core === 'n', p.id + ': the guide says no core magnets');
  if (core !== null && /^Yes\b/.test(core)) ok(f.core === 'y', p.id + ': the guide says core magnets');
  if (core === null && !/core/i.test(JSON.stringify([p.n, p.versions || [], p.specs || [], p.text || []]))) ok(f.core === '?' || f.core === 'n', p.id + ': core magnets claimed, but the entry does not say it');
  if (fin !== null && /^UV( coat(ing|ed))?$/.test(fin)) ok(f.uv === 'y', p.id + ': the guide says UV');
  if (fin !== null && !/UV/.test(fin)) ok(f.uv === 'n', p.id + ': a finish without UV');
  if (!/UV/.test(JSON.stringify([p.n, p.versions || [], p.specs || [], p.good || [], p.text || []]))) ok(f.uv === '?' || f.uv === 'n', p.id + ': UV claimed, but the entry does not say it');
  if (!p.full && !/\(/.test(p.n)) same([f.magnets, f.core, f.maglev, f.uv].filter((v) => v === 'y' || v === 's' ).length <= 1, true, p.id + ': a short entry cannot say much');
}

// ---- 3. matching on a small made-up guide ----
const P = (id, cat, level, status) => ({ id, cat, n: id, level, status: status || 'current' });
const MINI = { cats: [{ id: '3x3', group: 'Cubes', puzzle: '3x3', picks: [{ id: 'gan-17-magdrive' }] }, { id: '2x2', group: 'Cubes', puzzle: '2x2' }, { id: 'smart', group: 'Smart cubes', puzzle: '3x3' }, { id: 'timer', group: 'Timers and mats' }],
  products: [P('gan-356-rs-2', '3x3', 'budget'),            // nnnn
    P('moyu-rs3m-v5', '3x3', 'budget'),                      // ysss
    P('gan-16-maglev-max', '3x3', 'flagship', 'superseded'), // y?yy
    P('gan-17-magdrive', '3x3', 'flagship'),                 // yyyy
    P('gan-12-m', '3x3', 'flagship'),                        // ????
    P('moyu-weipo-v5', '2x2', 'flagship'),                   // yy?y
    P('gan-i4-smart', 'smart', 'flagship'),                  // yyyy, smart
    P('new-cube-without-a-line', '3x3', 'mid'),
    P('some-timer', 'timer', 'mid')] };
const idsOf = (rows) => rows.map((r) => r.item.p.id);
const stateOf = (r, key) => r.checks.find((c) => c.key === key).state;
same(idsOf(GF.find(MINI, {}).exact).concat(idsOf(GF.find(MINI, {}).close)), [], 'no wish: no cubes');
same(GF.find(MINI, { feats: [] }).wishes, 0, 'no wish: counted as none');
same(GF.items(MINI).map((x) => x.p.id).includes('some-timer'), false, 'a timer is not a cube');
// every wish met; cubes that have it in every version come before "only some versions"; the pick first; a replaced cube last
let r = GF.find(MINI, { puzzle: '3x3', feats: ['magnets', 'core', 'maglev', 'uv'] });
same(r.wishes, 5, 'five wishes');
same(idsOf(r.exact), ['gan-17-magdrive', 'gan-i4-smart', 'moyu-rs3m-v5'], 'the owner\'s example on the small guide');
same(r.close, [], 'cubes with every wish: no closest list');
same(r.exact[2].checks.map((c) => c.state), ['yes', 'yes', 'some', 'some', 'some'], 'only some versions is said per wish');
ok(!idsOf(r.exact).includes('gan-16-maglev-max'), 'a value that is not known is not a match');
ok(!idsOf(r.exact).includes('moyu-weipo-v5'), 'another puzzle is not a match');
r = GF.find(MINI, { feats: ['magnets'] });
same(idsOf(r.exact), ['gan-17-magdrive', 'moyu-rs3m-v5', 'moyu-weipo-v5', 'gan-i4-smart', 'gan-16-maglev-max'], 'one wish, any puzzle: replaced cubes last');
// no cube has every wish: the closest, most wishes first; unknown is shown as unknown and never counted
r = GF.find(MINI, { puzzle: '3x3', level: 'budget', feats: ['magnets', 'core', 'maglev', 'uv', 'smart'] });
same(r.wishes, 7, 'seven wishes');
same(r.exact, [], 'no cube has all seven');
same(idsOf(r.close), ['gan-i4-smart', 'moyu-rs3m-v5', 'gan-17-magdrive', 'gan-16-maglev-max', 'gan-356-rs-2', 'gan-12-m', 'new-cube-without-a-line'], 'the closest, most wishes first');
same(r.close.map((x) => x.met), [6, 6, 5, 4, 2, 1, 1], 'how many wishes each one meets');
ok(!idsOf(r.close).includes('moyu-weipo-v5'), 'the closest list keeps the chosen puzzle');
const max = r.close.find((x) => x.item.p.id === 'gan-16-maglev-max');
same([stateOf(max, 'puzzle'), stateOf(max, 'magnets'), stateOf(max, 'core'), stateOf(max, 'maglev'), stateOf(max, 'uv'), stateOf(max, 'smart'), stateOf(max, 'level')], ['yes', 'yes', 'unknown', 'yes', 'yes', 'no', 'no'], 'met, not met and not known, per wish');
same(max.unknown, 1, 'the unknown wish is counted apart');
const blank = r.close.find((x) => x.item.p.id === 'new-cube-without-a-line');
same(blank.checks.filter((c) => c.state === 'unknown').map((c) => c.key), ['magnets', 'core', 'maglev', 'uv'], 'a cube without a line in the table: nothing is known, nothing is made up');
same(blank.met, 1, 'a cube without a line meets only its puzzle');
// between two cubes with the same number of wishes, "not known" comes before a clear "no"
r = GF.find(MINI, { puzzle: '3x3', level: 'mid', feats: ['core'] });
same(idsOf(r.exact), [], 'no mid-range 3x3 known to have core magnets');
ok(idsOf(r.close).indexOf('new-cube-without-a-line') === 0, 'right price, core not known: first');
ok(idsOf(r.close).indexOf('gan-12-m') < idsOf(r.close).indexOf('gan-356-rs-2'), 'not known before a clear no');
// a puzzle nobody makes with a feature: the closest of that puzzle
r = GF.find(MINI, { puzzle: '2x2', feats: ['smart'] });
same([idsOf(r.exact), idsOf(r.close)], [[], ['moyu-weipo-v5']], 'no smart 2x2 here: the 2x2 is shown as closest');
// wishes from storage are cleaned
same(GF.clean({ puzzle: '9x9', level: 'cheap', feats: ['uv', 'gold', 'uv', 'magnets'], x: 1 }, MINI), { puzzle: '', level: '', feats: ['magnets', 'uv'] }, 'unknown wishes are dropped');
same(GF.clean('nonsense', MINI), { puzzle: '', level: '', feats: [] }, 'a broken saved value');
same(GF.clean(null), { puzzle: '', level: '', feats: [] }, 'nothing saved');
same(GF.pack({ puzzle: '3x3', level: 'budget', feats: ['uv', 'magnets'] }), '3x3|budget|magnets,uv', 'wishes as a short text');
same(GF.pack({ feats: [] }), '', 'no wishes: nothing to save');
same(GF.unpack('3x3|budget|magnets,uv', MINI), { puzzle: '3x3', level: 'budget', feats: ['magnets', 'uv'] }, 'and back');
same(GF.unpack('||smart', MINI), { puzzle: '', level: '', feats: ['smart'] }, 'only a feature');
for (const junk of ['', null, undefined, '{"puzzle":"3x3"}', '9x9|free|gold', '|||||', 42]) same(GF.unpack(junk, MINI), { puzzle: '', level: '', feats: [] }, 'a broken saved text: ' + junk);
ok(GF.pack({ puzzle: 'Square-1', level: 'flagship', feats: GF.FEATS }).length <= 60 && !/[<>&"'`\\]/.test(GF.pack({ puzzle: 'Square-1', level: 'flagship', feats: GF.FEATS })), 'the saved text fits the rule for moved settings');

// ---- 4. the real guide ----
r = GF.find(GEAR, { puzzle: '3x3', feats: ['uv', 'core', 'magnets', 'maglev'] });
ok(r.exact.length >= 5 && r.close.length === 0, 'the owner\'s example finds cubes (' + r.exact.length + ')');
same(idsOf(r.exact)[0], 'gan-17-magdrive', 'first: the cube that has all four in every version');
for (const x of r.exact) { ok(x.item.puzzle === '3x3', x.item.p.id + ' is a 3x3'); ok(x.checks.every((c) => c.state === 'yes' || c.state === 'some'), x.item.p.id + ' meets every wish'); }
for (const x of r.exact) { const p = x.item.p, txt = JSON.stringify([p.n, p.specs || [], p.versions || []]); ok(/UV/.test(txt) && /mag-?lev/i.test(txt) && /core/i.test(txt), p.id + ': the guide itself names UV, MagLev and a core'); }
r = GF.find(GEAR, { puzzle: 'Clock', feats: ['maglev'] });
ok(r.exact.length === 0 && r.close.length === 3 && r.close.every((x) => stateOf(x, 'maglev') === 'unknown'), 'Clock with MagLev: none, the three Clocks shown with "not known"');
r = GF.find(GEAR, { puzzle: '7x7', feats: ['smart'] });
ok(r.exact.length === 0 && r.close.length > 0 && r.close.every((x) => x.item.puzzle === '7x7' && stateOf(x, 'smart') === 'no'), 'no smart 7x7: the 7x7 cubes are shown, smart not met');
for (const pz of GF.puzzles(GEAR)) ok(GF.find(GEAR, { puzzle: pz }).exact.length > 0, 'every puzzle to choose has cubes: ' + pz);

console.log(bad ? bad + ' of ' + n + ' checks FAILED' : 'gearfind: all ' + n + ' checks passed (' + all.length + ' puzzles)');
process.exit(bad ? 1 : 0);
