/* Reply Vow instant quote calculator (service id 'quote').
 * One script tag on the venue's website:
 *   <script src="https://ergvaz.github.io/willow-barn/quote.js" data-site="willow" async></script>
 * Optional: data-engine (reply engine link; default window.ENGINE or config.js next to this file),
 *           data-target (CSS selector to draw inside), data-after (CSS selector to draw after),
 *           data-form (page with the inquiry form; default the venue's Reply Vow page),
 *           data-font (heading font), data-font-body (text font), data-title.
 * The couple picks a date (or a month and day of the week) and a guest count and sees an estimate at once,
 * worked out from the same price rules the reply engine uses (GET ?api=prices&site=<key>).
 * "Check this date and book a tour" opens the venue's inquiry questions with the date and guests filled in. */
(function () {
  'use strict';
  var me = document.currentScript || (function () { var s = document.querySelectorAll('script[src*="quote.js"]'); return s[s.length - 1]; })();
  if (!me) return;
  var D = me.dataset || {}, SITE = String(D.site || window.RV_SITE || 'willow').toLowerCase().replace(/[^a-z0-9_-]/g, '');
  var LS = 'rv-quote:' + SITE, DAY = 864e5;
  var MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  var DOW = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

  /* ---------- helpers ---------- */
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function money(n) { return '$' + Math.round(Number(n) || 0).toLocaleString('en-US'); }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function iso(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function parse(s) { var p = String(s).split('-').map(Number); return new Date(p[0], p[1] - 1, p[2], 12); }
  function isIso(s) { return /^\d{4}-\d{2}-\d{2}$/.test(String(s || '')); }
  function hex(c) { return /^#[0-9a-f]{6}$/i.test(c || '') ? c : ''; }
  function lum(h) { var n = parseInt(h.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255].map(function (v) { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }).reduce(function (s, v, i) { return s + v * [.2126, .7152, .0722][i]; }, 0); }
  function store(v) { try { if (v === undefined) return JSON.parse(localStorage.getItem(LS) || 'null'); localStorage.setItem(LS, JSON.stringify(v)); } catch (e) { return null; } }
  /* "May to October" for a run of months, or a list when they are not in a row. */
  function monthsLabel(list) {
    var m = (list || []).slice().sort(function (a, b) { return a - b; });
    if (!m.length) return '';
    if (m.length === 12) return 'all year';
    var start = m.find(function (x) { return m.indexOf((x + 11) % 12) < 0; }), run = [start];
    while (m.indexOf((run[run.length - 1] + 1) % 12) >= 0 && run.length < m.length) run.push((run[run.length - 1] + 1) % 12);
    if (run.length === m.length && m.length > 2) return MONTHS[run[0]] + ' to ' + MONTHS[run[run.length - 1]];
    return m.map(function (x) { return MONTHS[x]; }).join(', ');
  }

  /* ---------- the price math: the same as the engine's priceFor() and first reply ---------- */
  function rowFor(R, dow) { return (R.rows || []).find(function (r) { return r.days.indexOf(dow) >= 0; }) || null; }
  function estimate(R, a) {
    var out = { show: R.show, peak: (R.peakMonths || []).indexOf(a.month) >= 0, guests: Number(a.guests) || 0 };
    var day = (R.days || []).find(function (r) { return r.days.indexOf(a.dow) >= 0; });
    out.dayName = day ? day.name : DOW[a.dow];
    out.over = out.guests > 0 && R.capacity > 0 && out.guests > R.capacity;
    if (R.show === 'none') return out;
    var row = rowFor(R, a.dow); if (!row) return out;
    out.amt = out.peak ? row.peak : row.off;
    if (R.show === 'range') { var lo = row.off; out.range = [lo, Math.max(lo, out.amt)]; if (out.range[0] === out.range[1]) out.range = null; }
    var pct = Number(R.depositPct) || 0;
    out.deposit = out.range ? [Math.round(out.range[0] * pct / 100), Math.round(out.range[1] * pct / 100)] : Math.round(out.amt * pct / 100);
    return out;
  }

  /* ---------- where to draw ---------- */
  var host = document.createElement('div'); host.className = 'rvq-host';
  var tgt = D.target && document.querySelector(D.target), aft = D.after && document.querySelector(D.after);
  if (tgt) tgt.appendChild(host); else if (aft) { host.style.padding = 'clamp(36px,6vw,72px) max(5vw,16px)'; aft.parentNode.insertBefore(host, aft.nextSibling); } else me.parentNode.insertBefore(host, me);

  var css = '.rvq{--m:#2f5d46;--a:#d9a441;--on:#fff;--ink:#1d2420;--mut:#5d6762;--ln:#e3e6e4;--soft:#f4f6f5;--r:999px;--fd:Georgia,"Times New Roman",serif;--fb:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;' +
    'box-sizing:border-box;max-width:640px;margin:0 auto;background:#fff;color:var(--ink);border:1px solid var(--ln);border-radius:20px;padding:clamp(20px,5vw,36px);font:16px/1.5 var(--fb);text-align:left;color-scheme:light;box-shadow:0 1px 2px #0000000a,0 12px 32px -18px #0000002e}' +
    '.rvq *{box-sizing:border-box;min-width:0}.rvq h2{font-family:var(--fd);font-weight:600;font-size:clamp(28px,6vw,36px);line-height:1.1;letter-spacing:-.01em;margin:0 0 6px;color:var(--ink);text-transform:none}' +
    '.rvq .sub{color:var(--mut);margin:0 0 20px}' +
    '.rvq .seg{display:grid;grid-template-columns:1fr 1fr;gap:4px;background:var(--soft);border-radius:var(--r);padding:4px;margin:0 0 16px}' +
    '.rvq .seg button{font:600 16px/1.2 var(--fb);border:0;background:transparent;color:var(--mut);border-radius:var(--r);min-height:44px;padding:8px 10px;cursor:pointer}' +
    '.rvq .seg button[aria-pressed="true"]{background:#fff;color:var(--ink);box-shadow:0 1px 3px #0000001f}' +
    '.rvq .grid{display:grid;gap:14px;grid-template-columns:minmax(0,1fr)}@media(min-width:520px){.rvq .grid.two{grid-template-columns:1fr 1fr}}' +
    '.rvq label{display:block;font-weight:600;font-size:15px;margin:0 0 6px;color:var(--ink)}' +
    '.rvq input,.rvq select{display:block;width:100%;font:16px/1.3 var(--fb);color:var(--ink);background:#fff;border:1.5px solid var(--ln);border-radius:12px;min-height:50px;padding:12px 14px;margin:0;-webkit-appearance:none;appearance:none}' +
    '.rvq select{background-image:linear-gradient(45deg,transparent 50%,var(--mut) 50%),linear-gradient(135deg,var(--mut) 50%,transparent 50%);background-position:calc(100% - 20px) 50%,calc(100% - 14px) 50%;background-size:6px 6px;background-repeat:no-repeat;padding-right:36px}' +
    '.rvq input:focus,.rvq select:focus{outline:0;border-color:var(--m);box-shadow:0 0 0 3px color-mix(in srgb,var(--m) 22%,transparent)}' +
    '.rvq .gst{display:grid;grid-template-columns:50px minmax(0,1fr) 50px;gap:8px}.rvq .gst input{text-align:center;font-variant-numeric:tabular-nums}' +
    '.rvq .gst button{font:600 22px/1 var(--fb);border:1.5px solid var(--ln);background:#fff;color:var(--ink);border-radius:12px;min-height:50px;cursor:pointer}' +
    '.rvq .out{margin:20px 0 0;border-radius:16px;background:var(--soft);padding:18px 18px 16px}' +
    '.rvq .lbl{font-size:15px;font-weight:600;color:var(--mut);margin:0}' +
    '.rvq .big{font-family:var(--fd);font-size:clamp(36px,9vw,48px);line-height:1.05;font-weight:600;color:var(--m);margin:2px 0 4px;font-variant-numeric:tabular-nums;overflow-wrap:anywhere}' +
    '.rvq .big.ask{font-size:clamp(24px,6vw,30px);line-height:1.2}' +
    '.rvq .when{margin:0 0 12px;color:var(--ink)}' +
    '.rvq dl{margin:0;display:grid;gap:0}.rvq dl div{display:flex;justify-content:space-between;gap:16px;padding:10px 0;border-top:1px solid var(--ln)}' +
    '.rvq dt{color:var(--mut)}.rvq dd{margin:0;text-align:right;font-weight:600;font-variant-numeric:tabular-nums}' +
    '.rvq dl div.wide{display:block}.rvq dl div.wide dd{text-align:left;font-weight:500;margin-top:2px}.rvq input[type=number]{-moz-appearance:textfield}.rvq input::-webkit-inner-spin-button,.rvq input::-webkit-outer-spin-button{-webkit-appearance:none;margin:0}' +
    '.rvq .note{margin:12px 0 0;padding:12px 14px;border-radius:12px;background:#fff;border:1px solid var(--ln);font-size:15px}' +
    '.rvq .note.warn{border-color:color-mix(in srgb,var(--a) 55%,#fff);background:color-mix(in srgb,var(--a) 10%,#fff)}' +
    '.rvq .fine{font-size:14px;color:var(--mut);margin:12px 0 0}' +
    '.rvq .go{display:flex;width:100%;align-items:center;justify-content:center;text-align:center;margin:18px 0 0;font:700 17px/1.25 var(--fb);background:var(--m);color:var(--on);border:0;border-radius:var(--r);min-height:54px;padding:14px 22px;cursor:pointer;text-decoration:none;transition:transform .15s}' +
    '.rvq .go:active{transform:scale(.98)}.rvq .more{display:block;text-align:center;margin:12px 0 0;color:var(--m);font-weight:600}' +
    '.rvq :focus-visible{outline:3px solid var(--a);outline-offset:2px}.rvq [hidden]{display:none!important}' +
    '@media(prefers-reduced-motion:reduce){.rvq *{transition:none!important}}';
  if (!document.getElementById('rvq-css')) { var st = document.createElement('style'); st.id = 'rvq-css'; st.textContent = css; document.head.appendChild(st); }

  var R = null, S = { mode: 'month', date: '', month: '', dow: 6, guests: '' };
  var box = document.createElement('section'); box.className = 'rvq'; box.setAttribute('aria-label', 'Price estimate');
  box.innerHTML = '<p class="sub" role="status">Loading prices…</p>';
  host.appendChild(box);

  function theme(R) {
    var L = R.look || {}, m = hex(L.main), a = hex(L.accent);
    if (m) { box.style.setProperty('--m', m); box.style.setProperty('--on', lum(m) > .4 ? '#16181d' : '#ffffff'); }
    if (a) box.style.setProperty('--a', a);
    box.style.setProperty('--r', { pill: '999px', soft: '12px', square: '4px' }[L.shape] || '999px');
    box.style.setProperty('--fd', D.font || (L.font === 'sans' ? 'system-ui,-apple-system,"Segoe UI",Roboto,sans-serif' : 'Georgia,"Times New Roman",serif'));
    if (D.fontBody) box.style.setProperty('--fb', D.fontBody);
  }

  function monthOptions() {
    var t = new Date(), o = [];
    for (var i = 0; i < 30; i++) { var d = new Date(t.getFullYear(), t.getMonth() + i, 1); o.push([d.getFullYear() + '-' + pad(d.getMonth() + 1), MONTHS[d.getMonth()] + ' ' + d.getFullYear()]); }
    return o;
  }
  function draw() {
    var title = D.title || 'Get an instant estimate', mo = monthOptions();
    if (!S.month) { var t = new Date(), d = new Date(t.getFullYear(), t.getMonth() + 8, 1); S.month = d.getFullYear() + '-' + pad(d.getMonth() + 1); }
    var days = R.days && R.days.length ? R.days : [{ name: 'Saturday', days: [6] }];
    if (!days.some(function (r) { return r.days.indexOf(S.dow) >= 0; })) S.dow = days[0].days[0];
    var today = iso(new Date(Date.now() + DAY));
    box.setAttribute('aria-label', 'Price estimate for ' + R.name);
    box.innerHTML = '<h2>' + esc(title) + '</h2><p class="sub">' + esc(R.show === 'none' ? 'Pick a date and guest count to check what fits at ' + R.name + '.' : 'Pick a date and guest count. Your estimate for ' + R.name + ' updates as you go.') + '</p>' +
      '<div class="seg" role="group" aria-label="How do you want to pick your date"><button type="button" data-mode="month" aria-pressed="' + (S.mode === 'month') + '">Month and day</button><button type="button" data-mode="date" aria-pressed="' + (S.mode === 'date') + '">Exact date</button></div>' +
      '<div class="grid two" data-for="month"' + (S.mode === 'month' ? '' : ' hidden') + '><div><label for="rvq-month">Month</label><select id="rvq-month">' + mo.map(function (x) { return '<option value="' + x[0] + '"' + (x[0] === S.month ? ' selected' : '') + '>' + esc(x[1]) + '</option>'; }).join('') + '</select></div>' +
      '<div><label for="rvq-dow">Day of the week</label><select id="rvq-dow">' + days.map(function (r) { return '<option value="' + r.days[0] + '"' + (r.days.indexOf(S.dow) >= 0 ? ' selected' : '') + '>' + esc(r.name) + '</option>'; }).join('') + '</select></div></div>' +
      '<div class="grid" data-for="date"' + (S.mode === 'date' ? '' : ' hidden') + '><div><label for="rvq-date">Wedding date</label><input id="rvq-date" type="date" min="' + today + '" value="' + esc(S.date) + '"></div></div>' +
      '<div class="grid" style="margin-top:14px"><div><label for="rvq-guests">Guests</label><div class="gst"><button type="button" data-step="-10" aria-label="10 fewer guests">&minus;</button><input id="rvq-guests" type="number" inputmode="numeric" min="1" max="2000" step="1" placeholder="About how many?" value="' + esc(S.guests) + '"><button type="button" data-step="10" aria-label="10 more guests">+</button></div></div></div>' +
      '<div class="out" aria-live="polite" id="rvq-out"></div>' +
      '<button type="button" class="go" id="rvq-go">Check this date and book a tour</button>' +
      (R.services && R.services.guide && R.guideUrl ? '<a class="more" href="' + esc(R.guideUrl) + '" target="_blank" rel="noopener">See the full pricing guide</a>' : '');
    paint();
  }
  /* what the couple picked, as day of the week + month (+ exact date) */
  function pick() {
    if (S.mode === 'date') {
      if (!isIso(S.date)) return null;
      var d = parse(S.date); return { date: S.date, dow: d.getDay(), month: d.getMonth(), year: d.getFullYear(), guests: S.guests };
    }
    var p = S.month.split('-').map(Number); return { dow: Number(S.dow), month: p[1] - 1, year: p[0], guests: S.guests };
  }
  function paint() {
    var out = box.querySelector('#rvq-out'), a = pick(), h = '';
    var owner = R.owner || 'the venue', season = function (e) { return e.peak ? 'peak season (' + monthsLabel(R.peakMonths) + ')' : 'off-season'; };
    if (!a) { out.innerHTML = '<p class="lbl">Your estimate</p><p class="when" style="margin:4px 0 0">Pick your wedding date to see it.</p>'; return; }
    var e = estimate(R, a), when = (a.date ? parse(a.date).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' }) : (e.dayName.indexOf(' to ') > 0 ? e.dayName : 'A ' + e.dayName) + ' in ' + MONTHS[a.month] + ' ' + a.year);
    if (R.show === 'none') {
      h += '<p class="lbl">Your price</p><p class="big ask">' + esc(owner) + ' shares pricing personally</p><p class="when">' + esc(when) + '. Pricing depends on your date and guest count, so ' + esc(owner) + ' will walk you through it, usually on a tour.</p>';
    } else if (e.amt) {
      h += '<p class="lbl">Estimated venue fee</p><p class="big" id="rvq-price">' + (e.range ? money(e.range[0]) + ' to ' + money(e.range[1]) : money(e.amt)) + '</p>' +
        '<p class="when">' + esc(when) + ', ' + esc(season(e)) + '</p>';
    }
    var rows = [];
    if (R.depositPct) rows.push(['Deposit to hold the date', R.depositPct + '%' + (e.deposit != null ? ', ' + (Array.isArray(e.deposit) ? money(e.deposit[0]) + ' to ' + money(e.deposit[1]) : money(e.deposit)) : '')]);
    if (R.balanceDays) rows.push(['The rest', 'due ' + R.balanceDays + ' days before']);
    if (R.includes) rows.push(['Included', R.includes]);
    if (rows.length) h += '<dl>' + rows.map(function (r) { return '<div' + (r[0] === 'Included' ? ' class="wide"' : '') + '><dt>' + esc(r[0]) + '</dt><dd>' + esc(r[1]) + '</dd></div>'; }).join('') + '</dl>';
    var notes = [];
    if (a.date && (R.booked || []).indexOf(a.date) >= 0) notes.push(['warn', 'That date is already booked. Tap below and we will send the closest open dates.']);
    else if (a.date && (R.blocked || []).indexOf(a.date) >= 0) notes.push(['warn', 'That date is not open for events. Tap below and we will send the closest open dates.']);
    else if (R.eventDays && R.eventDays.indexOf(a.dow) < 0) notes.push(['warn', 'We do not host events on ' + DOW[a.dow] + 's. Tap below and we will suggest the closest open dates.']);
    if (e.over) notes.push(['warn', String(R.overflow || '').trim() ? 'For ' + e.guests + ' guests, ' + R.overflow + '. ' + owner + ' includes that in your final quote.'
      : (R.mainRoom || 'Our main space') + ' seats up to ' + R.capacity + ', so ' + (R.owner || 'we') + ' will talk through options with you.']);
    else if (e.guests > 0 && R.capacity) notes.push(['', e.guests + ' guests fits in ' + R.mainRoom + ', which seats up to ' + R.capacity + '.']);
    h += notes.map(function (n) { return '<p class="note ' + n[0] + '">' + esc(n[1]) + '</p>'; }).join('');
    h += '<p class="fine">Estimate only. Your final quote comes from ' + esc(owner) + '.</p>';
    out.innerHTML = h;
    var go = box.querySelector('#rvq-go'); if (go) go.textContent = a.date ? 'Check this date and book a tour' : 'Check open dates and book a tour';
  }
  function go() {
    var a = pick() || {}, msg = '';
    if (!a.date && a.year) { var e = estimate(R, a); msg = 'We are looking at ' + (e.dayName.indexOf(' to ') > 0 ? 'a ' + e.dayName + ' date' : 'a ' + e.dayName) + ' in ' + MONTHS[a.month] + ' ' + a.year + '.'; }
    var want = { date: a.date || '', guests: Number(S.guests) > 0 ? Math.round(Number(S.guests)) : '', msg: msg };
    if (window.RV && typeof window.RV.prefill === 'function' && String(window.RV_SITE || 'willow') === SITE) { window.RV.prefill(want); return; }
    var base = D.form || R.formUrl || ENGINE + (ENGINE.indexOf('?') < 0 ? '?' : '&') + 'site=' + encodeURIComponent(SITE);
    var u; try { u = new URL(base, location.href); } catch (err) { return; }
    u.searchParams.set('rv_from', 'quote'); if (want.date) u.searchParams.set('rv_date', want.date); if (want.guests) u.searchParams.set('rv_guests', String(want.guests)); if (want.msg) u.searchParams.set('rv_msg', want.msg);
    location.href = u.href;
  }
  box.addEventListener('click', function (ev) {
    var t = ev.target.closest ? ev.target : null; if (!t || !R) return;
    var m = t.closest('[data-mode]'); if (m) { S.mode = m.getAttribute('data-mode'); draw(); var f = box.querySelector(S.mode === 'date' ? '#rvq-date' : '#rvq-month'); if (f) f.focus(); return; }
    var s = t.closest('[data-step]'); if (s) { var g = box.querySelector('#rvq-guests'), n = Math.max(0, (Number(g.value) || 0) + Number(s.getAttribute('data-step'))); n = n > 0 ? Math.round(n / 10) * 10 || 10 : 10; g.value = n; S.guests = String(n); paint(); return; }
    if (t.closest('#rvq-go')) go();
  });
  box.addEventListener('input', function (ev) {
    var t = ev.target; if (!R) return;
    if (t.id === 'rvq-date') S.date = t.value; else if (t.id === 'rvq-month') S.month = t.value; else if (t.id === 'rvq-dow') S.dow = Number(t.value); else if (t.id === 'rvq-guests') S.guests = t.value.replace(/[^0-9]/g, '').slice(0, 4); else return;
    paint();
  });

  function use(r) {
    if (!r || r.ok !== true || !Array.isArray(r.days)) return false;
    R = r; theme(R); draw(); return true;
  }
  /* for tests and the venue's own pages */
  window.RVQuote = window.RVQuote || {}; window.RVQuote[SITE] = { estimate: function (a) { return R ? estimate(R, a) : null; }, rules: function () { return R; }, monthsLabel: monthsLabel };

  var ENGINE = '';
  function load() {
    ENGINE = String(D.engine || window.ENGINE || '');
    var c = store(); if (c && c.r && c.r.site === SITE && Date.now() - c.t < 7 * DAY) use(c.r);
    if (!/^https:\/\//.test(ENGINE)) { if (!R) box.innerHTML = '<p class="sub">Prices could not load right now. Please try again in a moment.</p>'; return; }
    fetch(ENGINE + '?api=prices&site=' + encodeURIComponent(SITE)).then(function (x) { return x.json(); })
      .then(function (r) { if (!r || r.ok !== true || r.site !== SITE) throw new Error('bad'); store({ t: Date.now(), r: r }); if (!R || JSON.stringify(r) !== JSON.stringify(R)) use(r); })
      .catch(function () { if (!R) box.innerHTML = '<p class="sub">Prices could not load right now. Please try again in a moment.</p>'; });
  }
  /* The engine link: data-engine, the page's own config (window.ENGINE), or config.js next to this file. */
  if (D.engine || window.ENGINE) load();
  else {
    var cs = document.createElement('script'); cs.src = new URL('config.js', me.src).href; cs.onload = load; cs.onerror = load; document.head.appendChild(cs);
  }
})();
