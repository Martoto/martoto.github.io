/* One 404 page for every language: read the language from the address and switch the words. */
(function () {
  'use strict';
  var d; try { d = JSON.parse(document.getElementById('i18n').textContent); } catch (e) { return; }
  var seg = location.pathname.replace(d.base, '').split('/')[0];
  var s = d.nf && d.nf[seg];
  if (!s || !seg) return;
  document.documentElement.lang = s.lang;
  document.title = s.title;
  document.getElementById('nfTitle').textContent = s.title;
  document.getElementById('nfText').textContent = s.p;
  var a = document.getElementById('nfHome'); a.textContent = s.home; a.href = s.href;
})();
