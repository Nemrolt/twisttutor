// Makes the script files of the clips for another language from tools/clip-lang/<lang>.mjs and the English files.
//   node tools/clip-lang.mjs de      writes clips/src/<id>.de.json for every clip (same silences and cue names as English)
// A line there is [say, caption] or [say-for-cues, caption, say]: "say" is what the voice says, with {cue} marks.
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath, pathToFileURL } from 'node:url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), lang = process.argv[2];
const M = await import(pathToFileURL(path.join(ROOT, 'tools/clip-lang', lang + '.mjs'))), L = M.default;
// export const spoken = [[written, as the voice must read it], ...] in a language file: changes only what is said, the caption keeps the written form
const spoken = (s) => (M.spoken || []).reduce((t, [a, b]) => t.split(a).join(b), s);
const cuesOf = (s) => [...s.matchAll(/\{([a-z0-9]+)\}/g)].map((m) => m[1]).sort().join(',');
let bad = 0, chars = 0;
for (const f of fs.readdirSync(path.join(ROOT, 'clips/src')).filter((x) => /^b\d.*\.en\.json$/.test(x))) {
  const en = JSON.parse(fs.readFileSync(path.join(ROOT, 'clips/src', f), 'utf8')), mine = L[en.id];
  if (!mine || mine.length !== en.lines.length) { console.log('PROBLEM', en.id, 'lines', mine && mine.length, 'need', en.lines.length); bad++; continue; }
  const lines = mine.map((m, i) => {
    const say = spoken(m[2] || m[0]), cap = (m[1] || m[0]).replace(/\{[a-z0-9]+\}/g, ''), e = en.lines[i];
    if (cuesOf(say) !== cuesOf(e.say || e.text)) { console.log('PROBLEM', en.id, 'line', i, 'cues', cuesOf(say), 'need', cuesOf(e.say || e.text)); bad++; }
    chars += say.replace(/\{[a-z0-9]+\}/g, '').length;
    return { text: cap, say, after: e.after };
  });
  fs.writeFileSync(path.join(ROOT, 'clips/src', en.id + '.' + lang + '.json'), JSON.stringify({ id: en.id, lang, note: 'Made by tools/clip-lang.mjs from tools/clip-lang/' + lang + '.mjs. Do not edit here.', lines }, null, 1) + '\n');
}
console.log(lang + ': ' + Object.keys(L).length + ' clips, ' + chars + ' characters to say, ' + bad + ' problem(s)');
process.exit(bad ? 1 : 0);
