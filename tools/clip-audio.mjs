// Makes the voice file and the timing list of a step clip (clip.js plays them together with the scene on the 3D cube).
//   node tools/clip-audio.mjs clips/src/b3-find.en.json            the stand-in voice (the Windows computer voice, nothing to install)
//   node tools/clip-audio.mjs clips/src/b3-find.en.json --take <file.mp3> --voice <name>
//                                   a real voice: ONE RECORDING PER LINE from tools/clip-voice.mjs; write %d in the name where the
//                                   number of the line stands (clips/src/takes/b3-find.en.%d.mp3, with <file>.json, the time of every
//                                   character). A recording is never cut: each line is used whole, with plain silence between the lines.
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
  const lineTake = (i) => { // the recording of one line as plain samples, and the time of every character
    const file = path.resolve(ROOT, TAKE.replace('%d', String(i))), w = path.join(tmp, 'take' + i + '.wav');
    const r = spawnSync(FFMPEG, ['-y', '-loglevel', 'error', '-i', file, '-ac', '1', '-ar', String(RATE), '-c:a', 'pcm_s16le', w], { encoding: 'utf8' });
    if (r.status !== 0) throw new Error('ffmpeg failed: ' + r.stderr);
    const pcm = Buffer.from(wavData(w)), n = pcm.length / 2, fin = Math.round(RATE * 0.004), fout = Math.round(RATE * 0.03);
    for (let k = 0; k < fin; k++) pcm.writeInt16LE(Math.round(pcm.readInt16LE(k * 2) * k / fin), k * 2); // soft start and end, so no tick is heard
    for (let k = 0; k < fout; k++) { const at = (n - 1 - k) * 2; pcm.writeInt16LE(Math.round(pcm.readInt16LE(at) * k / fout), at); }
    return { pcm, al: JSON.parse(fs.readFileSync(file + '.json', 'utf8')) };
  };
  // the words of a line, as [{ index }]; Chinese and Japanese write no spaces, there the computer's word finder cuts the line
  const NOSPACE = ['zh', 'ja'].includes(spec.lang), seg = NOSPACE ? new Intl.Segmenter(spec.lang, { granularity: 'word' }) : null;
  const wordsOf = (s) => (NOSPACE ? [...seg.segment(s)].filter((x) => x.isWordLike).map((x) => ({ index: x.index })) : [...s.matchAll(/\S+/g)]);
  spec.lines.forEach((ln, i) => {
    // take the {name} marks out of the text and remember the character each one stands in front of
    // say: what the voice says (letters and signs written as words); text: the caption. Without say both are the text.
    const caption = ln.text.replace(/\{[a-z0-9]+\}/g, '');
    const marks = []; let text = '';
    for (const piece of (ln.say || ln.text).split(/(\{[a-z0-9]+\})/)) { const m = /^\{([a-z0-9]+)\}$/.exec(piece); if (m) marks.push([m[1], text.length]); else text += piece; }
    if (TAKE) {
      const { pcm, al } = lineTake(i), len = pcm.length / 2 / RATE, c0 = 0, from = 0;
      if (al.characters.join('') !== text) throw new Error('recording ' + i + ' does not say this line: ' + al.characters.join(''));
      for (const [name, ch] of marks) cues[name] = +(t + al.character_start_times_seconds[ch]).toFixed(3);
      const words = []; // [first character, time]: the captions light up the word that is being said
      const said = wordsOf(text).map((m) => al.character_start_times_seconds[m.index]), cw = wordsOf(caption);
      cw.forEach((m, j) => words.push([m.index, +(t + said[cw.length > 1 ? Math.round(j * (said.length - 1) / (cw.length - 1)) : 0]).toFixed(3)])); // caption word -> the word said at the same place in the line
      lines.push({ text: caption, t0: +t.toFixed(3), t1: +(t + len).toFixed(3), words });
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
  const timing = { id: spec.id, lang: spec.lang, ...(['zh', 'ja'].includes(spec.lang) ? { nospace: true } : {}), standIn: !TAKE, voice, audio: base + '.mp3', length: +t.toFixed(3), lines, cues };
  fs.writeFileSync(path.join(ROOT, 'clips', base + '.json'), JSON.stringify(timing, null, 1) + '\n');
  console.log(JSON.stringify(timing));
  console.log(out + ' ' + fs.statSync(out).size + ' bytes');
} finally { fs.rmSync(tmp, { recursive: true, force: true }); }
