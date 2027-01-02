// Writes down what a sound file says (ElevenLabs speech-to-text), so a recording can be checked without ears:
// is the text there, in the right language, with letters and words heard as written. The key is read like in clip-voice.mjs.
//   node tools/clip-listen.mjs <file.mp3> [more files]      prints: file | language heard | text heard
import fs from 'node:fs'; import path from 'node:path';
const KEYFILE = process.env.TT_ELEVEN_KEY || 'C:/TwistMentor/voice-secrets/elevenlabs-key.txt';
const key = fs.readFileSync(KEYFILE, 'utf8').replace(/^\uFEFF/, '').trim().split(/\s+/).pop();
for (const f of process.argv.slice(2)) {
  const form = new FormData(); form.append('model_id', process.env.TT_STT_MODEL || 'scribe_v1'); form.append('file', new Blob([fs.readFileSync(f)], { type: 'audio/mpeg' }), path.basename(f));
  if (process.env.TT_LANG_CODE) form.append('language_code', process.env.TT_LANG_CODE);
  const r = await fetch('https://api.elevenlabs.io/v1/speech-to-text', { method: 'POST', headers: { 'xi-api-key': key }, body: form }), t = await r.text();
  if (!r.ok) { console.log(path.basename(f) + ' | ERROR ' + r.status + ' ' + t.slice(0, 300).split(key).join('<key>')); continue; }
  const j = JSON.parse(t); console.log(path.basename(f) + ' | ' + j.language_code + ' ' + (j.language_probability || '') + ' | ' + j.text);
}
