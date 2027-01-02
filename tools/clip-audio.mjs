// Makes the voice file and the timing list of a step clip (clip.js plays them together with the scene on the 3D cube).
//   node tools/clip-audio.mjs clips/src/b3-find.en.json            the stand-in voice (the Windows computer voice, nothing to install)
//   node tools/clip-audio.mjs clips/src/b3-find.en.json --take <file.mp3> --voice <name>
//                                   a real voice: one take of all lines from tools/clip-voice.mjs (with <file.mp3>.json, the time of
//                                   every character). The take is cut into its lines and the silences are put between them.
// In:  clips/src/<id>.<lang>.json   the lines the voice says; {name} in front of a word marks where a cue of the scene starts;
//                                   after = silence after the line in seconds (room for the scene's highlights)
// Out: clips/<id>.<lang>.mp3        all lines in one file, with the silences
//      clips/<id>.<lang>.json       the timing list: when each line starts and ends, and the time of every cue
// The real voice (ElevenLabs) goes in here later: its answer already carries the start time of every character, so the same
// timing list comes out. Its key is read from a file outside the project and never written anywhere.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const specFile = process.argv[2];
if (!specFile) { console.error('usage: node tools/clip-audio.mjs clips/src/<id>.<lang>.json'); process.exit(1); }
const spec = JSON.parse(fs.readFileSync(path.resolve(ROOT, specFile), 'utf8'));
const argv = (n) => { const i = process.argv.indexOf('--' + n); return i > 0 ? process.argv[i + 1] : ''; };
const TAKE = argv('take'), VOICE = argv('voice');
const LEAD = 0.5, RATE = TAKE ? 44100 : 22050;
const CULTURE = { en: 'en-US', de: 'de-DE', zh: 'zh-CN' }[spec.lang] || 'en-US';
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'tt-clip-'));
const FFMPEG = process.env.FFMPEG || 'ffmpeg';

function wavData(file) { // the samples of a 16 bit mono WAV file
  const b = fs.readFileSync(file);
  let at = 12;
  while (at < b.length - 8) { const id = b.toString('latin1', at, at + 4), len = b.readUInt32LE(at + 4); if (id === 'data') return b.subarray(at + 8, Math.min(b.length, at + 8 + len)); at += 8 + len + (len % 2); }
  throw new Error('no sound data in ' + file);
}
function trimEnd(pcm) { // cut the silence the voice leaves at the end of a line
  let n = pcm.length / 2;
  while (n > 0 && Math.abs(pcm.readInt16LE((n - 1) * 2)) < 180) n--;
  return pcm.subarray(0, Math.min(pcm.length, (n + Math.round(RATE * 0.08)) * 2));
}
const silence = (sec) => Buffer.alloc(Math.round(sec * RATE) * 2);

const parts = [silence(LEAD)], lines = [], cues = {};
let t = LEAD, voice = '';
try {
  let take = null, al = null, cursor = 0;
  if (TAKE) { // the whole take as plain samples, and the time of every character
    const w = path.join(tmp, 'take.wav');
    const r = spawnSync(FFMPEG, ['-y', '-loglevel', 'error', '-i', path.resolve(ROOT, TAKE), '-ac', '1', '-ar', String(RATE), '-c:a', 'pcm_s16le', w], { encoding: 'utf8' });
    if (r.status !== 0) throw new Error('ffmpeg failed: ' + r.stderr);
    take = wavData(w); al = JSON.parse(fs.readFileSync(path.resolve(ROOT, TAKE) + '.json', 'utf8'));
  }
  spec.lines.forEach((ln, i) => {
    // take the {name} marks out of the text and remember the character each one stands in front of
    const marks = []; let text = '';
    for (const piece of ln.text.split(/(\{[a-z0-9]+\})/)) { const m = /^\{([a-z0-9]+)\}$/.exec(piece); if (m) marks.push([m[1], text.length]); else text += piece; }
    if (TAKE) {
      const all = al.characters.join(''), c0 = all.indexOf(text, cursor);
      if (c0 < 0) throw new Error('line ' + (i + 1) + ' is not in the take');
      const c1 = c0 + text.length - 1; cursor = c1 + 1;
      const from = Math.max(0, al.character_start_times_seconds[c0] - 0.04), to = al.character_end_times_seconds[c1] + 0.1;
      const pcm = take.subarray(Math.round(from * RATE) * 2, Math.min(take.length, Math.round(to * RATE) * 2)), len = pcm.length / 2 / RATE;
      for (const [name, ch] of marks) cues[name] = +(t + al.character_start_times_seconds[c0 + ch] - from).toFixed(3);
      const words = []; // [first character, time]: the captions light up the word that is being said
      for (const m of text.matchAll(/\S+/g)) words.push([m.index, +(t + al.character_start_times_seconds[c0 + m.index] - from).toFixed(3)]);
      lines.push({ text, t0: +t.toFixed(3), t1: +(t + len).toFixed(3), words });
      parts.push(pcm, silence(ln.after || 0.4));
      t += len + (ln.after || 0.4);
      voice = VOICE || 'ElevenLabs';
      return;
    }
    const wav = path.join(tmp, 'line' + i + '.wav');
    const r = spawnSync('powershell', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', path.join(ROOT, 'tools', 'clip-standin.ps1'), '-Text', text, '-Out', wav, '-Culture', CULTURE], { encoding: 'utf8' });
    if (r.status !== 0) throw new Error('the stand-in voice failed: ' + r.stderr);
    const info = JSON.parse(r.stdout.trim().split('\n').pop());
    voice = info.voice;
    const pcm = trimEnd(wavData(wav)), len = pcm.length / 2 / RATE;
    for (const [name, ch] of marks) { const w = info.words.find((x) => x[0] >= ch) || info.words[info.words.length - 1]; cues[name] = +(t + w[1] * 16000 / RATE).toFixed(3); } // the Windows voice counts its word times at 16000 samples a second, whatever the file has (checked against the sound itself)
    lines.push({ text, t0: +t.toFixed(3), t1: +(t + len).toFixed(3), words: info.words.map((w) => [w[0], +(t + w[1] * 16000 / RATE).toFixed(3)]) });
    parts.push(pcm, silence(ln.after || 0.4));
    t += len + (ln.after || 0.4);
  });
  const all = Buffer.concat(parts), head = Buffer.alloc(44);
  head.write('RIFF', 0); head.writeUInt32LE(36 + all.length, 4); head.write('WAVEfmt ', 8); head.writeUInt32LE(16, 16); head.writeUInt16LE(1, 20); head.writeUInt16LE(1, 22);
  head.writeUInt32LE(RATE, 24); head.writeUInt32LE(RATE * 2, 28); head.writeUInt16LE(2, 32); head.writeUInt16LE(16, 34); head.write('data', 36); head.writeUInt32LE(all.length, 40);
  const wavAll = path.join(tmp, 'all.wav'), base = spec.id + '.' + spec.lang, out = path.join(ROOT, 'clips', base + '.mp3');
  fs.writeFileSync(wavAll, Buffer.concat([head, all]));
  const f = spawnSync(FFMPEG, ['-y', '-loglevel', 'error', '-i', wavAll, '-ac', '1', '-ar', String(RATE), '-b:a', TAKE ? '64k' : '48k', out], { encoding: 'utf8' });
  if (f.status !== 0) throw new Error('ffmpeg failed: ' + (f.stderr || f.error));
  spawnSync(FFMPEG, ['-y', '-loglevel', 'error', '-i', wavAll, '-ac', '1', '-ar', '22050', '-c:a', 'pcm_s16le', '-bitexact', '-f', 'wav', path.join(ROOT, 'clips', 'src', base + '.wav.tmp')]); // the plain sound, for the screen recording tool (not part of the site)
  const timing = { id: spec.id, lang: spec.lang, standIn: !TAKE, voice, audio: base + '.mp3', length: +t.toFixed(3), lines, cues };
  fs.writeFileSync(path.join(ROOT, 'clips', base + '.json'), JSON.stringify(timing, null, 1) + '\n');
  console.log(JSON.stringify(timing));
  console.log(out + ' ' + fs.statSync(out).size + ' bytes');
} finally { fs.rmSync(tmp, { recursive: true, force: true }); }
