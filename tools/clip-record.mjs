// Records a step clip as a video file (MP4 with sound), to show it to someone without opening the site.
//   node tools/clip-record.mjs --out <file.mp4> [--port 8095] [--page 3x3/beginner/3-middle-layer/] [--w 400 --h 720] [--theme light]
// It opens the page in a browser without a window, opens the clip, and takes one picture of every moment (30 a second).
// The sound is put together here from the voice file and the small sounds (the same notes as clip.js plays), then ffmpeg joins both.
// Needs: the test server running (node tools/serve.mjs --port 8095), ffmpeg, and clips/src/<id>.<lang>.wav.tmp from tools/clip-audio.mjs.
import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const arg = (n, d) => { const i = process.argv.indexOf('--' + n); return i > 0 ? process.argv[i + 1] : d; };
const OUT = path.resolve(arg('out', 'clip.mp4')), PORT = arg('port', '8095'), PAGE = arg('page', '3x3/beginner/3-middle-layer/'), W = +arg('w', 400), H = +arg('h', 720), THEME = arg('theme', 'light');
const NTH = +arg('nth', 0); // which play button of the page (0 = the first)
const FPS = 30, INTRO = 1.6, OUTRO = 1.2, RATE = 22050;
const BROWSER = ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find((b) => fs.existsSync(b));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const prof = fs.mkdtempSync(path.join(os.tmpdir(), 'tt-cliprec-')), work = fs.mkdtempSync(path.join(os.tmpdir(), 'tt-clipframes-'));
const b = spawn(BROWSER, ['--headless=new', '--remote-debugging-port=9377', '--user-data-dir=' + prof, '--no-first-run', '--no-default-browser-check', '--disable-extensions', '--hide-scrollbars', '--autoplay-policy=no-user-gesture-required', '--mute-audio', 'about:blank'], { stdio: 'ignore' });
process.on('exit', () => { // stop the browser and delete its temporary folders, also after an error
  spawnSync('taskkill', ['/PID', String(b.pid), '/T', '/F'], { stdio: 'ignore' });
  for (const d of [prof, work]) try { fs.rmSync(d, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 }); } catch (e) { console.error('could not delete ' + d); }
});
process.once('SIGINT', () => process.exit(130));
let list = null;
for (let i = 0; i < 50 && !list; i++) { await sleep(200); try { list = await (await fetch('http://127.0.0.1:9377/json/list')).json(); } catch (e) { /* not yet */ } }
const ws = new WebSocket(list.find((t) => t.type === 'page').webSocketDebuggerUrl);
await new Promise((ok) => ws.addEventListener('open', ok));
let id = 1; const wait = new Map();
ws.addEventListener('message', (ev) => { const m = JSON.parse(ev.data); if (m.id && wait.has(m.id)) { const w = wait.get(m.id); wait.delete(m.id); if (m.error) w.bad(new Error(m.error.message)); else w.ok(m.result); } });
const send = (method, params = {}) => new Promise((ok, bad) => { wait.set(id, { ok, bad }); ws.send(JSON.stringify({ id: id++, method, params })); });
const js = async (expression) => { const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception ? r.exceptionDetails.exception.description : r.exceptionDetails.text); return r.result.value; };
await send('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: 2, mobile: W < 600 });
await send('Page.enable');
const url = 'http://localhost:' + PORT + '/' + PAGE;
await send('Page.navigate', { url });
await sleep(1500);
await js(`localStorage.setItem('tt-theme', ${JSON.stringify(THEME)}); localStorage.setItem('tt-clip-look', ${JSON.stringify(arg('look', ''))}); 1`);
await send('Page.navigate', { url });
for (let i = 0; i < 60; i++) { await sleep(250); if (await js(`!!document.querySelectorAll('.clipbtn')[${NTH}]`)) break; }
await sleep(1200);
await js(`document.querySelectorAll('.clipbtn')[${NTH}].scrollIntoView({ block: 'center' }); 1`);
await sleep(600);
let n = 0;
const shot = async () => { const r = await send('Page.captureScreenshot', { format: 'jpeg', quality: 92 }); fs.writeFileSync(path.join(work, String(n++).padStart(5, '0') + '.jpg'), Buffer.from(r.data, 'base64')); };
const hold = async (sec) => { await shot(); const first = path.join(work, String(n - 1).padStart(5, '0') + '.jpg'); for (let i = 1; i < Math.round(sec * FPS); i++) fs.copyFileSync(first, path.join(work, String(n++).padStart(5, '0') + '.jpg')); };
await hold(INTRO); // the step page with the play button
await js(`document.querySelectorAll('.clipbtn')[${NTH}].click(); 1`);
for (let i = 0; i < 60; i++) { await sleep(250); if (await js(`!!(window.TTClip && TTClip.current() && TTClip.current().debug.length())`)) break; }
const info = await js(`(() => { const d = TTClip.current().debug; d.seek(0.001); return { length: d.length(), sounds: d.state.scene.sounds, id: d.state.T.id, lang: d.state.T.lang }; })()`);
const sounds = {}; for (const s of info.sounds) if (!sounds[s.name]) sounds[s.name] = await js(`Array.from(TTClip.render(${JSON.stringify(s.name)}, ${RATE}))`);
const FROM = +arg('from', 0), TO = Math.min(info.length, +arg('to', 0) || info.length); // --from 5 --to 12: only that part of the clip
const first = Math.round(FROM * FPS), frames = Math.round(TO * FPS);
for (let i = first; i <= frames; i++) { await js(`TTClip.current().debug.seek(${Math.max(0.001, i / FPS)}); new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(() => ok(1))))`); /* waits until the browser has really drawn this moment */ await shot(); if (i % 100 === 0) console.log('picture ' + i + ' of ' + frames); }
await hold(OUTRO);
// the sound: silence, the voice, and the small sounds at their times
const wav = fs.readFileSync(path.join(ROOT, 'clips', 'src', info.id + '.' + info.lang + '.wav.tmp')), voice = wav.subarray(44);
const total = Math.round((INTRO + (TO - FROM) + OUTRO + 1 / FPS) * RATE), mix = new Float32Array(total), off = Math.round(INTRO * RATE), skip = Math.round(FROM * RATE), last = off + Math.round((TO - FROM) * RATE);
for (let i = 0; skip + i < voice.length / 2 && off + i < last; i++) mix[off + i] = voice.readInt16LE((skip + i) * 2) / 32768;
for (const s of info.sounds) { if (s.t < FROM || s.t > TO) continue; const d = sounds[s.name], i0 = off + Math.round((s.t - FROM) * RATE); for (let i = 0; i < d.length && i0 + i < total; i++) mix[i0 + i] += d[i]; }
const pcm = Buffer.alloc(total * 2), head = Buffer.alloc(44);
for (let i = 0; i < total; i++) pcm.writeInt16LE(Math.round(Math.max(-1, Math.min(1, mix[i])) * 32767), i * 2);
head.write('RIFF', 0); head.writeUInt32LE(36 + pcm.length, 4); head.write('WAVEfmt ', 8); head.writeUInt32LE(16, 16); head.writeUInt16LE(1, 20); head.writeUInt16LE(1, 22);
head.writeUInt32LE(RATE, 24); head.writeUInt32LE(RATE * 2, 28); head.writeUInt16LE(2, 32); head.writeUInt16LE(16, 34); head.write('data', 36); head.writeUInt32LE(pcm.length, 40);
fs.writeFileSync(path.join(work, 'sound.wav'), Buffer.concat([head, pcm]));
const f = spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', String(FPS), '-i', path.join(work, '%05d.jpg'), '-i', path.join(work, 'sound.wav'), '-c:v', 'libx264', '-preset', 'medium', '-crf', '21', '-pix_fmt', 'yuv420p', '-vf', 'scale=trunc(iw/2)*2:trunc(ih/2)*2', '-c:a', 'aac', '-b:a', '96k', '-shortest', '-movflags', '+faststart', OUT], { encoding: 'utf8' });
if (f.status !== 0) { console.error('ffmpeg failed: ' + (f.stderr || f.error)); process.exit(1); }
console.log(OUT + ' ' + Math.round(fs.statSync(OUT).size / 1024) + ' KB, ' + n + ' pictures');
process.exit(0);
