// The Print button in the header of a course or algorithm set. It opens print.html, the printable cheat sheet for that item,
// which lays out its pages and opens the browser's print dialog (print, or save as PDF).
window.TTPrint = {
  // items that do not print well yet get no button
  skip: { set: [], course: [] },
  icon: '<path d="M7 9V3h10v6"/><rect x="3" y="9" width="18" height="8" rx="2"/><path d="M7 14h10v7H7z"/>',
  // head: the header row; next: the button it goes after (Copy link); item: { kind: 'set' | 'course', id, name, text }
  add(head, next, item) {
    if (!item || !item.id || this.skip[item.kind].includes(item.id)) return;
    const wrap = document.createElement('div'), b = document.createElement('button');
    wrap.className = 'headbtns';
    next.replaceWith(wrap);
    wrap.appendChild(next);
    b.className = 'btn sharebtn printbtn';
    b.type = 'button';
    b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true">' + this.icon + '</svg><span>Print</span>';
    b.title = 'Print this as a cheat sheet, or save it as a PDF';
    b.setAttribute('aria-label', 'Print');
    b.onclick = () => {
      try { localStorage.setItem('tt-print', JSON.stringify(item)); } catch (e) { /* the sheet then has no description */ }
      const url = (window.TT ? window.TT.BASE : '') + 'print.html?' + item.kind + '=' + encodeURIComponent(item.id) + '&auto=1' + (window.i18n && window.i18n.lang !== 'en' ? '&lang=' + window.i18n.lang : '');
      if (!window.open(url, '_blank')) location.href = url; // a blocked window: open it here instead
    };
    wrap.appendChild(b);
  },
};
