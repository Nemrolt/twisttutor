// Brings researched puzzle features into Find my cube. Run from the project folder:  node tools/gearfacts.mjs
// Reads  ../tt-research/gear/features/features.csv and features.md (research of December 2026, outside this folder)
//        gearfind.js (FACTS: what data/gear.js itself says, written by hand)
// Writes gearfacts.js                  the table the finder uses: the guide's values plus researched ones (loaded with the guide)
//        tools/gearfacts-sources.json  the source addresses of every researched value (not loaded by the site)
//        tools/gearfacts-report.md     what was taken, what was left out and why, and where research and guide disagree
// Rules, per single value (never per row):
//  - a researched value is taken only if it is a clear value ("not found", "disputed", "both" are not) with at least one source address;
//  - it only fills a value the guide does not give ('?'). Where the guide has a value and the research says something else,
//    the guide's value stays and the case goes into the report;
//  - a research row must belong to a version of the table (MAP below, or the same order where the names agree); a row that
//    does not is left out and listed. A product with one line in the table and several researched versions gets these
//    versions, but only if none of them contradicts the guide's line; otherwise only what all its versions share is filled in;
//  - a value whose sources are all "search result text" or "earlier research notes" (the page itself could not be read) is marked weak.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SRC = path.resolve(ROOT, '..', 'tt-research', 'gear', 'features');
const require = createRequire(import.meta.url);
globalThis.window = globalThis;
delete globalThis.GEAR_FACTS;
const GF = require(path.join(ROOT, 'gearfind.js'));

// ---- read the research ----
function csv(file) {
  const s = fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, ''), rows = [];
  let row = [], cur = '', q = false;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (q) { if (c === '"') { if (s[i + 1] === '"') { cur += '"'; i++; } else q = false; } else cur += c; }
    else if (c === '"') q = true; else if (c === ',') { row.push(cur); cur = ''; } else if (c === '\n') { row.push(cur); rows.push(row); row = []; cur = ''; } else if (c !== '\r') cur += c;
  }
  if (cur || row.length) { row.push(cur); rows.push(row); }
  const h = rows.shift();
  return rows.filter((r) => r.length > 1).map((r) => Object.fromEntries(h.map((k, i) => [k, r[i] || ''])));
}
// features.md: which sources each value cites, and what each source is (a page that was read, or only search result text / old notes)
function cited(file) {
  const out = {}, LABEL = { 'Magnets': 'magnets', 'Magnet count': 'magnet_count', 'Core': 'core', 'Tension': 'tension', 'Coating': 'coating', 'UV coated': 'uv' };
  let id = '', ver = '', refs = null, block = null;
  const close = () => { if (block) for (const v of Object.keys(block.vers)) for (const k of Object.keys(block.vers[v])) block.vers[v][k] = block.vers[v][k].map((n) => block.src[n]).filter(Boolean); block = null; };
  for (const line of fs.readFileSync(file, 'utf8').split(/\r?\n/)) {
    let m;
    if ((m = /^id: `([^`]+)`/.exec(line))) { close(); id = m[1]; block = out[id] = { vers: {}, src: {} }; ver = ''; refs = null; continue; }
    if (!block) continue;
    if ((m = /^\*\*(.+)\*\* \((certain|likely|disputed)\)\s*$/.exec(line))) { ver = m[1]; block.vers[ver] = {}; continue; }
    if ((m = /^- ([A-Za-z ()]+?): .*?((?:\[[0-9, ]+\])+)/.exec(line)) && ver && LABEL[m[1]]) { block.vers[ver][LABEL[m[1]]] = [...m[2].matchAll(/\d+/g)].map((x) => +x[0]); continue; }
    if ((m = /^(\d+)\. .*?<(https?:\/\/[^>]+)>: ?(.*)$/.exec(line))) block.src[+m[1]] = { url: m[2], weak: /search result text|earlier research notes/i.test(m[3]) };
  }
  close();
  return out;
}
const ROWS = csv(path.join(SRC, 'features.csv')), CITED = cited(path.join(SRC, 'features.md'));
const CODE = { magnets: { yes: 'y', no: 'n' }, core: { 'core magnets': 'y', 'ball core': 'y', 'no core magnets': 'n' }, tension: { springs: 's', maglev: 'l' },
  coating: { 'UV coated': 'u', frosted: 'f', matte: 'm', glossy: 'g' } };
const FIELDS = ['magnets', 'core', 'tension', 'coating', 'magnet_count']; // the five places of a line: four letters and the number
// one research row -> its five values ('' = no clear value) with sources
function read(row) {
  const cite = ((CITED[row.id] || { vers: {} }).vers[row.version]) || {};
  return FIELDS.map((f) => {
    let v = f === 'magnet_count' ? (/^\d+$/.test(row[f]) ? String(+row[f]) : '') : CODE[f][row[f]] || '', from = f;
    if (f === 'coating' && !v && row.uv === 'yes') { v = 'u'; from = 'uv'; }
    const col = (row[from + '_source'] || '').split(/\s*;\s*/).filter((u) => /^https?:\/\//.test(u));
    const src = cite[from] || [], urls = [...new Set(col.concat(src.map((s) => s.url)))];
    if (!v || !urls.length) return { v: '', said: f === 'magnet_count' ? row[f] : row[f] };
    return { v, urls, weak: src.length ? src.every((s) => s.weak) : false, said: row[f] };
  });
}

// ---- which research rows belong to which line of the table ----
// id: for each line of FACTS (in order) the names of its research rows; rows not named are left out
const MAP = {
  'dayan-guhong-pro-plus-m': [['54 mm Spring (Magnetic, core magnets)', '55 mm Spring (Magnetic, core magnets)', '56 mm Spring (Magnetic, core magnets)'], ['54 mm MagLev, core magnets', '55 mm MagLev, core magnets', '56 mm MagLev, core magnets']],
  'gan-v100': [['MagLev UV'], ['MagLev Frosted'], ['Leap (frosted)'], []],
  'yj-mgc-beta-2x2': [['Ball Core UV'], ['Standard Magnetic']],
  'mfjs-meilong-4x4-m': [['MeiLong 4x4 (non-magnetic)'], ['MeiLong 4x4 M']],
  'moyu-aosu-v7-4x4': [['Single Track'], ['Single Track UV'], ['Dual Track UV'], ['Dual Track PiCube Special Edition (Matte)', 'Dual Track PiCube Special Edition (UV)'], ['Triple Track UV']],
  'qiyi-warrior-6x6': [['Non-Magnetic'], ['Magnetic UV']],
  'moyu-aoshi-wr-m-6x6': [['AoShi WR M'], ['AoShi WR M PiCube Special Edition (Magnetic Ball Core)']],
  'gan-12-ui-maglev-smart': [['MagLev (with PowerPod)'], ['SP, non-MagLev (with PowerPod)'], ['SP, cube only (no PowerPod)']],
  // the guide does not say which generation its Flagship and Pioneer UV are, so a value is only taken if V2 and V3 agree on it
  'qiyi-m-pro-3x3': [['V2 Flagship', 'V3 Flagship'], ['V2 Pioneer UV', 'V3 Pioneer UV']],
  'yuxin-little-magic': [['Original (non-magnetic)'], ['Little Magic M (magnetic)']],
  'qiyi-warrior-7x7': [['Non-Magnetic'], ['M UV (magnetic, UV)']],
  'moyu-aofu-wrm-7x7': [['Standard (AoFu WR M)'], ['PiCube core magnet version']],
  'moyu-weilong-wrm-v10-3x3': [['20-Magnet Ball-Core UV (springs)'], ['20-Magnet MagLev Ball-Core UV']],
};
// same number of versions in the same order: taken only when the names agree in their main words (checked below, else left out)
const words = (s) => new Set(String(s).toLowerCase().replace(/ball[- ]?core/g, 'ballcore').replace(/mag-?lev/g, 'maglev').replace(/core[- ]magnet(ic|s)?/g, 'coremagnet').replace(/non-magnetic/g, 'nonmagnetic').split(/[^a-z0-9+]+/).filter((w) => w && !['the', 'version', 'magnetic', 'm', 'standard', 'se', 'special', 'edition', 'builds', 'magnets'].includes(w)));
const alike = (a, b) => { const A = words(a), B = words(b); if (!A.size || !B.size) return true; const small = A.size <= B.size ? A : B, big = small === A ? B : A; let n = 0; for (const w of small) if (big.has(w)) n++; return n >= Math.ceil(small.size * 0.6); };

// a researched version name that names a shop gets the name the guide uses (no shop names on the page)
const RENAME = { 'RS3M 2020 + (Cuboss shop upgrade)': 'RS3M 2020 +' };
const NAME = { magnets: 'magnets', core: 'core', tension: 'tension', coating: 'coating', magnet_count: 'number of magnets' };
const WORD = { y: 'yes', n: 'no', s: 'springs', l: 'MagLev', u: 'UV coating', f: 'frosted', m: 'matte', g: 'glossy', o: 'another finish' };
const table = {}, sources = {}, report = { taken: 0, weak: 0, conflicts: [], disputed: [], left: [], expanded: [], unmatched: [] }, seen = new Set();
const once = (list, key, text) => { if (!seen.has(key)) { seen.add(key); list.push(text); } };
const guideOf = (line) => [line[1][0], line[1][1], line[1][2], line[1][3], line[2] ? String(line[2]) : ''].map((v) => (v === '?' ? '' : v));

for (const id of Object.keys(GF.FACTS)) {
  const lines = GF.FACTS[id], rows = ROWS.filter((r) => r.id === id), title = rows[0] ? rows[0].model : id;
  let groups = null, expand = false; // groups[i] = the research rows of line i
  if (MAP[id]) {
    groups = MAP[id].map((names) => names.map((n) => { const r = rows.find((x) => x.version === n); if (!r) throw new Error(id + ': no research row "' + n + '"'); return r; }));
  } else if (lines.length === 1 && rows.length === 1) groups = [[rows[0]]];
  else if (lines.length === 1 && rows.length > 1) expand = true;
  else if (lines.length === rows.length) {
    groups = lines.map((l, i) => (alike(l[0], rows[i].version) ? [rows[i]] : []));
    lines.forEach((l, i) => { if (!groups[i].length) report.unmatched.push(title + ': table version "' + l[0] + '" and research version "' + rows[i].version + '" do not clearly name the same thing'); });
  } else groups = lines.map(() => []);
  const used = new Set();
  // a line of the table filled from its rows: only '?' places, only values all its rows share
  const fill = (line, mine, label) => {
    const g = guideOf(line), got = mine.map(read), out = g.slice(), flag = ['-', '-', '-', '-', '-'], src = {};
    FIELDS.forEach((f, k) => {
      const vals = got.map((x) => x[k]);
      for (const [j, x] of vals.entries()) {
        if (g[k] && x.v && x.v !== g[k]) once(report.conflicts, id + '|' + mine[j].version + '|' + f, title + ', research version "' + mine[j].version + '": ' + NAME[f] + ': the guide says ' + (WORD[g[k]] || g[k]) + ', the research says ' + (WORD[x.v] || x.v) + ' (' + x.urls[0] + ')');
        if (g[k] && x.said === 'disputed') once(report.disputed, id + '|' + mine[j].version + '|' + f, title + ', research version "' + mine[j].version + '": ' + NAME[f] + ': the guide says ' + (WORD[g[k]] || g[k]) + ', the research found sources that disagree with each other');
      }
      if (g[k] || !vals.length || !vals.every((x) => x.v && x.v === vals[0].v)) return;
      out[k] = vals[0].v; flag[k] = vals.every((x) => x.weak) ? 'w' : 'r';
      src[f] = [...new Set(vals.flatMap((x) => x.urls))];
    });
    // core magnets and a number of magnets need magnets: without a clear "has magnets" they are not taken
    if (out[0] !== 'y') for (const k of [1, 4]) if (flag[k] !== '-' && (k === 4 || out[k] === 'y')) { once(report.left, id + '|needs magnets', title + ': core magnets or a number of magnets were not taken, because no clear source says that the cube has magnets'); out[k] = ''; flag[k] = '-'; delete src[FIELDS[k]]; }
    return { out, flag, src };
  };
  const put = (name, res, own) => {
    const code = res.out.slice(0, 4).map((v) => v || '?').join(''), n = +res.out[4] || 0;
    (table[id] = table[id] || []).push(own ? [name, code, n, res.flag.join(''), 1] : [name, code, n, res.flag.join('')]);
    for (const f of Object.keys(res.src)) { ((sources[id] = sources[id] || {})[name] = sources[id][name] || {})[f] = res.src[f]; report.taken++; if (res.flag[FIELDS.indexOf(f)] === 'w') report.weak++; }
  };
  if (expand) {
    // one line in the table, several researched versions: they become the versions, unless one contradicts the guide's line
    const g = guideOf(lines[0]), clash = rows.filter((r) => read(r).some((x, k) => g[k] && x.v && x.v !== g[k]));
    const each = rows.map((r) => fill(lines[0], [r], r.version)), differ = new Set(each.map((e) => e.out.join('|'))).size > 1;
    if (!clash.length && !differ) { put(lines[0][0], fill(lines[0], rows, 'the guide\'s one line')); rows.forEach((r) => used.add(r)); } // the versions do not differ in anything known: one line is enough
    else if (!clash.length && new Set(rows.map((r) => r.version)).size === rows.length) {
      rows.forEach((r, i) => { put(RENAME[r.version] || r.version, each[i], true); used.add(r); });
      report.expanded.push(title + ': ' + rows.map((r) => RENAME[r.version] || r.version).join(' · '));
    } else { put(lines[0][0], fill(lines[0], rows, 'the guide\'s one line')); rows.forEach((r) => used.add(r)); report.left.push(title + ': the researched versions (' + rows.map((r) => r.version).join(' · ') + ') were not added as versions, because at least one contradicts the guide; only what all of them share was filled in'); }
  } else {
    lines.forEach((l, i) => { put(l[0], fill(l, groups[i], l[0])); groups[i].forEach((r) => used.add(r)); });
    for (const r of rows) if (!used.has(r)) report.left.push(title + ': research version "' + r.version + '" has no version in the table');
  }
}

// ---- write ----
const body = Object.keys(table).map((id) => '  ' + JSON.stringify(id) + ': ' + JSON.stringify(table[id])).join(',\n');
fs.writeFileSync(path.join(ROOT, 'gearfacts.js'),
  '// Made by tools/gearfacts.mjs from gearfind.js (what data/gear.js says) and the feature research of December 2026. Do not edit by hand.\n' +
  '// One line per version: [name, four letters (magnets, core magnets, tension, coating: see gearfind.js; g = glossy), number of magnets,\n' +
  '// where each of the five values comes from: - the guide, r researched (a page that was read), w researched, but only from search\n' +
  '// result text or older notes (to be checked again), 1 if the version itself comes from the research]. Sources: tools/gearfacts-sources.json\n' +
  '(function (root) {\n  root.GEAR_FACTS = {\n' + body + '\n  };\n  if (typeof module !== \'undefined\' && module.exports) module.exports = root.GEAR_FACTS;\n})(typeof window !== \'undefined\' ? window : globalThis);\n');
fs.writeFileSync(path.join(ROOT, 'tools', 'gearfacts-sources.json'), JSON.stringify(sources, null, 1) + '\n');
const sec = (h, list) => '\n## ' + h + ' (' + list.length + ')\n\n' + (list.length ? list.map((x) => '- ' + x).join('\n') : '- none') + '\n';
fs.writeFileSync(path.join(ROOT, 'tools', 'gearfacts-report.md'), '# Researched features in Find my cube\n\nMade by tools/gearfacts.mjs. Values taken: ' + report.taken + ', of these weak (only search result text or older notes): ' + report.weak + '.\n' +
  sec('Guide and research disagree: the guide\'s value was kept', report.conflicts) + sec('The guide has a value, the research calls it disputed: the guide\'s value was kept', report.disputed) + sec('Research left out', report.left) + sec('Versions not matched with confidence', report.unmatched) + sec('Products that got their versions from the research', report.expanded));
console.log('values taken: ' + report.taken + ' (weak: ' + report.weak + '), conflicts: ' + report.conflicts.length + ', left out: ' + report.left.length + ', not matched: ' + report.unmatched.length + ', products with researched versions: ' + report.expanded.length);
