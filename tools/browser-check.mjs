// Opens the site in a real browser without a window (the Edge or Chrome already on this computer) and checks it:
// no script errors, no missing files, the app starts, and a few screens open. Also measures load times and bytes.
// Plain Node 22 (built-in WebSocket), nothing to install.
//   node tools/browser-check.mjs                    the whole check, site at the root and under /twisttutor/
//   node tools/browser-check.mjs --dir dist         check the generated pages instead of the repo
//   node tools/browser-check.mjs --shots <folder>   also save screenshots there
//   node tools/browser-check.mjs --only <text>      only the checks whose name contains <text>
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const arg = (n, d) => { const i = process.argv.indexOf('--' + n); return i > 0 ? process.argv[i + 1] : d; };
const DIR = arg('dir', '.'), SHOTS = arg('shots', ''), ONLY = arg('only', '');
const BROWSERS = ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', '/usr/bin/google-chrome', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'];
const BROWSER = arg('browser', BROWSERS.find((b) => fs.existsSync(b)));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// ---- the two test servers: the site at the root and in a folder ----
const servers = [];
function serve(port, base) {
  const p = spawn(process.execPath, [path.join(ROOT, 'tools/serve.mjs'), '--port', String(port), '--base', base, '--dir', DIR], { stdio: 'ignore' });
  servers.push(p);
}
// ---- the browser, driven through its DevTools protocol ----
let ws, nextId = 1;
const waiting = new Map(), handlers = [];
function send(method, params = {}, sessionId) {
  const id = nextId++;
  ws.send(JSON.stringify({ id, method, params, sessionId }));
  return new Promise((ok, bad) => waiting.set(id, { ok, bad, method }));
}
async function startBrowser() {
  const prof = fs.mkdtempSync(path.join(os.tmpdir(), 'tt-check-'));
  const b = spawn(BROWSER, ['--headless=new', '--remote-debugging-port=9333', '--user-data-dir=' + prof, '--no-first-run', '--no-default-browser-check', '--disable-extensions', '--disable-background-networking', '--disable-sync', 'about:blank'], { stdio: 'ignore' });
  servers.push(b);
  let info = null;
  for (let i = 0; i < 50 && !info; i++) { await sleep(200); try { info = await (await fetch('http://127.0.0.1:9333/json/version')).json(); } catch (e) { /* not yet */ } }
  if (!info) throw new Error('the browser did not start: ' + BROWSER);
  ws = new WebSocket(info.webSocketDebuggerUrl);
  await new Promise((ok) => ws.addEventListener('open', ok));
  ws.addEventListener('message', (ev) => {
    const m = JSON.parse(ev.data);
    if (m.id && waiting.has(m.id)) { const w = waiting.get(m.id); waiting.delete(m.id); if (m.error) w.bad(new Error(w.method + ': ' + m.error.message)); else w.ok(m.result); }
    else if (m.method) handlers.forEach((h) => h(m));
  });
}

const PHONE = { width: 390, height: 844, deviceScaleFactor: 3, mobile: true };
const DESK = { width: 1366, height: 860, deviceScaleFactor: 1, mobile: false };

// Opens one address in a fresh tab and runs its steps. Returns problems found and measurements.
async function visit(c) {
  const { targetId } = await send('Target.createTarget', { url: 'about:blank', newWindow: false });
  const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
  const S = (m, p) => send(m, p, sessionId);
  const problems = [], requests = new Map();
  const h = (m) => {
    if (m.sessionId !== sessionId) return;
    if (m.method === 'Runtime.exceptionThrown') problems.push('script error: ' + (m.params.exceptionDetails.exception ? m.params.exceptionDetails.exception.description : m.params.exceptionDetails.text).split('\n').slice(0, 2).join(' '));
    if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') problems.push('console error: ' + m.params.args.map((a) => a.value || a.description || '').join(' '));
    if (m.method === 'Network.responseReceived') { const r = m.params.response; requests.set(m.params.requestId, { url: r.url, status: r.status, type: m.params.type, bytes: 0, fromSW: r.fromServiceWorker }); if (r.status >= 400 && !c.allow404) problems.push('missing file (' + r.status + '): ' + r.url); }
    if (m.method === 'Network.loadingFinished' && requests.has(m.params.requestId)) requests.get(m.params.requestId).bytes = m.params.encodedDataLength;
    if (m.method === 'Network.loadingFailed' && !/ERR_ABORTED/.test(m.params.errorText)) problems.push('failed: ' + m.params.errorText);
  };
  handlers.push(h);
  await S('Runtime.enable'); await S('Network.enable'); await S('Page.enable');
  await S('Network.setCacheDisabled', { cacheDisabled: true });
  await S('Network.setBypassServiceWorker', { bypass: !c.useSW }); // measure what really comes over the network
  await S('Emulation.setDeviceMetricsOverride', c.phone ? PHONE : DESK);
  if (c.phone) await S('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
  if (c.slow) await S('Network.emulateNetworkConditions', { offline: false, latency: 150, downloadThroughput: 1.6e6 / 8, uploadThroughput: 750e3 / 8 }); // "slow 4G"
  if (c.slow) await S('Emulation.setCPUThrottlingRate', { rate: 4 });
  const pre = 'try{localStorage.clear();' + Object.entries(c.storage || {}).map(([k, v]) => 'localStorage.setItem(' + JSON.stringify(k) + ',' + JSON.stringify(v) + ');').join('') + '}catch(e){}'
    + 'window.__cls=0;try{new PerformanceObserver(function(l){l.getEntries().forEach(function(e){if(!e.hadRecentInput){window.__cls+=e.value;(window.__shifts=window.__shifts||[]).push(Math.round(e.value*1000)/1000+" @"+Math.round(e.startTime)+"ms "+(e.sources||[]).slice(0,3).map(function(s){var n=s.node;return (n?(n.id?"#"+n.id:n.className?"."+String(n.className).split(" ")[0]:n.nodeName):"?")+" "+Math.round(s.previousRect.y)+"→"+Math.round(s.currentRect.y)+" h"+Math.round(s.previousRect.height)+"→"+Math.round(s.currentRect.height)}).join(", "));}});}).observe({type:"layout-shift",buffered:true});}catch(e){}';
  const once = await S('Page.addScriptToEvaluateOnNewDocument', { source: 'if(!sessionStorage.getItem("ttc")){sessionStorage.setItem("ttc","1");' + pre + '}' });
  const t0 = Date.now();
  await S('Page.navigate', { url: c.url });
  const ev = async (expr) => { const r = await S('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception ? r.exceptionDetails.exception.description : r.exceptionDetails.text); return r.result.value; };
  const until = async (expr, ms = 20000) => { const end = Date.now() + ms; while (Date.now() < end) { try { if (await ev(expr)) return true; } catch (e) { /* page still loading */ } await sleep(100); } return false; };
  const ready = await until(c.ready || "document.documentElement.classList.contains('tt-ready')", c.slow ? 60000 : 20000);
  if (!ready) problems.push('did not get ready: ' + (c.ready || 'tt-ready'));
  const tReady = Date.now() - t0;
  await sleep(400);
  const perf = await ev("(function(){var p=performance.getEntriesByType('paint').find(function(e){return e.name==='first-contentful-paint'});var l=0;try{l=performance.getEntriesByType('largest-contentful-paint').pop().startTime}catch(e){}return {fcp:p?Math.round(p.startTime):null,cls:Math.round(window.__cls*1000)/1000}})()").catch(() => ({}));
  const info = { name: c.name, ready: tReady, fcp: perf.fcp, cls: perf.cls };
  if (perf.cls > 0.05) { const sh = await ev('window.__shifts || []').catch(() => []); sh.slice(0, 6).forEach((x) => problems.push('layout shift ' + x)); }
  for (const st of c.steps || []) {
    try { if (st.do) await ev(st.do); if (st.wait && !(await until(st.wait, st.ms || 15000))) problems.push('step "' + st.name + '": not reached'); else if (st.check) { const v = await ev(st.check); if (v !== true) problems.push('step "' + st.name + '": ' + JSON.stringify(v)); } }
    catch (e) { problems.push('step "' + st.name + '": ' + e.message.split('\n')[0]); }
  }
  await sleep(300);
  const scripts = [...requests.values()].filter((r) => r.type === 'Script');
  info.scripts = scripts.length; info.scriptKB = Math.round(scripts.reduce((a, r) => a + r.bytes, 0) / 1024);
  info.allKB = Math.round([...requests.values()].reduce((a, r) => a + r.bytes, 0) / 1024);
  if (SHOTS) { fs.mkdirSync(SHOTS, { recursive: true }); const shot = await S('Page.captureScreenshot', { format: 'png' }); fs.writeFileSync(path.join(SHOTS, c.name.replace(/[^a-z0-9]+/gi, '_') + '.png'), Buffer.from(shot.data, 'base64')); }
  handlers.splice(handlers.indexOf(h), 1);
  await send('Target.closeTarget', { targetId });
  return { info, problems };
}

// ---- what is checked ----
const appUp = "document.readyState !== 'loading' && (document.documentElement.classList.contains('tt-ready') || !document.querySelector('script[src$=\"tt-load.js\"]')) && document.querySelector('#page, #cases') && document.body.innerText.length > 200";
function cases(origin, base) {
  const u = (p) => origin + base + p;
  const list = [];
  for (const phone of [false, true]) for (const lang of ['en', 'de']) {
    const dev = phone ? 'phone' : 'desktop', st = { 'tt-lang': lang };
    list.push({ name: `${base} ${dev} ${lang} home`, url: u(''), phone, storage: st, ready: appUp,
      steps: [{ name: 'language', check: lang === 'de' ? "document.documentElement.lang === 'de' && /Zauberwürfel|Würfel|Lernen/.test(document.body.innerText) || document.body.innerText.slice(0,300)" : "document.documentElement.lang === 'en' || document.documentElement.lang" }] });
    list.push({ name: `${base} ${dev} ${lang} PLL set (old # link)`, url: u('#set=PLL'), phone, storage: st, ready: appUp,
      steps: [{ name: 'PLL open', wait: "/PLL/.test(document.body.innerText) && document.querySelectorAll('#cases *').length > 20" }] });
    list.push({ name: `${base} ${dev} ${lang} beginner course (old # link)`, url: u('#course=Beginner'), phone, storage: st, ready: appUp,
      steps: [{ name: 'course open', wait: "document.querySelectorAll('#cases h2').length > 3" }] });
    list.push({ name: `${base} ${dev} ${lang} buying guide (old # link)`, url: u('#gear=cat:3x3'), phone, storage: st, ready: appUp,
      steps: [{ name: 'guide loaded', wait: "window.GEAR && document.querySelector('.gear') && !document.querySelector('.gearwait') && /3x3/.test(document.body.innerText)" },
        { name: 'guide translated', check: lang === 'de' ? "!!window.TT_LANG_GEAR && Object.keys(window.TT_LANG_GEAR).length > 100" : 'true' },
        { name: 'address kept', check: "location.hash === '#gear=cat:3x3' || location.hash" }] });
  }
  list.push({ name: `${base} desktop en solve 4x4 (loads solvers)`, url: u(''), storage: {}, ready: appUp,
    steps: [{ name: 'open solve', do: 'window.__tt.selectSet(window.__tt.FULL), true', wait: "[...document.querySelectorAll('#train button')].some((b) => b.textContent === '4x4')" },
      { name: 'choose 4x4', do: "[...document.querySelectorAll('#train button')].find((b) => b.textContent === '4x4').click(), true", wait: "!!window.Solver4 && window.__tt.X.size === 4" }] });
  list.push({ name: `${base} desktop en search finds a product`, url: u(''), storage: { 'tt-lang': 'en' }, ready: appUp,
    steps: [{ name: 'search', do: 'window.__tt.openSearch(), true', wait: "!!window.GEAR" }] });
  list.push({ name: `${base} desktop en print sheet`, url: u('print.html?set=PLL'), storage: {}, ready: "document.documentElement.getAttribute('data-ready') === '1'" });
  list.push({ name: `${base} phone vi home slow 4G`, url: u(''), phone: true, slow: true, storage: { 'tt-lang': 'vi' }, ready: appUp });
  list.push({ name: `${base} phone en home slow 4G`, url: u(''), phone: true, slow: true, storage: { 'tt-lang': 'en' }, ready: appUp });
  return list;
}

(async () => {
  serve(8181, '/'); serve(8182, '/twisttutor/');
  await startBrowser();
  await sleep(300);
  let bad = 0;
  const all = cases('http://localhost:8181', '/').concat(cases('http://localhost:8182', '/twisttutor/')).filter((c) => !ONLY || c.name.includes(ONLY));
  for (const c of all) {
    let r;
    try { r = await visit(c); } catch (e) { r = { info: { name: c.name }, problems: ['check failed: ' + e.message] }; }
    const i = r.info;
    console.log((r.problems.length ? 'PROBLEM ' : 'ok      ') + i.name + ` · ready ${i.ready} ms · first paint ${i.fcp} ms · layout shift ${i.cls} · ${i.scripts} scripts ${i.scriptKB} KB · all ${i.allKB} KB`);
    for (const p of r.problems) console.log('        - ' + p);
    bad += r.problems.length;
  }
  console.log(bad ? bad + ' problems' : '0 problems');
  try { await send('Browser.close'); } catch (e) { /* closed */ }
  servers.forEach((p) => { try { p.kill(); } catch (e) { /* gone */ } });
  process.exit(bad ? 1 : 0);
})();
