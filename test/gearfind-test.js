// Tests for Find my cube (gearfind.js). Run from the project folder:  node test/gearfind-test.js
// 1. The table of gearfind.js and data/gear.js fit together: every puzzle of the guide has a line, no line is left over.
// 2. The table says nothing the guide's own entry does not say (checked against the "Magnets", "MagLev", "Core magnets", "Finish" specs and the text).
// 3. Matching on a small made-up guide: a version must have every chosen value itself; a value that is not known never matches.
// 4. The linked drop-down fields: a value is grey exactly when no cube is left with it (checked by counting cubes another way),
//    on the small guide and, for thousands of random choices, on the real guide. Choices that can be picked never end in an empty list.
// 5. The real guide: the owner's examples.
// 6. The researched values (gearfacts.js, made by tools/gearfacts.mjs): a value of the guide is never changed, every researched
//    value fills a gap and has a source address, and nothing has a source without being in the table.
global.window = {};
const dir = process.cwd();
require(dir + '/data/gear.js');
const FULL = require(dir + '/gearfacts.js'), SOURCES = require(dir + '/tools/gearfacts-sources.json');
const WITH = require(dir + '/gearfind.js'), GEAR = window.GEAR;
// a second copy of the finder without the researched values: the small made-up guide below is checked on the guide's own table
delete window.GEAR_FACTS; delete require.cache[require.resolve(dir + '/gearfind.js')];
const ALONE = require(dir + '/gearfind.js');
window.GEAR_FACTS = FULL;
let GF = WITH;
let bad = 0, n = 0;
const ok = (cond, what) => { n++; if (!cond) { bad++; if (bad < 40) console.log('FAIL: ' + what); } };
const same = (a, b, what) => ok(JSON.stringify(a) === JSON.stringify(b), what + ': ' + JSON.stringify(a) + ' instead of ' + JSON.stringify(b));

// ---- 1. the table and the guide ----
const all = GF.plain(GEAR), ids = new Set(all.map((x) => x.p.id));
ok(all.length >= 80, 'the guide has puzzles (' + all.length + ')');
for (const x of all) {
  const rows = GF.FACTS[x.p.id];
  ok(Array.isArray(rows) && rows.length > 0, 'gearfind.js has no line for ' + x.p.id + ' (' + x.p.n + '): read its entry in data/gear.js and add one');
  for (const r of rows || []) ok(typeof r[0] === 'string' && /^[yn?][yn?][sl?][ufmo?]$/.test(r[1]) && (r[2] === undefined || (Number.isInteger(r[2]) && r[2] >= 0)), x.p.id + ': a line of the wrong shape ' + JSON.stringify(r));
  ok((rows || []).length === 1 || new Set(rows.map((r) => r[0])).size === rows.length && rows.every((r) => r[0]), x.p.id + ': several versions need different names');
}
for (const id of Object.keys(GF.FACTS)) ok(ids.has(id), 'gearfind.js has a line for ' + id + ', which is not a puzzle of data/gear.js (any more)');
ok(!all.some((x) => /bundle|timer|mat|lube|bag|stand|cover|display|extras/.test(x.p.cat)), 'only puzzles, no accessories or bundles');
for (const x of all) ok(x.vars.every((v) => v.puzzle && GF.LEVELS.includes(v.level) && (v.smart === 'yes' || v.smart === 'no')), x.p.id + ' has a puzzle, a price level and smart yes/no');
same(GF.puzzles(GEAR), ['3x3', '2x2', '4x4', '5x5', '6x6', '7x7', 'Pyraminx', 'Skewb', 'Megaminx', 'Square-1', 'FTO', 'Clock'], 'the puzzles to choose from');
ok(all.filter((x) => x.vars[0].smart === 'yes').length === GEAR.products.filter((p) => p.cat === 'smart').length, 'smart cubes are the products of the smart category');
same(GF.KEYS, ['puzzle', 'coat', 'core', 'magnets', 'count', 'tension', 'level', 'smart'], 'the drop-down fields');

// ---- 2. the table against the guide's own entry ----
const spec = (p, k) => { const s = (p.specs || []).find((x) => x[0] === k); return s ? s[1] : null; };
for (const x of all) {
  const p = x.p, m = spec(p, 'Magnets'), lev = spec(p, 'MagLev'), core = spec(p, 'Core magnets'), fin = spec(p, 'Finish');
  const any = (k, v) => x.vars.some((q) => q[k] === v), every = (k, v) => x.vars.every((q) => q[k] === v);
  const entry = JSON.stringify([p.n, p.oneLine || '', p.specs || [], p.versions || [], p.good || [], p.bad || [], p.text || []]), short = JSON.stringify([p.n, p.specs || [], p.versions || []]);
  if (m !== null && /^None\b/.test(m) && !/;/.test(m)) ok(every('magnets', 'no'), p.id + ': the guide says no magnets');
  if (m !== null && /^Yes\b/.test(m)) ok(any('magnets', 'yes'), p.id + ': the guide says magnets');
  if (any('magnets', 'yes')) ok(/magnet|\bM\b|ball.?core/i.test(entry), p.id + ': magnets claimed, but the entry does not say it');
  if (any('magnets', 'no')) ok(/non-magnetic|no magnets|none|not magnetic/i.test(entry), p.id + ': "no magnets" claimed, but the entry does not say it');
  if (lev !== null && /^No\b/.test(lev)) ok(every('tension', 'spring'), p.id + ': the guide says no MagLev, so springs');
  if (lev !== null && /^Yes\b/.test(lev)) ok(any('tension', 'maglev'), p.id + ': the guide says MagLev');
  if (any('tension', 'maglev')) ok(/mag-?lev|repelling/i.test(short), p.id + ': MagLev claimed, but name, specs and versions do not say it');
  if (any('tension', 'spring')) ok(/spring|MagLev/i.test(entry), p.id + ': springs claimed, but the entry names neither springs nor MagLev');
  if (core !== null && /^No\b/.test(core)) ok(every('core', 'no'), p.id + ': the guide says no core magnets');
  if (core !== null && /^Yes\b/.test(core)) ok(every('core', 'yes'), p.id + ': the guide says core magnets');
  if (any('core', 'yes')) ok(/core/i.test(entry), p.id + ': core magnets claimed, but the entry does not say it');
  if (any('core', 'no')) ok(/core|non-magnetic|None/i.test(entry), p.id + ': "no core magnets" claimed, but the entry does not say it');
  if (fin !== null && /^UV( coat(ing|ed))?$/.test(fin)) ok(every('coat', 'uv'), p.id + ': the guide says UV');
  if (any('coat', 'uv')) ok(/UV/.test(entry), p.id + ': UV claimed, but the entry does not say it');
  if (any('coat', 'frosted')) ok(/frosted/i.test(short), p.id + ': frosted claimed, but name, specs and versions do not say it');
  if (any('coat', 'matte')) ok(/matte/i.test(short), p.id + ': matte claimed, but name, specs and versions do not say it');
  if (any('coat', 'other')) ok(fin !== null && /[a-z]{4}/i.test(fin.replace(/UV|coat(ing|ed)?|frosted|matte|\bor\b|\bon\b|version/gi, '')), p.id + ': another finish claimed, but the Finish spec names none');
  for (const q of x.vars) if (q.num) ok(new RegExp('\\b' + q.num + '\\b').test(String(m)) || new RegExp('\\b' + q.num + ' magnets').test(entry), p.id + ': ' + q.num + ' magnets claimed, but the entry does not give this number');
  for (const q of x.vars) if (q.num) ok(q.magnets === 'yes', p.id + ': a number of magnets needs magnets');
  for (const q of x.vars) if (q.core === 'yes') ok(q.magnets === 'yes', p.id + ': core magnets are magnets');
}

// ---- 3. matching on a small made-up guide ----
GF = ALONE;
ok(ALONE.FULL === ALONE.FACTS, 'without gearfacts.js the finder uses its own table');
const P = (id, cat, level, status) => ({ id, cat, n: id, level, status: status || 'current' });
const MINI = { cats: [{ id: '3x3', group: 'Cubes', puzzle: '3x3', picks: [{ id: 'gan-17-magdrive' }] }, { id: '2x2', group: 'Cubes', puzzle: '2x2' }, { id: 'smart', group: 'Smart cubes', puzzle: '3x3' }, { id: 'timer', group: 'Timers and mats' }],
  products: [P('gan-356-rs-2', '3x3', 'budget'),            // no magnets, springs, frosted
    P('moyu-rs3m-v5', '3x3', 'budget'),                      // Standard, Dual Adjustment: springs, frosted, 48 · MagLev: frosted, 48 · Ball Core UV: MagLev, UV, 56
    P('gan-16-maglev-max', '3x3', 'flagship', 'superseded'), // magnets, core not known, MagLev, UV, 124
    P('gan-17-magdrive', '3x3', 'flagship'),                 // magnets, core, MagLev, UV, 196
    P('gan-12-m', '3x3', 'flagship'),                        // nothing known
    P('moyu-weipo-v5', '2x2', 'flagship'),                   // magnets, core, tension not known, UV
    P('gan-i4-smart', 'smart', 'flagship'),                  // magnets, core, MagLev, UV, smart
    P('new-cube-without-a-line', '3x3', 'mid'),
    P('some-timer', 'timer', 'mid')] };
const idsOf = (rows) => rows.map((r) => r.item.p.id);
same(idsOf(GF.find(MINI, {})), ['gan-17-magdrive', 'gan-356-rs-2', 'moyu-rs3m-v5', 'gan-12-m', 'moyu-weipo-v5', 'gan-i4-smart', 'new-cube-without-a-line', 'gan-16-maglev-max'], 'no choice: every puzzle, the pick first, a replaced cube last');
ok(!idsOf(GF.find(MINI, {})).includes('some-timer'), 'a timer is not a cube');
let r = GF.find(MINI, { puzzle: '3x3', coat: 'uv', core: 'yes', magnets: 'yes', tension: 'maglev' });
same(idsOf(r), ['gan-17-magdrive', 'moyu-rs3m-v5', 'gan-i4-smart'], 'the owner\'s first example on the small guide');
same(r[1].fit.map((v) => v.n), ['Ball Core UV'], 'only the version that has all of it');
same([r[0].whole, r[1].whole], [true, false], 'whole cube or only some versions');
ok(!idsOf(r).includes('gan-16-maglev-max'), 'core magnets not known: not a match');
// one version must have everything itself: the RS3M V5 has springs (Standard) and UV (Ball Core), but no version with both
same(idsOf(GF.find(MINI, { tension: 'spring', coat: 'uv' })), [], 'springs and UV sit in different versions: no match');
same(idsOf(GF.find(MINI, { tension: 'spring', coat: 'frosted' })), ['gan-356-rs-2', 'moyu-rs3m-v5'], 'springs and frosted');
same(GF.find(MINI, { tension: 'spring', coat: 'frosted' })[1].fit.map((v) => v.n), ['Standard Magnetic', 'Dual Adjustment Magnetic'], 'the two spring versions');
same(idsOf(GF.find(MINI, { count: 'a' })), ['moyu-rs3m-v5'], 'up to 60 magnets');
same(idsOf(GF.find(MINI, { count: 'c' })), ['gan-17-magdrive', 'gan-16-maglev-max'], '121 to 200 magnets');
same(idsOf(GF.find(MINI, { magnets: 'no' })), ['gan-356-rs-2'], 'no magnets: only where the guide says so');
same(idsOf(GF.find(MINI, { smart: 'yes' })), ['gan-i4-smart'], 'smart cubes');
same(idsOf(GF.find(MINI, { puzzle: '2x2', tension: 'maglev' })), [], 'tension of the 2x2 is not known: not a match');
ok(['coat', 'core', 'magnets', 'count', 'tension'].every((k) => GF.values(MINI, k).every((v) => !idsOf(GF.find(MINI, { [k]: v })).includes('new-cube-without-a-line') && !idsOf(GF.find(MINI, { [k]: v })).includes('gan-12-m'))), 'a cube with nothing known matches no feature choice');
same(idsOf(GF.find(MINI, { level: 'mid' })), ['new-cube-without-a-line'], 'but it is found by price level');
// what a card says
const v5 = GF.items(MINI).find((x) => x.p.id === 'moyu-rs3m-v5');
same([GF.said(v5.vars, 'coat'), GF.said(v5.vars, 'magnets'), GF.said(v5.vars, 'count'), GF.said(v5.vars.slice(0, 3), 'count'), GF.said(v5.vars.slice(3), 'tension')], ['mixed', 'yes', 'mixed', '48', 'maglev'], 'a card: shared value, or "depends on the version"');
same(GF.said(GF.items(MINI).find((x) => x.p.id === 'gan-12-m').vars, 'coat'), '', 'a card: not known');

// ---- 4. the linked fields: grey exactly when no cube is left ----
const linked = (gear, w, what) => { // every value of every field, checked by counting the cubes with find()
  const o = GF.options(gear, w);
  for (const k of GF.KEYS) {
    same(o[k].map((x) => x.v), GF.values(gear, k), what + ': the values of ' + k);
    for (const x of o[k]) ok(x.on === (GF.find(gear, Object.assign({}, w, { [k]: x.v })).length > 0), what + ': ' + k + '=' + x.v + ' is ' + (x.on ? 'offered but has no cube' : 'grey but has cubes'));
    if (w[k]) ok(o[k].find((x) => x.v === w[k]).on, what + ': the chosen value of ' + k + ' stays');
  }
  return o;
};
let o = linked(MINI, {}, 'small guide, no choice');
same(o.coat.map((x) => x.on), [true, true, false, false, false], 'small guide: UV and frosted exist, matte, glossy and another finish do not');
o = linked(MINI, { tension: 'spring' }, 'small guide, springs');
same(o.coat.find((x) => x.v === 'uv').on, false, 'springs chosen: UV is grey (no version has both)');
same(o.coat.find((x) => x.v === 'frosted').on, true, 'springs chosen: frosted can be picked');
same(o.puzzle.map((x) => x.v + ':' + x.on), ['3x3:true', '2x2:false'], 'springs chosen: the 2x2 is grey');
same(o.smart.map((x) => x.on), [false, true], 'springs chosen: no smart cube with springs here');
o = linked(MINI, { tension: 'spring', coat: 'frosted' }, 'small guide, springs and frosted');
same(o.tension.map((x) => x.on), [true, true], 'the field of a choice still offers its other values that fit the rest');
same(o.core.map((x) => x.on), [false, true], 'springs and frosted: only without core magnets');
o = linked(MINI, { coat: 'uv', count: 'a' }, 'small guide, UV and up to 60');
same(o.tension.map((x) => x.on), [false, true], 'UV with up to 60 magnets: MagLev only');
// clearing a choice makes values selectable again
ok(!GF.options(MINI, { tension: 'spring' }).coat[0].on && GF.options(MINI, { tension: '' }).coat[0].on, 'clearing springs: UV can be picked again');
GF = WITH;
// random walks on the real guide: only values that are offered are picked; the list is never empty; grey is always exact
let seed = 20261227;
const rnd = (k) => { seed = (seed * 1103515245 + 12345) % 2147483648; return Math.floor((seed / 2147483648) * k); };
let walks = 0, greySeen = 0;
for (let t = 0; t < 400; t++) {
  let w = GF.shape(null, GEAR);
  for (let step = 0; step < 6; step++) {
    const opt = GF.options(GEAR, w), k = GF.KEYS[rnd(GF.KEYS.length)], can = opt[k].filter((x) => x.on);
    greySeen += opt[k].length - can.length;
    if (rnd(5) === 0) w[k] = ''; else if (can.length) w[k] = can[rnd(can.length)].v;
    const rows = GF.find(GEAR, w);
    ok(rows.length > 0, 'a choice that could be picked left no cube: ' + JSON.stringify(w));
    for (const x of rows) ok(x.fit.length > 0 && x.fit.every((v) => GF.KEYS.every((q) => !w[q] || v[q] === w[q])), x.item.p.id + ' is shown, but no version has all of ' + JSON.stringify(w));
    same(GF.clean(w, GEAR), w, 'a possible choice is kept as it is');
    walks++;
  }
  if (t % 20 === 0) linked(GEAR, w, 'real guide ' + JSON.stringify(w));
}
ok(greySeen > 100, 'grey values do happen (' + greySeen + ')');
linked(GEAR, {}, 'real guide, no choice');
for (const k of GF.KEYS) for (const v of GF.values(GEAR, k)) ok(GF.options(GEAR, {})[k].find((x) => x.v === v).on, 'with no other choice every value has a cube: ' + k + '=' + v);
// saved choices
same(GF.pack({ puzzle: '3x3', coat: 'uv', tension: 'maglev' }), '3x3|uv||||maglev||', 'choices as a short text');
same(GF.pack({}), '', 'no choice: nothing to save');
same(GF.unpack('3x3|uv||||maglev||', GEAR), { puzzle: '3x3', coat: 'uv', core: '', magnets: '', count: '', tension: 'maglev', level: '', smart: '' }, 'and back');
const none = GF.shape(null, GEAR);
for (const junk of ['', null, undefined, '{"puzzle":"3x3"}', '9x9|gold|maybe', '|||||||||||', 42, '3x3|budget|magnets,core']) ok(GF.count(GF.unpack(junk, GEAR)) <= 1, 'a broken saved text does no harm: ' + junk);
same(GF.unpack('Clock|||||maglev||', GEAR), none, 'saved choices that no cube has together are dropped');
same(GF.shape({ puzzle: '9x9', coat: 'gold', core: 'yes', x: 1 }, GEAR), Object.assign({}, none, { core: 'yes' }), 'unknown values are dropped');
{ const full = GF.pack({ puzzle: 'Square-1', coat: 'frosted', core: 'yes', magnets: 'yes', count: 'b', tension: 'maglev', level: 'flagship', smart: 'yes' }); ok(full.length <= 60 && !/[<>&"'`\\]/.test(full), 'the saved text fits the rule for moved settings (' + full.length + ')'); }

// ---- 5. the real guide ----
r = GF.find(GEAR, { puzzle: '3x3', coat: 'uv', core: 'yes', magnets: 'yes', tension: 'maglev' });
ok(r.length >= 5, 'the owner\'s first example finds cubes (' + r.length + ')');
ok(r[0].item.pick && r[0].item.p.status === 'current' && idsOf(r).includes('gan-17-magdrive'), 'first: a pick of the guide that is still made; the GAN 17 MagDrive is in the list');
for (const x of ALONE.find(GEAR, { puzzle: '3x3', coat: 'uv', core: 'yes', magnets: 'yes', tension: 'maglev' })) { ok(idsOf(r).includes(x.item.p.id), x.item.p.id + ': fits by the guide alone, so it fits with the research too'); const p = x.item.p, txt = JSON.stringify([p.n, p.specs || [], p.versions || []]); ok(/UV/.test(txt) && /mag-?lev|repelling/i.test(txt) && /core/i.test(txt), p.id + ': the guide itself names UV, MagLev and a core'); }
r = GF.find(GEAR, { tension: 'spring', coat: 'frosted' });
ok(r.length > 0 && r.every((x) => x.fit.every((v) => v.tension === 'spring' && v.coat === 'frosted')), 'springs and frosted: cubes exist, each with a version that has both');
ok(GF.options(GEAR, { tension: 'spring' }).coat.find((x) => x.v === 'frosted').on, 'so with springs chosen, frosted can be picked');
ok(!GF.options(GEAR, { puzzle: 'Clock' }).tension.some((x) => x.on) && !GF.options(GEAR, { puzzle: 'Clock' }).coat.some((x) => x.on), 'Clock: tension and coating are not known, so every value is grey');
ok(!GF.options(GEAR, { smart: 'yes' }).puzzle.find((x) => x.v === '7x7').on, 'smart cube chosen: 7x7 is grey');
const known = GF.known(GEAR);
ok(known.puzzle === all.length && known.level === all.length && known.smart === all.length && known.magnets > known.core && known.count < known.coat, 'how many cubes have a known value, per field: ' + JSON.stringify(known));

// ---- 6. the researched values ----
ok(GF.FULL === FULL && GF.items(GEAR) !== all, 'the finder uses the table with the researched values');
same(Object.keys(FULL).sort(), Object.keys(GF.FACTS).sort(), 'gearfacts.js has the same puzzles as gearfind.js (run node tools/gearfacts.mjs)');
const PLACE = ['magnets', 'core', 'tension', 'coating', 'magnet_count'];
let researched = 0, weak = 0;
for (const id of Object.keys(FULL)) {
  const base = GF.FACTS[id] || [], rows = FULL[id], own = rows.some((r) => r[4] === 1);
  ok(own ? base.length === 1 && rows.every((r) => r[4] === 1) : rows.length === base.length, id + ': versions from the research only where the guide has one line');
  ok(rows.length === 1 || new Set(rows.map((r) => r[0])).size === rows.length && rows.every((r) => r[0]), id + ': several versions need different names');
  ok(rows.every((r) => !/cuboss|speedcubeshop|cubicle|listing|shop/i.test(r[0])), id + ': no shop names in version names');
  rows.forEach((r, i) => {
    const b = own ? base[0] : base[i] || [], src = (SOURCES[id] || {})[r[0]] || {};
    ok(typeof r[0] === 'string' && /^[yn?][yn?][sl?][ufmgo?]$/.test(r[1]) && Number.isInteger(r[2]) && r[2] >= 0 && /^[-rw]{5}$/.test(r[3]), id + ': a line of the wrong shape ' + JSON.stringify(r));
    if (!own) ok(r[0] === b[0], id + ': version ' + i + ' keeps the name of gearfind.js');
    if (!/^[-rw]{5}$/.test(r[3] || '')) return;
    PLACE.forEach((f, k) => {
      const now = k < 4 ? r[1][k] : r[2] || '?', was = k < 4 ? (b[1] || '????')[k] : b[2] || '?', what = id + ' "' + r[0] + '" ' + f;
      if (r[3][k] === '-') { ok(now === was, what + ': a value of the guide was changed (' + was + ' to ' + now + ')'); ok(!src[f], what + ': has a source, but is not marked as researched'); return; }
      researched++; if (r[3][k] === 'w') weak++;
      ok(was === '?', what + ': a researched value may only fill a gap of the guide');
      ok(now !== '?', what + ': marked as researched, but has no value');
      ok(Array.isArray(src[f]) && src[f].length > 0 && src[f].every((u) => /^https?:\/\/[^\s]+\.[^\s]+$/.test(u)), what + ': a researched value needs a source address');
    });
  });
}
for (const id of Object.keys(SOURCES)) for (const v of Object.keys(SOURCES[id])) ok((FULL[id] || []).some((r) => r[0] === v), id + ': sources for "' + v + '", which is not a version of the table');
ok(researched > 150 && weak > 0 && weak < researched, 'researched values: ' + researched + ', weak: ' + weak);
{ const a = GF.known(GEAR, GF.FACTS), b = GF.known(GEAR); for (const k of GF.KEYS) ok(b[k] >= a[k], 'the research never makes fewer cubes known (' + k + ')'); console.log('cubes with a known value, guide alone:  ' + JSON.stringify(a)); console.log('cubes with a known value, with research: ' + JSON.stringify(b) + '; researched values ' + researched + ', weak ' + weak); }
for (const x of GF.items(GEAR)) for (const q of x.vars) { if (q.num) ok(q.magnets === 'yes', x.p.id + ': a number of magnets needs magnets'); if (q.core === 'yes') ok(q.magnets === 'yes', x.p.id + ': core magnets are magnets'); }

console.log(bad ? bad + ' of ' + n + ' checks FAILED' : 'gearfind: all ' + n + ' checks passed (' + all.length + ' puzzles, ' + walks + ' random choices)');
process.exit(bad ? 1 : 0);
