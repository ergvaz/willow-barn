/* =====================================================================
 * Staygent (formerly Reply Vow): texts, missed calls and Instagram / Facebook DMs  (Wave 2)
 * Add this file next to Code.gs in the same Apps Script project.
 *
 * NOTHING HERE SENDS ANYTHING UNTIL YOU SWITCH IT ON.
 *   Script property TEXTING = off (default) | test | on
 *     off  : every text and DM is skipped (and logged as skipped)
 *     test : every text goes to TEST_PHONE only, starting with [TEST]; DMs are logged, not sent
 *     on   : live
 *   Run textingStatus() to see what is still missing before you switch it on.
 *
 * Eli's rules, built in:
 *   - Texts are reminders only: tour tomorrow, tour in 2 hours, and one missed-call text. The missed-call text is a plain
 *     "sorry we missed you, we'll call back, or reply with your email": no link or sales line unless the caller already
 *     gave consent (ticked "text me" on our form). A text back with an email makes them a normal lead (answered by email).
 *     Anything that can get a reply goes by email. A couple who texts back gets one pointer to email
 *     and the owner gets their text by email.
 *   - Tour reminders by text only to couples who ticked "text me reminders" on the form.
 *   - No texts before 8 AM or after 9 PM (venue time). Missed-call texts wait until 8 AM.
 *   - STOP works at once and forever (START undoes it).
 *   - A DM that looks like an inquiry gets one reply asking for their email (no sales link).
 *     If the DM holds an email address, the couple becomes a normal lead and gets the full email reply.
 *     The moment the owner answers a DM themselves, we never write to that person again.
 *
 * How messages get here: Twilio and Meta call a small relay (relay/worker.js, Cloudflare, free).
 * The relay checks their signatures and posts { api:'relay', kind, site, data, ts, sig } to doPost.
 * Each message is handled once: a copy replayed within 10 minutes (same nonce, or same signature) is ignored.
 *
 * Script properties (Project Settings > Script properties):
 *   TEXTING            off | test | on
 *   TEST_PHONE         your own mobile, for TEXTING=test
 *   RELAY_SECRET       same value as the relay's RELAY_SECRET
 *   TWILIO_SID, TWILIO_TOKEN      the venue's Twilio subaccount
 *   TWILIO_MSG_SERVICE_<site>     the Messaging Service that holds the approved campaign (MG...)
 *   TWILIO_FROM_<site>            the venue's texting number, +1XXXXXXXXXX (used if no service)
 *   DMS                on = the venue pays for the Instagram/Facebook DM add-on ($75/mo). Anything else: no DM is answered,
 *                      and metaConnectLink() won't make a link. DMs are never part of a package.
 *   META_PAGE_TOKEN_<site>        the venue's Facebook Page token (also answers its Instagram). Set by itself when the
 *                                 owner uses the "Connect Instagram and Facebook" page: run metaConnectLink() for their link.
 *   <site> is willow, lumen or larkspur (one script per venue later: just willow).
 * ===================================================================== */

const TXT = {
  QUIET_START: 8, QUIET_END: 21,          // texts only between 8 AM and 9 PM
  MISSED_EVERY_HOURS: 24,                 // one missed-call text per caller per day
  POINTER_EVERY_DAYS: 7,                  // "we answer by email" reply to an incoming text, once a week
  DM_FORGET_DAYS: 30,                     // a DM sender is treated as new again after 30 quiet days
  GRAPH: 'https://graph.facebook.com/v23.0',
  TWILIO: 'https://api.twilio.com/2010-04-01'
};
const TEXTS_TAB = ['at', 'site', 'way', 'channel', 'who', 'text', 'result', 'leadId'];

function textingMode() { const m = String(props().getProperty('TEXTING') || 'off').toLowerCase(); return m === 'on' || m === 'test' ? m : 'off'; }
function textingOn() { props().setProperty('TEXTING', 'on'); textingStatus(); }
function textingTest() { props().setProperty('TEXTING', 'test'); textingStatus(); }
function textingOff() { props().setProperty('TEXTING', 'off'); Logger.log('Texting and DMs are OFF. Nothing will be sent.'); }

/* Run from the editor: a plain checklist of what is ready. */
function textingStatus() {
  const p = props(), out = ['Texting mode: ' + textingMode().toUpperCase()];
  const has = k => !!String(p.getProperty(k) || '').trim();
  out.push((has('RELAY_SECRET') ? 'OK   ' : 'MISS ') + 'Relay secret');
  out.push((has('TWILIO_SID') && has('TWILIO_TOKEN') ? 'OK   ' : 'MISS ') + 'Twilio account keys');
  if (textingMode() === 'test') out.push((has('TEST_PHONE') ? 'OK   ' : 'MISS ') + 'Test phone');
  Object.keys(VENUES).forEach(k => {
    out.push(k + ': ' + (has('TWILIO_MSG_SERVICE_' + k) || has('TWILIO_FROM_' + k) ? 'texting number set' : 'no texting number') + ', ' + (!dmsPaid() ? 'DM add-on not bought' : has('META_PAGE_TOKEN_' + k) ? 'DMs connected' + (has('META_IG_ID_' + k) ? ' (Facebook + Instagram)' : ' (Facebook only)') : 'DMs not connected (send metaConnectLink())'));
  });
  Logger.log(out.join('\n'));
  return out;
}

/* ---------- phone numbers ---------- */
function e164(s) {
  const d = String(s || '').replace(/[^\d+]/g, '');
  if (/^\+1\d{10}$/.test(d)) return d;
  const n = d.replace(/\D/g, '');
  if (n.length === 10) return '+1' + n;
  if (n.length === 11 && n[0] === '1') return '+' + n;
  return '';
}
function prettyPhone(s) { const n = e164(s); return n ? '(' + n.slice(2, 5) + ') ' + n.slice(5, 8) + '-' + n.slice(8) : String(s || ''); }

/* ---------- opt-outs (kept forever, across venues in this script) ---------- */
function stopList() { try { return JSON.parse(props().getProperty('SMS_STOP') || '[]'); } catch (e) { return []; } }
function isStopped(num) { return stopList().indexOf(e164(num)) >= 0; }
function setStopped(num, stopped) {
  const n = e164(num); if (!n) return;
  const s = stopList().filter(x => x !== n); if (stopped) s.push(n);
  props().setProperty('SMS_STOP', JSON.stringify(s));
}

/* ---------- time ---------- */
function venueHour(ms) { return Number(Utilities.formatDate(new Date(ms), Session.getScriptTimeZone(), 'H')); }
function quietNow(ms) { const h = venueHour(ms); return h < TXT.QUIET_START || h >= TXT.QUIET_END; }
function nextTextWindow(ms) { // next 8 AM venue time
  let t = ms; for (let i = 0; i < 24 * 4 && quietNow(t); i++) t += 15 * 60000;
  return t > ms ? t - (t % 3600000) : t; // on the hour: 8:00, not 8:10
}

/* ---------- the log tab ---------- */
function textsTab() {
  const ss = SpreadsheetApp.openById(props().getProperty('SHEET_ID'));
  let t = ss.getSheetByName('Texts');
  if (!t) { t = ss.insertSheet('Texts'); t.appendRow(TEXTS_TAB); }
  return t;
}
function logText(way, channel, who, text, result, leadId) {
  try { textsTab().appendRow(safeRow([new Date(), SITE, way, channel, who, String(text || '').slice(0, 500), result, leadId || ''])); } catch (e) { Logger.log('Text log failed: ' + e); }
}

/* ---------- sending ---------- */
/* One text. Returns { ok, why }. Every guard lives here so no caller can skip one. */
function sendText(to, body, o) {
  o = o || {};
  const mode = textingMode(), num = e164(to), p = props();
  const done = (ok, why) => { logText('out', 'sms', num || String(to || ''), body, why, o.leadId); return { ok, why }; };
  if (mode === 'off') return done(false, 'skipped: texting is off');
  if (!num) return done(false, 'skipped: not a US mobile number');
  if (isStopped(num)) return done(false, 'skipped: they replied STOP');
  if (!o.anyHour && quietNow(Date.now())) return done(false, 'skipped: quiet hours');
  const svc = p.getProperty('TWILIO_MSG_SERVICE_' + SITE), from = p.getProperty('TWILIO_FROM_' + SITE), sid = p.getProperty('TWILIO_SID'), tok = p.getProperty('TWILIO_TOKEN');
  if (!sid || !tok || (!svc && !from)) return done(false, 'skipped: Twilio not set up for ' + SITE);
  let dest = num, text = String(body);
  if (mode === 'test') { dest = e164(p.getProperty('TEST_PHONE')); text = '[TEST to ' + prettyPhone(num) + '] ' + text; if (!dest) return done(false, 'skipped: no TEST_PHONE'); }
  const form = { To: dest, Body: text };
  if (svc) form.MessagingServiceSid = svc; else form.From = from;
  try {
    const r = UrlFetchApp.fetch(TXT.TWILIO + '/Accounts/' + sid + '/Messages.json', {
      method: 'post', payload: form, muteHttpExceptions: true,
      headers: { Authorization: 'Basic ' + Utilities.base64Encode(sid + ':' + tok) }
    });
    const code = r.getResponseCode(); let j = {}; try { j = JSON.parse(r.getContentText()); } catch (e) {}
    if (code >= 200 && code < 300) return done(true, (mode === 'test' ? 'sent to test phone ' : 'sent ') + (j.sid || ''));
    if (j.code === 21610) { setStopped(num, true); return done(false, 'blocked: they opted out with the carrier'); }
    return done(false, 'failed ' + code + ': ' + (j.message || r.getContentText()).slice(0, 200));
  } catch (err) { return done(false, 'failed: ' + err); }
}

/* One DM reply (Facebook Messenger or Instagram, both through the venue's Page token). */
function dmsPaid() { return String(props().getProperty('DMS') || '').toLowerCase() === 'on'; }
function sendDm(platform, recipientId, text) {
  const mode = textingMode(), tok = props().getProperty('META_PAGE_TOKEN_' + SITE);
  const done = (ok, why) => { logText('out', platform, recipientId, text, why); return { ok, why }; };
  if (!dmsPaid()) return done(false, 'skipped: DM add-on not on their plan');
  if (mode === 'off') return done(false, 'skipped: DMs are off');
  if (mode === 'test') return done(false, 'test mode: not sent');
  if (!tok) return done(false, 'skipped: no Page token for ' + SITE);
  try {
    const r = UrlFetchApp.fetch(TXT.GRAPH + '/me/messages?access_token=' + encodeURIComponent(tok), {
      method: 'post', contentType: 'application/json', muteHttpExceptions: true,
      payload: JSON.stringify({ recipient: { id: String(recipientId) }, messaging_type: 'RESPONSE', message: { text: String(text).slice(0, 1000) } })
    });
    const code = r.getResponseCode();
    return code >= 200 && code < 300 ? done(true, 'sent') : done(false, 'failed ' + code + ': ' + r.getContentText().slice(0, 200));
  } catch (err) { return done(false, 'failed: ' + err); }
}

/* ---------- the words (kept short: one text segment where possible) ---------- */
function dateLink() { return formLink() || (CLIENT ? '' : siteRoot()) || ''; }
/* Builds a text from parts, leaving out the optional ones (marked with ?) that would push it past one 160-character segment. */
function fitText(parts) {
  let out = parts.filter(x => x && x[0] !== '?').join(' ');
  parts.forEach((x, i) => {
    if (!x || x[0] !== '?') return;
    const tryParts = parts.map((y, j) => j === i ? y.slice(1) : y).filter(y => y && (y[0] !== '?'));
    const t = tryParts.join(' ');
    if (t.length <= 160) { parts[i] = x.slice(1); out = t; }
  });
  return out.replace(/\s+/g, ' ').trim();
}
const STOP_LINE = 'Reply STOP to opt out.';
const SMS_WORDS = {
  remind24: (l, t) => fitText([VENUE.name + ': your tour is ' + (typeof dayWord === 'function' ? dayWord(t) : 'tomorrow') + ' at ' + fmtClock(t) + '.', '?' + VENUE.address + '.', '?To move it, use the link in our email.', STOP_LINE]),
  remind2: (l, t) => fitText([VENUE.name + ': see you at ' + fmtClock(t) + ' today!', '?' + (VENUE.directions || ''), STOP_LINE]),
  missed: () => fitText([VENUE.name + ' here, sorry we missed your call! We\'ll call you back, or reply here with your email.', STOP_LINE]), // no link or sales line: they haven't opted in
  missedOk: () => fitText([VENUE.name + ' here, sorry we missed your call!', 'Check your date and book a tour: ' + dateLink(), '?We will call you back too.', STOP_LINE]), // only for a caller who ticked "text me" on our form
  emailed: email => fitText(['Thanks! ' + VENUE.name + ' just emailed ' + email + '.', VENUE.owner + ' answers by email, or call ' + VENUE.phone + '.', STOP_LINE]),
  pointer: () => fitText(['Thanks! This number only sends reminders.', VENUE.owner + ' answers by email, or call ' + VENUE.phone + '.', STOP_LINE]),
  dm: () => `Hi, thanks for reaching out to ${VENUE.name}! Send us your email here and ${VENUE.owner} will email you dates, pricing and tour times.`
};

/* ---------- 1. tour reminders (called from tick in Code.gs, right after the email reminder) ---------- */
function smsTourReminder(row, which) {
  const l = row.lead; if (!smsAllowed(l)) return null;
  const t = Number(l.tourAt), now = Date.now();
  if (textingMode() !== 'off' && quietNow(now)) { // an early or late tour: the text waits for 8 AM (built fresh then), unless the tour is over by then
    const at = nextTextWindow(now);
    if (at >= t - 30 * 60000) { logText('out', 'sms', e164(l.phone), '(tour reminder)', 'skipped: quiet hours until the tour', l.id); return { ok: false, why: 'quiet hours' }; }
    queueText(l.phone, '', at, l.id, { remind: which, tour: t });
    logText('out', 'sms', e164(l.phone), '(tour reminder waits for ' + TXT.QUIET_START + ' AM)', 'queued', l.id);
    return { ok: true, why: 'queued' };
  }
  return sendText(l.phone, SMS_WORDS[which === '24' ? 'remind24' : 'remind2'](l, t), { leadId: l.id });
}
function smsAllowed(l) { return /^yes/i.test(String(l.smsOk || '')) && !!e164(l.phone); }

/* ---------- 2. incoming from the relay ---------- */
function relayIn(d) {
  const secret = props().getProperty('RELAY_SECRET');
  if (!secret) return { ok: false, error: 'relay not set up' };
  const body = JSON.stringify(d.data || {});
  const want = Utilities.base64EncodeWebSafe(Utilities.computeHmacSha256Signature(String(d.ts) + '.' + d.kind + '.' + d.site + '.' + body, secret));
  if (!d.sig || d.sig !== want) return { ok: false, error: 'bad signature' };
  if (Math.abs(Date.now() - Number(d.ts)) > 10 * 60000) return { ok: false, error: 'too old' };
  const x = d.data || {}, cache = CacheService.getScriptCache(), once = 'relay:' + String(x.nonce || d.sig).slice(0, 120);
  if (cache.get(once)) return { ok: true, duplicate: true }; // a replayed copy (or the relay sending twice): handled once
  cache.put(once, '1', 600);
  useVenue(d.site);
  if (d.kind === 'missed') return missedCall(x);
  if (d.kind === 'voicemail') return voicemail(x);
  if (d.kind === 'sms') return incomingText(x);
  if (d.kind === 'dm') return incomingDm(x);
  if (d.kind === 'metaconnect') return metaConnected(x);
  return { ok: false, error: 'unknown kind' };
}

function leadByPhone(num) {
  const n = e164(num); if (!n) return null;
  const r = rows().filter(x => siteOf(x.lead) === SITE && e164(x.lead.phone) === n);
  return r.length ? r[r.length - 1] : null;
}
function seenKey(kind, who) { return 'TX_' + kind + '_' + SITE + '_' + String(who).replace(/[^\w+]/g, ''); }
function recently(kind, who, hours) { const t = Number(props().getProperty(seenKey(kind, who)) || 0); return t && Date.now() - t < hours * H; }
function markSeen(kind, who) { props().setProperty(seenKey(kind, who), String(Date.now())); }

/* A call the venue didn't pick up (their line forwards unanswered calls to the Twilio number). */
function missedCall(x) {
  const num = e164(x.from), row = leadByPhone(num), l = row && row.lead;
  const who = l ? l.name + ' (' + prettyPhone(num) + ')' : prettyPhone(num) || 'A hidden number';
  logText('in', 'call', num || 'hidden', 'Missed call', 'received', l && l.id);
  let note = 'We could not text them back (no number shown).';
  if (num) {
    if (recently('missed', num, TXT.MISSED_EVERY_HOURS)) note = 'We already texted them today, so no second text.';
    else if (isStopped(num)) note = 'They opted out of texts, so we did not text them.';
    else {
      const ok = !!(l && smsAllowed(l)), words = ok ? SMS_WORDS.missedOk() : SMS_WORDS.missed(), what = ok ? 'your link to check a date and book a tour' : 'a short "sorry we missed you, we\'ll call back" (they can reply with their email)';
      if (quietNow(Date.now())) { queueText(num, words, nextTextWindow(Date.now()), l && l.id); markSeen('missed', num); note = 'It was after hours, so the text (' + what + ') goes out at ' + TXT.QUIET_START + ' AM.'; }
      else { const r = sendText(num, words, { leadId: l && l.id }); markSeen('missed', num); note = r.ok ? 'We texted them ' + what + '.' : 'The text was not sent (' + r.why + ').'; }
    }
  }
  alertOwner('Missed call: ' + who, `${who} called and nobody picked up. ${note} Call them back when you can.`, null,
    { badge: 'Missed call', title: 'Missed call from ' + who, body: `Nobody picked up. ${note} Call them back when you can.`,
      facts: l ? leadFacts(l) : [['Phone', prettyPhone(num)]], buttons: num ? [{ label: 'Call ' + prettyPhone(num), url: 'tel:' + num, primary: true }] : [] });
  return { ok: true, note };
}

function voicemail(x) {
  const num = e164(x.from), row = leadByPhone(num), l = row && row.lead, who = l ? l.name : prettyPhone(num) || 'A caller';
  logText('in', 'voicemail', num, x.url || '', 'received', l && l.id);
  alertOwner('Voicemail: ' + who, `${who} left a ${x.seconds || ''} second voicemail. Listen: ${x.url}`, null,
    { badge: 'Voicemail', title: who + ' left a voicemail', body: 'Tap to listen, then call them back.', facts: l ? leadFacts(l) : [['Phone', prettyPhone(num)]],
      buttons: [{ label: 'Listen', url: x.url, primary: true }].concat(num ? [{ label: 'Call back', url: 'tel:' + num }] : []) });
  return { ok: true };
}

/* A text sent to the venue's texting number. Twilio itself answers STOP / HELP / START. */
function incomingText(x) {
  const num = e164(x.from), text = String(x.body || '').trim(), row = leadByPhone(num), l = row && row.lead;
  const kw = String(x.optOutType || '').toUpperCase() || (/^\s*(stop|stopall|unsubscribe|cancel|end|quit|revoke|opt ?out)\s*$/i.test(text) ? 'STOP' : /^\s*(start|unstop|yes)\s*$/i.test(text) ? 'START' : '');
  logText('in', 'sms', num, text, kw || 'received', l && l.id);
  if (kw === 'STOP') { setStopped(num, true); if (row) update(row, { smsOk: 'no (replied STOP ' + iso(new Date()) + ')' }); return { ok: true, stop: true }; }
  if (kw === 'START') { setStopped(num, false); return { ok: true, start: true }; }
  if (kw === 'HELP') return { ok: true };
  const who = l ? l.name : prettyPhone(num);
  const email = (text.match(/[^\s<>"',;:]+@[^\s<>"',;:]+\.[a-z]{2,}/i) || [])[0];
  if (email && !l) { // they answered our missed-call text with their email: a normal lead, answered by email (texts stay reminders only)
    const r = submitInquiry({ site: SITE, name: nameFromEmail(email), email, phone: num, message: text }, { source: 'Text' });
    if (r && r.ok && !recently('pointer', num, TXT.POINTER_EVERY_DAYS * 24)) { sendText(num, SMS_WORDS.emailed(String(email).toLowerCase()), { leadId: r.id }); markSeen('pointer', num); }
    return { ok: true, lead: (r && r.id) || '' };
  }
  if (!recently('pointer', num, TXT.POINTER_EVERY_DAYS * 24)) { sendText(num, SMS_WORDS.pointer(), { leadId: l && l.id }); markSeen('pointer', num); }
  alertOwner('Text from ' + who, `${who} texted: "${text}"\n\nTexts are reminders only, so we pointed them to email. Answer them yourself if it needs you.`, null,
    { badge: 'Text', title: who + ' texted your reminder number', body: 'Texts are reminders only, so we told them you answer by email. Reply yourself if it needs you.',
      quote: { who: who + ' wrote', text }, facts: l ? leadFacts(l) : [['Phone', prettyPhone(num)]],
      buttons: (l && l.threadId ? gmailButtons('thread', l.threadId) : []).concat(num ? [{ label: 'Call ' + prettyPhone(num), url: 'tel:' + num }] : []) });
  return { ok: true };
}

/* A name from an email address (jess.smith@... -> Jess Smith), for a lead that only gave us their email. */
function nameFromEmail(e) {
  const w = String(e || '').split('@')[0].replace(/\d+/g, ' ').split(/[._+-]+/).map(x => x.trim()).filter(x => /^[a-z]{2,}$/i.test(x)).slice(0, 2);
  return w.length ? w.map(x => x.charAt(0).toUpperCase() + x.slice(1).toLowerCase()).join(' ') : 'there';
}
/* A DM on the venue's Instagram or Facebook Page.
 * x = { platform:'instagram'|'facebook', sender, name?, handle?, text, echo?, recipient? } */
function incomingDm(x) {
  const plat = x.platform === 'facebook' ? 'facebook' : 'instagram', label = plat === 'facebook' ? 'Facebook' : 'Instagram';
  const sender = String(x.sender || ''), text = String(x.text || '').trim();
  if (!sender) return { ok: false, error: 'no sender' };
  if (!dmsPaid()) { logText('in', plat, sender, text, 'ignored: DM add-on not on their plan'); return { ok: true, ignored: 'not on plan' }; } // paid add-on only
  if (x.echo) { // the owner (or another tool) wrote to this person: we step back for good
    if (!x.ours) props().setProperty(seenKey('dmOwner', x.recipient || ''), String(Date.now()));
    return { ok: true, echo: true };
  }
  logText('in', plat, sender, text, 'received');
  const who = x.name || (x.handle ? '@' + x.handle : label + ' user');
  if (props().getProperty(seenKey('dmOwner', sender))) return { ok: true, owner: true }; // owner has this one
  const email = (text.match(/[^\s<>"',;:]+@[^\s<>"',;:]+\.[a-z]{2,}/i) || [])[0];
  if (email) { // they gave an email: they become a normal lead and get the full email reply
    const r = submitInquiry({ site: SITE, name: x.name || first(who.replace(/^@/, '')), email, message: text }, { source: label + ' DM' });
    if (r.ok) sendDm(plat, sender, `Thank you! We just emailed ${email} with everything. Check your inbox (and spam, just in case).`);
    markSeen('dm', sender);
    return { ok: true, lead: r.id || '' };
  }
  const isNew = !recently('dm', sender, TXT.DM_FORGET_DAYS * 24), inquiry = LOOKS_LIKE_INQUIRY.test(text) || /price|pricing|cost|date|book|how much|info/i.test(text);
  let note;
  if (isNew && inquiry) { const r = sendDm(plat, sender, SMS_WORDS.dm()); note = r.ok ? 'We thanked them and asked for their email, so the full reply can go by email.' : 'We did not reply (' + r.why + ').'; }
  else if (!isNew) note = 'We already answered them once, so this one is yours.';
  else note = 'It did not look like an event inquiry, so we left it for you.';
  markSeen('dm', sender);
  alertOwner(label + ' DM from ' + who, `${who} wrote on ${label}: "${text}"\n\n${note}`, null,
    { badge: label + ' DM', title: who + ' messaged you on ' + label, body: note + ' Answer in the ' + label + ' app and we step back.',
      quote: { who: who + ' wrote', text } });
  return { ok: true, note };
}

/* ---------- 3. queued texts (missed calls after hours) ---------- */
function queueText(to, body, atMs, leadId, extra) {
  const q = JSON.parse(props().getProperty('SMS_QUEUE') || '[]');
  q.push(Object.assign({ to: e164(to), body, at: atMs, site: SITE, leadId: leadId || '' }, extra || {}));
  props().setProperty('SMS_QUEUE', JSON.stringify(q.slice(-200)));
}
/* Called from tick in Code.gs. */
function textingTick() {
  const q = JSON.parse(props().getProperty('SMS_QUEUE') || '[]'); if (!q.length) return;
  const now = Date.now(), keep = [];
  q.forEach(m => {
    if (m.at > now) { keep.push(m); return; }
    useVenue(m.site);
    if (quietNow(now)) { keep.push(m); return; }
    if (m.remind) { // a tour reminder that waited for morning: only if that tour is still on, at that time, and not about to start
      const row = typeof findLead === 'function' ? findLead(m.leadId) : null, l = row && row.lead;
      if (!l || l.status !== 'Tour booked' || Number(l.tourAt) !== Number(m.tour) || Number(m.tour) - now < 30 * 60000 || !smsAllowed(l)) return;
      sendText(l.phone, SMS_WORDS[m.remind === '24' ? 'remind24' : 'remind2'](l, Number(m.tour)), { leadId: l.id });
      return;
    }
    sendText(m.to, m.body, { leadId: m.leadId });
  });
  props().setProperty('SMS_QUEUE', JSON.stringify(keep));
}

/* ---------- 6. the owner connects Instagram + Facebook themselves (built Dec 16; works once Staygent's Meta app is approved) ----------
 * metaConnectLink() makes a private link to connect.html (signed, 14 days). The owner signs in with Facebook and picks their Page;
 * the relay checks the link, gets a Page key that does not expire, subscribes the Page to our webhook, and hands it here. */
const CONNECT_PAGE = 'connect.html';
function connectSig(site, exp) {
  return Utilities.base64EncodeWebSafe(Utilities.computeHmacSha256Signature('connect.' + site + '.' + exp, String(props().getProperty('RELAY_SECRET') || '')));
}
function metaConnectLink() {
  if (!dmsPaid()) { Logger.log('Instagram/Facebook DMs are a paid add-on: set the DMS script property to on once they buy it.'); return ''; }
  if (!props().getProperty('RELAY_SECRET')) { Logger.log('Set the RELAY_SECRET script property first (same value as the relay).'); return ''; }
  const root = siteRoot(); if (!root) { Logger.log('No site address (SETTINGS.SITE_URL): the connect page lives there.'); return ''; }
  const exp = Date.now() + 14 * 24 * H;
  const u = withE(root + CONNECT_PAGE + '?site=' + encodeURIComponent(SITE) + '&x=' + exp + '&k=' + encodeURIComponent(connectSig(SITE, exp)));
  Logger.log('Send this to ' + (VENUE.owner || 'the owner') + ' (private, works for 14 days): ' + u);
  return u;
}
function metaConnected(x) {
  const id = v => /^\d{5,25}$/.test(String(v || '')) ? String(v) : '';
  const page = id(x.pageId), ig = id(x.igId), tok = String(x.token || '');
  if (!page || !/^[\w-]{20,600}$/.test(tok)) return { ok: false, error: 'bad connect data' };
  const p = props();
  p.setProperty('META_PAGE_TOKEN_' + SITE, tok); p.setProperty('META_PAGE_ID_' + SITE, page);
  if (ig) p.setProperty('META_IG_ID_' + SITE, ig); else p.deleteProperty('META_IG_ID_' + SITE);
  const what = [x.pageName ? 'Facebook Page "' + clean(x.pageName, 80) + '"' : 'Facebook Page ' + page, ig ? 'Instagram @' + clean(x.igName || ig, 60) : 'no Instagram linked to that Page'];
  logText('in', 'meta', page, 'Connected: ' + what.join(', '), 'connected');
  agencyAlert('Instagram and Facebook connected', 'The owner connected ' + what.join(' and ') + '.\n\nDMs are answered only when TEXTING is test or on (now: ' + textingMode() + ').' + (ig ? '' : '\nTo answer Instagram too, they link their Instagram to that Page in Instagram settings, then connect again.'));
  return { ok: true, page, ig };
}
