// The "About the cube" articles (/the-cube/...): turns articles/<language>/<page>.md into the text of a pre-made page.
// Used by tools/build.mjs and test/articles-test.js. Only a small part of Markdown is needed (and understood):
//   ## / ### headings, paragraphs, "- " and "1. " lists, tables, ``` blocks, **bold**, *italic*, [text](address),
//   a line "---" (what follows is the small print at the end), and three marks of our own on a line of their own:
//   [[record id]] (a record box from articles/data.js), [[replay id]] (the button to the solve on the 3D cube), [[video id]].
// The source marks in the text, such as [H1, H2] or [S2, rule 9i1], are taken out of the sentence and become the "Sources" list.
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DIR = path.join(ROOT, 'articles');
const esc = (s) => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export const DATA = (() => { const c = {}; c.globalThis = c; vm.createContext(c); vm.runInContext(fs.readFileSync(path.join(DIR, 'data.js'), 'utf8'), c); return c.TT_ARTICLE_DATA; })();
// the box sentences and labels of the other languages: articles/<language>/data.json ({ BOX: {...}, LABELS: {...} })
for (const l of ['de', 'es', 'pt', 'vi', 'hi', 'zh', 'ja', 'fr', 'pl', 'it']) { const f = path.join(DIR, l, 'data.json'); if (fs.existsSync(f)) { const j = JSON.parse(fs.readFileSync(f, 'utf8')); if (j.BOX) DATA.BOX[l] = j.BOX; if (j.LABELS) DATA.LABELS[l] = j.LABELS; } }
export const SOURCES = JSON.parse(fs.readFileSync(path.join(DIR, 'sources.json'), 'utf8'));
export const FILE_OF = { cube: 'overview', 'cube-history': 'history', 'cube-pop-culture': 'pop-culture', 'cube-speedcubing': 'speedcubing', 'cube-world-record': 'world-record', 'cube-fastest-woman': 'fastest-woman' };
export const isArticle = (r) => r.kind === 'page' && !!FILE_OF[r.page];

const LOCALE = { en: 'en-GB', de: 'de-DE', es: 'es-ES', pt: 'pt-BR', vi: 'vi-VN', hi: 'hi-IN', zh: 'zh-CN', ja: 'ja-JP', fr: 'fr-FR', pl: 'pl-PL', it: 'it-IT' };
export function fmtDate(iso, lang) { const [y, m, d] = iso.split('-').map(Number); return new Intl.DateTimeFormat(LOCALE[lang] || 'en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(Date.UTC(y, m - 1, d)); }
export function fmtTime(x, lang) { const dec = (String(x).split('.')[1] || '').length; return Number(x).toLocaleString(LOCALE[lang] || 'en-GB', { minimumFractionDigits: dec, maximumFractionDigits: dec }); }
const recVals = (id, lang) => { const r = DATA.RECORDS[id]; return { asOf: fmtDate(r.asOf, lang), time: fmtTime(r.time, lang), name: r.name, competition: r.competition || '', date: fmtDate(r.date, lang) }; };
const fill = (s, o) => String(s).replace(/\{(\w+)\}/g, (m, k) => (k in o ? o[k] : m));
// {single333.time} in a title or description
export const fillRecords = (s, lang) => String(s).replace(/\{(\w+)\.(\w+)\}/g, (m, id, k) => (DATA.RECORDS[id] ? recVals(id, lang)[k] : m));
export const label = (lang, k) => ((DATA.LABELS[lang] || {})[k] || DATA.LABELS.en[k]);

// the text of one article in one language (English when the translation is missing): { meta, md, lang }
export function read(page, lang) {
  let f = path.join(DIR, lang, FILE_OF[page] + '.md'), l = lang;
  if (!fs.existsSync(f)) { f = path.join(DIR, 'en', FILE_OF[page] + '.md'); l = 'en'; }
  const src = fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n');
  const m = /^---\n([\s\S]*?)\n---\n/.exec(src);
  const meta = {}; if (m) for (const line of m[1].split('\n')) { const i = line.indexOf(':'); if (i > 0) meta[line.slice(0, i).trim()] = line.slice(i + 1).trim(); }
  return { meta, md: m ? src.slice(m[0].length) : src, lang: l };
}

const MARK = /\s?\[((?:[HCSRW]\d+)(?:,\s*(?:(?:rules?|Regel|Regeln|regla|reglas|regra|regras|quy tắc|नियम|规则|ルール)\s*)?[A-Za-z0-9]+)*)\]/g;
// every internal address the text links to (for the test)
export const linksOf = (md) => [...md.matchAll(/\]\((\/[^)\s]*)\)/g)].map((m) => m[1]);
export const marksOf = (md) => { const ids = []; for (const m of md.matchAll(MARK)) for (const id of m[1].match(/[HCSRW]\d+/g)) if (!ids.includes(id)) ids.push(id); return ids; };

// o: { lang, link(path, html) -> <a>, replayHref(id) }
export function render(md, o) {
  const used = [];
  const take = (s) => s.replace(MARK, (m, inner) => { for (const id of inner.match(/[HCSRW]\d+/g)) if (!used.includes(id)) used.push(id); return ''; });
  const inline = (s) => { // links first (kept aside), then bold and italic over the whole line, so **[a link](/x/)** works
    const keep = [];
    s = take(s).replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (m, txt, href) => { keep.push(href.startsWith('/') ? o.link(href.slice(1), fmt(esc(txt))) : '<a href="' + esc(href) + '">' + fmt(esc(txt)) + '</a>'); return '\u0000' + (keep.length - 1) + '\u0000'; });
    return fmt(esc(s)).replace(/\u0000(\d+)\u0000/g, (m, k) => keep[k]);
  };
  const fmt = (h) => h.replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/(^|[^*\w])\*(?!\s)(.+?)\*(?!\w)/g, '$1<i>$2</i>').replace(/`([^`]+)`/g, '<code class="notr">$1</code>');
  const box = (id) => {
    const r = DATA.RECORDS[id], b = (DATA.BOX[o.lang] || DATA.BOX.en)[id] || DATA.BOX.en[id], v = recVals(id, o.lang);
    for (const s of r.src || []) if (!used.includes(s)) used.push(s);
    return '<aside class="recbox" id="record-' + esc(id.toLowerCase()) + '"><p><b>' + inline(fill(b[0], v)) + '</b></p><p class="big">' + inline(fill(b[1], v)) + '</p>' + (b[2] ? '<p class="small">' + inline(fill(b[2], v)) + '</p>' : '') + '</aside>';
  };
  const lines = md.split('\n'), out = [], foot = [];
  let i = 0, inFoot = false;
  const push = (h) => (inFoot ? foot : out).push(h);
  while (i < lines.length) {
    const L = lines[i];
    if (!L.trim()) { i++; continue; }
    if (L.trim() === '---') { inFoot = true; i++; continue; }
    if (L.startsWith('```')) { const code = []; i++; while (i < lines.length && !lines[i].startsWith('```')) code.push(lines[i++]); i++; push('<pre><code class="notr">' + esc(code.join('\n')) + '</code></pre>'); continue; }
    let m;
    if ((m = /^\[\[(record|replay|video) (\w+)\]\]$/.exec(L.trim()))) {
      const r = DATA.RECORDS[m[2]];
      if (m[1] === 'record') push(box(m[2]));
      if (m[1] === 'replay') push('<p><a class="start" href="' + esc(o.replayHref(m[2])) + '">' + esc(label(o.lang, 'replay')) + '</a></p>');
      // thumb: the video's preview picture straight from YouTube's image server (not copied here: it is not ours), lazy, in the fixed
      // 16:9 box; if it fails (or YouTube sends its small grey stand-in, 120 px wide), it removes itself and the drawn box shows. The privacy text says this picture comes from YouTube.
      if (m[1] === 'video') (r.videos || [r.video]).forEach((v) => push('<p><button type="button" class="ytfact' + (v.thumb ? ' thumb' : '') + '" data-yt="' + esc(v.id) + '">' +
        (v.thumb ? '<img src="https://i.ytimg.com/vi/' + esc(v.id) + '/hqdefault.jpg" alt="" width="480" height="360" loading="lazy" decoding="async" referrerpolicy="no-referrer" onerror="this.remove()" onload="if (this.naturalWidth < 200) this.remove()">' : '') +
        '<span class="play" aria-hidden="true">▶</span> <span class="ytlabel">' + esc(fill(label(o.lang, 'video'), v)) + '</span></button></p>'));
      i++; continue;
    }
    if ((m = /^(#{2,3}) (.*)$/.exec(L))) { push('<h' + m[1].length + '>' + inline(m[2]) + '</h' + m[1].length + '>'); i++; continue; }
    if (/^\|/.test(L)) {
      const rows = []; while (i < lines.length && /^\|/.test(lines[i])) rows.push(lines[i++]);
      const cells = (r) => r.trim().replace(/^\||\|$/g, '').split('|').map((c) => c.trim());
      const head = cells(rows[0]), body = rows.slice(2).map(cells);
      push('<div class="tablewrap"><table><tr>' + head.map((c) => '<th>' + inline(c) + '</th>').join('') + '</tr>' + body.map((r) => '<tr>' + r.map((c) => '<td>' + inline(c) + '</td>').join('') + '</tr>').join('') + '</table></div>');
      continue;
    }
    if (/^- /.test(L) || /^\d+\. /.test(L)) {
      const ol = /^\d+\. /.test(L), items = [];
      while (i < lines.length && (ol ? /^\d+\. /.test(lines[i]) : /^- /.test(lines[i]))) items.push(lines[i++].replace(/^(- |\d+\. )/, ''));
      push('<' + (ol ? 'ol' : 'ul') + '>' + items.map((x) => '<li>' + inline(x) + '</li>').join('') + '</' + (ol ? 'ol' : 'ul') + '>');
      continue;
    }
    const para = []; while (i < lines.length && lines[i].trim() && !/^(#{2,3} |\||- |\d+\. |```|---$|\[\[)/.test(lines[i])) para.push(lines[i++].trim());
    if (!para.length) { push('<p>' + inline(L) + '</p>'); i++; continue; }
    push('<p>' + inline(para.join(' ')) + '</p>');
  }
  const srcs = used.map((id) => SOURCES[id]).filter(Boolean);
  const uniq = []; for (const s of srcs) if (!uniq.some((u) => u.t === s.t)) uniq.push(s);
  if (uniq.length) out.push('<h2>' + esc(label(o.lang, 'sources')) + '</h2><ul class="srcs notr">' + uniq.map((s) => '<li>' + (s.u ? '<a href="' + esc(s.u) + '">' + esc(s.t) + '</a>' : esc(s.t)) + '</li>').join('') + '</ul>');
  if (foot.length) out.push('<div class="finenote">' + foot.join('') + '</div>');
  return { html: out.join('\n'), sources: used };
}
