// The news pages (news/index.html, one page per article, news/feed.xml), made from tools/news-data.json.
// tools/build.mjs calls this on every build, so the pages always come from the data file: the one source of truth.
// The local news tool (twistmentor-news-tool) only adds an article to news-data.json and a picture to news/img/
// when the owner presses Publish; it has no page builder of its own.
// The pages come out with ".html" links and "../#..." app links; build.mjs turns both into the real addresses.

let BASE, NEWS, ARTICLES, COMPS, DATES, REGION, COMPS_ASOF, BOX_TITLE;
const CATS = { comp: 'Competitions', rec: 'Records', rule: 'Rules', prod: 'New puzzles', org: 'WCA' };
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const ymd = (iso) => iso.slice(0, 10).split('-').map(Number);
const dshort = (iso) => { const [y, m, d] = ymd(iso); return `${d} ${MON[m - 1]} ${y}`; };
const dlong = (iso) => { const [y, m, d] = ymd(iso); return `${DAYS[new Date(Date.UTC(y, m - 1, d)).getUTCDay()]}, ${d} ${['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'][m - 1]} ${y}`; };
const tm = (iso, txt) => `<time datetime="${iso}">${txt || dshort(iso)}</time>`;
const words = (h) => h.replace(/<[^>]+>/g, ' ').split(/\s+/).filter(Boolean).length;
const imgFile = (a) => 'img/' + a.img + '.svg'; // pictures are our own drawings; photos are not used
const shareImg = (a) => NEWS + 'img/' + a.img + '.png';
const credit = () => '';

const THEME = `<script>(function(){var t='auto';try{t=localStorage.getItem('tt-theme')||'auto'}catch(e){}if(t==='auto')t=matchMedia('(prefers-color-scheme: light)').matches?'light':'dark';document.documentElement.dataset.theme=t})()</script>`;
const head = ({ title, desc, url, image, type = 'website', extra = '' }) => `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${url}">
<meta name="theme-color" content="#0B1020">
<meta property="og:type" content="${type}">
<meta property="og:site_name" content="TwistMentor">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${image}">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="../icon.png">
<link rel="apple-touch-icon" href="../icon-180.png">
<link rel="alternate" type="application/rss+xml" title="TwistMentor News" href="${NEWS}feed.xml">
<link rel="stylesheet" href="news.css">
${THEME}${extra}
</head>
<body>
<header class="top">
  <a class="logo" href="../" aria-label="TwistMentor app"><i><b></b><b></b><b></b><b></b><b></b><b></b><b></b><b></b><b></b></i><em>Twist<span>Mentor</span></em></a>
  <nav class="nav" aria-label="Main menu"><a href="../3x3/"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5.5c3-1.3 5.5-1 8 1 2.5-2 5-2.3 8-1v13c-3-1.3-5.5-1-8 1-2.5-2-5-2.3-8-1zM12 6.5v13"/></svg><span>Learn</span></a><a href="../solver/"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l8 4.5v9L12 21l-8-4.5v-9zM4 7.5l8 4.5 8-4.5M12 12v9"/></svg><span>Solve</span></a><a href="../timer/"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 7a7 7 0 100 14 7 7 0 000-14zM12 10.5V14l2.5 1.5M9.5 3h5M12 3v4"/></svg><span>Practice</span></a><a href="../me/"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4a4 4 0 100 8 4 4 0 000-8zM4.5 20.5c.8-4 3.7-5.5 7.5-5.5s6.7 1.5 7.5 5.5"/></svg><span>Me</span></a></nav>
  <a class="sec" href="./">News</a>
  <span class="sp"></span>
  <button class="theme" type="button" aria-label="Switch between light and dark" title="Light / dark">◐</button>
</header>
`;
const FOOT = `<footer class="foot">
  <p><b>About TwistMentor News.</b> Every article is written from official sources, mostly the World Cube Association (WCA), with the help of AI. A person checks and approves each article before it is published. Sources are listed under every article. If we get something wrong, we correct it and say so under the article.</p>
  <p>Results and competition data: World Cube Association. Graphics: TwistMentor. <a href="feed.xml">RSS feed</a> · <a href="../">TwistMentor app</a> · <a href="../#privacy">Privacy</a></p>
</footer>
<script src="news.js"></script>
</body>
</html>
`;

const STORIES = [['the-cube', 'All stories about the cube'], ['rubiks-cube-history', 'The history of the Rubik\'s Cube'], ['rubiks-cube-pop-culture', 'The Rubik\'s Cube in pop culture'], ['speedcubing', 'Speedcubing: the hobby and the sport'], ['rubiks-cube-world-record', 'The Rubik\'s Cube world record'], ['fastest-woman-rubiks-cube', 'The fastest woman on the Rubik\'s Cube']];
const card = (a, cls = '') => `<a class="card ${cls}" href="${a.slug}.html" data-k="${a.cat}">
  <span class="pic"><img src="${imgFile(a)}" alt="" width="1200" height="675" loading="lazy"></span>
  <span class="txt"><span class="kicker">${esc(a.kicker)}</span><span class="hl">${esc(a.title)}</span>${cls.includes('lead') || cls.includes('wide') ? `<span class="dek">${esc(a.dek)}</span>` : ''}<span class="meta">${tm(a.date)}</span></span>
</a>`;

function front() {
  const [lead, s1, s2, ...rest] = ARTICLES;
  const comps = COMPS.map(([d, n, p, id]) => { const [, m, day] = ymd(d); return `<a class="cmp" href="https://www.worldcubeassociation.org/competitions/${id}"><span class="dt"><b>${day}</b><small>${MON[m - 1]}</small></span><span class="b"><b>${esc(n)}</b><small>${esc(p)}</small></span></a>`; }).join('\n');
  const dates = DATES.map(([d, t, slug]) => `<a class="kd" href="${slug}.html">${tm(d)}<span>${esc(t)}</span></a>`).join('\n');
  const chips = ['all', ...Object.keys(CATS)].filter((k) => k === 'all' || ARTICLES.some((a) => a.cat === k)).map((k) => `<button class="chip${k === 'all' ? ' on' : ''}" type="button" data-f="${k}">${k === 'all' ? 'All' : CATS[k]}</button>`).join('');
  const ld = { '@context': 'https://schema.org', '@type': 'CollectionPage', name: 'TwistMentor News', url: NEWS, hasPart: ARTICLES.map((a) => ({ '@type': 'NewsArticle', headline: a.title, url: NEWS + a.slug + '.html', datePublished: a.date })) };
  return head({ title: 'News – TwistMentor', desc: 'Speedcubing news in plain words: competitions, records, rules and new puzzles, from official sources.', url: NEWS, image: shareImg(lead), extra: `\n<script type="application/ld+json">${JSON.stringify(ld)}</script>` }) + `<main class="wrap">
  <div class="mast"><h1>News</h1><p>${dlong(ARTICLES[0].date)} · Competitions, records, rules and new puzzles, from official sources.</p></div>
  <div class="chips" role="group" aria-label="Show only">${chips}</div>
  <div id="home">
  <section class="tops">
    ${card(lead, 'lead')}
    <div class="side">${card(s1, 'small')}${card(s2, 'small')}</div>
  </section>
  <div class="cols">
    <section class="more"><h2 class="sh">More news</h2>
      <div class="list">${rest.map((a) => card(a, 'wide')).join('\n')}</div>
    </section>
    <aside class="rail">
      <section class="box"><h2 class="sh">About the cube</h2><p class="boxsub">True stories about the cube: history, pop culture, speedcubing and the records.</p>${STORIES.map(([h, t]) => `<a class="kd" href="../${h}/"><span>${esc(t)}</span></a>`).join('\n')}</section>
      <section class="box"><h2 class="sh">${esc(BOX_TITLE)}</h2><p class="boxsub">${esc(REGION)}</p>${comps}<p class="src">Data: World Cube Association, ${COMPS_ASOF}</p></section>
      <section class="box"><h2 class="sh">Key dates</h2>${dates}</section>
    </aside>
  </div>
  </div>
  <section id="filtered" hidden><div class="list">${ARTICLES.map((a) => card(a, 'wide')).join('\n')}</div></section>
</main>
` + FOOT;
}

function article(a, i) {
  const url = NEWS + a.slug + '.html';
  const mins = Math.max(1, Math.round(words(a.body) / 200));
  const ld = { '@context': 'https://schema.org', '@type': 'NewsArticle', headline: a.title, description: a.dek, image: [shareImg(a)], datePublished: a.date, dateModified: a.modified || a.date, author: [{ '@type': 'Organization', name: 'TwistMentor News', url: NEWS }], publisher: { '@type': 'Organization', name: 'TwistMentor', url: BASE, logo: { '@type': 'ImageObject', url: BASE + 'icon-512.png' } }, mainEntityOfPage: url, articleSection: CATS[a.cat] };
  const others = ARTICLES.filter((b) => b !== a).slice(0, 3);
  return head({ title: a.title + ' – TwistMentor News', desc: a.dek, url, image: shareImg(a), type: 'article', extra: `\n<meta property="article:published_time" content="${a.date}">${a.modified ? `\n<meta property="article:modified_time" content="${a.modified}">` : ''}\n<meta property="article:section" content="${CATS[a.cat]}">\n<script type="application/ld+json">${JSON.stringify(ld)}</script>` }) + `<main class="wrap">
<article class="art">
  <div class="crumb"><a href="./">‹ News</a> · <span>${CATS[a.cat]}</span></div>
  <span class="kicker">${esc(a.kicker)}</span>
  <h1>${esc(a.title)}</h1>
  <p class="standfirst">${esc(a.dek)}</p>
  <p class="byline">TwistMentor News · ${tm(a.date, dlong(a.date))}${a.modified ? ` · Updated ${tm(a.modified)}` : ''} · ${mins} min read <button class="share" type="button" hidden>Share</button></p>
  <figure class="fig"><img src="${imgFile(a)}" alt="${esc(a.alt)}" width="1200" height="675"><figcaption>${esc(a.caption)}${credit(a)}</figcaption></figure>
  <div class="body">${a.body}
  ${a.facts ? `<div class="facts"><h2>At a glance</h2>${a.facts.map(([k, v]) => `<div><span>${esc(k)}</span><b>${esc(v)}</b></div>`).join('')}</div>` : ''}
  ${a.note ? `<p class="flag">${esc(a.note)}</p>` : ''}${a.correction ? `<p class="flag">${esc(a.correction)}</p>` : ''}
  ${a.links.length ? `<h2 class="sh">On TwistMentor</h2><div class="links">${a.links.map(([h, t, s]) => `<a href="${h}"><span>${esc(t)}<small>${esc(s)}</small></span><i>›</i></a>`).join('')}</div>` : ''}
  <h2 class="sh">Sources</h2>
  <ol class="sources">${a.sources.map(([t, u]) => `<li><a href="${u}" rel="noopener">${esc(t)}</a></li>`).join('')}</ol>
  ${a.data ? `<p class="data">${esc(a.data)}</p>` : ''}
  <p class="ai">Written with the help of AI from the sources above, then checked and approved by a person before publication.</p>
  </div>
</article>
<section class="next"><h2 class="sh">More news</h2><div class="grid3">${others.map((b) => card(b, 'small')).join('\n')}</div></section>
</main>
` + FOOT;
}

function feed() {
  const rfc = (iso) => new Date(iso).toUTCString();
  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
<channel>
<title>TwistMentor News</title>
<link>${NEWS}</link>
<atom:link href="${NEWS}feed.xml" rel="self" type="application/rss+xml"/>
<description>Speedcubing news in plain words, from official sources.</description>
<language>en</language>
<lastBuildDate>${rfc(ARTICLES[0].date)}</lastBuildDate>
${ARTICLES.map((a) => `<item><title>${esc(a.title)}</title><link>${NEWS}${a.slug}.html</link><guid>${NEWS}${a.slug}.html</guid><pubDate>${rfc(a.date)}</pubDate><category>${CATS[a.cat]}</category><description>${esc(a.dek)}</description></item>`).join('\n')}
</channel>
</rss>
`;
}


// base: the site address with a slash at the end. data: the content of tools/news-data.json.
// Returns a Map: file name inside news/ -> content. Writes nothing; pictures are plain files in news/img/.
export function newsPages(base, data) {
  BASE = base; NEWS = base + 'news/'; ARTICLES = data.articles; COMPS = data.comps; DATES = data.dates; REGION = data.region; COMPS_ASOF = data.compsAsOf;
  BOX_TITLE = data.compsTitle || 'Coming up near us';
  if (ARTICLES.length < 3) throw new Error('news: the front page needs at least 3 articles');
  const slugs = new Set();
  for (const a of ARTICLES) {
    if (!/^[a-z0-9-]+$/.test(a.slug) || a.slug === 'index' || slugs.has(a.slug)) throw new Error('news: bad or double address "' + a.slug + '"');
    slugs.add(a.slug);
    for (const k of ['cat', 'kicker', 'title', 'dek', 'date', 'img', 'alt', 'caption', 'body', 'links', 'sources']) if (a[k] === undefined) throw new Error('news: article "' + a.slug + '" has no ' + k);
    if (!CATS[a.cat]) throw new Error('news: article "' + a.slug + '" has an unknown kind "' + a.cat + '"');
  }
  const out = new Map();
  out.set('index.html', front());
  ARTICLES.forEach((a, i) => out.set(a.slug + '.html', article(a, i)));
  out.set('feed.xml', feed());
  return out;
}
