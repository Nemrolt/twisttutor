// TwistMentor News: light/dark switch (same setting as the app), filter buttons, share button.
(function () {
  var root = document.documentElement;
  var btn = document.querySelector('.theme');
  if (btn) btn.onclick = function () {
    var t = root.dataset.theme === 'light' ? 'dark' : 'light';
    root.dataset.theme = t;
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
