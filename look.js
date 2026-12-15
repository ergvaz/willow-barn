// Applies the venue's chosen look (from setup.html, via the reply engine). Cached so pages paint fast.
(function () {
  var K = 'rv-look' + (window.RV_ENGINE_ID ? '-' + window.RV_ENGINE_ID.slice(-12) : ''), root = document.documentElement;
  function soft(h) { var n = parseInt(h.slice(1), 16); return 'rgb(' + [n >> 16, (n >> 8) & 255, n & 255].map(function (v) { return Math.round(255 - (255 - v) * 0.1); }).join(',') + ')'; }
  function apply(L) {
    if (!L || !/^#[0-9a-f]{6}$/i.test(L.main || '')) return;
    root.style.setProperty('--m', L.main); root.style.setProperty('--s', soft(L.main));
    if (/^#[0-9a-f]{6}$/i.test(L.accent || '')) root.style.setProperty('--a', L.accent);
    root.style.setProperty('--r', { pill: '999px', soft: '12px', square: '4px' }[L.shape] || '999px');
    root.style.setProperty('--hf', L.font === 'sans' ? 'Helvetica,Arial,sans-serif' : 'Georgia,serif');
    if (L.name) { window.VENUE = window.VENUE || {}; VENUE.name = L.name; if (L.phone) VENUE.phone = L.phone;
      document.addEventListener('DOMContentLoaded', function () { var h = document.querySelector('.top h1'); if (h) h.textContent = L.name; if (L.tagline) { var p = document.querySelector('.top p'); if (p) p.textContent = L.tagline; } }); }
  }
  try { apply(JSON.parse(localStorage.getItem(K) || 'null')); } catch (e) {}
  if (window.ENGINE) fetch(ENGINE + '?api=look').then(function (r) { return r.json(); }).then(function (L) { if (L && L.ok) { localStorage.setItem(K, JSON.stringify(L)); apply(L); var h = document.querySelector('.top h1'); if (h && L.name) h.textContent = L.name; } }).catch(function () {});
})();
