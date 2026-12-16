/* ===== rvMail: Staygent (formerly Reply Vow) email builder (shared by the demo and the reply engine). Keep identical everywhere. =====
 * rvMail(o) returns one complete HTML email (nested tables, inline styles only, max width 600, no scripts, no <style>).
 * o = { design:'barn'|'loft'|'garden'|'replyvow' (the agency design; 'staygent' works too), venue:{name,tagline,address,phone,colors:{main,accent,paper,soft,ink},heroUrl?},
 *       kind:'couple'|'owner', pre, badge, title, greeting, body, quote:{who,text}, facts:[[label,value]], tour:{when,length,where,note,mapUrl,calUrl},
 *       slotIntro, slots:[{label,url}], slotNote, buttons:[{label,url,primary}], stats:[[big,small]], list:[{title,text}], stars, signoff, signName, footerNote }
 * Optional extras: o.tone ('hot'|'wait'|'good'|'info', replyvow badge color; guessed from the badge when missing), o.tour.label, o.venue.heroAlt.
 */
function rvMail(o) {
  o = o || {};
  var BRAND = 'Staygent', isBrand = function (n) { return !n || n === BRAND || n === 'Reply Vow'; };
  var D = o.design === 'staygent' ? 'replyvow' : { barn: 1, loft: 1, garden: 1, replyvow: 1 }[o.design] ? o.design : 'barn';
  var v = o.venue || {}, vc = v.colors || {};
  var e = rvMail_esc, mix = rvMail_mix, col = rvMail_hex;
  var DEF = {
    barn: { main: '#2f5d46', accent: '#d9a441', paper: '#f6f1e6', soft: '#eef3ea', ink: '#1d2420' },
    loft: { main: '#16181d', accent: '#c8693a', paper: '#f2f0ec', soft: '#ece8e1', ink: '#16181d' },
    garden: { main: '#4b3a63', accent: '#d98f7c', paper: '#faf5ee', soft: '#f8ece6', ink: '#3b3046' },
    replyvow: { main: '#0b8a87', accent: '#e8553d', paper: '#f6f6f8', soft: '#f6f6f8', ink: '#16161d' }
  }[D];
  var C = {};
  ['main', 'accent', 'paper', 'soft', 'ink'].forEach(function (k) { C[k] = D === 'replyvow' ? DEF[k] : col(vc[k], DEF[k]); });
  var SERIF = "Georgia, 'Times New Roman', Times, serif";
  var PALA = "'Palatino Linotype', Palatino, 'Book Antiqua', Georgia, serif";
  var SANS = "'Helvetica Neue', Helvetica, Arial, sans-serif";
  var ARIAL = 'Arial, Helvetica, sans-serif';
  var T = {
    barn: { card: '#fffdf8', head: SERIF, text: SANS, r: 18, btnR: 999, pad: 28, align: 'left' },
    loft: { card: '#ffffff', head: SANS, text: SANS, r: 0, btnR: 0, pad: 28, align: 'left' },
    garden: { card: '#fffdfa', head: PALA, text: SANS, r: 18, btnR: 12, pad: 30, align: 'center' },
    replyvow: { card: '#ffffff', head: ARIAL, text: ARIAL, r: 14, btnR: 999, pad: 26, align: 'left' }
  }[D];
  var card = T.card, ink = C.ink, main = C.main, accent = C.accent, soft = C.soft, paper = C.paper;
  var muted = mix(ink, card, 0.36), line = mix(ink, card, 0.87), onMain = rvMail_on(main);
  var accentInk = rvMail_readable(accent, card);            // accent dark enough to read as text on the card
  var mainInk = rvMail_readable(main, card);
  var P = T.pad;
  var name = v.name || BRAND;

  /* ---- tiny builders ---- */
  function st(x) { var s = ''; for (var k in x) if (x[k] !== undefined && x[k] !== '') s += k + ':' + x[k] + ';'; return s; }
  function font(fam, size, lh, color, more) {
    return 'font-family:' + fam + ';font-size:' + size + 'px;line-height:' + lh + 'px;color:' + color + ';' + (more || '');
  }
  function tbl(inner, attrs, style) {
    return '<table role="presentation" cellpadding="0" cellspacing="0" border="0"' + (attrs ? ' ' + attrs : '') +
      ' style="border-collapse:separate;' + (style || '') + '">' + inner + '</table>';
  }
  /* one block row inside the card */
  function row(html, bottom, bg, top) {
    return '<tr><td bgcolor="' + (bg || card) + '" align="' + T.align + '" style="background-color:' + (bg || card) + ';padding:' + (top || 0) + 'px ' + P + 'px ' +
      (bottom === undefined ? 18 : bottom) + 'px ' + P + 'px;text-align:' + T.align + '">' + html + '</td></tr>';
  }
  function paras(text, style, gap, align) {
    return String(text == null ? '' : text).replace(/\r/g, '').split(/\n\s*\n+/).filter(function (p) { return p.trim() !== ''; }).map(function (p, i, a) {
      return '<p style="margin:0 0 ' + (i === a.length - 1 ? 0 : gap || 16) + 'px 0;text-align:' + (align || 'left') + ';' + style + '">' + e(p.trim()).replace(/\n/g, '<br>') + '</p>';
    }).join('');
  }
  function link(url, label, style) {
    var u = rvMail_url(url);
    return '<a href="' + u + '"' + (/^https?:/i.test(u) ? ' target="_blank" rel="noopener"' : '') + ' style="' + style + '">' + label + '</a>';
  }
  /* bulletproof button: colored cell + block link, 44px+ tall */
  function btn(label, url, b) {
    var w = b.full ? ' width="100%"' : '', padV = b.small ? 12 : 13, padH = b.small ? 16 : b.full ? 14 : 24, bd = b.border || b.bg;
    var a = link(url, '<span style="color:' + b.fg + '">' + e(label) + (b.arrow ? '&nbsp;&nbsp;&rarr;' : '') + '</span>',
      'display:block;padding:' + padV + 'px ' + padH + 'px;border-radius:' + T.btnR + 'px;text-decoration:none;text-align:' + (b.left ? 'left' : 'center') + ';' +
      font(T.text, b.small ? 14 : 16, 20, b.fg, 'font-weight:bold;'));
    return tbl('<tr><td align="' + (b.left ? 'left' : 'center') + '" bgcolor="' + b.bg + '" style="background-color:' + b.bg + ';border:2px solid ' + bd + ';border-radius:' + T.btnR +
      'px;mso-padding-alt:' + padV + 'px ' + padH + 'px">' + a + '</td></tr>', w, (b.full && b.max ? 'max-width:' + b.max + 'px;' : '') + (b.center ? 'margin:0 auto;' : ''));
  }
  function inlineBtns(arr) { // side by side when there is room, stacked on phones
    return arr.map(function (h) { return '<div style="display:inline-block;vertical-align:top;margin:0 ' + (T.align === 'center' ? 5 : 10) + 'px 10px ' + (T.align === 'center' ? 5 : 0) + 'px">' + h + '</div>'; }).join('');
  }
  function spacer(h, bg, rad) { return '<tr><td bgcolor="' + (bg || card) + '" style="background-color:' + (bg || card) + ';height:' + h + 'px;line-height:' + h + 'px;font-size:0' + (rad ? ';border-radius:' + rad : '') + '">&nbsp;</td></tr>'; }
  function rule(color, h) { return tbl('<tr><td bgcolor="' + color + '" style="background-color:' + color + ';height:' + (h || 1) + 'px;line-height:' + (h || 1) + 'px;font-size:0">&nbsp;</td></tr>', 'width="100%"'); }
  function ornament(c1, c2) { // small sprig: line, leaf, bud, leaf, line (plain cells, no images)
    var ln = '<td style="padding:0 6px"><div style="width:34px;height:1px;line-height:1px;font-size:0;background-color:' + c2 + '">&nbsp;</div></td>';
    var leaf = function (rad) { return '<td style="padding:0 2px"><div style="width:11px;height:11px;line-height:11px;font-size:0;background-color:' + c1 + ';border-radius:' + rad + '">&nbsp;</div></td>'; };
    return tbl('<tr>' + ln + leaf('11px 0 11px 0') + '<td style="padding:0 2px"><div style="width:6px;height:6px;line-height:6px;font-size:0;background-color:' + c2 + ';border-radius:6px">&nbsp;</div></td>' +
      leaf('0 11px 0 11px') + ln + '</tr>', 'align="center"', 'margin:0 auto;');
  }

  var out = [], R = [];   // R = rows of the card

  /* ---- header ---- */
  var hero = '';
  if (v.heroUrl) {
    var hr = D === 'garden' ? '150px 150px 0 0' : D === 'replyvow' ? '13px 13px 0 0' : '0';
    hero = '<tr><td bgcolor="' + main + '" style="background-color:' + main + ';padding:0;font-size:0;line-height:0' + (hr !== '0' ? ';border-radius:' + hr : '') + '">' +
      '<img src="' + rvMail_url(v.heroUrl) + '" width="600" alt="' + e(v.heroAlt || name) + '" style="display:block;width:100%;max-width:600px;height:auto;border:0;outline:none;text-decoration:none;' +
      'background-color:' + main + ';' + font(T.head, 18, 26, onMain) + (hr !== '0' ? 'border-radius:' + hr + ';' : '') + '"></td></tr>';
  }
  if (D === 'barn') {
    R.push('<tr><td bgcolor="' + main + '" style="background-color:' + main + ';padding:30px ' + P + 'px 26px ' + P + 'px;border-radius:' + (T.r - 1) + 'px ' + (T.r - 1) + 'px 0 0">' +
      '<div style="' + font(SERIF, 31, 36, onMain, 'letter-spacing:0.2px;') + '">' + e(name) + '</div>' +
      (v.tagline ? '<div style="margin-top:6px;' + font(SANS, 14, 20, mix(onMain, main, 0.22)) + '">' + e(v.tagline) + '</div>' : '') + '</td></tr>');
    R.push('<tr><td bgcolor="' + accent + '" style="background-color:' + accent + ';height:4px;line-height:4px;font-size:0">&nbsp;</td></tr>');
    R.push(hero); R.push(spacer(28));
  } else if (D === 'loft') {
    R.push('<tr><td bgcolor="' + main + '" style="background-color:' + main + ';padding:34px ' + P + 'px 30px ' + P + 'px">' +
      tbl('<tr><td bgcolor="' + accent + '" width="44" style="background-color:' + accent + ';width:44px;height:5px;line-height:5px;font-size:0">&nbsp;</td></tr>') +
      '<div style="margin-top:18px;' + font(SANS, 40, 40, onMain, 'font-weight:bold;letter-spacing:-1.6px;') + '">' + e(name) + '</div>' +
      (v.tagline ? '<div style="margin-top:12px;' + font(SANS, 14, 20, mix(onMain, main, 0.3)) + '">' + e(v.tagline) + '</div>' : '') + '</td></tr>');
    R.push(hero); R.push(spacer(30));
  } else if (D === 'garden') {
    R.push(hero);
    R.push('<tr><td bgcolor="' + card + '" align="center" style="background-color:' + card + ';padding:' + (hero ? 26 : 50) + 'px ' + P + 'px 0 ' + P + 'px;text-align:center' + (hero ? '' : ';border-radius:150px 150px 0 0') + '">' +
      ornament(accent, mix(accent, card, 0.45)) +
      '<div style="margin-top:16px;' + font(PALA, 32, 38, main, 'letter-spacing:0.3px;') + '">' + e(name) + '</div>' +
      (v.tagline ? '<div style="margin:6px auto 0 auto;max-width:380px;' + font(PALA, 15, 22, mix(main, card, 0.25), 'font-style:italic;') + '">' + e(v.tagline) + '</div>' : '') +
      '</td></tr>');
    R.push('<tr><td bgcolor="' + card + '" align="center" style="background-color:' + card + ';padding:20px ' + P + 'px 26px ' + P + 'px">' +
      tbl('<tr><td bgcolor="' + mix(accent, card, 0.35) + '" style="background-color:' + mix(accent, card, 0.35) + ';width:72px;height:2px;line-height:2px;font-size:0">&nbsp;</td></tr>', 'align="center" width="72"', 'margin:0 auto;') + '</td></tr>');
  } else {
    R.push(hero); R.push(spacer(26, null, hero ? '' : '13px 13px 0 0'));
  }

  /* ---- badge + title ---- */
  var tone = o.tone || rvMail_tone(o.badge);
  var TONES = { hot: ['#fdece8', '#b3361f', '#e8553d'], wait: ['#fff3da', '#7d5206', '#e0a21b'], good: ['#e6f4ea', '#1f6339', '#2e7d4f'], info: ['#e2f3f2', '#086b69', '#0b8a87'] };
  var tn = TONES[tone] || TONES.info;
  if (o.badge) {
    var bg, fg, bst;
    if (D === 'replyvow') { bg = tn[0]; fg = tn[1]; bst = 'border-radius:999px;padding:5px 12px;'; }
    else if (D === 'barn') { bg = mix(accent, card, 0.25); fg = rvMail_readable(mix(accent, ink, 0.5), bg); bst = 'border-radius:999px;padding:5px 13px;'; }
    else if (D === 'loft') { bg = card; fg = accentInk; bst = 'border:1px solid ' + accentInk + ';padding:4px 10px;letter-spacing:0.3px;'; }
    else { bg = mix(accent, card, 0.2); fg = mainInk; bst = 'border-radius:999px;padding:5px 14px;'; }
    R.push(row(tbl('<tr><td bgcolor="' + bg + '" style="background-color:' + bg + ';' + bst + font(T.text, 13, 18, fg, 'font-weight:bold;') + '">' +
      (D === 'replyvow' ? '<span style="color:' + tn[2] + '">&#9679;</span>&nbsp; ' : '') + e(o.badge) + '</td></tr>',
      T.align === 'center' ? 'align="center"' : '', T.align === 'center' ? 'margin:0 auto;' : ''), 14));
  }
  if (o.title) {
    var ts = D === 'barn' ? font(SERIF, 27, 33, ink) : D === 'loft' ? font(SANS, 30, 33, ink, 'font-weight:bold;letter-spacing:-0.9px;')
      : D === 'garden' ? font(PALA, 27, 34, main) : font(ARIAL, 24, 30, ink, 'font-weight:bold;letter-spacing:-0.2px;');
    R.push(row('<h1 style="margin:0;font-weight:normal;' + ts + '">' + e(o.title) + '</h1>', 16));
  }

  /* ---- greeting + body ---- */
  var bodyStyle = font(T.text, 16, 26, ink);
  if (o.greeting) R.push(row('<p style="margin:0;text-align:left;' + bodyStyle + '">' + e(o.greeting) + '</p>', 14));
  if (o.body) R.push(row(paras(o.body, bodyStyle), 22));

  /* ---- stats ---- */
  if (o.stats && o.stats.length) {
    var S = o.stats, per = S.length === 4 ? 2 : Math.min(3, S.length), TILE = ['#0a7f7c', '#d24a32', '#5252cc', '#2a7449', '#a8520b', '#16161d'], sh = '';
    for (var i = 0; i < S.length; i += per) {
      var cells = '', chunk = S.slice(i, i + per);
      for (var j = 0; j < per; j++) {
        var s = chunk[j], w = Math.floor(100 / per), n = i + j, inner = '&nbsp;';
        if (s) {
          var big = e(s[0]), small = e(s[1]);
          if (D === 'replyvow') inner = tbl('<tr><td bgcolor="' + TILE[n % 6] + '" style="background-color:' + TILE[n % 6] + ';border-radius:14px;padding:14px 12px 13px 14px">' +
            '<div style="' + font(ARIAL, 30, 32, '#ffffff', 'font-weight:bold;') + '">' + big + '</div><div style="margin-top:3px;' + font(ARIAL, 13, 17, '#ffffff', 'font-weight:bold;') + '">' + small + '</div></td></tr>', 'width="100%"');
          else if (D === 'loft') inner = tbl('<tr><td style="border-top:2px solid ' + ink + ';padding:12px 0 4px 0">' +
            '<div style="' + font(SANS, 38, 38, ink, 'font-weight:bold;letter-spacing:-1.5px;') + '">' + big + '</div><div style="margin-top:6px;' + font(SANS, 13, 17, muted) + '">' + small + '</div></td></tr>', 'width="100%"');
          else if (D === 'barn') inner = tbl('<tr><td bgcolor="' + soft + '" style="background-color:' + soft + ';border-radius:14px;padding:14px 12px 13px 14px">' +
            '<div style="' + font(SERIF, 32, 34, mainInk) + '">' + big + '</div><div style="margin-top:3px;' + font(SANS, 13, 17, muted) + '">' + small + '</div></td></tr>', 'width="100%"');
          else inner = tbl('<tr><td align="center" bgcolor="' + soft + '" style="background-color:' + soft + ';border-radius:16px;padding:16px 10px 14px 10px;text-align:center">' +
            '<div style="' + font(PALA, 32, 34, main) + '">' + big + '</div><div style="margin-top:3px;' + font(SANS, 13, 17, muted) + '">' + small + '</div></td></tr>', 'width="100%"');
        }
        cells += '<td width="' + w + '%" valign="top" style="width:' + w + '%;padding:0 ' + (j < per - 1 ? (D === 'loft' ? 12 : 4) : 0) + 'px 8px ' + (j > 0 ? (D === 'loft' ? 12 : 4) : 0) + 'px">' + inner + '</td>';
      }
      sh += '<tr>' + cells + '</tr>';
    }
    R.push(row(tbl(sh, 'width="100%"', 'table-layout:fixed;'), 14));
  }

  /* ---- quote ---- */
  if (o.quote && o.quote.text) {
    var q = o.quote, who = q.who ? e(q.who) : '', qh;
    if (D === 'replyvow') qh = tbl('<tr><td bgcolor="#f6f6f8" style="background-color:#f6f6f8;border-left:4px solid ' + main + ';border-radius:0 12px 12px 0;padding:14px 16px">' +
      (who ? '<div style="margin-bottom:5px;' + font(ARIAL, 13, 18, mainInk, 'font-weight:bold;') + '">' + who + '</div>' : '') + paras(q.text, font(ARIAL, 16, 24, ink), 10) + '</td></tr>', 'width="100%"');
    else if (D === 'barn') qh = tbl('<tr><td bgcolor="' + soft + '" style="background-color:' + soft + ';border-left:4px solid ' + accent + ';border-radius:0 14px 14px 0;padding:16px 18px">' +
      paras(q.text, font(SERIF, 17, 26, ink, 'font-style:italic;'), 10) + (who ? '<div style="margin-top:8px;' + font(SANS, 13, 18, muted, 'font-weight:bold;') + '">' + who + '</div>' : '') + '</td></tr>', 'width="100%"');
    else if (D === 'loft') qh = tbl('<tr><td style="border-top:1px solid ' + ink + ';border-bottom:1px solid ' + ink + ';padding:18px 0 18px 0">' +
      (who ? '<div style="margin-bottom:8px;' + font(SANS, 13, 18, accentInk, 'font-weight:bold;letter-spacing:0.3px;') + '">' + who + '</div>' : '') +
      paras(q.text, font(SANS, 20, 28, ink, 'font-weight:bold;letter-spacing:-0.4px;'), 10) + '</td></tr>', 'width="100%"');
    else qh = tbl('<tr><td align="center" bgcolor="' + soft + '" style="background-color:' + soft + ';border-radius:18px;padding:8px 22px 20px 22px;text-align:center">' +
      '<div style="' + font(PALA, 44, 44, accent) + '">&ldquo;</div>' + paras(q.text, font(PALA, 18, 27, main, 'font-style:italic;'), 10, 'center') +
      (who ? '<div style="margin-top:10px;' + font(SANS, 13, 18, muted, 'font-weight:bold;') + '">' + who + '</div>' : '') + '</td></tr>', 'width="100%"');
    R.push(row(qh, 22));
  }

  /* ---- facts ---- */
  if (o.facts && o.facts.length) {
    var F = o.facts.filter(function (f) { return f && f[1] !== undefined && f[1] !== null && f[1] !== ''; }), fh = '';
    F.forEach(function (f, i) {
      var last = i === F.length - 1, bl = last ? '' : 'border-bottom:1px solid ' + line + ';', lab = e(f[0]), val = e(f[1]).replace(/\n/g, '<br>');
      if (D === 'replyvow') fh += '<tr><td width="36%" valign="top" style="width:36%;padding:11px 10px 11px 16px;' + bl + font(ARIAL, 14, 20, muted) + '">' + lab + '</td>' +
        '<td valign="top" style="padding:11px 16px 11px 0;' + bl + font(ARIAL, 15, 20, ink, 'font-weight:bold;') + '">' + val + '</td></tr>';
      else if (D === 'barn') fh += '<tr><td width="36%" valign="top" style="width:36%;padding:11px 10px 11px 18px;' + (last ? '' : 'border-bottom:1px solid ' + mix(ink, soft, 0.88) + ';') + font(SANS, 14, 20, muted) + '">' + lab + '</td>' +
        '<td valign="top" style="padding:11px 18px 11px 0;' + (last ? '' : 'border-bottom:1px solid ' + mix(ink, soft, 0.88) + ';') + font(SANS, 15, 20, ink, 'font-weight:bold;') + '">' + val + '</td></tr>';
      else if (D === 'loft') fh += '<tr><td width="36%" valign="top" style="width:36%;padding:12px 10px 12px 0;border-bottom:1px solid ' + line + ';' + font(SANS, 13, 20, muted, 'letter-spacing:0.3px;') + '">' + lab + '</td>' +
        '<td valign="top" style="padding:12px 0 12px 0;border-bottom:1px solid ' + line + ';' + font(SANS, 16, 20, ink, 'font-weight:bold;') + '">' + val + '</td></tr>';
      else fh += '<tr><td width="40%" valign="top" style="width:40%;padding:11px 8px 11px 0;' + (last ? '' : 'border-bottom:1px solid ' + mix(accent, card, 0.5) + ';') + font(PALA, 15, 20, muted, 'font-style:italic;') + '">' + lab + '</td>' +
        '<td valign="top" align="right" style="padding:11px 0 11px 0;text-align:right;' + (last ? '' : 'border-bottom:1px solid ' + mix(accent, card, 0.5) + ';') + font(SANS, 15, 20, main, 'font-weight:bold;') + '">' + val + '</td></tr>';
    });
    var fs = D === 'replyvow' ? 'border:1px solid #e4e4ea;border-radius:12px;' : D === 'barn' ? 'background-color:' + soft + ';border-radius:14px;' : D === 'loft' ? 'border-top:2px solid ' + ink + ';' : 'border-top:1px solid ' + mix(accent, card, 0.5) + ';border-bottom:1px solid ' + mix(accent, card, 0.5) + ';';
    if (F.length) R.push(row(tbl(fh, 'width="100%"' + (D === 'barn' ? ' bgcolor="' + soft + '"' : ''), fs), 22));
  }

  /* ---- tour card ---- */
  if (o.tour && (o.tour.when || o.tour.where)) {
    var t = o.tour, tl = e(t.label || 'Your tour'), meta = [t.where, t.length].filter(Boolean).map(e).join('<br>'), links = [], th;
    var tb = D === 'loft' ? { bg: card, fg: ink, border: ink, small: true } : D === 'garden' ? { bg: card, fg: main, border: mix(main, card, 0.55), small: true }
      : D === 'barn' ? { bg: card, fg: mainInk, border: main, small: true } : { bg: '#ffffff', fg: ink, border: '#16161d', small: true };
    if (t.mapUrl) links.push(btn('Get directions', t.mapUrl, tb));
    if (t.calUrl) links.push(btn('Add to calendar', t.calUrl, tb));
    var lk = links.length ? '<div style="margin-top:14px;font-size:0;text-align:' + T.align + '">' + inlineBtns(links) + '</div>' : '';
    var noteH = t.note ? '<div style="margin-top:6px;' + font(T.text, 15, 22, muted) + '">' + e(t.note) + '</div>' : '';
    if (D === 'barn') th = tbl('<tr><td bgcolor="' + soft + '" style="background-color:' + soft + ';border-radius:16px;padding:20px 20px 10px 20px">' +
      '<div style="' + font(SANS, 13, 18, mainInk, 'font-weight:bold;letter-spacing:0.4px;') + '">' + tl + '</div>' +
      '<div style="margin-top:6px;' + font(SERIF, 23, 30, ink) + '">' + e(t.when || '') + '</div>' +
      (meta ? '<div style="margin-top:8px;' + font(SANS, 15, 22, ink) + '">' + meta + '</div>' : '') + noteH + lk + '</td></tr>', 'width="100%"');
    else if (D === 'loft') th = tbl('<tr><td style="border-top:2px solid ' + ink + ';border-bottom:1px solid ' + line + ';padding:16px 0 8px 0">' +
      '<div style="' + font(SANS, 13, 18, accentInk, 'font-weight:bold;letter-spacing:0.3px;') + '">' + tl + '</div>' +
      '<div style="margin-top:8px;' + font(SANS, 27, 31, ink, 'font-weight:bold;letter-spacing:-0.8px;') + '">' + e(t.when || '') + '</div>' +
      (meta ? '<div style="margin-top:10px;' + font(SANS, 15, 22, ink) + '">' + meta + '</div>' : '') + noteH + lk + '</td></tr>', 'width="100%"');
    else if (D === 'garden') th = tbl('<tr><td align="center" bgcolor="' + soft + '" style="background-color:' + soft + ';border:1px solid ' + mix(accent, card, 0.4) + ';border-radius:20px;padding:22px 18px 10px 18px;text-align:center">' +
      '<div style="' + font(PALA, 15, 20, accentInk, 'font-style:italic;') + '">' + tl + '</div>' +
      '<div style="margin-top:6px;' + font(PALA, 24, 31, main) + '">' + e(t.when || '') + '</div>' +
      (meta ? '<div style="margin-top:8px;' + font(SANS, 15, 22, ink) + '">' + meta + '</div>' : '') + noteH + lk + '</td></tr>', 'width="100%"');
    else th = tbl('<tr><td bgcolor="#ffffff" style="background-color:#ffffff;border:1px solid #e4e4ea;border-left:5px solid ' + main + ';border-radius:12px;padding:16px 16px 6px 18px">' +
      '<div style="' + font(ARIAL, 13, 18, mainInk, 'font-weight:bold;') + '">' + tl + '</div>' +
      '<div style="margin-top:5px;' + font(ARIAL, 20, 26, ink, 'font-weight:bold;') + '">' + e(t.when || '') + '</div>' +
      (meta ? '<div style="margin-top:6px;' + font(ARIAL, 15, 22, ink) + '">' + meta + '</div>' : '') + noteH + lk + '</td></tr>', 'width="100%"');
    R.push(row(th, 22));
  }

  /* ---- tour time buttons ---- */
  if (o.slots && o.slots.length) {
    if (o.slotIntro) R.push(row('<p style="margin:0;text-align:' + T.align + ';' + (D === 'garden' ? font(PALA, 18, 25, main, 'font-style:italic;') : font(T.text, 16, 23, ink, 'font-weight:bold;')) + '">' + e(o.slotIntro) + '</p>', 12));
    var sb = D === 'barn' ? { bg: main, fg: onMain, full: true, max: 380 } : D === 'loft' ? { bg: main, fg: onMain, full: true, left: true, arrow: true }
      : D === 'garden' ? { bg: main, fg: onMain, full: true, max: 380, center: true } : { bg: '#16161d', fg: '#ffffff', full: true, max: 380 };
    R.push(row(o.slots.map(function (s, i) {
      return '<div style="margin:0 0 ' + (D === 'loft' ? 6 : 10) + 'px 0">' + btn(s.label, s.url, sb) + '</div>';
    }).join(''), o.slotNote ? 4 : 12));
    if (o.slotNote) R.push(row('<p style="margin:0;text-align:' + T.align + ';' + font(T.text, 14, 21, muted) + '">' + e(o.slotNote) + '</p>', 22));
  } else if (o.slotNote) R.push(row('<p style="margin:0;text-align:' + T.align + ';' + font(T.text, 14, 21, muted) + '">' + e(o.slotNote) + '</p>', 22));

  /* ---- list rows ---- */
  if (o.list && o.list.length) {
    var LB = ['#0b8a87', '#e8553d', '#5b5bd6', '#2e7d4f', '#b4580c', '#16161d'], lh = '';
    o.list.forEach(function (it, i) {
      if (!it) return;
      var ti = it.title ? e(it.title) : '', tx = it.text ? e(it.text).replace(/\n/g, '<br>') : '', lastL = i === o.list.length - 1;
      if (D === 'replyvow') lh += '<tr><td style="padding:0 0 8px 0">' + tbl('<tr><td bgcolor="#ffffff" style="background-color:#ffffff;border:1px solid #e4e4ea;border-left:5px solid ' + LB[i % 6] + ';border-radius:12px;padding:12px 14px 12px 14px">' +
        (ti ? '<div style="' + font(ARIAL, 15, 21, ink, 'font-weight:bold;') + '">' + ti + '</div>' : '') + (tx ? '<div style="margin-top:' + (ti ? 3 : 0) + 'px;' + font(ARIAL, 15, 22, muted) + '">' + tx + '</div>' : '') + '</td></tr>', 'width="100%"') + '</td></tr>';
      else if (D === 'barn') lh += '<tr><td width="20" valign="top" style="width:20px;padding:' + (i ? 13 : 0) + 'px 0 13px 0;' + (lastL ? '' : 'border-bottom:1px solid ' + line + ';') + font(SANS, 15, 22, accent) + '">&#9679;</td>' +
        '<td valign="top" style="padding:' + (i ? 13 : 0) + 'px 0 13px 0;' + (lastL ? '' : 'border-bottom:1px solid ' + line + ';') + '">' +
        (ti ? '<div style="' + font(SANS, 16, 22, ink, 'font-weight:bold;') + '">' + ti + '</div>' : '') + (tx ? '<div style="margin-top:' + (ti ? 2 : 0) + 'px;' + font(SANS, 15, 22, muted) + '">' + tx + '</div>' : '') + '</td></tr>';
      else if (D === 'loft') lh += '<tr><td width="40" valign="top" style="width:40px;padding:13px 0 13px 0;border-bottom:1px solid ' + line + ';' + font(SANS, 14, 22, accentInk, 'font-weight:bold;') + '">' + (i < 9 ? '0' : '') + (i + 1) + '</td>' +
        '<td valign="top" style="padding:13px 0 13px 0;border-bottom:1px solid ' + line + ';">' +
        (ti ? '<div style="' + font(SANS, 16, 22, ink, 'font-weight:bold;') + '">' + ti + '</div>' : '') + (tx ? '<div style="margin-top:' + (ti ? 2 : 0) + 'px;' + font(SANS, 15, 22, muted) + '">' + tx + '</div>' : '') + '</td></tr>';
      else lh += '<tr><td width="24" valign="top" style="width:24px;padding:' + (i ? 13 : 0) + 'px 0 13px 0;' + (lastL ? '' : 'border-bottom:1px solid ' + mix(accent, card, 0.5) + ';') + '">' +
        '<div style="margin-top:5px;width:11px;height:11px;line-height:11px;font-size:0;background-color:' + accent + ';border-radius:11px 0 11px 0">&nbsp;</div></td>' +
        '<td valign="top" style="padding:' + (i ? 13 : 0) + 'px 0 13px 0;' + (lastL ? '' : 'border-bottom:1px solid ' + mix(accent, card, 0.5) + ';') + '">' +
        (ti ? '<div style="' + font(PALA, 18, 23, main) + '">' + ti + '</div>' : '') + (tx ? '<div style="margin-top:' + (ti ? 3 : 0) + 'px;' + font(SANS, 15, 22, muted) + '">' + tx + '</div>' : '') + '</td></tr>';
    });
    R.push(row(tbl(lh, 'width="100%"', 'text-align:left;' + (D === 'loft' ? 'border-top:2px solid ' + ink + ';' : '')), D === 'replyvow' ? 14 : 18));
  }

  /* ---- stars + buttons ---- */
  if (o.stars) R.push(row('<div style="text-align:' + T.align + ';' + font(ARIAL, 30, 34, D === 'replyvow' ? '#e0a21b' : accent, 'letter-spacing:5px;') + '" role="img" aria-label="Five stars">&#9733;&#9733;&#9733;&#9733;&#9733;</div>', 14));
  if (o.buttons && o.buttons.length) {
    var prim = D === 'loft' ? { bg: accent, fg: rvMail_on(accent) } : D === 'replyvow' ? { bg: '#d64a32', fg: '#ffffff' } : { bg: main, fg: onMain };
    var sec = D === 'loft' ? { bg: card, fg: ink, border: ink } : D === 'replyvow' ? { bg: '#ffffff', fg: '#16161d', border: '#16161d' }
      : D === 'garden' ? { bg: mix(accent, card, 0.62), fg: mainInk, border: mix(accent, card, 0.62) } : { bg: card, fg: mainInk, border: main };
    if (D === 'loft') { prim.arrow = true; }
    R.push(row('<div style="font-size:0;text-align:' + T.align + '">' + inlineBtns(o.buttons.filter(Boolean).map(function (b) { return btn(b.label, b.url, b.primary ? prim : sec); })) + '</div>', 12));
  }

  /* ---- sign-off ---- */
  if (o.signoff || o.signName) {
    var sn = D === 'barn' ? font(SERIF, 22, 28, mainInk, 'font-style:italic;') : D === 'loft' ? font(SANS, 18, 24, ink, 'font-weight:bold;letter-spacing:-0.3px;')
      : D === 'garden' ? font(PALA, 23, 29, main, 'font-style:italic;') : font(ARIAL, 16, 24, ink, 'font-weight:bold;');
    R.push(row((o.signoff ? '<p style="margin:0;text-align:left;' + bodyStyle + '">' + e(o.signoff) + '</p>' : '') +
      (o.signName ? '<p style="margin:' + (D === 'replyvow' || D === 'loft' ? 0 : 2) + 'px 0 0 0;text-align:left;' + sn + '">' + e(o.signName) + '</p>' : ''), 14, null, 6));
  }
  R.push(spacer(D === 'loft' ? 22 : D === 'garden' ? 26 : 14, null, D === 'garden' ? '0 0 17px 17px' : D === 'replyvow' ? '0 0 13px 13px' : ''));

  /* ---- footer ---- */
  var reach = o.kind === 'owner' ? '' : 'Just reply to this email to reach us.';
  var contact = [v.address, v.phone].filter(Boolean).map(e);
  var noteF = o.footerNote ? e(o.footerNote) : '';
  var after = '';
  if (D === 'barn') {
    R.push('<tr><td bgcolor="' + soft + '" style="background-color:' + soft + ';padding:20px ' + P + 'px 22px ' + P + 'px;border-radius:0 0 ' + (T.r - 1) + 'px ' + (T.r - 1) + 'px;' + font(SANS, 14, 22, muted) + '">' +
      '<span style="' + font(SERIF, 17, 24, ink) + '">' + e(name) + '</span><br>' + contact.join('<br>') + (reach ? (contact.length ? '<br>' : '') + reach : '') +
      (noteF ? '<div style="margin-top:10px;' + font(SANS, 12, 18, muted) + '">' + noteF + '</div>' : '') + '</td></tr>');
  } else if (D === 'loft') {
    R.push('<tr><td bgcolor="' + card + '" style="background-color:' + card + ';padding:0 ' + P + 'px 30px ' + P + 'px">' + rule(ink, 2) +
      '<div style="margin-top:16px;' + font(SANS, 16, 22, ink, 'font-weight:bold;letter-spacing:-0.3px;') + '">' + e(name) + '</div>' +
      '<div style="margin-top:4px;' + font(SANS, 14, 22, muted) + '">' + contact.join('<br>') + (reach ? (contact.length ? '<br>' : '') + reach : '') + '</div>' +
      (noteF ? '<div style="margin-top:10px;' + font(SANS, 12, 18, muted) + '">' + noteF + '</div>' : '') + '</td></tr>');
  } else if (D === 'garden') {
    after = '<tr><td align="center" bgcolor="' + paper + '" style="background-color:' + paper + ';padding:24px 16px 6px 16px;text-align:center">' + ornament(mix(accent, paper, 0.3), mix(accent, paper, 0.5)) +
      '<div style="margin-top:12px;' + font(PALA, 18, 24, main) + '">' + e(name) + '</div>' +
      '<div style="margin-top:4px;' + font(SANS, 14, 22, mix(ink, paper, 0.3)) + '">' + contact.join(' &middot; ') + (reach ? (contact.length ? '<br>' : '') + reach : '') + '</div>' +
      (noteF ? '<div style="margin-top:10px;' + font(SANS, 12, 18, mix(ink, paper, 0.3)) + '">' + noteF + '</div>' : '') + '</td></tr>';
  } else {
    var ctx = !isBrand(name);
    after = '<tr><td bgcolor="' + paper + '" style="background-color:' + paper + ';padding:18px 6px 6px 6px;' + font(ARIAL, 13, 20, '#55556a') + '">' +
      (ctx ? 'Sent by ' + BRAND + ' for <b style="color:#16161d">' + e(name) + '</b>' : '<b style="color:#16161d">' + BRAND + '</b>') +
      (ctx ? '' : (contact.length ? '<br>' + contact.join(' &middot; ') : '')) + (reach ? '<br>' + reach : '') +
      (noteF ? '<div style="margin-top:8px;' + font(ARIAL, 12, 18, '#55556a') + '">' + noteF + '</div>' : '') + '</td></tr>';
  }

  /* ---- shell ---- */
  var cardStyle = D === 'barn' ? 'border:1px solid ' + mix(ink, paper, 0.86) + ';border-radius:' + T.r + 'px;'
    : D === 'loft' ? ''
      : D === 'garden' ? 'border:1px solid ' + mix(accent, card, 0.38) + ';border-radius:' + (hero ? '150px 150px 18px 18px' : '150px 150px 18px 18px') + ';'
        : 'border:1px solid #e4e4ea;border-top:4px solid ' + tn[2] + ';border-radius:14px;';
  var before = '';
  if (D === 'replyvow') {
    var vmain = col(vc.main, '');
    before = '<tr><td bgcolor="' + paper + '" style="background-color:' + paper + ';padding:4px 6px 14px 6px">' + tbl('<tr>' +
      '<td valign="middle" style="' + font(ARIAL, 19, 24, '#16161d', 'font-weight:bold;letter-spacing:-0.3px;') + '">' +
      '<span style="color:#0b8a87">&#9632;</span>&nbsp;' + BRAND + '</td>' +
      (!isBrand(name) ? '<td valign="middle" align="right" style="text-align:right;' + font(ARIAL, 14, 24, '#55556a') + '">' +
        (vmain ? '<span style="color:' + vmain + '">&#9679;</span>&nbsp;' : '') + e(name) + '</td>' : '') + '</tr>', 'width="100%"') + '</td></tr>';
  }
  var pre = o.pre ? '<div style="display:none;font-size:1px;line-height:1px;max-height:0;max-width:0;opacity:0;overflow:hidden;mso-hide:all;color:' + paper + '">' + e(o.pre) +
    new Array(120).join('&#847;&zwnj;&nbsp;') + '</div>' : '';
  out.push('<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">' +
    '<meta name="color-scheme" content="light"><meta name="supported-color-schemes" content="light"><title>' + e(o.title || name) + '</title></head>' +
    '<body style="margin:0;padding:0;background-color:' + paper + ';-webkit-text-size-adjust:100%;-ms-text-size-adjust:100%">' + pre);
  out.push('<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="' + paper + '" style="background-color:' + paper + ';border-collapse:separate"><tr>' +
    '<td align="center" style="padding:' + (D === 'loft' ? '0' : '24px 12px 28px 12px') + '">' +
    '<!--[if mso]><table role="presentation" align="center" width="600" cellpadding="0" cellspacing="0" border="0"><tr><td><![endif]-->' +
    '<table role="presentation" align="center" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:600px;margin:0 auto;border-collapse:separate">' + before +
    '<tr><td style="padding:0">' +
    '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="' + card + '" style="background-color:' + card + ';border-collapse:separate;' + cardStyle + '">' +
    R.join('') + '</table></td></tr>' + after + '</table>' +
    '<!--[if mso]></td></tr></table><![endif]-->' +
    '</td></tr></table></body></html>');
  return out.join('');
}
function rvMail_esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; });
}
function rvMail_url(u) {
  u = String(u == null ? '' : u).trim();
  return /^(https?:\/\/|mailto:|tel:|#|\.{0,2}\/|[a-z0-9_-]+(\.html|\/)|data:image\/)/i.test(u) && !/^\s*javascript:/i.test(u) ? rvMail_esc(u) : '#';
}
function rvMail_hex(c, d) {
  c = String(c == null ? '' : c).trim();
  if (/^#[0-9a-f]{3}$/i.test(c)) c = '#' + c.charAt(1) + c.charAt(1) + c.charAt(2) + c.charAt(2) + c.charAt(3) + c.charAt(3);
  return /^#[0-9a-f]{6}$/i.test(c) ? c.toLowerCase() : d;
}
function rvMail_rgb(h) { var n = parseInt(String(h).slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; }
/* mix(a, b, t): t = 0 gives a, t = 1 gives b */
function rvMail_mix(a, b, t) {
  var x = rvMail_rgb(a), y = rvMail_rgb(b);
  return '#' + [0, 1, 2].map(function (i) { return ('0' + Math.round(x[i] + (y[i] - x[i]) * t).toString(16)).slice(-2); }).join('');
}
function rvMail_lum(h) {
  var c = rvMail_rgb(h).map(function (v) { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); });
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
}
function rvMail_contrast(a, b) { var x = rvMail_lum(a), y = rvMail_lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); }
/* text color that reads on a filled background */
function rvMail_on(bg) { return rvMail_contrast(bg, '#fffdf8') >= rvMail_contrast(bg, '#16181d') * 0.8 ? '#fffdf8' : '#16181d'; }
/* darken a color until it reads as text on bg */
function rvMail_readable(c, bg) {
  var x = c, i = 0;
  while (rvMail_contrast(x, bg) < 4.6 && i < 12) { x = rvMail_mix(x, '#000000', 0.12); i++; }
  return x;
}
function rvMail_tone(badge) {
  var b = String(badge || '').toLowerCase();
  if (/hot|urgent/.test(b)) return 'hot';
  if (/need|wait|approve|ok\b|draft|review/.test(b)) return 'wait';
  if (/booked|confirmed|approved|moved|done|sent|submitted/.test(b)) return 'good';
  return 'info';
}
if (typeof window !== 'undefined') window.rvMail = rvMail;
if (typeof module !== 'undefined') module.exports = rvMail;
