/* Tour booked page. A tour button in a reply email lands here: book.html?lead=..&slot=..&t=..
 * The page asks the reply engine to book that time and shows what comes back, in the venue's own look.
 * The page sets window.RV_BOOK = { site, name, phone } and loads config.js (window.ENGINE) first. */
(function () {
  'use strict';
  var B = window.RV_BOOK || {}, ENGINE = String(window.ENGINE || ''), card = document.getElementById('pg-card');
  if (!card) return;
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function web(u) { u = String(u || ''); return /^https:\/\//i.test(u) ? u : ''; }
  var OK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
  var BAD = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M12 7v6M12 17h.01"/><circle cx="12" cy="12" r="10"/></svg>';
  function show(r) {
    r = r || {};
    var ok = r.ok === true, t = r.tour, title = String(r.title || (ok ? 'You\'re all set' : 'Something went wrong')), msg = String(r.msg || (ok ? '' : 'Please reply to our email and we will sort it out.'));
    var h = '<div class="pg-icon' + (ok ? '' : ' bad') + '">' + (ok ? OK : BAD) + '</div><h1 id="pg-title" tabindex="-1">' + esc(title) + '</h1>' + (msg ? '<p class="pg-msg">' + esc(msg) + '</p>' : '');
    if (t && t.when) {
      h += '<div class="pg-box"><div class="pg-lbl">Your tour</div><div class="pg-when">' + esc(t.when) + '</div>' +
        [t.length, t.address, t.note].filter(function (x) { return x && String(x).trim(); }).map(function (x) { return '<div class="pg-row">' + esc(x) + '</div>'; }).join('') + '</div>';
      if (web(t.calendar)) h += '<a class="pg-btn" target="_blank" rel="noopener" href="' + esc(web(t.calendar)) + '">Add to my calendar</a>';
      if (web(t.map)) h += '<a class="pg-btn ghost" target="_blank" rel="noopener" href="' + esc(web(t.map)) + '">Get directions</a>';
    }
    h += '<p class="pg-note">Questions? ' + (B.phone ? 'Call <a href="tel:' + esc(String(B.phone).replace(/[^0-9+]/g, '')) + '">' + esc(B.phone) + '</a> or reply' : 'Reply') + ' to our email.</p>';
    card.innerHTML = h; card.setAttribute('data-state', ok ? (t && t.when ? 'booked' : 'ok') : 'error');
    var name = String(r.name || B.name || '');
    if (r.name) { var top = document.getElementById('pg-name'); if (top) top.textContent = r.name; }
    document.title = title + ' | ' + name;
    var el = document.getElementById('pg-title'); if (el) { try { el.focus({ preventScroll: true }); } catch (e) { } }
  }
  var q = new URLSearchParams(location.search), lead = q.get('lead') || '', slot = q.get('slot') || '', tok = q.get('t') || '';
  if (!lead || !slot || !tok) { show({ ok: false, title: 'That link doesn\'t look right', msg: 'Reply to our email and we\'ll sort it out.' }); return; }
  if (!/^https:\/\//.test(ENGINE)) { show({ ok: false, title: 'We couldn\'t reach our calendar', msg: 'Please try the button again in a minute, or reply to our email.' }); return; }
  var u = ENGINE + '?api=book&site=' + encodeURIComponent(B.site || 'willow') + '&lead=' + encodeURIComponent(lead) + '&slot=' + encodeURIComponent(slot) + '&t=' + encodeURIComponent(tok);
  fetch(u).then(function (x) { return x.json(); }).then(function (r) { if (!r || typeof r !== 'object' || !r.title) throw new Error('bad'); show(r); })
    .catch(function () { show({ ok: false, title: 'We couldn\'t reach our calendar', msg: 'Please try the button again in a minute, or reply to our email.' }); });
})();
