// Checks every recording of one language without ears: ElevenLabs writes down what each take says (speech-to-text),
// and this compares it with the line. It lists takes heard in another language, takes whose words differ a lot,
// and shows every line with single move letters, to read through. Results are kept in clips/src/takes/<take>.heard.json,
// so a take is only sent once (about 1 credit each).
//   node tools/clip-check-voice.mjs <lang>
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), lang = process.argv[2];
const key = fs.readFileSync(process.env.TT_ELEVEN_KEY || 'C:/TwistMentor/voice-secrets/elevenlabs-key.txt', 'utf8').replace(/^\uFEFF/, '').trim().split(/\s+/).pop();
const ISO3 = { de: 'deu', es: 'spa', pt: 'por', vi: 'vie', hi: 'hin', zh: ['zho', 'cmn'], ja: 'jpn', fr: 'fra', pl: 'pol', it: 'ita', en: 'eng' };
const norm = (s) => s.toLowerCase().normalize('NFKC').replace(/[\s\p{P}\p{S}]/gu, '');
const lev = (a, b) => { const d = Array.from({ length: b.length + 1 }, (x, i) => i); for (let i = 1; i <= a.length; i++) { let p = d[0]; d[0] = i; for (let j = 1; j <= b.length; j++) { const q = d[j]; d[j] = Math.min(d[j] + 1, d[j - 1] + 1, p + (a[i - 1] === b[j - 1] ? 0 : 1)); p = q; } } return d[b.length]; };
let n = 0, flagged = 0, sent = 0;
for (const f of fs.readdirSync(path.join(ROOT, 'clips/src')).filter((x) => new RegExp('^b\\d.*\\.' + lang + '\\.json$').test(x)).sort()) {
  const spec = JSON.parse(fs.readFileSync(path.join(ROOT, 'clips/src', f), 'utf8'));
  for (let i = 0; i < spec.lines.length; i++) {
    const take = path.join(ROOT, 'clips/src/takes', spec.id + '.' + lang + '.' + i + '.mp3'), text = (spec.lines[i].say || spec.lines[i].text).replace(/\{[a-z0-9]+\}/g, ''), hf = take + '.heard.json';
    let h = fs.existsSync(hf) ? JSON.parse(fs.readFileSync(hf, 'utf8')) : null;
    if (!h || h.for !== text) {
      const form = new FormData(); form.append('model_id', 'scribe_v1'); form.append('file', new Blob([fs.readFileSync(take)], { type: 'audio/mpeg' }), path.basename(take));
      const r = await fetch('https://api.elevenlabs.io/v1/speech-to-text', { method: 'POST', headers: { 'xi-api-key': key }, body: form }), t = await r.text();
      if (!r.ok) { console.log('ERROR ' + path.basename(take) + ' ' + r.status + ' ' + t.slice(0, 200).split(key).join('<key>')); continue; }
      const j = JSON.parse(t); h = { for: text, lang: j.language_code, p: +(+j.language_probability || 0).toFixed(2), text: j.text }; fs.writeFileSync(hf, JSON.stringify(h)); sent++;
    }
    n++;
    const a = norm(text), b = norm(h.text), sim = 1 - lev(a, b) / Math.max(a.length, b.length, 1), okLang = [].concat(ISO3[lang]).includes(h.lang), letters = /(^|[^A-Za-z])[FRULDBT](?![A-Za-z])/.test(text);
    const why = [!okLang ? 'heard as ' + h.lang : '', sim < 0.7 ? 'differs (' + sim.toFixed(2) + ')' : ''].filter(Boolean).join(', ');
    if (why) flagged++;
    if (why || letters) console.log((why ? 'CHECK [' + why + '] ' : 'letters ') + spec.id + ' ' + i + '\n   line:  ' + text + '\n   heard: ' + h.text);
  }
}
console.log(lang + ': ' + n + ' takes, ' + flagged + ' to check, ' + sent + ' newly listened to');
