/* Reply Vow website chat. One line on the venue's own site:
 *   <script src="https://ergvaz.github.io/willow-barn/chat.js" data-site="willow" async></script>
 * Optional: data-engine="<Apps Script web app URL>" (otherwise window.ENGINE, otherwise read from config.js next to this file),
 *           data-z="999" (stacking order of the bubble).
 * No libraries. Everything lives in a shadow root so the venue's own CSS and ours never mix.
 * History is kept for the browser tab in sessionStorage.
 */
(function () {
  'use strict';
  if (window.__rvChat) return; window.__rvChat = true;
  var me = document.currentScript || document.querySelector('script[src*="chat.js"]');
  var attr = function (k) { return me && me.getAttribute(k) || ''; };
  var SITE = (attr('data-site') || window.RV_SITE || 'willow').toLowerCase().replace(/[^a-z0-9_-]/g, '');
  var Z = /^\d+$/.test(attr('data-z')) ? attr('data-z') : '2147483000';
  var KEY = 'rv-chat:' + SITE, LOOK = 'rv-chat-look:' + SITE;
  var ss = {
    get: function (k) { try { return JSON.parse(sessionStorage.getItem(k)); } catch (e) { return null; } },
    set: function (k, v) { try { sessionStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  };
  var newSid = function () {
    var a = new Uint8Array(12); (window.crypto || {}).getRandomValues ? crypto.getRandomValues(a) : a.forEach(function (_, i) { a[i] = Math.random() * 256; });
    return 'c' + Array.prototype.map.call(a, function (b) { return ('0' + b.toString(16)).slice(-2); }).join('');
  };
  var S = ss.get(KEY) || {};
  if (!S.sid || !/^[A-Za-z0-9_-]{8,64}$/.test(S.sid)) S = { sid: newSid(), msgs: [], open: false, lead: false };
  var save = function () { S.msgs = S.msgs.slice(-40); ss.set(KEY, S); };
  var V = ss.get(LOOK) || { name: (window.VENUE && window.VENUE.name) || 'our venue', main: '#2f5d46', accent: '' };

  /* ---------- engine URL: data-engine, window.ENGINE, or config.js beside this file ---------- */
  var enginePromise = null;
  function engine() {
    if (enginePromise) return enginePromise;
    var direct = attr('data-engine') || window.ENGINE || '';
    if (/^https:\/\//.test(direct)) return (enginePromise = Promise.resolve(direct));
    enginePromise = new Promise(function (ok) {
      if (!me || !me.src || typeof fetch !== 'function') return ok('');
      fetch(new URL('config.js', me.src).href).then(function (r) { return r.ok ? r.text() : ''; })
        .then(function (t) { var m = String(t).match(/ENGINE\s*=\s*['"](https:\/\/[^'"]+)['"]/); ok(m ? m[1] : ''); })
        .catch(function () { ok(''); });
    });
    return enginePromise;
  }

  /* ---------- colors ---------- */
  var hex = function (c) { return /^#[0-9a-f]{6}$/i.test(c || '') ? c : ''; };
  var lum = function (h) { var n = parseInt(h.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255].map(function (v) { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }).reduce(function (a, v, i) { return a + v * [0.2126, 0.7152, 0.0722][i]; }, 0); };
  var onColor = function (h) { return lum(h) > 0.38 ? '#1b1f1c' : '#ffffff'; };
  function paint() {
    var a = hex(V.accent) || hex(V.main) || '#2f5d46', m = hex(V.main) || a;
    host.style.setProperty('--rvc-a', a); host.style.setProperty('--rvc-on', onColor(a)); host.style.setProperty('--rvc-m', m);
    host.style.setProperty('--rvc-mon', onColor(m));
    $('.ttl').textContent = V.name || 'Chat';
  }

  /* ---------- the widget ---------- */
  var CSS = ':host{all:initial}' +
    '*{box-sizing:border-box}' +
    '.w{font:16px/1.45 system-ui,-apple-system,"Segoe UI",Roboto,Helvetica,Arial,sans-serif;color:#1d2420;-webkit-font-smoothing:antialiased;text-transform:none;letter-spacing:normal}' +
    '.bub{position:fixed;right:18px;bottom:18px;width:60px;height:60px;border-radius:50%;border:0;cursor:pointer;background:var(--rvc-a);color:var(--rvc-on);box-shadow:0 8px 24px rgba(0,0,0,.18),0 2px 6px rgba(0,0,0,.12);display:flex;align-items:center;justify-content:center;transition:transform .2s}' +
    '.bub:hover{transform:scale(1.05)}.bub:focus-visible,.x:focus-visible,.send:focus-visible,.chip:focus-visible{outline:3px solid var(--rvc-m);outline-offset:3px}' +
    '.bub svg{width:28px;height:28px}' +
    '.pan{position:fixed;right:18px;bottom:90px;width:380px;max-width:calc(100vw - 36px);height:min(600px,calc(100vh - 120px));height:min(600px,calc(100dvh - 120px));background:#fff;border-radius:18px;box-shadow:0 18px 50px rgba(0,0,0,.2),0 2px 8px rgba(0,0,0,.08);display:none;flex-direction:column;overflow:hidden;border:1px solid #e9ebe8}' +
    '.open .pan{display:flex;animation:up .22s ease-out}@keyframes up{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}' +
    '.hd{display:flex;align-items:center;gap:12px;padding:14px 14px 14px 18px;border-bottom:1px solid #eef0ed;background:#fff}' +
    '.dot{width:38px;height:38px;border-radius:50%;background:var(--rvc-m);color:var(--rvc-mon);display:flex;align-items:center;justify-content:center;flex:none}.dot svg{width:20px;height:20px}' +
    '.hd .t{flex:1;min-width:0}.ttl{font-weight:650;font-size:16px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.sub{font-size:13px;color:#68716b}' +
    '.x{width:40px;height:40px;border:0;background:transparent;border-radius:50%;cursor:pointer;color:#47504a;display:flex;align-items:center;justify-content:center}.x:hover{background:#f2f4f1}.x svg{width:20px;height:20px}' +
    '.log{flex:1;overflow-y:auto;overflow-x:hidden;padding:16px 14px 8px;display:flex;flex-direction:column;gap:8px;background:#fff;overscroll-behavior:contain}' +
    '.m{max-width:85%;padding:10px 14px;border-radius:18px;white-space:pre-wrap;overflow-wrap:anywhere;font-size:15.5px}' +
    '.m.bot{align-self:flex-start;background:#f2f4f1;border-bottom-left-radius:6px}' +
    '.m.user{align-self:flex-end;background:var(--rvc-m);color:var(--rvc-mon);border-bottom-right-radius:6px}' +
    '.typing{align-self:flex-start;background:#f2f4f1;border-radius:18px;padding:12px 16px;display:flex;gap:5px}.typing i{width:7px;height:7px;border-radius:50%;background:#9aa39d;animation:b 1s infinite}.typing i:nth-child(2){animation-delay:.15s}.typing i:nth-child(3){animation-delay:.3s}@keyframes b{0%,80%,100%{opacity:.3}40%{opacity:1}}' +
    '.chips{display:flex;flex-wrap:wrap;gap:8px;padding:4px 14px 10px}' +
    '.chip{font:inherit;font-size:14px;border:1px solid #dfe3de;background:#fff;color:#1d2420;border-radius:999px;padding:7px 13px;cursor:pointer}.chip:hover{border-color:var(--rvc-m)}' +
    '.form{display:none;margin:0 14px 10px;padding:12px;border:1px solid #e6e9e5;border-radius:14px;background:#fafbf9;gap:8px;flex-direction:column}.form.on{display:flex}' +
    '.form label{font-size:13px;color:#56605a;display:flex;flex-direction:column;gap:4px}' +
    '.form input{font:inherit;font-size:16px;padding:9px 11px;border:1px solid #d6dbd5;border-radius:10px;background:#fff;color:#1d2420;width:100%;min-width:0}' +
    '.form .row{display:flex;gap:8px}.form .row>*{flex:1}' +
    '.form .go{font:inherit;font-size:15px;font-weight:600;border:0;border-radius:10px;padding:10px;background:var(--rvc-m);color:var(--rvc-mon);cursor:pointer}' +
    '.form .err{font-size:13px;color:#a33a2a;min-height:0}.form .when{margin:0;font-size:13px;color:#56605a}' +
    '.ft{display:flex;gap:8px;align-items:flex-end;padding:10px 12px;border-top:1px solid #eef0ed;background:#fff}' +
    'textarea{flex:1;font:inherit;font-size:16px;line-height:1.4;resize:none;border:1px solid #d6dbd5;border-radius:20px;padding:10px 14px;max-height:120px;min-height:44px;outline:none;color:#1d2420;background:#fff;min-width:0}' +
    'textarea:focus,.form input:focus{border-color:var(--rvc-m);box-shadow:0 0 0 3px rgba(0,0,0,.05)}' +
    '.send{width:44px;height:44px;border-radius:50%;border:0;background:var(--rvc-a);color:var(--rvc-on);cursor:pointer;flex:none;display:flex;align-items:center;justify-content:center}.send:disabled{opacity:.45;cursor:default}.send svg{width:20px;height:20px}' +
    '.note{font-size:12px;color:#7a837d;text-align:center;padding:0 12px 10px;background:#fff}' +
    '@media (max-width:520px){.pan{right:0;left:0;bottom:0;top:0;width:100%;max-width:none;height:100%;border-radius:0;border:0}.open .bub{display:none}.bub{right:14px;bottom:14px}}' +
    '@media (prefers-reduced-motion:reduce){.open .pan,.typing i{animation:none}.bub{transition:none}}';
  var ICON_CHAT = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z"/></svg>';
  var ICON_X = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
  var ICON_SEND = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';

  var host = document.createElement('div');
  host.id = 'rv-chat'; host.style.cssText = 'position:fixed;z-index:' + Z + ';right:0;bottom:0;width:0;height:0';
  var root = host.attachShadow ? host.attachShadow({ mode: 'open' }) : host;
  root.innerHTML = '<style>' + CSS + '</style><div class="w">' +
    '<div class="pan" role="dialog" aria-label="Chat with us">' +
      '<div class="hd"><div class="dot">' + ICON_CHAT + '</div><div class="t"><div class="ttl"></div><div class="sub">Assistant, usually answers right away</div></div>' +
      '<button class="x" type="button" aria-label="Close chat">' + ICON_X + '</button></div>' +
      '<div class="log" aria-live="polite"></div>' +
      '<div class="chips"></div>' +
      '<form class="form" novalidate><div class="row"><label>Your name<input name="name" autocomplete="name" maxlength="80"></label></div>' +
        '<div class="row"><label>Email<input name="email" type="email" autocomplete="email" inputmode="email" maxlength="120"></label></div>' +
        '<div class="row"><label>Wedding date (leave empty if flexible)<input name="date" type="date"></label></div>' +
        '<div class="err" role="alert"></div><button class="go" type="submit"></button><p class="when"></p></form>' +
      '<form class="ft"><textarea rows="1" maxlength="600" aria-label="Your message"></textarea>' +
      '<button class="send" type="submit" aria-label="Send">' + ICON_SEND + '</button></form>' +
      '<div class="note">Automated assistant. The owner confirms dates and prices.</div>' +
    '</div>' +
    '<button class="bub" type="button" aria-label="Chat with us" aria-expanded="false">' + ICON_CHAT + '</button></div>';
  var $ = function (s) { return root.querySelector(s); };
  var W = $('.w'), log = $('.log'), ta = $('textarea'), sendBtn = $('.send'), chips = $('.chips'), form = $('.form');
  var busy = false;

  /* Newer engines say (api=look) whether prices are shared before a tour (prices: 'show'|'hide') and whether the owner
   * reads replies first (approve: 'none'|'first'|'all'). Older engines say neither: then prices show and replies are instant. */
  var noPrices = function () { return V.prices === 'hide'; };
  var fast = function () { return !V.approve || V.approve === 'none'; };
  function words() {
    $('.go').textContent = noPrices() ? 'Send me what\'s included and tour times' : 'Send me prices and tour times';
    $('.when').textContent = fast() ? 'Your email arrives in about a minute.' : 'The owner reads it and replies personally, usually within a few hours.';
    ta.placeholder = noPrices() ? 'Ask about dates, what\'s included, tours...' : 'Ask about dates, prices, tours...';
  }
  function greet() { return 'Hi! I\'m the ' + (V.name || 'venue') + ' assistant. Ask me about dates, prices, tours or anything else.'; }
  function bubble(role, text) {
    var d = document.createElement('div'); d.className = 'm ' + (role === 'user' ? 'user' : 'bot'); d.textContent = text; log.appendChild(d);
  }
  function render() {
    log.innerHTML = '';
    bubble('bot', greet());
    S.msgs.forEach(function (m) { bubble(m.role, m.text); });
    if (busy) { var t = document.createElement('div'); t.className = 'typing'; t.setAttribute('aria-label', 'Typing'); t.innerHTML = '<i></i><i></i><i></i>'; log.appendChild(t); }
    chips.innerHTML = '';
    var byMail = noPrices() ? 'Get the details by email' : 'Get prices by email';
    var opts = S.lead ? [] : (S.msgs.length ? [['form', byMail]] : [['Is my date open?', 'Is my date open?'], noPrices() ? ['What\'s included, and how does pricing work?', 'What\'s included'] : ['What does it cost?', 'Prices'], ['Can we tour?', 'Book a tour'], ['form', byMail]]);
    opts.forEach(function (o) { var b = document.createElement('button'); b.type = 'button'; b.className = 'chip'; b.textContent = o[1]; b.setAttribute('data-q', o[0]); chips.appendChild(b); });
    chips.style.display = opts.length && !form.classList.contains('on') ? '' : 'none';
    sendBtn.disabled = busy; words();
    log.scrollTop = log.scrollHeight;
  }
  function setOpen(o) {
    S.open = !!o; save();
    W.classList.toggle('open', S.open);
    $('.bub').setAttribute('aria-expanded', String(S.open));
    if (S.open) { render(); if (window.matchMedia && !window.matchMedia('(max-width:520px)').matches) setTimeout(function () { ta.focus(); }, 60); }
  }
  function grow() { ta.style.height = 'auto'; ta.style.height = Math.min(120, ta.scrollHeight + 2) + 'px'; }

  function ask(text, fields) {
    text = String(text || '').trim().slice(0, 600);
    if (!text || busy) return;
    S.msgs.push({ role: 'user', text: text }); busy = true; save(); render();
    var payload = { api: 'chat', site: SITE, sid: S.sid, msgs: S.msgs.slice(-12) };
    if (fields) { payload.name = fields.name; payload.email = fields.email; payload.date = fields.date; }
    var done = function (reply, lead) {
      busy = false; S.msgs.push({ role: 'bot', text: reply }); if (lead) S.lead = true; save(); render();
    };
    engine().then(function (url) {
      if (!url) return done('Chat is offline right now. Please use the inquiry form on this page and the owner will email you.');
      var ctl = typeof AbortController === 'function' ? new AbortController() : null, timer = ctl && setTimeout(function () { ctl.abort(); }, 30000);
      return fetch(url, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(payload), signal: ctl ? ctl.signal : undefined })
        .then(function (r) { return r.json(); })
        .then(function (j) {
          if (timer) clearTimeout(timer);
          if (j && j.reply) done(String(j.reply), !!j.lead);
          else done('Sorry, I could not answer that just now. Please try again in a moment, or use the inquiry form on this page.');
        });
    }).catch(function () { done('Sorry, I could not connect just now. Please try again in a moment, or use the inquiry form on this page.'); });
  }

  /* ---------- events ---------- */
  $('.bub').addEventListener('click', function () { setOpen(!S.open); });
  $('.x').addEventListener('click', function () { setOpen(false); $('.bub').focus(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && S.open) { var inside = document.activeElement === host; setOpen(false); if (inside) $('.bub').focus(); } });
  $('.ft').addEventListener('submit', function (e) { e.preventDefault(); var t = ta.value; ta.value = ''; grow(); ask(t); });
  ta.addEventListener('input', grow);
  ta.addEventListener('keydown', function (e) { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); $('.ft').requestSubmit ? $('.ft').requestSubmit() : $('.ft').dispatchEvent(new Event('submit', { cancelable: true })); } });
  chips.addEventListener('click', function (e) {
    var b = e.target.closest('.chip'); if (!b) return;
    var q = b.getAttribute('data-q');
    if (q === 'form') { form.classList.add('on'); render(); form.querySelector('input').focus(); return; }
    ask(q);
  });
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var fv = function (n) { return String(form.querySelector('[name="' + n + '"]').value || '').trim(); };
    var f = { name: fv('name'), email: fv('email'), date: fv('date') };
    var err = !f.name ? 'Please add your name.' : !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(f.email) ? 'Please add a valid email.' : '';
    form.querySelector('.err').textContent = err;
    if (err) return;
    form.classList.remove('on'); form.reset();
    ask('Please send me ' + (noPrices() ? 'what\'s included, how pricing works' : 'prices') + ' and tour times' + (f.date ? ' for ' + new Date(f.date + 'T12:00').toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' }) : ' (we are flexible on the date)') + '. I\'m ' + f.name + ', ' + f.email + '.', f);
  });

  /* ---------- start ---------- */
  function start() {
    document.body.appendChild(host);
    paint(); words();
    if (S.open) setOpen(true);
    engine().then(function (url) {
      if (!url || typeof fetch !== 'function') return;
      fetch(url + '?api=look&site=' + encodeURIComponent(SITE)).then(function (r) { return r.json(); }).then(function (L) {
        if (!L || !L.ok) return;
        V = { name: L.name || V.name, main: hex(L.main) || V.main, accent: hex(L.accent) || '', prices: L.prices === 'hide' ? 'hide' : 'show', approve: ['none', 'first', 'all'].indexOf(L.approve) >= 0 ? L.approve : '' };
        ss.set(LOOK, V); paint(); words(); if (S.open) render();
      }).catch(function () {});
    });
  }
  if (document.body) start(); else document.addEventListener('DOMContentLoaded', start);
})();
