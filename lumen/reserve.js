/* The Lumen Loft: online booking page (sample). Three steps: date and guests, price and deposit, request the date.
 * No payment is taken. The last step sends an inquiry through the reply engine. Needs live.js (window.RV). */
(function () {
  'use strict';
  var RV = window.RV; if (!RV) return;
  var V = RV.V, P = V.pricing, esc = RV.esc, money = RV.money, $ = function (id) { return document.getElementById('rs-' + id); };
  var st = { step: 1, date: '', guests: '', sent: false, email: '' }, gaveUp = false;
  var longFmt = { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' };
  var dep = function (amt) { return Math.round(amt * P.depositPct / 100); };

  $('type').insertAdjacentHTML('beforeend', V.eventTypes.map(function (t) { return '<option>' + esc(t) + '</option>'; }).join(''));
  $('guests').innerHTML = V.guestOptions.map(function (g) { return '<button type="button" class="rs-chip" data-g="' + esc(g[0]) + '" aria-pressed="false">' + esc(g[0]) + '</button>'; }).join('');
  $('incl').innerHTML = (P.includes || []).map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('');
  var cal = RV.calendar($('cal'), { prices: true, onPick: function (k) { st.date = k; $('e1').textContent = ''; paint(); }, onTaken: function (k) { taken(k); } });

  function taken(k) {
    var near = RV.openNear(k), s = $('status');
    s.className = 'rs-status no';
    s.innerHTML = '<b>' + esc(RV.fmt(RV.parse(k), longFmt)) + '</b> is already booked.' + (near.length ? ' The closest open dates:' : '') +
      (near.length ? '<div class="rs-alts">' + near.map(function (d) { return '<button type="button" data-alt="' + RV.iso(d) + '">' + esc(RV.fmt(d, { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })) + '</button>'; }).join('') + '</div>' : '');
  }
  function paint() {
    var s = $('status'), p = st.date ? RV.priceFor(st.date) : null;
    s.className = 'rs-status';
    s.innerHTML = st.date ? '<b>' + esc(RV.fmt(RV.parse(st.date), longFmt)) + '</b> is open. From ' + money(p.amt) + ', and a ' + P.depositPct + '% deposit of ' + money(dep(p.amt)) + ' holds it.' : 'Tap a day to see if it is open and what it costs.';
    Array.prototype.forEach.call(document.querySelectorAll('#rs-guests [data-g]'), function (b) { b.setAttribute('aria-pressed', b.dataset.g === st.guests ? 'true' : 'false'); });
    $('pick').textContent = st.date ? RV.fmt(RV.parse(st.date), longFmt) + (st.guests ? ', ' + st.guests.toLowerCase() + ' guests' : '') : 'No date picked yet.';
    $('dep').textContent = 'A ' + P.depositPct + '% deposit holds a date. The rest is due ' + (P.balanceDays || 60) + ' days before.';
    $('live').textContent = RV.live.ready() ? 'Live calendar. Open dates are up to date.' : gaveUp ? 'Showing our usual prices. The live calendar did not answer.' : 'Checking the live calendar...';
  }
  function show(n) {
    st.step = n;
    [1, 2, 3, 4].forEach(function (i) { $(String(i)).hidden = i !== n; });
    Array.prototype.forEach.call($('steps').children, function (li, i) { li.className = n === 4 || i + 1 < n ? 'done' : i + 1 === n ? 'on' : ''; if (i + 1 === n) li.setAttribute('aria-current', 'step'); else li.removeAttribute('aria-current'); });
    if (n === 2 || n === 3) {
      var p = RV.priceFor(st.date), d = dep(p.amt), when = RV.fmt(RV.parse(st.date), longFmt);
      $('sum').innerHTML = [['Date', when], ['Guests', st.guests], ['Rate', p.k + ', ' + (p.peak ? 'peak season' : 'quiet season')], ['Venue price, from', money(p.amt)], ['Balance, due ' + (P.balanceDays || 60) + ' days before', money(p.amt - d)]]
        .map(function (r) { return '<li><span>' + esc(r[0]) + '</span><span>' + esc(r[1]) + '</span></li>'; }).join('') + '<li class="big"><span>Deposit to hold it (' + P.depositPct + '%)</span><span>' + money(d) + '</span></li>';
      $('3sub').textContent = when + ', ' + st.guests.toLowerCase() + ' guests. Deposit ' + money(d) + ' of ' + money(p.amt) + '.';
    }
    if (n === 4) $('4sub').textContent = 'We have your request' + (st.date ? ' for ' + RV.fmt(RV.parse(st.date), longFmt) : '') + '. Check ' + (st.email || 'your inbox') + ' for our reply. The date is held once the venue confirms it.';
    var h = $(n + 'h'), top = document.getElementById('rs-steps');
    if (top && top.getBoundingClientRect().top < 0) top.scrollIntoView({ block: 'start' });
    if (h) { try { h.focus({ preventScroll: true }); } catch (e) { } }
  }
  function field(id, ok) { $('f-' + id).classList.toggle('bad', !ok); $(id).setAttribute('aria-invalid', ok ? 'false' : 'true'); return ok; }
  var okName = function () { return $('name').value.trim().length > 1; }, okEmail = function () { return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test($('email').value.trim()); };

  document.addEventListener('click', function (e) {
    var t = e.target.closest ? e.target : null, b; if (!t) return;
    if ((b = t.closest('#rs-guests [data-g]'))) { st.guests = b.dataset.g; $('e1').textContent = ''; paint(); }
    else if ((b = t.closest('#rs-status [data-alt]'))) { st.date = b.dataset.alt; cal.set(st.date); paint(); }
    else if (t.closest('#rs-next1')) {
      if (!st.date || RV.isBooked(st.date)) { $('e1').textContent = 'Pick an open date on the calendar first.'; return; }
      if (!st.guests) { $('e1').textContent = 'Pick a guest count so we can check the fit.'; return; }
      show(2);
    }
    else if (t.closest('#rs-back2')) show(1);
    else if (t.closest('#rs-next2')) show(3);
    else if (t.closest('#rs-back3')) show(2);
    else if (t.closest('#rs-again')) { st.sent = false; st.date = ''; cal.set(''); paint(); show(1); }
  });
  $('name').addEventListener('input', function () { if ($('f-name').classList.contains('bad')) field('name', okName()); });
  $('email').addEventListener('input', function () { if ($('f-email').classList.contains('bad')) field('email', okEmail()); });
  /* Once a real email is typed, the engine is told (one time per email and date). If they never press Send, it emails them once later with a link back here. */
  var told = '';
  function tellStarted() {
    var em = $('email').value.trim().toLowerCase();
    if (!okEmail() || !st.date || st.sent || told === em + '|' + st.date || !RV.live.started) return;
    told = em + '|' + st.date;
    RV.live.started({ name: $('name').value.trim(), email: em, date: st.date, guests: st.guests });
  }
  $('email').addEventListener('change', tellStarted);
  $('email').addEventListener('blur', tellStarted);
  $('3').addEventListener('submit', function (e) {
    e.preventDefault();
    if (!st.date || RV.isBooked(st.date)) { show(1); $('e1').textContent = 'That date was just taken. Please pick another open date.'; return; }
    var n = field('name', okName()), m = field('email', okEmail()), ty = field('type', !!$('type').value);
    if (!n) { $('name').focus(); return; }
    if (!m) { $('email').focus(); return; }
    if (!ty) { $('type').focus(); return; }
    var p = RV.priceFor(st.date), when = RV.fmt(RV.parse(st.date), longFmt);
    st.email = $('email').value.trim();
    RV.live.send({ type: $('type').value, date: st.date, flex: false, guests: st.guests, name: $('name').value.trim(), partner: '', email: st.email, phone: $('phone').value.trim(), budget: '',
      msg: 'Started booking online and asked to hold ' + when + ' for ' + st.guests.toLowerCase() + ' guests. Price shown: from ' + money(p.amt) + ', deposit ' + money(dep(p.amt)) + '. No payment was taken (sample booking page).' },
      function () { st.sent = true; show(4); });
  });
  /* "Send another inquiry" on the inbox screen starts this page over. Fresh booked dates repaint the calendar line. */
  document.addEventListener('rv-flow', function () {
    if (st.step === 4 && RV.flowState() !== 'replied') { st.sent = false; st.date = ''; cal.set(''); paint(); show(1); }
  });
  document.addEventListener('rv-data', function () {
    if (st.date && RV.isBooked(st.date)) { var k = st.date; st.date = ''; if (st.step !== 4) { if (st.step !== 1) show(1); paint(); taken(k); return; } }
    paint();
  });
  /* The "Finish holding your date" email links here with ?date=YYYY-MM-DD&g=<guests>: start with those filled in. */
  (function () {
    var q = {}; String(location.search || '').replace(/^\?/, '').split('&').forEach(function (p) { var i = p.indexOf('='); if (i > 0) { try { q[p.slice(0, i)] = decodeURIComponent(p.slice(i + 1).replace(/\+/g, ' ')); } catch (e) { } } });
    if (/^\d{4}-\d{2}-\d{2}$/.test(q.date || '') && RV.parse(q.date).getTime() > Date.now() && !RV.isBooked(q.date)) { st.date = q.date; cal.set(q.date); }
    if (q.g && V.guestOptions.some(function (g) { return g[0] === q.g; })) st.guests = q.g;
  })();
  setTimeout(function () { gaveUp = true; paint(); }, 9000);
  paint();
})();
