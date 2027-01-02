// Makes the pre-made pages: one HTML file per address and language, with the page's own title, description, main heading,
// text, pictures, links, canonical, hreflang, structured data; plus the sitemaps, robots.txt and 404.html.
// The app starts on top of each page and shows the same words (site-plan §1, real-pages-spec §5-7).
//   node tools/build.mjs            build everything into the project folder, then run the checks (tools/check-pages.mjs)
//   node tools/build.mjs --no-check build only
// Needs only the Node that is installed (no packages). The settings are in tools/site.mjs.
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import * as CFG from './site.mjs';
import * as ART from './articles.mjs';
import * as NEWS from './news.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const rd = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');
const SITE = CFG.SITE.replace(/\/+$/, '');
const SITE_PATH = new URL(SITE + '/').pathname; // '/twisttutor/' on GitHub, '/' on the own domain
const esc = (s) => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const arr = (x) => (Array.isArray(x) ? x : x ? [x] : []);

// ---------- the app's own data and code, run in a sandbox once per language ----------
const LOADER = rd('tt-load.js');
const DATA = [...new Set([...LOADER.matchAll(/'(data\/[a-z0-9]+\.js)'/g)].map((m) => m[1]))].filter((f) => f !== 'data/gear.js');
function sandbox(lang) {
  const store = {};
  const c = {
    console, TT_LANG_CODE: lang,
    localStorage: { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: (k) => { delete store[k]; } },
    navigator: { language: lang, languages: [lang] }, location: { href: 'https://example.invalid/', search: '', hash: '', pathname: '/' },
    matchMedia: () => ({ matches: false }), addEventListener() {}, setTimeout, clearTimeout,
  };
  c.window = c; c.self = c; c.globalThis = c;
  vm.createContext(c);
  const run = (f) => vm.runInContext(rd(f), c, { filename: f });
  run('i18n.js');
  if (lang !== 'en') { run('lang/' + lang + '.js'); run('lang/' + lang + '.gear.js'); }
  for (const f of DATA) run(f);
  for (const f of ['data/gear.js', 'data/site.js', 'routes.js', 'data/seo.js', 'cube.js', 'puzzles.js', 'print/picture.js']) run(f);
  c.TT_PICTURE.plain = true;
  return c;
}

// ---------- words of the pre-made pages that the app does not have (first drafts for the other languages) ----------
const UI = {
  en: { printHub: "Printable sheets", printLink: "Printable sheet (PDF)", onSheet: "What is on the sheet", openSheet: "Open the sheet to print it or save it as a PDF", sheetHow: "The sheet opens on a new page. Your browser's print window lets you print it or choose \"Save as PDF\". It fits A4 and US Letter paper.", moreSheets: "More printable sheets", allPrint: "Every set and course can be printed: open it in the app and tap Print.", sheetSet: ["{N} cases, each with a picture", "an algorithm for each case", "the cases in their groups, as on the site"], sheetCourse: ["every step of the course", "the pictures and algorithms of each step"], howWorks: 'How it works', home: 'Home', path: 'You are here', courses: 'Courses', algs: 'Algorithms', tools: 'Tools', gear: 'Buying guide', news: 'Cubing news', steps: 'The steps', step: 'Step', cases: 'cases', allSets: 'All algorithm sets', next: 'Next', prev: 'Previous', backCourse: 'Back to the whole course', allCases: 'All {X} cases', start: 'Start the course', openSet: 'Practise these cases', openTool: 'Open the tool', practise: 'Practise it in the trainer', moves: 'moves', algsOf: 'Algorithms for this case', more: 'Read the whole step', langs: 'This page in other languages', about: 'About', how: 'How we make this', contact: 'Contact', privacy: 'Privacy', notice: 'Site notice', nextLearn: 'What to learn next', setsOf: 'Algorithm sets', popular: 'Popular algorithm sets', group: 'Group', puzzles: 'Puzzles', products: 'Our picks', guides: 'Guides', rules: 'How we choose', methods: 'Methods', notation: 'Notation', words: 'Cube words explained', draft: 'Draft: the owner of the site writes this part.', report: 'Report a mistake', reportText: 'Reports are collected on GitHub, where you need a free account to send one.', learnMore: 'Courses for this puzzle', seeAll: 'See all', notFound: 'This page does not exist (any more). Here is where to go next:', letters: 'Letters', meaning: 'What it means', video: 'Watch the video in the app (it loads only when you tap it).', pictureOf: 'Picture of {X}' },
  de: { printHub: "Blätter zum Ausdrucken", printLink: "Blatt zum Ausdrucken (PDF)", onSheet: "Was auf dem Blatt steht", openSheet: "Blatt öffnen, um es auszudrucken oder als PDF zu speichern", sheetHow: "Das Blatt öffnet sich auf einer neuen Seite. Im Druckfenster deines Browsers kannst du es ausdrucken oder „Als PDF speichern“ wählen. Es passt auf A4 und US Letter.", moreSheets: "Weitere Blätter zum Ausdrucken", allPrint: "Jedes Set und jeden Kurs kannst du ausdrucken: öffne es in der App und tippe auf Drucken.", sheetSet: ["{N} Fälle, jeder mit einem Bild", "ein Algorithmus für jeden Fall", "die Fälle in ihren Gruppen, wie auf der Seite"], sheetCourse: ["jeder Schritt des Kurses", "die Bilder und Algorithmen jedes Schritts"], howWorks: 'So funktioniert es', home: 'Start', path: 'Du bist hier', courses: 'Kurse', algs: 'Algorithmen', tools: 'Werkzeuge', gear: 'Kaufratgeber', news: 'Cubing-News', steps: 'Die Schritte', step: 'Schritt', cases: 'Fälle', allSets: 'Alle Algorithmen-Sets', next: 'Weiter', prev: 'Zurück', backCourse: 'Zurück zum ganzen Kurs', allCases: 'Alle {X}-Fälle', start: 'Kurs starten', openSet: 'Diese Fälle üben', openTool: 'Werkzeug öffnen', practise: 'Im Trainer üben', moves: 'Züge', algsOf: 'Algorithmen für diesen Fall', more: 'Den ganzen Schritt lesen', langs: 'Diese Seite in anderen Sprachen', about: 'Über uns', how: 'So entsteht TwistMentor', contact: 'Kontakt', privacy: 'Datenschutz', notice: 'Impressum', nextLearn: 'Was du als Nächstes lernst', setsOf: 'Algorithmen-Sets', popular: 'Beliebte Algorithmen-Sets', group: 'Gruppe', puzzles: 'Puzzles', products: 'Unsere Empfehlungen', guides: 'Ratgeber', rules: 'So wählen wir aus', methods: 'Methoden', notation: 'Notation', words: 'Würfel-Wörter erklärt', draft: 'Entwurf: Diesen Teil schreibt der Betreiber der Seite.', report: 'Fehler melden', reportText: 'Meldungen werden auf GitHub gesammelt. Dafür brauchst du dort ein kostenloses Konto.', learnMore: 'Kurse für dieses Puzzle', seeAll: 'Alle ansehen', notFound: 'Diese Seite gibt es nicht (mehr). Hier geht es weiter:', letters: 'Buchstaben', meaning: 'Bedeutung', video: 'Das Video gibt es in der App (es lädt erst, wenn du es antippst).', pictureOf: 'Bild von {X}' },
  es: { printHub: "Hojas para imprimir", printLink: "Hoja para imprimir (PDF)", onSheet: "Qué hay en la hoja", openSheet: "Abre la hoja para imprimirla o guardarla como PDF", sheetHow: "La hoja se abre en una página nueva. La ventana de impresión de tu navegador te deja imprimirla o elegir «Guardar como PDF». Cabe en A4 y en carta.", moreSheets: "Más hojas para imprimir", allPrint: "Puedes imprimir cada set y cada curso: ábrelo en la app y toca Imprimir.", sheetSet: ["{N} casos, cada uno con una imagen", "un algoritmo para cada caso", "los casos en sus grupos, como en el sitio"], sheetCourse: ["cada paso del curso", "las imágenes y los algoritmos de cada paso"], howWorks: 'Cómo funciona', home: 'Inicio', path: 'Estás aquí', courses: 'Cursos', algs: 'Algoritmos', tools: 'Herramientas', gear: 'Guía de compra', news: 'Noticias de cubos', steps: 'Los pasos', step: 'Paso', cases: 'casos', allSets: 'Todos los sets de algoritmos', next: 'Siguiente', prev: 'Anterior', backCourse: 'Volver al curso completo', allCases: 'Todos los casos de {X}', start: 'Empezar el curso', openSet: 'Practicar estos casos', openTool: 'Abrir la herramienta', practise: 'Practícalo en el entrenador', moves: 'movimientos', algsOf: 'Algoritmos para este caso', more: 'Leer el paso completo', langs: 'Esta página en otros idiomas', about: 'Sobre nosotros', how: 'Cómo hacemos TwistMentor', contact: 'Contacto', privacy: 'Privacidad', notice: 'Aviso legal', nextLearn: 'Qué aprender después', setsOf: 'Sets de algoritmos', popular: 'Sets de algoritmos populares', group: 'Grupo', puzzles: 'Puzles', products: 'Nuestras recomendaciones', guides: 'Guías', rules: 'Cómo elegimos', methods: 'Métodos', notation: 'Notación', words: 'Palabras del cubo explicadas', draft: 'Borrador: esta parte la escribe el responsable del sitio.', report: 'Avisar de un error', reportText: 'Los avisos se recogen en GitHub, donde necesitas una cuenta gratuita para enviar uno.', learnMore: 'Cursos para este puzle', seeAll: 'Ver todo', notFound: 'Esta página no existe (ya). Puedes seguir aquí:', letters: 'Letras', meaning: 'Qué significa', video: 'El vídeo está en la app (solo se carga cuando lo tocas).', pictureOf: 'Imagen de {X}' },
  pt: { printHub: "Folhas para imprimir", printLink: "Folha para imprimir (PDF)", onSheet: "O que tem na folha", openSheet: "Abra a folha para imprimir ou salvar como PDF", sheetHow: "A folha abre numa página nova. A janela de impressão do seu navegador deixa você imprimir ou escolher \"Salvar como PDF\". Ela cabe em A4 e Carta.", moreSheets: "Mais folhas para imprimir", allPrint: "Você pode imprimir cada set e cada curso: abra no app e toque em Imprimir.", sheetSet: ["{N} casos, cada um com uma imagem", "um algoritmo para cada caso", "os casos nos seus grupos, como no site"], sheetCourse: ["cada passo do curso", "as imagens e os algoritmos de cada passo"], howWorks: 'Como funciona', home: 'Início', path: 'Você está aqui', courses: 'Cursos', algs: 'Algoritmos', tools: 'Ferramentas', gear: 'Guia de compra', news: 'Notícias de cubo', steps: 'Os passos', step: 'Passo', cases: 'casos', allSets: 'Todos os sets de algoritmos', next: 'Próximo', prev: 'Anterior', backCourse: 'Voltar ao curso completo', allCases: 'Todos os casos de {X}', start: 'Começar o curso', openSet: 'Praticar estes casos', openTool: 'Abrir a ferramenta', practise: 'Pratique no treinador', moves: 'movimentos', algsOf: 'Algoritmos para este caso', more: 'Ler o passo inteiro', langs: 'Esta página em outros idiomas', about: 'Sobre', how: 'Como fazemos o TwistMentor', contact: 'Contato', privacy: 'Privacidade', notice: 'Informações legais', nextLearn: 'O que aprender depois', setsOf: 'Sets de algoritmos', popular: 'Sets de algoritmos populares', group: 'Grupo', puzzles: 'Quebra-cabeças', products: 'Nossas indicações', guides: 'Guias', rules: 'Como escolhemos', methods: 'Métodos', notation: 'Notação', words: 'Palavras do cubo explicadas', draft: 'Rascunho: esta parte é escrita pelo responsável do site.', report: 'Avisar sobre um erro', reportText: 'Os avisos são reunidos no GitHub, onde você precisa de uma conta grátis para enviar um.', learnMore: 'Cursos para este quebra-cabeça', seeAll: 'Ver tudo', notFound: 'Esta página não existe (mais). Continue por aqui:', letters: 'Letras', meaning: 'O que significa', video: 'O vídeo está no app (ele só carrega quando você toca).', pictureOf: 'Imagem de {X}' },
  vi: { printHub: "Bảng để in", printLink: "Bảng để in (PDF)", onSheet: "Trong bảng có gì", openSheet: "Mở bảng để in hoặc lưu thành PDF", sheetHow: "Bảng mở ở một trang mới. Cửa sổ in của trình duyệt cho bạn in ra hoặc chọn \"Lưu thành PDF\". Bảng vừa khổ A4 và Letter.", moreSheets: "Thêm bảng để in", allPrint: "Bạn có thể in mọi bộ công thức và mọi khóa học: mở trong ứng dụng và chạm In.", sheetSet: ["{N} trường hợp, mỗi trường hợp có một hình", "một công thức cho mỗi trường hợp", "các trường hợp theo nhóm, giống trên trang"], sheetCourse: ["mọi bước của khóa học", "hình và công thức của mỗi bước"], howWorks: 'Cách dùng', home: 'Trang chủ', path: 'Bạn đang ở đây', courses: 'Khóa học', algs: 'Công thức', tools: 'Công cụ', gear: 'Hướng dẫn mua', news: 'Tin tức rubik', steps: 'Các bước', step: 'Bước', cases: 'trường hợp', allSets: 'Tất cả bộ công thức', next: 'Tiếp', prev: 'Trước', backCourse: 'Quay lại cả khóa học', allCases: 'Tất cả trường hợp {X}', start: 'Bắt đầu khóa học', openSet: 'Luyện các trường hợp này', openTool: 'Mở công cụ', practise: 'Luyện với công cụ luyện tập', moves: 'bước xoay', algsOf: 'Công thức cho trường hợp này', more: 'Đọc cả bước', langs: 'Trang này bằng ngôn ngữ khác', about: 'Giới thiệu', how: 'Cách chúng tôi làm TwistMentor', contact: 'Liên hệ', privacy: 'Quyền riêng tư', notice: 'Thông tin pháp lý', nextLearn: 'Nên học gì tiếp theo', setsOf: 'Bộ công thức', popular: 'Bộ công thức phổ biến', group: 'Nhóm', puzzles: 'Các khối xoay', products: 'Gợi ý của chúng tôi', guides: 'Hướng dẫn', rules: 'Cách chúng tôi chọn', methods: 'Phương pháp', notation: 'Ký hiệu', words: 'Giải thích từ ngữ rubik', draft: 'Bản nháp: phần này do chủ trang viết.', report: 'Báo lỗi', reportText: 'Báo lỗi được thu thập trên GitHub, bạn cần một tài khoản miễn phí ở đó để gửi.', learnMore: 'Khóa học cho khối này', seeAll: 'Xem tất cả', notFound: 'Trang này không tồn tại (nữa). Bạn có thể đi tiếp ở đây:', letters: 'Chữ', meaning: 'Ý nghĩa', video: 'Video có trong ứng dụng (chỉ tải khi bạn chạm vào).', pictureOf: 'Hình {X}' },
  hi: { printHub: "प्रिंट करने वाली शीट", printLink: "प्रिंट करने वाली शीट (PDF)", onSheet: "शीट पर क्या है", openSheet: "प्रिंट करने या PDF के रूप में सेव करने के लिए शीट खोलें", sheetHow: "शीट एक नए पेज पर खुलती है। आपके ब्राउज़र की प्रिंट विंडो में आप इसे प्रिंट कर सकते हैं या \"PDF के रूप में सेव करें\" चुन सकते हैं। यह A4 और US Letter पर आती है।", moreSheets: "और प्रिंट करने वाली शीट", allPrint: "हर सेट और हर कोर्स प्रिंट हो सकता है: उसे ऐप में खोलें और प्रिंट पर टैप करें।", sheetSet: ["{N} केस, हर एक की तस्वीर के साथ", "हर केस के लिए एक एल्गोरिदम", "केस अपने समूहों में, जैसे साइट पर"], sheetCourse: ["कोर्स का हर चरण", "हर चरण की तस्वीरें और एल्गोरिदम"], howWorks: 'यह कैसे काम करता है', home: 'होम', path: 'आप यहाँ हैं', courses: 'कोर्स', algs: 'एल्गोरिदम', tools: 'टूल', gear: 'खरीदने की गाइड', news: 'क्यूबिंग समाचार', steps: 'कदम', step: 'कदम', cases: 'केस', allSets: 'सभी एल्गोरिदम सेट', next: 'आगे', prev: 'पीछे', backCourse: 'पूरे कोर्स पर वापस', allCases: 'सभी {X} केस', start: 'कोर्स शुरू करें', openSet: 'इन केस का अभ्यास करें', openTool: 'टूल खोलें', practise: 'ट्रेनर में अभ्यास करें', moves: 'मूव', algsOf: 'इस केस के एल्गोरिदम', more: 'पूरा कदम पढ़ें', langs: 'यह पेज दूसरी भाषाओं में', about: 'हमारे बारे में', how: 'हम TwistMentor कैसे बनाते हैं', contact: 'संपर्क', privacy: 'प्राइवेसी', notice: 'साइट जानकारी', nextLearn: 'आगे क्या सीखें', setsOf: 'एल्गोरिदम सेट', popular: 'लोकप्रिय एल्गोरिदम सेट', group: 'समूह', puzzles: 'पज़ल', products: 'हमारे सुझाव', guides: 'गाइड', rules: 'हम कैसे चुनते हैं', methods: 'तरीके', notation: 'नोटेशन', words: 'क्यूब के शब्द समझें', draft: 'ड्राफ़्ट: यह हिस्सा साइट के मालिक लिखेंगे।', report: 'गलती बताएँ', reportText: 'गलतियों की रिपोर्ट GitHub पर जमा होती है, भेजने के लिए वहाँ मुफ़्त अकाउंट चाहिए।', learnMore: 'इस पज़ल के कोर्स', seeAll: 'सब देखें', notFound: 'यह पेज मौजूद नहीं है (अब)। यहाँ से आगे बढ़ें:', letters: 'अक्षर', meaning: 'मतलब', video: 'वीडियो ऐप में है (यह तभी लोड होता है जब आप उसे टैप करें)।', pictureOf: '{X} का चित्र' },
  zh: { printHub: "打印表", printLink: "打印表（PDF）", onSheet: "表上有什么", openSheet: "打开打印表，打印或保存为PDF", sheetHow: "打印表会在新页面打开。在浏览器的打印窗口里，你可以打印，或选择“另存为PDF”。适合A4和US Letter纸。", moreSheets: "更多打印表", allPrint: "每个公式集和课程都可以打印：在应用里打开它，点“打印”。", sheetSet: ["{N}个情况，每个都有图片", "每个情况一个公式", "情况按组排列，和网站上一样"], sheetCourse: ["课程的每一步", "每一步的图片和公式"], howWorks: '使用方法', home: '首页', path: '当前位置', courses: '教程', algs: '公式', tools: '工具', gear: '选购指南', news: '魔方新闻', steps: '步骤', step: '第', cases: '种情况', allSets: '全部公式集', next: '下一个', prev: '上一个', backCourse: '返回完整教程', allCases: '全部{X}情况', start: '开始教程', openSet: '练习这些情况', openTool: '打开工具', practise: '在训练器里练习', moves: '步', algsOf: '这种情况的公式', more: '阅读完整步骤', langs: '本页的其他语言版本', about: '关于', how: '我们如何制作TwistMentor', contact: '联系', privacy: '隐私', notice: '网站信息', nextLearn: '接下来学什么', setsOf: '公式集', popular: '热门公式集', group: '组', puzzles: '魔方种类', products: '我们的推荐', guides: '指南', rules: '我们如何挑选', methods: '方法', notation: '公式符号', words: '魔方术语解释', draft: '草稿：这部分由网站负责人撰写。', report: '报告错误', reportText: '错误报告收集在GitHub上，需要一个免费账号才能提交。', learnMore: '这种魔方的教程', seeAll: '查看全部', notFound: '这个页面不存在（了）。你可以从这里继续：', letters: '字母', meaning: '含义', video: '视频在应用里（点一下才会加载）。', pictureOf: '{X}的图片' },
  ja: { printHub: "印刷できるシート", printLink: "印刷できるシート（PDF）", onSheet: "シートに載っているもの", openSheet: "シートを開いて印刷する、またはPDFとして保存する", sheetHow: "シートは新しいページで開きます。ブラウザーの印刷画面で、印刷するか「PDFとして保存」を選べます。A4とUSレターに合います。", moreSheets: "ほかの印刷できるシート", allPrint: "すべての手順セットとコースを印刷できます。アプリで開いて「印刷」をタップしてください。", sheetSet: ["{N}ケース、それぞれに図", "各ケースの手順", "サイトと同じグループ分け"], sheetCourse: ["コースのすべてのステップ", "各ステップの図と手順"], howWorks: '使い方', home: 'ホーム', path: '現在地', courses: 'コース', algs: '手順', tools: 'ツール', gear: '選び方ガイド', news: 'キューブニュース', steps: 'ステップ', step: 'ステップ', cases: 'パターン', allSets: '全手順セット', next: '次へ', prev: '前へ', backCourse: 'コース全体に戻る', allCases: '{X}の全パターン', start: 'コースを始める', openSet: 'これらのパターンを練習', openTool: 'ツールを開く', practise: 'トレーナーで練習', moves: '手', algsOf: 'このパターンの手順', more: 'ステップ全体を読む', langs: 'このページの他の言語', about: 'TwistMentorについて', how: 'TwistMentorの作り方', contact: 'お問い合わせ', privacy: 'プライバシー', notice: '運営者情報', nextLearn: '次に学ぶこと', setsOf: '手順セット', popular: '人気の手順セット', group: 'グループ', puzzles: 'パズル', products: 'おすすめ', guides: 'ガイド', rules: '選定方法', methods: '解法', notation: '回転記号', words: 'キューブ用語の説明', draft: '下書き：この部分はサイトの運営者が書きます。', report: '間違いを報告', reportText: '報告はGitHubで集めています。送るには無料のアカウントが必要です。', learnMore: 'このパズルのコース', seeAll: 'すべて見る', notFound: 'このページは存在しません。こちらからどうぞ：', letters: '記号', meaning: '意味', video: '動画はアプリにあります（タップしたときだけ読み込まれます）。', pictureOf: '{X}の図' },
  fr: { printHub: "Fiches à imprimer", printLink: "Fiche à imprimer (PDF)", onSheet: "Ce qu'il y a sur la fiche", openSheet: "Ouvre la fiche pour l'imprimer ou l'enregistrer en PDF", sheetHow: "La fiche s'ouvre sur une nouvelle page. La fenêtre d'impression de ton navigateur te permet de l'imprimer ou de choisir « Enregistrer au format PDF ». Elle tient sur du papier A4 et US Letter.", moreSheets: "Plus de fiches à imprimer", allPrint: "Chaque série et chaque cours peut être imprimé : ouvre-le dans l'appli et touche Imprimer.", sheetSet: ["{N} cas, chacun avec une image","un algorithme pour chaque cas","les cas dans leurs groupes, comme sur le site"], sheetCourse: ["chaque étape du cours","les images et les algorithmes de chaque étape"], howWorks: "Comment ça marche", home: "Accueil", path: "Tu es ici", courses: "Cours", algs: "Algorithmes", tools: "Outils", gear: "Guide d'achat", news: "Actus du cube", steps: "Les étapes", step: "Étape", cases: "cas", allSets: "Toutes les séries d'algorithmes", next: "Suivant", prev: "Précédent", backCourse: "Retour au cours entier", allCases: "Tous les cas {X}", start: "Commencer le cours", openSet: "S'entraîner à ces cas", openTool: "Ouvrir l'outil", practise: "S'entraîner avec l'entraîneur", moves: "mouvements", algsOf: "Algorithmes pour ce cas", more: "Lire toute l'étape", langs: "Cette page dans d'autres langues", about: "À propos", how: "Comment nous faisons le site", contact: "Contact", privacy: "Confidentialité", notice: "Mentions légales", nextLearn: "Quoi apprendre ensuite", setsOf: "Séries d'algorithmes", popular: "Séries d'algorithmes populaires", group: "Groupe", puzzles: "Casse-tête", products: "Nos choix", guides: "Guides", rules: "Comment nous choisissons", methods: "Méthodes", notation: "Notation", words: "Les mots du cube expliqués", draft: "Brouillon : le propriétaire du site écrit cette partie.", report: "Signaler une erreur", reportText: "Les signalements sont réunis sur GitHub. Il te faut un compte gratuit pour en envoyer un.", learnMore: "Cours pour ce casse-tête", seeAll: "Tout voir", notFound: "Cette page n'existe pas (ou plus). Voici où aller ensuite :", letters: "Lettres", meaning: "Ce que ça veut dire", video: "Regarde la vidéo dans l'appli (elle se charge seulement quand tu la touches).", pictureOf: "Image de {X}" },
  pl: { printHub: "Arkusze do druku", printLink: "Arkusz do druku (PDF)", onSheet: "Co jest na arkuszu", openSheet: "Otwórz arkusz, żeby go wydrukować albo zapisać jako PDF", sheetHow: "Arkusz otwiera się na nowej stronie. W oknie drukowania przeglądarki możesz go wydrukować albo wybrać „Zapisz jako PDF”. Pasuje do papieru A4 i US Letter.", moreSheets: "Więcej arkuszy do druku", allPrint: "Każdy zestaw i każdy kurs można wydrukować: otwórz go w aplikacji i dotknij Drukuj.", sheetSet: ["wszystkie przypadki ({N}), każdy z obrazkiem","algorytm do każdego przypadku","przypadki w grupach, tak jak na stronie"], sheetCourse: ["każdy krok kursu","obrazki i algorytmy każdego kroku"], howWorks: "Jak to działa", home: "Start", path: "Jesteś tutaj", courses: "Kursy", algs: "Algorytmy", tools: "Narzędzia", gear: "Poradnik zakupowy", news: "Wiadomości o kostkach", steps: "Kroki", step: "Krok", cases: ["przypadek","przypadki","przypadków"], allSets: "Wszystkie zestawy algorytmów", next: "Dalej", prev: "Wstecz", backCourse: "Wróć do całego kursu", allCases: "Wszystkie przypadki {X}", start: "Zacznij kurs", openSet: "Ćwicz te przypadki", openTool: "Otwórz narzędzie", practise: "Ćwicz w trenerze", moves: ["ruch","ruchy","ruchów"], algsOf: "Algorytmy do tego przypadku", more: "Przeczytaj cały krok", langs: "Ta strona w innych językach", about: "O nas", how: "Jak tworzymy stronę", contact: "Kontakt", privacy: "Prywatność", notice: "Nota prawna", nextLearn: "Czego uczyć się dalej", setsOf: "Zestawy algorytmów", popular: "Popularne zestawy algorytmów", group: "Grupa", puzzles: "Łamigłówki", products: "Nasze typy", guides: "Poradniki", rules: "Jak wybieramy", methods: "Metody", notation: "Notacja", words: "Słowa o kostce wyjaśnione", draft: "Szkic: tę część pisze właściciel strony.", report: "Zgłoś błąd", reportText: "Zgłoszenia zbieramy na GitHubie. Żeby wysłać zgłoszenie, potrzebujesz tam darmowego konta.", learnMore: "Kursy do tej łamigłówki", seeAll: "Zobacz wszystko", notFound: "Ta strona (już) nie istnieje. Tutaj możesz iść dalej:", letters: "Litery", meaning: "Co to znaczy", video: "Obejrzyj film w aplikacji (ładuje się dopiero, gdy go dotkniesz).", pictureOf: "Obrazek: {X}" },
  it: { printHub: "Schede da stampare", printLink: "Scheda da stampare (PDF)", onSheet: "Cosa c'è sulla scheda", openSheet: "Apri la scheda per stamparla o salvarla in PDF", sheetHow: "La scheda si apre in una nuova pagina. Dalla finestra di stampa del browser puoi stamparla o scegliere \"Salva come PDF\". Va bene per fogli A4 e US Letter.", moreSheets: "Altre schede da stampare", allPrint: "Ogni set e ogni corso si può stampare: aprilo nell'app e tocca Stampa.", sheetSet: ["{N} casi, ognuno con un'immagine","un algoritmo per ogni caso","i casi nei loro gruppi, come sul sito"], sheetCourse: ["ogni passo del corso","le immagini e gli algoritmi di ogni passo"], howWorks: "Come funziona", home: "Home", path: "Sei qui", courses: "Corsi", algs: "Algoritmi", tools: "Strumenti", gear: "Guida all'acquisto", news: "Notizie sul cubo", steps: "I passi", step: "Passo", cases: "casi", allSets: "Tutti i set di algoritmi", next: "Avanti", prev: "Indietro", backCourse: "Torna a tutto il corso", allCases: "Tutti i casi {X}", start: "Inizia il corso", openSet: "Allenati con questi casi", openTool: "Apri lo strumento", practise: "Allenati con l'allenatore", moves: "mosse", algsOf: "Algoritmi per questo caso", more: "Leggi tutto il passo", langs: "Questa pagina in altre lingue", about: "Chi siamo", how: "Come facciamo il sito", contact: "Contatti", privacy: "Privacy", notice: "Note legali", nextLearn: "Cosa imparare dopo", setsOf: "Set di algoritmi", popular: "Set di algoritmi più usati", group: "Gruppo", puzzles: "Rompicapo", products: "Le nostre scelte", guides: "Guide", rules: "Come scegliamo", methods: "Metodi", notation: "Notazione", words: "Le parole del cubo spiegate", draft: "Bozza: questa parte la scrive il proprietario del sito.", report: "Segnala un errore", reportText: "Le segnalazioni vengono raccolte su GitHub. Per inviarne una ti serve un account gratuito.", learnMore: "Corsi per questo rompicapo", seeAll: "Vedi tutto", notFound: "Questa pagina non esiste (più). Ecco dove andare adesso:", letters: "Lettere", meaning: "Cosa significa", video: "Guarda il video nell'app (si carica solo quando lo tocchi).", pictureOf: "Immagine di {X}" },
};
// a count with its noun: "21 cases"; a language whose noun changes with the number gives three forms (pl: 1 / 2-4 / 5+)
const countWord = (n, w) => n + ' ' + (Array.isArray(w) ? w[n === 1 ? 0 : n % 10 >= 2 && n % 10 <= 4 && !(n % 100 >= 12 && n % 100 <= 14) ? 1 : 2] : w);
const OG_LOCALE = { en: 'en_US', de: 'de_DE', es: 'es_ES', pt: 'pt_BR', vi: 'vi_VN', hi: 'hi_IN', zh: 'zh_CN', ja: 'ja_JP', fr: 'fr_FR', pl: 'pl_PL', it: 'it_IT' };
// "How it works" on the tool pages: sentences the app itself shows in these tools (so they are already translated and true)
const TOOL_HOW = {
  TIMER: ['Hold Space (or hold the mouse here), release to start', 'In most events you do five solves. The best and the worst are left out, and the average of the other three is your result. One DNF is simply your worst solve; two make the whole average a DNF.', 'Averages leave out the best and the worst 5 % of the times (one of each up to 12 times). Mean of 3 counts every time.'],
  FULL: ['Hold your puzzle any way you like and keep it that way. Pick a colour, then tap every sticker of that colour. Drag the puzzle to see the other sides. Tap a sticker again to clear it.', 'The shortest way to solve your puzzle. Press Play, or go move by move with Next and copy each turn. Hold the puzzle exactly as you entered it and do not turn the whole puzzle while you follow.', 'The solution uses the official letters, the same ones as the scrambles in the timer.'],
  SOLVER: ['Only the first step: the shortest way to make the white cross.', 'Hold your puzzle any way you like and keep it that way. Pick a colour, then tap every sticker of that colour. Drag the puzzle to see the other sides. Tap a sticker again to clear it.'],
  TRAIN: ['Tap a case to watch it. Press ＋ Add to learning on the ones you want to remember. The Trainer will then quiz you on them.', 'The Trainer shows a case. Solve it from memory, then rate yourself. Hard cases come back sooner.'],
  DRILL: ['Learn what letters like R and U′ mean by turning along.', 'Each letter turns one part of the puzzle. Step 1 of the course for this puzzle explains the letters.'],
  PLAY: ['A cube on the screen to turn and try things.', 'Turn the puzzle yourself. Drag a sticker the way the row should turn. Drag outside the puzzle to look around it.'],
  ANALYZE: ['Type or paste a 3x3 solve: the scramble and the turns you did. The cube replays it and shows how many turns each step of CFOP took.', 'Leave a space between the turns. Notes after // are skipped, so you can write "// cross" at the end of a line.'],
};
const TOOL_ORDER = ['TIMER', 'FULL', 'SOLVER', 'TRAIN', 'DRILL', 'PLAY', 'ANALYZE', 'GUIDE', 'FAV'];
const POPULAR = ['F2L', '2-Look-OLL', '2-Look-PLL', 'OLL', 'PLL', 'CLL', 'COLL', 'ZBLL'];
const REPORT_AT = (/const REPORT_AT = '([^']+)'/.exec(rd('app.js')) || [])[1] || '';

// ---------- versions of the files (content hashes) for ?v= ----------
const hashOf = (f) => crypto.createHash('sha1').update(fs.readFileSync(path.join(ROOT, f))).digest('hex').slice(0, 8);
// the start files joined into bundles (bundle/*.js); the map goes into tt-load.js, which uses it unless ?tt-dev is in the address
// smaller bundles without a minifier: drop lines that are only a comment, blank lines and the indentation in front of code
// (not inside a multi-line `template string`; the build checks that the result is still valid JavaScript)
function slim(src) {
  const out = []; let tpl = false;
  for (const line of src.split('\n')) {
    if (tpl) { out.push(line); if (/^\s*`/.test(line)) tpl = false; continue; }
    const t = line.trim();
    if (!t || t.startsWith('//')) continue;
    out.push(t);
    if (/=\s*`[^`]*$/.test(t)) tpl = true;
  }
  return out.join('\n');
}
function srcParts() { const c = { TT_MEASURE: true, location: { search: '' } }; c.window = c; vm.createContext(c); vm.runInContext(rd('tt-load.js'), c); return c.TT_SRC_PARTS; }
function writeBundles() {
  const P = srcParts(), own = (k) => P[k].filter((f) => f.charAt(0) !== '{' && f !== 'i18n.js');
  const start = own('start'), cut = start.indexOf('data/site.js') + 1;
  const groups = { // the data is one bundle shared by the app and the print sheet; each part adds its own code
    'bundle/data.js': start.slice(0, cut),
    'bundle/app.js': start.slice(cut),
    'bundle/print.js': own('print').filter((f) => !start.slice(0, cut).includes(f)),
    'bundle/scan.js': own('scan'),
    'bundle/solve.js': own('solve'),
  };
  for (const [file, files] of Object.entries(groups)) {
    const body = '// Made by tools/build.mjs from ' + files.length + ' files. Do not edit: change the files themselves and run the build.\n' +
      files.map((f) => slim(rd(f)) + '\n;').join('\n');
    new vm.Script(body, { filename: file }); // a mistake of slim() stops the build here
    fs.mkdirSync(path.join(ROOT, 'bundle'), { recursive: true });
    const p = path.join(ROOT, file);
    if (!fs.existsSync(p) || fs.readFileSync(p, 'utf8') !== body) fs.writeFileSync(p, body);
  }
  const map = {};
  const use = { start: ['bundle/data.js', 'bundle/app.js'], print: ['bundle/data.js', 'bundle/print.js'], scan: ['bundle/scan.js'], solve: ['bundle/solve.js'] };
  for (const k of Object.keys(use)) map[k] = use[k].map((file) => ({ file, files: groups[file] }));
  const L = rd('tt-load.js'), next = L.replace(/\/\*B\*\/[\s\S]*?\/\*B\*\//, '/*B*/' + JSON.stringify(map) + '/*B*/');
  if (next !== L) fs.writeFileSync(path.join(ROOT, 'tt-load.js'), next);
  return { start: use.start, files: Object.keys(groups) };
}
// every versioned file also at v/<its hash>/<file>: the version is part of the path, so _headers can give exactly these files
// (and no file without a version) a lifetime of one year. Copies of the current versions only; the folder is the build's own.
const VDIR = 'v';
const vPath = (f, h) => VDIR + '/' + h + '/' + f;
function writeMirror(V) {
  const want = new Set(Object.entries(V).map(([f, h]) => vPath(f, h)));
  for (const p of want) {
    const to = path.join(ROOT, p), from = path.join(ROOT, p.split('/').slice(2).join('/'));
    if (!fs.existsSync(to)) { fs.mkdirSync(path.dirname(to), { recursive: true }); fs.copyFileSync(from, to); }
  }
  const walk = (d) => (fs.existsSync(d) ? fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)])) : []);
  for (const abs of walk(path.join(ROOT, VDIR))) {
    const rel = path.relative(ROOT, abs).split(path.sep).join('/');
    if (!want.has(rel)) fs.unlinkSync(abs);
  }
  const prune = (d) => { if (!fs.existsSync(d)) return; for (const e of fs.readdirSync(d, { withFileTypes: true })) if (e.isDirectory()) prune(path.join(d, e.name)); if (d !== path.join(ROOT, VDIR) && fs.readdirSync(d).length === 0) fs.rmdirSync(d); };
  prune(path.join(ROOT, VDIR));
}
function writeVersions() {
  const map = writeBundles(), P = srcParts(), all = new Set();
  for (const k of Object.keys(P)) for (const f of P[k]) if (f.charAt(0) !== '{') all.add(f);
  for (const f of map.files) all.add(f);
  for (const l of ['de', 'es', 'pt', 'vi', 'hi', 'zh', 'ja', 'fr', 'pl', 'it']) { all.add('lang/' + l + '.js'); all.add('lang/' + l + '.gear.js'); }
  const V = {};
  all.add('app.css');
  for (const f of [...all].sort()) if (fs.existsSync(path.join(ROOT, f))) V[f] = hashOf(f);
  writeMirror(V);
  const L = rd('tt-load.js'), next = L.replace(/\/\*V\*\/[\s\S]*?\/\*V\*\//, '/*V*/' + JSON.stringify(V) + '/*V*/');
  if (next !== L) fs.writeFileSync(path.join(ROOT, 'tt-load.js'), next);
  return { 'tt-load.js': hashOf('tt-load.js'), 'app.css': hashOf('app.css'), V, start: map.start };
}

// ---------- one page ----------
const SHELL = rd('tools/shell.html');
const fileOf = (p) => (p === '' ? 'index.html' : p + 'index.html');
function relTo(from, to) { // a link from page `from` (folder path) to page `to`, relative, so it works in any folder
  const depth = from.split('/').filter(Boolean).length;
  return ('../'.repeat(depth) + to) || './';
}

function buildAll() {
  const VV = writeVersions();
  const out = new Map(); // file -> html
  const pages = []; // { lang, path, index, title, description, canonical, alternates }
  const ctxs = {};
  for (const lang of CFG.INDEX_LANGS.concat(['en', 'de', 'es', 'pt', 'vi', 'hi', 'zh', 'ja', 'fr', 'pl', 'it'])) if (!ctxs[lang]) ctxs[lang] = sandbox(lang);
  const LANGS = ctxs.en.TT_ROUTES.LANGS;
  const routesOf = (c) => { const RT = c.TT_ROUTES.make(c.TT_SITE); RT.gearPaths(c.GEAR); return RT; };
  // which pages may be listed: the same rule in every language, so hreflang only names pages that are listed
  const enRT = routesOf(ctxs.en);
  const casePasses = (s, k) => (k.a || []).length >= CFG.CASE_BAR.minAlgs && (!CFG.CASE_BAR.needTip || !!k.h) && (!CFG.CASE_BAR.needWhy || !!k.why);
  // a step of another course that repeats a step of the 3x3 beginner course almost word for word (the big cubes are finished
  // like a 3x3): the page stays for learners (every course stands alone) but is not listed in search (noindex, follow), so
  // Google sees one page per text. Measured on the step's own text with the cube names taken out: 5-word runs, >= 85% shared.
  const stepWords = (g) => (g.t || []).concat((g.c || []).map((k) => (k.n || '') + ' ' + (k.h || ''))).join(' ')
    .replace(/\b\d+x\d+\b/g, 'NxN').toLowerCase().replace(/[^a-z0-9 ]+/g, ' ').split(/\s+/).filter(Boolean);
  const runs = (w) => { const x = new Set(); for (let i = 0; i + 5 <= w.length; i++) x.add(w.slice(i, i + 5).join(' ')); return x; };
  const base3 = ctxs.en.TT_SITE.COURSES.find((c) => (c.id || 'Beginner') === 'Beginner');
  const base3Runs = base3.g.map((g) => runs(stepWords(g)));
  const repeats3x3 = (r) => {
    if (r.kind !== 'step' || (r.course.id || 'Beginner') === 'Beginner') return false; // by id: each language has its own course objects
    const a = runs(stepWords(r.step)); if (a.size < 20) return false;
    return base3Runs.some((b) => { let n = 0; for (const x of a) if (b.has(x)) n++; return n / a.size >= 0.85; });
  };
  const indexable = (r) => {
    if (repeats3x3(r)) return false;
    if (r.kind === 'case') return casePasses(r.set, r.kase);
    if (r.kind === 'tool') return !CFG.NOINDEX_TOOLS.includes(r.tool);
    if (r.kind === 'page') {
      if (CFG.NOINDEX_PAGES.includes(r.page)) return false;
      if (['about', 'how', 'contact', 'notice'].includes(r.page)) return CFG.TRUST_PAGES_READY.includes(r.page);
    }
    return true;
  };
  const listed = (lang, r) => CFG.INDEX_LANGS.includes(lang) && indexable(r);

  for (const lang of LANGS) {
    const c = ctxs[lang], RT = routesOf(c), R = c.TT_ROUTES, S = c.TT_SITE, SEO = c.TT_SEO, G = c.GEAR, P = c.TT_PICTURE;
    const t = (s) => (s == null || s === '' ? '' : c.i18n.t(String(s)));
    const ui = UI[lang] || UI.en;
    const at = (p) => R.withLang(lang, p);
    for (const r0 of RT.all()) {
      const r = Object.assign({ lang }, r0);
      const own = at(r.path);
      const link = (p, text, extra) => '<a href="' + esc(relTo(own, at(p))) + '"' + (extra || '') + '>' + esc(text) + '</a>';
      const meta = SEO.meta(r, lang, t, { site: S, gear: G, routes: RT, casePasses });
      const crumbs = [[ui.home, '']];
      const body = [];
      const art = ART.isArticle(r) ? ART.read(r.page, lang) : null; // "About the cube": title, description, h1 from the article's own text
      if (art) {
        meta.title = ((x) => ([...x].reduce((w, ch) => w + (/[\u2E80-\u9FFF\uAC00-\uD7AF\uFF00-\uFFEF]/.test(ch) ? 2 : 1), 0) + 15 > 65 ? x : x + ' - TwistMentor'))(ART.fillRecords(art.meta.title, lang)); meta.description = ART.fillRecords(art.meta.description, lang); meta.h1 = art.meta.h1;
        if (r.page !== 'cube') crumbs.push([ART.label(lang, 'area'), 'the-cube/']);
      }
      // pictures are image files of their own (pics/...svg), made once and shared by all languages; the page names them in its language
      const img = (file, svg, label, size) => { if (!svg) return ''; if (!out.has(file)) out.set(file, svg); return '<img src="' + esc(relTo(own, file)) + '" alt="' + esc(label) + '" width="' + size + '" height="' + size + '" loading="lazy" decoding="async">'; };
      const pic = (set, k, opts, label) => { let svg = ''; try { svg = P.picture(set, k, opts); } catch (e) { return ''; } return img('pics/' + RT.setSlug(set) + '/' + RT.caseSlugs(set).get(k) + '.svg', svg, label, 96); };
      const caseCount = (s) => s.g.reduce((a, g) => a + g.c.length, 0);
      const courseLink = (co) => link(RT.coursePath(co), SEO.courseName(co, lang, t, S));
      const setLine = (s) => { const pr = S.PATH_OF[s.id]; return link(RT.setPath(s), SEO.setName(s, S, t)) + ' <small>(' + esc(countWord(caseCount(s), ui.cases)) + ')</small>' + (pr && pr.line ? ' · ' + esc(t(pr.line)) : ''); };
      const paras = (list) => arr(list).map((x) => (typeof x === 'string' ? '<p>' + esc(t(x)) + '</p>' : '')).join('');
      const toolName = (id) => SEO.L[lang].tools[id][0].split(/[:：]/)[0].trim();
      const puzzleCrumb = (p) => crumbs.push([p === '3x3' ? SEO.L[lang].cube3 : p, R.puzzleSlug(p) + '/']);
      const stepPics = (g, co) => {
        const figs = []; let n = 1; g.__co = co;
        for (const pc of arr(g.pics)) for (const fr of arr(pc.f).slice(0, pc.seq ? 4 : 6)) {
          try { const ctx = new P.SvgCtx(72, 72); c.Cube.drawPic(ctx, 72, 72, fr, 'yellow'); figs.push('<figure>' + img('pics/' + RT.coursePath(g.__co).replace(/\/$/, '') + '/' + RT.stepSlug(g.__co, g) + '-' + (n++) + '.svg', ctx.svg(), t(fr.cap || ''), 72) + (fr.cap ? '<figcaption>' + esc(t(fr.cap)) + '</figcaption>' : '') + '</figure>'); } catch (e) { /* a picture the drawing code cannot make here: left out */ }
        }
        return figs.length ? '<div class="pics">' + figs.join('') + '</div>' : '';
      };
      const caseList = (s, k) => '<li>' + (k.a && k.a[0] ? '<b>' + esc(t(k.n)) + '</b>: <code class="notr">' + esc(k.a[0].m) + '</code>' : esc(t(k.n))) + (k.h ? ' · ' + esc(t(k.h)) : '') + '</li>';

      switch (r.kind) {
        case 'home': {
          body.push('<p class="lead">' + esc(meta.description) + '</p>');
          body.push('<h2>' + esc(ui.courses) + '</h2><ul class="links">' + S.COURSE_PATH.filter((x) => x.grp === 'main' || x.p === 1).map((x) => { const co = S.COURSES.find((y) => (y.id || 'Beginner') === x.id); return co ? '<li>' + courseLink(co) + ' · ' + esc(t(x.line)) + '</li>' : ''; }).join('') + '</ul>');
          body.push('<h2>' + esc(ui.popular) + '</h2><ul class="links">' + POPULAR.map((id) => S.ALGSETS.find((s) => s.id === id)).filter(Boolean).map((s) => '<li>' + setLine(s) + '</li>').join('') + '<li>' + link('algs/', ui.allSets) + '</li></ul>');
          body.push('<h2>' + esc(ui.puzzles) + '</h2><ul class="links">' + RT.all().filter((x) => x.kind === 'hub').map((x) => '<li>' + link(x.path, x.puzzle === '3x3' ? SEO.L[lang].cube3 : x.puzzle) + '</li>').join('') + '</ul>');
          body.push('<h2>' + esc(ui.tools) + '</h2><ul class="links">' + TOOL_ORDER.filter((id) => !CFG.NOINDEX_TOOLS.includes(id)).map((id) => '<li>' + link(R.TOOLS[id], toolName(id)) + ' · ' + esc(SEO.L[lang].tools[id][1].split(/(?<=[.。।])\s*/)[0]) + '</li>').join('') +
            '<li>' + link('find-my-case/', SEO.L[lang].pages.findcase[0].split(/[:：]/)[0]) + '</li><li>' + link('challenge/', SEO.L[lang].pages.challenge[0].split(/[:：]/)[0]) + '</li><li>' + link('notation/', ui.notation) + '</li><li>' + link('3x3/methods/', ui.methods) + '</li></ul>');
          body.push('<h2>' + esc(ui.gear) + '</h2><p>' + link('buying-guide/', SEO.L[lang].gear) + '</p>');
          body.push('<p>' + '<a href="' + esc(relTo(own, 'news/')) + '">' + esc(ui.news) + '</a> · ' + esc(t('Competitions, records and new puzzles')) + '</p>');
          body.push('<p>' + link('the-cube/', ART.label(lang, 'area')) + ' · ' + esc(ART.label(lang, 'homeLine')) + '</p>');
          break;
        }
        case 'hub': {
          const p = r.puzzle; puzzleCrumb(p); crumbs.pop();
          body.push('<p class="lead">' + esc(meta.description) + '</p>');
          const cos = S.COURSES.filter((co) => RT.famC(co) === p);
          if (cos.length) body.push('<h2>' + esc(ui.courses) + '</h2><ul class="links">' + cos.map((co) => { const cp = S.CPATH_OF[co.id || 'Beginner']; return '<li>' + courseLink(co) + (cp && cp.line ? ' · ' + esc(t(cp.line)) : '') + '</li>'; }).join('') + '</ul>');
          const sets = S.ALGSETS.filter((s) => S.famOf(s) === p);
          if (sets.length) body.push('<h2>' + esc(ui.setsOf) + '</h2><ul class="links">' + sets.map((s) => '<li>' + setLine(s) + '</li>').join('') + '</ul>');
          const notes = (S.NOTE.NOTATION[p] || []);
          if (notes.length) body.push('<h2>' + esc(ui.notation) + '</h2><p>' + link('notation/', ui.notation) + '</p>');
          if (p === '3x3') body.push('<p>' + link('3x3/methods/', ui.methods) + '</p>');
          body.push('<h2>' + esc(ui.tools) + '</h2><ul class="links"><li>' + link('timer/', toolName('TIMER')) + '</li><li>' + link('solver/', toolName('FULL')) + '</li><li>' + link('move-practice/', toolName('DRILL')) + '</li></ul>');
          break;
        }
        case 'course': {
          const co = r.course, cp = S.CPATH_OF[co.id || 'Beginner']; puzzleCrumb(r.puzzle);
          body.push('<p class="lead">' + esc(meta.description) + '</p>');
          body.push(paras(co.intro));
          body.push('<p><a class="start" href="#' + esc(RT.stepAnchor(co, co.g[0])) + '">' + esc(ui.start) + '</a>' + (RT.printPath(co) ? ' · ' + link(RT.printPath(co), ui.printLink) : '') + '</p>');
          body.push('<h2>' + esc(ui.steps) + '</h2><ol>' + co.g.map((g) => '<li><a href="#' + esc(RT.stepAnchor(co, g)) + '">' + esc(SEO.stepName(g, t)) + '</a></li>').join('') + '</ol>');
          for (const g of co.g) {
            const own2 = RT.hasStepPage(co, g);
            body.push('<section id="' + esc(RT.stepAnchor(co, g)) + '"><h2>' + esc(t(g.n)) + '</h2>');
            const ts = arr(g.t);
            if (own2) body.push(paras(ts.slice(0, 2)) + '<p>' + link(RT.stepPath(co, g), ui.more + ' ›') + '</p>');
            else { body.push(paras(ts)); body.push(stepPics(g, co)); if (arr(g.c).length) body.push('<ul>' + g.c.map((k) => caseList(co, k)).join('') + '</ul>'); }
            body.push('</section>');
          }
          if (cp && arr(cp.next).length) {
            const nx = arr(cp.next).map((id) => S.COURSES.find((y) => (y.id || 'Beginner') === id) ? courseLink(S.COURSES.find((y) => (y.id || 'Beginner') === id)) : S.ALGSETS.find((s) => s.id === id) ? link(RT.setPath(S.ALGSETS.find((s) => s.id === id)), SEO.setName(S.ALGSETS.find((s) => s.id === id), S, t)) : R.TOOLS[id] ? link(R.TOOLS[id], toolName(id)) : '').filter(Boolean);
            if (nx.length) body.push('<h2>' + esc(ui.nextLearn) + '</h2><ul class="links">' + nx.map((x) => '<li>' + x + '</li>').join('') + '</ul>');
          }
          break;
        }
        case 'step': {
          const co = r.course, g = r.step, i = co.g.indexOf(g); puzzleCrumb(r.puzzle); crumbs.push([SEO.courseName(co, lang, t, S), RT.coursePath(co)]);
          body.push(paras(g.t));
          body.push(stepPics(g, co));
          if (arr(g.c).length) body.push('<ul>' + g.c.map((k) => caseList(co, k)).join('') + '</ul>');
          if (g.v && g.v.length) body.push('<p>' + esc(ui.video) + '</p>');
          const nav = [];
          const near = (x) => (RT.hasStepPage(co, x) ? link(RT.stepPath(co, x), SEO.stepName(x, t)) : link(RT.coursePath(co) + '#' + RT.stepAnchor(co, x), SEO.stepName(x, t)));
          if (i > 0) nav.push('‹ ' + esc(ui.prev) + ': ' + near(co.g[i - 1]));
          if (i < co.g.length - 1) nav.push(esc(ui.next) + ': ' + near(co.g[i + 1]) + ' ›');
          body.push('<p>' + nav.join(' · ') + '</p><p>' + link(RT.coursePath(co), ui.backCourse) + '</p>');
          break;
        }
        case 'set': {
          const s = r.set, pr = S.PATH_OF[s.id], many = caseCount(s) > 120; puzzleCrumb(r.puzzle); crumbs.push([ui.algs, 'algs/']);
          if (pr && pr.text) body.push('<p class="lead">' + esc(t(pr.line)) + '</p><p>' + esc(t(pr.text)) + '</p>');
          else body.push('<p class="lead">' + esc(meta.description) + '</p>');
          for (const g of s.g) {
            body.push('<h2>' + esc(t(g.n)) + '</h2>' + paras(g.t));
            body.push('<ul class="cases">' + g.c.map((k) => {
              const name = t(k.n), a = k.a && k.a[0] ? k.a[0].m : '';
              const inner = (many ? '' : pic(s, k, { size: 100, arrows: true }, ui.pictureOf.replace('{X}', name))) + '<b>' + esc(name) + '</b>' + (a ? '<br><code class="notr">' + esc(a) + '</code>' : '');
              return '<li>' + (RT.hasCasePages(s) ? '<a href="' + esc(relTo(own, at(RT.casePath(s, k)))) + '">' + inner + '</a>' : inner) + '</li>';
            }).join('') + '</ul>');
          }
          body.push('<p>' + link('trainer/', ui.practise) + (RT.printPath(s) ? ' · ' + link(RT.printPath(s), ui.printLink) : '') + '</p>');
          if (pr && arr(pr.next).length) {
            const nx = arr(pr.next).map((id) => S.ALGSETS.find((x) => x.id === id)).filter(Boolean);
            if (nx.length) body.push('<h2>' + esc(ui.nextLearn) + '</h2><ul class="links">' + nx.map((x) => '<li>' + setLine(x) + '</li>').join('') + '</ul>');
          }
          break;
        }
        case 'case': {
          const s = r.set, k = r.kase, name = t(k.n), list = s.g.flatMap((g) => g.c), i = list.indexOf(k);
          puzzleCrumb(r.puzzle); crumbs.push([ui.algs, 'algs/'], [SEO.setName(s, S, t), RT.setPath(s)]);
          body.push('<figure>' + pic(s, k, { size: 100, arrows: true }, ui.pictureOf.replace('{X}', name)) + '<figcaption>' + esc(name) + ' · ' + esc(ui.group) + ': ' + esc(t(r.group.n)) + '</figcaption></figure>');
          body.push('<h2>' + esc(ui.algsOf) + '</h2><ol>' + arr(k.a).map((a) => '<li><code class="notr">' + esc(a.m) + '</code> <small>(' + esc(countWord(SEO.moveCount(a.m), ui.moves)) + ')</small>' + (a.l ? ' · ' + esc(t(a.l)) : '') + '</li>').join('') + '</ol>');
          if (k.h) body.push('<p>' + esc(t(k.h)) + '</p>');
          const nav = [];
          if (i > 0) nav.push('‹ ' + link(RT.casePath(s, list[i - 1]), t(list[i - 1].n)));
          if (i < list.length - 1) nav.push(link(RT.casePath(s, list[i + 1]), t(list[i + 1].n)) + ' ›');
          body.push('<p>' + nav.join(' · ') + '</p><p>' + link(RT.setPath(s), ui.allCases.replace('{X}', SEO.setName(s, S, t))) + ' · ' + link('trainer/', ui.practise) + '</p>');
          break;
        }
        case 'printhub': case 'print': {
          // a page around a printable sheet: what is on it, a few of its pictures, and the link that opens it (print.html, noindex)
          const sheets = RT.all().filter((x) => x.kind === 'print');
          const nameOf = (x) => (x.set ? SEO.setName(x.set, S, t) : SEO.courseName(x.course, lang, t, S));
          const sheetLine = (x) => link(x.path, nameOf(x)) + ' <small>(' + (x.set ? esc(countWord(x.set.g.reduce((a, g) => a + g.c.length, 0), ui.cases)) : esc(x.puzzle)) + ')</small>';
          body.push('<p class="lead">' + esc(meta.description) + '</p>');
          if (r.kind === 'printhub') { body.push('<ul class="links">' + sheets.map((x) => '<li>' + sheetLine(x) + '</li>').join('') + '</ul><p>' + esc(ui.allPrint) + '</p><p>' + link('algs/', ui.allSets) + '</p>'); break; }
          crumbs.push([ui.printHub, 'print/']);
          const x = r.set || r.course, N = r.set ? r.set.g.reduce((a, g) => a + g.c.length, 0) : 0;
          const sheet = relTo(own, '') + (CFG.HOST === 'cloudflare' ? 'print' : 'print.html') + '?' + (r.set ? 'set=' + encodeURIComponent(r.set.id) : 'course=' + encodeURIComponent(r.course.id || 'Beginner')) + '&lang=' + lang; // the page's language, also English (the sheet would otherwise use the visitor's last choice)
          body.push('<p><a class="start" href="' + esc(sheet) + '" rel="nofollow">' + esc(ui.openSheet) + '</a></p><p>' + esc(ui.sheetHow) + '</p>');
          body.push('<h2>' + esc(ui.onSheet) + '</h2><ul>' + (r.set ? ui.sheetSet : ui.sheetCourse).map((w) => '<li>' + esc(w.replace('{N}', N)) + '</li>').join('') + '</ul>');
          if (r.set) { const ks = r.set.g.flatMap((g) => g.c).slice(0, 8); body.push('<ul class="cases">' + ks.map((k) => '<li>' + pic(r.set, k, { size: 100, arrows: true }, ui.pictureOf.replace('{X}', t(k.n))) + '<b>' + esc(t(k.n)) + '</b></li>').join('') + '</ul>'); }
          body.push('<p>' + (r.set ? link(RT.setPath(r.set), ui.allCases.replace('{X}', nameOf(r))) : link(RT.coursePath(r.course), ui.start)) + '</p>');
          body.push('<h2>' + esc(ui.moreSheets) + '</h2><ul class="links">' + sheets.filter((y) => y.path !== r.path).map((y) => '<li>' + sheetLine(y) + '</li>').join('') + '</ul>');
          break;
        }
        case 'tool': {
          crumbs.push([ui.tools, '']); crumbs.pop();
          body.push('<p class="lead">' + esc(meta.description) + '</p>');
          if (TOOL_HOW[r.tool]) body.push('<h2>' + esc(ui.howWorks) + '</h2><ul>' + TOOL_HOW[r.tool].map((s) => '<li>' + esc(t(s)) + '</li>').join('') + '</ul>');
          if (r.tool === 'DRILL' || r.tool === 'PLAY') body.push('<p>' + link('notation/', ui.notation) + '</p>');
          if (r.tool === 'TRAIN') body.push('<h2>' + esc(ui.popular) + '</h2><ul class="links">' + POPULAR.map((id) => S.ALGSETS.find((x) => x.id === id)).filter(Boolean).map((x) => '<li>' + setLine(x) + '</li>').join('') + '</ul>');
          body.push('<h2>' + esc(ui.tools) + '</h2><ul class="links">' + TOOL_ORDER.filter((id) => id !== r.tool && !CFG.NOINDEX_TOOLS.includes(id)).map((id) => '<li>' + link(R.TOOLS[id], toolName(id)) + '</li>').join('') + '</ul>');
          break;
        }
        case 'page': {
          if (!art) { body.push(pageBody(r, { lang, t, ui, link, S, R, RT, SEO, setLine, own })); break; }
          const enc = (m) => m.trim().split(/\s+/).join('_').replace(/'/g, '-');
          const out1 = ART.render(art.md, { lang, link: (p, h) => '<a href="' + esc(relTo(own, p.startsWith('news/') ? p : at(p))) + '">' + h + '</a>', // the news are English only
            replayHref: (id) => { const x = ART.DATA.RECORDS[id]; return relTo(own, at('')) + '#solve=' + enc(x.scramble) + '~' + enc(x.solution) + '~' + Math.round(x.time * 100); } });
          body.push('<p class="checked"><time datetime="' + esc(art.meta.checked) + '">' + esc(ART.label(lang, 'checked').replace('{date}', ART.fmtDate(art.meta.checked, lang))) + '</time></p>');
          body.push(art.lang === lang ? out1.html : '<div lang="en">' + out1.html + '</div>');
          break;
        }
        case 'gear': {
          if (r.view !== 'home') crumbs.push([ui.gear, 'buying-guide/']);
          if (r.view === 'home') {
            body.push(paras(arr(G.note).slice(0, 2)));
            body.push('<p>' + link('buying-guide/find/', t('Find my cube')) + '</p>');
            const groups = [...new Set(G.cats.map((x) => x.group))];
            for (const gr of groups) body.push('<h2>' + esc(t(gr)) + '</h2><ul class="links">' + G.cats.filter((x) => x.group === gr).map((x) => '<li>' + link('buying-guide/' + R.slug(x.id) + '/', t(x.n)) + '</li>').join('') + '</ul>');
            body.push('<h2>' + esc(ui.guides) + '</h2><ul class="links">' + G.guide.map((x) => '<li>' + link('buying-guide/guides/' + R.slug(x.id) + '/', t(x.n)) + '</li>').join('') + '<li>' + link('buying-guide/rules/', ui.rules) + '</li></ul>');
          } else if (r.view === 'cat') {
            const cat = G.cats.find((x) => x.id === r.id);
            body.push(paras(cat.intro));
            const ids = arr(cat.picks).concat(arr(cat.also)).map((x) => (typeof x === 'string' ? x : x && x.id)).filter(Boolean);
            const prods = ids.map((id) => G.products.find((p) => p.id === id)).filter(Boolean).concat(G.products.filter((p) => p.cat === cat.id && !ids.includes(p.id)));
            body.push('<h2>' + esc(ui.products) + '</h2>');
            for (const p of prods) {
              body.push('<section id="' + esc(R.slug(p.id)) + '"><h3 class="notr">' + esc(p.n) + '</h3><p>' + esc(t(p.oneLine)) + '</p>' + (p.forWho ? '<p>' + esc(t(p.forWho)) + '</p>' : '') +
                (arr(p.specs).length ? '<table>' + p.specs.map((x) => '<tr><th>' + esc(t(x[0])) + '</th><td>' + esc(t(x[1])) + '</td></tr>').join('') + '</table>' : '') +
                (arr(p.good).length ? '<ul>' + p.good.map((x) => '<li>+ ' + esc(t(x)) + '</li>').join('') + '</ul>' : '') + (arr(p.bad).length ? '<ul>' + p.bad.map((x) => '<li>− ' + esc(t(x)) + '</li>').join('') + '</ul>' : '') + '</section>');
            }
          } else if (r.view === 'guide') {
            const gd = G.guide.find((x) => x.id === r.id);
            body.push(paras(gd.t));
            body.push('<p>' + link('buying-guide/', ui.gear) + '</p>');
          } else if (r.view === 'rules') {
            body.push(paras(G.rules));
          } else if (r.view === 'find') { // Find my cube: the app draws the drop-down fields and the cubes; the page itself says what can be chosen
            body.push('<p>' + esc(t('Choose what your cube should have. You see the cubes that fit.')) + '</p>');
            body.push('<ul>' + ['Puzzle', 'Coating', 'Core', 'Magnets', 'Number of magnets', 'Tension', 'Price level', 'Smart cube'].map((x) => '<li>' + esc(t(x)) + '</li>').join('') + '</ul>');
            body.push('<p>' + link('buying-guide/', ui.gear) + '</p>');
          }
          break;
        }
      }
      if (r.kind !== 'home') crumbs.push([meta.h1, r.path]);

      // ---------- head ----------
      const canonical = SITE + '/' + own;
      const isListed = listed(lang, r);
      const alts = isListed ? CFG.INDEX_LANGS.filter((l) => LANGS.includes(l)).map((l) => [R.HREFLANG[l], SITE + '/' + R.withLang(l, r.path)]) : [];
      const head = [
        '<meta name="description" content="' + esc(meta.description) + '">',
        isListed ? '<meta name="robots" content="max-image-preview:large">' : '<meta name="robots" content="noindex, follow">',
        '<link rel="canonical" href="' + esc(canonical) + '">',
        alts.length > 1 ? alts.map(([h, u]) => '<link rel="alternate" hreflang="' + h + '" href="' + esc(u) + '">').join('\n') + '\n<link rel="alternate" hreflang="x-default" href="' + esc(SITE + '/' + r.path) + '">' : '',
        '<meta property="og:type" content="website">', '<meta property="og:site_name" content="TwistMentor">',
        '<meta property="og:title" content="' + esc(meta.title) + '">', '<meta property="og:description" content="' + esc(meta.description) + '">',
        '<meta property="og:url" content="' + esc(canonical) + '">', '<meta property="og:locale" content="' + OG_LOCALE[lang] + '">',
        '<meta property="og:image" content="' + esc(SITE + '/social-card.png') + '">', '<meta property="og:image:width" content="1200">', '<meta property="og:image:height" content="630">',
        '<meta property="og:image:alt" content="TwistMentor">', '<meta name="twitter:card" content="summary_large_image">',
        '<title>' + esc(meta.title) + '</title>',
        jsonLd(r, crumbs, { lang, own, canonical, meta, R, art, S }),
      ].filter(Boolean).join('\n');

      // ---------- the text ----------
      const crumbHtml = r.kind === 'home' ? '' : '<nav class="crumbs" aria-label="' + esc(ui.path) + '">' + crumbs.map(([n, p], i) => (i === crumbs.length - 1 ? '<span aria-current="page">' + esc(n) + '</span>' : link(p, n))).join(' › ') + '</nav>';
      const langLinks = LANGS.map((l) => '<a href="' + esc(relTo(own, R.withLang(l, r.path))) + '" hreflang="' + R.HREFLANG[l] + '" lang="' + R.HREFLANG[l] + '" data-lang="' + l + '"' + (l === lang ? ' aria-current="page"' : '') + '>' + esc(R.LANG_NAMES[l]) + '</a>').join('');
      const foot = '<footer id="foot" class="notr"><nav>' + '<a href="' + esc(relTo(own, 'news/')) + '">' + esc(ui.news) + '</a>' + link('buying-guide/', t('Which cube should I buy?')) + link('the-cube/', ART.label(lang, 'area')) +
        [['about/', ui.about], ['how-we-make-this/', ui.how], ['contact/', ui.contact], ['privacy/', ui.privacy], ['site-notice/', ui.notice]].map(([p, n]) => link(p, n)).join('') +
        '</nav><nav aria-label="' + esc(ui.langs) + '">' + langLinks + '</nav>' + socialNav(S, t) + '<p>' + esc(t('Free. No account. No ads. Works offline.')) + '</p></footer>';
      const pre = '<div id="pre"' + (r.kind === 'page' && r.page === 'notfound' ? '' : ' class="notr"') + '>' + crumbHtml + '<h1>' + esc(meta.h1) + '</h1>' + body.join('\n') + '</div>';
      const html = fill(SHELL, { code: lang, lang: R.HREFLANG[lang], R: own === '' ? '' : relTo(own, ''), home: relTo(own, at('')), head, pre, foot, VV, path: own, h1: meta.h1 });
      out.set(fileOf(own), html);
      pages.push({ lang, path: own, file: fileOf(own), listed: isListed, title: meta.title, description: meta.description, canonical, alternates: alts, kind: r.kind, textHash: crypto.createHash('sha1').update(meta.title + meta.description + body.join('')).digest('hex').slice(0, 12) });
    }
  }
  // the page for addresses that do not exist: the app's shell with links onwards, never listed
  {
    const c = ctxs.en, R = c.TT_ROUTES, SEO = c.TT_SEO, ui = UI.en;
    const meta = SEO.meta({ kind: 'page', page: 'notfound', lang: 'en' }, 'en', (s) => s, { site: c.TT_SITE, routes: null });
    const abs = (p) => SITE_PATH + p;
    const body = '<p>' + esc(ui.notFound) + '</p><ul class="links"><li><a href="' + abs('') + '">' + esc(ui.home) + '</a></li><li><a href="' + abs('3x3/beginner/') + '">' + esc(SEO.L.en.begin.replace('{P}', SEO.L.en.cube)) + '</a></li><li><a href="' + abs('algs/') + '">' + esc(ui.allSets) + '</a></li><li><a href="' + abs('timer/') + '">Timer</a></li><li><a href="' + abs('buying-guide/') + '">' + esc(ui.gear) + '</a></li></ul>' +
      '<h2>' + esc(ui.courses) + '</h2><ul class="links">' + pages.filter((p) => p.lang === 'en' && p.kind === 'hub').map((p) => '<li><a href="' + abs(p.path) + '">' + esc(p.title.replace(/ - TwistMentor$/, '')) + '</a></li>').join('') + '</ul>' +
      '<p>' + LANGS.filter((l) => l !== 'en').map((l) => '<a href="' + abs(l + '/') + '" hreflang="' + R.HREFLANG[l] + '" lang="' + R.HREFLANG[l] + '">' + esc(R.LANG_NAMES[l]) + '</a>').join(' · ') + '</p>';
    const head = '<meta name="description" content="' + esc(meta.description) + '">\n<meta name="robots" content="noindex">\n<title>' + esc(meta.title) + '</title>';
    const foot = '<footer id="foot" class="notr"><nav>' + [['news/', ui.news], ['buying-guide/', 'Which cube should I buy?'], ['the-cube/', ART.label('en', 'area')], ['about/', ui.about], ['how-we-make-this/', ui.how], ['contact/', ui.contact], ['privacy/', ui.privacy], ['site-notice/', ui.notice]].map(([p, n]) => '<a href="' + abs(p) + '">' + esc(n) + '</a>').join('') + '</nav>' + socialNav(c.TT_SITE, (s) => s) + '</footer>';
    out.set('404.html', fill(SHELL, { code: 'en', lang: 'en', R: SITE_PATH, home: SITE_PATH, head, pre: '<div id="pre"><h1>' + esc(meta.h1) + '</h1>' + body + '</div>', foot, VV, path: '', h1: meta.h1 }));
  }
  // old step addresses (routes.js MOVED): a small page at each that forwards to the new address, in every language; not listed in search
  for (const [from, to] of Object.entries(ctxs.en.TT_ROUTES.MOVED)) {
    if (enRT.byPath.has(from)) throw new Error('routes.js MOVED: ' + from + ' is a page of its own again: take it out of MOVED');
    if (!enRT.byPath.has(to)) throw new Error('routes.js MOVED: ' + from + ' forwards to ' + to + ', which is no page');
    for (const lang of LANGS) {
      const R = ctxs.en.TT_ROUTES, href = SITE_PATH + R.withLang(lang, to);
      out.set(fileOf(R.withLang(lang, from)), '<!DOCTYPE html>\n<html lang="' + R.HREFLANG[lang] + '"><head><meta charset="utf-8">\n<meta name="robots" content="noindex">\n<title>TwistMentor</title>\n' +
        '<link rel="canonical" href="' + esc(SITE + '/' + R.withLang(lang, to)) + '">\n<meta http-equiv="refresh" content="0; url=' + esc(href) + '">\n</head><body><p><a href="' + esc(href) + '">' + esc(href) + '</a></p></body></html>\n');
    }
  }
  return { out, pages, LANGS, MOVED: ctxs.en.TT_ROUTES.MOVED };
}

// the start files are fetched at once, while the page is drawn (tt-load.js would only ask for them after the page is parsed)
function preloads(v, lang) {
  const files = ['i18n.js'].concat(lang && lang !== 'en' ? ['lang/' + lang + '.js'] : [], v.VV.start);
  // the fonts of the first screen too, so the words do not move when they arrive
  const fonts = ['unbounded-latin-700', 'be-vietnam-pro-latin-400', 'be-vietnam-pro-latin-700'].concat(lang === 'vi' ? ['unbounded-vietnamese-700', 'be-vietnam-pro-vietnamese-400', 'be-vietnam-pro-vietnamese-700'] : lang === 'pl' ? ['unbounded-latin-ext-700', 'be-vietnam-pro-latin-ext-400', 'be-vietnam-pro-latin-ext-700'] : []);
  return fonts.map((f) => '<link rel="preload" as="font" type="font/woff2" crossorigin href="' + v.R + 'fonts/' + f + '-normal.woff2">')
    .concat(files.map((f) => '<link rel="preload" as="script" href="' + v.R + (v.VV.V[f] ? vPath(f, v.VV.V[f]) : f) + '">')).join('\n');
}
function fill(shell, v) {
  shell = shell.replace('<!--PRELOAD-->', preloads(v, v.code));
  return shell.replace('{LANG}', v.lang).replace(/\{R\}/g, v.R).replace('{HOME}', v.home).replace('<!--HEAD-->', v.head).replace('<!--PRE-->', v.pre).replace('<!--FOOT-->', () => v.foot || '').replace('{H1}', esc(v.h1 || ''))
    .replace(/\{V:([a-z.-]+)\}/g, (_, f) => v.VV[f] || '0').replace('data-tt-page>', 'data-tt-page data-tt-path="' + esc(v.path) + '">');
}

// TwistMentor on other sites (data/site.js SOCIAL): our own small drawings, no outside files. A line without an address is left out.
const SOCIAL_ICON = {
  youtube: 'M21.6 7.2a2.5 2.5 0 0 0-1.8-1.8C18.2 5 12 5 12 5s-6.2 0-7.8.4a2.5 2.5 0 0 0-1.8 1.8C2 8.8 2 12 2 12s0 3.2.4 4.8a2.5 2.5 0 0 0 1.8 1.8C5.8 19 12 19 12 19s6.2 0 7.8-.4a2.5 2.5 0 0 0 1.8-1.8c.4-1.6.4-4.8.4-4.8s0-3.2-.4-4.8ZM10 15V9l5.2 3L10 15Z',
  tiktok: 'M16.5 3c.3 2.1 1.6 3.6 3.5 3.9v3c-1.3 0-2.5-.4-3.5-1v6.3a5.7 5.7 0 1 1-5.7-5.7c.3 0 .6 0 .9.1v3.1a2.7 2.7 0 1 0 1.8 2.5V3h3Z',
  facebook: 'M13.5 21v-7.5H16l.5-3h-3V8.6c0-.9.4-1.6 1.7-1.6h1.4V4.3c-.6-.1-1.4-.2-2.3-.2-2.4 0-3.9 1.4-3.9 4v2.4H8v3h2.4V21h3.1Z',
};
const socialOn = (S) => (S.SOCIAL || []).filter((x) => /^https:\/\//.test(x.url) && SOCIAL_ICON[x.kind]);
const isBrand = (x) => x.n.toLowerCase() === x.kind; // a brand name stays as it is in every language
const socialLink = (x, t) => '<a href="' + esc(x.url) + '" target="_blank" rel="me noopener"><svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path fill-rule="evenodd" d="' + SOCIAL_ICON[x.kind] + '"/></svg><span' + (isBrand(x) ? ' class="notr"' : '') + '>' + esc(isBrand(x) ? x.n : t(x.n)) + '</span></a>';
const socialNav = (S, t) => (socialOn(S).length ? '<nav class="social" aria-label="' + esc(t('Social media')) + '">' + socialOn(S).map((x) => socialLink(x, t)).join('') + '</nav>' : '');
const socialList = (S, t) => (socialOn(S).length ? '<h2>' + esc(t('Follow TwistMentor')) + '</h2><ul class="sociallist">' + socialOn(S).map((x) => '<li>' + socialLink(x, t) + (x.about ? '<span>' + esc(t(x.about)) + '</span>' : '') + '</li>').join('') + '</ul>' : '');

function jsonLd(r, crumbs, o) {
  const items = [];
  if (r.kind === 'home') {
    items.push({ '@context': 'https://schema.org', '@type': 'WebSite', name: 'TwistMentor', alternateName: ['TwistTutor', 'twistmentor.com'], url: SITE + '/' + o.own, inLanguage: o.R.HREFLANG[o.lang] });
    items.push({ '@context': 'https://schema.org', '@type': 'Organization', name: 'TwistMentor', url: SITE + '/', logo: SITE + '/icon-512.png', ...(socialOn(o.S).length ? { sameAs: socialOn(o.S).map((x) => x.url) } : {}) });
  } else {
    // Article dates: datePublished is fixed in the head of each article (published:), dateModified is never before it
    if (o.art) items.push({ '@context': 'https://schema.org', '@type': 'Article', headline: o.meta.h1, description: o.meta.description, inLanguage: o.R.HREFLANG[o.lang], url: o.canonical, datePublished: o.art.meta.published, dateModified: [o.art.meta.published, o.art.meta.checked].sort().pop(), author: { '@type': 'Organization', name: 'TwistMentor', url: SITE + '/' }, publisher: { '@type': 'Organization', name: 'TwistMentor', logo: { '@type': 'ImageObject', url: SITE + '/icon-512.png' } }, image: SITE + '/social-card.png' });
    items.push({ '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: crumbs.map(([n, p], i) => ({ '@type': 'ListItem', position: i + 1, name: n, item: SITE + '/' + o.R.withLang(o.lang, p) })) });
  }
  return items.map((x) => '<script type="application/ld+json">' + JSON.stringify(x).replace(/</g, '\\u003c') + '</script>').join('\n');
}

// ---------- pages without an app screen: all sets, notation, methods, privacy, the trust pages ----------
function pageBody(r, o) {
  const { t, ui, link, S, R, RT, SEO, setLine, lang } = o;
  const L = SEO.L[lang], b = [];
  const lead = (s) => b.push('<p class="lead">' + esc(s) + '</p>');
  const mail = (h) => h.replace(/[a-z0-9._-]+@[a-z0-9.-]+\.[a-z]+/gi, (m) => '<a href="mailto:' + m + '">' + m + '</a>');
  const ps = (list) => list.map((x) => '<p>' + mail(esc(t(x))) + '</p>').join('');
  const pic = (file, alt, w, h, cap) => '<figure class="photo"><img src="' + esc(relTo(o.own, file)) + '" alt="' + esc(t(alt)) + '" width="' + w + '" height="' + h + '" loading="lazy"><figcaption>' + esc(t(cap)) + '</figcaption></figure>';
  const draft = (s) => b.push('<div class="draft"><p><b>' + esc(ui.draft) + '</b></p>' + (s ? '<p>' + esc(s) + '</p>' : '') + '</div>');
  switch (r.page) {
    case 'algs': {
      lead(SEO.meta(r, lang, t, { site: S, routes: RT }).description);
      for (const p of R.PUZZLES) {
        const sets = S.ALGSETS.filter((s) => S.famOf(s) === p);
        if (!sets.length) continue;
        b.push('<h2>' + esc(p === '3x3' ? L.cube3 : p) + '</h2><ul class="links">' + sets.map((s) => '<li>' + setLine(s) + '</li>').join('') + '</ul>');
      }
      break;
    }
    case 'notation': {
      lead(L.pages.notation[1]);
      for (const [p, rows] of Object.entries(S.NOTE.NOTATION)) {
        b.push('<h2>' + esc(p === '3x3' ? L.cube3 : p) + '</h2><table><tr><th>' + esc(ui.letters) + '</th><th>' + esc(ui.meaning) + '</th></tr>' + rows.map(([k, d]) => '<tr><td><code class="notr">' + esc(k) + '</code></td><td>' + esc(t(d)) + '</td></tr>').join('') + '</table>');
      }
      b.push('<h2>' + esc(ui.words) + '</h2><table>' + S.WORDS.map(([w, d]) => '<tr><th>' + esc(t(w)) + '</th><td>' + esc(t(d)) + '</td></tr>').join('') + '</table>');
      b.push('<p>' + link('move-practice/', SEO.L[lang].tools.DRILL[0].split(/[:：]/)[0]) + '</p>');
      break;
    }
    case 'findcase': { // what the tool does, what a case is, and every set it knows (findcase.js CFG; checked by test/findcase-test.js)
      lead(L.pages.findcase[1]);
      b.push('<h2>' + esc(t('How it works')) + '</h2><ol>' + ['Choose the algorithm set you are learning, for example OLL or PLL.',
        'Show the tool your cube: tap the colours of the stickers, or scan the sides with your camera. You can hold the cube any way round.',
        'The tool shows which case of the set your cube has, with a picture and the algorithm that solves it. Tap Play to watch the moves.',
        'If your cube fits a case of another set too, the tool tells you.'].map((x) => '<li>' + esc(t(x)) + '</li>').join('') + '</ol>');
      b.push('<h2>' + esc(t('What is a case?')) + '</h2>' + ['A case is one way the pieces of a step can lie. PLL, for example, has 21 cases: 21 ways the top pieces can be mixed up when the top is already yellow.',
        'Each case has its own algorithm: a short list of moves that solves it. To use the right algorithm, you first have to know which case you have. That is what this tool is for.'].map((x) => '<p>' + esc(t(x)) + '</p>').join(''));
      const ids = ['F2L', 'Advanced-F2L', 'Expert-F2L', 'OLL', 'OH-OLL', '2-Look-OLL', 'OCLL', 'PLL', 'OH-PLL', '2-Look-PLL', 'Winter-Variation', 'Summer-Variation', 'VLS', 'VHLS', 'ZBLS', 'CLS', 'ELS', 'TSLE', 'TTLL', 'COLL', 'COLL-OH', 'OLLCP', 'ZBLL', '2GLL', 'ELL', 'OELLCP', 'CMLL', 'CMLL-OH', '2-Look-CMLL', 'SBLS'];
      const sets = ids.map((id) => S.ALGSETS.find((x) => x.id === id)).filter(Boolean);
      b.push('<h2>' + esc(t('The sets it knows')) + '</h2><p>' + esc(t('All of them are 3x3 sets.')) + '</p><ul class="links">' + sets.map((x) => '<li>' + setLine(x) + '</li>').join('') + '</ul>');
      break;
    }
    case 'methods': {
      lead(L.pages.methods[1]);
      for (const m of S.METHOD_INFO) {
        b.push('<h2>' + esc(t(m.n)) + '</h2><p>' + esc(t(m.text)) + '</p>');
        const cos = S.COURSE_PATH.filter((x) => x.fam === '3x3' && S.COURSES.find((y) => (y.id || 'Beginner') === x.id) && (x.id === m.id || (m.id === 'CFOP' && x.id === 'CFOP2')));
        const sets = S.PATH.filter((x) => x.m === m.id).map((x) => S.ALGSETS.find((s) => s.id === x.id)).filter(Boolean);
        const li = cos.map((x) => '<li>' + link(RT.coursePath(S.COURSES.find((y) => (y.id || 'Beginner') === x.id)), SEO.courseName(S.COURSES.find((y) => (y.id || 'Beginner') === x.id), lang, t, S)) + ' · ' + esc(t(x.line)) + '</li>').concat(sets.map((s) => '<li>' + setLine(s) + '</li>'));
        if (li.length) b.push('<ul class="links">' + li.join('') + '</ul>');
      }
      const alt = S.COURSE_PATH.filter((x) => x.fam === '3x3' && x.grp !== 'main' && !S.METHOD_INFO.some((m) => m.id === x.id));
      if (alt.length) b.push('<h2>' + esc(ui.courses) + '</h2><ul class="links">' + alt.map((x) => { const co = S.COURSES.find((y) => (y.id || 'Beginner') === x.id); return co ? '<li>' + link(RT.coursePath(co), SEO.courseName(co, lang, t, S)) + ' · ' + esc(t(x.line)) + '</li>' : ''; }).join('') + '</ul>');
      break;
    }
    case 'privacy': {
      for (const line of S.PRIVACY) b.push('<p>' + esc(t(line)).replace(/https:\/\/[a-z0-9.\/-]+/gi, (u) => '<a href="' + u + '" rel="noopener">' + u + '</a>').replace(/[a-z0-9._-]+@[a-z0-9.-]+\.[a-z]+/gi, (m) => '<a href="mailto:' + m + '">' + m + '</a>') + '</p>'); // the two addresses YouTube asks for are real links
      break;
    }
    case 'contact': {
      lead(L.pages.contact[1]);
      b.push('<h2>' + esc(t('Write to me')) + '</h2>' + ps(['You can write to me by email: admin@twistmentor.com', 'I read every message myself. I answer as soon as I can.']));
      b.push('<h2>' + esc(ui.report) + '</h2><p>' + esc(ui.reportText) + '</p><p><a href="' + esc(REPORT_AT) + '" rel="nofollow">' + esc(ui.report) + '</a></p>' + socialList(S, t));
      break;
    }
    case 'about': {
      lead(L.pages.about[1]);
      b.push('<p>' + esc(t('Free. No account. No ads. Works offline.')) + '</p>');
      b.push('<h2>' + esc(t('Who makes TwistMentor')) + '</h2>' + pic('about/phillip.jpg', 'Phillip Ottiger, the maker of TwistMentor', 600, 800, 'Phillip Ottiger') +
        ps(['Hi, I am Phillip Ottiger. I come from Switzerland. I have lived in Vietnam for 5 years.', 'I make everything on this site myself.']));
      b.push('<h2>' + esc(t('Why I made it')) + '</h2>' + ps(['I started it for my son. He is 8 years old and wanted to solve his first cube. So I learned the 3x3 first, to teach it to him.',
        'I began with a small 3D tool that shows the basic steps, so he could learn with it. It grew fast. Now it is my second little baby.',
        'In December 2026 my son solved his first cube.']) + pic('about/phillip-vietnam.jpg', 'Two people with helmets and face masks in front of green hills', 800, 600, 'On the road in Vietnam'));
      b.push('<h2>' + esc(t('What you find here')) + '</h2><ul>' + ['Guides for beginners, step by step.', 'Hundreds of algorithms. Not just for the 3x3, also for the 2x2, the 4x4, the Pyraminx and many more.', 'A timer.',
        'A scanner: you scan your cube, you get a 3D model of it and a way to solve it.', 'A trainer to learn the letters and how to turn the cube.', 'A news page with everything about cubes that I can find.'].map((x) => '<li>' + esc(t(x)) + '</li>').join('') + '</ul>');
      b.push('<h2>' + esc(t('Free, and your data stays with you')) + '</h2>' + ps(['TwistMentor is free. It has no ads. You need no account.', 'Your progress is saved on your own device. You can move it to another device with a QR code.']));
      b.push(socialList(S, t));
      break;
    }
    case 'how': {
      lead(L.pages.how[1]);
      b.push('<h2>' + esc(t('Who makes it')) + '</h2>' + ps(['One person makes TwistMentor: Phillip Ottiger. AI tools help me to build the site and to write the texts.', 'I am not a professional cuber. That is why nothing on this site is invented. Every method and every algorithm comes from a published source.']));
      b.push('<h2>' + esc(ui.algs) + '</h2>' + ps(['The algorithms come from published sources of the cubing community. No algorithm is made up for this site.',
        'A program turns a model cube through the algorithms of the courses and of many algorithm sets and checks that each one solves its case. These checks are run before an update is put online.']));
      b.push('<h2>' + esc(t('Courses')) + '</h2>' + ps(['The courses use the simplest words we can find, so that children can follow them. Each step has pictures or a 3D cube that shows the moves.', 'A course teaches the same steps as the video that is linked with it.']));
      b.push('<h2>' + esc(t('Translations')) + '</h2>' + ps(['The site is written in English first. The other languages are translated with the help of AI tools.', 'Not every language has been checked by a native speaker yet. If you find a mistake, please tell me.']));
      b.push('<h2>' + esc(ui.news) + '</h2>' + ps(['News articles are written in our own words, from facts. Each article names its sources and links to them.']));
      b.push('<h2>' + esc(t('Mistakes')) + '</h2>' + ps(['If you find a mistake, please report it. I fix mistakes as fast as I can.']) + '<p><a href="' + esc(REPORT_AT) + '" rel="nofollow">' + esc(ui.report) + '</a></p>');
      break;
    }
    case 'notice': lead(L.pages.notice[1]); draft('[The legal details that your country asks of a website owner, if any. Nothing is shown here until you fill it in.]'); break;
    default: lead(SEO.meta(r, lang, t, { site: S, routes: RT }).description);
  }
  return b.join('\n');
}

// ---------- sitemaps and robots.txt ----------
function gitDate(f) { try { return execFileSync('git', ['log', '-1', '--format=%cs', '--', f], { cwd: ROOT, encoding: 'utf8' }).trim(); } catch (e) { return ''; } }
// the date a page's own text last changed: tools/page-dates.json keeps a fingerprint of each listed page's text and the day it
// was first built like that. A new or changed text gets today's date, so the sitemap's dates are true (search engines ignore
// dates that change without a reason).
function pageDates(pages) {
  const file = path.join(ROOT, 'tools', 'page-dates.json'), today = new Date().toISOString().slice(0, 10);
  let old = {}; try { old = JSON.parse(fs.readFileSync(file, 'utf8')); } catch (e) { old = {}; }
  const next = {};
  for (const p of pages) if (p.listed) { const key = p.lang + ':' + p.path, o = old[key]; next[key] = o && o[0] === p.textHash ? o : [p.textHash, today]; p.lastmod = next[key][1]; }
  const text = JSON.stringify(next, null, 0).replace(/\],/g, '],\n') + '\n';
  if (!fs.existsSync(file) || fs.readFileSync(file, 'utf8') !== text) fs.writeFileSync(file, text);
}
function sitemaps(pages, out) {
  pageDates(pages);
  const xml = (urls) => '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n' + urls.join('\n') + '\n</urlset>\n';
  const maps = [];
  for (const lang of CFG.INDEX_LANGS) {
    const urls = pages.filter((p) => p.lang === lang && p.listed).map((p) => '  <url><loc>' + esc(p.canonical) + '</loc><lastmod>' + p.lastmod + '</lastmod>' + (p.alternates.length > 1 ? p.alternates.map(([h, u]) => '<xhtml:link rel="alternate" hreflang="' + h + '" href="' + esc(u) + '"/>').join('') : '') + '</url>');
    out.set('sitemaps/' + lang + '.xml', xml(urls)); maps.push('sitemaps/' + lang + '.xml');
  }
  // the news pages come from the list in tools/news-data.json (not from the folder: a new article's page is written later in this run)
  const newsDay = Object.fromEntries(JSON.parse(rd('tools/news-data.json')).articles.map((x) => [x.slug + '.html', String(x.date).slice(0, 10)]));
  const news = ['index.html', ...Object.keys(newsDay)].sort((a, b) => (a === 'index.html' ? -1 : b === 'index.html' ? 1 : a.localeCompare(b)));
  out.set('sitemaps/news.xml', xml(news.map((f) => { const d = gitDate('news/' + f) || newsDay[f] || Object.values(newsDay).sort().pop(); return '  <url><loc>' + esc(SITE + '/news/' + (f === 'index.html' ? '' : CFG.HOST === 'cloudflare' ? f.replace(/\.html$/, '') : f)) + '</loc>' + (d ? '<lastmod>' + d + '</lastmod>' : '') + '</url>'; })));
  maps.push('sitemaps/news.xml');
  out.set('sitemap.xml', '<?xml version="1.0" encoding="UTF-8"?>\n<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + maps.map((m) => '  <sitemap><loc>' + esc(SITE + '/' + m) + '</loc></sitemap>').join('\n') + '\n</sitemapindex>\n');
  const AI = ['GPTBot', 'ChatGPT-User', 'OAI-SearchBot', 'ClaudeBot', 'Claude-User', 'Claude-SearchBot', 'anthropic-ai', 'PerplexityBot', 'Google-Extended', 'Applebot-Extended', 'CCBot', 'Bytespider', 'Meta-ExternalAgent'];
  out.set('robots.txt', 'User-agent: *\nAllow: /\n' + (CFG.AI_BOTS ? '' : '\n' + AI.map((a) => 'User-agent: ' + a).join('\n') + '\nDisallow: /\n') + '\nSitemap: ' + SITE + '/sitemap.xml\n');
}

// ---------- Cloudflare files (only when HOST is 'cloudflare'): written as drafts in tools/cloudflare/ otherwise ----------
function cloudflare(out, moved, langs) {
  // caching: pages and files without a version keep Cloudflare's default (they are re-checked); only v/<hash>/... (the version is
  // in the path, written by writeMirror) is kept for a year, and sw.js is always re-checked. _headers cannot see ?v=, so the
  // version must be in the path. Two matching rules are joined: no other rule sets Cache-Control.
  const HL = { de: 'de', es: 'es', pt: 'pt-BR', vi: 'vi', hi: 'hi', zh: 'zh-Hans', ja: 'ja', fr: 'fr', pl: 'pl', it: 'it' };
  const headers = '# Cloudflare Pages: response headers (site-plan §14)\n' +
    '/*\n  X-Content-Type-Options: nosniff\n  Referrer-Policy: strict-origin-when-cross-origin\n\n' +
    '# files with their version in the path never change: a new version gets a new path\n/v/*\n  Cache-Control: public, max-age=31536000, immutable\n\n' +
    '/sw.js\n  Cache-Control: no-cache\n\n' +
    '# the language of each language folder (read by Bing)\n' + Object.entries(HL).map(([f, c]) => '/' + f + '/*\n  Content-Language: ' + c + '\n').join('\n') + '\n' +
    '# the test addresses (twistmentor.pages.dev and each preview, abc123.twistmentor.pages.dev) must never be listed in search\n' +
    'https://:project.pages.dev/*\n  X-Robots-Tag: noindex\n\n' +
    'https://:version.:project.pages.dev/*\n  X-Robots-Tag: noindex\n';
  const MV = Object.entries(moved || {}); // the old step addresses of routes.js, in every language
  const redirects = '# Cloudflare Pages: old addresses -> new ones (301). Old # links are handled by the app itself.\n' +
    '# (Cloudflare itself sends .../index.html to .../ and x.html to x.) The old GitHub folder typed on the new domain:\n' +
    '/twisttutor / 301\n/twisttutor/* /:splat 301\n' +
    // one rule for English and one for all language folders together (:lang): Cloudflare applied only the first 100 rules of a
    // 234-line file (live check, v71), so the list must stay short
    MV.map(([from, to]) => '/' + from + ' /' + to + ' 301\n/:lang/' + from + ' /:lang/' + to + ' 301').join('\n') + (MV.length ? '\n' : '');
  const rules = redirects.split('\n').filter((l) => l.trim() && !l.startsWith('#')).length;
  if (rules > 100) throw new Error('_redirects has ' + rules + ' rules; Cloudflare Pages applies only the first 100');
  if (CFG.HOST === 'cloudflare') { out.set('_headers', headers); out.set('_redirects', redirects); }
  else { out.set('tools/cloudflare/_headers', headers); out.set('tools/cloudflare/_redirects', redirects); }
}

// ---------- the news pages: made from tools/news-data.json by tools/news.mjs (the local news tool only adds to that file) ----------
// Cloudflare Pages answers /news/x.html with a redirect to /news/x: on that host the news addresses lose ".html"
// (canonical, og:url, feed, links between articles), so nothing points at a redirect
function newsCleanUrls(s) {
  if (CFG.HOST !== 'cloudflare') return s;
  return s.split(SITE + '/news/').map((part, i) => (i ? part.replace(/^([a-z0-9-]+)\.html/, '$1') : part)).join(SITE + '/news/')
    .replace(/(href=")(?!https?:|\.\.\/|#)([a-z0-9-]+)\.html(["#])/g, (all, a, name, end) => (name === 'index' ? a + './' + end : a + name + end));
}
// the news articles link to the app with # links (../#course=BLD): they get the real addresses (no redirect on the way)
function newsBuild() {
  const data = JSON.parse(rd('tools/news-data.json'));
  const c = sandbox('en'), RT = c.TT_ROUTES.make(c.TT_SITE); RT.gearPaths(c.GEAR);
  const links = (s) => s.replace(/href="\.\.\/(?:index\.html)?(#[^"]+)"/g, (all, hash) => { const to = RT.fromHash(hash.replace(/&amp;/g, '&'), c.GEAR); return to === null || to === undefined ? all : 'href="../' + esc(to) + '"'; });
  const dir = path.join(ROOT, 'news');
  for (const a of data.articles) for (const ext of ['.svg', '.png']) if (!fs.existsSync(path.join(dir, 'img', a.img + ext))) throw new Error('news: the picture news/img/' + a.img + ext + ' of "' + a.slug + '" is missing');
  let n = 0;
  const made = NEWS.newsPages(SITE + '/', data);
  for (const [f, raw] of made) {
    const next = newsCleanUrls(f.endsWith('.html') ? links(raw) : raw), p = path.join(dir, f);
    if (!fs.existsSync(p) || fs.readFileSync(p, 'utf8') !== next) { fs.writeFileSync(p, next); n++; }
  }
  // a page in news/ that no article stands for is an error: nothing is deleted without a person looking
  for (const f of fs.readdirSync(dir).filter((x) => x.endsWith('.html'))) if (!made.has(f)) throw new Error('news: news/' + f + ' is not in tools/news-data.json. Add the article there or remove the page.');
  return n;
}

// ---------- write, and remove pages of an earlier build that no longer exist ----------
function write(out) {
  const LIST = path.join(ROOT, 'tools', 'built-files.txt');
  const before = fs.existsSync(LIST) ? fs.readFileSync(LIST, 'utf8').split('\n').filter(Boolean) : [];
  let changed = 0;
  for (const [f, s] of out) {
    const p = path.join(ROOT, f);
    fs.mkdirSync(path.dirname(p), { recursive: true });
    if (!fs.existsSync(p) || fs.readFileSync(p, 'utf8') !== s) { fs.writeFileSync(p, s); changed++; }
  }
  const gone = before.filter((f) => !out.has(f));
  for (const f of gone) { // only files this script made itself (listed in built-files.txt); never anything else
    const p = path.join(ROOT, f);
    if (fs.existsSync(p) && /index\.html$|\.xml$|^pics\/.*\.svg$/.test(f)) { fs.unlinkSync(p); let d = path.dirname(p); while (d.startsWith(ROOT) && d !== ROOT && fs.readdirSync(d).length === 0) { fs.rmdirSync(d); d = path.dirname(d); } }
  }
  fs.writeFileSync(LIST, [...out.keys()].sort().join('\n') + '\n');
  return { changed, removed: gone.length };
}

const t0 = Date.now();
const { out, pages, LANGS, MOVED } = buildAll();
sitemaps(pages, out);
cloudflare(out, MOVED, LANGS);
const newsChanged = newsBuild();
const w = write(out);
fs.writeFileSync(path.join(ROOT, 'tools', 'pages.json'), JSON.stringify(pages.map(({ lang, path: p, listed, title, description, canonical, alternates, kind }) => ({ lang, path: p, listed, title, description, canonical, alternates, kind }))));
const listedN = pages.filter((p) => p.listed).length;
console.log('pages: ' + pages.length + ' (' + LANGS.length + ' languages), listed in search: ' + listedN + ', files written/changed: ' + w.changed + ', removed: ' + w.removed + (newsChanged ? ', news files updated: ' + newsChanged : '') + ', ' + ((Date.now() - t0) / 1000).toFixed(1) + ' s');
if (!process.argv.includes('--no-check')) {
  const r = await import('./check-pages.mjs');
  const bad = await r.check({ quiet: false });
  if (bad) { console.error('STOP: ' + bad + ' problem(s) found. Do not upload until they are fixed.'); process.exit(1); }
}
