// TwistMentor News: light/dark switch (same setting as the app), filter buttons, share button.
(function () {
  var root = document.documentElement;
  // light is the look for a new visitor; dark only when it was chosen (or "automatic" was chosen on a dark device)
  var saved = null;
  try { saved = localStorage.getItem('tt-theme'); } catch (e) { /* private mode */ }
  var dark = saved === 'dark' || (saved === 'auto' && window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches);
  root.classList.toggle('tt-dark', dark);
  root.dataset.theme = dark ? 'dark' : 'light';
  var btn = document.querySelector('.theme');
  if (btn) btn.onclick = function () {
    var t = root.classList.contains('tt-dark') ? 'light' : 'dark';
    root.dataset.theme = t;
    root.classList.toggle('tt-dark', t === 'dark');
    try { localStorage.setItem('tt-theme', t); } catch (e) { /* private mode */ }
  };
  var chips = document.querySelectorAll('.chip'), home = document.getElementById('home'), fil = document.getElementById('filtered');
  chips.forEach(function (c) {
    c.onclick = function () {
      var f = c.dataset.f;
      chips.forEach(function (x) { x.classList.toggle('on', x === c); });
      home.hidden = f !== 'all';
      fil.hidden = f === 'all';
      fil.querySelectorAll('.card').forEach(function (a) { a.hidden = a.dataset.k !== f; });
    };
  });
  var share = document.querySelector('.share');
  if (share && navigator.share) {
    share.hidden = false;
    share.onclick = function () { navigator.share({ title: document.title, url: location.href }).catch(function () {}); };
  }
})();

// the menu opens the app in the language the visitor uses there
(function () {
  var l = '';
  try { l = localStorage.getItem('tt-lang') || ''; } catch (e) { /* private mode */ }
  if (['de', 'es', 'pt', 'vi', 'hi', 'zh', 'ja', 'fr', 'pl', 'it'].indexOf(l) < 0) return;
  [].forEach.call(document.querySelectorAll('.nav a, .logo'), function (a) { a.setAttribute('href', a.getAttribute('href').replace(/^\.\.\//, '../' + l + '/')); });
})();
