// The settings of the pre-made pages (tools/build.mjs). Change a line here, run `node tools/build.mjs`, upload.
// Nothing here is a secret, and nothing here names the owner.

// THE BASE ADDRESS: every canonical, hreflang, sitemap and social link starts with it.
// Today: the GitHub address. On the day of the move: 'https://twistmentor.com' (and set HOST to 'cloudflare').
export const SITE = 'https://twistmentor.com';

// where the site is served: 'github' (GitHub Pages: 404.html, no _headers/_redirects)
// or 'cloudflare' (Cloudflare Pages: also writes _headers and _redirects, see tools/build.mjs)
export const HOST = 'cloudflare';

// Languages that search engines may list. The other languages are built too and work for visitors,
// but say "noindex" and are left out of the sitemaps (site-plan §0 #7).
// 2026-12-22, the owner's decision: Spanish, Portuguese, Hindi and Japanese open without a native check;
// 2027-01-01, the owner's decision: German, Vietnamese and Chinese open too (machine-translated, no native check yet),
// so all 8 languages are open now.
// To close a language again: take its code out here.
export const INDEX_LANGS = process.env.TT_INDEX_LANGS ? process.env.TT_INDEX_LANGS.split(',') : ['en', 'de', 'es', 'pt', 'vi', 'hi', 'zh', 'ja', 'fr', 'pl', 'it']; // (TT_INDEX_LANGS: only for a test run)

// AI crawlers (GPTBot, ClaudeBot, PerplexityBot, Google-Extended ...): true = allowed in robots.txt, false = blocked.
export const AI_BOTS = true;

// Videos: true = nothing loads from YouTube until a visitor taps a video (the app already works this way).
export const VIDEOS_ON_TAP = true;

// Chinese: 'Hans' (Simplified). Only 'Hans' exists; Traditional would need its own translation.
export const ZH_SCRIPT = 'Hans';

// The trust pages (About, How we make this, Contact, Site notice) are drafts: they say "noindex" until the owner
// has written their own part and switched them on here, e.g. ['about', 'how'].
export const TRUST_PAGES_READY = ['about', 'how', 'contact'];

// Case pages (algs/pll/t-perm/ ...) are built for the batch-1 sets; a case page is listed in search only when it
// meets the quality bar (site-plan §1.3: a recognition tip and a note on why or how; 2+ algorithms).
export const CASE_BAR = { minAlgs: 2, needTip: true, needWhy: true };

// Pages that may never be listed (personal, or nothing to read without the app).
export const NOINDEX_PAGES = ['me', 'challenge', 'notfound'];
export const NOINDEX_TOOLS = ['FAV', 'GUIDE'];

// Upper bound for the number of files (Cloudflare Pages Free: 20,000); the check stops below it.
export const MAX_FILES = 19000;
