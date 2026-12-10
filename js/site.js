/* Language offer, print button. Everything here is optional; the pages work without it. */
(function () {
  'use strict';
  var data = {};
  try { data = JSON.parse(document.getElementById('i18n').textContent); } catch (e) { return; }

  var print = document.getElementById('printBtn');
  if (print && window.print) { print.hidden = false; print.addEventListener('click', function () { window.print(); }); }

  /* offer this page in the visitor's language, once, in that language */
  var KEY = 'langOfferDismissed';
  if (!data.suggest) return;
  try { if (localStorage.getItem(KEY)) return; } catch (e) { return; }
  var langs = navigator.languages || [navigator.language || ''];
  if (!langs.length || langs[0].toLowerCase().split('-')[0] === data.code) return;
  var pick = null;
  for (var i = 0; i < langs.length && !pick; i++) {
    var c = langs[i].toLowerCase().split('-')[0];
    if (c === data.code) return;
    if (data.suggest[c]) pick = data.suggest[c];
  }
  if (!pick) return;
  var bar = document.createElement('div');
  bar.className = 'lang-offer'; bar.setAttribute('role', 'region'); bar.setAttribute('aria-label', pick.text); bar.lang = pick.lang;
  var p = document.createElement('span'); p.textContent = pick.text + ' ';
  var a = document.createElement('a'); a.href = pick.href; a.hreflang = pick.lang; a.textContent = pick.link;
  var x = document.createElement('button'); x.type = 'button'; x.setAttribute('aria-label', pick.dismiss); x.textContent = '×';
  function close() { try { localStorage.setItem(KEY, '1'); } catch (e) {} bar.remove(); }
  x.addEventListener('click', close);
  a.addEventListener('click', function () { try { localStorage.setItem(KEY, '1'); } catch (e) {} });
  p.appendChild(a); bar.appendChild(p); bar.appendChild(x);
  document.body.appendChild(bar);
})();
