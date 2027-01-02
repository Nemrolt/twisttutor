// Page titles, descriptions and main headings for every kind of page, in the 11 languages (site-plan §3).
// Used by the page generator (tools/build.mjs, the pre-made pages) and by the app (the title while you move between screens),
// so both always say the same. Names of courses, steps, sets and cases come from the data and are translated by the
// site's dictionary (lang/<code>.js); the words around them are here.
// The words of the other languages are a first draft: a native speaker should check them before that language is indexed
// (site-plan §0 #7). Rules: the distinct part first, the brand last; about 40-60 characters (zh/ja about 25-32).
(function (root) {
  'use strict';
  const BRAND = 'TwistMentor';
  const L = {
    en: {
      print: "{X} Algorithms PDF: Free Printable Sheet", printD: "A free printable sheet with all {N} {X} cases: a picture and an algorithm for each. Print it or save it as a PDF, A4 or US Letter. No sign-up.", printCourse: "{P} Cheat Sheet PDF: Free Printable Beginner Guide", printCourseD: "A free printable cheat sheet for the {P} beginner method: every step with its pictures and algorithms. Print it or save it as a PDF, A4 or US Letter.", printHub: "Printable Rubik's Cube Algorithm Sheets (PDF), Free", printHubD: "Free printable sheets for the Rubik's Cube: the beginner method, 2-Look OLL and PLL, OLL, PLL, F2L and the 2x2. Print them or save them as PDFs.",
      cube: "Rubik's Cube", cube3: "Rubik's Cube (3x3)",
      home: "TwistMentor: Learn the Rubik's Cube and Other Puzzles Free",
      homeD: "Free step-by-step courses, {algs} algorithms, a trainer, a timer and a camera solver for the Rubik's Cube, 2x2, Pyraminx and more. No sign-up, no ads.",
      hub: '{P}: How to Solve It, Algorithms and Tools', hubD: 'Learn to solve the {P} step by step, then practise its algorithms with pictures. Free, in simple words.',
      begin: 'How to Solve a {P}: Easy Beginner Method', beginD: 'Solve the {P} in {n} easy steps with pictures and animations{video}. Made for beginners and kids. Free, no sign-up.', video: ' and a video',
      course: '{C}: Step-by-Step Course for the {P}', step: '{S}: {C}, Step {n}', stepD: 'Step {n} of the {P} course: {T}',
      set: '{X} Algorithms: All {N} Cases with Pictures', setD: 'All {N} {X} cases for the {P} with pictures and the best algorithms. Practise them in the free trainer.',
      case: '{K} Algorithm ({X}) with Picture', caseTip: '{K} Algorithm ({X}): How to Spot and Solve It',
      caseD: 'The {K} is a {X} case on the {P}. Best algorithm: {A} ({m} moves). Practise it in the free trainer.',
      algs: "Rubik's Cube Algorithms: All Sets with Pictures", algsD: 'All {S} algorithm sets for the Rubik’s Cube and other puzzles: PLL, OLL, F2L and more, {N} cases with pictures. Free.',
      gear: 'Which Cube to Buy: Buying Guide for Speedcubes and Puzzles', gearD: 'Our picks for a first cube, faster cubes, other puzzles, timers and lube, with notes on who each one suits. No paid rankings.',
      gearCat: 'Best {X} for Beginners and Speedcubers', gearGuide: '{X}: Buying Guide', gearRules: 'How We Choose the Cubes in the Buying Guide', gearFind: 'Cube Finder: Find the Speedcube That Fits Your Wishes', gearFindD: 'Choose a puzzle, magnets, core magnets, MagLev, UV coating and a price level. See the cubes that have it all, or the closest ones.',
      moves: 'moves', courseNames: { CFOP2: 'CFOP Method', Roux: 'Roux Method', ZZ: 'ZZ Method', Petrus: 'Petrus Method', Mehta: 'Mehta Method', Heise: 'Heise Method', BLD: 'Blindfolded Solving', 'BLD-3style': '3-Style Blindfolded Method', FMC: 'Fewest Moves (FMC)', Yau: 'Yau Method', 'Sq1-Vandenbergh': 'Vandenbergh Method', 'Mega-S2L': 'Megaminx S2L', 'Pyra-1flip': '1-Flip Method' },
      tools: {
        TIMER: ["Rubik's Cube Timer with Scrambles: Free Online", 'A free speedcubing timer with scrambles for the 3x3 and nine other puzzles, averages of 5 and 12, and your times saved on your device.'],
        FULL: ["Rubik's Cube Solver: Scan Your Cube with the Camera", 'Point your camera at the cube or enter the colours, and get the solution step by step. For the 3x3, 2x2, 4x4, 5x5, Pyraminx, Skewb and Megaminx. Pictures stay on your device.'],
        SOLVER: ["Cross Solver: the Shortest White Cross on the Rubik's Cube", 'Put the white edges where they are on your cube and see the shortest way to solve the cross, move by move. Free, in your browser.'],
        TRAIN: ['Algorithm Trainer: Practise PLL, OLL and More Free', 'A free trainer that asks you the cases you are learning just before you would forget them. Works for every algorithm set; saved on your device.'],
        DRILL: ["Rubik's Cube Move Practice: Learn R, U, F and the Other Letters", 'Practise the move letters with a turning cube until you know them by heart. Free, for the 3x3 and the other puzzles.'],
        PLAY: ["Online Rubik's Cube Simulator: Turn a Cube in Your Browser", 'A free virtual cube: turn it with buttons or by dragging, scramble it and solve it. For the 3x3 and other puzzles.'],
        ANALYZE: ['Solve Analysis: See How Long Each CFOP Step Took', 'Enter a scramble and your solution and see the moves of every CFOP step: cross, the four pairs, OLL and PLL. Free.'],
        GUIDE: ["Rubik's Cube Guides: What to Learn Next", 'What to learn next, play any algorithm on a cube, your first competition and printable cheat sheets.'],
        FAV: ['Your Favourite Cases', 'The cases you marked with a star.'],
      },
      pages: {
        about: ['About TwistMentor', 'Who makes TwistMentor, a free site for learning the Rubik’s Cube and other twisty puzzles, and why it has no ads and no accounts.'],
        how: ['How We Make TwistMentor: Checked Algorithms and Translations', 'How the courses are written, how every algorithm is checked by a computer before it goes online, and how the translations are made.'],
        contact: ['Contact TwistMentor', 'How to report a mistake or send a question about TwistMentor.'],
        privacy: ['Privacy: No Accounts, No Cookies, No Ads', 'TwistMentor has no accounts, no ads and no cookies. Visits are counted without cookies, and nothing follows you to other sites. Your progress stays on your own device.'],
        notice: ['Site Notice', 'Who is responsible for TwistMentor.'],
        notation: ["Rubik's Cube Notation Explained: R, U, R' and More", 'What the letters in cube algorithms mean: R, L, U, D, F, B, the apostrophe, the 2, wide turns, slices and whole-cube turns, for every puzzle.'],
        methods: ['CFOP vs Roux vs ZZ: Which Method Should You Learn?', 'The ways to solve the Rubik’s Cube faster, side by side: what each method does, what it is good for, and which course to take next.'],
        findcase: ['Find My Case: Scan Your Cube to Find the OLL, PLL or F2L Case', 'Enter or scan your cube and see which case of a set it shows, with the algorithm that solves it.'],
        challenge: ['Challenge a Friend: Same Scramble, Who Is Faster?', 'Send a friend a link with your scramble and time. They solve the same scramble, and both of you see who was faster. No account.'],
        me: ['Your Progress', 'Your progress, times and settings, saved on this device.'],
        notfound: ['Page Not Found', 'This page does not exist (any more).'],
      },
    },
    de: {
      print: "{X} Algorithmen PDF: kostenloses Blatt zum Ausdrucken", printD: "Ein kostenloses Blatt mit allen {N} {X}-Fällen: zu jedem ein Bild und ein Algorithmus. Ausdrucken oder als PDF speichern, A4 oder US Letter. Ohne Anmeldung.", printCourse: "{P} Spickzettel PDF: kostenlose Anleitung für Anfänger zum Ausdrucken", printCourseD: "Ein kostenloser Spickzettel für die Anfängermethode ({P}): jeder Schritt mit Bildern und Algorithmen. Ausdrucken oder als PDF speichern, A4 oder US Letter.", printHub: "Zauberwürfel Algorithmen zum Ausdrucken (PDF), kostenlos", printHubD: "Kostenlose Blätter zum Ausdrucken: die Anfängermethode, 2-Look OLL und PLL, OLL, PLL, F2L und der 2x2. Ausdrucken oder als PDF speichern.",
      cube: 'Zauberwürfel', cube3: 'Zauberwürfel (3x3)',
      home: 'TwistMentor: Zauberwürfel und andere Puzzles kostenlos lernen',
      homeD: 'Kostenlose Kurse Schritt für Schritt, {algs} Algorithmen, Trainer, Timer und Kamera-Löser für den Zauberwürfel, 2x2, Pyraminx und mehr. Ohne Anmeldung, ohne Werbung.',
      hub: '{P}: lösen lernen, Algorithmen und Werkzeuge', hubD: 'Lerne, den {P} Schritt für Schritt zu lösen, und übe dann seine Algorithmen mit Bildern. Kostenlos, in einfachen Worten.',
      begin: '{P} lösen für Anfänger: einfache Anleitung', beginD: 'Löse den {P} in {n} einfachen Schritten mit Bildern und Animationen{video}. Für Anfänger und Kinder. Kostenlos, ohne Anmeldung.', video: ' und einem Video',
      course: '{C}: Kurs Schritt für Schritt ({P})', step: '{S}: {C}, Schritt {n}', stepD: 'Schritt {n} des Kurses ({P}): {T}',
      set: '{X} Algorithmen: alle {N} Fälle mit Bildern', setD: 'Alle {N} {X}-Fälle für den {P} mit Bildern und den besten Algorithmen. Übe sie im kostenlosen Trainer.',
      case: '{K}: Algorithmus ({X}) mit Bild', caseTip: '{K}: Algorithmus ({X}), erkennen und lösen',
      caseD: '{K} ist ein {X}-Fall für den {P}. Bester Algorithmus: {A} ({m} Züge). Übe ihn im kostenlosen Trainer.',
      algs: 'Zauberwürfel Algorithmen: alle Sets mit Bildern', algsD: 'Alle {S} Algorithmen-Sets für den Zauberwürfel und andere Puzzles: PLL, OLL, F2L und mehr, {N} Fälle mit Bildern. Kostenlos.',
      gear: 'Welchen Würfel kaufen? Kaufratgeber für Speedcubes', gearD: 'Unsere Empfehlungen für den ersten Würfel, schnellere Würfel, andere Puzzles, Timer und Lube, mit Hinweisen, für wen sie passen.',
      gearCat: '{X}: die besten für Anfänger und Speedcuber', gearGuide: '{X}: Kaufratgeber', gearRules: 'So wählen wir die Würfel im Kaufratgeber aus', gearFind: 'Würfel-Finder: Finde den Speedcube, der zu dir passt', gearFindD: 'Wähle Puzzle, Magnete, Kernmagnete, MagLev, UV-Beschichtung und Preisklasse. Sieh die Würfel, die alles haben, oder die ähnlichsten.',
      moves: 'Züge', courseNames: { CFOP2: 'CFOP-Methode', Roux: 'Roux-Methode', ZZ: 'ZZ-Methode', Petrus: 'Petrus-Methode', Mehta: 'Mehta-Methode', Heise: 'Heise-Methode', BLD: 'Blind lösen', 'BLD-3style': '3-Style (blind lösen)', FMC: 'Fewest Moves (FMC)', Yau: 'Yau-Methode', 'Sq1-Vandenbergh': 'Vandenbergh-Methode', 'Mega-S2L': 'Megaminx S2L', 'Pyra-1flip': '1-Flip-Methode' },
      tools: {
        TIMER: ['Zauberwürfel Timer mit Scrambles: kostenlos online', 'Ein kostenloser Speedcubing-Timer mit Scrambles für den 3x3 und neun andere Puzzles, Durchschnitt aus 5 und 12, deine Zeiten bleiben auf deinem Gerät.'],
        FULL: ['Zauberwürfel Löser: Würfel mit der Kamera scannen', 'Halte den Würfel vor die Kamera oder gib die Farben ein und bekomme die Lösung Schritt für Schritt. Für 3x3, 2x2, 4x4, 5x5, Pyraminx, Skewb und Megaminx.'],
        SOLVER: ['Kreuz-Löser: das kürzeste weiße Kreuz', 'Lege die weißen Kanten so wie auf deinem Würfel und sieh den kürzesten Weg zum Kreuz, Zug für Zug. Kostenlos im Browser.'],
        TRAIN: ['Algorithmen-Trainer: PLL, OLL und mehr kostenlos üben', 'Ein kostenloser Trainer, der dich die Fälle, die du lernst, kurz vor dem Vergessen wieder abfragt. Für jedes Set, gespeichert auf deinem Gerät.'],
        DRILL: ['Züge üben: R, U, F und die anderen Buchstaben lernen', 'Übe die Zug-Buchstaben mit einem drehenden Würfel, bis du sie auswendig kannst. Kostenlos, für den 3x3 und die anderen Puzzles.'],
        PLAY: ['Zauberwürfel online drehen: Simulator im Browser', 'Ein kostenloser virtueller Würfel: mit Knöpfen oder Ziehen drehen, verdrehen und lösen. Für den 3x3 und andere Puzzles.'],
        ANALYZE: ['Solve-Analyse: so lange dauerte jeder CFOP-Schritt', 'Gib Scramble und Lösung ein und sieh die Züge jedes CFOP-Schritts: Kreuz, die vier Paare, OLL und PLL. Kostenlos.'],
        GUIDE: ['Zauberwürfel Ratgeber: was du als Nächstes lernst', 'Was du als Nächstes lernst, jeden Algorithmus abspielen, dein erster Wettbewerb und Spickzettel zum Ausdrucken.'],
        FAV: ['Deine Lieblingsfälle', 'Die Fälle, die du mit einem Stern markiert hast.'],
      },
      pages: {
        about: ['Über TwistMentor', 'Wer TwistMentor macht, eine kostenlose Seite zum Lernen von Zauberwürfel und anderen Puzzles, und warum es keine Werbung und keine Konten gibt.'],
        how: ['So entsteht TwistMentor: geprüfte Algorithmen und Übersetzungen', 'Wie die Kurse geschrieben werden, wie ein Computer jeden Algorithmus prüft, bevor er online geht, und wie die Übersetzungen entstehen.'],
        contact: ['Kontakt', 'So meldest du einen Fehler oder stellst eine Frage zu TwistMentor.'],
        privacy: ['Datenschutz: keine Konten, keine Cookies, keine Werbung', 'TwistMentor hat keine Konten, keine Werbung und keine Cookies. Besuche werden ohne Cookies gezählt, und nichts folgt dir auf andere Seiten. Dein Fortschritt bleibt auf deinem Gerät.'],
        notice: ['Impressum', 'Wer für TwistMentor verantwortlich ist.'],
        notation: ['Zauberwürfel Notation erklärt: R, U, R’ und mehr', 'Was die Buchstaben in Algorithmen bedeuten: R, L, U, D, F, B, der Strich, die 2, breite Drehungen, Mittelschichten und ganze Würfeldrehungen.'],
        methods: ['CFOP, Roux oder ZZ: welche Methode lernen?', 'Die Wege, den Zauberwürfel schneller zu lösen, im Vergleich: was jede Methode macht, wofür sie gut ist und welcher Kurs als Nächstes passt.'],
        findcase: ['Meinen Fall finden: Würfel scannen und den OLL-, PLL- oder F2L-Fall sehen', 'Gib deinen Würfel ein oder scanne ihn und sieh, welcher Fall eines Sets es ist, mit dem Algorithmus dazu.'],
        challenge: ['Freunde herausfordern: gleicher Scramble, wer ist schneller?', 'Schick einem Freund einen Link mit deinem Scramble und deiner Zeit. Er löst denselben Scramble, und ihr seht, wer schneller war.'],
        me: ['Dein Fortschritt', 'Dein Fortschritt, deine Zeiten und Einstellungen, gespeichert auf diesem Gerät.'],
        notfound: ['Seite nicht gefunden', 'Diese Seite gibt es nicht (mehr).'],
      },
    },
    es: {
      print: "Algoritmos {X} en PDF: hoja gratis para imprimir", printD: "Una hoja gratis con los {N} casos de {X}: una imagen y un algoritmo para cada uno. Imprímela o guárdala como PDF, A4 o carta. Sin registro.", printCourse: "Chuleta del {P} en PDF: guía para principiantes gratis para imprimir", printCourseD: "Una chuleta gratis para el método de principiantes ({P}): cada paso con sus imágenes y algoritmos. Imprímela o guárdala como PDF, A4 o carta.", printHub: "Hojas de algoritmos del cubo de Rubik para imprimir (PDF), gratis", printHubD: "Hojas gratis para imprimir: el método de principiantes, 2-Look OLL y PLL, OLL, PLL, F2L y el 2x2. Imprímelas o guárdalas como PDF.",
      cube: 'cubo de Rubik', cube3: 'Cubo de Rubik (3x3)',
      home: 'TwistMentor: aprende el cubo de Rubik y otros puzles gratis',
      homeD: 'Cursos gratis paso a paso, {algs} algoritmos, entrenador, cronómetro y solucionador con cámara para el cubo de Rubik, 2x2, Pyraminx y más. Sin registro ni anuncios.',
      hub: '{P}: cómo resolverlo, algoritmos y herramientas', hubD: 'Aprende a resolver el {P} paso a paso y practica sus algoritmos con imágenes. Gratis y con palabras sencillas.',
      begin: 'Cómo resolver el {P}: método para principiantes', beginD: 'Resuelve el {P} en {n} pasos fáciles con imágenes y animaciones{video}. Para principiantes y niños. Gratis, sin registro.', video: ' y un vídeo',
      course: '{C}: curso paso a paso para el {P}', step: '{S}: {C}, paso {n}', stepD: 'Paso {n} del curso del {P}: {T}',
      set: 'Algoritmos {X}: los {N} casos con imágenes', setD: 'Los {N} casos de {X} para el {P} con imágenes y los mejores algoritmos. Practícalos en el entrenador gratuito.',
      case: 'Algoritmo {K} ({X}) con imagen', caseTip: 'Algoritmo {K} ({X}): cómo reconocerlo y resolverlo',
      caseD: '{K} es un caso de {X} del {P}. Mejor algoritmo: {A} ({m} movimientos). Practícalo en el entrenador gratuito.',
      algs: 'Algoritmos del cubo de Rubik: todos los sets con imágenes', algsD: 'Los {S} sets de algoritmos para el cubo de Rubik y otros puzles: PLL, OLL, F2L y más, {N} casos con imágenes. Gratis.',
      gear: 'Qué cubo comprar: guía de compra de speedcubes', gearD: 'Nuestras recomendaciones para el primer cubo, cubos más rápidos, otros puzles, cronómetros y lubricante, con notas sobre para quién es cada uno.',
      gearCat: '{X}: los mejores para principiantes y speedcubers', gearCatS: '{X}: los mejores', gearGuideS: '{X}', setS: 'Algoritmos {X}: {N} casos', printCourseS: 'Chuleta del {P} en PDF para principiantes', gearGuide: '{X}: guía de compra', gearRules: 'Cómo elegimos los cubos de la guía de compra', gearFind: 'Buscador de cubos: encuentra el speedcube ideal para ti', gearFindD: 'Elige puzle, imanes, imanes de núcleo, MagLev, recubrimiento UV y nivel de precio. Mira los cubos que lo tienen todo, o los más parecidos.',
      moves: 'movimientos', courseNames: { CFOP2: 'Método CFOP', Roux: 'Método Roux', ZZ: 'Método ZZ', Petrus: 'Método Petrus', Mehta: 'Método Mehta', Heise: 'Método Heise', BLD: 'Resolver a ciegas', 'BLD-3style': '3-Style a ciegas', FMC: 'Menos movimientos (FMC)', Yau: 'Método Yau', 'Sq1-Vandenbergh': 'Método Vandenbergh', 'Mega-S2L': 'Megaminx S2L', 'Pyra-1flip': 'Método 1-Flip' },
      tools: {
        TIMER: ['Cronómetro para el cubo de Rubik con mezclas: gratis online', 'Un cronómetro gratis para speedcubing con mezclas para el 3x3 y otros nueve puzles, medias de 5 y 12, y tus tiempos guardados en tu dispositivo.'],
        FULL: ['Solucionador del cubo de Rubik: escanea tu cubo con la cámara', 'Enseña el cubo a la cámara o introduce los colores y obtén la solución paso a paso. Para 3x3, 2x2, 4x4, 5x5, Pyraminx, Skewb y Megaminx.'],
        SOLVER: ['Solucionador de la cruz: la cruz blanca más corta', 'Coloca las aristas blancas como en tu cubo y mira el camino más corto para hacer la cruz, movimiento a movimiento. Gratis.'],
        TRAIN: ['Entrenador de algoritmos: practica PLL, OLL y más gratis', 'Un entrenador gratis que te pregunta los casos que aprendes justo antes de que los olvides. Para cualquier set, guardado en tu dispositivo.'],
        DRILL: ['Practica los movimientos: aprende R, U, F y las demás letras', 'Practica las letras de los movimientos con un cubo que gira hasta sabértelas de memoria. Gratis, para el 3x3 y los demás puzles.'],
        PLAY: ['Simulador del cubo de Rubik online: gira un cubo en el navegador', 'Un cubo virtual gratis: gíralo con botones o arrastrando, mézclalo y resuélvelo. Para el 3x3 y otros puzles.'],
        ANALYZE: ['Análisis de resolución: cuánto duró cada paso de CFOP', 'Introduce la mezcla y tu solución y mira los movimientos de cada paso de CFOP: cruz, los cuatro pares, OLL y PLL. Gratis.'],
        GUIDE: ['Guías del cubo de Rubik: qué aprender después', 'Qué aprender después, reproducir cualquier algoritmo, tu primera competición y chuletas para imprimir.'],
        FAV: ['Tus casos favoritos', 'Los casos que marcaste con una estrella.'],
      },
      pages: {
        about: ['Sobre TwistMentor', 'Quién hace TwistMentor, una web gratuita para aprender el cubo de Rubik y otros puzles, y por qué no tiene anuncios ni cuentas.'],
        how: ['Cómo hacemos TwistMentor: algoritmos comprobados y traducciones', 'Cómo se escriben los cursos, cómo un ordenador comprueba cada algoritmo antes de publicarlo y cómo se hacen las traducciones.'],
        contact: ['Contacto', 'Cómo avisar de un error o enviar una pregunta sobre TwistMentor.'],
        privacy: ['Privacidad: sin cuentas, sin cookies, sin anuncios', 'TwistMentor no tiene cuentas, ni anuncios, ni cookies. Las visitas se cuentan sin cookies y nada te sigue a otros sitios. Tu progreso se guarda solo en tu dispositivo.'],
        notice: ['Aviso legal', 'Quién es responsable de TwistMentor.'],
        notation: ['Notación del cubo de Rubik explicada: R, U, R’ y más', 'Qué significan las letras de los algoritmos: R, L, U, D, F, B, el apóstrofo, el 2, giros dobles, capas centrales y giros del cubo entero.'],
        methods: ['CFOP, Roux o ZZ: ¿qué método aprender?', 'Las formas de resolver el cubo de Rubik más rápido, comparadas: qué hace cada método, para qué sirve y qué curso seguir.'],
        findcase: ['Encuentra mi caso: escanea tu cubo y mira el caso de OLL, PLL o F2L', 'Introduce o escanea tu cubo y mira qué caso de un set muestra, con el algoritmo que lo resuelve.'],
        challenge: ['Reta a un amigo: misma mezcla, ¿quién es más rápido?', 'Envía a un amigo un enlace con tu mezcla y tu tiempo. Resuelve la misma mezcla y los dos veis quién fue más rápido.'],
        me: ['Tu progreso', 'Tu progreso, tus tiempos y ajustes, guardados en este dispositivo.'],
        notfound: ['Página no encontrada', 'Esta página no existe (ya).'],
      },
    },
    pt: {
      print: "Algoritmos {X} em PDF: folha grátis para imprimir", printD: "Uma folha grátis com os {N} casos de {X}: uma imagem e um algoritmo para cada um. Imprima ou salve como PDF, A4 ou Carta. Sem cadastro.", printCourse: "Cola do {P} em PDF: guia para iniciantes grátis para imprimir", printCourseD: "Uma cola grátis para o método para iniciantes ({P}): cada passo com imagens e algoritmos. Imprima ou salve como PDF, A4 ou Carta.", printHub: "Folhas de algoritmos do cubo mágico para imprimir (PDF), grátis", printHubD: "Folhas grátis para imprimir: o método para iniciantes, 2-Look OLL e PLL, OLL, PLL, F2L e o 2x2. Imprima ou salve como PDF.",
      cube: 'cubo mágico', cube3: 'Cubo mágico (3x3)',
      home: 'TwistMentor: aprenda o cubo mágico e outros quebra-cabeças grátis',
      homeD: 'Cursos grátis passo a passo, {algs} algoritmos, treinador, cronômetro e solucionador com câmera para o cubo mágico, 2x2, Pyraminx e mais. Sem cadastro, sem anúncios.',
      hub: '{P}: como montar, algoritmos e ferramentas', hubD: 'Aprenda a montar o {P} passo a passo e depois pratique os algoritmos com imagens. Grátis, em palavras simples.',
      begin: 'Como montar o {P}: passo a passo para iniciantes', beginD: 'Monte o {P} em {n} passos fáceis com imagens e animações{video}. Feito para iniciantes e crianças. Grátis, sem cadastro.', video: ' e um vídeo',
      course: '{C}: curso passo a passo para o {P}', step: '{S}: {C}, passo {n}', stepD: 'Passo {n} do curso do {P}: {T}',
      set: 'Algoritmos {X}: os {N} casos com imagens', setD: 'Os {N} casos de {X} para o {P} com imagens e os melhores algoritmos. Pratique no treinador grátis.',
      case: 'Algoritmo {K} ({X}) com imagem', caseTip: 'Algoritmo {K} ({X}): como reconhecer e resolver',
      caseD: '{K} é um caso de {X} do {P}. Melhor algoritmo: {A} ({m} movimentos). Pratique no treinador grátis.',
      algs: 'Algoritmos do cubo mágico: todos os sets com imagens', algsD: 'Os {S} sets de algoritmos para o cubo mágico e outros quebra-cabeças: PLL, OLL, F2L e mais, {N} casos com imagens. Grátis.',
      gear: 'Qual cubo comprar: guia de compra de speedcubes', gearD: 'Nossas indicações para o primeiro cubo, cubos mais rápidos, outros quebra-cabeças, cronômetros e lubrificante, com notas sobre para quem cada um serve.',
      gearCat: '{X}: os melhores para iniciantes e speedcubers', gearCatS: '{X}: os melhores', gearGuideS: '{X}', setS: 'Algoritmos {X}: {N} casos', printCourseS: 'Cola do {P} em PDF para iniciantes', gearGuide: '{X}: guia de compra', gearRules: 'Como escolhemos os cubos do guia de compra', gearFind: 'Buscador de cubos: encontre o speedcube ideal para você', gearFindD: 'Escolha quebra-cabeça, ímãs, ímãs do núcleo, MagLev, revestimento UV e faixa de preço. Veja os cubos que têm tudo, ou os mais parecidos.',
      moves: 'movimentos', courseNames: { CFOP2: 'Método CFOP', Roux: 'Método Roux', ZZ: 'Método ZZ', Petrus: 'Método Petrus', Mehta: 'Método Mehta', Heise: 'Método Heise', BLD: 'Montar às cegas', 'BLD-3style': '3-Style às cegas', FMC: 'Menos movimentos (FMC)', Yau: 'Método Yau', 'Sq1-Vandenbergh': 'Método Vandenbergh', 'Mega-S2L': 'Megaminx S2L', 'Pyra-1flip': 'Método 1-Flip' },
      tools: {
        TIMER: ['Cronômetro de cubo mágico com embaralhamentos: grátis online', 'Um cronômetro grátis de speedcubing com embaralhamentos para o 3x3 e mais nove quebra-cabeças, médias de 5 e 12, e seus tempos salvos no seu aparelho.'],
        FULL: ['Resolver cubo mágico online: solucionador com câmera', 'Mostre o cubo para a câmera ou digite as cores e receba a solução passo a passo. Para 3x3, 2x2, 4x4, 5x5, Pyraminx, Skewb e Megaminx.'],
        SOLVER: ['Solucionador da cruz: a cruz branca mais curta', 'Coloque as arestas brancas como no seu cubo e veja o caminho mais curto para a cruz, movimento a movimento. Grátis.'],
        TRAIN: ['Treinador de algoritmos: pratique PLL, OLL e mais grátis', 'Um treinador grátis que pergunta os casos que você está aprendendo pouco antes de você esquecer. Para qualquer set, salvo no seu aparelho.'],
        DRILL: ['Pratique os movimentos: aprenda R, U, F e as outras letras', 'Pratique as letras dos movimentos com um cubo que gira até saber de cor. Grátis, para o 3x3 e os outros quebra-cabeças.'],
        PLAY: ['Simulador de cubo mágico online: gire um cubo no navegador', 'Um cubo virtual grátis: gire com botões ou arrastando, embaralhe e monte. Para o 3x3 e outros quebra-cabeças.'],
        ANALYZE: ['Análise de resolução: quanto durou cada passo do CFOP', 'Digite o embaralhamento e a sua solução e veja os movimentos de cada passo do CFOP: cruz, os quatro pares, OLL e PLL. Grátis.'],
        GUIDE: ['Guias do cubo mágico: o que aprender depois', 'O que aprender depois, tocar qualquer algoritmo, sua primeira competição e colas para imprimir.'],
        FAV: ['Seus casos favoritos', 'Os casos que você marcou com uma estrela.'],
      },
      pages: {
        about: ['Sobre o TwistMentor', 'Quem faz o TwistMentor, um site grátis para aprender o cubo mágico e outros quebra-cabeças, e por que ele não tem anúncios nem contas.'],
        how: ['Como fazemos o TwistMentor: algoritmos verificados e traduções', 'Como os cursos são escritos, como um computador verifica cada algoritmo antes de ir ao ar e como as traduções são feitas.'],
        contact: ['Contato', 'Como avisar sobre um erro ou mandar uma pergunta sobre o TwistMentor.'],
        privacy: ['Privacidade: sem contas, sem cookies, sem anúncios', 'O TwistMentor não tem contas, anúncios nem cookies. As visitas são contadas sem cookies, e nada segue você para outros sites. Seu progresso fica só no seu aparelho.'],
        notice: ['Informações legais', 'Quem é responsável pelo TwistMentor.'],
        notation: ['Notação do cubo mágico explicada: R, U, R’ e mais', 'O que as letras dos algoritmos significam: R, L, U, D, F, B, o apóstrofo, o 2, giros duplos, camadas do meio e giros do cubo inteiro.'],
        methods: ['CFOP, Roux ou ZZ: qual método aprender?', 'As formas de montar o cubo mágico mais rápido, lado a lado: o que cada método faz, para que serve e qual curso fazer depois.'],
        findcase: ['Encontre meu caso: escaneie o cubo e veja o caso de OLL, PLL ou F2L', 'Digite ou escaneie o seu cubo e veja qual caso de um set ele mostra, com o algoritmo que o resolve.'],
        challenge: ['Desafie um amigo: mesmo embaralhamento, quem é mais rápido?', 'Mande para um amigo um link com o seu embaralhamento e o seu tempo. Ele monta o mesmo embaralhamento e vocês veem quem foi mais rápido.'],
        me: ['Seu progresso', 'Seu progresso, seus tempos e configurações, salvos neste aparelho.'],
        notfound: ['Página não encontrada', 'Esta página não existe (mais).'],
      },
    },
    vi: {
      print: "Công thức {X} PDF: bảng in miễn phí", printD: "Một bảng in miễn phí với tất cả {N} trường hợp {X}: mỗi trường hợp có hình và một công thức. In ra hoặc lưu thành PDF, khổ A4 hoặc Letter. Không cần đăng ký.", printCourse: "Bảng tóm tắt {P} PDF: hướng dẫn cho người mới, in miễn phí", printCourseD: "Một bảng tóm tắt miễn phí cho cách giải của người mới ({P}): mỗi bước có hình và công thức. In ra hoặc lưu thành PDF, khổ A4 hoặc Letter.", printHub: "Bảng công thức Rubik để in (PDF), miễn phí", printHubD: "Các bảng in miễn phí: cách giải cho người mới, 2-Look OLL và PLL, OLL, PLL, F2L và 2x2. In ra hoặc lưu thành PDF.",
      cube: 'rubik 3x3', cube3: 'Rubik 3x3',
      home: 'TwistMentor: học giải rubik và các khối xoay khác miễn phí',
      homeD: 'Khóa học miễn phí từng bước, {algs} công thức, công cụ luyện tập, đồng hồ bấm giờ và giải rubik bằng camera cho rubik 3x3, 2x2, Pyraminx và nhiều hơn. Không cần đăng ký, không quảng cáo.',
      hub: '{P}: cách giải, công thức và công cụ', hubD: 'Học giải {P} từng bước, rồi luyện các công thức với hình ảnh. Miễn phí, lời lẽ đơn giản.',
      begin: 'Cách giải {P} cho người mới: từng bước dễ hiểu', beginD: 'Giải {P} trong {n} bước dễ với hình ảnh và hoạt hình{video}. Dành cho người mới và trẻ em. Miễn phí, không cần đăng ký.', video: ' và video',
      course: '{C}: khóa học từng bước cho {P}', step: '{S}: {C}, bước {n}', stepD: 'Bước {n} của khóa học {P}: {T}',
      set: 'Công thức {X}: đủ {N} trường hợp có hình', setD: 'Đủ {N} trường hợp {X} cho {P} với hình ảnh và công thức tốt nhất. Luyện tập miễn phí với công cụ luyện tập.',
      case: 'Công thức {K} ({X}) có hình', caseTip: 'Công thức {K} ({X}): cách nhận biết và giải',
      caseD: '{K} là một trường hợp {X} của {P}. Công thức tốt nhất: {A} ({m} bước xoay). Luyện tập miễn phí.',
      algs: 'Công thức rubik: tất cả các bộ công thức có hình', algsD: 'Tất cả {S} bộ công thức cho rubik và các khối xoay khác: PLL, OLL, F2L và nhiều hơn, {N} trường hợp có hình. Miễn phí.',
      gear: 'Nên mua rubik nào: hướng dẫn chọn mua speedcube', gearD: 'Gợi ý của chúng tôi cho khối rubik đầu tiên, khối nhanh hơn, các khối xoay khác, đồng hồ và dầu bôi trơn, kèm ghi chú phù hợp với ai.',
      gearCat: '{X}: tốt nhất cho người mới và speedcuber', gearGuide: '{X}: hướng dẫn mua', gearRules: 'Cách chúng tôi chọn khối rubik trong hướng dẫn mua', gearFind: 'Tìm rubik: tìm speedcube hợp với bạn', gearFindD: 'Chọn loại khối, nam châm, nam châm lõi, MagLev, lớp phủ UV và mức giá. Xem các khối có đủ tất cả, hoặc các khối gần nhất.',
      moves: 'bước xoay', courseNames: { CFOP2: 'Phương pháp CFOP', Roux: 'Phương pháp Roux', ZZ: 'Phương pháp ZZ', Petrus: 'Phương pháp Petrus', Mehta: 'Phương pháp Mehta', Heise: 'Phương pháp Heise', BLD: 'Giải rubik bịt mắt', 'BLD-3style': '3-Style bịt mắt', FMC: 'Ít bước nhất (FMC)', Yau: 'Phương pháp Yau', 'Sq1-Vandenbergh': 'Phương pháp Vandenbergh', 'Mega-S2L': 'Megaminx S2L', 'Pyra-1flip': 'Phương pháp 1-Flip' },
      tools: {
        TIMER: ['Đồng hồ bấm giờ rubik có xáo trộn: miễn phí online', 'Đồng hồ speedcubing miễn phí với xáo trộn cho rubik 3x3 và chín khối xoay khác, trung bình 5 và 12, thời gian lưu trên thiết bị của bạn.'],
        FULL: ['Giải rubik online bằng camera', 'Đưa khối rubik trước camera hoặc nhập màu và nhận lời giải từng bước. Cho 3x3, 2x2, 4x4, 5x5, Pyraminx, Skewb và Megaminx.'],
        SOLVER: ['Giải dấu cộng: dấu cộng trắng ngắn nhất', 'Đặt các cạnh trắng như trên khối của bạn và xem cách ngắn nhất để làm dấu cộng, từng bước xoay. Miễn phí.'],
        TRAIN: ['Luyện công thức: luyện PLL, OLL và nhiều hơn miễn phí', 'Công cụ luyện tập miễn phí hỏi lại các trường hợp bạn đang học ngay trước khi bạn quên. Cho mọi bộ công thức, lưu trên thiết bị.'],
        DRILL: ['Luyện các bước xoay: học R, U, F và các chữ khác', 'Luyện các chữ ký hiệu bước xoay với một khối đang xoay cho đến khi thuộc lòng. Miễn phí, cho 3x3 và các khối khác.'],
        PLAY: ['Chơi rubik online: xoay khối rubik trên trình duyệt', 'Khối rubik ảo miễn phí: xoay bằng nút hoặc kéo, xáo trộn và giải. Cho 3x3 và các khối xoay khác.'],
        ANALYZE: ['Phân tích lần giải: mỗi bước CFOP mất bao lâu', 'Nhập xáo trộn và lời giải của bạn để xem các bước xoay của từng bước CFOP: dấu cộng, bốn cặp, OLL và PLL. Miễn phí.'],
        GUIDE: ['Hướng dẫn rubik: nên học gì tiếp theo', 'Nên học gì tiếp theo, phát bất kỳ công thức nào, cuộc thi đầu tiên và bảng công thức để in.'],
        FAV: ['Trường hợp yêu thích', 'Các trường hợp bạn đã đánh dấu sao.'],
      },
      pages: {
        about: ['Giới thiệu TwistMentor', 'Ai làm TwistMentor, một trang miễn phí để học rubik và các khối xoay khác, và vì sao không có quảng cáo hay tài khoản.'],
        how: ['Cách chúng tôi làm TwistMentor: công thức được kiểm tra và bản dịch', 'Các khóa học được viết thế nào, máy tính kiểm tra từng công thức trước khi đăng ra sao, và bản dịch được làm thế nào.'],
        contact: ['Liên hệ', 'Cách báo lỗi hoặc gửi câu hỏi về TwistMentor.'],
        privacy: ['Quyền riêng tư: không tài khoản, không cookie, không quảng cáo', 'TwistMentor không có tài khoản, quảng cáo hay cookie. Lượt truy cập được đếm mà không dùng cookie, và không có gì theo bạn sang trang khác. Tiến độ chỉ được lưu trên thiết bị của bạn.'],
        notice: ['Thông tin pháp lý', 'Ai chịu trách nhiệm về TwistMentor.'],
        notation: ['Ký hiệu rubik giải thích: R, U, R’ và nhiều hơn', 'Ý nghĩa các chữ trong công thức: R, L, U, D, F, B, dấu phẩy trên, số 2, xoay rộng, tầng giữa và xoay cả khối.'],
        methods: ['CFOP, Roux hay ZZ: nên học phương pháp nào?', 'So sánh các cách giải rubik nhanh hơn: mỗi phương pháp làm gì, hợp với ai và nên học khóa nào tiếp theo.'],
        findcase: ['Tìm trường hợp của tôi: quét rubik để xem trường hợp OLL, PLL hay F2L', 'Nhập hoặc quét khối rubik của bạn để xem đó là trường hợp nào, kèm công thức giải.'],
        challenge: ['Thách đấu bạn bè: cùng xáo trộn, ai nhanh hơn?', 'Gửi cho bạn một đường link có xáo trộn và thời gian của bạn. Bạn ấy giải cùng xáo trộn và hai người xem ai nhanh hơn.'],
        me: ['Tiến độ của bạn', 'Tiến độ, thời gian và cài đặt của bạn, lưu trên thiết bị này.'],
        notfound: ['Không tìm thấy trang', 'Trang này không tồn tại (nữa).'],
      },
    },
    hi: {
      print: "{X} एल्गोरिदम PDF: मुफ़्त प्रिंट करने वाली शीट", printD: "सभी {N} {X} केस की मुफ़्त शीट: हर केस की तस्वीर और एक एल्गोरिदम। प्रिंट करें या PDF के रूप में सेव करें, A4 या US Letter। साइन-अप नहीं।", printCourse: "{P} चीट शीट PDF: शुरुआती लोगों के लिए मुफ़्त गाइड", printCourseD: "{P} के शुरुआती तरीके की मुफ़्त चीट शीट: हर चरण अपनी तस्वीरों और एल्गोरिदम के साथ। प्रिंट करें या PDF के रूप में सेव करें, A4 या US Letter।", printHub: "रूबिक क्यूब एल्गोरिदम शीट प्रिंट के लिए (PDF), मुफ़्त", printHubD: "प्रिंट करने के लिए मुफ़्त शीट: शुरुआती तरीका, 2-Look OLL और PLL, OLL, PLL, F2L और 2x2। प्रिंट करें या PDF के रूप में सेव करें।",
      cube: 'रूबिक क्यूब', cube3: 'रूबिक क्यूब (3x3)',
      home: 'TwistMentor: रूबिक क्यूब और दूसरी पज़ल मुफ़्त सीखें',
      homeD: 'मुफ़्त कोर्स कदम दर कदम, {algs} एल्गोरिदम, ट्रेनर, टाइमर और कैमरा सॉल्वर: रूबिक क्यूब, 2x2, पिरामिंक्स और भी बहुत कुछ के लिए। बिना साइन-अप, बिना विज्ञापन।',
      hub: '{P}: कैसे सॉल्व करें, एल्गोरिदम और टूल', hubD: '{P} को कदम दर कदम सॉल्व करना सीखें, फिर चित्रों के साथ उसके एल्गोरिदम का अभ्यास करें। मुफ़्त, आसान शब्दों में।',
      begin: '{P} कैसे सॉल्व करें: आसान तरीका (beginner)', beginD: '{P} को {n} आसान कदमों में सॉल्व करें, चित्रों और एनिमेशन{video} के साथ। शुरुआती लोगों और बच्चों के लिए। मुफ़्त, बिना साइन-अप।', video: ' और वीडियो',
      course: '{C}: {P} के लिए कदम दर कदम कोर्स', step: '{S}: {C}, कदम {n}', stepD: '{P} कोर्स का कदम {n}: {T}',
      set: '{X} फार्मूले: सभी {N} केस चित्रों के साथ', setD: '{P} के सभी {N} {X} केस चित्रों और सबसे अच्छे एल्गोरिदम के साथ। मुफ़्त ट्रेनर में अभ्यास करें।',
      case: '{K} एल्गोरिदम ({X}) चित्र के साथ', caseTip: '{K} एल्गोरिदम ({X}): कैसे पहचानें और सॉल्व करें',
      caseD: '{K} {P} का एक {X} केस है। सबसे अच्छा एल्गोरिदम: {A} ({m} मूव)। मुफ़्त ट्रेनर में अभ्यास करें।',
      algs: 'रूबिक क्यूब एल्गोरिदम: सभी सेट चित्रों के साथ', algsD: 'रूबिक क्यूब और दूसरी पज़ल के सभी {S} एल्गोरिदम सेट: PLL, OLL, F2L और भी, {N} केस चित्रों के साथ। मुफ़्त।',
      gear: 'कौन सा क्यूब खरीदें: स्पीडक्यूब खरीदने की गाइड', gearD: 'पहले क्यूब, तेज़ क्यूब, दूसरी पज़ल, टाइमर और ल्यूब के लिए हमारे सुझाव, यह बताते हुए कि हर एक किसके लिए ठीक है।',
      gearCat: '{X}: शुरुआती और स्पीडक्यूबर के लिए सबसे अच्छे', gearCatS: '{X}: सबसे अच्छे', gearGuideS: '{X}', gearGuide: '{X}: खरीदने की गाइड', gearRules: 'हम खरीदने की गाइड में क्यूब कैसे चुनते हैं', gearFind: 'क्यूब फ़ाइंडर: अपने लिए सही स्पीडक्यूब खोजें', gearFindD: 'पज़ल, मैग्नेट, कोर मैग्नेट, MagLev, UV कोटिंग और कीमत का स्तर चुनें। वे क्यूब देखें जिनमें सब कुछ है, या जो सबसे पास हैं।',
      moves: 'मूव', courseNames: { CFOP2: 'CFOP तरीका', Roux: 'Roux तरीका', ZZ: 'ZZ तरीका', Petrus: 'Petrus तरीका', Mehta: 'Mehta तरीका', Heise: 'Heise तरीका', BLD: 'आँखें बंद करके सॉल्व', 'BLD-3style': '3-Style (आँखें बंद)', FMC: 'सबसे कम मूव (FMC)', Yau: 'Yau तरीका', 'Sq1-Vandenbergh': 'Vandenbergh तरीका', 'Mega-S2L': 'Megaminx S2L', 'Pyra-1flip': '1-Flip तरीका' },
      tools: {
        TIMER: ['रूबिक क्यूब टाइमर स्क्रैम्बल के साथ: मुफ़्त ऑनलाइन', '3x3 और नौ दूसरी पज़ल के लिए स्क्रैम्बल वाला मुफ़्त स्पीडक्यूबिंग टाइमर, 5 और 12 का औसत, आपके टाइम आपके डिवाइस पर सेव।'],
        FULL: ['रूबिक क्यूब सॉल्वर: कैमरे से स्कैन करें', 'क्यूब को कैमरे के सामने रखें या रंग डालें और कदम दर कदम हल पाएँ। 3x3, 2x2, 4x4, 5x5, पिरामिंक्स, स्क्यूब और मेगामिंक्स के लिए।'],
        SOLVER: ['क्रॉस सॉल्वर: सबसे छोटा सफ़ेद क्रॉस', 'सफ़ेद किनारों को अपने क्यूब की तरह रखें और क्रॉस का सबसे छोटा रास्ता देखें, एक-एक मूव। मुफ़्त।'],
        TRAIN: ['एल्गोरिदम ट्रेनर: PLL, OLL और भी मुफ़्त अभ्यास करें', 'मुफ़्त ट्रेनर जो आपके सीखे जा रहे केस भूलने से ठीक पहले फिर से पूछता है। हर सेट के लिए, आपके डिवाइस पर सेव।'],
        DRILL: ['मूव का अभ्यास: R, U, F और बाकी अक्षर सीखें', 'घूमते क्यूब के साथ मूव के अक्षरों का अभ्यास करें, जब तक याद न हो जाएँ। मुफ़्त, 3x3 और दूसरी पज़ल के लिए।'],
        PLAY: ['ऑनलाइन रूबिक क्यूब सिम्युलेटर: ब्राउज़र में क्यूब घुमाएँ', 'मुफ़्त वर्चुअल क्यूब: बटन या खींचकर घुमाएँ, स्क्रैम्बल करें और सॉल्व करें। 3x3 और दूसरी पज़ल के लिए।'],
        ANALYZE: ['सॉल्व का विश्लेषण: हर CFOP कदम में कितना समय लगा', 'स्क्रैम्बल और अपना हल डालें और हर CFOP कदम के मूव देखें: क्रॉस, चार जोड़े, OLL और PLL। मुफ़्त।'],
        GUIDE: ['रूबिक क्यूब गाइड: आगे क्या सीखें', 'आगे क्या सीखें, कोई भी एल्गोरिदम चलाएँ, आपकी पहली प्रतियोगिता और छापने के लिए चीट शीट।'],
        FAV: ['आपके पसंदीदा केस', 'जिन केस पर आपने स्टार लगाया।'],
      },
      pages: {
        about: ['TwistMentor के बारे में', 'TwistMentor कौन बनाता है, रूबिक क्यूब और दूसरी पज़ल सीखने की एक मुफ़्त साइट, और इसमें विज्ञापन और अकाउंट क्यों नहीं हैं।'],
        how: ['हम TwistMentor कैसे बनाते हैं: जाँचे हुए एल्गोरिदम और अनुवाद', 'कोर्स कैसे लिखे जाते हैं, ऑनलाइन आने से पहले कंप्यूटर हर एल्गोरिदम को कैसे जाँचता है, और अनुवाद कैसे बनते हैं।'],
        contact: ['संपर्क', 'TwistMentor में गलती कैसे बताएँ या सवाल कैसे भेजें।'],
        privacy: ['प्राइवेसी: कोई अकाउंट नहीं, कोई कुकी नहीं, कोई विज्ञापन नहीं', 'TwistMentor में कोई अकाउंट, विज्ञापन या कुकी नहीं है। विज़िट बिना कुकी के गिनी जाती हैं, और कुछ भी दूसरी साइटों पर आपका पीछा नहीं करता। आपकी प्रगति सिर्फ़ आपके डिवाइस पर रहती है।'],
        notice: ['साइट जानकारी', 'TwistMentor के लिए कौन ज़िम्मेदार है।'],
        notation: ['रूबिक क्यूब नोटेशन समझें: R, U, R’ और भी', 'एल्गोरिदम के अक्षरों का मतलब: R, L, U, D, F, B, अपॉस्ट्रॉफ़ी, 2, चौड़े मूव, बीच की परतें और पूरे क्यूब को घुमाना।'],
        methods: ['CFOP, Roux या ZZ: कौन सा तरीका सीखें?', 'रूबिक क्यूब को तेज़ सॉल्व करने के तरीके साथ-साथ: हर तरीका क्या करता है, किसके लिए अच्छा है और आगे कौन सा कोर्स लें।'],
        findcase: ['मेरा केस ढूँढें: क्यूब स्कैन करें और OLL, PLL या F2L केस देखें', 'अपना क्यूब डालें या स्कैन करें और देखें कि यह किस सेट का कौन सा केस है, उसके एल्गोरिदम के साथ।'],
        challenge: ['दोस्त को चुनौती दें: वही स्क्रैम्बल, कौन तेज़?', 'दोस्त को अपने स्क्रैम्बल और टाइम वाला लिंक भेजें। वह वही स्क्रैम्बल सॉल्व करे और दोनों देखें कि कौन तेज़ था।'],
        me: ['आपकी प्रगति', 'आपकी प्रगति, टाइम और सेटिंग, इस डिवाइस पर सेव।'],
        notfound: ['पेज नहीं मिला', 'यह पेज मौजूद नहीं है (अब)।'],
      },
    },
    zh: {
      print: "{X}公式PDF：免费打印表", printD: "免费打印表，包含全部{N}个{X}情况：每个情况都有图片和一个公式。可以打印或保存为PDF，A4或US Letter。无需注册。", printCourse: "{P}速查表PDF：免费打印的入门指南", printCourseD: "{P}入门方法的免费速查表：每一步都有图片和公式。可以打印或保存为PDF，A4或US Letter。", printHub: "魔方公式打印表（PDF），免费", printHubD: "免费打印表：入门方法、两步OLL和PLL、OLL、PLL、F2L和二阶。可以打印或保存为PDF。",
      cube: '魔方', cube3: '三阶魔方',
      home: 'TwistMentor：免费学魔方和其他异形魔方',
      homeD: '免费的分步教程、{algs}个公式、训练器、计时器和摄像头还原工具，适用于三阶魔方、二阶、金字塔等。无需注册，没有广告。',
      hub: '{P}：还原教程、公式和工具', hubD: '一步一步学会还原{P}，再用图片练习它的公式。免费，用简单的话讲解。',
      begin: '{P}还原教程：新手入门', beginD: '用{n}个简单步骤还原{P}，配有图片和动画{video}。适合新手和孩子。免费，无需注册。', video: '以及视频',
      course: '{C}：{P}分步教程', step: '{S}：{C}第{n}步', stepD: '{P}教程第{n}步：{T}',
      set: '{X}公式：全部{N}种情况（附图）', setD: '{P}全部{N}种{X}情况，附图片和最佳公式。在免费训练器里练习。',
      case: '{K}公式（{X}）附图', caseTip: '{K}公式（{X}）：如何识别和还原',
      caseD: '{K}是{P}的一种{X}情况。最佳公式：{A}（{m}步）。在免费训练器里练习。',
      algs: '魔方公式大全：所有公式集（附图）', algsD: '魔方和其他异形魔方的全部{S}个公式集：PLL、OLL、F2L等，共{N}种情况，附图片。免费。',
      gear: '买哪个魔方：速拧魔方选购指南', gearD: '第一个魔方、更快的魔方、其他魔方、计时器和润滑油的推荐，并说明各自适合谁。',
      gearCat: '{X}：新手和速拧玩家的最佳选择', gearGuide: '{X}：选购指南', gearRules: '我们如何在选购指南中挑选魔方', gearFind: '魔方查找器：找到适合你的速拧魔方', gearFindD: '选择魔方种类、磁力、核心磁铁、MagLev、UV 涂层和价位，查看全都符合的魔方，或最接近的魔方。',
      moves: '步', courseNames: { CFOP2: 'CFOP法', Roux: '桥式（Roux）', ZZ: 'ZZ法', Petrus: 'Petrus法', Mehta: 'Mehta法', Heise: 'Heise法', BLD: '盲拧', 'BLD-3style': '三循环盲拧（3-Style）', FMC: '最少步（FMC）', Yau: 'Yau法', 'Sq1-Vandenbergh': 'Vandenbergh法', 'Mega-S2L': '五魔方S2L', 'Pyra-1flip': '1-Flip法' },
      tools: {
        TIMER: ['魔方计时器（带打乱）：免费在线', '免费的速拧计时器，为三阶和其他九种魔方生成打乱，计算5次和12次平均，成绩保存在你的设备上。'],
        FULL: ['魔方在线还原：用摄像头扫描', '把魔方对准摄像头或输入颜色，得到一步一步的解法。支持三阶、二阶、四阶、五阶、金字塔、斜转和五魔方。'],
        SOLVER: ['底十字求解器：最短的白色十字', '按你的魔方摆好白色棱块，看最短的十字解法，一步一步。免费。'],
        TRAIN: ['公式训练器：免费练习PLL、OLL等', '免费训练器，在你快要忘记之前再次考你正在学的情况。适用于所有公式集，保存在你的设备上。'],
        DRILL: ['转动练习：学会R、U、F等字母', '用会转动的魔方练习转动字母，直到熟记。免费，适用于三阶和其他魔方。'],
        PLAY: ['在线魔方模拟器：在浏览器里转魔方', '免费的虚拟魔方：用按钮或拖动来转，打乱再还原。适用于三阶和其他魔方。'],
        ANALYZE: ['还原分析：每个CFOP步骤用了多久', '输入打乱和你的解法，查看每个CFOP步骤的转动：十字、四组F2L、OLL和PLL。免费。'],
        GUIDE: ['魔方指南：接下来学什么', '接下来学什么、播放任意公式、你的第一次比赛和可打印的公式表。'],
        FAV: ['你收藏的情况', '你标了星的情况。'],
      },
      pages: {
        about: ['关于TwistMentor', '谁在做TwistMentor——一个免费学习魔方和其他异形魔方的网站，以及为什么它没有广告也没有账号。'],
        how: ['我们如何制作TwistMentor：经过检查的公式和翻译', '教程是怎么写的，每个公式上线前如何由电脑检查，翻译是怎么做的。'],
        contact: ['联系我们', '如何报告错误或提出关于TwistMentor的问题。'],
        privacy: ['隐私：没有账号、没有Cookie、没有广告', 'TwistMentor没有账号、广告和Cookie。访问次数的统计不使用Cookie，也没有任何东西会跟着你到别的网站。你的进度只保存在你自己的设备上。'],
        notice: ['网站信息', '谁对TwistMentor负责。'],
        notation: ['魔方公式符号详解：R、U、R’等', '公式里的字母是什么意思：R、L、U、D、F、B、撇号、2、双层转、中层和整体转动。'],
        methods: ['CFOP、桥式还是ZZ：学哪种方法？', '更快还原魔方的几种方法对比：每种方法做什么、适合谁，以及接下来学哪个教程。'],
        findcase: ['找到我的情况：扫描魔方，查看OLL、PLL或F2L情况', '输入或扫描你的魔方，看看它是公式集中的哪种情况，以及对应的公式。'],
        challenge: ['挑战朋友：同一个打乱，谁更快？', '把带有你的打乱和成绩的链接发给朋友。他还原同一个打乱，你们就能看到谁更快。'],
        me: ['你的进度', '你的进度、成绩和设置，保存在这台设备上。'],
        notfound: ['找不到页面', '这个页面不存在（了）。'],
      },
    },
    ja: {
      print: "{X}手順PDF：無料で印刷できるシート", printD: "{X}の全{N}ケースを載せた無料シート：各ケースに図と手順がひとつずつ。印刷するか、PDFとして保存できます（A4またはUSレター）。登録不要。", printCourse: "{P}早見表PDF：無料で印刷できる初心者ガイド", printCourseD: "{P}の初心者向け解き方の無料早見表：各ステップに図と手順。印刷するか、PDFとして保存できます（A4またはUSレター）。", printHub: "ルービックキューブ手順シート（PDF）、無料で印刷", printHubD: "無料で印刷できるシート：初心者向け解き方、2-Look OLLとPLL、OLL、PLL、F2L、2x2。印刷するか、PDFとして保存できます。",
      cube: 'ルービックキューブ', cube3: 'ルービックキューブ（3x3）',
      home: 'TwistMentor：ルービックキューブと他のパズルを無料で学ぶ',
      homeD: '無料のステップごとのコース、{algs}の手順、トレーナー、タイマー、カメラで解くツール。ルービックキューブ、2x2、ピラミンクスなどに対応。登録不要、広告なし。',
      hub: '{P}：揃え方、手順、ツール', hubD: '{P}の揃え方をステップごとに学び、図で手順を練習しましょう。無料、やさしい言葉で。',
      begin: '{P}の揃え方 初心者向けの簡単な手順', beginD: '{P}を{n}つの簡単なステップで揃えましょう。図とアニメーション{video}つき。初心者と子ども向け。無料、登録不要。', video: '、動画',
      course: '{C}：{P}のステップごとのコース', step: '{S}：{C} ステップ{n}', stepD: '{P}のコース ステップ{n}：{T}',
      set: '{X} 手順一覧：全{N}パターン図解', setD: '{P}の{X}全{N}パターンを図と最良の手順で。無料のトレーナーで練習できます。',
      case: '{K}の手順（{X}）図解', caseTip: '{K}の手順（{X}）：見分け方と解き方',
      caseD: '{K}は{P}の{X}のパターンです。最良の手順：{A}（{m}手）。無料のトレーナーで練習できます。',
      algs: 'ルービックキューブの手順一覧：全セット図解', algsD: 'ルービックキューブと他のパズルの全{S}セット：PLL、OLL、F2Lなど、{N}パターンを図で。無料。',
      gear: 'どのキューブを買う？スピードキューブの選び方', gearD: '最初のキューブ、速いキューブ、他のパズル、タイマー、ルブのおすすめと、それぞれが誰に合うか。',
      gearCat: '{X}：初心者とスピードキューバーにおすすめ', gearCatS: '{X}：おすすめ', gearGuide: '{X}：選び方', gearRules: '選び方ガイドのキューブの選定方法', gearFind: 'キューブ検索：自分に合うスピードキューブを探す', gearFindD: 'パズル、磁石、コア磁石、MagLev、UVコーティング、価格帯を選ぶと、全部そろったキューブか、近いキューブが見つかります。',
      moves: '手', courseNames: { CFOP2: 'CFOP法', Roux: 'ルー法（Roux）', ZZ: 'ZZ法', Petrus: 'ペトルス法', Mehta: 'Mehta法', Heise: 'Heise法', BLD: '目隠し', 'BLD-3style': '3-Style（目隠し）', FMC: '最少手数（FMC）', Yau: 'Yau法', 'Sq1-Vandenbergh': 'Vandenbergh法', 'Mega-S2L': 'メガミンクス S2L', 'Pyra-1flip': '1-Flip法' },
      tools: {
        TIMER: ['ルービックキューブ タイマー（スクランブル付き）無料', '3x3と他の9種類のパズルのスクランブル付き無料タイマー。5回と12回の平均、記録は端末に保存されます。'],
        FULL: ['ルービックキューブ 解法ツール：カメラで読み取り', 'キューブをカメラに向けるか色を入力すると、解き方をステップごとに表示します。3x3、2x2、4x4、5x5、ピラミンクス、スキューブ、メガミンクスに対応。'],
        SOLVER: ['クロス ソルバー：最短の白いクロス', '白いエッジを自分のキューブと同じように置くと、最短のクロスの作り方を1手ずつ表示します。無料。'],
        TRAIN: ['手順トレーナー：PLL・OLLなどを無料で練習', '覚えている途中のパターンを、忘れる直前にもう一度出題する無料トレーナー。どのセットにも対応、端末に保存。'],
        DRILL: ['回転記号の練習：R、U、Fなどを覚える', '回るキューブで回転記号を覚えるまで練習。無料、3x3と他のパズルに対応。'],
        PLAY: ['ルービックキューブ シミュレーター：ブラウザで回す', '無料のバーチャルキューブ：ボタンやドラッグで回して、崩して、揃えよう。3x3と他のパズルに対応。'],
        ANALYZE: ['ソルブ分析：CFOPの各ステップにかかった時間', 'スクランブルと解き方を入力すると、CFOPの各ステップ（クロス、4つのペア、OLL、PLL）の手数がわかります。無料。'],
        GUIDE: ['ルービックキューブ ガイド：次に何を学ぶか', '次に何を学ぶか、好きな手順の再生、初めての大会、印刷できる手順表。'],
        FAV: ['お気に入りのパターン', '星をつけたパターン。'],
      },
      pages: {
        about: ['TwistMentorについて', 'ルービックキューブと他のパズルを学べる無料サイトTwistMentorを誰が作っているか、なぜ広告もアカウントもないのか。'],
        how: ['TwistMentorの作り方：チェック済みの手順と翻訳', 'コースの書き方、公開前にコンピューターがすべての手順をチェックする方法、翻訳の作り方。'],
        contact: ['お問い合わせ', '間違いの報告やTwistMentorについての質問の方法。'],
        privacy: ['プライバシー：アカウントなし、Cookieなし、広告なし', 'TwistMentorにはアカウント、広告、Cookieがありません。訪問はCookieなしで数えられ、ほかのサイトまで追いかけるものもありません。進み具合は自分の端末にだけ保存されます。'],
        notice: ['運営者情報', 'TwistMentorの責任者。'],
        notation: ['ルービックキューブの回転記号：R、U、R’など', '手順の記号の意味：R、L、U、D、F、B、ダッシュ、2、2層回し、中層、持ち替え。'],
        methods: ['CFOP・ルー・ZZ：どの解法を学ぶ？', 'ルービックキューブを速く揃える解法の比較：それぞれ何をするか、何に向いているか、次にどのコースを学ぶか。'],
        findcase: ['パターンを探す：キューブを読み取ってOLL・PLL・F2Lを判定', 'キューブを入力または読み取ると、セットのどのパターンかと、その手順がわかります。'],
        challenge: ['友達に挑戦：同じスクランブルでどちらが速い？', 'スクランブルとタイムのリンクを友達に送ろう。同じスクランブルを解いて、どちらが速かったかがわかります。'],
        me: ['あなたの記録', '進み具合、タイム、設定はこの端末に保存されます。'],
        notfound: ['ページが見つかりません', 'このページは存在しません。'],
      },
    },
    fr: {
      print: "Algorithmes {X} en PDF : fiche gratuite à imprimer", printD: "Une fiche gratuite avec les {N} cas {X} : une image et un algorithme pour chacun. Imprime-la ou enregistre-la en PDF, A4 ou US Letter. Sans inscription.", printCourse: "Fiche mémo {P} en PDF : guide débutant gratuit à imprimer", printCourseS: "Fiche mémo {P} en PDF pour débutants", printCourseD: "Une fiche mémo gratuite pour la méthode débutant ({P}) : chaque étape avec ses images et ses algorithmes. Imprime-la ou enregistre-la en PDF, A4 ou US Letter.", printHub: "Fiches d'algorithmes du Rubik's Cube à imprimer (PDF), gratuites", printHubD: "Fiches gratuites à imprimer : la méthode débutant, 2-Look OLL et PLL, OLL, PLL, F2L et le 2x2. Imprime-les ou enregistre-les en PDF.", cube: "Rubik's Cube", cube3: "Rubik's Cube (3x3)", home: "TwistMentor : apprends le Rubik's Cube et d'autres casse-tête gratuitement", homeD: "Cours gratuits pas à pas, {algs} algorithmes, entraîneur, chronomètre et solveur par caméra pour le Rubik's Cube, le 2x2, le Pyraminx et plus. Sans inscription, sans pub.", hub: "{P} : comment le résoudre, algorithmes et outils", hubD: "Apprends à résoudre le {P} pas à pas, puis entraîne-toi à ses algorithmes avec des images. Gratuit, avec des mots simples.", begin: "Comment résoudre un {P} : méthode débutant facile", beginD: "Résous le {P} en {n} étapes faciles avec des images et des animations{video}. Pour les débutants et les enfants. Gratuit, sans inscription.", video: ", plus une vidéo", course: "{C} : cours pas à pas pour le {P}", step: "{S} : {C}, étape {n}", stepD: "Étape {n} du cours du {P} : {T}", set: "Algorithmes {X} : les {N} cas avec images", setS: "Algorithmes {X} : {N} cas", setD: "Les {N} cas {X} pour le {P} avec des images et les meilleurs algorithmes. Entraîne-toi avec l'entraîneur gratuit.", case: "Algorithme {K} ({X}) avec image", caseTip: "Algorithme {K} ({X}) : le reconnaître et le résoudre", caseD: "{K} est un cas {X} du {P}. Meilleur algorithme : {A} ({m} mouvements). Entraîne-toi avec l'entraîneur gratuit.", algs: "Algorithmes du Rubik's Cube : toutes les séries avec images", algsD: "Les {S} séries d'algorithmes pour le Rubik's Cube et d'autres casse-tête : PLL, OLL, F2L et plus, {N} cas avec images. Gratuit.", gear: "Quel cube acheter : guide d'achat des speedcubes", gearD: "Nos choix pour un premier cube, des cubes plus rapides, d'autres casse-tête, des chronomètres et du lubrifiant, avec des notes pour savoir à qui chacun convient.", gearCat: "{X} : les meilleurs pour débutants et speedcubeurs", gearCatS: "{X} : les meilleurs", gearGuideS: "{X}", gearGuide: "{X} : guide d'achat", gearRules: "Comment nous choisissons les cubes du guide d'achat", gearFind: "Trouve ton cube : le speedcube qui te convient", gearFindD: "Choisis un casse-tête, des aimants, des aimants de noyau, MagLev, un revêtement UV et un niveau de prix. Vois les cubes qui ont tout, ou les plus proches.", moves: "mouvements",
      courseNames: { CFOP2: 'Méthode CFOP', Roux: 'Méthode Roux', ZZ: 'Méthode ZZ', Petrus: 'Méthode Petrus', Mehta: 'Méthode Mehta', Heise: 'Méthode Heise', BLD: "Résolution à l'aveugle", 'BLD-3style': "3-Style à l'aveugle", FMC: 'Fewest Moves (FMC)', Yau: 'Méthode Yau', 'Sq1-Vandenbergh': 'Méthode Vandenbergh', 'Mega-S2L': 'Megaminx S2L', 'Pyra-1flip': 'Méthode 1-Flip' },
      tools: {
        TIMER: ["Chronomètre Rubik's Cube avec mélanges : gratuit en ligne", "Un chronomètre de speedcubing gratuit avec des mélanges pour le 3x3 et neuf autres casse-tête, des moyennes de 5 et de 12, et tes temps enregistrés sur ton appareil."],
        FULL: ["Solveur de Rubik's Cube : scanne ton cube avec la caméra", "Montre ton cube à la caméra ou entre les couleurs, et reçois la solution pas à pas. Pour le 3x3, 2x2, 4x4, 5x5, Pyraminx, Skewb et Megaminx."],
        SOLVER: ["Solveur de croix : la croix blanche la plus courte", "Place les arêtes blanches comme sur ton cube et vois le chemin le plus court pour faire la croix, mouvement par mouvement. Gratuit."],
        TRAIN: ["Entraîneur d'algorithmes : PLL, OLL et plus, gratuit", "Un entraîneur gratuit qui te demande les cas que tu apprends juste avant que tu les oublies. Pour toutes les séries ; enregistré sur ton appareil."],
        DRILL: ["Mouvements du Rubik's Cube : apprends R, U, F et les autres lettres", "Entraîne-toi aux lettres des mouvements avec un cube qui tourne, jusqu'à les connaître par cœur. Gratuit, pour le 3x3 et les autres casse-tête."],
        PLAY: ["Simulateur de Rubik's Cube en ligne : tourne un cube dans ton navigateur", "Un cube virtuel gratuit : tourne-le avec des boutons ou en le faisant glisser, mélange-le et résous-le. Pour le 3x3 et d'autres casse-tête."],
        ANALYZE: ["Analyse de résolution : la durée de chaque étape de CFOP", "Entre un mélange et ta solution et vois les mouvements de chaque étape de CFOP : la croix, les quatre paires, OLL et PLL. Gratuit."],
        GUIDE: ["Guides du Rubik's Cube : quoi apprendre ensuite", "Quoi apprendre ensuite, jouer n'importe quel algorithme sur un cube, ta première compétition et des fiches à imprimer."],
        FAV: ["Tes cas favoris", "Les cas que tu as marqués avec une étoile."],
      },
      pages: {
        about: ["À propos de TwistMentor", "Qui fait TwistMentor, un site gratuit pour apprendre le Rubik's Cube et d'autres casse-tête, et pourquoi il n'a ni pub ni compte."],
        how: ["Comment nous faisons TwistMentor : algorithmes vérifiés et traductions", "Comment les cours sont écrits, comment un ordinateur vérifie chaque algorithme avant sa mise en ligne, et comment les traductions sont faites."],
        contact: ["Contact", "Comment signaler une erreur ou envoyer une question sur TwistMentor."],
        privacy: ["Confidentialité : pas de compte, pas de cookies, pas de pub", "TwistMentor n'a ni compte, ni pub, ni cookies. Les visites sont comptées sans cookies et rien ne te suit sur d'autres sites. Ta progression reste sur ton appareil."],
        notice: ["Mentions légales", "Qui est responsable de TwistMentor."],
        notation: ["Notation du Rubik's Cube expliquée : R, U, R' et plus", "Ce que veulent dire les lettres des algorithmes : R, L, U, D, F, B, l'apostrophe, le 2, les mouvements larges, les tranches et les rotations du cube."],
        methods: ["CFOP, Roux ou ZZ : quelle méthode apprendre ?", "Les façons de résoudre le Rubik's Cube plus vite, côte à côte : ce que fait chaque méthode, à quoi elle sert et quel cours suivre ensuite."],
        findcase: ["Trouve mon cas : scanne ton cube pour voir le cas OLL, PLL ou F2L", "Entre ou scanne ton cube et vois quel cas d'une série il montre, avec l'algorithme qui le résout."],
        challenge: ["Défie un ami : même mélange, qui est le plus rapide ?", "Envoie à un ami un lien avec ton mélange et ton temps. Il résout le même mélange, et vous voyez tous les deux qui a été le plus rapide."],
        me: ["Ta progression", "Ta progression, tes temps et tes réglages, enregistrés sur cet appareil."],
        notfound: ["Page introuvable", "Cette page n'existe pas (ou plus)."],
      },
    },
    pl: {
      print: "Algorytmy {X} w PDF: darmowy arkusz do druku", printD: "Darmowy arkusz ze wszystkimi przypadkami {X} ({N}): obrazek i algorytm do każdego. Wydrukuj go albo zapisz jako PDF, A4 lub US Letter. Bez rejestracji.", printCourse: "Ściąga PDF na {P}: darmowy poradnik dla początkujących do druku", printCourseS: "Ściąga PDF na {P} dla początkujących", printCourseD: "Darmowa ściąga do metody dla początkujących na {P}: każdy krok z obrazkami i algorytmami. Wydrukuj ją albo zapisz jako PDF, A4 lub US Letter.", printHub: "Algorytmy na kostkę Rubika do druku (PDF), za darmo", printHubD: "Darmowe arkusze do druku: metoda dla początkujących, 2-Look OLL i PLL, OLL, PLL, F2L i kostka 2x2. Wydrukuj je albo zapisz jako PDF.", cube: "kostkę Rubika", cube3: "Kostka Rubika (3x3)", cube3p: "kostkę Rubika (3x3)", home: "TwistMentor: naucz się układać kostkę Rubika i inne łamigłówki za darmo", homeD: "Darmowe kursy krok po kroku, {algs} algorytmów, trener, timer i solver z kamerą. Kostka Rubika, 2x2, Pyraminx i inne łamigłówki. Bez rejestracji, bez reklam.", hub: "{P}: jak ułożyć, algorytmy i narzędzia", hubD: "Naucz się układać {P} krok po kroku, a potem ćwicz algorytmy z obrazkami. Za darmo, prostymi słowami.", begin: "Jak ułożyć {P}: łatwa metoda dla początkujących", beginD: "Ułóż {P} w {n} łatwych krokach z obrazkami i animacjami{video}. Dla początkujących i dzieci. Za darmo, bez rejestracji.", video: " oraz filmem", course: "{C}: kurs krok po kroku na {P}", step: "{S}: {C}, krok {n}", stepD: "Krok {n} kursu na {P}: {T}", set: "Algorytmy {X}: wszystkie przypadki ({N}) z obrazkami", setS: "Algorytmy {X}: przypadki ({N})", setD: "Wszystkie przypadki {X} ({N}) na {P} z obrazkami i najlepszymi algorytmami. Ćwicz je w darmowym trenerze.", case: "Algorytm {K} ({X}) z obrazkiem", caseTip: "Algorytm {K} ({X}): jak go rozpoznać i ułożyć", caseD: "{K} to przypadek {X} na {P}. Najlepszy algorytm: {A} (liczba ruchów: {m}). Ćwicz go w darmowym trenerze.", algs: "Algorytmy na kostkę Rubika: wszystkie zestawy z obrazkami", algsD: "Wszystkie zestawy algorytmów ({S}) na kostkę Rubika i inne łamigłówki: PLL, OLL, F2L i więcej, {N} przypadków z obrazkami. Za darmo.", gear: "Jaką kostkę Rubika kupić: poradnik zakupowy", gearD: "Nasze typy na pierwszą kostkę, szybsze kostki, inne łamigłówki, timery i smar, z uwagami, dla kogo jest każda z nich.", gearCat: "{X}: najlepsze dla początkujących i speedcuberów", gearCatS: "{X}: najlepsze", gearGuideS: "{X}", gearGuide: "{X}: poradnik zakupowy", gearRules: "Jak wybieramy kostki do poradnika zakupowego", gearFind: "Znajdź swoją kostkę: speedcube dopasowany do ciebie", gearFindD: "Wybierz łamigłówkę, magnesy, magnesy w rdzeniu, MagLev, powłokę UV i poziom ceny. Zobacz kostki, które mają wszystko, albo najbliższe.", moves: "ruchy",
      pz: (p) => (/^\dx\d$/.test(p) ? 'kostkę ' + p : p),
      courseNames: { CFOP2: 'Metoda CFOP', Roux: 'Metoda Roux', ZZ: 'Metoda ZZ', Petrus: 'Metoda Petrus', Mehta: 'Metoda Mehta', Heise: 'Metoda Heise', BLD: "Układanie bez patrzenia", 'BLD-3style': "3-Style bez patrzenia", FMC: 'Najmniejsza liczba ruchów (FMC)', Yau: 'Metoda Yau', 'Sq1-Vandenbergh': 'Metoda Vandenbergha', 'Mega-S2L': 'Megaminx S2L', 'Pyra-1flip': 'Metoda 1-Flip' },
      tools: {
        TIMER: ["Timer do kostki Rubika z mieszaniem: za darmo online", "Darmowy timer do speedcubingu z mieszaniem dla 3x3 i dziewięciu innych łamigłówek, średnie z 5 i 12, a twoje czasy zapisane na twoim urządzeniu."],
        FULL: ["Solver kostki Rubika: zeskanuj kostkę kamerą", "Pokaż kostkę do kamery albo wpisz kolory i zobacz ułożenie krok po kroku. Działa z: 3x3, 2x2, 4x4, 5x5, Pyraminx, Skewb i Megaminx."],
        SOLVER: ["Solver krzyża: najkrótszy biały krzyż", "Ustaw białe krawędzie tak jak na swojej kostce i zobacz najkrótszą drogę do krzyża, ruch po ruchu. Za darmo."],
        TRAIN: ["Trener algorytmów: ćwicz PLL, OLL i inne za darmo", "Darmowy trener, który pyta o przypadki, których się uczysz, tuż zanim je zapomnisz. Dla każdego zestawu; zapisane na twoim urządzeniu."],
        DRILL: ["Ruchy kostki Rubika: naucz się R, U, F i innych liter", "Ćwicz litery ruchów na obracającej się kostce, aż poznasz je na pamięć. Za darmo, dla 3x3 i innych łamigłówek."],
        PLAY: ["Symulator kostki Rubika online: obracaj kostkę w przeglądarce", "Darmowa wirtualna kostka: obracaj ją przyciskami albo przeciąganiem, pomieszaj ją i ułóż. Dla 3x3 i innych łamigłówek."],
        ANALYZE: ["Analiza ułożenia: ile trwał każdy krok CFOP", "Wpisz mieszanie i swoje rozwiązanie i zobacz ruchy każdego kroku CFOP: krzyż, cztery pary, OLL i PLL. Za darmo."],
        GUIDE: ["Poradniki o kostce Rubika: czego uczyć się dalej", "Czego uczyć się dalej, odtwarzanie dowolnego algorytmu na kostce, twoje pierwsze zawody i ściągi do druku."],
        FAV: ["Twoje ulubione przypadki", "Przypadki oznaczone gwiazdką."],
      },
      pages: {
        about: ["O TwistMentor", "Kto tworzy TwistMentor, darmową stronę do nauki kostki Rubika i innych łamigłówek, i dlaczego nie ma na niej reklam ani kont."],
        how: ["Jak tworzymy TwistMentor: sprawdzone algorytmy i tłumaczenia", "Jak powstają kursy, jak komputer sprawdza każdy algorytm przed publikacją i jak powstają tłumaczenia."],
        contact: ["Kontakt", "Jak zgłosić błąd albo wysłać pytanie o TwistMentor."],
        privacy: ["Prywatność: bez kont, bez ciasteczek, bez reklam", "TwistMentor nie ma kont, reklam ani ciasteczek. Wizyty są liczone bez ciasteczek i nic nie śledzi cię na innych stronach. Twoje postępy zostają na twoim urządzeniu."],
        notice: ["Nota prawna", "Kto odpowiada za TwistMentor."],
        notation: ["Notacja kostki Rubika: co znaczą R, U, R’ i inne", "Co znaczą litery w algorytmach: R, L, U, D, F, B, apostrof, 2, ruchy szerokie, warstwy środkowe i obroty całej kostki."],
        methods: ["CFOP, Roux czy ZZ: której metody się uczyć?", "Sposoby na szybsze układanie kostki Rubika, obok siebie: co robi każda metoda, do czego jest dobra i który kurs wybrać dalej."],
        findcase: ["Znajdź mój przypadek: zeskanuj kostkę i zobacz przypadek OLL, PLL lub F2L", "Wpisz albo zeskanuj swoją kostkę i zobacz, który przypadek z zestawu pokazuje, razem z algorytmem."],
        challenge: ["Wyzwij znajomego: to samo mieszanie, kto szybszy?", "Wyślij znajomemu link ze swoim mieszaniem i czasem. Ułoży to samo mieszanie i oboje zobaczycie, kto był szybszy."],
        me: ["Twoje postępy", "Twoje postępy, czasy i ustawienia, zapisane na tym urządzeniu."],
        notfound: ["Nie znaleziono strony", "Ta strona (już) nie istnieje."],
      },
    },
    it: {
      print: "Algoritmi {X} in PDF: scheda gratis da stampare", printD: "Una scheda gratis con tutti i {N} casi {X}: un'immagine e un algoritmo per ognuno. Stampala o salvala in PDF, A4 o US Letter. Senza registrazione.", printCourse: "Promemoria PDF per {P}: guida per principianti da stampare", printCourseS: "Promemoria PDF per {P} per principianti", printCourseD: "Un promemoria gratis del metodo per principianti per {P}: ogni passo con le sue immagini e i suoi algoritmi. Stampalo o salvalo in PDF, A4 o US Letter.", printHub: "Schede di algoritmi del cubo di Rubik da stampare (PDF), gratis", printHubD: "Schede gratis da stampare: il metodo per principianti, 2-Look OLL e PLL, OLL, PLL, F2L e il 2x2. Stampale o salvale in PDF.", cube: "il cubo di Rubik", cube3: "il cubo di Rubik (3x3)", home: "TwistMentor: impara il cubo di Rubik e altri rompicapo gratis", homeD: "Corsi gratis passo dopo passo, {algs} algoritmi, allenatore, timer e risolutore con fotocamera per il cubo di Rubik, il 2x2, il Pyraminx e altro. Senza registrazione, senza pubblicità.", hub: "Come risolvere {P}: corsi, algoritmi e strumenti", hubD: "Impara a risolvere {P} passo dopo passo, poi allenati con i suoi algoritmi e le immagini. Gratis, con parole semplici.", begin: "Come risolvere {P}: metodo facile per principianti", beginD: "Risolvi {P} in {n} passi facili con immagini e animazioni{video}. Per principianti e bambini. Gratis, senza registrazione.", video: ", più un video", course: "{C}: corso passo dopo passo per {P}", step: "{S}: {C}, passo {n}", stepD: "Passo {n} del corso per {P}: {T}", set: "Algoritmi {X}: tutti i {N} casi con immagini", setS: "Algoritmi {X}: {N} casi", setD: "Tutti i {N} casi {X} per {P} con immagini e i migliori algoritmi. Allenati con l'allenatore gratis.", case: "Algoritmo {K} ({X}) con immagine", caseTip: "Algoritmo {K} ({X}): come riconoscerlo e risolverlo", caseD: "{K} è un caso {X} per {P}. Miglior algoritmo: {A} ({m} mosse). Allenati con l'allenatore gratis.", algs: "Algoritmi del cubo di Rubik: tutti i set con immagini", algsD: "Tutti i {S} set di algoritmi per il cubo di Rubik e altri rompicapo: PLL, OLL, F2L e altro, {N} casi con immagini. Gratis.", gear: "Quale cubo comprare: guida all'acquisto degli speedcube", gearD: "Le nostre scelte per il primo cubo, cubi più veloci, altri rompicapo, timer e lubrificante, con note su a chi va bene ognuno.", gearCat: "{X}: i migliori per principianti e speedcuber", gearCatS: "{X}: i migliori", gearGuideS: "{X}", gearGuide: "{X}: guida all'acquisto", gearRules: "Come scegliamo i cubi della guida all'acquisto", gearFind: "Trova il tuo cubo: lo speedcube adatto a te", gearFindD: "Scegli rompicapo, magneti, magneti nel nucleo, MagLev, rivestimento UV e fascia di prezzo. Vedi i cubi che hanno tutto, o i più simili.", moves: "mosse",
      pz: (p) => (/^S[kq]/.test(p) ? 'lo ' : 'il ') + p, pzHub: true,
      courseNames: { CFOP2: 'Metodo CFOP', Roux: 'Metodo Roux', ZZ: 'Metodo ZZ', Petrus: 'Metodo Petrus', Mehta: 'Metodo Mehta', Heise: 'Metodo Heise', BLD: "Risolvere da bendati", 'BLD-3style': "3-Style da bendati", FMC: 'Fewest Moves (FMC)', Yau: 'Metodo Yau', 'Sq1-Vandenbergh': 'Metodo Vandenbergh', 'Mega-S2L': 'Megaminx S2L', 'Pyra-1flip': 'Metodo 1-Flip' },
      tools: {
        TIMER: ["Timer per il cubo di Rubik con scramble: gratis online", "Un timer gratis per lo speedcubing con scramble per il 3x3 e altri nove rompicapo, medie di 5 e di 12, e i tuoi tempi salvati sul tuo dispositivo."],
        FULL: ["Risolutore del cubo di Rubik: scansiona il cubo con la fotocamera", "Mostra il cubo alla fotocamera o inserisci i colori e ricevi la soluzione passo dopo passo. Per 3x3, 2x2, 4x4, 5x5, Pyraminx, Skewb e Megaminx."],
        SOLVER: ["Risolutore della croce: la croce bianca più corta", "Metti gli spigoli bianchi come sul tuo cubo e vedi la strada più corta per fare la croce, mossa dopo mossa. Gratis."],
        TRAIN: ["Allenatore di algoritmi: PLL, OLL e altro, gratis", "Un allenatore gratis che ti chiede i casi che stai imparando poco prima che tu li dimentichi. Per ogni set; salvato sul tuo dispositivo."],
        DRILL: ["Mosse del cubo di Rubik: impara R, U, F e le altre lettere", "Allenati con le lettere delle mosse su un cubo che gira, finché le sai a memoria. Gratis, per il 3x3 e gli altri rompicapo."],
        PLAY: ["Simulatore del cubo di Rubik online: gira un cubo nel browser", "Un cubo virtuale gratis: giralo con i pulsanti o trascinando, mescolalo e risolvilo. Per il 3x3 e altri rompicapo."],
        ANALYZE: ["Analisi della risoluzione: quanto è durato ogni passo di CFOP", "Inserisci lo scramble e la tua soluzione e vedi le mosse di ogni passo di CFOP: croce, le quattro coppie, OLL e PLL. Gratis."],
        GUIDE: ["Guide del cubo di Rubik: cosa imparare dopo", "Cosa imparare dopo, riprodurre qualsiasi algoritmo su un cubo, la tua prima competizione e promemoria da stampare."],
        FAV: ["I tuoi casi preferiti", "I casi che hai segnato con una stella."],
      },
      pages: {
        about: ["Chi siamo: TwistMentor", "Chi fa TwistMentor, un sito gratis per imparare il cubo di Rubik e altri rompicapo, e perché non ha pubblicità né account."],
        how: ["Come facciamo TwistMentor: algoritmi controllati e traduzioni", "Come vengono scritti i corsi, come un computer controlla ogni algoritmo prima che vada online e come vengono fatte le traduzioni."],
        contact: ["Contatti", "Come segnalare un errore o inviare una domanda su TwistMentor."],
        privacy: ["Privacy: niente account, niente cookie, niente pubblicità", "TwistMentor non ha account, pubblicità o cookie. Le visite vengono contate senza cookie e niente ti segue su altri siti. I tuoi progressi restano sul tuo dispositivo."],
        notice: ["Note legali", "Chi è responsabile di TwistMentor."],
        notation: ["Notazione del cubo di Rubik spiegata: R, U, R’ e altro", "Cosa significano le lettere degli algoritmi: R, L, U, D, F, B, l'apostrofo, il 2, le mosse larghe, gli strati centrali e le rotazioni del cubo."],
        methods: ["CFOP, Roux o ZZ: quale metodo imparare?", "I modi per risolvere il cubo di Rubik più in fretta, a confronto: cosa fa ogni metodo, a cosa serve e quale corso seguire dopo."],
        findcase: ["Trova il mio caso: scansiona il cubo e vedi il caso OLL, PLL o F2L", "Inserisci o scansiona il tuo cubo e vedi quale caso di un set mostra, con l'algoritmo che lo risolve."],
        challenge: ["Sfida un amico: stesso scramble, chi è più veloce?", "Manda a un amico un link con il tuo scramble e il tuo tempo. Risolve lo stesso scramble e vedete tutti e due chi è stato più veloce."],
        me: ["I tuoi progressi", "I tuoi progressi, i tuoi tempi e le impostazioni, salvati su questo dispositivo."],
        notfound: ["Pagina non trovata", "Questa pagina non esiste (più)."],
      },
    },
  };
  const fill = (s, v) => String(s).replace(/\{(\w+)\}/g, (_, k) => (v[k] === undefined ? '' : v[k]));
  const clip = (s, n) => { s = String(s || '').replace(/\s+/g, ' ').trim(); if (s.length <= n) return s; const cut = s.slice(0, n + 1), dot = Math.max(cut.lastIndexOf('. '), cut.lastIndexOf('。'), cut.lastIndexOf('। ')); return dot > n * 0.5 ? cut.slice(0, dot + 1) : cut.slice(0, cut.lastIndexOf(' ') > n * 0.6 ? cut.lastIndexOf(' ') : n).replace(/[,;:]$/, '') + '…'; };
  // search results show about 60 characters of a title (about 30 in Chinese and Japanese, whose signs are twice as wide):
  // the " - TwistMentor" ending is left off a title that would be longer than that, so the words that matter stay visible
  const width = (t) => { let w = 0; for (const ch of t) w += /[\u2E80-\u9FFF\uAC00-\uD7AF\uFF00-\uFFEF]/.test(ch) ? 2 : 1; return w; };
  // a title longer than 70 (wide letters count double) uses the language's short form of the same template, if it has one
  const fit = (w, key, v) => { const a = fill(w[key], v); return width(a) > 70 && w[key + 'S'] ? fill(w[key + 'S'], v) : a; };
  const withBrand = (t) => t.indexOf(BRAND) === 0 || width(t + ' - ' + BRAND) > 65 ? t : t + ' - ' + BRAND;
  const countAlgs = (site) => site.ALGSETS.reduce((a, s) => a + s.g.reduce((b, g) => b + g.c.length, 0), 0);
  const stripParen = (s) => String(s).replace(/\s*\([^)]*\)\s*$/, '');

  // the name of a puzzle in a sentence: the 3x3 is "the Rubik's Cube"
  function puzzleName(p, lang) { const w = L[lang] || L.en; return p === '3x3' ? w.cube : w.pz ? w.pz(p) : p; } // pz: the name inside a sentence (pl: the case a verb asks for, it: with its article)
  // a set's name as people search it: the puzzle in front for the other puzzles ("2x2 CLL"), no explanation in brackets
  function setName(s, site, t) {
    const f = site.famOf(s), n = /-algs$/.test(s.id) ? t('Course cases') : t(stripParen(s.n));
    return f === '3x3' || n.indexOf(f) === 0 ? n : f + ' ' + n;
  }
  function courseName(c, lang, t, site) {
    const w = L[lang] || L.en, id = c.id || 'Beginner';
    return w.courseNames[id] || t(c.n);
  }
  // the words after the last dot ("CFOP · Step 1 · The cross on the bottom" -> "The cross on the bottom"). The language files
  // often hold only the whole name: then the last part of its translation
  const stepName = (g, t) => {
    const full = String(g.n), last = full.split(' · ').pop(), tl = t(last);
    if (tl !== last) return tl;
    const tf = String(t(full)); return tf !== full ? tf.split(/\s*[·・]\s*/).pop() : last;
  };
  const firstAlg = (k) => (k.a && k.a[0] ? k.a[0].m : '');
  const moveCount = (alg) => String(alg).replace(/[()]/g, ' ').trim().split(/\s+/).filter((x) => x && !/^[xyz]['2]*$/.test(x) && !/^\(?U['2]*\)?$/.test(x) || false).length;

  // r: a route of routes.js; t: the dictionary of the language; ctx: { site, gear, routes }
  // -> { title (with the brand), h1, description, index }   index: false = the page asks not to be in search results
  function meta(r, lang, t, ctx) {
    const w = L[lang] || L.en, site = ctx.site, P = (p) => puzzleName(p, lang);
    let title = '', h1 = '', d = '', index = true;
    const tr = (s) => (s ? t(s) : '');
    switch (r.kind) {
      case 'home': title = w.home; h1 = w.home.replace(/^TwistMentor ?: ?|^TwistMentor：/, ''); h1 = h1.charAt(0).toUpperCase() + h1.slice(1); /* a heading starts with a capital (es, pt, vi: "aprende" after the brand) */ d = fill(w.homeD, { algs: countAlgs(site).toLocaleString(lang === 'en' ? 'en-US' : lang) }); break;
      case 'hub': title = fill(w.hub, { P: r.puzzle === '3x3' ? w.cube3 : w.pzHub ? P(r.puzzle) : r.puzzle }); d = fill(w.hubD, { P: P(r.puzzle) }); break;
      case 'course': {
        const c = r.course, id = c.id || 'Beginner', path = site.CPATH_OF[id];
        const isBegin = ctx.routes.coursePath(c).endsWith('/beginner/');
        if (isBegin) { title = fill(w.begin, { P: P(r.puzzle) }); d = fill(w.beginD, { P: P(r.puzzle), n: c.g.length, video: c.v ? w.video : '' }); }
        else { title = fill(w.course, { C: courseName(c, lang, t, site), P: P(r.puzzle) }); d = path ? tr(path.line) + ' ' + tr(path.text) : ''; }
        break;
      }
      case 'step': {
        const c = r.course, g = r.step, n = ctx.routes.stepNum(g) || c.g.indexOf(g) + 1;
        title = fill(w.step, { S: stepName(g, t), C: courseName(c, lang, t, site), n });
        d = fill(w.stepD, { n, P: P(r.puzzle), T: (g.t || []).slice(0, 2).map(tr).join(' ') });
        break;
      }
      case 'set': {
        const s = r.set, N = s.g.reduce((a, g) => a + g.c.length, 0), X = setName(s, site, t), pr = site.PATH_OF[s.id];
        title = fit(w, 'set', { X, N }); if (lang === 'en' && title.length > 60) title = title.replace(' with Pictures', ''); d = (pr ? tr(pr.line) + ' ' : '') + fill(w.setD, { N, X, P: P(r.puzzle) });
        if (s.id === 'Patterns') { title = t(s.n) + ': ' + N + ' ' + (lang === 'en' ? 'Patterns to Make on a Rubik’s Cube' : t('Pattern gallery')); }
        break;
      }
      case 'case': {
        const s = r.set, k = r.kase, X = setName(s, site, t), A = firstAlg(k), K = t(stripParen(k.n));
        title = fill(k.h ? w.caseTip : w.case, { K, X }); d = fill(w.caseD, { K, X, P: P(r.puzzle), A, m: moveCount(A) });
        index = !!ctx.casePasses && ctx.casePasses(s, k);
        break;
      }
      case 'printhub': title = w.printHub; d = w.printHubD; break;
      case 'print': {
        if (r.set) { const s = r.set, N = s.g.reduce((a, g) => a + g.c.length, 0), X = setName(s, site, t); title = fill(w.print, { X }); d = fill(w.printD, { X, N }); }
        else { const PP = r.puzzle === '3x3' ? (lang === 'en' ? "Rubik's Cube" : w.cube3p || w.cube3) : P(r.puzzle); title = fit(w, 'printCourse', { P: PP }); d = fill(w.printCourseD, { P: PP }); }
        if (lang === 'en' && title.length > 60) title = title.replace(': Free Printable Sheet', ': Free Printable');
        break;
      }
      case 'tool': { const x = w.tools[r.tool] || L.en.tools[r.tool]; title = x[0]; d = x[1]; index = !['FAV', 'GUIDE'].includes(r.tool); break; }
      case 'page': {
        if (r.page === 'algs') { const S = site.ALGSETS.length; title = w.algs; d = fill(w.algsD, { S, N: countAlgs(site).toLocaleString(lang === 'en' ? 'en-US' : lang) }); break; }
        const x = w.pages[r.page] || L.en.pages[r.page] || [r.page, '']; title = x[0]; d = x[1];
        index = !['me', 'challenge', 'notfound'].includes(r.page);
        break;
      }
      case 'gear': {
        const g = ctx.gear;
        if (r.view === 'home' || !g) { title = w.gear; d = w.gearD; break; }
        if (r.view === 'find') { title = w.gearFind || L.en.gearFind; d = w.gearFindD || L.en.gearFindD; break; }
        if (r.view === 'rules') { title = w.gearRules; d = tr(((g.rules || [])[0] || {}).t ? g.rules[0].t[0] : (g.rules || [])[0]) || w.gearD; break; }
        if (r.view === 'cat') { const c = (g.cats || []).find((x) => x.id === r.id) || {}; title = fit(w, 'gearCat', { X: tr(c.n) }); if (lang === 'en' && title.length > 60) title = title.replace(/ for [^:]*$/, ''); d = tr((c.intro || c.t || [])[0] || c.line || '') || w.gearD; break; }
        if (r.view === 'guide') { const c = (g.guide || []).find((x) => x.id === r.id) || {}; title = fit(w, 'gearGuide', { X: tr(c.n) }); d = tr((c.t || c.p || [])[0] || ''); break; }
        break;
      }
      default: title = BRAND;
    }
    h1 = h1 || title;
    d = clip(typeof d === 'string' ? d : '', 158);
    return { title: withBrand(title), h1, description: d, index };
  }
  root.TT_SEO = { L, meta, puzzleName, setName, courseName, stepName, clip, fill, moveCount, firstAlg, BRAND };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.TT_SEO;
})(typeof window !== 'undefined' ? window : globalThis);
