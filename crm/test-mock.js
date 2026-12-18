// Fake Google Apps Script world for testing Code.gs / Booking.gs in Node. No network, no Google.
const vm = require('vm'), fs = require('fs'), crypto = require('crypto');

function makeWorld(opts) {
  opts = opts || {};
  const TZ = opts.tz || 'America/New_York';
  const clock = { now: opts.now || new Date(2026, 11, 14, 9, 0, 0).getTime() };
  const RealDate = Date;
  class FakeDate extends RealDate {
    constructor(...a) { if (a.length === 0) super(clock.now); else super(...a); }
    static now() { return clock.now; }
  }
  const W = { clock, sent: [], drafts: [], threads: {}, messages: {}, events: [], sheets: {}, props: {}, logs: [], cache: {}, fetches: [], files: [], uid: 0 };
  const id = p => p + (++W.uid).toString(36).padStart(5, '0');

  /* ---- Utilities ---- */
  const parts = (d, tz) => {
    const f = new Intl.DateTimeFormat('en-US', { timeZone: tz, weekday: 'long', year: 'numeric', month: 'long', day: 'numeric', hour: 'numeric', minute: '2-digit', second: '2-digit', hour12: false, timeZoneName: 'short' });
    const o = {}; f.formatToParts(d).forEach(p => { o[p.type] = p.value; });
    const nums = new Intl.DateTimeFormat('en-US', { timeZone: tz, month: 'numeric' }).format(d);
    o.M = Number(nums); o.H = Number(o.hour) % 24; return o;
  };
  const pad = (n, w) => String(n).padStart(w, '0');
  function formatDate(d, tz, fmt) {
    if (!(d instanceof RealDate) || isNaN(d.getTime())) throw new Error('formatDate: bad date ' + d);
    if (tz === 'GMT') tz = 'UTC';
    const p = parts(d, tz), dowN = { Monday: 1, Tuesday: 2, Wednesday: 3, Thursday: 4, Friday: 5, Saturday: 6, Sunday: 7 }[p.weekday];
    let out = '', i = 0;
    while (i < fmt.length) {
      const c = fmt[i];
      if (c === "'") { const j = fmt.indexOf("'", i + 1); out += fmt.slice(i + 1, j); i = j + 1; continue; }
      if (/[a-zA-Z]/.test(c)) {
        let j = i; while (fmt[j] === c) j++;
        const n = j - i; i = j;
        if (c === 'y') out += n === 2 ? p.year.slice(-2) : p.year;
        else if (c === 'M') out += n >= 4 ? p.month : n === 3 ? p.month.slice(0, 3) : pad(p.M, n);
        else if (c === 'd') out += pad(p.day, n);
        else if (c === 'E') out += n >= 4 ? p.weekday : p.weekday.slice(0, 3);
        else if (c === 'H') out += pad(p.H, n);
        else if (c === 'h') out += pad(p.H % 12 || 12, n);
        else if (c === 'm') out += pad(p.minute, n);
        else if (c === 's') out += pad(p.second, n);
        else if (c === 'a') out += p.H < 12 ? 'AM' : 'PM';
        else if (c === 'u') out += dowN;
        else if (c === 'z') out += p.timeZoneName;
        else throw new Error('formatDate: pattern letter not mocked: ' + c);
        continue;
      }
      out += c; i++;
    }
    return out;
  }
  function parseDate(s, tz, fmt) {
    if (fmt !== 'yyyy-MM-dd HH:mm') throw new Error('parseDate format not mocked: ' + fmt);
    const m = s.match(/^(\d{4})-(\d{2})-(\d{2}) (\d{2}):(\d{2})$/); let guess = RealDate.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5]);
    for (let k = 0; k < 3; k++) { const p = parts(new RealDate(guess), tz); const asUtc = RealDate.UTC(+p.year, p.M - 1, +p.day, p.H, +p.minute); guess -= asUtc - RealDate.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5]); }
    return new FakeDate(guess);
  }
  const toBuf = x => typeof x === 'string' ? Buffer.from(x, 'utf8') : Buffer.from(x.map(b => (b + 256) % 256));
  const Utilities = {
    Charset: { UTF_8: 'UTF-8' },
    formatDate, parseDate,
    base64Encode: x => toBuf(x).toString('base64'),
    base64EncodeWebSafe: x => toBuf(x).toString('base64').replace(/\+/g, '-').replace(/\//g, '_'),
    base64Decode: s => Array.from(Buffer.from(String(s), 'base64')).map(b => b > 127 ? b - 256 : b),
    computeHmacSha256Signature: (v, k) => Array.from(crypto.createHmac('sha256', String(k)).update(String(v)).digest()).map(b => b > 127 ? b - 256 : b),
    getUuid: () => crypto.randomUUID(),
    DigestAlgorithm: { SHA_256: 'SHA_256' },
    computeDigest: (alg, v) => Array.from(crypto.createHash('sha256').update(String(v)).digest()).map(b => b > 127 ? b - 256 : b),
    newBlob: (bytes, type, name) => ({ bytes, type, name }),
    sleep: () => {}
  };

  /* ---- Properties, cache, lock ---- */
  const propsObj = {
    getProperty: k => (k in W.props ? W.props[k] : null), setProperty: (k, v) => { if (W.failProp && W.failProp.test(k)) throw new Error('You have exceeded the property storage quota.'); W.props[k] = String(v); return propsObj; },
    setProperties: o => { Object.keys(o).forEach(k => { W.props[k] = String(o[k]); }); return propsObj; }, deleteProperty: k => { delete W.props[k]; }, getProperties: () => Object.assign({}, W.props)
  };
  const cacheObj = {
    get: k => { const c = W.cache[k]; return c && c.until > clock.now ? c.v : null; },
    put: (k, v, secs) => { if (String(v).length > 100000) throw new Error('cache value too big'); W.cache[k] = { v: String(v), until: clock.now + (secs || 600) * 1000 }; }, remove: k => { delete W.cache[k]; }
  };
  let locked = 0;
  // W.lockBusy = true: another run holds the script lock (tryLock fails, waitLock times out), like a real busy LockService.
  const lock = { waitLock: () => { if (W.lockBusy) throw new Error('Lock timeout: another process was holding the lock'); locked++; }, tryLock: () => { if (W.lockBusy) return false; locked++; return true; }, releaseLock: () => { if (locked > 0) locked--; }, hasLock: () => locked > 0 };

  /* ---- Sheets ---- */
  /* Like real Sheets: a typed 'yyyy-mm-dd' string becomes a Date (midnight, spreadsheet time zone) unless the column is plain text ('@');
     a leading apostrophe forces text and is not stored; a value starting with = or + is read as a formula (here: '#ERROR!'). */
  const cellIn = (sh, col, v) => {
    if (typeof v !== 'string') return v;
    if (v.charAt(0) === "'") return v.slice(1);
    if (sh.textCols.has(col)) return v;
    const m = v.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (m) return new FakeDate(+m[1], +m[2] - 1, +m[3]);
    if (/^[=+]/.test(v) && v.length > 1) return '#ERROR!';
    return v;
  };
  function makeSheet(name) {
    const sh = { name, rows: [], frozen: 0, textCols: new Set() };
    sh.setName = n => { sh.name = n; return sh; }; sh.getName = () => sh.name;
    sh.appendRow = r => { sh.rows.push(r.map((v, j) => cellIn(sh, j + 1, v))); return sh; };
    sh.getMaxRows = () => Math.max(1000, sh.rows.length);
    sh.setFrozenRows = n => { sh.frozen = n; };
    sh.getLastRow = () => sh.rows.length; sh.getLastColumn = () => Math.max(0, ...sh.rows.map(r => r.length));
    sh.insertRowBefore = n => { sh.rows.splice(n - 1, 0, []); return sh; }; // the owner inserts a row (tests)
    sh.deleteRows = (at, n) => { sh.rows.splice(at - 1, n); };
    sh.getDataRange = () => ({ getValues: () => { const w = Math.max(1, ...sh.rows.map(r => r.length)); return sh.rows.map(r => { const x = r.slice(); while (x.length < w) x.push(''); return x; }); } });
    const colN = a => a.split('').reduce((n, ch) => n * 26 + ch.charCodeAt(0) - 64, 0);
    sh.getRange = (r, c, nr, nc) => {
      if (typeof r === 'string') { const m = r.toUpperCase().match(/^([A-Z]+)(\d*):([A-Z]+)(\d*)$/); if (!m) throw new Error('A1 range not mocked: ' + r); c = colN(m[1]); nc = colN(m[3]) - c + 1; r = Number(m[2]) || 1; nr = m[4] ? Number(m[4]) - r + 1 : 100000; }
      return {
      setNumberFormat: f => { for (let j = 0; j < (nc || 1); j++) { if (f === '@') sh.textCols.add(c + j); else sh.textCols.delete(c + j); } },
      setValue: v => { while (sh.rows.length < r) sh.rows.push([]); const row = sh.rows[r - 1]; while (row.length < c) row.push(''); row[c - 1] = cellIn(sh, c, v); },
      setValues: vals => { vals.forEach((vr, i) => { while (sh.rows.length < r + i) sh.rows.push([]); const row = sh.rows[r - 1 + i]; vr.forEach((v, j) => { while (row.length < c + j) row.push(''); row[c - 1 + j] = cellIn(sh, c + j, v); }); }); },
      getValue: () => (sh.rows[r - 1] || [])[c - 1], getValues: () => { const o = []; for (let i = 0; i < (nr || 1); i++) { const x = []; for (let j = 0; j < (nc || 1); j++) x.push((sh.rows[r - 1 + i] || [])[c - 1 + j] === undefined ? '' : sh.rows[r - 1 + i][c - 1 + j]); o.push(x); } return o; }
    }; };
    return sh;
  }
  function makeSS(name) {
    const ss = { id: id('ss'), name, tabs: [makeSheet('Sheet1')] };
    ss.getId = () => ss.id; ss.getUrl = () => 'https://docs.google.com/spreadsheets/d/' + ss.id;
    ss.getSheets = () => ss.tabs; ss.getSheetByName = n => ss.tabs.find(t => t.name === n) || null;
    ss.insertSheet = n => { const t = makeSheet(n); ss.tabs.push(t); return t; };
    ss.tz = opts.sheetTz || TZ; ss.getSpreadsheetTimeZone = () => ss.tz; ss.setSpreadsheetTimeZone = z => { ss.tz = z; };
    W.sheets[ss.id] = ss; return ss;
  }
  const SpreadsheetApp = { create: makeSS, openById: i => { if (!W.sheets[i]) throw new Error('No spreadsheet ' + i); return W.sheets[i]; } };

  /* ---- Gmail ---- */
  const ME = opts.me || 'venue@example.com';
  function mkMsg(m) { // m: {threadId, headers, text, html, draft, from}
    m.id = id('m'); m.at = clock.now;
    if (!m.threadId) m.threadId = id('t');
    (W.threads[m.threadId] = W.threads[m.threadId] || []).push(m); W.messages[m.id] = m;
    m.headers['Message-ID'] = m.headers['Message-ID'] || '<' + m.id + '@mail.example>';
    return m;
  }
  const dec = s => String(s || '').replace(/=\?UTF-8\?B\?([^?]+)\?=/g, (x, b) => Buffer.from(b, 'base64').toString('utf8'));
  function parseRaw(rawWebSafe) {
    const raw = Buffer.from(String(rawWebSafe).replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('utf8');
    const cut = raw.indexOf('\r\n\r\n'), head = raw.slice(0, cut), body = raw.slice(cut + 4), headers = {};
    head.split('\r\n').forEach(l => { const k = l.indexOf(':'); headers[l.slice(0, k)] = dec(l.slice(k + 1).trim()); });
    const b = (headers['Content-Type'].match(/boundary="([^"]+)"/) || [])[1]; if (!b) throw new Error('raw mail has no boundary');
    const out = { headers, text: '', html: '' };
    body.split('--' + b).forEach(seg => {
      const c = seg.indexOf('\r\n\r\n'); if (c < 0) return;
      const h = seg.slice(0, c), data = Buffer.from(seg.slice(c + 4).replace(/\s+/g, ''), 'base64').toString('utf8');
      if (/text\/plain/.test(h)) out.text = data; else if (/text\/html/.test(h)) out.html = data;
    });
    if (!/base64/.test(body)) throw new Error('raw mail parts are not base64');
    return out;
  }
  const record = (m, draft) => { const r = { to: m.headers.To, from: m.headers.From, subject: m.headers.Subject, text: m.text, html: m.html, headers: m.headers, threadId: m.threadId, id: m.id, at: clock.now, via: 'GmailApi', draft: !!draft }; (draft ? W.drafts : W.sent).push(r); return r; };
  const Gmail = { Users: {
    Messages: {
      send: (msg) => { if (W.failSend) throw new Error('Gmail: ' + W.failSend); const p = parseRaw(msg.raw); const m = mkMsg({ threadId: msg.threadId, headers: p.headers, text: p.text, html: p.html, draft: false }); record(m, false); return { id: m.id, threadId: m.threadId }; },
      get: (me, mid) => { const m = W.messages[mid]; return { id: mid, threadId: m.threadId, payload: { headers: Object.keys(m.headers).map(k => ({ name: k, value: m.headers[k] })) } }; }
    },
    Drafts: { create: (d) => { if (W.failSend) throw new Error('Gmail: ' + W.failSend); const p = parseRaw(d.message.raw); const m = mkMsg({ threadId: d.message.threadId, headers: p.headers, text: p.text, html: p.html, draft: true }); const r = record(m, true), did = id('d'); r.draftId = did; return { id: did, message: { id: m.id, threadId: m.threadId } }; },
      send: (d) => { if (W.failSend) throw new Error('Gmail: ' + W.failSend); const i = W.drafts.findIndex(x => x.draftId === d.id); if (i < 0) throw new Error('Requested entity was not found.'); const r = W.drafts.splice(i, 1)[0]; r.draft = false; r.at = clock.now; W.sent.push(r);
        const m = W.messages[r.id]; if (m) { m.draft = false; m.at = clock.now; } return { id: r.id, threadId: r.threadId }; },
      get: (me, did) => { const r = W.drafts.find(x => x.draftId === did); if (!r) throw new Error('Requested entity was not found.'); return { id: did, message: { id: r.id, threadId: r.threadId } }; },
      remove: (me, did) => { const i = W.drafts.findIndex(x => x.draftId === did); if (i < 0) throw new Error('Requested entity was not found.'); const r = W.drafts.splice(i, 1)[0]; delete W.messages[r.id]; if (W.threads[r.threadId]) { W.threads[r.threadId] = W.threads[r.threadId].filter(m => m.id !== r.id); if (!W.threads[r.threadId].length) delete W.threads[r.threadId]; } } },
    Settings: { SendAs: { list: () => ({ sendAs: W.aliases || [{ sendAsEmail: ME, isDefault: true, verificationStatus: 'accepted' }] }) } }
  } };
  // The owner edits our draft in Gmail and sends it: Gmail makes a new message (our header gone) and the draft disappears.
  W.ownerSendsDraft = (draftId, text) => {
    const i = W.drafts.findIndex(x => x.draftId === draftId); if (i < 0) throw new Error('no draft ' + draftId);
    const r = W.drafts.splice(i, 1)[0], old = W.messages[r.id];
    W.threads[r.threadId] = W.threads[r.threadId].filter(m => m.id !== r.id); delete W.messages[r.id];
    const m = mkMsg({ threadId: r.threadId, headers: { From: 'Venue <' + ME + '>', To: r.to, Subject: r.subject }, text: text === undefined ? old.text : text, html: '', draft: false });
    W.sent.push({ to: r.to, from: m.headers.From, subject: r.subject, text: m.text, html: '', headers: m.headers, threadId: m.threadId, id: m.id, at: clock.now, via: 'Gmail UI', draft: false });
    return m;
  };
  const wrapMsg = m => ({ getId: () => m.id, getHeader: h => m.headers[h] || '', isDraft: () => !!m.draft, getPlainBody: () => m.text, getFrom: () => m.headers.From || '', getSubject: () => m.headers.Subject || '', getReplyTo: () => m.headers['Reply-To'] || '', getTo: () => m.headers.To || '', getDate: () => new FakeDate(m.at) });
  W.labels = {}; // threadId -> [label names]
  const mkLabel = n => ({ getName: () => n });
  W.opened = 0; // how many times a thread's messages were read (getMessages), like Gmail read quota
  const wrapThread = tid => ({ getId: () => tid, getMessages: () => { W.opened++; return W.threads[tid].map(wrapMsg); }, getLastMessageDate: () => new FakeDate(Math.max(...W.threads[tid].map(m => m.at))), addLabel: lb => { (W.labels[tid] = W.labels[tid] || []).push(lb.getName()); }, getFirstMessageSubject: () => (W.threads[tid][0].headers.Subject || '') });
  // search: supports what the engine uses: to:<addr>, -label:"x", -from:me, newer_than (ignored), in:inbox, in:sent
  const search = (q) => {
    W.searches = (W.searches || 0) + 1;
    const rec = String(q).match(/^newer_than:(\d+)d -in:chats$/); // the engine's "what changed lately" search: every thread with a message (not a draft) in the window
    if (rec && W.searchMiss) return []; // Gmail's search index can lag a few seconds behind a new message
    if (rec) return Object.keys(W.threads).filter(tid => W.threads[tid].some(m => !m.draft && m.at >= clock.now - Number(rec[1]) * 24 * 3600 * 1000)).map(wrapThread);
    const from = (q.match(/(?:^|\s)from:(\S+)/) || [])[1];
    if (from) return Object.keys(W.threads).filter(tid => W.threads[tid].some(m => String(m.headers.From || '').toLowerCase().indexOf(from.toLowerCase()) >= 0)).map(wrapThread);
    const to = (q.match(/\bto:(\S+)/) || [])[1], noLabels = (q.match(/-label:"[^"]+"/g) || []).map(x => x.slice(8, -1)), sent = /in:sent/.test(q);
    return Object.keys(W.threads).filter(tid => {
      const ms = W.threads[tid], last = ms[ms.length - 1];
      if (noLabels.some(n => (W.labels[tid] || []).indexOf(n) >= 0)) return false;
      if (sent) return ms.some(m => (m.headers.From || '').indexOf(ME) >= 0);
      if (/-from:me/.test(q) && (last.headers.From || '').indexOf(ME) >= 0 && !ms.some(m => m.inbox)) return false;
      if (!ms.some(m => m.inbox)) return false;
      if (to && !ms.some(m => m.inbox && String(m.headers.To || '').toLowerCase().indexOf(to.toLowerCase()) >= 0)) return false;
      return true;
    }).map(wrapThread);
  };
  const GmailApp = {
    sendEmail: (to, subject, body, o) => { o = o || {}; W.sent.push({ to, subject, text: body, html: o.htmlBody || '', name: o.name || '', from: o.from || '', replyTo: o.replyTo || '', cc: o.cc || '', bcc: o.bcc || '', at: clock.now, via: 'GmailApp', draft: false, headers: {} }); },
    createDraft: (to, subject, body, o) => { o = o || {}; W.drafts.push({ to, subject, text: body, html: o.htmlBody || '', name: o.name || '', at: clock.now, via: 'GmailApp', draft: true, headers: {} }); },
    getThreadById: tid => W.threads[tid] ? wrapThread(tid) : null,
    search: (q, s, n) => search(q).slice(s || 0, (s || 0) + (n || 500)),
    getUserLabelByName: n => (W.madeLabels || []).indexOf(n) >= 0 ? mkLabel(n) : null,
    createLabel: n => { (W.madeLabels = W.madeLabels || []).push(n); return mkLabel(n); }
  };
  // test helper: the couple writes back into a thread
  W.coupleReplies = (threadId, text, from) => mkMsg({ threadId, headers: { From: from || 'couple@example.com', To: ME, Subject: 'Re:' }, text, html: '', draft: false });
  W.ownerReplies = (threadId, text) => mkMsg({ threadId, headers: { From: 'Venue <' + ME + '>', To: 'couple@example.com', Subject: 'Re:' }, text, html: '', draft: false });
  // a new email arriving in the venue's inbox (not in any of our threads)
  W.incoming = (o) => mkMsg({ headers: Object.assign({ From: o.from, To: o.to || ME, Subject: o.subject || '' }, o.replyTo ? { 'Reply-To': o.replyTo } : {}), text: o.text, html: '', draft: false, inbox: true });

  /* ---- Calendar ---- */
  const mkEv = (title, s, e, o) => {
    const ev = { id: id('ev'), title, s: s.getTime(), e: e.getTime(), o: o || {}, deleted: false };
    ev.getId = () => ev.id; ev.getTitle = () => ev.title; ev.setTitle = t => { ev.title = t; return ev; }; ev.deleteEvent = () => { ev.deleted = true; };
    ev.setTime = (a, b) => { ev.s = a.getTime(); ev.e = b.getTime(); return ev; }; ev.setAllDayDates = (a, b) => { ev.s = a.getTime(); ev.e = b.getTime(); ev.o.allDay = true; return ev; }; ev.setDescription = d => { ev.o.description = d; return ev; };
    ev.getStartTime = () => new FakeDate(ev.s); ev.getEndTime = () => new FakeDate(ev.e); ev.isAllDayEvent = () => !!ev.o.allDay; ev.getGuestList = () => (ev.o.guests || []).map(g => ({ getEmail: () => g })); ev.getDescription = () => ev.o.description || ''; ev.getLocation = () => ev.o.location || '';
    W.events.push(ev); return ev;
  };
  const cal = {
    getEvents: (s, e) => W.events.filter(x => !x.deleted && x.s < e.getTime() && x.e > s.getTime()),
    createEvent: mkEv, createAllDayEvent: (t, s, e, o) => mkEv(t, s, e, Object.assign({}, o, { allDay: true })),
    // Like real Calendar: a deleted event can still come back from getEventById (it no longer shows in getEvents).
    getEventById: i => { const x = W.events.find(v => v.id === i); if (!x) throw new Error('No event ' + i); return x; }
  };
  W.calendars = {}; // other calendars by id (tests): { id: [events] }
  const otherCal = cid => ({ getId: () => cid, getEvents: (s, e) => (W.calendars[cid] || []).filter(x => !x.deleted && x.s < e.getTime() && x.e > s.getTime()),
    createEvent: (t, s, e, o) => { const ev = mkEv(t, s, e, o); W.events.splice(W.events.indexOf(ev), 1); (W.calendars[cid] = W.calendars[cid] || []).push(ev); return ev; } });
  const CalendarApp = { getDefaultCalendar: () => cal, getCalendarById: cid => (W.calendars[cid] ? otherCal(cid) : null) };

  /* ---- the rest ---- */
  const out = (content, kind) => { const o = { content, kind, mime: '', title: '', meta: {} }; o.setMimeType = m => { o.mime = m; return o; }; o.setTitle = t => { o.title = t; return o; }; o.addMetaTag = (k, v) => { o.meta[k] = v; return o; }; o.getContent = () => o.content; return o; };
  const trig = { timeBased: () => trig, everyMinutes: () => trig, create: () => { W.triggers = (W.triggers || 0) + 1; return trig; } };
  const folder = { getId: () => 'folder1', isTrashed: () => false, createFile: b => { const f = { id: id('f'), blob: b, getId: () => f.id, getUrl: () => 'https://drive.example/' + f.id, setSharing: () => f, setTrashed: () => { f.trashed = true; }, getParents: () => ({ hasNext: () => true, next: () => folder }) }; W.files.push(f); return f; } };
  const sandbox = {
    console, JSON, Math, Object, Array, String, Number, Boolean, RegExp, Error, Set, Map, Intl, parseInt, parseFloat, isNaN, encodeURIComponent, decodeURIComponent, Buffer: undefined,
    Date: FakeDate,
    Utilities, GmailApp, CalendarApp, SpreadsheetApp,
    MailApp: { getRemainingDailyQuota: () => { if (W.noSendMailScope) throw new Error('You do not have permission to call MailApp.getRemainingDailyQuota. Required permissions: https://www.googleapis.com/auth/script.send_mail'); return W.quota === undefined ? 100 : W.quota; } },
    PropertiesService: { getScriptProperties: () => propsObj },
    CacheService: { getScriptCache: () => cacheObj },
    LockService: { getScriptLock: () => lock },
    Session: { getEffectiveUser: () => ({ getEmail: () => ME }), getActiveUser: () => ({ getEmail: () => ME }), getScriptTimeZone: () => TZ },
    ContentService: { MimeType: { JSON: 'application/json' }, createTextOutput: s => out(s, 'text') },
    HtmlService: { createHtmlOutput: s => out(s, 'html') },
    Logger: { log: x => { W.logs.push(String(x)); } },
    UrlFetchApp: { fetch: (u, o) => { W.fetches.push(u); if (W.fetchImpl) return W.fetchImpl(u, o || {}); throw new Error('UrlFetchApp is not available in the test'); } },
    ScriptApp: { getService: () => ({ getUrl: () => 'https://script.google.com/macros/s/TEST/exec' }), getScriptId: () => 'SCRIPTtest123', getProjectTriggers: () => [], deleteTrigger: () => {}, newTrigger: () => trig },
    DriveApp: { Access: { ANYONE_WITH_LINK: 1 }, Permission: { VIEW: 1 }, getFolderById: () => folder, createFolder: () => folder, getFileById: i => { const f = W.files.find(x => x.id === i); if (!f) throw new Error('no file'); return f; } }
  };
  if (opts.gmailApi !== false) sandbox.Gmail = Gmail;
  if (opts.calendarApi) sandbox.Calendar = opts.calendarApi(W, mkEv, id);
  const ctx = vm.createContext(sandbox);
  W.ctx = ctx; W.cal = cal; W.ME = ME; W.RealDate = RealDate;
  W.load = file => vm.runInContext(fs.readFileSync(file, 'utf8'), ctx, { filename: file });
  W.run = code => vm.runInContext(code, ctx);
  W.get = params => { const r = ctx.doGet({ parameter: params }); return r; };
  W.getJson = params => JSON.parse(W.get(params).content);
  W.post = data => JSON.parse(ctx.doPost({ postData: { contents: JSON.stringify(data) } }).content);
  W.at = ms => { clock.now = ms; };
  W.locked = () => locked;
  return W;
}
module.exports = { makeWorld };
