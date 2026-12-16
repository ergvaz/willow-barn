/* =====================================================================
 * Staygent (formerly Reply Vow): booked-couple emails  (paid service id: booked)
 * Add this file next to Code.gs in the same Apps Script project.
 *
 * Once a couple books (a row in the Booked tab, or a lead marked booked), we look after them until the wedding:
 *   welcome         right after booking: what happens next and the key dates
 *   bal14           14 days before the balance is due (wedding minus pricing.balanceDays)
 *   balDue          on the day the balance is due
 *   balLate         3 days after, only if the owner has not marked it paid
 *   details         45 days out: final details form (details.html): vendors, timeline, special requests
 *   headcount       30 days out: final guest count
 *   week            7 days out: arrival, load-in and day-of info
 * Every email is in the venue's design and goes in the couple's own thread. The owner gets a short alert for each,
 * with one-tap links to mark the balance paid or pause these emails for the couple.
 * Couples who write back are never answered by the assistant: Code.gs (checkReplies) sends booked leads to the owner,
 * and replies to emails sent from here (Booked tab rows with no lead) are passed on to the owner below.
 *
 * Rules:
 *   - Only when svcOn('booked') for the venue (the sample venues always have it).
 *   - A step whose day had already passed when the couple booked is skipped (written in the Booked tab).
 *     When the details or week-out step was skipped, the welcome email carries that part instead.
 *   - Couples already in the Booked tab on the day the service is switched on skip the welcome only.
 *   - Paused couples get nothing: "paused" in the Booked tab (column M), or a pause the owner tapped on the lead
 *     (I'll take it from here, Texted them, Called them). The automatic pause after the owner writes in the thread
 *     does not stop these emails, because owners write to booked couples all the time.
 *   - A couple who asked us to stop emailing gets nothing more.
 *
 * State lives in the Booked tab, after the 10 columns Code.gs uses (from column K): see BK_COLS.
 * Final details are saved in a Details tab, one row per couple (updated when they send the form again).
 * ===================================================================== */

const BK_FIRST = 10; // column K (0-based index) in the Booked tab
const BK_COLS = ['bookedAt', 'paid', 'paused', 'welcome', 'bal14', 'balDue', 'balLate', 'details', 'headcount', 'week', 'detailsIn', 'bkThread', 'bkMsgId', 'bkSeen'];
const DETAILS_TAB = ['updated', 'site', 'key', 'couple', 'email', 'date', 'headcount', 'caterer', 'planner', 'photographer', 'music', 'otherVendors', 'ceremony', 'timeline', 'requests'];
const BK_VENDORS = [['caterer', 'Caterer'], ['planner', 'Planner or coordinator'], ['photographer', 'Photographer'], ['music', 'DJ or band']];
const BK_GRACE = 2 * DAY; // a step that missed its day by more than this is skipped, never sent late
const BK_UNDO_WAIT = 12 * 3600000; // after a "They booked" tap, the welcome waits this long so a mistaken tap can be undone
const BK_HOLD = ['bal14', 'balDue', 'balLate', 'details', 'headcount']; // steps held when the couple wrote in since our last email
const BK_HELD = 'Held: they wrote in', BK_OK = 'OK to send'; // the owner's "Send it anyway" link turns Held into OK to send
const BK_LEAD_PAUSES = ['tap', 'texted', 'called'];

/* Day-of info for the week-out email, for the three SAMPLE venues only. A real venue's copy uses its own VENUE facts
   (arrive, loadIn, dayOf in venue-template.json) and, when those are empty, a neutral line: never these. */
const BOOKED_DAYOF = {
  willow: {
    arrive: 'The barn is yours from 10 AM. Hannah meets you at the barn doors and walks you through the day.',
    loadIn: 'Vendors load in from 10 AM through the side gate by the Hayloft. Caterers have the prep barn and its own entrance.',
    day: 'Music runs until 10:30 PM with the last dance at 11, and everything is out by midnight. The rain plan is the covered willow pavilion.'
  },
  lumen: {
    arrive: 'The loft is yours from 11 AM. Marcus meets you at the fifth floor elevator.',
    loadIn: 'Vendors use the Foundry Street loading dock and the freight elevator, from 11 AM. Parking for vendors is in the garage next door.',
    day: 'Music runs until 12:45 AM inside, and on the terrace amplified music ends at 10 PM. We make any weather call together by noon.'
  },
  larkspur: {
    arrive: 'The gardens are yours from 10 AM. Eleanor meets you at the Conservatory doors.',
    loadIn: 'Vendors come through the green gate on Larkspur Lane and unload at the service yard behind the Conservatory.',
    day: 'Music plays in the Conservatory until 10:30 PM, with the last dance at 11. If it rains, the ceremony moves under glass.'
  }
};

/* ---------- small helpers ---------- */
function bkOff(x) { return x === false || /^(false|no|off|0)$/i.test(String(x == null ? '' : x).trim()); }
function bkYes(x) { return !!String(x == null ? '' : x).trim() && !bkOff(x); }
function bkCol(name) { return BK_FIRST + BK_COLS.indexOf(name); }
function bkDay(v) { return parse(dayStr(v)); } // noon on the wedding day (a Date cell or a typed date)
function bkOkDay(v) { return /^\d{4}-\d{2}-\d{2}$/.test(dayStr(v)); }
function bkKey(r) { return String(r[9] || '').trim() || 'b' + sign(addrOf(r[3]) + '|' + dayStr(r[0])).slice(0, 12).replace(/[^A-Za-z0-9]/g, 'x'); }
function bkTab() {
  const sh = bookedTab(), head = sh.getDataRange().getValues()[0] || [];
  if (String(head[BK_FIRST] || '') !== BK_COLS[0] || String(head[BK_FIRST + BK_COLS.length - 1] || '') !== BK_COLS[BK_COLS.length - 1]) {
    if (!String(head[0] || '')) sh.getRange(1, 1, 1, BOOKED_TAB.length).setValues([BOOKED_TAB]);
    sh.getRange(1, BK_FIRST + 1, 1, BK_COLS.length).setValues([BK_COLS]);
  }
  return sh;
}
function detailsTab() {
  const ss = SpreadsheetApp.openById(props().getProperty('SHEET_ID'));
  let sh = ss.getSheetByName('Details');
  if (!sh) { sh = ss.insertSheet('Details'); sh.appendRow(DETAILS_TAB); }
  return sh;
}
/* Key dates for one wedding (all at noon). */
function bkDates(day) {
  const D = day.getTime(), due = D - (Number((VENUE.pricing || {}).balanceDays) || 60) * DAY;
  return { D, due, at: { bal14: due - 14 * DAY, balDue: due, balLate: due + 3 * DAY, details: D - 45 * DAY, headcount: D - 30 * DAY, week: D - 7 * DAY } };
}
const BK_STEPS = ['bal14', 'balDue', 'balLate', 'details', 'headcount', 'week'];
function bkLink(api, key, v) { return execUrl() + '?api=' + api + '&site=' + SITE + '&k=' + encodeURIComponent(key) + '&v=' + v + '&t=' + sign(key + ':booked:' + v); }
function detailsUrl(key) {
  const r = siteRoot();
  return r ? withE(r + 'details.html?site=' + SITE + '&k=' + encodeURIComponent(key) + '&t=' + sign(key + ':details')) : '';
}
function savedDetails(key) {
  const v = detailsTab().getDataRange().getValues();
  for (let i = v.length - 1; i >= 1; i--) if (String(v[i][2]) === String(key) && siteOf({ site: v[i][1] }) === SITE) { const o = { _row: i + 1 }; DETAILS_TAB.forEach((c, j) => { o[c] = v[i][j]; }); return o; }
  return null;
}
/* Find a Booked tab row by its key, for the current venue. */
function bkFind(key) {
  const sh = bkTab(), v = sh.getDataRange().getValues();
  for (let i = 1; i < v.length; i++) if (v[i][0] && addrOf(v[i][3]) && siteOf({ site: v[i][2] }) === SITE && bkKey(v[i]) === String(key)) return { sh, r: v[i], n: i + 1 };
  return null;
}

/* ---------- every 10 minutes (called from tick in Code.gs) ---------- */
function bookedTick() {
  const sh = bkTab(), now = Date.now(), P = props(), fresh = {};
  Object.keys(VENUES).forEach(k => { // the first run with the service on: couples already in the Booked tab skip the welcome
    useVenue(k);
    if (svcOn('booked') && !P.getProperty('BK_SINCE_' + k)) { P.setProperty('BK_SINCE_' + k, String(now)); fresh[k] = true; }
  });
  bkAddBookedLeads(sh);
  const v = sh.getDataRange().getValues();
  for (let i = 1; i < v.length; i++) {
    const r = v[i], email = addrOf(r[3]);
    if (!email || !r[0] || !bkOkDay(r[0])) continue;
    try {
      const site = useVenue(siteOf({ site: r[2] }));
      if (!svcOn('booked')) continue;
      bookedRow(sh, r, i + 1, now, !!fresh[site]);
    } catch (err) { logErr('Booked emails (row ' + (i + 1) + ')', err, String(r[9] || '')); } // one bad row never stops the others
  }
}
/* A lead marked Booked by hand in the Leads sheet (status or outcome, any case or spacing) joins the Booked tab, like markBooked does,
   whatever the booked-couple service setting: the Booked tab is also what blocks the date and sends the thank-you after the wedding. */
function bkAddBookedLeads(sh) {
  const have = new Set(sh.getDataRange().getValues().slice(1).map(r => String(r[9] || '')).filter(Boolean));
  rows().forEach(row => {
    const l = row.lead;
    if (!(l.status === 'Booked' || l.outcome === 'booked') || !l.date || !addrOf(l.email) || have.has(String(l.id))) return;
    useVenue(siteOf(l));
    sh.appendRow(safeRow([l.date, l.name + (l.partner ? ' & ' + l.partner : ''), SITE === 'willow' ? '' : SITE, l.email, true, true, '', '', '', l.id]));
    have.add(String(l.id));
  });
}

function bookedRow(sh, r, n, now, fresh) {
  // n is where the row was when this run read the tab: before the first write it is checked (found again by the couple's key if rows moved)
  let at = 0; const pos = () => { if (!at) { at = bookedRowNow(sh, n, r); if (!at) throw new Error('Booked tab row for ' + bkKey(r) + ' moved or was deleted'); } return at; };
  const set = (c, val) => { sh.getRange(pos(), bkCol(c) + 1).setValue(val); r[bkCol(c)] = val; };
  const get = c => r[bkCol(c)], day = bkDay(r[0]), K = bkDates(day), key = bkKey(r);
  const lead = r[9] ? findLead(String(r[9])) : null;
  if (!lead && (!RECENT || RECENT.sweep || RECENT.ids[String(r[bkCol('bkThread')] || '')])) bkCheckReplies(sh, r, pos()); // only threads that changed lately are opened

  // first time we see this couple: note the day, skip every step whose day has passed
  if (!get('bookedAt')) {
    // added to the Booked tab by hand: a booked couple, never sold to or answered by the assistant. Only this once, so a status the owner changes later stays.
    if (lead && ['Inquiry', 'Reply failed', 'Tour booked', 'Tour requested', 'Toured', 'No-show', 'Cold'].indexOf(lead.lead.status) >= 0)
      update(lead, { status: 'Booked', outcome: 'booked', after: 99, followups: SETTINGS.FOLLOWUP_DAYS.length, lastNote: 'Booked (Booked tab)' });
    set('bookedAt', new Date(now));
    if (K.D < now) { ['welcome'].concat(BK_STEPS).forEach(s => { if (!get(s)) set(s, 'Skipped: wedding passed'); }); return; }
    if (fresh) set('welcome', 'Skipped: booked before this service started');
    BK_STEPS.forEach(s => { if (!get(s) && K.at[s] < now) set(s, fresh ? 'Skipped: before this service started' : 'Skipped: booked after this date'); });
  }
  if (K.D + DAY < now) return; // after the wedding: afterWedding in Code.gs takes over
  if (lead && lead.lead.status !== 'Booked') return; // the owner moved them off Booked by hand (or undid the tap): send nothing
  const stopped = lead && (lead.lead.status === 'Lost' || /Asked us to stop/i.test(String(lead.lead.lastNote || '')));
  const paused = stopped || bkYes(get('paused')) || (lead && BK_LEAD_PAUSES.indexOf(String(lead.lead.paused)) >= 0);
  const paid = bkYes(get('paid')), saved = savedDetails(key), info = { r, key, lead, day, K, paid, saved };

  if (!get('welcome')) {
    if (paused) { set('welcome', 'Skipped: paused'); return; }
    const tapped = lead ? Number(props().getProperty('BKT_' + lead.lead.id)) || 0 : 0;
    if (tapped && now < tapped + BK_UNDO_WAIT) return; // a "They booked" tap: wait so a mistaken tap can be undone before the couple hears anything
    bkSend(sh, r, pos(), 'welcome', info); set('welcome', new Date(now)); return;
  }
  const wrote = Number(props().getProperty('BKW_' + key)) || 0; // when the couple last wrote to us (Code.gs checkReplies / bkCheckReplies)
  let prev = Math.max(get('welcome') instanceof Date ? get('welcome').getTime() : 0, Number(props().getProperty('BKH_' + key)) || 0); // our last email, or the last hold
  for (let j = 0; j < BK_STEPS.length; j++) {
    const s = BK_STEPS[j], at = K.at[s], cur = get(s), ok = cur === BK_OK;
    if (cur instanceof Date) { prev = Math.max(prev, cur.getTime()); continue; }
    if ((cur && !ok) || now < at) continue;
    if (!ok && now > at + BK_GRACE) { set(s, 'Skipped: missed its day'); continue; }
    if (/^bal/.test(s) && paid) { set(s, 'Skipped: paid'); continue; }
    if (s === 'details' && saved) { set(s, 'Skipped: details already in'); continue; }
    if (paused) { set(s, stopped ? 'Skipped: asked us to stop' : 'Skipped: paused'); continue; }
    if (!ok && BK_HOLD.indexOf(s) >= 0 && wrote > prev) { bkHold(sh, r, pos(), s, info, set); return; } // they wrote in since our last email: the owner may have answered it already
    bkSend(sh, r, pos(), s, info); set(s, new Date(now));
    return; // one email per couple per run
  }
}
/* The couple wrote in since our last email, so this step might be out of date (they paid, sent details, changed the count): the owner decides. */
function bkHold(sh, r, n, s, x, set) {
  set(s, BK_HELD); props().setProperty('BKH_' + x.key, String(Date.now())); // one hold per message from them: the steps after it go out as usual
  const t = bkText(s, x), couple = String(r[1] || 'Your couple'), go = bkLink('booked', x.key, 'send-' + s);
  alertOwner('Held for ' + couple + ': ' + t.label, `${couple} wrote to you since our last email, so we held the ${t.label} in case it no longer fits.\n\nWedding: ${fmtDate(iso(x.day))}\nSend it anyway: ${go}\n\nIf you do nothing, it is not sent. The next steps go out as usual.`, null,
    { badge: 'Held', tone: 'info', title: 'We held ' + first(couple) + '\'s ' + t.label, body: 'They wrote to you since our last email, so this one might no longer fit (for example they already paid or sent their details). If you do nothing, it is not sent.',
      facts: [['Couple', couple], ['Wedding', fmtDate(iso(x.day))], ['Email', addrOf(r[3])]], buttons: [{ label: 'Send it anyway', url: go, primary: true }, { label: 'Pause emails to them', url: bkLink('booked', x.key, 'pause') }] });
}

/* Replies to emails we sent outside a lead thread (Booked tab rows with no lead): never answered, the owner is told. */
function bkCheckReplies(sh, r, n) {
  const tid = String(r[bkCol('bkThread')] || '');
  if (!tid) return;
  const th = GmailApp.getThreadById(tid);
  if (!th) return;
  const msgs = th.getMessages(), at = msgs.findIndex(m => m.getId() === String(r[bkCol('bkSeen')]));
  const fresh = msgs.slice(at + 1).filter(m => !ours(m) && !m.isDraft() && !isAutoReply(m) && !byOwner(m.getFrom()));
  sh.getRange(n, bkCol('bkSeen') + 1).setValue(msgs[msgs.length - 1].getId()); r[bkCol('bkSeen')] = msgs[msgs.length - 1].getId();
  if (!fresh.length) return;
  const text = fresh.map(m => stripQuote(m.getPlainBody())).join('\n\n').trim(), who = String(r[1] || 'Your couple').split('&')[0].trim();
  if (!text) return;
  props().setProperty('BKW_' + bkKey(r), String(fresh[fresh.length - 1].getDate().getTime())); // bookedRow holds the next step until the owner OKs it
  const stop = stopMe(text);
  if (stop) { sh.getRange(n, bkCol('paused') + 1).setValue('Asked us to stop'); r[bkCol('paused')] = 'Asked us to stop'; }
  alertOwner((stop ? 'Asked to stop: ' : 'New reply from ') + who, `${who} wrote:\n\n${text}\n\nThey are booked, so this one is yours. Nothing was sent.` + (stop ? ' We stopped the booked-couple emails to them.' : ''), 'reply',
    { badge: stop ? 'Stopped' : 'New reply', tone: stop ? 'info' : undefined, title: first(who) + (stop ? ' asked us to stop' : ' wrote back'),
      body: 'They are booked, so this one is yours. Nothing was sent.' + (stop ? ' We stopped the booked-couple emails to them.' : ' Open it in Gmail to answer.'),
      quote: { who: first(who) + ' wrote', text }, facts: [['Wedding', fmtDate(iso(bkDay(r[0])))], ['Email', addrOf(r[3])]], buttons: gmailButtons('thread', tid) });
}

/* ---------- the emails ---------- */
function bkText(step, x) {
  const V = VENUE, date = fmtDate(iso(x.day)), due = fmtDate(iso(new Date(x.K.due))), now = Date.now();
  const dUrl = detailsUrl(x.key), bdays = Number((V.pricing || {}).balanceDays) || 60;
  const hc = x.saved && Number(x.saved.headcount) > 0 ? Number(x.saved.headcount) : 0;
  const dayOf = () => {
    // A real venue's copy (CLIENT) only ever uses its own facts (VENUE property: arrive, loadIn, dayOf), never the sample venues' lines.
    const d = CLIENT ? { arrive: V.arrive, loadIn: V.loadIn, day: V.dayOf } : Object.assign({}, BOOKED_DAYOF[SITE] || {}, V.arrive ? { arrive: V.arrive } : {}, V.loadIn ? { loadIn: V.loadIn } : {}, V.dayOf ? { day: V.dayOf } : {});
    return [{ title: 'Arrival', text: d.arrive || V.meetSpot || 'We will confirm your arrival time with you before the day.' }, { title: 'Vendor load-in', text: d.loadIn || 'Your vendors can call us to set a load-in time.' },
      { title: 'On the day', text: d.day || '' }, { title: 'Getting here', text: [V.address, V.directions].filter(Boolean).join('. ') }].filter(i => i.text);
  };
  const detailsBtn = label => dUrl ? [{ label: label || 'Share your final details', url: dUrl, primary: true }] : [];
  if (step === 'welcome') {
    const list = [], later = s => !String(x.r[bkCol(s)] || '').startsWith('Skipped');
    if (!x.paid) {
      if (x.K.due > now) list.push({ title: 'Balance due: ' + due, text: 'The rest of your venue fee. We will send a reminder two weeks before.' });
      else list.push({ title: 'Balance due now', text: `Your date is less than ${bdays} days away, so the rest of your venue fee is due now. Just reply if you have any questions about paying.` });
    }
    const detailsNow = !later('details') && !x.saved;
    if (later('details')) list.push({ title: 'Final details: ' + fmtDate(iso(new Date(x.K.at.details))), text: 'A short form for your vendors, timeline and any special requests. We will send the link.' });
    else if (detailsNow) list.push({ title: 'Final details: now', text: 'Your date is close, so the short details form is ready now: your vendors, timeline, guest count and any special requests.' });
    if (later('headcount')) list.push({ title: 'Final headcount: ' + fmtDate(iso(new Date(x.K.at.headcount))), text: 'We will check your final guest count with you.' });
    if (later('week')) list.push({ title: 'One week out: ' + fmtDate(iso(new Date(x.K.at.week))), text: 'Arrival times, vendor load-in and everything for the day itself.' });
    const extra = later('week') ? [] : dayOf();
    return { subject: 'Welcome to ' + V.name, pre: 'Your date is official', badge: 'Booked', title: 'Your date is official',
      body: `Congratulations, and thank you for choosing ${V.name}! ${date} is officially yours.\n\nHere is what happens between now and then, so nothing sneaks up on you. We will email you before each step, and you can reply here any time with questions.`,
      facts: [['Your date', date], ['Where', V.address], ['Questions', V.phone]], list: list.concat(extra), buttons: detailsNow ? detailsBtn() : [], label: 'welcome email' };
  }
  if (step === 'bal14') return { subject: 'Your balance is due in two weeks', pre: 'Your balance is due ' + due, badge: 'Balance reminder', title: 'Your balance is due in two weeks',
    body: `A friendly reminder: the rest of your venue fee for ${date} is due on ${due}, two weeks from today.\n\nIf you have already taken care of it, thank you, and you can ignore this note. Questions about paying? Just reply here and ${V.human} will help.`,
    facts: [['Balance due', due], ['Your date', date]], label: 'balance reminder (2 weeks before)' };
  if (step === 'balDue') return { subject: 'Your balance is due today', pre: 'Your balance is due today', badge: 'Balance due today', title: 'Your balance is due today',
    body: `Just a note that the rest of your venue fee for ${date} is due today.\n\nIf it is already on its way, thank you! If you have any questions about paying, reply here and ${V.human} will help.`,
    facts: [['Balance due', due], ['Your date', date]], label: 'balance due today' };
  if (step === 'balLate') return { subject: 'A quick note about your balance', pre: 'Your balance is still open', badge: 'Balance', title: 'A quick note about your balance',
    body: `Our records show the balance for ${date} is still open. It was due on ${due}.\n\nIf it is already on its way, thank you, and please ignore this note. If something came up, just reply and ${V.human} will sort it out with you.`,
    facts: [['Balance was due', due], ['Your date', date]], label: 'balance still open (3 days after)' };
  if (step === 'details') return { subject: 'Time for your final details', pre: 'Six weeks to go', badge: 'Six weeks to go', title: 'Time for the final details',
    body: `Your wedding is six weeks away! So we can plan the day just right, please share your vendors, your timeline and any special requests.\n\nIt takes about five minutes, and you can change it any time.` + (dUrl ? '' : ' Just reply to this email with the details.'),
    list: [{ title: 'Your vendors', text: 'Caterer, planner, photographer, DJ or band, with how to reach them' }, { title: 'Your timeline', text: 'Ceremony time and the big moments' }, { title: 'Special requests', text: 'Anything we should know or set up' }],
    buttons: detailsBtn(), label: 'final details form (45 days out)' };
  if (step === 'headcount') return { subject: 'Your final headcount', pre: 'Thirty days to go', badge: 'Thirty days to go', title: 'Your final headcount',
    body: hc ? `Thirty days to go! You told us ${hc} guests. If that is still right, there is nothing to do. If it changed, update it with the button below or just reply with the new number.`
      : `Thirty days to go! Please let us know your final guest count, so the tables, chairs and staffing are just right. Use the button below or simply reply with the number.`,
    facts: [['Your date', date], hc ? ['Guests so far', String(hc)] : null].filter(Boolean), buttons: detailsBtn(hc ? 'Update your details' : 'Confirm your headcount'), label: 'final headcount (30 days out)' };
  if (step === 'week') return { subject: 'One week to go', pre: 'Everything for the day itself', badge: 'One week to go', title: 'One week to go',
    body: `${date} is one week away, and we can't wait. Here is everything for the day itself. Please share the load-in note with your vendors.`,
    facts: [['Your date', date], ['Address', V.address], ['Day-of phone', V.phone]], list: dayOf(),
    buttons: [{ label: 'Get directions', url: mapLink(), primary: true }].concat(x.saved ? [] : detailsBtn('Share your final details')), label: 'one week out info' };
  return null;
}

/* Send one step: in the venue's design, in the couple's thread, then a short alert to the owner. */
function bkSend(sh, r, n, step, x) {
  const t = bkText(step, x);
  if (!t) return;
  const name = String(r[1] || '').split('&')[0].trim() || 'there', email = addrOf(r[3]);
  const m = { design: (VENUE.mail || {}).design || 'barn', venue: mailVenue(), kind: 'couple', pre: t.pre, badge: t.badge, title: t.title,
    greeting: 'Hi ' + first(name) + ',', body: t.body, facts: t.facts, list: t.list, signoff: signoff() + ',', signName: signName(), footerNote: SETTINGS.AI.footer ? AI_NOTE : '' };
  if (t.buttons && t.buttons.length) m.buttons = t.buttons.map(b => Object.assign({}, b, { url: /details\.html|google\.com\/maps/.test(b.url) ? b.url : trackUrl(x.key, b.url) }));
  const html = rvMail(m), text = mailText(m);
  let threadId = '';
  if (x.lead) { // the couple's own thread from their first inquiry
    const l = x.lead.lead, subj = String(l.subject || ('Your date at ' + VENUE.name));
    const res = sendMail(l.email || email, 'Re: ' + subj, text, html, l.threadId ? { threadId: String(l.threadId), msgId: String(l.msgId) } : null);
    if (!l.threadId && res.threadId) update(x.lead, { threadId: res.threadId, msgId: res.msgId, subject: subj });
    if (res.id) update(x.lead, { lastNote: 'Booked: ' + t.label + ' sent', lastSent: Date.now() });
    threadId = l.threadId || res.threadId || '';
  } else {
    const tid = String(r[bkCol('bkThread')] || ''), subj = 'Your wedding at ' + VENUE.name;
    const res = sendMail(email, tid ? 'Re: ' + subj : subj, text, html, tid ? { threadId: tid, msgId: String(r[bkCol('bkMsgId')] || '') } : null);
    if (!tid && res.threadId) { sh.getRange(n, bkCol('bkThread') + 1).setValue(res.threadId); sh.getRange(n, bkCol('bkMsgId') + 1).setValue(res.msgId || ''); r[bkCol('bkThread')] = res.threadId; r[bkCol('bkMsgId')] = res.msgId || ''; }
    if (res.id) { sh.getRange(n, bkCol('bkSeen') + 1).setValue(res.id); r[bkCol('bkSeen')] = res.id; }
    threadId = tid || res.threadId || '';
  }
  // short owner alert
  const couple = String(r[1] || name), balance = /^bal/.test(step) || (step === 'welcome' && !x.paid);
  const btns = [];
  if (balance && !x.paid) btns.push({ label: 'Mark balance paid', url: bkLink('booked', x.key, 'paid'), primary: true });
  btns.push({ label: 'Pause emails to them', url: bkLink('booked', x.key, 'pause') });
  alertOwner('Sent to ' + couple + ': ' + t.label, `We sent ${couple} the ${t.label}.\n\nWedding: ${fmtDate(iso(x.day))}` + (balance && !x.paid ? `\nBalance due: ${fmtDate(iso(new Date(x.K.due)))}\nMark the balance paid: ${bkLink('booked', x.key, 'paid')}` : '') +
    `\nPause these emails: ${bkLink('booked', x.key, 'pause')}\n\nIf they reply, it comes to you. The assistant never answers booked couples.`, null,
    { badge: 'Booked couple', tone: 'good', title: 'Sent ' + first(couple) + ' the ' + t.label, body: 'If they reply, it comes to you. The assistant never answers booked couples.',
      facts: [['Couple', couple], ['Wedding', fmtDate(iso(x.day))], ['Balance', x.paid ? 'Paid' : 'Due ' + fmtDate(iso(new Date(x.K.due)))], ['Email', email]],
      buttons: btns.concat(gmailButtons('thread', threadId).map(b => Object.assign({}, b, { primary: false }))) });
}

/* ---------- web: owner links (?api=booked) and the details page (?api=details) ---------- */
function bookedGet(q) {
  const json = o => ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
  if (q.api === 'details') return json(withMsg(detailsInfo(q.k, q.t)));
  const r = bookedAct(q.k, q.v, q.t);
  return page(r.kind, r.title, r.msg);
}
function bookedAct(key, v, token) {
  const bad = { kind: 'oops', title: 'That link doesn\'t look right', msg: 'Open the Booked tab of your lead sheet to change this couple.' };
  const step = /^send-/.test(String(v)) ? String(v).slice(5) : '';
  if (!key || (['paid', 'pause', 'resume'].indexOf(v) < 0 && BK_HOLD.indexOf(step) < 0) || token !== sign(key + ':booked:' + v)) return bad;
  const f = bkFind(key);
  if (!f) return { kind: 'oops', title: 'Couple not found', msg: 'They may have been removed from the Booked tab.' };
  const who = first(String(f.r[1] || '').split('&')[0]);
  if (step) {
    const c = f.sh.getRange(f.n, bkCol(step) + 1);
    if (c.getValue() !== BK_HELD) return { kind: 'ok', title: 'Already handled', msg: 'That email is no longer held: it says "' + (c.getValue() instanceof Date ? 'sent' : c.getValue() || 'waiting') + '" in the Booked tab.' };
    c.setValue(BK_OK);
    return { kind: 'ok', title: 'Sending it', msg: `The held email goes to ${who} within a few minutes.` };
  }
  if (v === 'paid') {
    if (!bkYes(f.r[bkCol('paid')])) f.sh.getRange(f.n, bkCol('paid') + 1).setValue('Paid ' + iso(new Date()));
    return { kind: 'ok', title: 'Marked as paid', msg: `${who}'s balance is marked paid. No more balance reminders go to them.` };
  }
  if (v === 'pause') {
    f.sh.getRange(f.n, bkCol('paused') + 1).setValue('Paused by owner ' + iso(new Date()));
    return { kind: 'ok', title: 'Paused for ' + who, msg: `No more booked-couple emails go to ${who}. To start them again, clear "paused" in the Booked tab. The thank-you after the wedding still goes out.` };
  }
  f.sh.getRange(f.n, bkCol('paused') + 1).setValue('');
  return { kind: 'ok', title: 'Back on for ' + who, msg: 'The booked-couple emails start again from the next step.' };
}
/* What details.html needs to show the form: the venue, the couple and anything they already sent. */
function detailsInfo(key, token) {
  if (!key || token !== sign(key + ':details')) return { ok: false, error: 'That link doesn\'t look right. Reply to our email and we will send it again.' };
  const f = bkFind(key);
  if (!f) return { ok: false, error: 'We couldn\'t find your booking. Reply to our email and we will sort it out.' };
  const s = savedDetails(key) || {}, lead = f.r[9] ? findLead(String(f.r[9])) : null, day = bkDay(f.r[0]);
  const split = x => { const p = String(x || '').split(' | '); return { name: p[0] || '', contact: p.slice(1).join(' | ') }; };
  const out = { ok: true, site: SITE, venue: { name: VENUE.name, tagline: VENUE.tagline, phone: VENUE.phone, colors: VENUE.colors }, couple: String(f.r[1] || ''), date: fmtDate(iso(day)),
    by: fmtDate(iso(new Date(day.getTime() - 30 * DAY))), saved: !!s.updated,
    d: { headcount: s.headcount || (lead && lead.lead.guests) || '', ceremony: s.ceremony || '', otherVendors: s.otherVendors || '', timeline: s.timeline || '', requests: s.requests || '' } };
  BK_VENDORS.forEach(([k]) => { out.d[k] = split(s[k]); });
  return out;
}
/* details.html posts { api:'details', site, k, t, d:{ headcount, ceremony, caterer:{name,contact}, ..., otherVendors, timeline, requests } } */
function saveDetails(p) {
  p = p || {}; useVenue(p.site);
  if (!p.k || p.t !== sign(p.k + ':details')) return { ok: false, error: 'That link doesn\'t look right. Reply to our email and we will send it again.' };
  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    const f = bkFind(p.k);
    if (!f) return { ok: false, error: 'We couldn\'t find your booking. Reply to our email and we will sort it out.' };
    const d = p.d || {}, hcRaw = String(d.headcount == null ? '' : d.headcount).replace(/[^\d]/g, ''), hc = hcRaw ? Math.min(5000, Number(hcRaw)) : '';
    const vend = k => { const x = d[k] || {}; const nm = clean(x.name, 120), ct = clean(x.contact, 160); return nm || ct ? nm + (ct ? ' | ' + ct : '') : ''; };
    const row = { updated: new Date(), site: SITE === 'willow' ? '' : SITE, key: String(p.k), couple: String(f.r[1] || ''), email: addrOf(f.r[3]), date: iso(bkDay(f.r[0])), headcount: hc,
      ceremony: clean(d.ceremony, 60), otherVendors: clean(d.otherVendors, 600), timeline: String(d.timeline || '').replace(/\r/g, '').trim().slice(0, 2500), requests: String(d.requests || '').replace(/\r/g, '').trim().slice(0, 2500) };
    BK_VENDORS.forEach(([k]) => { row[k] = vend(k); });
    if (!row.headcount && !BK_VENDORS.some(([k]) => row[k]) && !row.timeline && !row.requests && !row.ceremony && !row.otherVendors) return { ok: false, error: 'Please fill in at least one thing before you send.' };
    const sh = detailsTab(), old = savedDetails(p.k), vals = DETAILS_TAB.map(c => row[c] === undefined ? '' : row[c]);
    if (old) sh.getRange(old._row, 1, 1, vals.length).setValues([safeRow(vals)]); else sh.appendRow(safeRow(vals));
    f.sh.getRange(f.n, bkCol('detailsIn') + 1).setValue(new Date());
    const who = row.couple || 'Your couple', facts = [['Wedding', fmtDate(row.date)], ['Guests', row.headcount ? String(row.headcount) : ''], ['Ceremony', row.ceremony]]
      .concat(BK_VENDORS.map(([k, label]) => [label, row[k].replace(' | ', ', ')])).concat([['Other vendors', row.otherVendors]]);
    const list = [row.timeline ? { title: 'Timeline', text: row.timeline } : null, row.requests ? { title: 'Special requests', text: row.requests } : null].filter(Boolean);
    const plain = facts.filter(x => x[1]).map(x => x[0] + ': ' + x[1]).concat(list.map(x => x.title + ':\n' + x.text)).join('\n\n');
    alertOwner((old ? 'Updated final details: ' : 'Final details from ') + who, `${who} ${old ? 'updated' : 'sent'} their final details.\n\n${plain}\n\nEverything is in the Details tab of your lead sheet.`, null,
      { badge: old ? 'Details updated' : 'Final details', tone: 'good', title: first(who.split('&')[0]) + (old ? ' updated their final details' : ' sent their final details'),
        body: 'Everything is also saved in the Details tab of your lead sheet.', facts, list, buttons: sheetButtons() });
    return { ok: true, updated: !!old, title: 'Thank you!', msg: 'Your details are with ' + VENUE.human + '. You can come back to this page any time to change them.' };
  } finally { lock.releaseLock(); }
}
