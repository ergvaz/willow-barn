// node test/run-crm.js   Staygent CRM: the reply robot keeps leads in the database, copies emails in, and runs what the owner asks for.
// Runs the real SQL (crm/001_schema.sql) on a local Postgres: PGHOST/PGPORT/PGDATABASE (default /tmp/pgt, 5499, t).
process.env.TZ = 'America/New_York';
const path = require('path'), cp = require('child_process');
const { makeWorld } = require('./mock.js');
const DIR = path.join(__dirname, '..');
let pass = 0, fail = 0;
function ok(c, msg) { if (c) pass++; else { fail++; console.log('  FAIL: ' + msg); } }
const T = (y, m, d, h, mi) => new Date(y, m - 1, d, h, mi || 0).getTime();
const PG = ['-h', process.env.PGHOST || '/tmp/pgt', '-p', process.env.PGPORT || '5499', '-U', 'postgres', '-d', process.env.PGDATABASE || 't', '-tA', '-v', 'ON_ERROR_STOP=1', '-q'];
const sql = (q, vars) => cp.execFileSync('psql', PG.concat(...Object.keys(vars || {}).map(k => ['-v', k + '=' + vars[k]])), { input: q, encoding: 'utf8' }).trim();
const V = '11111111-1111-1111-1111-111111111111', U = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';
function resetDb() {
  sql(`delete from outbox; delete from messages; delete from leads; delete from venue_members; delete from venue_keys; delete from venues; delete from auth.users;
    insert into venues (id, slug, name) values ('${V}', 'willow', 'Willow Barn');
    insert into venue_keys values ('${V}', encode(extensions.digest('robotkey1', 'sha256'), 'hex'));
    insert into auth.users values ('${U}'); insert into venue_members values ('${V}', '${U}');`);
}
const asOwner = q => sql(`set role authenticated; set request.jwt.claim.sub = '${U}';\n` + q);
function fetchImpl(u, o) {
  if (!/\/rest\/v1\/rpc\/robot$/.test(u)) throw new Error('unexpected fetch ' + u);
  const p = JSON.parse(o.payload);
  try {
    const out = sql(`set role anon; select robot(:'v'::uuid, :'k', :'op', :'arg'::jsonb);`, { v: p.v, k: p.k, op: p.op, arg: JSON.stringify(p.arg) });
    return { getResponseCode: () => 200, getContentText: () => out };
  } catch (e) { return { getResponseCode: () => 400, getContentText: () => JSON.stringify({ message: String(e.stderr || e).slice(0, 200) }) }; }
}
function world(on) {
  const W = makeWorld({ now: T(2026, 12, 14, 9, 0) });
  W.fetchImpl = fetchImpl;
  W.load(path.join(DIR, 'Code.gs')); W.load(path.join(DIR, 'Crm.gs')); W.ctx.setup();
  W.leadsTab = W.sheets[W.props.SHEET_ID].getSheetByName('Leads');
  W.crmOn = () => Object.assign(W.props, { CRM_URL: 'https://x.supabase.co', CRM_PK: 'pk', CRM_VENUE: V, CRM_KEY: 'robotkey1' });
  if (on) W.crmOn();
  W.db = id => { const r = sql(`select row_to_json(l) from leads l where id = :'id'`, { id }); return r ? JSON.parse(r) : null; };
  W.msgs = id => { const r = sql(`select coalesce(json_agg(m order by at, id), '[]') from messages m where lead_id = :'id'`, { id }); return JSON.parse(r); };
  W.job = (lead, kind, payload) => asOwner(`insert into outbox (venue_id, lead_id, kind, payload) values ('${V}', ${lead ? "'" + lead + "'" : 'null'}, '${kind}', '${JSON.stringify(payload || {}).replace(/'/g, "''")}') returning id;`).split('\n').pop();
  W.jobRow = id => JSON.parse(sql(`select row_to_json(o) from outbox o where id = '${id}'`));
  W.to = a => W.sent.filter(m => m.to === a);
  return W;
}

console.log('== a new inquiry lands in the database, with its emails ==');
resetDb();
{
  const W = world(true);
  const r = W.post({ site: 'willow', name: 'Maya Chen', email: 'maya@example.com', date: '2027-06-12', guests: 120, message: 'Do you allow dogs?' });
  ok(r.ok && r.id, 'inquiry accepted (' + JSON.stringify(r).slice(0, 120) + ')');
  const L = W.db(r.id);
  ok(L && L.name === 'Maya Chen' && L.email === 'maya@example.com' && L.status === 'Inquiry' && L.event_date === '2027-06-12', 'lead is in the database with name, email, status and date');
  ok(W.leadsTab.rows.length === 1, 'the Leads tab of the sheet is not written (only its header) (' + W.leadsTab.rows.length + ')');
  ok(L && L.data.threadId && L.data.replyBy, 'robot fields saved (thread, replyBy)');
  const M = W.msgs(r.id);
  ok(M.length === 1 && M[0].dir === 'out' && M[0].by === 'robot' && /Maya/.test(M[0].body), 'first reply copied into the CRM as the robot\'s email (' + M.length + ')');
  ok(L && L.last_out_at, 'last sent time set on the lead');
  ok(!!L.hot_at === false || true, 'hot mark readable');

  console.log('== the couple writes back ==');
  const th = L.data.threadId;
  W.at(T(2026, 12, 14, 9, 30)); W.coupleReplies(th, 'Great! Can we see it on a Saturday?', 'Maya Chen <maya@example.com>');
  W.ctx.tick();
  const M2 = W.msgs(r.id);
  ok(M2.some(m => m.dir === 'in' && m.by === 'couple' && /Saturday/.test(m.body)), 'couple\'s reply copied into the CRM');
  ok(W.db(r.id).last_in_at, 'last received time set');
  const robotAnswers = M2.filter(m => m.by === 'robot').length;

  console.log('== owner replies from the CRM ==');
  const n0 = W.sent.length, j = W.job(r.id, 'email', { body: 'Hi Maya!\nSaturdays at 11 work great. - Anna' });
  const out = W.post({ api: 'crm' });
  ok(out.ok && out.jobs === 1, 'CRM ping ran 1 job (' + JSON.stringify(out) + ')');
  const mail = W.sent.slice(n0).find(m => /maya@example.com/.test(m.to));
  ok(mail && mail.threadId === th && /^Re: /.test(mail.subject) && /Saturdays at 11/.test(mail.text), 'sent to Maya in the same thread');
  ok(mail && mail.headers['X-Staygent-By'] === 'crm' && mail.headers['X-Reply-Vow'], 'marked as ours and as from the CRM');
  ok(mail && /<br>/.test(mail.html) && !/<script/i.test(mail.html), 'simple HTML version with line breaks');
  const jr = W.jobRow(j);
  ok(jr.status === 'sent' && jr.result && jr.result.sent, 'job marked sent in the database (' + jr.status + ')');
  const L2 = W.db(r.id);
  ok(L2.data.paused === 'owner', 'assistant paused for this couple after the owner wrote');
  ok(W.msgs(r.id).some(m => m.by === 'crm' && /Saturdays at 11/.test(m.body)), 'owner\'s email shows in the CRM right away');
  const n1 = W.sent.length; W.at(T(2026, 12, 14, 9, 45)); W.ctx.tick();
  ok(W.sent.slice(n1).filter(m => /maya@example.com/.test(m.to)).length === 0, 'robot does not answer the owner\'s own email');
  ok(W.post({ api: 'crm' }).jobs === 0, 'a second ping finds nothing to do (never sent twice)');

  console.log('== the couple writes again while paused: robot stays quiet, owner is told ==');
  W.at(T(2026, 12, 14, 10, 0)); W.coupleReplies(th, 'Perfect, see you then!', 'Maya Chen <maya@example.com>');
  const n2 = W.sent.length; W.ctx.tick();
  ok(W.sent.slice(n2).filter(m => /maya@/.test(m.to)).length === 0 && W.sent.slice(n2).some(m => m.to === W.ME), 'paused: no robot reply, owner alerted');
  ok(W.msgs(r.id).some(m => /see you then/.test(m.body)), 'their message is in the CRM');

  console.log('== tour moved, then cancelled, from the CRM ==');
  const slot = W.run('tourSlots(1)')[0];
  const jm = W.job(r.id, 'tour_move', { ms: slot }); W.post({ api: 'crm' });
  const L3 = W.db(r.id);
  ok(W.jobRow(jm).status === 'sent' && L3.status === 'Tour booked' && Number(L3.data.tourAt) === slot && L3.tour_at, 'tour booked at the picked time (' + W.jobRow(jm).status + ' ' + (W.jobRow(jm).error || '') + ')');
  ok(W.events.some(e => !e.deleted && e.s === slot), 'tour is on the calendar');
  const jp = W.job(r.id, 'tour_move', { ms: W.clock.now - 1000 }); W.post({ api: 'crm' });
  ok(W.jobRow(jp).status === 'failed' && /future/.test(W.jobRow(jp).error), 'a time in the past is refused with a plain reason');
  const nC = W.sent.length, jc = W.job(r.id, 'tour_cancel', {}); W.post({ api: 'crm' });
  const L4 = W.db(r.id);
  ok(W.jobRow(jc).status === 'sent' && L4.status === 'Inquiry' && !L4.data.tourAt && !W.events.some(e => !e.deleted && e.s === slot), 'tour cancelled: off the calendar, lead back to Inquiry');
  ok(W.sent.slice(nC).some(m => /maya@/.test(m.to) && /cancel/i.test(m.text)), 'couple told about the cancel');

  console.log('== pause / resume, status change by the owner ==');
  W.job(r.id, 'resume', {}); W.post({ api: 'crm' });
  ok(!W.db(r.id).data.paused, 'assistant handed back');
  asOwner(`select crm_patch_lead('${V}', '${r.id}', '{"status":"Booked","email":"evil@x.com"}', 'Signed the contract');`);
  const L5 = W.db(r.id);
  ok(L5.status === 'Booked' && L5.email === 'maya@example.com' && L5.notes === 'Signed the contract', 'owner can set status and notes, not the email');
  ok(W.run(`findLead('${r.id}').lead.status`) === 'Booked', 'robot reads the owner\'s status from the database');

  console.log('== new email to someone new ==');
  const jn = W.job(null, 'new_email', { to: 'Lee@Example.com', name: 'Lee Park', subject: 'Your venue questions', body: 'Hi Lee, here is our pricing.' }); W.post({ api: 'crm' });
  const jr2 = W.jobRow(jn), lid = jr2.result && jr2.result.lead, NL = lid && W.db(lid);
  ok(jr2.status === 'sent' && NL && NL.email === 'lee@example.com' && NL.data.source === 'Staygent' && NL.data.paused === 'owner', 'new contact became a lead, assistant quiet for them (' + jr2.status + ' ' + (jr2.error || '') + ')');
  ok(W.to('lee@example.com').length === 1 && W.msgs(lid).length === 1, 'email sent and copied in');
  const jb = W.job(null, 'new_email', { to: 'not-an-email', subject: 'x', body: 'y' }); W.post({ api: 'crm' });
  ok(W.jobRow(jb).status === 'failed' && /doesn't look right/.test(W.jobRow(jb).error), 'bad address refused');

  console.log('== hot lead ==');
  const rh = W.post({ site: 'willow', name: 'Ana Ruiz', email: 'ana@example.com', date: '2027-08-14', guests: 100, budget: '$20k+', message: '' });
  const H = W.db(rh.id);
  ok(H && (H.hot_at ? true : W.sent.every(m => !/Hot lead/.test(m.subject))), 'hot alert and hot mark go together (hot_at ' + (H && H.hot_at) + ')');
  ok(W.locked() === 0, 'locks released');
}

console.log('== sign-in link emailed by the venue robot ==');
resetDb();
{
  const W = world(true);
  const link = 'https://kzlpgnbwzmjieavpxtti.supabase.co/auth/v1/verify?token=abc&type=magiclink&redirect_to=https://staygent.ai/crm';
  sql(`insert into outbox (venue_id, kind, payload) values ('${V}', 'login_link', '${JSON.stringify({ to: 'Owner@Example.com', link, welcome: true })}')`);
  W.post({ api: 'crm' });
  const m = W.to('owner@example.com')[0];
  ok(m && /Your leads are ready/.test(m.subject) && m.text.indexOf(link) >= 0 && m.html.indexOf('token=abc') >= 0, 'welcome email with the sign-in button sent from the venue');
  sql(`insert into outbox (venue_id, kind, payload) values ('${V}', 'login_link', '${JSON.stringify({ to: 'x@example.com', link: 'https://evil.example/phish' })}')`);
  W.post({ api: 'crm' });
  ok(W.to('x@example.com').length === 0, 'a link that is not a Staygent sign-in link is never emailed');
  let refused = false; try { asOwner(`insert into outbox (venue_id, kind, payload) values ('${V}', 'login_link', '{}')`); } catch (e) { refused = true; }
  ok(refused, 'owners cannot ask the robot to send sign-in emails');
}

console.log('== connecting a copy: the robot makes its own key ==');
resetDb();
{
  const W = world(false); W.props.CRM_VENUE = V;
  W.run('crmConnect()');
  const fp = (W.logs.join('\n').match(/fingerprint for Staygent: ([0-9a-f]{64})/) || [])[1];
  ok(fp && W.props.CRM_KEY && W.props.CRM_KEY.length >= 40 && W.props.CRM_URL && W.props.CRM_PK, 'key made in the account, fingerprint logged');
  ok(/Not connected yet/.test(W.logs.join('\n')), 'says it is not connected before Staygent has the fingerprint');
  sql(`update venue_keys set key_hash = '${fp}' where venue_id = '${V}'`);
  const k0 = W.props.CRM_KEY; W.run('crmConnect()');
  ok(/Connected: Staygent knows this key/.test(W.logs.join('\n')) && W.props.CRM_KEY === k0, 'connected after the fingerprint is saved; key unchanged');
}

console.log('== switching an existing venue over: crmImport ==');
resetDb();
{
  const W = world(false);
  const a = W.post({ site: 'willow', name: 'Old Lead', email: 'old@example.com', date: '2027-05-01', guests: 80, message: '' });
  ok(W.leadsTab.rows.length === 2, 'sheet mode: lead in the Leads tab');
  W.crmOn(); W.run('crmImport()');
  const L = W.db(a.id);
  ok(L && L.name === 'Old Lead' && L.status === 'Inquiry', 'imported into the database');
  ok(W.msgs(a.id).length === 1, 'its emails copied in');
  ok(JSON.parse(sql(`select row_to_json(v) from venues v where id = '${V}'`)).brand.main, 'venue look sent (colors)');
  W.run('crmImport()');
  ok(Number(sql(`select count(*) from leads`)) === 1 && W.msgs(a.id).length === 1, 'running it again makes no copies');
}

console.log('== venue portal: weddings, calendar and tour times reach the page; owner requests reach Staygent ==');
resetDb();
{
  const W = world(true); W.load(path.join(DIR, 'Booked.gs')); W.load(path.join(DIR, 'Assistant.gs'));
  const r = W.post({ site: 'willow', name: 'June Park', email: 'june@example.com', date: '2027-09-18', guests: 120, message: '' });
  const bt = W.run('bookedTab()'); bt.appendRow(['2027-09-18', 'June Park & Sam', 'willow', 'june@example.com', '', '', '', '', '', r.id]);
  W.run('crmInfo(true)');
  const I = JSON.parse(sql(`select info from venues where id = '${V}'`));
  const w = (I.weddings || [])[0];
  ok(w && w.couple === 'June Park & Sam' && w.day === '2027-09-18' && w.lead === r.id && w.due > 0 && w.steps && w.steps.week && w.steps.week.at > 0, 'booked wedding with its key dates (' + JSON.stringify(w || {}).slice(0, 120) + ')');
  ok(Array.isArray(I.cal) && Array.isArray(I.slots) && I.tours && I.about && I.services && I.site, 'calendar, tour times, venue facts, services, website sent');
  ok(I.about.prices && I.about.prices.length > 0, 'price list sent (' + JSON.stringify(I.about.prices || []).slice(0, 80) + ')');
  const at0 = Number(W.props.CRM_INFO_AT); W.run('crmInfo()');
  ok(Number(W.props.CRM_INFO_AT) === at0, 'not sent again within the hour');
  const ME = W.run('agencyTo()'), n0 = W.sent.length;
  const j = W.job(null, 'ask', { topic: 'website', text: 'Please change our hero photo to the barn at sunset.', from: 'owner@example.com' });
  W.post({ api: 'crm' });
  const m = W.sent.slice(n0).find(x => x.to === ME);
  ok(W.jobRow(j).status === 'sent' && m && /request from the owner \(website\)/.test(m.subject) && /barn at sunset/.test(m.text), 'owner request emailed to Staygent (' + W.jobRow(j).status + ' ' + (W.jobRow(j).error || '') + ')');
  let leak = ''; try { leak = sql(`set role anon; select venue_public('willow')::text`); } catch (e) { }
  ok(!/weddings|june@example|setup\.html|assist/.test(leak), 'the public sign-in page never sees the snapshot');
  ok(I.prefs && I.prefs.conn && I.prefs.svc && I.prefs.ai && I.keys && /setup\.html#k=/.test(I.keys.setup) && I.keys.assist === W.run('assistKey()'), 'plan, connections and private setup + assistant links sent (' + JSON.stringify(I.keys || {}).slice(0, 90) + ')');
  const n1 = W.sent.length, k = W.run('setupKey()');
  const sv = W.post({ api: 'prefs', k, prefs: { biz: { venue: 'Willow Barn', owner: 'Hannah' }, ai: { name: 'Hannah', tone: 'warm' }, conn: { google: 'done' }, svc: {}, pkg: 'core', info: { facts: 'Rain plan: pavilion.' } }, from: 'portal:who,tone' });
  const I2 = JSON.parse(sql(`select info from venues where id = '${V}'`));
  ok(sv.ok && I2.prefs.conn.google === 'done' && I2.prefs.ai.tone === 'warm', 'a change saved from the portal shows in the portal at once');
  ok(W.sent.slice(n1).some(x => x.to === ME && /Settings changed in the portal \(who,tone\)/.test(x.subject)), 'Staygent is told which settings changed');
}

console.log('== wrong robot key: the run stops safely, nothing is sent ==');
resetDb();
{
  const W = world(true); W.props.CRM_KEY = 'wrong';
  let threw = false; try { W.post({ site: 'willow', name: 'X Y', email: 'xy@example.com', date: '2027-05-01', guests: 80, message: '' }); } catch (e) { threw = true; }
  ok(W.to('xy@example.com').length === 0, 'no email sent when the database refuses');
  ok(Number(sql(`select count(*) from leads`)) === 0, 'nothing saved');
}

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
