// Talks to ElevenLabs for the step clips. The key is read from a file outside the project and is never printed or saved anywhere else.
//   node tools/clip-voice.mjs account                      plan, characters used and left
//   node tools/clip-voice.mjs voices                       the voices this account can use
//   node tools/clip-voice.mjs models                       the models and their languages
//   node tools/clip-voice.mjs say <voiceId> <model> <out.mp3> "<text>"     one sound file, with the time of every character (<out>.json)
import fs from 'node:fs';
const KEYFILE = process.env.TT_ELEVEN_KEY || 'C:/TwistMentor/voice-secrets/elevenlabs-key.txt';
const key = fs.readFileSync(KEYFILE, 'utf8').replace(/^\uFEFF/, '').trim().split(/\s+/).pop();
const API = 'https://api.elevenlabs.io';
const call = async (path, opt = {}) => {
  const r = await fetch(API + path, { ...opt, headers: { 'xi-api-key': key, 'Content-Type': 'application/json', ...(opt.headers || {}) } });
  const text = await r.text();
  if (!r.ok) throw new Error(path + ': ' + r.status + ' ' + text.slice(0, 400).split(key).join('<key>'));
  return JSON.parse(text);
};
const [cmd, ...a] = process.argv.slice(2);
try {
  if (cmd === 'account') { const s = await call('/v1/user/subscription'); console.log(JSON.stringify({ tier: s.tier, used: s.character_count, limit: s.character_limit, status: s.status, next_reset: s.next_character_count_reset_unix })); }
  else if (cmd === 'voices') { const v = await call('/v2/voices?page_size=100'); for (const x of v.voices) console.log([x.voice_id, x.name, x.category, JSON.stringify(x.labels || {}), (x.verified_languages || []).map((l) => l.language).filter((l, i, arr) => arr.indexOf(l) === i).join(',')].join(' | ')); }
  else if (cmd === 'models') { const m = await call('/v1/models'); for (const x of m) console.log([x.model_id, x.name, x.can_do_text_to_speech, (x.languages || []).map((l) => l.language_id).join(',')].join(' | ')); }
  else if (cmd === 'say') {
    const [voice, model, out, text] = a;
    const r = await call('/v1/text-to-speech/' + voice + '/with-timestamps?output_format=mp3_44100_128', { method: 'POST', body: JSON.stringify({ text, model_id: model, ...(process.env.TT_LANG_CODE ? { language_code: process.env.TT_LANG_CODE } : {}) }) });
    fs.writeFileSync(out, Buffer.from(r.audio_base64, 'base64'));
    fs.writeFileSync(out + '.json', JSON.stringify(r.alignment || r.normalized_alignment || null));
    console.log(out + ' ' + fs.statSync(out).size + ' bytes, ' + text.length + ' characters');
  } else if (cmd === 'takes') { // node tools/clip-voice.mjs takes <clips/src/x.json> <voiceId> <model>: one recording per line, only the ones not there yet
    const [specFile, voice, model] = a, spec = JSON.parse(fs.readFileSync(specFile, 'utf8'));
    let used = 0;
    for (let i = 0; i < spec.lines.length; i++) {
      const text = (spec.lines[i].say || spec.lines[i].text).replace(/\{[a-z0-9]+\}/g, ''), out = 'clips/src/takes/' + spec.id + '.' + spec.lang + '.' + i + '.mp3';
      if (fs.existsSync(out) && fs.existsSync(out + '.txt') && fs.readFileSync(out + '.txt', 'utf8') === text) continue;
      const r = await call('/v1/text-to-speech/' + voice + '/with-timestamps?output_format=mp3_44100_128', { method: 'POST', body: JSON.stringify({ text, model_id: model, ...(spec.lang !== 'en' ? { language_code: spec.lang } : {}) }) });
      fs.writeFileSync(out, Buffer.from(r.audio_base64, 'base64')); fs.writeFileSync(out + '.json', JSON.stringify(r.alignment)); fs.writeFileSync(out + '.txt', text);
      used += text.length; console.log(out + ' ' + text.length + ' characters');
    }
    console.log('new characters sent: ' + used);
  } else console.log('account | voices | models | say | takes');
} catch (e) { console.error(String(e.message)); process.exit(1); }
