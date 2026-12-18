/* ======================= STAYGENT CRM (the venue's lead inbox on staygent.ai) =======================
 * When the four Script Properties below are set, this copy keeps its leads in the Staygent database instead of the
 * "Leads" tab of the Google Sheet, copies every email of each couple into it, and runs what the owner asks for in the
 * CRM (reply, new email, move or cancel a tour, pause or hand back to the assistant).
 *   CRM_URL   https://<project>.supabase.co
 *   CRM_PK    the project's publishable key (public)
 *   CRM_VENUE this venue's id in the database
 *   CRM_KEY   this venue's private robot key (only its hash is in the database)
 * Nothing set = the sheet works exactly as before.
 * The robot only talks to the database through one function (rpc robot), checked against its key.
 */
const CRM_SITE = 'https://staygent.ai/crm';
function crmOn() { const p = props(); return !!(p.getProperty('CRM_URL') && p.getProperty('CRM_PK') && p.getProperty('CRM_VENUE') && p.getProperty('CRM_KEY')); }
function crmCall(op, arg) {
  const p = props(), url = String(p.getProperty('CRM_URL')).replace(/\/+$/, '') + '/rest/v1/rpc/robot';
  const o = { method: 'post', contentType: 'application/json', muteHttpExceptions: true, headers: { apikey: p.getProperty('CRM_PK') },
    payload: JSON.stringify({ v: p.getProperty('CRM_VENUE'), k: p.getProperty('CRM_KEY'), op, arg: arg === undefined ? {} : arg }) };
  let r = null, err = null;
  for (let i = 0; i < 3; i++) {
    try { r = UrlFetchApp.fetch(url, o); err = null; } catch (e) { err = e; r = null; }
    const c = r ? r.getResponseCode() : 0;
    if (r && c < 500 && c !== 429) break;
    if (i < 2) Utilities.sleep(500 * (i + 1));
  }
  if (!r) throw new Error('Staygent CRM not reachable (' + op + '): ' + err);
  const code = r.getResponseCode(), text = r.getContentText();
  if (code >= 300) throw new Error('Staygent CRM ' + op + ' failed (' + code + '): ' + String(text).slice(0, 300));
  return text ? JSON.parse(text) : null;
}
/* A lead as the rest of the code expects it (same shapes as a sheet row gives). */
function crmLead(x) {
  const d = (x && x.data) || {}, lead = {};
  COLS.forEach(c => { const v = d[c]; lead[c] = v === undefined || v === null ? '' : v; });
  lead.id = String(x.id);
  lead.date = dayStr(lead.date); lead.status = canonStatus(lead.status);
  lead.outcome = String(lead.outcome || '').trim().toLowerCase() === 'booked' ? 'booked' : lead.outcome;
  return lead;
}
function crmRows() { return (crmCall('leads') || []).map((x, i) => ({ r: i + 2, lead: crmLead(x) })); }
function crmFind(id) { const x = crmCall('lead', { id: String(id) }); return x && x.id ? { r: 0, lead: crmLead(x) } : null; }
function crmPut(id, patch) {
  const data = {}; Object.keys(patch).forEach(k => { const v = patch[k]; data[k] = v instanceof Date ? v.toISOString() : v === undefined ? '' : v; });
  crmCall('put', [{ id: String(id), data }]);
  crmTouch(id);
}

/* ---------- Emails into the CRM ---------- */
let CRM_TOUCHED = {};
function crmTouch(id) { if (id) CRM_TOUCHED[String(id)] = 1; }
const CRM_MAX_HTML = 150000, CRM_MAX_TEXT = 20000;
function crmMsg(l, m, tid) {
  let from = '', to = '', html = '', text = '';
  try { from = String(m.getFrom() || ''); } catch (e) { }
  try { to = String(m.getTo() || ''); } catch (e) { }
  try { text = String(m.getPlainBody() || ''); } catch (e) { }
  try { html = typeof m.getBody === 'function' ? String(m.getBody() || '') : ''; } catch (e) { }
  const mine = ours(m), owner = byOwner(from), out = mine || owner;
  let by = mine ? 'robot' : owner ? 'owner' : 'couple';
  try { if (mine && /crm/i.test(String(m.getHeader('X-Staygent-By') || ''))) by = 'crm'; } catch (e) { }
  return { id: String(m.getId()), lead_id: String(l.id), thread_id: String(tid), dir: out ? 'out' : 'in', by,
    from_addr: from.slice(0, 300), to_addr: to.slice(0, 600), subject: String(m.getSubject() || '').slice(0, 300),
    body: stripQuote(text).slice(0, CRM_MAX_TEXT), html: html.length > CRM_MAX_HTML ? '' : html, at: m.getDate().getTime() };
}
/* Copies the couple's emails (every thread we know for them) into the CRM. Threads that haven't changed are skipped. */
function crmSyncLead(l, force) {
  if (!l || !l.id) return 0;
  const c = CacheService.getScriptCache(); let out = [];
  leadThreads(l).forEach(t => {
    let th = null; try { th = GmailApp.getThreadById(t.tid); } catch (e) { th = null; }
    if (!th) return;
    const msgs = th.getMessages().filter(m => { try { return !m.isDraft(); } catch (e) { return true; } });
    if (!msgs.length) return;
    const sig = msgs.length + ':' + msgs[msgs.length - 1].getId(), key = 'crmth:' + t.tid;
    if (!force && c.get(key) === sig) return;
    out = out.concat(msgs.filter(m => !isBounce(m)).map(m => crmMsg(l, m, t.tid)));
    try { c.put(key, sig, 21600); } catch (e) { Logger.log(e); }
  });
  for (let i = 0; i < out.length; i += 25) crmCall('msgs', out.slice(i, i + 25));
  return out.length;
}
/* End of a run or a web request: the leads that changed get their emails copied. */
function crmFlush() {
  if (!crmOn()) { CRM_TOUCHED = {}; return; }
  const ids = Object.keys(CRM_TOUCHED); CRM_TOUCHED = {};
  ids.forEach(id => { try { const row = crmFind(id); if (row) crmSyncLead(row.lead); } catch (err) { logErr('CRM email copy', err, id); } });
}

/* ---------- What the owner asked for in the CRM ---------- */
function crmPing() { if (!crmOn()) return { ok: false, error: 'CRM is not switched on for this venue' }; const n = crmJobs(); crmFlush(); return { ok: true, jobs: n }; }
function crmJobs() {
  if (!crmOn()) return 0;
  let jobs = [];
  try { jobs = crmCall('claim') || []; } catch (err) { logErr('CRM jobs', err); return 0; }
  jobs.forEach(j => {
    let result = null;
    try { result = crmJob(j) || {}; crmCall('done', { id: j.id, ok: true, result }); }
    catch (err) {
      logErr('CRM ' + j.kind, err, j.lead_id);
      const msg = String((err && err.message) || err).replace(/^Error: /, '').slice(0, 300);
      try { crmCall('done', { id: j.id, ok: false, error: sendPaused(err) ? 'Gmail limit reached for now. Try again in an hour.' : msg }); } catch (e) { Logger.log(e); }
    }
  });
  return jobs.length;
}
function crmHtml(body) { return '<div style="font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:1.55;color:#222;white-space:pre-wrap">' + esc(body).replace(/\n/g, '<br>') + '</div>'; }
function crmJob(j) {
  const P = j.payload || {};
  if (j.kind === 'login_link') return crmLoginLink(P);
  if (j.kind === 'new_email' && !j.lead_id) return crmNewContact(P);
  const row = findLead(j.lead_id); if (!row) throw new Error('Lead not found');
  useVenue(siteOf(row.lead)); const l = row.lead;
  if (j.kind === 'email' || j.kind === 'new_email') {
    const body = String(P.body || '').replace(/\r/g, '').trim().slice(0, CRM_MAX_TEXT);
    if (!body) throw new Error('The email is empty');
    if (!l.email) throw new Error('This couple has no email address');
    const fresh = j.kind === 'new_email' || !l.threadId, subj0 = clean(P.subject, 200) || String(l.subject || ('Your date at ' + VENUE.name));
    const subject = fresh ? subj0 : 'Re: ' + String(l.subject || subj0).replace(/^re:\s*/i, '');
    const r = sendMail(toList(l), subject, body, crmHtml(body), fresh ? null : { threadId: String(l.threadId), msgId: String(l.msgId) }, false, { 'X-Staygent-By': 'crm' });
    const patch = { lastSent: Date.now(), lastNote: 'You emailed them from Staygent', needsAt: '' };
    if (!l.threadId && r.threadId) Object.assign(patch, { threadId: r.threadId, msgId: r.msgId, subject: subj0 });
    else if (fresh && r.threadId) { let o = {}; try { o = JSON.parse(String(l.threads || '{}')) || {}; } catch (e) { o = {}; } o[r.threadId] = ''; patch.threads = JSON.stringify(o); }
    if (P.pause !== false && !isPaused(l)) { patch.paused = 'owner'; patch.lastNote = 'You emailed them from Staygent, assistant paused for them'; }
    update(row, patch); stopNudges(row); dropDrafts(l.id, 'owner wrote');
    crmSyncLead(Object.assign({}, l, patch), true);
    return { sent: true, thread: r.threadId || '', msg: r.id || '' };
  }
  if (j.kind === 'tour_move') {
    const ms = Number(P.ms); if (!(ms > Date.now())) throw new Error('Pick a time in the future');
    const out = bookTourLocked(l.id, ms);
    if (out.kind !== 'ok') throw new Error(out.msg ? out.title + '. ' + out.msg : out.title);
    return { title: out.title, ms };
  }
  if (j.kind === 'tour_cancel') {
    if (!Number(l.tourAt)) throw new Error('There is no tour to cancel');
    const when = Number(l.tourAt);
    try { const ev = liveEvent(CalendarApp.getDefaultCalendar(), l.eventId); if (ev) ev.deleteEvent(); } catch (err) { Logger.log(err); }
    props().deleteProperty('MV_' + l.id); dropDrafts(l.id, 'tour cancelled');
    update(row, { status: 'Inquiry', tourAt: '', eventId: '', remind24: '', remind2: '', followups: SETTINGS.FOLLOWUP_DAYS.length, lastNote: 'You cancelled the tour in Staygent' });
    if (P.tell !== false && when > Date.now() && l.email) threadSend(row, String(P.note || '').trim() || `I need to cancel your tour on ${fmtTime(when)}, and I'm so sorry for the change. Just reply here and we'll find a new time that works for you.`,
      { pre: 'Your tour on ' + fmtTime(when) + ' is cancelled', noDraft: true, badge: 'Tour cancelled', title: 'Your tour is cancelled' });
    return { cancelled: true };
  }
  if (j.kind === 'pause') { update(row, { paused: 'owner', needsAt: '', lastNote: 'Paused in Staygent: you have this couple' }); stopNudges(row); return { paused: true }; }
  if (j.kind === 'resume') { update(row, { paused: '', needsAt: '', lastNote: 'Assistant back on (from Staygent)' }); return { paused: false }; }
  throw new Error('Unknown request ' + j.kind);
}
/* A new email to someone who isn't a lead yet: they become one (the owner has them, so the assistant stays quiet). */
function crmNewContact(P) {
  const email = clean(P.to, 120).toLowerCase(), body = String(P.body || '').replace(/\r/g, '').trim().slice(0, CRM_MAX_TEXT), subject = clean(P.subject, 200);
  if (!/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(email)) throw new Error('That email address doesn\'t look right');
  if (!body || !subject) throw new Error('Add a subject and a message');
  useVenue('');
  const now = Date.now(), id = 'L' + now.toString(36) + Math.floor(Math.random() * 1296).toString(36);
  const r = sendMail(email, subject, body, crmHtml(body), null, false, { 'X-Staygent-By': 'crm' });
  appendLead({ id, created: new Date(now), name: clean(P.name, 80) || email.split('@')[0], email, phone: clean(P.phone, 40), status: 'Inquiry', followups: SETTINGS.FOLLOWUP_DAYS.length,
    source: 'Staygent', paused: 'owner', threadId: r.threadId || '', msgId: r.msgId || '', subject, lastSent: now, lastNote: 'You emailed them from Staygent', site: SITE === 'willow' ? '' : SITE });
  const row = findLead(id); if (row) crmSyncLead(row.lead, true);
  return { sent: true, lead: id };
}

/* ---------- Venue look for the CRM (name, colors, logo) once a day ---------- */
function crmBrand(force) {
  if (!crmOn()) return;
  const P = props(), day = iso(new Date());
  if (!force && P.getProperty('CRM_BRAND_DAY') === day) return;
  const L = publicLook(''), pr = loadPrefs(), biz = pr.biz || {}, look = pr.look || {};
  const url = String(execUrl() || ''); // editor runs give the private /dev link: never store that
  crmCall('brand', { name: VENUE.name, engine_url: /\/exec$/.test(url) ? url : undefined, tz: Session.getScriptTimeZone(),
    brand: { main: L.main, accent: L.accent, font: L.font, shape: L.shape, tagline: VENUE.tagline || '', phone: VENUE.phone || '', address: VENUE.address || '',
      website: formLink() || biz.website || '', logo: look.logo || look.logoUrl || '', hero: VENUE.heroUrl || '', owner: VENUE.owner || '', human: VENUE.human || '' } });
  P.setProperty('CRM_BRAND_DAY', day);
}

/* ---------- Switching on: copy the sheet's leads and their emails into the CRM (run once from the editor, safe to run again) ---------- */
function crmImport() {
  if (!crmOn()) { Logger.log('Set CRM_URL, CRM_PK, CRM_VENUE and CRM_KEY in Script Properties first.'); return; }
  const v = sheet().getDataRange().getValues(), idx = leadIdx(leadHdr(null, v[0] || [])), list = [];
  for (let i = 1; i < v.length; i++) { const l = leadOf(v[i], idx); if (l.id) list.push(l); }
  for (let i = 0; i < list.length; i += 50) crmCall('put', list.slice(i, i + 50).map(l => { const d = {}; COLS.forEach(c => { d[c] = l[c] instanceof Date ? l[c].toISOString() : l[c]; }); return { id: l.id, data: d }; }));
  let n = 0; list.forEach(l => { try { n += crmSyncLead(l, true); } catch (err) { Logger.log('Emails of ' + l.id + ': ' + err); } });
  crmBrand(true);
  Logger.log('Copied ' + list.length + ' leads and ' + n + ' emails into Staygent. The Leads tab is no longer used; you can keep it as a backup.');
}
/* ---------- Sign-in links for the CRM: made by Staygent, emailed from the venue's own address ---------- */
function crmLoginLink(P) {
  const to = clean(P.to, 120).toLowerCase(), link = String(P.link || '');
  if (!/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(to) || !/^https:\/\/[\w.-]+\.supabase\.co\/auth\/v1\/verify\?/.test(link)) throw new Error('Bad sign-in request');
  useVenue('');
  const subject = P.welcome ? 'Your leads are ready: ' + VENUE.name : 'Sign in to your leads: ' + VENUE.name;
  const text = (P.welcome ? 'Every couple who writes to ' + VENUE.name + ' now lands in one place, and you can answer them right there.\n\n' : '') +
    'Tap to sign in (the link works once, for one hour):\n' + link + '\n\nDidn\'t ask for this? Ignore it. Nobody can sign in without this email.';
  const html = rvMail({ design: 'replyvow', venue: mailVenue(), kind: 'owner', pre: 'Tap to sign in. The link works once, for one hour.', badge: P.welcome ? 'Welcome' : 'Sign in', tone: 'info', title: P.welcome ? 'Your leads are ready' : 'Sign in to your leads',
    body: (P.welcome ? 'Every couple who writes to ' + VENUE.name + ' now lands in one place, and you can answer them right there. ' : '') + 'The button works once, for one hour. Didn\'t ask for this? Ignore it.',
    buttons: [{ label: 'Open my leads', url: link, primary: true }] });
  sendMail(to, subject, text, html, null, false, { 'X-Staygent-By': 'login' });
  return { sent: true };
}
/* Run from the editor: gives an owner (or Staygent) access to this venue's leads and emails them a first sign-in link. */
function crmInvite(email) {
  email = String(email || props().getProperty('CRM_INVITE') || '').trim();
  if (!email) { Logger.log('Put the owner\'s email in Script Property CRM_INVITE, then run crmInvite again.'); return; }
  const p = props(), r = UrlFetchApp.fetch(String(p.getProperty('CRM_URL')).replace(/\/+$/, '') + '/functions/v1/crm-auth', { method: 'post', contentType: 'application/json', muteHttpExceptions: true,
    headers: { apikey: p.getProperty('CRM_PK') }, payload: JSON.stringify({ op: 'invite', venue: p.getProperty('CRM_VENUE'), key: p.getProperty('CRM_KEY'), email, back: CRM_SITE }) });
  Logger.log(r.getResponseCode() + ' ' + r.getContentText());
  Utilities.sleep(3000); crmJobs();
}
/* Run from the editor to connect this copy: put the venue's id (from Staygent) in Script Property CRM_VENUE first.
   The robot makes its own private key here; only its fingerprint (logged below) goes to Staygent, so the key never leaves this account. */
const CRM_DEFAULT_URL = 'https://kzlpgnbwzmjieavpxtti.supabase.co', CRM_DEFAULT_PK = 'sb_publishable_t21QwrokffEurjLb2GDPHQ_kpziSokk';
function crmConnect() {
  const p = props();
  if (!p.getProperty('CRM_VENUE')) { Logger.log('Put the venue id from Staygent in Script Property CRM_VENUE first.'); return; }
  if (!p.getProperty('CRM_URL')) p.setProperty('CRM_URL', CRM_DEFAULT_URL);
  if (!p.getProperty('CRM_PK')) p.setProperty('CRM_PK', CRM_DEFAULT_PK);
  if (!p.getProperty('CRM_KEY')) p.setProperty('CRM_KEY', Utilities.getUuid().replace(/-/g, '') + Utilities.getUuid().replace(/-/g, ''));
  const hex = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, p.getProperty('CRM_KEY'), Utilities.Charset.UTF_8).map(b => ('0' + ((b + 256) % 256).toString(16)).slice(-2)).join('');
  Logger.log('Key fingerprint for Staygent: ' + hex);
  try { crmCall('lead', { id: '' }); Logger.log('Connected: Staygent knows this key. Next run crmImport.'); } catch (err) { Logger.log('Not connected yet: give Staygent the fingerprint above. (' + err + ')'); }
}
function crmLink(id) { return CRM_SITE + (id ? '#lead=' + encodeURIComponent(id) : ''); }
