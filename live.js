/* Reply Vow live core.
 * Runs one venue module (venues/<key>.js) as a real website: the venue's own pages, a live calendar from the
 * reply engine, and a real inquiry that the engine answers by email.
 * Load order on a page: config.js (window.ENGINE), the venue module, then this file.
 * The page sets window.RV_SITE = '<key>'. A page that only wants the tools (no venue site drawn) sets window.RV_BARE = true.
 */
(function () {
  'use strict';
  var KEY = String(window.RV_SITE || 'willow'), MOD = (window.RV_VENUES || {})[KEY], ENGINE = String(window.ENGINE || '');
  var SMS_TERMS = (function () { try { var me = document.currentScript || document.querySelector('script[src*="live.js"]'); return new URL('texts.html?site=' + encodeURIComponent(KEY), me.src).href; } catch (e) { return 'texts.html'; } })();
  var BARE = !!window.RV_BARE, root = document.getElementById('rv-site');
  if (!MOD || !MOD.config || !MOD.config.pricing) {
    if (root) root.innerHTML = '<p style="padding:24px;font:16px/1.5 system-ui,sans-serif">This page did not load fully. Please reload it.</p>';
    return;
  }

  /* ---------- small helpers ---------- */
  var DAY = 864e5, H = 36e5, V = MOD.config, P = V.pricing;
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var today = function () { var d = new Date(); d.setHours(0, 0, 0, 0); return d; };
  var addD = function (d, n) { var x = new Date(d); x.setDate(x.getDate() + n); return x; };
  var iso = function (d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  var parse = function (s) { var p = String(s).split('-').map(Number); return new Date(p[0], p[1] - 1, p[2]); };
  var fmt = function (d, o) { return d.toLocaleDateString('en-US', o || { weekday: 'short', month: 'short', day: 'numeric' }); };
  var longDate = function (d) { return fmt(d, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' }); };
  var money = function (n) { return '$' + Math.round(n).toLocaleString('en-US'); };
  var first = function (n) { return String(n || '').trim().split(/\s+/)[0] || ''; };
  var isIso = function (s) { return /^\d{4}-\d{2}-\d{2}$/.test(String(s || '')); };
  var store = {
    get: function (k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } },
    set: function (k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } },
    del: function (k) { try { localStorage.removeItem(k); } catch (e) { } }
  };
  var reduced = function () { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };
  var emit = function (name) { try { document.dispatchEvent(new Event(name)); } catch (e) { } };

  /* ---------- fill anything the venue file left out ---------- */
  V.key = KEY;
  V.booking = Object.assign({ style: 'slots', schedLink: '', bookLink: '' }, V.booking || {});
  V.voice = Object.assign({ persona: 'person', assistantName: '' }, V.voice || {});
  V.approve = ['none', 'first', 'all'].indexOf(V.approve) >= 0 ? V.approve : 'none';
  V.fonts = Object.assign({ href: '', display: 'Georgia, serif', body: 'system-ui, sans-serif' }, V.fonts || {});
  V.photos = V.photos || {}; V.owner = V.owner || 'The owner'; V.tourWord = V.tourWord || 'tour';
  V.tourTimes = Array.isArray(V.tourTimes) ? V.tourTimes : [];
  V.guestOptions = V.guestOptions && V.guestOptions.length ? V.guestOptions : [['Under 75', 60], ['75 to 125', 100], ['125 to 150', 140], ['More than 150', 180]];
  V.budgets = V.budgets && V.budgets.length ? V.budgets : [['Under $5k'], ['$5k to $8k'], ['$8k to $12k'], ['Not sure yet']];
  V.eventTypes = V.eventTypes && V.eventTypes.length ? V.eventTypes : ['Wedding', 'Rehearsal dinner', 'Party or corporate event'];
  P.peakMonths = P.peakMonths || [4, 5, 6, 7, 8, 9]; P.depositPct = P.depositPct || 30;
  /* The live site never pre-fills a form. Real couples type their own details. The keys stay so venue files do not trip. */
  var EMPTY = { type: '', guests: '', name: '', partner: '', email: '', phone: '', budget: '', msg: '', tourPref: [], smsOk: false };
  V.sampleCouple = EMPTY;

  /* ---------- live data: booked dates and tour times from the reply engine ---------- */
  var LS = 'rv-live:' + KEY + ':', AKEY = LS + 'avail', FKEY = LS + 'flow';
  var booked = new Set(), liveSlots = null, liveStyle = null, dataAt = 0;
  /* What the engine says about how it works now (newer engines only; older ones leave these unset and the venue file decides):
   * tourOwner: the owner confirms each tour. pricesHidden: no prices before a tour or call. */
  var tourOwner = false, pricesHidden = false, availState = 'loading';
  if (window.RV_ENGINE_ID) V.phone = ''; // a real venue's link: never the sample venue's phone
  function applyAvail(r) {
    if (!r || r.ok !== true || r.site !== KEY) return false;
    if (['none', 'first', 'all'].indexOf(r.approve) >= 0) V.approve = r.approve;
    if (r.tourApproval === 'owner' || r.tourApproval === 'auto') tourOwner = r.tourApproval === 'owner';
    if (typeof r.phone === 'string' && r.phone.trim()) V.phone = r.phone.trim();
    pricesHidden = r.priceMode === 'hide' || (r.prices && r.prices.mode === 'hide') || r.prices === 'hide' || (r.prices !== 'show' && !!r.prices && typeof r.prices === 'object' && Array.isArray(r.prices.rows) && !r.prices.rows.length);
    booked = new Set((Array.isArray(r.booked) ? r.booked : []).filter(isIso));
    liveSlots = (Array.isArray(r.tourSlots) ? r.tourSlots : []).map(Number).filter(function (x) { return x > 0; });
    var pr = r.prices || {};
    if (Array.isArray(pr.rows)) pr.rows.forEach(function (row) {
      var mine = P.rows.find(function (x) { return x.name === row.name; });
      if (mine && row.peak > 0 && row.off > 0) { mine.peak = Number(row.peak); mine.off = Number(row.off); if (Array.isArray(row.days) && row.days.length) mine.days = row.days.map(Number); }
    });
    if (Array.isArray(pr.peakMonths) && pr.peakMonths.length) P.peakMonths = pr.peakMonths.map(Number);
    if (pr.depositPct > 0) P.depositPct = Number(pr.depositPct);
    var st = r.book && r.book.style; st = Array.isArray(st) ? st : st ? [st] : [];
    liveStyle = st.indexOf('online') >= 0 ? 'online' : st.indexOf('request') >= 0 && st.indexOf('slots') < 0 ? 'request' : st.length ? 'slots' : null;
    return true;
  }
  (function () { var c = store.get(AKEY); if (c && c.r && Date.now() - c.t < 7 * DAY && applyAvail(c.r)) { dataAt = c.t; availState = 'ok'; } })();
  function availFailed() { if (availState === 'loading') { availState = 'failed'; repaintQ(); } }
  function loadAvail() {
    if (!/^https:\/\//.test(ENGINE) || typeof fetch !== 'function') { availFailed(); return; }
    var ctl = typeof AbortController === 'function' ? new AbortController() : null, timer = ctl ? setTimeout(function () { ctl.abort(); }, 20000) : 0;
    fetch(ENGINE + '?api=avail&site=' + encodeURIComponent(KEY), ctl ? { signal: ctl.signal } : {})
      .then(function (x) { return x.json(); })
      .then(function (r) { clearTimeout(timer); if (!applyAvail(r)) { availFailed(); return; } dataAt = Date.now(); availState = 'ok'; store.set(AKEY, { t: dataAt, r: r }); redrawCals(); emit('rv-data'); })
      .catch(function () { clearTimeout(timer); availFailed(); });
  }

  /* ---------- prices and open dates ---------- */
  function priceFor(s) {
    var d = s ? parse(s) : null, row = (d && P.rows.find(function (r) { return r.days.indexOf(d.getDay()) >= 0; })) || P.rows[0];
    var peak = d ? P.peakMonths.indexOf(d.getMonth()) >= 0 : true;
    return { k: row.name, amt: peak ? row.peak : row.off, peak: peak };
  }
  function openNear(s) {
    if (!isIso(s)) return [];
    var d = parse(s), o = [], lim = addD(today(), 21);
    for (var i = 1; o.length < 2 && i < 30; i++) [i, -i].forEach(function (k) { var c = addD(d, k * 7); if (o.length < 2 && !booked.has(iso(c)) && c > lim) o.push(c); });
    return o.sort(function (a, b) { return a - b; });
  }
  function nextOpen(n) {
    var o = [], d = addD(today(), 120), day = P.rows[0].days[0], guard = 0;
    while (d.getDay() !== day) d = addD(d, 1);
    while (o.length < (n || 3) && guard++ < 260) { if (!booked.has(iso(d))) o.push(d); d = addD(d, 7); }
    return o;
  }
  function tourSlots(n) {
    var now = Date.now(), out;
    if (liveSlots) out = liveSlots.filter(function (ms) { return ms > now; });
    else { out = []; var t = today(); for (var i = 1; i < 29; i++) { var d = addD(t, i); V.tourTimes.forEach(function (x) { if (x[0] === d.getDay()) out.push(d.getTime() + x[1] * H); }); } }
    return out.sort(function (a, b) { return a - b; }).slice(0, n || 3);
  }
  var slotLabel = function (ms) { return fmt(new Date(ms)) + ', ' + new Date(ms).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }); };
  function defMonth() { var d = addD(today(), 200), day = P.rows[0].days[0], g = 0; while (d.getDay() !== day) d = addD(d, 1); while (booked.has(iso(d)) && g++ < 60) d = addD(d, 7); return d; }
  var kPrice = function (a) { return '$' + (a / 1000).toFixed(a % 1000 ? 1 : 0) + 'k'; };

  /* ---------- the shared month calendar ----------
   * Booked dates are crossed out and cannot be picked. o = {value, onPick(iso), onTaken(iso), prices}. Returns {set(iso), draw()}. */
  var cals = [];
  function redrawCals() { cals = cals.filter(function (c) { return c.el.isConnected; }); cals.forEach(function (c) { c.draw(); }); }
  function makeCal(el, o) {
    o = o || {}; if (!el) return { set: function () { }, draw: function () { } };
    var showP = function () { return !!o.prices && !pricesHidden; };
    var val = isIso(o.value) ? o.value : '', t = today(), prime = P.rows[0].days[0];
    var min = new Date(t.getFullYear(), t.getMonth(), 1), max = new Date(t.getFullYear() + 2, t.getMonth(), 1);
    var m0 = val ? parse(val) : defMonth(), m = new Date(m0.getFullYear(), m0.getMonth(), 1); if (m < min) m = min;
    function draw() {
      var y = m.getFullYear(), mo = m.getMonth(), start = new Date(y, mo, 1).getDay(), dim = new Date(y, mo + 1, 0).getDate(), g = '';
      if (val && booked.has(val) && !o.takenOk) val = '';
      for (var i = 0; i < start; i++) g += '<span></span>';
      for (var d = 1; d <= dim; d++) {
        var dt = new Date(y, mo, d), k = iso(dt), past = dt <= t, b = !past && booked.has(k), sel = val === k;
        g += '<button type="button" class="' + (dt.getDay() === prime ? 'sat' : '') + (b ? ' bk' : '') + (sel ? ' on' : '') + '" data-day="' + k + '"' + (past ? ' disabled' : '') + (b && !o.takenOk ? ' aria-disabled="true"' : '') +
          ' aria-label="' + esc(longDate(dt)) + (b ? ', already booked' : past ? '' : showP() ? ', open, from ' + money(priceFor(k).amt) : ', open') + '"' + (sel ? ' aria-pressed="true"' : '') + '><b>' + d + '</b>' +
          (showP() ? '<small>' + (past ? '&nbsp;' : b ? 'taken' : kPrice(priceFor(k).amt)) + '</small>' : '') + '</button>';
      }
      el.innerHTML = '<div class="rvcal' + (showP() ? ' wp' : '') + '"><div class="mh"><button type="button" data-cm="-1" aria-label="Previous month"' + (m <= min ? ' disabled' : '') + '>&lsaquo;</button><b aria-live="polite">' +
        m.toLocaleDateString('en-US', { month: 'long', year: 'numeric' }) + '</b><button type="button" data-cm="1" aria-label="Next month"' + (m >= max ? ' disabled' : '') + '>&rsaquo;</button></div><div class="wd" aria-hidden="true">' +
        ['S', 'M', 'T', 'W', 'T', 'F', 'S'].map(function (x) { return '<span>' + x + '</span>'; }).join('') + '</div><div class="gr">' + g + '</div><div class="cl"><span><i></i>' + esc(P.rows[0].name) + 's</span><span><s>18</s> Already booked</span>' +
        (showP() ? '<span>Prices are the starting price</span>' : '') + '</div></div>';
    }
    el.onclick = function (e) {
      var c = e.target.closest('[data-cm]'), d = e.target.closest('[data-day]');
      if (c && !c.disabled) { m = new Date(m.getFullYear(), m.getMonth() + (+c.dataset.cm), 1); draw(); var nb = el.querySelector('[data-cm="' + c.dataset.cm + '"]'); if (nb && !nb.disabled) nb.focus({ preventScroll: true }); return; }
      if (!d || d.disabled) return;
      if (booked.has(d.dataset.day)) {
        if (o.takenOk) { val = d.dataset.day; draw(); var tb = el.querySelector('[data-day="' + val + '"]'); if (tb) tb.focus({ preventScroll: true }); }
        if (o.onTaken) o.onTaken(d.dataset.day); return;
      }
      val = d.dataset.day; draw(); var sb = el.querySelector('[data-day="' + val + '"]'); if (sb) sb.focus({ preventScroll: true });
      if (o.onPick) o.onPick(val);
    };
    var api = { el: el, draw: draw, set: function (s) { val = isIso(s) ? s : ''; if (val) { var p = parse(val); m = new Date(p.getFullYear(), p.getMonth(), 1); } draw(); } };
    cals.push(api); draw(); return api;
  }

  /* ---------- styles: the venue's own css, then the shared overlay and calendar ---------- */
  var CORE = '*{box-sizing:border-box}:root{--bar:0px}html{scroll-padding-top:76px;-webkit-text-size-adjust:100%}body{margin:0;overflow-x:clip}body.rv-lock{overflow:hidden}' +
    '.rvl{position:fixed;left:0;top:0;width:100%;height:100dvh;z-index:1000;background:var(--bg);color:var(--ink);font:16px/1.55 var(--fb);display:none;overflow:hidden;text-align:left;-webkit-font-smoothing:antialiased}' +
    '.rvl:focus{outline:0}.rvl.on{display:grid;grid-template-columns:minmax(0,5fr) minmax(0,6fr)}.rvl.noart.on{grid-template-columns:minmax(0,1fr)}.rvl.noart .art{display:none}' +
    '.rvl *{min-width:0}.rvl h2{font-family:var(--fd);font-weight:var(--fw);line-height:1.08;letter-spacing:-.01em;text-wrap:balance;margin:0;font-size:clamp(28px,3.4vw,40px)}' +
    '.rvl button,.rvl input,.rvl textarea{font:inherit;font-size:16px;color:inherit;margin:0}.rvl button{cursor:pointer}.rvl :focus-visible{outline:3px solid var(--au);outline-offset:2px}' +
    '.rvl .art{position:relative;background:#2a2622;overflow:hidden}.rvl .art img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:50% 40%}' +
    '.rvl .art::after{content:"";position:absolute;inset:0;background:linear-gradient(0deg,#0b0f0db8,#0b0f0d00 50%)}' +
    '.rvl .art p{position:absolute;z-index:1;left:32px;right:32px;bottom:32px;margin:0;color:#fff;font-family:var(--fd);font-size:clamp(26px,2.6vw,36px);line-height:1.15}' +
    '.rvl .pane{display:grid;grid-template-rows:auto minmax(0,1fr) auto;height:100%;overflow:hidden}' +
    '.rvl .ftop{display:flex;align-items:center;gap:12px;padding:14px clamp(16px,4vw,48px)}' +
    '.rvl .ftop .logo{font-family:var(--fd);font-size:24px;line-height:1.2;color:var(--g);font-weight:var(--fw);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' +
    '.rvl .x{margin-left:auto;background:var(--gl);border:0;border-radius:var(--rb);width:44px;height:44px;font-size:24px;line-height:1;color:var(--ink);flex:none;display:grid;place-items:center}' +
    '.rvl .bar{height:4px;background:var(--ln);border-radius:4px;overflow:hidden;margin:0 clamp(16px,4vw,48px)}.rvl .bar i{display:block;height:100%;background:var(--g);width:0;transition:width .4s cubic-bezier(.3,.7,.2,1)}' +
    '.rvl .stage{position:relative;overflow-y:auto;overflow-x:hidden;overscroll-behavior:contain}' +
    '.rvl .q{position:absolute;top:0;left:0;width:100%;padding:clamp(22px,5vh,60px) clamp(16px,4vw,48px) 32px;transition:transform .42s cubic-bezier(.3,.7,.2,1),opacity .3s}' +
    '.rvl .q>*{max-width:600px}.rvl .q.right{transform:translateX(40px);opacity:0;pointer-events:none}.rvl .q.left{transform:translateX(-40px);opacity:0;pointer-events:none}' +
    '.rvl .q .n{font-size:15px;color:var(--mut);font-weight:600}.rvl .q h2{margin:8px 0 6px}.rvl .q h2:focus{outline:0}.rvl .hint{color:var(--mut);margin:0 0 20px;font-size:17px;overflow-wrap:anywhere}' +
    '.rvl .fi{display:block;width:100%;max-width:600px;font-size:19px;line-height:1.3;padding:14px 16px;border:2px solid var(--ln);border-radius:var(--r);background:var(--card);color:var(--ink);transition:border-color .2s;-webkit-appearance:none;appearance:none}' +
    '.rvl .fi:focus{border-color:var(--g);outline:0}.rvl textarea.fi{min-height:130px;resize:none;font-size:18px}.rvl .flab{display:block;font-weight:600;margin:14px 0 6px}' +
    '.rvl .rv-sms{display:flex;gap:12px;align-items:flex-start;margin:18px 0 4px;font-size:14px;line-height:1.45;color:inherit;opacity:.85;cursor:pointer}.rvl .rv-sms input{width:22px;height:22px;flex:none;margin:1px 0 0;accent-color:var(--g)}.rvl .rv-sms a{color:inherit}' +
    '.rvl .choices{display:grid;gap:10px}' +
    '.rvl .ch{display:flex;align-items:center;gap:12px;text-align:left;background:var(--card);border:2px solid var(--ln);border-radius:var(--r);padding:14px 16px;font-size:18px;font-weight:600;min-height:56px;transition:border-color .15s,background .15s;width:100%;color:var(--ink)}' +
    '@media(hover:hover){.rvl .ch:hover{border-color:var(--g)}}.rvl .ch.on{border-color:var(--g);background:var(--gl)}' +
    '.rvl .ch kbd{font:600 13px var(--fb);border:1px solid var(--ln);border-radius:6px;padding:2px 7px;color:var(--mut);flex:none}.rvl .ch small{display:block;font-size:14px;font-weight:500;color:var(--mut)}' +
    '.rvl .avail{margin:12px 0;font-weight:600;min-height:26px;font-size:16px}.rvl .avail.ok{color:var(--g)}.rvl .avail.no{color:var(--red)}' +
    '.rvl .alts{display:flex;flex-wrap:wrap;gap:8px;margin:-4px 0 12px}.rvl .alts button{min-height:44px;padding:8px 16px;border:1.5px solid var(--g);background:transparent;color:var(--g);border-radius:var(--rb);font-weight:700}' +
    '.rvl .fnav{display:flex;align-items:center;gap:10px;padding:12px clamp(16px,4vw,48px) max(12px,env(safe-area-inset-bottom));border-top:1px solid var(--ln);background:var(--bg)}' +
    '.rvl .fnav .back{background:none;border:0;color:var(--mut);font-weight:700;min-height:48px;padding:0 10px}.rvl .fnav .next{margin-left:auto;min-width:112px}' +
    '.rvl .btn{background:var(--g);color:var(--on);border:1.5px solid var(--g);border-radius:var(--rb);padding:12px 24px;font-weight:700;min-height:50px;display:inline-flex;align-items:center;justify-content:center;gap:8px;text-decoration:none;transition:transform .15s;white-space:nowrap}' +
    '.rvl .btn:active{transform:scale(.97)}.rvl .btn.ghost{background:transparent;color:var(--g)}' +
    '.rvl .err{color:var(--red);font-weight:600;margin-top:8px;min-height:24px}' +
    '.rvl .writing{display:flex;align-items:center;gap:12px;font-size:18px;font-weight:600;color:var(--g);min-height:32px}' +
    '.rvl .dots{flex:none}.rvl .dots i{display:inline-block;width:8px;height:8px;border-radius:50%;background:var(--au);margin-right:4px;animation:rvl-b 1s infinite}.rvl .dots i:nth-child(2){animation-delay:.15s}.rvl .dots i:nth-child(3){animation-delay:.3s}' +
    '@keyframes rvl-b{50%{transform:translateY(-5px);opacity:.5}}' +
    '.rvl .badge{width:64px;height:64px;border-radius:50%;background:var(--gl);color:var(--g);display:grid;place-items:center;margin-bottom:18px}.rvl .badge svg{width:30px;height:30px}.rvl .badge.bad{color:var(--red);background:color-mix(in srgb,var(--red) 12%,var(--bg))}' +
    '.rvl .sendline{height:4px;border-radius:4px;background:var(--ln);overflow:hidden;margin:26px 0 0}.rvl .sendline i{display:block;height:100%;width:40%;border-radius:4px;background:var(--g);animation:rvl-s 1.4s ease-in-out infinite}' +
    '@keyframes rvl-s{0%{transform:translateX(-100%)}100%{transform:translateX(250%)}}' +
    '.rvl .got{list-style:none;margin:6px 0 0;padding:0;display:grid;gap:10px}.rvl .got li{display:grid;grid-template-columns:28px minmax(0,1fr);gap:12px;align-items:start;background:var(--card);border:1px solid var(--ln);border-radius:var(--r);padding:14px 16px;font-size:16.5px;line-height:1.45}' +
    '.rvl .got li svg{width:24px;height:24px;color:var(--g);margin-top:1px}.rvl .got b{display:block}.rvl .got span{color:var(--mut)}' +
    '.rvl .lbl{font-weight:700;margin:22px 0 10px;font-size:16px}.rvl .asked{background:var(--gl);border-radius:var(--r);padding:12px 16px;margin:0 0 4px;font-size:16px;overflow-wrap:anywhere}' +
    '.rvl .acts{display:flex;flex-wrap:wrap;gap:10px;margin-top:24px}.rvl .small{font-size:15px;color:var(--mut);margin:18px 0 0}.rvl .small a{color:var(--g);font-weight:600}' +
    '.rvl .welcome .choices{margin-top:8px}' +
    '.rvl .sendp{padding-top:clamp(40px,14vh,150px)}' +
    '@media(max-width:820px){.rvl.on{grid-template-columns:minmax(0,1fr)}.rvl .art{display:none}}' +
    '@media(max-width:480px){.rvl .acts .btn{width:100%}}' +
    '@media(prefers-reduced-motion:reduce){.rvl *{transition:none!important;animation:none!important}}' +
    /* calendar (also used inside a venue page, so it carries complete styles) */
    '.rvcal{border:2px solid var(--ln);border-radius:var(--r);padding:10px 10px 12px;background:var(--card);color:var(--ink);font-family:var(--fb);font-size:16px;line-height:1.3;text-align:left}' +
    '.rvcal *{box-sizing:border-box}.rvcal .mh{display:flex;align-items:center;justify-content:space-between;margin-bottom:6px}.rvcal .mh b{font-size:18px;font-weight:700}' +
    '.rvcal button{font-family:inherit;margin:0;padding:0;cursor:pointer;letter-spacing:0;box-shadow:none;min-width:0;min-height:0;-webkit-appearance:none;appearance:none}' +
    '.rvcal .mh button{width:44px;height:44px;border-radius:var(--rb);border:1.5px solid var(--ln);background:var(--card);font-size:24px;line-height:1;color:var(--ink);display:grid;place-items:center;padding-bottom:3px}.rvcal .mh button:disabled{opacity:.3;cursor:default}' +
    '.rvcal .wd,.rvcal .gr{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:4px;text-align:center}.rvcal .wd span{font-size:13px;color:var(--mut);font-weight:700;padding:2px 0 4px}' +
    '.rvcal .gr button{height:46px;width:100%;border:0;border-radius:var(--rc);background:transparent;font-size:16px;font-weight:600;color:var(--ink);transition:background .15s;display:flex;flex-direction:column;align-items:center;justify-content:center;line-height:1.1}' +
    '.rvcal .gr button b{font-weight:600}.rvcal .gr button small{font-size:11px;font-weight:700;color:var(--mut);line-height:1.2}.rvcal.wp .gr button{height:52px}' +
    '.rvcal .gr button.sat{background:var(--gl)}@media(hover:hover){.rvcal .gr button:hover:not(:disabled):not(.on):not(.bk){box-shadow:inset 0 0 0 2px var(--g)}}' +
    '.rvcal .gr button.bk{background:transparent;cursor:default}.rvcal .gr button.bk b{color:var(--mut);text-decoration:line-through;opacity:.75}.rvcal .gr button.bk small{opacity:.75;font-weight:600}' +
    '.rvcal .gr button.on{background:var(--g);color:var(--on)}.rvcal .gr button.bk.on{background:var(--g);cursor:pointer}.rvcal .gr button.bk.on b,.rvcal .gr button.bk.on small{color:var(--on);opacity:.9}.rvcal .gr button.on small{color:inherit;opacity:.9}.rvcal .gr button:disabled{opacity:.32;cursor:default}' +
    '.rvcal :focus-visible{outline:3px solid var(--au);outline-offset:1px}' +
    '.rvcal .cl{font-size:13px;color:var(--mut);margin-top:8px;padding-left:4px;display:flex;gap:4px 18px;flex-wrap:wrap}.rvcal .cl span{white-space:nowrap}' +
    '.rvcal .cl i{display:inline-block;width:12px;height:12px;border-radius:3px;background:var(--gl);border:1px solid var(--ln);vertical-align:-1px;margin-right:6px}' +
    /* on a phone the calendar drops its frame so every day stays a full-size tap target */
    '@media(max-width:480px){.rvcal{border:0;padding:0;background:transparent}.rvcal .wd,.rvcal .gr{gap:2px}}';
  var styleEl = document.createElement('style'); styleEl.id = 'rv-live-css';
  styleEl.textContent = CORE + '\n' + (BARE ? '' : String(MOD.css || '').replace(/@ROOT\b/g, '.site-' + KEY));
  document.head.appendChild(styleEl);
  if (/^https:\/\/fonts\.googleapis\.com\//.test(V.fonts.href) && !Array.prototype.some.call(document.querySelectorAll('link[rel="stylesheet"]'), function (l) { return l.getAttribute('href') === V.fonts.href; })) {
    var fl = document.createElement('link'); fl.rel = 'stylesheet'; fl.href = V.fonts.href; document.head.appendChild(fl);
  }

  /* ---------- theme for the overlay and calendar: the venue's colors, fonts and corner shape ---------- */
  function rgba(c) { var m = String(c || '').match(/rgba?\(([^)]+)\)/); if (!m) return null; var p = m[1].split(/[,\s\/]+/).filter(Boolean).map(parseFloat); return p.length < 3 ? null : { r: p[0], g: p[1], b: p[2], a: p.length > 3 ? p[3] : 1 }; }
  function lum(hex) { var n = parseInt(String(hex).replace('#', ''), 16); if (isNaN(n)) return 1; return [n >> 16, (n >> 8) & 255, n & 255].map(function (v) { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }).reduce(function (s, v, i) { return s + v * [.2126, .7152, .0722][i]; }, 0); }
  function theme() {
    var T = window.RV_THEME || {}, br = V.brand || {}, mc = (V.mail && V.mail.colors) || {}, vars = br.vars || {};
    var two = function (x, fb) { x = Array.isArray(x) ? x : x ? [x] : [fb]; return [x[0], x[1] || 'color-mix(in srgb,' + x[0] + ' 42%,#fff)']; };
    var p = two(br.primary, mc.main || '#2f5d46'), a = two(br.accent, mc.accent || '#d9a441'), ld = function (x) { return 'light-dark(' + x[0] + ',' + x[1] + ')'; };
    var scheme = T.scheme || '', radius = T.radius, g = T.g || '', on = T.on || '', fw = T.weight || 0;
    if (root && !BARE) {
      var cs = getComputedStyle(root).colorScheme || '';
      if (!scheme) scheme = /dark/.test(cs) && !/light/.test(cs) ? 'dark' : /light/.test(cs) && !/dark/.test(cs) ? 'light' : 'light dark';
      var b = root.querySelector('[data-start]');
      if (b) {
        var st = getComputedStyle(b), bg = rgba(st.backgroundColor);
        if (radius == null) radius = parseFloat(st.borderTopLeftRadius) || 0;
        if (!g && bg && bg.a > .9 && scheme !== 'light dark') { g = st.backgroundColor; on = st.color; }
      }
      var hd = root.querySelector('h1,h2'); if (hd && !fw) fw = parseInt(getComputedStyle(hd).fontWeight, 10) || 0;
      document.documentElement.style.colorScheme = scheme;
      var rb = rgba(getComputedStyle(root).backgroundColor); if (rb && rb.a > .9) document.body.style.background = getComputedStyle(root).backgroundColor;
    }
    scheme = scheme || 'light dark'; radius = radius == null ? 999 : Number(radius);
    var darkBg = lum(p[0]) < .03 ? p[0] : '#101413';
    var o = {
      bg: ld([mc.paper || '#ffffff', darkBg]), ink: ld([mc.ink || '#18211d', '#f1efea']), g: g || ld(p), on: on || 'light-dark(#ffffff,#0b1210)', au: ld(a),
      mut: 'color-mix(in srgb,var(--ink) 68%,var(--bg))', gl: 'color-mix(in srgb,var(--g) 11%,var(--bg))', ln: 'color-mix(in srgb,var(--ink) 16%,var(--bg))',
      card: 'light-dark(#ffffff,color-mix(in srgb,var(--bg) 92%,#fff))', red: 'light-dark(#b9483a,#f08a7c)'
    };
    Object.keys(vars).forEach(function (k) { if (/^[a-z]+$/.test(k) && Array.isArray(vars[k]) && o[k]) o[k] = ld(vars[k]); });
    var css = 'color-scheme:' + scheme + ';--fw:' + (fw >= 300 && fw <= 900 ? fw : 600) + ';--fd:' + V.fonts.display + ';--fb:' + V.fonts.body + ';--rb:' + (radius >= 20 ? '999px' : radius + 'px') + ';--r:' + (radius >= 8 ? '14px' : radius + 'px') + ';--rc:' + (radius >= 8 ? '12px' : radius + 'px') + ';';
    Object.keys(o).forEach(function (k) { css += '--' + k + ':' + o[k] + ';'; });
    var s = document.createElement('style'); s.id = 'rv-live-theme'; s.textContent = '.rvl,.rvcal{' + css + '}'; document.head.appendChild(s);
  }

  /* ---------- the couple's place in the flow (kept on this device only) ---------- */
  var DEF = { type: '', date: '', flex: false, guests: '', name: '', partner: '', email: '', phone: '', budget: '', msg: '', smsOk: false };
  /* "Text me tour reminders" box: shown only once the venue's texting number is being registered (config.js sets window.RV_SMS = true). Never ticked for them. */
  var SMS = !!window.RV_SMS;
  var F = store.get(FKEY), A = Object.assign({}, DEF), qi = 0;
  if (F && typeof F !== 'object') F = null;
  function flowState() {
    if (F && F.state === 'replied' && Date.now() - (F.at || 0) < 7 * DAY) return 'replied';
    if (F && F.state === 'draft' && F.qi > 0 && Date.now() - (F.savedAt || 0) < 7 * DAY) return 'draft';
    return 'new';
  }
  var lastState = flowState();
  function flowEvt(force) { var s = flowState(); if (force || s !== lastState) { lastState = s; emit('rv-flow'); } }
  function saveDraft() { F = { state: 'draft', A: A, qi: qi, savedAt: Date.now() }; store.set(FKEY, F); flowEvt(); }
  function clearFlow() { F = null; store.del(FKEY); A = Object.assign({}, DEF); qi = 0; flowEvt(); }

  /* ---------- wording that depends on how the venue works ---------- */
  var fast = function () { return V.approve === 'none'; };
  var artLine = function () { return fast() ? 'Every couple gets a real answer in about a minute, day or night.' : 'Every couple gets a real, personal answer.'; };
  var slowLine = function () { return V.owner + ' reads it and replies personally, usually within a few hours.'; };

  /* ---------- the overlay shell ---------- */
  var flow = null, stage, fnav, fbar, fback, fnext, fx, opener = null, mode = '';
  var ICON = {
    mail: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/></svg>',
    cal: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/></svg>',
    tag: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v18M16.5 7.5c-.8-1.2-2.4-2-4.5-2-2.5 0-4.2 1.200-4.2 3.100 0 4.300 9.200 2 9.200 6.500 0 2-1.900 3.400-5 3.400-2.300 0-4.100-.9-5-2.300"/></svg>',
    pin: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 21s-7-6.200-7-11a7 7 0 0 1 14 0c0 4.800-7 11-7 11z"/><circle cx="12" cy="10" r="2.500"/></svg>',
    warn: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9.500"/><path d="M12 7.500v5.500M12 16.500h.01"/></svg>'
  };
  function build() {
    if (flow) return;
    flow = document.createElement('div'); flow.className = 'rvl'; flow.id = 'rv-flow'; flow.setAttribute('role', 'dialog'); flow.setAttribute('aria-modal', 'true'); flow.setAttribute('aria-label', 'Check your date at ' + V.name); flow.tabIndex = -1;
    var art = V.photos.flow || V.photos.hero || '';
    flow.innerHTML = '<div class="art">' + (art ? '<img src="' + esc(art) + '" alt="">' : '') + '<p id="rvl-art">' + esc(artLine()) + '</p></div>' +
      '<div class="pane"><div><div class="ftop"><span class="logo">' + esc(V.name) + '</span><button type="button" class="x" id="rvl-x" aria-label="Close">&times;</button></div><div class="bar"><i id="rvl-bar"></i></div></div>' +
      '<div class="stage" id="rvl-stage"></div>' +
      '<div class="fnav" id="rvl-nav"><button type="button" class="back" id="rvl-back">&larr; Back</button><button type="button" class="btn next" id="rvl-next">Next</button></div></div>';
    if (!art) flow.classList.add('noart');
    document.body.appendChild(flow);
    stage = flow.querySelector('#rvl-stage'); fnav = flow.querySelector('#rvl-nav'); fbar = flow.querySelector('#rvl-bar'); fback = flow.querySelector('#rvl-back'); fnext = flow.querySelector('#rvl-next'); fx = flow.querySelector('#rvl-x');
    fx.addEventListener('click', closeFlow);
    fnext.addEventListener('click', next);
    fback.addEventListener('click', function () { if (qi > 0) { collect(true); qi--; show(qi, -1); } });
    stage.addEventListener('click', onStage);
    flow.addEventListener('keydown', onKey);
  }
  /* keep the overlay exactly on the visible part of the screen, so nothing jumps when a phone keyboard opens */
  function fit() {
    if (!flow || !flow.classList.contains('on')) return;
    var vv = window.visualViewport;
    if (vv && vv.height > 120) { flow.style.height = Math.round(vv.height) + 'px'; flow.style.top = Math.round(vv.offsetTop) + 'px'; }
  }
  if (window.visualViewport) { window.visualViewport.addEventListener('resize', fit); window.visualViewport.addEventListener('scroll', fit); }
  function openShell() {
    build(); var al = flow.querySelector('#rvl-art'); if (al) al.textContent = artLine();
    if (!flow.classList.contains('on')) { opener = document.activeElement; flow.classList.add('on'); document.body.classList.add('rv-lock'); if (root) root.inert = true; fit(); try { flow.focus({ preventScroll: true }); } catch (e) { } }
  }
  function closeFlow() {
    if (!flow || mode === 'send') return;
    flow.classList.remove('on'); flow.style.height = ''; flow.style.top = ''; document.body.classList.remove('rv-lock'); if (root) root.inert = false; stage.innerHTML = ''; mode = '';
    var op = opener; opener = null; flowEvt(true);
    if (op && op.isConnected) {
      /* the button that opened this may be gone now (a form that switched to its done state): bring the nearest part still showing into view */
      var o = op; while (o && o !== document.body && !o.getClientRects().length) o = o.parentElement;
      if (o && o !== op && o !== document.body) { var r = o.getBoundingClientRect(); if (r.top < 0 || r.top > window.innerHeight * .6) o.scrollIntoView({ block: 'start' }); }
      else if (typeof op.focus === 'function') { try { op.focus({ preventScroll: true }); } catch (e) { } }
    }
  }
  var cur = function () { return stage.querySelector('.q:not(.gone)'); };
  function swap(el, dir) {
    var old = cur(); el.classList.add(dir < 0 ? 'left' : 'right'); stage.appendChild(el);
    if (old) { old.classList.add('gone', dir < 0 ? 'right' : 'left'); setTimeout(function () { old.remove(); }, reduced() ? 0 : 450); }
    stage.scrollTop = 0; requestAnimationFrame(function () { requestAnimationFrame(function () { el.classList.remove('left', 'right'); }); });
  }
  function panel(html, cls, m) {
    mode = m; var el = document.createElement('div'); el.className = 'q ' + (cls || ''); el.innerHTML = html; swap(el, 1);
    fnav.style.display = 'none'; fx.style.visibility = m === 'send' ? 'hidden' : '';
    var h = el.querySelector('h2'); if (h) { h.tabIndex = -1; setTimeout(function () { try { h.focus({ preventScroll: true }); } catch (e) { } }, 60); }
    return el;
  }

  /* ---------- the guided questions, one at a time ---------- */
  var Q = [
    { k: 'type', t: 'What are you celebrating?', h: 'Pick one.', ch: V.eventTypes },
    { k: 'date', t: 'Do you have a date in mind?', h: 'We check it live as you pick.', date: true },
    { k: 'guests', t: 'About how many guests?', h: 'A rough guess is perfect.', ch: V.guestOptions.map(function (g) { return g[0]; }), sub: (function () { var o = {}; if (V.overflowShort) o[V.guestOptions[V.guestOptions.length - 1][0]] = V.overflowShort; return o; })() },
    { k: 'names', t: "Who's getting married?", h: 'So we know who we are writing to.', fields: [['name', 'Your name', 'text', 'name'], ['partner', "Partner's name (optional)", 'text', 'off']] },
    { k: 'contact', t: 'Where should we send your reply?', h: '', fields: [['email', 'Email', 'email', 'email'], ['phone', 'Phone (optional)', 'tel', 'tel']] },
    { k: 'budget', t: "What's your venue budget?", h: 'This stays between us and helps us suggest the right dates.', ch: V.budgets.map(function (b) { return b[0]; }) },
    { k: 'msg', t: 'Anything you want to ask or tell us?', h: 'Optional. Anything goes.', area: true }];
  function availLine(v) {
    if (!v && A.flex) return ['', 'No date yet is fine. We will send our best open dates.', []];
    /* never "open" without real calendar data */
    if (availState === 'loading') return ['', 'Checking our calendar…', []];
    if (availState === 'failed') return ['', v ? 'We\'ll confirm your date by email.' : 'Pick a day. We\'ll confirm your date by email.', []];
    if (!v) return ['', 'Tap a day to see if it is open.', []];
    if (booked.has(v)) { var near = openNear(v); return ['no', 'That date is taken. Send anyway and we\'ll suggest the closest open dates.' + (near.length ? ' Or pick an open one:' : ''), near]; }
    return ['ok', '✓ ' + fmt(parse(v), { weekday: 'long', month: 'long', day: 'numeric' }) + ' is open'];
  }
  function paintAvail(el, v) {
    var a = el.querySelector('#rvl-avail'), alts = el.querySelector('#rvl-alts'); if (!a) return;
    var r = availLine(v); a.className = 'avail ' + r[0]; a.textContent = r[1];
    alts.innerHTML = (r[2] || []).map(function (d) { return '<button type="button" data-alt="' + iso(d) + '">' + esc(fmt(d, { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })) + '</button>'; }).join('');
  }
  function qHTML(i) {
    var q = Q[i], wed = !A.type || /wedding|elope/i.test(A.type), qt = q.k === 'names' && !wed ? 'Who should we write to?' : q.t; // a birthday or company event never gets "Who's getting married?"
    if (q.k === 'names') q.fields[1][1] = wed ? "Partner's name (optional)" : 'Anyone else planning with you? (optional)';
    var hint = q.k === 'contact' ? (fast() ? 'Your reply arrives in about a minute.' : slowLine()) : q.h;
    var b = '<div class="n">' + (i + 1) + ' of ' + Q.length + '</div><h2>' + esc(qt) + '</h2><p class="hint">' + esc(hint) + '</p>';
    if (q.ch) b += '<div class="choices">' + q.ch.map(function (c, j) { return '<button type="button" class="ch' + (A[q.k] === c ? ' on' : '') + '" data-ch="' + esc(c) + '"><kbd aria-hidden="true">' + 'ABCDEF'[j] + '</kbd><span>' + esc(c) + (q.sub && q.sub[c] ? '<small>' + esc(q.sub[c]) + '</small>' : '') + '</span></button>'; }).join('') + '</div>';
    if (q.date) b += '<div id="rvl-cal"></div><div class="avail" id="rvl-avail" aria-live="polite"></div><div class="alts" id="rvl-alts"></div><button type="button" class="ch' + (A.flex ? ' on' : '') + '" data-flex>We\'re flexible on the date</button>';
    if (q.fields) b += q.fields.map(function (f) { return '<label class="flab" for="rvl-' + f[0] + '">' + esc(f[1]) + '</label><input class="fi" id="rvl-' + f[0] + '" data-k="' + f[0] + '" type="' + f[2] + '" autocomplete="' + f[3] + '"' + (f[2] === 'email' ? ' inputmode="email" autocapitalize="off" spellcheck="false"' : f[2] === 'tel' ? ' inputmode="tel"' : ' autocapitalize="words"') + ' value="' + esc(A[f[0]]) + '">'; }).join('');
    if (q.k === 'contact' && SMS) b += '<label class="rv-sms" for="rvl-sms"><input type="checkbox" id="rvl-sms" data-sms' + (A.smsOk ? ' checked' : '') + '><span>Text me tour reminders (2 per tour) at this number. Msg and data rates may apply. Reply STOP to opt out, HELP for help. <a href="' + esc(SMS_TERMS) + '" target="_blank" rel="noopener">Texting terms</a></span></label>';
    if (q.area) b += '<textarea class="fi" id="rvl-msg" data-k="msg" aria-label="Your message" maxlength="1500">' + esc(A.msg) + '</textarea>';
    return b + '<div class="err" id="rvl-err" role="alert"></div>';
  }
  var qCal = null;
  function show(i, dir) {
    mode = 'q'; var el = document.createElement('div'); el.className = 'q'; el.innerHTML = qHTML(i); swap(el, dir);
    fnav.style.display = ''; fx.style.visibility = ''; fbar.style.width = (i / Q.length * 100) + '%'; fback.style.visibility = i ? 'visible' : 'hidden'; fnext.textContent = i === Q.length - 1 ? 'Send' : 'Next';
    var f = el.querySelector('input,textarea'); if (f && matchMedia('(pointer:fine)').matches) setTimeout(function () { try { f.focus({ preventScroll: true }); } catch (e) { } }, reduced() ? 0 : 430);
    qCal = null;
    if (Q[i].date) {
      qCal = makeCal(el.querySelector('#rvl-cal'), { value: A.flex ? '' : A.date, takenOk: true,
        onPick: function (k) { A.date = k; A.flex = false; el.querySelector('[data-flex]').classList.remove('on'); paintAvail(el, k); el.querySelector('#rvl-err').textContent = ''; saveDraft(); },
        /* a booked date can still be sent: the reply suggests the closest open dates */
        onTaken: function (k) { A.date = k; A.flex = false; el.querySelector('[data-flex]').classList.remove('on'); paintAvail(el, k); el.querySelector('#rvl-err').textContent = ''; saveDraft(); } });
      paintAvail(el, A.flex ? '' : A.date);
    }
    Array.prototype.forEach.call(el.querySelectorAll('.fi'), function (x) { x.addEventListener('input', function () { A[x.dataset.k] = x.value; el.querySelector('#rvl-err').textContent = ''; saveDraft(); }); });
    var sb = el.querySelector('[data-sms]'); if (sb) sb.addEventListener('change', function () { A.smsOk = sb.checked; el.querySelector('#rvl-err').textContent = ''; saveDraft(); });
    saveDraft();
  }
  function collect(quiet) {
    var q = Q[qi], el = cur(); if (!el) return false;
    var err = function (m) { if (!quiet) el.querySelector('#rvl-err').textContent = m; return false; };
    Array.prototype.forEach.call(el.querySelectorAll('.fi'), function (x) { A[x.dataset.k] = x.value.trim(); });
    if (q.k === 'names' && A.name.length < 2) return err('Please add your name.');
    if (q.k === 'contact' && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(A.email)) return err('Please check your email address.');
    if (q.k === 'contact' && SMS && A.smsOk && String(A.phone).replace(/\D/g, '').length < 10) return err('Add your mobile number for text reminders, or untick the box.');
    if (q.k === 'date' && !A.date && !A.flex) return err('Pick a date, or tap "We\'re flexible".');
    if (q.ch && !A[q.k]) return err('Pick one to continue.');
    return true;
  }
  function next() {
    if (mode !== 'q' || !collect()) return;
    if (document.activeElement && matchMedia('(pointer:coarse)').matches) document.activeElement.blur();
    if (qi < Q.length - 1) { qi++; show(qi, 1); } else { saveDraft(); send(answersFromA(), 'guided'); }
  }
  function answersFromA() { return { type: A.type, date: A.flex ? '' : A.date, flex: !!A.flex, guests: A.guests, name: A.name, partner: A.partner, email: A.email, phone: A.phone, budget: A.budget, msg: A.msg, smsOk: SMS && !!A.smsOk }; }
  function welcome() {
    var el = panel('<h2>Welcome back' + (A.name ? ', ' + esc(first(A.name)) : '') + '</h2><p class="hint">Your answers are saved on this device. You were on question ' + (qi + 1) + ' of ' + Q.length + '.</p><div class="choices"><button type="button" class="ch on" data-resume><span>Pick up where you left off</span></button><button type="button" class="ch" data-restart><span>Start over</span></button></div>', 'welcome', 'welcome');
    fbar.style.width = (qi / Q.length * 100) + '%'; return el;
  }
  function restart() { A = Object.assign({}, DEF); qi = 0; F = null; store.del(FKEY); stage.innerHTML = ''; show(0, 1); }
  function openGuided() {
    if (flowState() === 'replied') { openReply(); return; }
    openShell(); stage.innerHTML = '';
    if (flowState() === 'draft' && F.A) { A = Object.assign({}, DEF, F.A); qi = Math.min(Math.max(0, F.qi | 0), Q.length - 1); welcome(); return; }
    restart();
  }
  function onStage(e) {
    var has = function (s) { return e.target.closest(s); }, c = has('[data-ch]'), alt = has('[data-alt]');
    if (c && mode === 'q') { A[Q[qi].k] = c.dataset.ch; Array.prototype.forEach.call(cur().querySelectorAll('.ch'), function (x) { x.classList.toggle('on', x === c); }); saveDraft(); setTimeout(next, reduced() ? 0 : 220); return; }
    if (alt && mode === 'q' && qCal) { A.date = alt.dataset.alt; A.flex = false; qCal.set(A.date); cur().querySelector('[data-flex]').classList.remove('on'); paintAvail(cur(), A.date); saveDraft(); return; }
    if (has('[data-flex]') && mode === 'q') { A.date = ''; A.flex = true; qi++; show(qi, 1); return; }
    if (has('[data-resume]')) { show(qi, 1); return; }
    if (has('[data-restart]')) { restart(); return; }
    if (has('[data-retry]')) { if (pending) send(pending.a, pending.src, pending.cb); return; }
    if (has('[data-edit]')) { if (pending && pending.src === 'guided') { qi = Q.length - 1; show(qi, -1); } else closeFlow(); return; }
    if (has('[data-done]')) { closeFlow(); return; }
    if (has('[data-newinq]')) { newInquiry(); }
  }
  function onKey(e) {
    if (e.key === 'Escape') { closeFlow(); return; }
    if (mode !== 'q') return;
    if (e.key === 'Enter' && !e.shiftKey && !/TEXTAREA|BUTTON|SELECT/.test(e.target.tagName)) { e.preventDefault(); next(); return; }
    var q = Q[qi];
    if (q && q.ch && !/INPUT|TEXTAREA/.test(e.target.tagName) && !e.metaKey && !e.ctrlKey && !e.altKey && e.key.length === 1) { var j = 'abcdef'.indexOf(e.key.toLowerCase()); if (j >= 0 && q.ch[j]) cur().querySelectorAll('.ch')[j].click(); }
  }
  function newInquiry() {
    clearFlow(); flowEvt(true);
    if (typeof MOD.start === 'function' && !BARE) { closeFlow(); try { MOD.start(RV); } catch (e) { } }
    else if (BARE) closeFlow();
    else restart();
  }

  /* ---------- sending the inquiry to the reply engine ---------- */
  var pending = null, sending = false;
  var who = function () { return V.voice.persona === 'assistant' && V.voice.assistantName ? V.voice.assistantName + ', the virtual assistant at ' + V.name : V.owner; };
  var whoShort = function () { return V.voice.persona === 'assistant' && V.voice.assistantName ? V.voice.assistantName : V.owner; };
  var bookStyle = function () { return liveStyle || (['slots', 'request', 'online'].indexOf(V.booking.style) >= 0 ? V.booking.style : 'slots'); };
  function clean(a) {
    a = a || {}; var s = function (x) { return String(x == null ? '' : x).trim(); };
    var date = isIso(s(a.date)) ? s(a.date) : '', flex = !!a.flex || !date;
    return { site: KEY, name: s(a.name).slice(0, 80), partner: s(a.partner).slice(0, 80), email: s(a.email).slice(0, 120), phone: s(a.phone).slice(0, 30), type: s(a.type) || V.eventTypes[0],
      date: flex && !date ? '' : date, flex: flex, guests: s(a.guests), budget: s(a.budget), message: s(a.msg != null ? a.msg : a.message).slice(0, 1500),
      tourPref: (Array.isArray(a.tourPref) ? a.tourPref : []).map(s).filter(Boolean).slice(0, 8) };
  }
  function withSms(body, a) { if (window.RV_SMS) body.smsOk = !!a && a.smsOk === true && !!body.phone; return body; }
  function post(body) {
    if (!/^https:\/\//.test(ENGINE)) return Promise.reject(new Error('offline'));
    var ctl = typeof AbortController === 'function' ? new AbortController() : null, timer = ctl ? setTimeout(function () { ctl.abort(); }, 75000) : 0;
    return fetch(ENGINE, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(body), signal: ctl ? ctl.signal : undefined })
      .then(function (x) { return x.json(); })
      .then(function (r) {
        clearTimeout(timer);
        if (!r || r.ok !== true) {
          /* newer engines send a plain-English msg; older ones only an error, shown when it is written for couples */
          var e = new Error('refused'); e.server = r && typeof r.msg === 'string' && r.msg.trim() ? r.msg.trim() : r && typeof r.error === 'string' && /^Please\b/.test(r.error) ? r.error : ''; throw e;
        }
        return r;
      }, function (e) { clearTimeout(timer); throw e; });
  }
  function send(a, src, cb) {
    if (sending) return;
    var body = withSms(clean(a), a); pending = { a: a, src: src || 'form', cb: cb };
    openShell();
    if (body.name.length < 2 || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(body.email)) { failed('Please add your name and a valid email, then send again.'); return; }
    sending = true; fbar.style.width = '100%';
    var fn = esc(first(body.name));
    var el = panel('<div class="badge">' + ICON.mail + '</div><h2>Sending your inquiry' + (fn ? ', ' + fn : '') + '</h2><p class="hint">' + esc(whoShort()) + ' will write back to <b>' + esc(body.email) + '</b>.</p>' +
      '<div class="writing" role="status"><span class="dots" aria-hidden="true"><i></i><i></i><i></i></span><span id="rvl-w">Sending your details</span></div><div class="sendline" aria-hidden="true"><i></i></div>', 'sendp', 'send');
    var say = function (t) { var w = el.querySelector('#rvl-w'); if (w && el.isConnected) w.textContent = t; };
    var timers = [setTimeout(function () { say('Checking ' + (body.date ? fmt(parse(body.date), { month: 'short', day: 'numeric', year: 'numeric' }) : 'our open dates')); }, 1500),
      setTimeout(function () { say('Writing your reply'); }, 3600), setTimeout(function () { say('Still working. This can take a little while.'); }, 12000)];
    var t0 = Date.now(), done = function (fn2) { timers.forEach(clearTimeout); setTimeout(function () { sending = false; fn2(); }, Math.max(0, 1300 - (Date.now() - t0))); };
    post(body).then(function () {
      done(function () {
        F = { state: 'replied', at: Date.now(), email: body.email, first: first(body.name), date: body.date, flex: body.flex, guests: body.guests, style: bookStyle() };
        store.set(FKEY, F); A = Object.assign({}, DEF); qi = 0; pending = null; flowEvt(true);
        inbox(false);
        if (typeof cb === 'function') { try { cb(); } catch (e) { } }
      });
    }, function (e) {
      done(function () {
        failed(e && e.server ? e.server : e && e.name === 'AbortError' ? 'That took too long, so we stopped waiting. Please try again in a moment.' : 'We could not reach ' + V.name + ' just now. Please check your connection and try again.');
      });
    });
  }
  function failed(msg) {
    mode = 'fail';
    panel('<div class="badge bad">' + ICON.warn + '</div><h2>That did not send</h2><p class="hint">' + esc(msg) + '</p><p class="hint">Nothing you typed is lost.</p>' +
      '<div class="acts"><button type="button" class="btn" data-retry>Try again</button><button type="button" class="btn ghost" data-edit>Back to my answers</button></div>' +
      (V.phone ? '<p class="small">Rather talk? Call us at <a href="tel:' + esc(String(V.phone).replace(/[^0-9+]/g, '')) + '">' + esc(V.phone) + '</a>.</p>' : ''), 'failp', 'fail');
  }
  /* the "Check your inbox" screen */
  function inbox(again) {
    if (!F || F.state !== 'replied') return;
    var style = F.style || bookStyle(), tw = esc(V.tourWord), own = esc(V.owner), em = esc(F.email || 'your email'), fn = esc(F.first || '');
    var d = isIso(F.date) ? parse(F.date) : null;
    var lead = fast()
      ? 'Your reply from ' + esc(who()) + ' is on its way to <b>' + em + '</b>. It usually lands within a minute.'
      : esc(slowLine()) + ' Watch for it at <b>' + em + '</b>.';
    var rows = [
      [ICON.cal, d ? 'Your date' : 'Open dates', d ? 'Whether ' + esc(fmt(d, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })) + ' is open, and the closest open dates if it is not.' : 'Our best open dates for your celebration.'],
      pricesHidden ? [ICON.tag, 'What\'s included and how pricing works', 'What your day includes, and what shapes the price for your date.']
        : [ICON.tag, 'Your price', 'The starting price for your day and what it includes.'],
      style === 'request' ? [ICON.pin, 'A ' + tw, 'Ask for a time that suits you and ' + own + ' confirms it by email.']
        : style === 'online' ? [ICON.pin, 'Your next step', 'Book your date online from the email, or pick a ' + tw + ' time first.']
          : tourOwner ? [ICON.pin, 'A ' + tw, 'Pick a time and we\'ll confirm by email.']
            : [ICON.pin, 'A ' + tw, 'Tap a time in the email and your ' + tw + ' is booked.']
    ];
    openShell(); fbar.style.width = '100%';
    panel('<div class="badge">' + ICON.mail + '</div><h2>Check your inbox' + (fn && !again ? ', ' + fn : '') + '</h2><p class="hint">' + lead + '</p>' +
      '<p class="lbl">What is in your reply</p><ul class="got">' + rows.map(function (r) { return '<li>' + r[0] + '<div><b>' + r[1] + '</b><span>' + r[2] + '</span></div></li>'; }).join('') + '</ul>' +
      '<div class="acts"><button type="button" class="btn" data-done>Back to ' + esc(V.name) + '</button><button type="button" class="btn ghost" data-newinq>Send another inquiry</button></div>' +
      '<p class="small">' + (fast() ? 'Nothing after a few minutes?' : 'Nothing by tomorrow?') + ' Check your spam folder' + (V.phone ? ', or call us at <a href="tel:' + esc(String(V.phone).replace(/[^0-9+]/g, '')) + '">' + esc(V.phone) + '</a>' : '') + '.</p>', 'inboxp', 'inbox');
  }
  function openReply() { if (flowState() === 'replied') inbox(true); }
  /* Open the guided questions with answers given elsewhere (the quote calculator, quote.js): { date, guests (number or label), type, msg }. */
  function prefill(a) {
    a = a || {}; if (flowState() === 'replied') { openReply(); return; }
    var n = Number(a.guests), g = n > 0 ? (V.guestOptions.find(function (o) { var m = String(o[0]).match(/\d+/g) || [], lo = m.length > 1 ? +m[0] : /under|less/i.test(o[0]) ? 0 : m.length ? +m[0] + 1 : 0, hi = m.length > 1 ? +m[1] : /under|less/i.test(o[0]) ? +m[0] - 1 : 1e9; return n >= lo && n <= hi; }) || [''])[0] : String(a.guests || '');
    A = Object.assign({}, DEF, { date: isIso(a.date) ? a.date : '', guests: V.guestOptions.some(function (o) { return o[0] === g; }) ? g : '', type: V.eventTypes.indexOf(a.type) >= 0 ? a.type : '', msg: String(a.msg || '').slice(0, 1500) });
    openShell(); stage.innerHTML = ''; qi = A.type ? 1 : 0; show(qi, 1);
  }
  function submit(a) { if (flowState() === 'replied') { openReply(); return; } send(a, 'form'); }

  /* ---------- what a venue module gets (see CONTRACT.md) ---------- */
  var RV = window.RV = {
    V: V, sample: EMPTY, esc: esc, money: money, today: today, iso: iso, parse: parse, fmt: function (d, o) { return o ? fmt(d, o) : fmt(d); },
    isBooked: function (s) { return booked.has(s); }, priceFor: priceFor, openNear: function (s) { try { return openNear(s); } catch (e) { return []; } },
    nextOpen: function (n) { return nextOpen(n || 3); }, tourSlots: function (n) { return tourSlots(n || 3); }, slotLabel: slotLabel,
    calendar: function (el, o) { return makeCal(el, o); }, flowState: flowState, openGuided: openGuided, openReply: openReply, submit: submit, prefill: prefill,
    live: { ready: function () { return dataAt > 0; }, bookStyle: bookStyle, send: function (a, onSent) { send(a, 'page', onSent); },
      /* booking page: the couple typed their email but hasn't sent yet. The engine emails them once later if they never finish. Quiet: no screens, errors ignored. */
      started: function (a) { var b = clean(a); if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(b.email) || !b.date) return; post({ api: 'started', site: KEY, name: b.name, email: b.email, date: b.date, guests: b.guests }).catch(function () { }); } }
  };

  /* ---------- draw the venue's site ---------- */
  if (root && !BARE) {
    root.classList.add('site-' + KEY);
    try { MOD.render(root, RV); }
    catch (e) {
      if (window.console) console.error('Venue site failed to draw', e);
      root.innerHTML = '<div style="padding:48px 16px;text-align:center;font:16px/1.5 system-ui,sans-serif"><h1 style="margin:0 0 8px">' + esc(V.name) + '</h1><p style="margin:0 0 20px">' + esc(V.tagline || '') + '</p><button type="button" data-start style="font:inherit;font-weight:700;padding:14px 24px;min-height:48px;border-radius:999px;border:0;background:#222;color:#fff">Check your date</button></div>';
    }
  }
  theme();
  document.addEventListener('click', function (e) {
    var t = e.target && e.target.closest ? e.target : null; if (!t) return;
    var s = t.closest('[data-start]');
    if (s) { e.preventDefault(); if (typeof MOD.start === 'function' && !BARE) { try { MOD.start(RV); } catch (err) { openGuided(); } } else openGuided(); return; }
    var a = t.closest('a[href^="#"]');
    if (a && !(flow && flow.contains(a))) {
      e.preventDefault(); var id = a.getAttribute('href').slice(1), el = id ? document.getElementById(id) : null;
      if (el) el.scrollIntoView({ behavior: reduced() ? 'auto' : 'smooth', block: 'start' }); else window.scrollTo({ top: 0, behavior: reduced() ? 'auto' : 'smooth' });
    }
  });
  /* another tab on this device finished or cleared an inquiry */
  window.addEventListener('storage', function (e) { if (e.key === FKEY) { F = store.get(FKEY); flowEvt(); } });
  function repaintQ() { if (flow && flow.classList.contains('on') && mode === 'q' && Q[qi].date && cur()) paintAvail(cur(), A.flex ? '' : A.date); }
  document.addEventListener('rv-data', repaintQ);
  /* the quote calculator or pricing guide on another page sends couples here as ?rv_from=quote (or guide)&rv_date=..&rv_guests=..&rv_msg=.. */
  (function () { try { var u = new URL(location.href), g = function (k) { return u.searchParams.get(k) || ''; }; if (!/^(quote|guide)$/.test(g('rv_from')) || BARE) return;
    var a = { date: g('rv_date'), guests: g('rv_guests'), msg: g('rv_msg') }; ['rv_from', 'rv_date', 'rv_guests', 'rv_msg'].forEach(function (k) { u.searchParams.delete(k); }); history.replaceState(null, '', u.pathname + u.search + u.hash); setTimeout(function () { prefill(a); }, 0); } catch (e) { } })();
  emit('rv-ready');
  loadAvail();
})();
