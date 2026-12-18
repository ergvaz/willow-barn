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
  if (j.kind === 'ask') { const t = clean(P.text, 2000); if (!t) throw new Error('The message is empty'); useVenue(''); if (!agencyAlert('request from the owner (' + clean(P.topic || 'other', 40) + ')', t + '\n\nFrom: ' + clean(P.from || '', 120) + '\nSent from their leads page.')) throw new Error('Staygent could not be reached. Try again in a minute.'); return { sent: true }; }
  if (/^(wedding|wed_add)$/.test(j.kind)) { const out = j.kind === 'wed_add' ? crmWedAdd(P) : crmWedding(P); try { crmInfo(true); } catch (e) { Logger.log(e); } return out; }
  if (/^cal_(add|edit|del)$/.test(j.kind)) { const out = crmCal(j.kind, P); try { crmInfo(true); } catch (e) { Logger.log(e); } return out; }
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
/* ---------- Booked weddings, edited by the owner in the portal (the Booked tab and the Details tab of the venue's sheet) ---------- */
const CRM_DET = ['headcount', 'ceremony', 'caterer', 'planner', 'photographer', 'music', 'otherVendors', 'timeline', 'requests'];
function crmDay(v) { const d = String(v || '').trim(); if (!/^\d{4}-\d{2}-\d{2}$/.test(d) || isNaN(parse(d).getTime())) throw new Error('Pick the wedding date'); return d; }
/* Any Booked tab row of this venue by its key (also rows with no email, which bkFind skips). */
function crmWedFind(key) {
  const sh = bkTab(), v = sh.getDataRange().getValues();
  for (let i = 1; i < v.length; i++) if (v[i][0] && siteOf({ site: v[i][2] }) === SITE && bkKey(v[i]) === String(key)) return { sh, r: v[i], n: i + 1 };
  return null;
}
/* The owner's own copy of a couple's final details (same row the couple's details form fills, so each sees the other's). */
function crmSaveDet(key, f, d, newKey) {
  const old = savedDetails(key), sh = detailsTab(), row = {};
  DETAILS_TAB.forEach((c, i) => { row[c] = old ? old[c] : ''; });
  let any = false;
  CRM_DET.forEach(k => { if (d[k] === undefined) return; const lim = /timeline|requests/.test(k) ? 2500 : k === 'otherVendors' ? 600 : 160;
    let v = k === 'timeline' || k === 'requests' ? String(d[k] || '').replace(/\r/g, '').trim().slice(0, lim) : clean(d[k], lim);
    if (k === 'headcount') { const n = String(v).replace(/[^\d]/g, ''); v = n ? Math.min(5000, Number(n)) : ''; }
    if (String(v) !== String(row[k] == null ? '' : row[k])) any = true; row[k] = v; });
  if (!old && !CRM_DET.some(k => String(row[k] || ''))) return false; // nothing to keep
  if (!any && !newKey && old) return false;
  Object.assign(row, { updated: new Date(), site: SITE === 'willow' ? '' : SITE, key: String(newKey || key), couple: String(f.r[1] || ''), email: addrOf(f.r[3]), date: dayStr(f.r[0]) });
  const vals = DETAILS_TAB.map(c => row[c] === undefined ? '' : row[c]);
  if (old) sh.getRange(old._row, 1, 1, vals.length).setValues([safeRow(vals)]); else sh.appendRow(safeRow(vals));
  return true;
}
/* payload { key, couple, email, day, paid, paused, details:{headcount, ceremony, caterer, ..., timeline, requests}, cancel } */
function crmWedding(P) {
  useVenue('');
  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    const f = crmWedFind(P.key); if (!f) throw new Error('That wedding isn\'t in the list anymore. Refresh the page.');
    const lead = f.r[9] ? findLead(String(f.r[9])) : null;
    if (P.cancel) {
      f.sh.deleteRows(f.n, 1);
      if (lead) update(lead, { status: 'Lost', outcome: '', lastNote: 'Wedding cancelled in the Staygent portal' });
      return { cancelled: true };
    }
    const cells = f.r.slice(), set = (c, v) => { cells[c] = v; f.sh.getRange(f.n, c + 1).setValue(cellSafe(v)); };
    if (P.day !== undefined && crmDay(P.day) !== dayStr(f.r[0])) set(0, crmDay(P.day));
    if (P.couple !== undefined) { const c = clean(P.couple, 120); if (!c) throw new Error('Add the couple\'s names'); if (c !== String(f.r[1])) set(1, c); }
    if (P.email !== undefined) { const e = clean(P.email, 120).toLowerCase(); if (e && !addrOf(e)) throw new Error('That email address doesn\'t look right'); if (e !== addrOf(f.r[3])) set(3, e); }
    if (P.paid !== undefined && !!P.paid !== bkYes(f.r[bkCol('paid')])) set(bkCol('paid'), P.paid ? new Date() : '');
    if (P.paused !== undefined && !!P.paused !== bkYes(f.r[bkCol('paused')])) set(bkCol('paused'), P.paused ? 'paused' : '');
    const newKey = bkKey(cells), moved = newKey !== bkKey(f.r);
    if (P.details || moved) crmSaveDet(bkKey(f.r), { r: cells }, P.details || {}, moved ? newKey : '');
    if (lead) { // the couple's lead keeps the same date, names and email
      const pt = {}; if (P.day !== undefined) pt.date = crmDay(P.day); if (P.email !== undefined && addrOf(P.email)) pt.email = addrOf(P.email);
      if (P.details && P.details.headcount) pt.guests = String(P.details.headcount).replace(/[^\d]/g, '');
      if (Object.keys(pt).length) update(lead, pt);
    }
    return { saved: true, key: newKey };
  } finally { lock.releaseLock(); }
}
/* A couple who booked outside the assistant (phone, walk-in): payload { couple, email, day, paid, details } */
function crmWedAdd(P) {
  useVenue('');
  const couple = clean(P.couple, 120), email = clean(P.email, 120).toLowerCase(), day = crmDay(P.day);
  if (!couple) throw new Error('Add the couple\'s names');
  if (email && !addrOf(email)) throw new Error('That email address doesn\'t look right');
  const sh = bkTab(), row = [day, couple, SITE === 'willow' ? '' : SITE, email, true, true, '', '', '', ''];
  while (row.length < BK_FIRST + BK_COLS.length) row.push('');
  if (P.paid) row[bkCol('paid')] = new Date();
  sh.appendRow(safeRow(row));
  const key = bkKey(row);
  if (P.details) crmSaveDet(key, { r: row }, P.details, '');
  return { added: true, key };
}

/* ---------- The venue's own calendar, edited in the portal (tours are moved from the couple's page, never here) ---------- */
function crmCalEv(id) {
  const ev = liveEvent(CalendarApp.getDefaultCalendar(), id);
  if (!ev) throw new Error('That calendar item is gone. Refresh the page.');
  if (/^(tour|requested tour)/i.test(ev.getTitle() || '')) throw new Error('Move or cancel tours from the couple\'s page');
  return ev;
}
/* payload { id, title, all, day, end (all-day: last day), s, e (ms), note } */
function crmCal(kind, P) {
  useVenue('');
  if (kind === 'cal_del') { crmCalEv(P.id).deleteEvent(); return { deleted: true }; }
  const title = clean(P.title, 120); if (!title) throw new Error('Give it a name');
  if (/^(tour|requested tour)/i.test(title)) throw new Error('Book tours from the couple\'s page, so they get the confirmation');
  let s, e;
  if (P.all) { s = parse(crmDay(P.day)); e = P.end ? parse(crmDay(P.end)) : s; if (e < s) throw new Error('The last day is before the first day'); s = new Date(s.getFullYear(), s.getMonth(), s.getDate()); e = new Date(e.getFullYear(), e.getMonth(), e.getDate() + 1); }
  else { s = new Date(Number(P.s)); e = new Date(Number(P.e)); if (isNaN(s.getTime()) || isNaN(e.getTime())) throw new Error('Pick a start and end time'); if (e <= s) throw new Error('The end is before the start'); }
  const note = String(P.note || '').replace(/\r/g, '').slice(0, 2000);
  if (kind === 'cal_add') {
    const cal = CalendarApp.getDefaultCalendar(), ev = P.all ? cal.createAllDayEvent(title, s, e, { description: note }) : cal.createEvent(title, s, e, { description: note });
    return { id: ev.getId() };
  }
  const ev = crmCalEv(P.id);
  if (ev.getTitle() !== title) ev.setTitle(title);
  if (P.all) ev.setAllDayDates(s, e); else ev.setTime(s, e);
  if (P.note !== undefined) ev.setDescription(note);
  return { id: ev.getId() };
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

/* ---------- Everything else the venue's page shows: weddings, reviews, calendar, tour times, what the assistant knows ----------
   Sent at most once an hour from tick (crmInfo(true) from the editor sends it now). Read-only for the page. */
const CRM_INFO_EVERY = H;
function crmInfo(force) {
  if (!crmOn()) return;
  const P = props(), now = Date.now();
  if (!force && now - (Number(P.getProperty('CRM_INFO_AT')) || 0) < CRM_INFO_EVERY) return;
  useVenue('');
  const ms = v => v instanceof Date ? v.getTime() : '', txt = (v, n) => clean(v instanceof Date ? v.toISOString() : String(v == null ? '' : v), n || 80);
  const info = { at: now, weddings: [], reviews: [], cal: [], slots: [], tours: {}, about: {}, services: {}, site: {} };
  try { // booked couples and where each stands (welcome, balance, details, headcount, final week, thank-you, review ask)
    const v = bookedTab().getDataRange().getValues();
    for (let i = 1; i < v.length && info.weddings.length < 150; i++) {
      const r = v[i]; if (!r[0] || !r[1] || (r[2] && String(r[2]) !== SITE)) continue;
      const day = bkDay(r[0]); if (!day || isNaN(day.getTime())) continue;
      const K = bkDates(day), key = bkKey(r), steps = {};
      ['welcome'].concat(BK_STEPS).forEach(st => { const c = r[bkCol(st)]; steps[st] = { at: st === 'welcome' ? 0 : K.at[st], done: ms(c), note: c instanceof Date ? '' : txt(c, 60) }; });
      let sd = null; try { sd = savedDetails(key); } catch (e) { }
      const det = {}; if (sd) CRM_DET.forEach(k => { det[k] = String(sd[k] == null ? '' : sd[k]).slice(0, /timeline|requests/.test(k) ? 2500 : 600); });
      let form = ''; try { form = detailsUrl(key); } catch (e) { }
      info.weddings.push({ key, day: dayStr(r[0]), couple: txt(r[1], 80), email: addrOf(r[3]), lead: txt(r[9], 40), paid: bkYes(r[bkCol('paid')]), paused: bkYes(r[bkCol('paused')]), due: K.due, details: !!sd,
        det, form, headcount: det.headcount || '', steps, thanks: ms(r[6]) || txt(r[6], 40), review: ms(r[7]) || txt(r[7], 40), review2: ms(r[8]) || txt(r[8], 40) });
    }
  } catch (err) { Logger.log('CRM info, weddings: ' + err); }
  try { // reviews that came in (Google, The Knot, WeddingWire)
    const sh = SpreadsheetApp.openById(P.getProperty('SHEET_ID')).getSheetByName('Reviews');
    const v = sh ? sh.getDataRange().getValues() : [];
    for (let i = v.length - 1; i >= 1 && info.reviews.length < 40; i--) {
      const r = v[i]; if (r[0] && String(r[0]) !== SITE && String(r[0]) !== VENUE.name) continue;
      info.reviews.push({ at: ms(r[1]) || txt(r[1], 40), source: txt(r[2], 30), stars: Number(r[3]) || 0, who: txt(r[4], 80), text: txt(r[5], 600), link: /^https:\/\//.test(String(r[6])) ? String(r[6]).slice(0, 500) : '', draft: txt(r[7], 900) });
    }
  } catch (err) { Logger.log('CRM info, reviews: ' + err); }
  try { // the venue's calendar, next 60 days (tours, events, the owner's own plans)
    const cal = CalendarApp.getDefaultCalendar(), evs = cal.getEvents(new Date(now - DAY), new Date(now + 60 * DAY));
    evs.slice(0, 200).forEach(e => info.cal.push({ id: e.getId(), t: clean(e.getTitle(), 90), s: e.getStartTime().getTime(), e: e.getEndTime().getTime(), all: e.isAllDayEvent(), note: clean(e.getDescription(), 300) }));
  } catch (err) { Logger.log('CRM info, calendar: ' + err); }
  try { if (useOurTimes()) info.slots = tourSlots(8); } catch (err) { Logger.log('CRM info, tour times: ' + err); }
  const pr = VENUE.pricing || {};
  info.tours = { days: VENUE.tourDays || '', length: VENUE.tourLength || '', meet: VENUE.meetSpot || '', away: awayUntil() };
  info.about = { capacity: VENUE.capacity || '', room: VENUE.mainRoom || '', address: VENUE.address || '', phone: VENUE.phone || '', deposit: pr.depositPct || '', balanceDays: pr.balanceDays || '',
    prices: (pr.rows || []).slice(0, 8).map(x => ({ name: txt(x.name, 40), peak: Number(x.peak) || 0, off: Number(x.off) || 0 })), faq: (VENUE.faq || []).length };
  ['assistant', 'booked', 'chat', 'gbp', 'guide', 'quote', 'reviews'].forEach(k => { try { info.services[k] = svcOn(k); } catch (e) { } });
  info.site = { form: formLink() || '', website: ((loadPrefs().biz || {}).website) || '', book: (function () { try { return bookLink() || ''; } catch (e) { return ''; } })() };
  try { // the venue's whole back end lives in the portal: its plan, connections and the private links that edit settings and ask the assistant
    const pf = loadPrefs(), root = siteRoot();
    info.prefs = { pkg: clean(pf.pkg || '', 20), svc: pf.svc || {}, conn: pf.conn || {}, founding: !!pf.founding, sent: pf.sentAt || '',
      biz: { venue: txt((pf.biz || {}).venue, 80), owner: txt((pf.biz || {}).owner, 60), website: txt((pf.biz || {}).website, 120), email: txt((pf.biz || {}).email, 120), phone: txt((pf.biz || {}).phone, 40) },
      ai: { name: txt((pf.ai || {}).name, 40), persona: txt((pf.ai || {}).persona, 20), tone: txt((pf.ai || {}).tone, 20), signoff: txt((pf.ai || {}).signoff, 40) },
      ap: pf.ap || {}, fu: pf.fu || {}, al: pf.al || {}, look: { style: txt((pf.look || {}).style, 20), main: txt((pf.look || {}).main, 12), accent: txt((pf.look || {}).accent, 12) },
      tours: { len: Number((pf.tours || {}).len) || 0, perDay: Number((pf.tours || {}).perDay) || 0, notice: Number((pf.tours || {}).notice) || 0, bookStyle: (pf.tours || {}).bookStyle || [] },
      ev: { minWeeks: (pf.ev || {}).minWeeks || '', maxMonths: (pf.ev || {}).maxMonths || '', minGuests: (pf.ev || {}).minGuests || '', maxGuests: (pf.ev || {}).maxGuests || '', days: (pf.ev || {}).days || [] },
      facts: String(pf.facts || '').length };
    info.keys = { setup: root ? withE(root + 'setup.html#k=' + setupKey()) : '', assist: typeof assistKey === 'function' ? assistKey() : '', site: SITE };
  } catch (err) { Logger.log('CRM info, settings: ' + err); }
  crmCall('info', info);
  P.setProperty('CRM_INFO_AT', String(now));
}

/* ---------- Switching on: copy the sheet's leads and their emails into the CRM (run once from the editor, safe to run again) ---------- */
function crmImport() {
  if (!crmOn()) { Logger.log('Set CRM_URL, CRM_PK, CRM_VENUE and CRM_KEY in Script Properties first.'); return; }
  const v = sheet().getDataRange().getValues(), idx = leadIdx(leadHdr(null, v[0] || [])), list = [];
  for (let i = 1; i < v.length; i++) { const l = leadOf(v[i], idx); if (l.id) list.push(l); }
  for (let i = 0; i < list.length; i += 50) crmCall('put', list.slice(i, i + 50).map(l => { const d = {}; COLS.forEach(c => { d[c] = l[c] instanceof Date ? l[c].toISOString() : l[c]; }); return { id: l.id, data: d }; }));
  let n = 0; list.forEach(l => { try { n += crmSyncLead(l, true); } catch (err) { Logger.log('Emails of ' + l.id + ': ' + err); } });
  crmBrand(true); try { crmInfo(true); } catch (err) { Logger.log('Info: ' + err); }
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
