// Opens the site in a real browser without a window (the Edge or Chrome already on this computer) and checks it:
// no script errors, no missing files, the app starts, and a few screens open. Also measures load times and bytes.
// Plain Node 22 (built-in WebSocket), nothing to install.
//   node tools/browser-check.mjs                    the whole check, site at the root and under /twisttutor/
//   node tools/browser-check.mjs --dir dist         check the generated pages instead of the repo
//   node tools/browser-check.mjs --shots <folder>   also save screenshots there
//   node tools/browser-check.mjs --only <text>      only the checks whose name contains <text>
//   node tools/browser-check.mjs --live <address>   the offline copy on the real site: first visit, second visit, offline
import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as CFG from './site.mjs';
const SITE_PATH = new URL(CFG.SITE.replace(/\/+$/, '') + '/').pathname; // the 404 page is made for this folder

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const arg = (n, d) => { const i = process.argv.indexOf('--' + n); return i > 0 ? process.argv[i + 1] : d; };
const DIR = arg('dir', '.'), SHOTS = arg('shots', ''), ONLY = arg('only', '');
const TIMING = process.argv.includes('--timing');
const LIVE = arg('live', ''); // e.g. https://nemrolt.github.io/twisttutor/ : check the offline copy on the real host (no local servers)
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
  // a run that was force-stopped could not delete its profile: clear those older than a day
  for (const n of fs.readdirSync(os.tmpdir())) if (/^tt-check-\w{6}$/.test(n)) { const old = path.join(os.tmpdir(), n); try { if (Date.now() - fs.statSync(old).mtimeMs > 864e5) fs.rmSync(old, { recursive: true, force: true }); } catch (e) { /* in use */ } }
  const prof = fs.mkdtempSync(path.join(os.tmpdir(), 'tt-check-'));
  const b = spawn(BROWSER, ['--headless=new', '--remote-debugging-port=9333', '--user-data-dir=' + prof, '--no-first-run', '--no-default-browser-check', '--disable-extensions', '--disable-background-networking', '--disable-sync', 'about:blank'], { stdio: 'ignore' });
  servers.push(b);
  // on every exit, also after an error: stop the whole browser, then delete its profile folder (about 10 to 90 MB each)
  process.on('exit', () => {
    if (process.platform === 'win32') spawnSync('taskkill', ['/PID', String(b.pid), '/T', '/F'], { stdio: 'ignore' }); else b.kill();
    try { fs.rmSync(prof, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 }); } catch (e) { console.error('could not delete ' + prof + ': ' + e.message); }
  });
  process.once('SIGINT', () => process.exit(130));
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
  const problems = [], requests = new Map(), reqUrl = {};
  const h = (m) => {
    if (m.sessionId !== sessionId) return;
    if (m.method === 'Runtime.exceptionThrown') problems.push('script error: ' + (m.params.exceptionDetails.exception ? m.params.exceptionDetails.exception.description : m.params.exceptionDetails.text).split('\n').slice(0, 2).join(' '));
    if (m.method === 'Log.entryAdded' && m.params.entry.level === 'error' && !/favicon/.test(m.params.entry.url || '') && !(c.offline && /ERR_INTERNET_DISCONNECTED|net::/.test(m.params.entry.text)) && !(c.expect404 && m.params.entry.url === c.url) && !(c.allow404 && /\/api\/move\?/.test(m.params.entry.url || ''))) problems.push('browser error: ' + m.params.entry.text.slice(0, 220));
    if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') problems.push('console error: ' + m.params.args.map((a) => a.value || a.description || '').join(' '));
    if (m.method === 'Network.responseReceived') { const r = m.params.response; requests.set(m.params.requestId, { url: r.url, status: r.status, type: m.params.type, bytes: 0, fromSW: r.fromServiceWorker }); if (r.status >= 400 && !c.allow404 && !(c.expect404 && r.url === c.url)) problems.push('missing file (' + r.status + '): ' + r.url); }
    if (m.method === 'Network.loadingFinished' && requests.has(m.params.requestId)) requests.get(m.params.requestId).bytes = m.params.encodedDataLength;
    if (m.method === 'Network.requestWillBeSent') reqUrl[m.params.requestId] = m.params.request.url;
    // the Cloudflare Web Analytics beacon (script and /cdn-cgi/rum) is not part of the app: offline it simply fails
    if (m.method === 'Network.loadingFailed' && !/ERR_ABORTED/.test(m.params.errorText) && !/\/cdn-cgi\/|cloudflareinsights\.com/.test(reqUrl[m.params.requestId] || '')) problems.push('failed: ' + m.params.errorText + ' ' + (reqUrl[m.params.requestId] || ''));
  };
  handlers.push(h);
  await S('Runtime.enable'); await S('Network.enable'); await S('Page.enable'); await S('Log.enable');
  await S('Network.setCacheDisabled', { cacheDisabled: true });
  await S('Network.setBypassServiceWorker', { bypass: !c.useSW }); // measure what really comes over the network
  await S('Emulation.setDeviceMetricsOverride', c.metrics || (c.phone ? PHONE : DESK));
  if (c.phone) await S('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
  if (c.locale) { const ua = (await send('Browser.getVersion')).userAgent.replace('HeadlessChrome', 'Chrome'); await S('Emulation.setUserAgentOverride', { userAgent: ua, acceptLanguage: c.locale + ',en;q=0.5' }); }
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
  if (TIMING) info.timing = await ev("(function(){var r=performance.getEntriesByType('resource'),s=r.filter(function(e){return e.initiatorType==='script'}),css=r.filter(function(e){return /\\.css/.test(e.name)}),m=performance.getEntriesByName('tt-ready')[0],n=performance.getEntriesByType('navigation')[0];return 'html '+Math.round(n.responseEnd)+' · domready '+Math.round(n.domContentLoadedEventStart)+' · css '+(css[0]?Math.round(css[0].responseEnd):'-')+' · scripts '+s.length+' first start '+(s[0]?Math.round(s[0].startTime):'-')+' last end '+Math.round(Math.max.apply(null,s.map(function(e){return e.responseEnd}).concat([0])))+' · tt-ready '+(m?Math.round(m.startTime):'-')})()").catch((e) => e.message);
  if (perf.cls > 0.05) { const sh = await ev('window.__shifts || []').catch(() => []); sh.slice(0, 6).forEach((x) => problems.push('layout shift ' + x)); }
  for (const st of c.steps || []) {
    try { if (st.do) await ev(st.do); if (st.wait && !(await until(st.wait, st.ms || 15000))) problems.push('step "' + st.name + '": not reached'); else if (st.check) { const v = await ev(st.check); if (v !== true) problems.push('step "' + st.name + '": ' + JSON.stringify(v)); } }
    catch (e) { problems.push('step "' + st.name + '": ' + e.message.split('\n')[0]); }
  }
  if (c.offline) { // the offline copy: wait until the worker has saved the app, reload under its control, go offline, open a page never opened
    const okSW = await until("navigator.serviceWorker && navigator.serviceWorker.ready.then(function(r){return !!r.active}) && caches.keys().then(function(k){return k.some(function(x){return /^twistmentor-v/.test(x)})})", 30000);
    if (!okSW) problems.push('offline copy not saved');
    await S('Page.reload', {}); await until("!!navigator.serviceWorker.controller && document.documentElement.classList.contains('tt-ready')", 20000);
    await S('Network.setCacheDisabled', { cacheDisabled: false });
    await S('Network.emulateNetworkConditions', { offline: true, latency: 0, downloadThroughput: -1, uploadThroughput: -1 });
    await S('Page.navigate', { url: c.offline });
    if (!(await until(c.offlineReady, 20000))) problems.push('offline page did not open: ' + (await ev('document.body.innerText.slice(0, 160)').catch(() => '?')));
    for (const st of c.offlineSteps || []) { // still offline: parts fetched when first used must come from the offline copy
      try { if (st.do) await ev(st.do); if (st.wait && !(await until(st.wait, st.ms || 15000))) problems.push('offline step "' + st.name + '": not reached'); }
      catch (e) { problems.push('offline step "' + st.name + '": ' + e.message.split('\n')[0]); }
    }
    await S('Network.emulateNetworkConditions', { offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1 });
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
const appUp = "document.readyState !== 'loading' && (document.documentElement.classList.contains('tt-ready') || !document.querySelector('script[src*=\"tt-load.js\"]')) && document.querySelector('#page, #cases') && document.body.innerText.length > 200";
function cases(origin, base) {
  const u = (p) => origin + base + p;
  const list = [];
  for (const phone of [false, true]) for (const lang of ['en', 'de']) {
    const dev = phone ? 'phone' : 'desktop', st = { 'tt-lang': lang };
    list.push({ name: `${base} ${dev} ${lang} home`, url: u(''), phone, storage: st, ready: appUp,
      steps: [{ name: 'language', check: lang === 'de' ? "document.documentElement.lang === 'de' && /Zauberwürfel|Würfel|Lernen/.test(document.body.innerText) || document.body.innerText.slice(0,300)" : "document.documentElement.lang === 'en' || document.documentElement.lang" }] });
    list.push({ name: `${base} ${dev} ${lang} PLL set (old # link)`, url: u('#set=PLL'), phone, storage: st, ready: appUp,
      steps: [{ name: 'PLL open', wait: "/PLL/.test(document.body.innerText) && document.querySelectorAll('#cases *').length > 20" }, { name: 'new address', check: "location.pathname.endsWith('/algs/pll/') || location.href" }] });
    list.push({ name: `${base} ${dev} ${lang} beginner course (old # link)`, url: u('#course=Beginner'), phone, storage: st, ready: appUp,
      steps: [{ name: 'course open', wait: "document.querySelectorAll('#steprail li').length > 3" }] });
    list.push({ name: `${base} ${dev} ${lang} buying guide (old # link)`, url: u('#gear=cat:3x3'), phone, storage: st, ready: appUp,
      steps: [{ name: 'guide loaded', wait: "window.GEAR && document.querySelector('.gear') && !document.querySelector('.gearwait') && /3x3/.test(document.body.innerText)" },
        { name: 'guide translated', check: lang === 'de' ? "!!window.TT_LANG_GEAR && Object.keys(window.TT_LANG_GEAR).length > 100" : 'true' },
        { name: 'new address', check: "location.pathname.endsWith('/buying-guide/3x3/') || location.href" }] });
  }
  // real addresses (pre-made pages, tools/build.mjs)
  const shown = "(function(){var p=document.getElementById('pre');return !!p && p.offsetHeight > 0 && getComputedStyle(document.querySelector('body > main')).display === 'none' || 'pre hidden or app shown';})()";
  // the pre-made text is hidden; its heading stays on screen as the one h1 (#pagehead)
  const hidden = "(function(){var p=document.getElementById('pre'),h=document.querySelectorAll('h1'),v=[].filter.call(h,function(e){return e.offsetHeight>0;});return (!p || p.offsetHeight === 0 || 'pre still shown') === true && v.length === 1 && v[0].id === 'pagehead' && h.length === 1 ? true : 'pre shown or not exactly one h1: ' + v.length + '/' + h.length;})()";
  // the tool screens too: the tool itself, never a block of pre-made text with its links under it. The limits are about 400 characters
  // above what each screen shows today (English); such a block is 600 to 1200 more, with 20 links.
  const TOOL_TEXT = { 'timer/': 1150, 'solver/': 1400, 'trainer/': 4700, 'free-play/': 1450, 'move-practice/': 1950, 'cross-solver/': 1600, 'solve-analysis/': 1300 };
  for (const phone of [false, true]) for (const [path, max] of Object.entries(TOOL_TEXT)) {
    list.push({ name: `${base} ${phone ? 'phone' : 'desktop'} tool screen stays short (${path})`, url: u(path), phone, storage: { 'tt-lang': 'en' }, ready: appUp,
      steps: [{ name: 'tool shown', wait: "!!window.TT_SEO && !document.documentElement.classList.contains('tt-loading')" },
        { name: 'visible text', check: `(function(){var f=document.getElementById('foot');var n=document.body.innerText.length-(f?f.innerText.length:0);return n <= ${max} || 'text ' + n + ' > ${max}';})()` },
        { name: 'no link list', check: "(function(){var n=[].filter.call(document.querySelectorAll('main a[href], #page a[href]'),function(e){return e.offsetHeight>0;}).length;return n <= 6 || n + ' links';})()" }] });
  }
  // "Move my progress": the whole way on one browser (the local server runs the real function with a store in memory)
  if (base === '/') {
    list.push({ name: `${base} desktop en move my progress: code, question, merge`, url: u(''), storage: {"tt-lang":"en","tt-learn":"[\"Step 1 · The white cross\"]","tt-days":"[\"2026-12-01\"]","tt-times":"{\"3x3\":{\"solves\":[{\"ms\":21000,\"p\":0,\"d\":300},{\"ms\":25000,\"p\":0,\"d\":200}],\"old\":null,\"ss\":[]}}"}, ready: appUp,
      steps: [{ name: 'app shown', wait: "!!window.__tt && !document.documentElement.classList.contains('tt-loading')" },
        { name: 'picture and code shown', do: "window.__tt.openMe('settings'), [].slice.call(document.querySelectorAll('.mecard button, .mvwin button')).filter(function(b){return b.textContent===\"Move my progress\"})[0].click(), true", wait: "!!document.querySelector('.mvcode') && document.querySelector('.mvqr').width > 100", ms: 30000 },
        { name: 'code has the agreed form, the warning is there, the link is not on the page as text', check: "(function(){var c=document.querySelector('.mvcode').textContent;window.__code=c;var t=document.querySelector('.mvwin').innerText;return /^[2-9A-HJKMNP-Z]{4}-[2-9A-HJKMNP-Z]{4}$/.test(c) && t.indexOf('Do not post it')>0 && t.indexOf('15 minutes')>0 && document.documentElement.innerHTML.indexOf('twistmentor.com/#mv=')<0 && document.documentElement.innerHTML.indexOf(location.origin+'/#mv=')<0 && location.href.indexOf('mv=')<0 || 'code '+c})()" },
        { name: 'window fits the screen', check: "(function(){var r=document.querySelector('.mvwin').getBoundingClientRect();return r.left>=0 && r.right<=innerWidth && document.documentElement.scrollWidth<=innerWidth+1 || 'window '+Math.round(r.left)+'-'+Math.round(r.right)})()" },
        { name: 'other device: the code is typed', do: "[].slice.call(document.querySelectorAll('.mecard button, .mvwin button')).filter(function(b){return b.textContent===\"Close\"})[0].click(), localStorage.setItem('tt-learn', JSON.stringify(['Other step'])), localStorage.removeItem('tt-times'), [].slice.call(document.querySelectorAll('.mecard button, .mvwin button')).filter(function(b){return b.textContent===\"I have a code\"})[0].click(), document.querySelector('.mvinput').value = ' ' + window.__code.toLowerCase().replace('-', ' ') + ' ', [].slice.call(document.querySelectorAll('.mecard button, .mvwin button')).filter(function(b){return b.textContent===\"Get my progress\"})[0].click(), true", wait: "!!document.querySelector('.mvsum')", ms: 30000 },
        { name: 'the question shows what would come, and nothing is written yet', check: "(function(){var b=[].map.call(document.querySelectorAll('.mvsum b'),function(x){return x.textContent});return b[0]==='1' && b[2]==='2' && b[3]==='1' && localStorage.getItem('tt-learn')===JSON.stringify(['Other step']) && localStorage.getItem('tt-times')===null && document.querySelector('.mvwin h3').textContent.indexOf('?')>0 || 'summary '+b.join(',')})()" },
        { name: 'No writes nothing', do: "[].slice.call(document.querySelectorAll('.mecard button, .mvwin button')).filter(function(b){return b.textContent===\"No\"})[0].click(), true", check: "!document.querySelector('.mvwin') && localStorage.getItem('tt-learn')===JSON.stringify(['Other step']) && localStorage.getItem('tt-times')===null || 'something was written'" },
        { name: 'the code works a second time', do: "[].slice.call(document.querySelectorAll('.mecard button, .mvwin button')).filter(function(b){return b.textContent===\"I have a code\"})[0].click(), document.querySelector('.mvinput').value = window.__code, [].slice.call(document.querySelectorAll('.mecard button, .mvwin button')).filter(function(b){return b.textContent===\"Get my progress\"})[0].click(), true", wait: "!!document.querySelector('.mvsum')", ms: 30000 },
        { name: 'Yes puts both together', do: "[].slice.call(document.querySelectorAll('.mecard button, .mvwin button')).filter(function(b){return b.textContent===\"Yes, bring it\"})[0].click(), true", check: "(function(){var l=JSON.parse(localStorage.getItem('tt-learn')),t=JSON.parse(localStorage.getItem('tt-times'));return l.length===2 && l.indexOf('Other step')>=0 && l.indexOf('Step 1 · The white cross')>=0 && t['3x3'].solves.length===2 && document.querySelector('.mvwin h3').textContent==='Done' || 'merged '+JSON.stringify(l)})()" },
        { name: 'a wrong code is refused', do: "window.__ttMovePauses = [300, 300, 300], window.__tt.openMe('settings'), [].slice.call(document.querySelectorAll('.mvback')).forEach(function(x){x.remove()}), [].slice.call(document.querySelectorAll('.mecard button, .mvwin button')).filter(function(b){return b.textContent===\"I have a code\"})[0].click(), document.querySelector('.mvinput').value = '2222-2222', [].slice.call(document.querySelectorAll('.mecard button, .mvwin button')).filter(function(b){return b.textContent===\"Get my progress\"})[0].click(), true", wait: "/not valid/.test(document.querySelector('.mvwin p.warn').textContent)", ms: 30000 }], allow404: true });
    const hostile = {"tt-learn":"[\"<img src=x onerror=\\\"window.__xss=1\\\">\"]","tt-favs":"[\"<img src=x onerror=\\\"window.__xss=1\\\">\"]","tt-pairs":"{\"AB\":\"<img src=x onerror=\\\"window.__xss=1\\\">\"}","tt-recent":"[[\"<img src=x onerror=\\\"window.__xss=1\\\">\",\"<b>x</b>\"]]","tt-last":"[\"PLL\",\"<img src=x onerror=\\\"window.__xss=1\\\">\"]","tt-duels":"[{\"id\":\"x1\",\"role\":\"got\",\"p\":\"3x3\",\"s\":\"R U\",\"mine\":1000,\"theirs\":2000,\"who\":\"<img src=x onerror=\\\"window.__xss=1\\\">\",\"res\":\"won\",\"at\":1},{\"id\":\"x2\",\"role\":\"sent\",\"p\":\"<img src=x onerror=\\\"window.__xss=1\\\">\",\"s\":\"<img src=x onerror=\\\"window.__xss=1\\\">\",\"mine\":1000,\"link\":\"<img src=x onerror=\\\"window.__xss=1\\\">\",\"at\":2}]","tt-train":"{\"mode\":\"<img src=x onerror=\\\"window.__xss=1\\\">\",\"src\":\"<img src=x onerror=\\\"window.__xss=1\\\">\",\"group\":\"<img src=x onerror=\\\"window.__xss=1\\\">\"}","tt-topt":"{\"view\":\"<img src=x onerror=\\\"window.__xss=1\\\">\"}","tt-level":"<img src=x onerror=\"window.__xss=1\">","tt-duelname":"<img src=x onerror=\"window.__xss=1\">","tt-evil":"<img src=x onerror=\"window.__xss=1\">"};
    list.push({ name: `${base} desktop en move my progress: a link asks first, its key leaves the address, hostile text stays text`, url: u(''), storage: { 'tt-lang': 'en', 'tt-level': 'new' }, ready: appUp,
      steps: [{ name: 'app shown', wait: "!!window.__tt && !document.documentElement.classList.contains('tt-loading')" },
        { name: 'a hostile profile is sent and its link opened', do: "window.TT.need('move').then(function(){var d=" + JSON.stringify(hostile) + ";var keys=window.__tt.caseKeys();window.__key=keys[0];var own={};keys.slice(0,3).forEach(function(k){own[k]=[" + JSON.stringify('<img src=x onerror="window.__xss=1">') + "]});d['tt-own']=JSON.stringify(own);return window.Move.seal(d, location.origin)}).then(function(s){return fetch('/api/move?a='+s.a+'&b='+s.b+'&w='+s.w,{method:'POST',body:s.blob}).then(function(r){if(r.status!==201)throw new Error('upload '+r.status);location.hash=s.link.slice(s.link.indexOf('#'));return true})})", wait: "!!document.querySelector('.mvsum')", ms: 30000 },
        { name: 'the key is out of the address and nothing is written yet', check: "location.href.indexOf('#')<0 && location.href.indexOf('mv=')<0 && !window.__ttMove && localStorage.getItem('tt-own')===null && localStorage.getItem('tt-level')==='new' || 'address '+location.href" },
        { name: 'Yes: only checked parts are written', do: "[].slice.call(document.querySelectorAll('.mecard button, .mvwin button')).filter(function(b){return b.textContent===\"Yes, bring it\"})[0].click(), true", check: "localStorage.getItem('tt-evil')===null && localStorage.getItem('tt-level')==='new' && localStorage.getItem('tt-duelname')===null && localStorage.getItem('tt-own')!==null || 'written: '+Object.keys(localStorage).join(' ')" },
        { name: 'after the reload the app runs', do: "[].slice.call(document.querySelectorAll('.mecard button, .mvwin button')).filter(function(b){return b.textContent===\"OK\"})[0].click(), true", wait: "!!window.__tt && !document.querySelector('.mvwin') && document.documentElement.classList.contains('tt-ready')", ms: 30000 },
        { name: 'Me page', do: "window.__tt.openMe('overview'), true", wait: "document.body.innerText.length > 200" },
        { name: 'Me page shows the text as text', check: "window.__xss===undefined && !document.querySelector('img[src=x]') || 'markup ran on the Me page'" },
        { name: 'settings', do: "window.__tt.openMe('settings'), true", check: "window.__xss===undefined && !document.querySelector('img[src=x]') || 'markup ran in the settings'" },
        { name: 'search', do: "document.getElementById('find').click(), true", check: "window.__xss===undefined && !document.querySelector('img[src=x]') || 'markup ran in the search'" },
        { name: 'a case with the moved own algorithm', do: "window.__tt.showKey(window.__key)", wait: "!!document.getElementById('title') && document.getElementById('title').textContent.length > 0", ms: 10000 },
        { name: 'the own algorithm is shown as text', check: "window.__xss===undefined && !document.querySelector('img[src=x]') || 'markup ran on the case screen'" }] });
    list.push({ name: `${base} phone en move my progress: an old link says so and its key leaves the address at once`, url: u('') + '#mv=AAAAAAAAAAAAAAAAAAAAAA.BBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBB', phone: true, storage: { 'tt-lang': 'en' }, ready: appUp, allow404: true,
      steps: [{ name: 'it looks again before it gives up', do: "window.__ttMovePauses = [300, 300, 300], true", wait: "!!document.querySelector('.mvwin') && /Looking for your progress/.test(document.querySelector('.mvwin').innerText)", ms: 20000 }, { name: 'the window says the code is not valid', wait: "!!document.querySelector('.mvwin p.warn') && /not valid/.test(document.querySelector('.mvwin p.warn').textContent)", ms: 30000 },
        { name: 'the key is out of the address', check: "location.href.indexOf('#')<0 && location.href.indexOf('mv=')<0 && !window.__ttMove && document.documentElement.innerHTML.indexOf('BBBBBBBBBBBB')<0 || 'address '+location.href" },
        { name: 'window fits the phone', check: "(function(){var r=document.querySelector('.mvwin').getBoundingClientRect();return r.left>=0 && r.right<=innerWidth && document.documentElement.scrollWidth<=innerWidth+1 || 'window '+Math.round(r.left)+'-'+Math.round(r.right)})()" }] });
    list.push({ name: `${base} desktop en move my progress: an entry that arrives late is still found`, url: u(''), storage: { 'tt-lang': 'en' }, ready: appUp, allow404: true,
      steps: [{ name: 'app shown', wait: "!!window.__tt && !document.documentElement.classList.contains('tt-loading')" },
        { name: 'the code is typed before its entry has arrived', do: "window.__ttMovePauses = [2500, 2500, 2500], window.TT.need('move').then(function(){return window.Move.seal({'tt-learn': JSON.stringify(['Late step'])}, location.origin)}).then(function(s){window.__tt.openMe('settings');[].slice.call(document.querySelectorAll('.mecard button')).filter(function(b){return b.textContent==='I have a code'})[0].click();document.querySelector('.mvinput').value=s.code;[].slice.call(document.querySelectorAll('.mvwin button')).filter(function(b){return b.textContent==='Get my progress'})[0].click();setTimeout(function(){fetch('/api/move?a='+s.a+'&b='+s.b+'&w='+s.w,{method:'POST',body:s.blob})},1200);return true})", wait: "/Looking for your progress/.test(document.querySelector('.mvwin').innerText)", ms: 20000 },
        { name: 'found on a later try', wait: "!!document.querySelector('.mvsum')", ms: 30000 }] });
    for (const lang of ['de', 'es', 'pt', 'vi', 'hi', 'zh', 'ja', 'fr', 'pl', 'it']) list.push({ name: `${base} phone ${lang} move my progress: the window fits`, url: u(lang + '/'), phone: true, metrics: { width: 320, height: 700, deviceScaleFactor: 1, mobile: true }, storage: { 'tt-lang': lang }, ready: appUp,
      steps: [{ name: 'app shown', wait: "!!window.__tt && !document.documentElement.classList.contains('tt-loading')" },
        { name: 'picture and code shown', do: "window.__tt.openMe('settings'), document.querySelector('.mecard .btn.go').click(), true", wait: "!!document.querySelector('.mvcode')", ms: 30000 },
        { name: 'translated and inside the screen', check: "(function(){var w=document.querySelector('.mvwin'),r=w.getBoundingClientRect(),bad=[].filter.call(w.querySelectorAll('*'),function(e){var q=e.getBoundingClientRect();return q.width>0&&(q.left<r.left-1||q.right>r.right+1)}).length;return r.left>=0 && r.right<=innerWidth && bad===0 && document.documentElement.scrollWidth<=innerWidth+1 && w.innerText.indexOf('Do not post it')<0 || 'window '+Math.round(r.left)+'-'+Math.round(r.right)+' outside '+bad+' english '+(w.innerText.indexOf('Do not post it')>=0)})()" }] });
  }
  // the top bar: nothing lies on top of anything else and nothing sticks out, with a long streak number, with and without the language hint
  const BAR = "(function(){var st=document.getElementById('streak');st.style.display='';st.innerHTML='<b>128</b>';st.classList.add('lit');var head=document.querySelector('header'),find=document.getElementById('find');if(HINT&&!document.getElementById('langhint')){var box=document.createElement('span'),go=document.createElement('a'),no=document.createElement('button');box.id='langhint';go.href='#';go.textContent='Auf Deutsch weiter';no.textContent='x';box.appendChild(go);box.appendChild(no);head.insertBefore(box,find);document.documentElement.classList.add('tt-hint');}var els=[].filter.call(document.querySelectorAll('header > *, header #sets > *'),function(e){if(e.id==='sets')return false;var n=e.closest('#sets');if(n&&getComputedStyle(n).position==='fixed')return false;return e.getBoundingClientRect().width>0;});var bad=[];for(var i=0;i<els.length;i++){var a=els[i].getBoundingClientRect();if(a.right>innerWidth+1||a.left<-1)bad.push((els[i].id||els[i].textContent.trim())+' outside');for(var j=i+1;j<els.length;j++){var c=els[j].getBoundingClientRect();if(Math.min(a.right,c.right)-Math.max(a.left,c.left)>1&&Math.min(a.bottom,c.bottom)-Math.max(a.top,c.top)>1)bad.push((els[i].id||els[i].textContent.trim())+' on '+(els[j].id||els[j].textContent.trim()));}}if(document.documentElement.scrollWidth>innerWidth+1)bad.push('page '+document.documentElement.scrollWidth+' wide');return bad.length?bad.join('; '):true;})()";
  for (const w of [320, 360, 375, 390, 701, 901, 1024, 1100]) for (const hint of [true, false]) for (const path of ['', '3x3/beginner/1-white-cross/']) {
    list.push({ name: `${base} top bar at ${w} px${hint ? ' with the language hint' : ''} (${path || 'home'})`, url: u(path), phone: w < 700, metrics: { width: w, height: 844, deviceScaleFactor: 1, mobile: w < 700 }, storage: { 'tt-lang': 'en' }, ready: appUp,
      steps: [{ name: 'app shown', wait: "!!window.TT_SEO && !document.documentElement.classList.contains('tt-loading')" }, { name: 'nothing overlaps', check: BAR.replace('HINT', String(hint)) }] });
  }
  // the home stays short: what is on it after the start is the app's own screen, never a block of pre-made text under it.
  // (limits: today about 450 characters for a first visit and 250 for a returning one; a new long block is 1000 and more)
  for (const phone of [false, true]) for (const [who, max, more] of [['first visit', 1700, {}], ['returning', 1900, { 'tt-level': 'new' }]]) {
    list.push({ name: `${base} ${phone ? 'phone' : 'desktop'} home stays short (${who})`, url: u(''), phone, storage: { 'tt-lang': 'en', ...more }, ready: appUp,
      steps: [{ name: 'home shown', wait: "!!document.querySelector('#page .home') && !!window.TT_SEO" },
        { name: 'visible text', check: `(function(){var n=document.querySelector('#page .home').innerText.length;return n <= ${max} || 'home text ' + n + ' > ${max}';})()` },
        { name: 'one heading', check: "(function(){var h=[].filter.call(document.querySelectorAll('h1'),function(e){return e.offsetHeight>0;});return h.length === 1 && !!h[0].closest('.home') || 'h1: ' + h.length;})()" },
        { name: 'real links', check: "document.querySelectorAll('#page .home a[href]').length >= 5 || document.querySelectorAll('#page .home a[href]').length" }] });
  }
  for (const phone of [false, true]) {
    const dev = phone ? 'phone' : 'desktop', st = { 'tt-lang': 'en' };
    list.push({ name: `${base} ${dev} en address algs/pll/`, url: u('algs/pll/'), phone, storage: st, ready: appUp,
      steps: [{ name: 'PLL open', wait: "/PLL/.test(document.body.innerText) && document.querySelectorAll('#cases *').length > 20" }, { name: 'pre-made text hidden', check: hidden },
        { name: 'title', check: "/^PLL Algorithms/.test(document.title) || document.title" }, { name: 'address kept', check: "location.pathname.endsWith('/algs/pll/') || location.href" }] });
    list.push({ name: `${base} ${dev} en address 3x3/beginner/`, url: u('3x3/beginner/'), phone, storage: st, ready: appUp,
      steps: [{ name: 'course open', wait: "document.querySelectorAll('#steprail li').length > 3" }, { name: 'pre-made text hidden', check: hidden }] });
    // algs/ is the app's own page of all sets (new design); a set opens from it, Back returns to it
    list.push({ name: `${base} ${dev} en address algs/`, url: u('algs/'), phone, storage: st, ready: appUp,
      steps: [{ name: 'all sets shown', wait: "!!document.querySelector('.algsp .settile')" }, { name: 'pre-made text hidden', check: hidden },
        { name: 'tap a set opens it', do: "[...document.querySelectorAll('.algsp .settile b')].find((x) => x.textContent === 'OLL').click(), true", wait: "location.pathname.endsWith('/algs/oll/') && /OLL/.test(document.body.innerText) && document.querySelectorAll('#cases *').length > 20" },
        { name: 'Back shows the page again', do: 'history.back(), true', wait: "location.pathname.endsWith('/algs/') && !!document.querySelector('.algsp .settile')" }] });
    list.push({ name: `${base} ${dev} en address about/ (pre-made page only)`, url: u('about/'), phone, storage: st, ready: "document.documentElement.classList.contains('tt-ready')",
      steps: [{ name: 'pre-made text shown', check: shown }] });
  }
  list.push({ name: `${base} desktop de address de/algs/pll/`, url: u('de/algs/pll/'), storage: {}, ready: appUp,
    steps: [{ name: 'German', check: "document.documentElement.lang === 'de' && /Algorithmen/.test(document.title) || document.documentElement.lang + ' ' + document.title" },
      { name: 'PLL open', wait: "document.querySelectorAll('#cases *').length > 20" }] });
  list.push({ name: `${base} desktop en case page algs/pll/t-perm/`, url: u('algs/pll/t-perm/'), storage: { 'tt-lang': 'en' }, ready: appUp,
    steps: [{ name: 'case open', wait: "/T perm/.test(document.getElementById('title').textContent)" }, { name: 'address kept', check: "location.pathname.endsWith('/algs/pll/t-perm/') || location.href" }] });
  list.push({ name: `${base} desktop en step page`, url: u('3x3/beginner/2-white-corners/'), storage: { 'tt-lang': 'en' }, ready: appUp,
    steps: [{ name: 'step open', wait: "document.querySelectorAll('#steprail li').length > 3" }, { name: 'address kept', check: "location.pathname.endsWith('/3x3/beginner/2-white-corners/') || location.href" }] });
  // Find my cube: choices saved from an earlier visit are shown again; a value is grey exactly when no cube has it with the other choices; nothing wider than the phone
  for (const [lang, dev] of [['en', 'phone'], ['de', 'phone'], ['ja', 'phone'], ['en', 'desktop']]) list.push({ name: `${base} ${dev} ${lang} find my cube`, url: u((lang === 'en' ? '' : lang + '/') + 'buying-guide/find/'), phone: dev === 'phone', metrics: dev === 'phone' ? { width: 375, height: 800, deviceScaleFactor: 2, mobile: true } : undefined,
    storage: { 'tt-lang': lang, 'tt-finder': '3x3|uv|yes|yes||maglev||' }, ready: appUp,
    steps: [{ name: 'finder loaded with the saved choices', wait: "window.GearFind && document.querySelectorAll('.gffield select').length === 8 && document.querySelectorAll('.gfcard').length > 0 && document.querySelectorAll('.gffield select')[5].value === 'maglev'" },
      { name: 'one h1', check: "document.querySelectorAll('h1').length === 1 || document.querySelectorAll('h1').length" },
      { name: 'saved choices: grey exactly where no cube fits', check: "(function(){var G=window.GearFind,w=G.unpack(localStorage.getItem('tt-finder')||'',window.GEAR),bad=[],grey=0;[].forEach.call(document.querySelectorAll('.gffield select'),function(sel,i){var k=G.KEYS[i];if(sel.value!==w[k])bad.push(k+' shows '+sel.value);[].forEach.call(sel.options,function(o){if(!o.value){if(o.disabled)bad.push(k+' any is grey');return;}var t=JSON.parse(JSON.stringify(w));t[k]=o.value;var none=G.find(window.GEAR,t).length===0;if(none)grey++;if(o.disabled!==none)bad.push(k+'='+o.value+(o.disabled?' is grey but has cubes':' can be picked but has no cube'));});});var hint=document.querySelector('.gfhint');if(hint.hidden!==(grey===0))bad.push('hint');var n=G.find(window.GEAR,w).length;if(n<1)bad.push('no cube');if(document.querySelectorAll('.gfcard').length!==Math.min(n,12))bad.push('cards '+document.querySelectorAll('.gfcard').length+' of '+n);return bad.length?bad.join('; '):true})()" },
      { name: 'some value is grey and some cube shows only its fitting versions', check: "!!document.querySelector('.gffield option:disabled') && !!document.querySelector('.gfvers') || 'nothing grey or no versions line'" },
      { name: 'translated', check: lang === 'en' ? 'true' : "(function(){var t=document.querySelector('.gfform').innerText+document.querySelector('.gfhint').innerText+document.querySelector('.gfres').innerText+[].map.call(document.querySelectorAll('.gffield option'),function(o){return o.textContent}).join('|');var m=/Coating|Any core|Springs|Number of magnets|Price level|Smart or not|Grey choices|Cubes that fit|Versions that fit|Not known|Up to 60|A cube is only shown/.exec(t);return !m || m[0]})()" },
      { name: 'fits the screen', check: "(function(){var w=document.documentElement.scrollWidth,bad=[].filter.call(document.querySelectorAll('.gear *:not(option)'),function(e){var q=e.getBoundingClientRect();return q.width>0&&q.right>innerWidth+1});return w<=innerWidth+1 && !bad.length || 'page '+w+' of '+innerWidth+', '+bad.length+' too wide: '+(bad[0]?bad[0].className:'')})()" },
      { name: 'springs chosen instead of MagLev', do: "(function(){var s=document.querySelectorAll('.gffield select')[5];s.value='spring';s.dispatchEvent(new Event('change',{bubbles:true}));return true})()", wait: "localStorage.getItem('tt-finder') === '3x3|uv|yes|yes||spring||'" },
      { name: 'springs: grey exactly where no cube fits', check: "(function(){var G=window.GearFind,w=G.unpack(localStorage.getItem('tt-finder')||'',window.GEAR),bad=[],grey=0;[].forEach.call(document.querySelectorAll('.gffield select'),function(sel,i){var k=G.KEYS[i];if(sel.value!==w[k])bad.push(k+' shows '+sel.value);[].forEach.call(sel.options,function(o){if(!o.value){if(o.disabled)bad.push(k+' any is grey');return;}var t=JSON.parse(JSON.stringify(w));t[k]=o.value;var none=G.find(window.GEAR,t).length===0;if(none)grey++;if(o.disabled!==none)bad.push(k+'='+o.value+(o.disabled?' is grey but has cubes':' can be picked but has no cube'));});});var hint=document.querySelector('.gfhint');if(hint.hidden!==(grey===0))bad.push('hint');var n=G.find(window.GEAR,w).length;if(n<1)bad.push('no cube');if(document.querySelectorAll('.gfcard').length!==Math.min(n,12))bad.push('cards '+document.querySelectorAll('.gfcard').length+' of '+n);return bad.length?bad.join('; '):true})()" },
      { name: 'still fits the screen', check: "document.documentElement.scrollWidth<=innerWidth+1 || document.documentElement.scrollWidth" },
      { name: 'clear all', do: "document.querySelector('.gfclear').click(), true", wait: "!localStorage.getItem('tt-finder') && document.querySelectorAll('.gfcard').length === 12 && !document.querySelector('.gffield option:disabled') && document.querySelector('.gfhint').hidden && [].every.call(document.querySelectorAll('.gffield select'), function(s){return s.value===''})" },
      { name: 'show all', do: "document.querySelector('.gfmore').click(), true", wait: "document.querySelectorAll('.gfcard').length === window.GearFind.items(window.GEAR).length" }] });
  list.push({ name: `${base} desktop en address buying-guide/3x3/`, url: u('buying-guide/3x3/'), storage: { 'tt-lang': 'en' }, ready: appUp,
    steps: [{ name: 'guide loaded', wait: "window.GEAR && document.querySelector('.gear') && !document.querySelector('.gearwait')" }] });
  list.push({ name: `${base} desktop en old link #set=PLL becomes algs/pll/`, url: u('#set=PLL'), storage: { 'tt-lang': 'en' }, ready: appUp,
    steps: [{ name: 'address', wait: "location.pathname.endsWith('/algs/pll/') && !location.hash" }] });
  list.push({ name: `${base} desktop en old link #privacy becomes privacy/`, url: u('#privacy'), storage: { 'tt-lang': 'en' }, ready: "location.pathname.endsWith('/privacy/') && document.documentElement.classList.contains('tt-ready')",
    steps: [{ name: 'privacy text', check: "/no cookies/.test(document.getElementById('pre').innerText) || 'no privacy text'" }] });
  if (base === SITE_PATH) list.push({ name: `${base} desktop en page that does not exist`, url: u('no-such-page/'), expect404: true, storage: { 'tt-lang': 'en' }, ready: "document.documentElement.classList.contains('tt-ready')",
    steps: [{ name: 'not-found text', check: "/does not exist/.test(document.getElementById('pre').innerText) || document.body.innerText.slice(0, 200)" }] });
  list.push({ name: `${base} desktop en language switch keeps the page`, url: u('algs/pll/'), storage: { 'tt-lang': 'en' }, ready: appUp,
    steps: [{ name: 'switch to German', do: "window.i18n.set('de'), true", wait: "location.pathname.endsWith('/de/algs/pll/') && document.documentElement.classList.contains('tt-ready') && document.documentElement.lang === 'de'" }] });
  for (const phone of [false, true]) list.push({ name: `${base} ${phone ? 'phone' : 'desktop'} language hint for a German browser`, url: u('algs/pll/'), phone, locale: 'de-DE', storage: {}, ready: appUp,
    steps: [{ name: 'hint shown', check: "(function(){var h=document.getElementById('langhint');if(!h)return 'no hint';var a=h.querySelector('a'),r=h.getBoundingClientRect(),f=document.getElementById('find').getBoundingClientRect();return /\\/de\\/algs\\/pll\\/$/.test(a.href) && r.right <= f.left + 1 && r.height <= document.querySelector('header').offsetHeight || ('href ' + a.href + ' hint ' + JSON.stringify(r) + ' find ' + JSON.stringify(f));})()" },
      { name: 'still English', check: "document.documentElement.lang === 'en' && location.pathname.endsWith('/algs/pll/') || location.href" },
      { name: 'x hides it for good', do: "document.querySelector('#langhint button').click(), true", check: "!document.getElementById('langhint') && localStorage.getItem('tt-langhint') === '1' || 'still there'" }] });
  list.push({ name: `${base} desktop en offline: a page never opened`, url: u(''), storage: { 'tt-lang': 'en' }, ready: appUp, useSW: true, offline: u('algs/oll/'),
    offlineReady: "caches.match(location.origin + (location.pathname.startsWith('/twisttutor/') ? '/twisttutor/' : '/') + 'index.html').then((r) => !!r && !r.redirected && document.documentElement.classList.contains('tt-ready') && /OLL/.test(document.body.innerText))" });
  list.push({ name: `${base} desktop en solve 4x4 (loads solvers)`, url: u(''), storage: {}, ready: appUp,
    steps: [{ name: 'open solve', do: 'window.__tt.selectSet(window.__tt.FULL), true', wait: "[...document.querySelectorAll('#train button')].some((b) => b.textContent === '4x4')" },
      { name: 'choose 4x4', do: "[...document.querySelectorAll('#train button')].find((b) => b.textContent === '4x4').click(), true", wait: "!!window.Solver4 && window.__tt.X.size === 4" }] });
  // parts fetched when first used (tt-load.js PARTS: findcase, analyze, duel, bld): each opens online, and offline after one visit
  // a course shows one step at a time: open the step that holds the tool
  const TOOLSTEP = "(function(){if(!document.querySelector('#cases .tool'))for(var i=0;i<40;i++){var b=document.querySelectorAll('#steprail .railstep')[i];if(!b)break;b.click();if(document.querySelector('#cases .tool'))break;}return !!window.BLD && !!document.querySelector('#cases .tool canvas')})()";
  const PLLSET = "window.__tt.ALGSETS.find((s) => s.id === 'PLL')";
  list.push({ name: `${base} desktop en blindfolded tools load when used`, url: u('3x3/blindfolded/'), storage: {}, ready: appUp,
    steps: [{ name: 'letter tool drawn', wait: TOOLSTEP }] });
  list.push({ name: `${base} desktop en find my case loads when used`, url: u('algs/pll/'), storage: {}, ready: appUp,
    steps: [{ name: 'answer shown', do: `window.__tt.X.st = window.Solver.SOLVED.slice(), window.__tt.openFind(${PLLSET}), true`, wait: "!!window.FindCase && document.querySelectorAll('#cases *').length > 20" }] });
  list.push({ name: `${base} desktop en solve analysis from a link`, url: u('') + "#solve=R_U~U-_R-~1234", storage: {}, ready: appUp,
    steps: [{ name: 'analysis shown', wait: '!!window.SolveAnalysis && !!window.__tt.A.r' }] });
  list.push({ name: `${base} desktop en duel link`, url: u('') + '#duel?p=3x3&s=R+U+F&t=12345&id=abcd1234', storage: {}, ready: appUp,
    steps: [{ name: 'challenge window', wait: "!!window.Duel && !!document.querySelector('.duel')" }] });
  list.push({ name: `${base} desktop en offline: parts used for the first time`, url: u(''), storage: { 'tt-lang': 'en' }, ready: appUp, useSW: true, offline: u('3x3/blindfolded/'),
    offlineReady: "document.documentElement.classList.contains('tt-ready') && " + TOOLSTEP,
    offlineSteps: [
      { name: 'find my case', do: `window.__tt.X.st = window.Solver.SOLVED.slice(), window.__tt.openFind(${PLLSET}), true`, wait: '!!window.FindCase' },
      { name: 'solve analysis', do: "window.__tt.analyseSolve('R U', \"U' R'\", '', null), true", wait: '!!window.SolveAnalysis && !!window.__tt.A.r' },
      { name: 'duel', do: "window.TT.need('duel'), true", wait: '!!window.Duel' }] });
  // the "Show me how" clips of the beginner course (clip.js): the player opens, the English caption is not touched by the page's translator,
  // and a clip that was watched once plays again without internet (its voice file is answered in pieces by sw.js clipSound)
  const CLIPPAGE = '3x3/beginner/6-yellow-corners-to-their-places/', CLIPOPEN = "document.querySelector('.clipbtn').click(), true",
    CLIPCAP = "/Look at the top/.test((document.querySelector('#clip .clipcap') || {}).textContent || '')",
    CLIPMP3 = "new URL(document.baseURI).href.replace(/(de\\/)?3x3\\/.*$/, '') + 'clips/b6-place.en.mp3'";
  list.push({ name: `${base} desktop de clip: player opens, caption in German`, url: u('de/' + CLIPPAGE), storage: { 'tt-lang': 'de' }, ready: appUp,
    steps: [{ name: 'button in German', check: "/^Zeig mir, wie$/.test(document.querySelector('.clipbtn').textContent.trim()) || 'button: ' + document.querySelector('.clipbtn').textContent" },
      { name: 'player open', do: CLIPOPEN, wait: "!!document.querySelector('#clip canvas')" }, { name: 'caption shown in German', wait: "/Schau nach oben/.test((document.querySelector('#clip .clipcap') || {}).textContent || '')" }] });
  list.push({ name: `${base} desktop en offline: a clip watched once`, url: u(CLIPPAGE), storage: { 'tt-lang': 'en' }, ready: appUp, useSW: true, offline: u(CLIPPAGE),
    steps: [{ name: 'worker controls the page', wait: '!!navigator.serviceWorker.controller', ms: 20000 }, { name: 'clip watched', do: CLIPOPEN, wait: CLIPCAP },
      { name: 'voice file saved', wait: `caches.match(${CLIPMP3}).then(function (r) { return !!r; })`, ms: 20000 }],
    offlineReady: "document.documentElement.classList.contains('tt-ready') && !!document.querySelector('.clipbtn')",
    offlineSteps: [{ name: 'clip opens offline', do: CLIPOPEN, wait: CLIPCAP },
      { name: 'a piece of the voice file', wait: `fetch(${CLIPMP3}, { headers: { Range: 'bytes=100-199' } }).then(function (r) { return r.status === 206 && r.arrayBuffer().then(function (b) { return b.byteLength === 100; }); })` },
      { name: 'the voice can play', wait: `new Promise(function (ok) { var a = new Audio(${CLIPMP3}); a.oncanplaythrough = function () { ok(a.duration > 60); }; a.onerror = function () { ok(false); }; a.load(); })`, ms: 20000 }] });
  list.push({ name: `${base} desktop en search finds a product`, url: u(''), storage: { 'tt-lang': 'en' }, ready: appUp,
    steps: [{ name: 'search', do: 'window.__tt.openSearch(), true', wait: "!!window.GEAR" }] });
  list.push({ name: `${base} desktop en print sheet`, url: u('print.html?set=PLL'), storage: {}, ready: "document.documentElement.getAttribute('data-ready') === '1'",
    steps: [{ name: 'paper size set', check: "[...document.styleSheets].some((s) => { try { return [...s.cssRules].some((r) => r.type === 6); } catch (e) { return false; } })" }] });
  const LEGACY = process.argv.includes('--legacy'); // an old version without language folders: every language starts at the home address
  list.push({ name: `${base} phone de home slow 4G`, url: u(LEGACY ? '' : 'de/'), phone: true, slow: true, storage: { 'tt-lang': 'de' }, ready: appUp });
  list.push({ name: `${base} phone vi home slow 4G`, url: u(LEGACY ? '' : 'vi/'), phone: true, slow: true, storage: { 'tt-lang': 'vi' }, ready: appUp });
  list.push({ name: `${base} phone en PLL page slow 4G`, url: u('algs/pll/'), phone: true, slow: true, storage: { 'tt-lang': 'en' }, ready: appUp });
  list.push({ name: `${base} phone en home slow 4G`, url: u(''), phone: true, slow: true, storage: { 'tt-lang': 'en' }, ready: appUp });
  return list;
}

function liveCases(root) {
  const u = (p) => root + p, sw = "navigator.serviceWorker.getRegistration().then(function(r){return !!(r && r.active) || 'no active worker'})";
  return [
    { name: 'live sub-page first visit (algs/pll/)', url: u('algs/pll/'), storage: { 'tt-lang': 'en' }, ready: appUp, useSW: true, keep: true,
      steps: [{ name: 'worker installed', wait: "navigator.serviceWorker.getRegistration().then(function(r){return !!(r && r.active)})", ms: 30000 }, { name: 'worker active', check: sw }] },
    { name: 'live home second visit', url: u(''), storage: { 'tt-lang': 'en' }, ready: appUp, useSW: true, keep: true,
      steps: [{ name: 'page controlled by the worker', wait: '!!navigator.serviceWorker.controller', ms: 15000 }] },
    { name: 'live offline: a page never opened (algs/oll/)', url: u(''), storage: { 'tt-lang': 'en' }, ready: appUp, useSW: true, keep: true, offline: u('algs/oll/'),
      offlineReady: "document.documentElement.classList.contains('tt-ready') && /OLL/.test(document.body.innerText) && document.querySelectorAll('#cases *').length > 20" },
    { name: 'live offline: a page opened before (algs/pll/)', url: u(''), storage: { 'tt-lang': 'en' }, ready: appUp, useSW: true, keep: true, offline: u('algs/pll/'),
      offlineReady: "document.documentElement.classList.contains('tt-ready') && /PLL/.test(document.body.innerText) && document.querySelectorAll('#cases *').length > 20" },
    { name: 'live offline: German course (never opened)', url: u(''), storage: { 'tt-lang': 'en' }, ready: appUp, useSW: true, keep: true, offline: u('de/3x3/beginner/'),
      offlineReady: "document.documentElement.classList.contains('tt-ready') && document.querySelectorAll('#steprail li').length > 3" },
  ];
}

(async () => {
  if (!LIVE) { serve(8181, '/'); serve(8182, '/twisttutor/'); }
  await startBrowser();
  await sleep(300);
  let bad = 0;
  const all = (LIVE ? liveCases(LIVE.replace(/\/?$/, '/')) : cases('http://localhost:8181', '/').concat(cases('http://localhost:8182', '/twisttutor/'))).filter((c) => !ONLY || c.name.includes(ONLY));
  for (const c of all) {
    let r;
    try { r = await visit(c); } catch (e) { r = { info: { name: c.name }, problems: ['check failed: ' + e.message] }; }
    const i = r.info;
    console.log((r.problems.length ? 'PROBLEM ' : 'ok      ') + i.name + ` · ready ${i.ready} ms · first paint ${i.fcp} ms · layout shift ${i.cls} · ${i.scripts} scripts ${i.scriptKB} KB · all ${i.allKB} KB`);
    if (i.timing) console.log('        timing: ' + i.timing);
    for (const p of r.problems) console.log('        - ' + p);
    bad += r.problems.length;
  }
  console.log(bad ? bad + ' problems' : '0 problems');
  try { await send('Browser.close'); } catch (e) { /* closed */ }
  servers.forEach((p) => { try { p.kill(); } catch (e) { /* gone */ } });
  process.exit(bad ? 1 : 0);
})();
