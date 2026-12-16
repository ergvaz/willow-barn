/* Tour booked page. A tour button in a reply email lands here: book.html?lead=..&slot=..&t=..
 * The page asks the reply engine to book that time and shows what comes back, in the venue's own look.
 * The page sets window.RV_BOOK = { site, name, phone } and loads config.js (window.ENGINE) first. */
(function () {
  'use strict';
  var B = window.RV_BOOK || {}, ENGINE = String(window.ENGINE || ''), card = document.getElementById('pg-card');
  if (!card) return;
  /* A real venue's link carries e=<engine id> (config.js sets RV_ENGINE_ID). Then nothing of the sample venue shows:
   * no sample name, tagline, phone or demo footer. Name, phone and tagline come from that venue's engine (api=look). */
  var lastTitle = '', REAL = !!window.RV_ENGINE_ID, top = document.getElementById('pg-name'), tag = document.querySelector('.pg-top p');
  if (REAL) {
    B = { site: B.site, name: '', phone: '' };
    var foot = document.querySelector('.pg-foot'); if (foot) foot.remove();
    if (top) top.textContent = ''; if (tag) tag.textContent = ''; document.title = 'Your tour';
    var shown = function () { document.documentElement.classList.add('rv-ready'); };
    if (/^https:\/\//.test(ENGINE) && typeof fetch === 'function') {
      var lc = typeof AbortController === 'function' ? new AbortController() : null, lt = lc ? setTimeout(function () { lc.abort(); }, 15000) : 0;
      fetch(ENGINE + '?api=look', lc ? { signal: lc.signal } : {}).then(function (x) { return x.json(); }).then(function (L) {
        clearTimeout(lt); if (!L || L.ok !== true) return;
        if (L.name && !B.name) { B.name = String(L.name); if (top && !top.textContent) top.textContent = B.name; }
        if (L.tagline && tag) tag.textContent = String(L.tagline);
        if (L.phone) { B.phone = String(L.phone); note(); }
        if (lastTitle) document.title = lastTitle + (B.name ? ' | ' + B.name : '');
      }).catch(function () { clearTimeout(lt); }).then(shown);
    } else shown();
  }
  function noteHTML() { return 'Questions? ' + (B.phone ? 'Call <a href="tel:' + esc(String(B.phone).replace(/[^0-9+]/g, '')) + '">' + esc(B.phone) + '</a> or reply' : 'Reply') + ' to our email.'; }
  function note() { var n = card.querySelector('.pg-note'); if (n) n.innerHTML = noteHTML(); }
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
    h += '<p class="pg-note">' + noteHTML() + '</p>';
    card.innerHTML = h; card.setAttribute('data-state', ok ? (t && t.when ? 'booked' : 'ok') : 'error');
    if (r.name) { B.name = String(r.name); if (top) top.textContent = B.name; }
    lastTitle = title; document.title = title + (B.name ? ' | ' + B.name : '');
    var el = document.getElementById('pg-title'); if (el) { try { el.focus({ preventScroll: true }); } catch (e) { } }
  }
  var q = new URLSearchParams(location.search), lead = q.get('lead') || '', slot = q.get('slot') || '', tok = q.get('t') || '';
  if (!lead || !slot || !tok) { show({ ok: false, title: 'That link doesn\'t look right', msg: 'Reply to our email and we\'ll sort it out.' }); return; }
  if (!/^https:\/\//.test(ENGINE)) { show({ ok: false, title: 'We couldn\'t reach our calendar', msg: 'Please try the button again in a minute, or reply to our email.' }); return; }
  var u = ENGINE + '?api=book&site=' + encodeURIComponent(B.site || 'willow') + '&lead=' + encodeURIComponent(lead) + '&slot=' + encodeURIComponent(slot) + '&t=' + encodeURIComponent(tok);
  /* 25 seconds at most, then the same "couldn't reach" message as any other failure */
  var ctl = typeof AbortController === 'function' ? new AbortController() : null, timer = ctl ? setTimeout(function () { ctl.abort(); }, 25000) : 0;
  fetch(u, ctl ? { signal: ctl.signal } : {}).then(function (x) { return x.json(); }).then(function (r) { clearTimeout(timer); if (!r || typeof r !== 'object' || !r.title) throw new Error('bad'); show(r); })
    .catch(function () { clearTimeout(timer); show({ ok: false, title: 'We couldn\'t reach our calendar', msg: 'Please try the button again in a minute, or reply to our email.' }); });
})();
