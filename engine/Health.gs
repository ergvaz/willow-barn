/* ======================= HEALTH CHECK-IN (heartbeat) =======================
 * Every run (tick, every 10 minutes) this copy tells Staygent HQ it is alive, with a few plain numbers:
 * last inquiry, last reply sent, inquiries waiting for a first reply, errors today, emails left today, setup state.
 * HQ (the booking script behind staygent.ai/hq) keeps one record per venue copy and emails eli when a copy
 * goes quiet (its 10-minute run stopped) or leaves an inquiry unanswered. The owner dashboard reads the same record.
 *
 * - Address: Script Property HEALTH_URL (default below = Staygent HQ). HEALTH_URL = off stops the check-ins.
 * - The first check-in gets a private token back (Script Property HEALTH_TOKEN); later check-ins must carry it,
 *   so nobody else can report for this venue.
 * - Never throws and never slows a run down for long: a failed check-in is only logged. If HQ has not answered for
 *   6 hours, Staygent is emailed once a day from here (the robot watches HQ while HQ watches the robot).
 * - Sends no couple's name or email: only counts, times and the last error's place.
 */
const HEALTH_HQ = 'https://script.google.com/macros/s/AKfycbwQtLoinOJPwNib9MSX9w1g2ekrwYgEnd5oBOVDLu3OknGsRWXXxpuanNyEOZRTNY-W/exec';
const HEALTH = { EVERY_MIN: 9, STUCK_MIN: 30, STUCK_DAYS: 3, HQ_DOWN_H: 6 };
function healthUrl() { const u = String(props().getProperty('HEALTH_URL') || '').trim(); return u.toLowerCase() === 'off' ? '' : /^https:\/\//.test(u) ? u : HEALTH_HQ; }
function scriptIdSafe() { try { return String(ScriptApp.getScriptId() || ''); } catch (e) { return ''; } }

/* The numbers HQ shows. Leads with "test" in the name are left out, like the results emails. */
function healthData(crash) {
  try { useVenue('willow'); } catch (e) { /* the home venue: the run may have ended on another sample venue */ }
  const now = Date.now(), P = props(), live = CLIENT ? venueProblems().length === 0 : true;
  const d = { venue: String(VENUE.name || (CLIENT && CLIENT.name) || 'Unnamed venue'), scriptId: scriptIdSafe(), engineId: engineId(), demo: !CLIENT,
    ver: VERSION, live: live, problems: CLIENT ? venueProblems().slice(0, 8).map(x => clean(x, 160)) : [], tz: Session.getScriptTimeZone(),
    lastInquiryAt: 0, lastReplyAt: 0, unanswered: 0, oldestUnansweredAt: 0, drafts: 0, inquiries7d: 0, answered7d: 0, medianSecs7d: null,
    errors24h: 0, lastError: '', lastErrorAt: 0, mailLeft: null, aiKey: !!P.getProperty('ANTHROPIC_API_KEY'), crash: crash ? clean(String(crash && crash.message || crash), 200) : '' };
  try { d.mailLeft = mailLeft(); } catch (e) { /* unknown */ }
  try {
    if (P.getProperty('SHEET_ID')) {
      const ts = v => v instanceof Date ? v.getTime() : v ? new Date(v).getTime() || 0 : 0, secs = [];
      rows().forEach(x => {
        const l = x.lead; if (!l.id || /test/i.test(String(l.name || ''))) return;
        const c = ts(l.created), sent = Number(l.lastSent) || 0;
        if (c > d.lastInquiryAt) d.lastInquiryAt = c;
        if (sent > d.lastReplyAt) d.lastReplyAt = sent;
        if (/waiting for OK/i.test(String(l.lastNote || ''))) d.drafts++;
        // waiting for a FIRST reply: no thread yet (nothing sent or drafted) or the first reply failed, 30+ minutes old
        if (c && now - c > HEALTH.STUCK_MIN * 60000 && now - c < HEALTH.STUCK_DAYS * DAY && (l.status === 'Reply failed' || (l.status === 'Inquiry' && !l.threadId))) {
          d.unanswered++; if (!d.oldestUnansweredAt || c < d.oldestUnansweredAt) d.oldestUnansweredAt = c;
        }
        if (c && now - c < 7 * DAY) {
          d.inquiries7d++;
          if (l.replySecs !== '' && l.replySecs !== null && l.replySecs !== undefined && Number(l.replySecs) >= 0) { d.answered7d++; secs.push(Number(l.replySecs)); }
        }
      });
      secs.sort((a, b) => a - b); d.medianSecs7d = secs.length ? secs[Math.floor(secs.length / 2)] : null;
      const sh = SpreadsheetApp.openById(P.getProperty('SHEET_ID')).getSheetByName('Errors');
      if (sh && sh.getLastRow() > 1) {
        const n = Math.min(sh.getLastRow() - 1, 200), v = sh.getRange(sh.getLastRow() - n + 1, 1, n, 4).getValues();
        v.forEach(r => { const t = ts(r[0]); if (t && now - t < DAY) { d.errors24h++; if (t >= d.lastErrorAt) { d.lastErrorAt = t; d.lastError = clean(r[1], 80) + ': ' + clean(r[3], 160); } } });
      }
    }
  } catch (err) { d.statsError = clean(String(err && err.message || err), 160); }
  return d;
}
/* Called at the end of every run (also a run that stopped early or crashed). force = send even if one went out minutes ago. */
function heartbeat(crash, force) {
  const url = healthUrl(); if (!url) return null;
  const P = props(), now = Date.now(), last = Number(P.getProperty('HEALTH_AT')) || 0;
  if (!force && !crash && now - last < HEALTH.EVERY_MIN * 60000) return null;
  let out = null;
  try {
    const body = { api: 'beat', token: P.getProperty('HEALTH_TOKEN') || '', at: now, d: healthData(crash) };
    const r = UrlFetchApp.fetch(url, { method: 'post', contentType: 'text/plain', payload: JSON.stringify(body), muteHttpExceptions: true, followRedirects: true });
    try { out = JSON.parse(r.getContentText()); } catch (e) { out = { ok: false, error: 'HQ answered ' + r.getResponseCode() }; }
  } catch (err) { out = { ok: false, error: clean(String(err && err.message || err), 160) }; }
  if (out && out.ok) {
    if (out.token) P.setProperty('HEALTH_TOKEN', String(out.token));
    P.setProperty('HEALTH_AT', String(now)); P.setProperty('HEALTH_OK', String(now)); P.deleteProperty('HEALTH_ERR');
    return out;
  }
  P.setProperty('HEALTH_AT', String(now)); P.setProperty('HEALTH_ERR', clean((out && out.error) || 'no answer', 200));
  Logger.log('Health check-in failed: ' + ((out && out.error) || 'no answer'));
  hqDownAlert(out);
  return out;
}
/* HQ hasn't taken a check-in for 6 hours: tell Staygent once a day (a stopped HQ can't send its own alerts). */
function hqDownAlert(out) {
  const P = props(), okAt = Number(P.getProperty('HEALTH_OK')) || Number(P.getProperty('W1_SINCE')) || Date.now(), today = iso(new Date());
  if (Date.now() - okAt < HEALTH.HQ_DOWN_H * H || P.getProperty('HEALTH_ALERT') === today) return;
  P.setProperty('HEALTH_ALERT', today);
  const why = String((out && out.error) || 'no answer');
  agencyAlert('can\'t reach Staygent HQ', 'This venue\'s reply robot is running fine, but Staygent HQ (the booking script behind staygent.ai/hq) has not taken its health check-ins for ' +
    Math.round((Date.now() - okAt) / H) + ' hours, so HQ can\'t warn you if this venue stops.\n\nWhat HQ said: ' + why +
    (/token/i.test(why) ? '\n\nThe check-in token does not match: in HQ remove this venue from the health list (or delete its HEALTH_TOKEN Script Property here), and it signs up again on the next run.' :
      '\n\nCheck that the booking script is still deployed and its 15-minute "remind" trigger is on (Apps Script > Triggers).'));
}
/* Run this from the editor to send one check-in now and see the answer. */
function healthNow() { const r = heartbeat(null, true); Logger.log(JSON.stringify(r)); return r; }
