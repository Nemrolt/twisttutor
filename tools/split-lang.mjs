// Splits every language file in two, so that visitors only download what they use:
//   lang/<code>.js       everything the app needs (buttons, courses, sets, ...)
//   lang/<code>.gear.js  texts that appear ONLY in the buying guide (data/gear.js); loaded with the guide
// Safe to run again at any time (after new translations were added to either file): both files are read,
// joined, and split again. A text that is also used anywhere outside the buying guide stays in the main file.
//   node tools/split-lang.mjs          split
//   node tools/split-lang.mjs --check  only check that the split is up to date (exit code 1 if not)
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const rd = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');
const LANGS = ['de', 'es', 'pt', 'vi', 'hi', 'zh', 'ja', 'fr', 'pl', 'it'];

// every text of the data files, by the global it lives in
const loader = rd('tt-load.js');
const dataFiles = [...loader.matchAll(/'(data\/[a-z0-9]+\.js)'/g)].map((m) => m[1]);
const ctx = {}; ctx.window = ctx; vm.createContext(ctx);
for (const f of [...new Set(dataFiles)]) vm.runInContext(rd(f), ctx, { filename: f });
const strings = (o) => { const s = new Set(); const walk = (v, d) => { if (typeof v === 'string') s.add(v); else if (v && typeof v === 'object' && d < 40) for (const k in v) walk(v[k], d + 1); }; walk(o, 0); return s; };
const gearTexts = strings(ctx.GEAR);
const otherData = strings(Object.keys(ctx).filter((k) => k !== 'GEAR' && k !== 'window').map((k) => ctx[k]));
// all code and pages outside the buying guide's data
const code = fs.readdirSync(ROOT).filter((f) => /\.(js|html)$/.test(f)).concat(['print/button.js', 'print/sheet.js', 'news/news.js'], fs.readdirSync(path.join(ROOT, 'data')).filter((f) => f.endsWith('.js') && f !== 'gear.js').map((f) => 'data/' + f))
  .filter((f) => fs.existsSync(path.join(ROOT, f))).map(rd).join('\n');
const usedElsewhere = (k) => otherData.has(k) || code.includes(k) || code.includes(JSON.stringify(k).slice(1, -1));

const readTable = (file, global) => {
  if (!fs.existsSync(path.join(ROOT, file))) return {};
  const c = { window: {} }; c.window = c; vm.createContext(c);
  vm.runInContext(rd(file), c);
  return global === 'gear' ? (c.TT_LANG_GEAR || {}) : (c.TT_LANG || {});
};
const body = (o) => '{\n' + Object.keys(o).map((k) => ' ' + JSON.stringify(k) + ': ' + JSON.stringify(o[k])).join(',\n') + '\n}';

let stale = 0;
for (const l of LANGS) {
  const main = readTable('lang/' + l + '.js', 'main'), gear = readTable('lang/' + l + '.gear.js', 'gear');
  const all = Object.assign({}, gear, main); // the main file wins when a text is in both
  const outMain = {}, outGear = {};
  for (const k of Object.keys(all)) (gearTexts.has(k) && !usedElsewhere(k) ? outGear : outMain)[k] = all[k];
  const a = 'window.TT_LANG = ' + body(outMain) + ';\n';
  const b = '// Translations used only by the buying guide; loaded with data/gear.js (tools/split-lang.mjs makes this file).\n'
    + 'window.TT_LANG_GEAR = ' + body(outGear) + ';\n'
    + 'Object.assign(window.TT_LANG || (window.TT_LANG = {}), window.TT_LANG_GEAR);\n';
  const pa = path.join(ROOT, 'lang', l + '.js'), pb = path.join(ROOT, 'lang', l + '.gear.js');
  const same = fs.existsSync(pb) && fs.readFileSync(pa, 'utf8') === a && fs.readFileSync(pb, 'utf8') === b;
  if (!same) stale++;
  if (process.argv.includes('--check')) { if (!same) console.log('lang/' + l + ': split is not up to date (run node tools/split-lang.mjs)'); continue; }
  if (!same) { fs.writeFileSync(pa, a); fs.writeFileSync(pb, b); }
  console.log(l + ': ' + Object.keys(outMain).length + ' texts (' + Math.round(Buffer.byteLength(a) / 1024) + ' KB) + buying guide ' + Object.keys(outGear).length + ' texts (' + Math.round(Buffer.byteLength(b) / 1024) + ' KB)');
}
if (process.argv.includes('--check') && stale) process.exit(1);
