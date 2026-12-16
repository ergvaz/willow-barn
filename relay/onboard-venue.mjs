#!/usr/bin/env node
/* Staygent: sign one venue up for texting on Twilio, start to finish.  (Built Dec 16. NOT used yet: texting is on hold.)
 *
 *   node relay/onboard-venue.mjs <venue.json>            dry run (default): prints every step, calls nothing
 *   node relay/onboard-venue.mjs <venue.json> --live     does the next steps for real, then stops where Twilio has to review
 *
 * Run it again whenever you like: it remembers what is done (state file, outside the repo) and carries on
 * from there. The usual rhythm: run once (profile + brand go to review), run again a few days later
 * (campaign goes to review once the brand is approved), run a third time (prints the settings to paste).
 *
 * What it does, in order (Twilio's "ISV" path: Staygent's account holds a sub-account per venue, Staygent pays):
 *   1. a sub-account "Staygent - <venue>"                     6. the venue's A2P messaging profile, sent to review
 *   2. a local number near the venue (calls go to the relay)  7. the venue's brand, sent to review (uses THEIR EIN)
 *   3. a Messaging Service (texts in go to the relay)         8. the campaign (reminder texts), once the brand is approved
 *   4. the venue's business profile, sent to review           9. prints the relay + engine settings to paste
 *   5. (Staygent's own primary profile is linked to it)
 *
 * Settings (environment):
 *   TWILIO_SID, TWILIO_TOKEN   Staygent's main Twilio account (never a venue's)
 *   PRIMARY_PROFILE            Staygent's approved primary customer profile, BU...  (needs Staygent's EIN, once)
 *   RELAY_URL                  the relay's address, e.g. https://staygent-relay.<you>.workers.dev
 *   STATE_DIR                  where to remember progress (default ~/.staygent/texting). Holds the sub-account key: keep it private.
 *
 * venue.json (see relay/venue-texting.example.json):
 *   site, name, legalName, ein, businessType, website, social, email, address{street,city,region,postal},
 *   rep{first,last,email,phone,title}, areaCode, termsUrl, privacyUrl, bookUrl
 */
import fs from 'fs'; import os from 'os'; import path from 'path';

const POLICY_CUSTOMER = 'RNdfbf3fae0e1107f8aded0e7cead80bf5'; // Twilio: secondary customer profile rules (fixed value from Twilio's docs)
const POLICY_A2P = 'RNb0d4771c2c98518d916a3d4cd70a8f8b';      // Twilio: A2P messaging profile rules (fixed value from Twilio's docs)
const API = 'https://api.twilio.com/2010-04-01', HUB = 'https://trusthub.twilio.com/v1', MSG = 'https://messaging.twilio.com/v1';
const BUSINESS_TYPES = ['Sole Proprietorship', 'Partnership', 'Corporation', 'Co-operative', 'Limited Liability Corporation', 'Non-profit Corporation'];

/* ---------- checks on the venue file, before anything is sent ---------- */
export function venueProblems(v) {
  const p = [], has = x => typeof x === 'string' && x.trim().length > 0;
  if (!/^[a-z0-9-]{2,30}$/.test(v.site || '')) p.push('site: short lowercase id, like "willow"');
  ['name', 'legalName', 'website', 'email', 'termsUrl'].forEach(k => { if (!has(v[k])) p.push(k + ' is missing'); });
  if (!/^\d{2}-?\d{7}$/.test(String(v.ein || ''))) p.push('ein: the venue\'s own 9-digit EIN (12-3456789). Carriers check it against the legal name.');
  if (BUSINESS_TYPES.indexOf(v.businessType) < 0) p.push('businessType: one of ' + BUSINESS_TYPES.join(', '));
  if (v.businessType === 'Sole Proprietorship') p.push('businessType: a sole proprietor can\'t use this path (Twilio has a separate sole-proprietor flow, 1 number, low limits)');
  const a = v.address || {}; ['street', 'city', 'region', 'postal'].forEach(k => { if (!has(a[k])) p.push('address.' + k + ' is missing'); });
  const r = v.rep || {}; ['first', 'last', 'email', 'phone', 'title'].forEach(k => { if (!has(r[k])) p.push('rep.' + k + ' is missing (the owner, as the authorized contact)'); });
  if (r.phone && !/^\+1\d{10}$/.test(r.phone)) p.push('rep.phone: +1 and 10 digits');
  if (v.website && !/^https:\/\//.test(v.website)) p.push('website: must start with https://');
  return p;
}

/* ---------- the campaign words carriers read (matches engine/Texting.gs SMS_WORDS) ---------- */
export function campaignCopy(v) {
  const n = v.name, owner = (v.rep && v.rep.first) || 'the owner';
  return {
    Description: `${n} is a wedding and event venue. It sends tour reminders (the day before and 2 hours before a booked venue tour) to couples who asked for text reminders, and one reply to a missed call to the venue's phone.`,
    MessageFlow: `Couples opt in on ${n}'s inquiry and tour booking form at ${v.bookUrl || v.website} by ticking an unticked box: "Text me tour reminders". The box links to the texting terms at ${v.termsUrl}, which state message frequency (about 2 messages per tour), "Msg & data rates may apply", Reply STOP to opt out, HELP for help, and that consent is not a condition of booking. A caller who phones ${n} and is not answered gets one text replying to their call; that text offers no marketing and they can reply STOP.`,
    MessageSamples: [
      `${n}: your tour is tomorrow at 2:00 PM. To move it, use the link in our email. Reply STOP to opt out.`,
      `${n}: see you at 2:00 PM today! Reply STOP to opt out.`,
      `${n} here, sorry we missed your call! We'll call you back, or reply here with your email. Reply STOP to opt out.`,
      `Thanks! This number only sends reminders. ${owner} answers by email, or call the venue. Reply STOP to opt out.`
    ],
    UsAppToPersonUsecase: v.usecase || 'LOW_VOLUME',
    HasEmbeddedLinks: 'true', HasEmbeddedPhone: 'true',
    OptOutKeywords: ['STOP'], HelpKeywords: ['HELP'],
    HelpMessage: `${n}: tour reminders. Questions? Reply to our email or call the venue. Reply STOP to opt out. Msg & data rates may apply.`,
    OptOutMessage: `${n}: you won't get any more texts from this number. Reply START to get them again.`,
    PrivacyPolicyUrl: v.privacyUrl || 'https://staygent.ai/privacy', TermsAndConditionsUrl: v.termsUrl
  };
}

/* ---------- a tiny Twilio client (form posts, basic auth) ---------- */
function client(sid, token, doFetch, log) {
  const auth = 'Basic ' + Buffer.from(sid + ':' + token).toString('base64');
  const call = async (method, url, params) => {
    const body = new URLSearchParams();
    Object.entries(params || {}).filter(([, x]) => x !== undefined && x !== null).forEach(([k, x]) => (Array.isArray(x) ? x : [x]).forEach(y => body.append(k, typeof y === 'object' ? JSON.stringify(y) : String(y))));
    const u = method === 'GET' && params ? url + '?' + body.toString() : url;
    log(method + ' ' + u.replace(/\/Accounts\/AC\w+/, '/Accounts/<account>'));
    const r = await doFetch(u, { method, headers: { Authorization: auth, ...(method === 'POST' ? { 'Content-Type': 'application/x-www-form-urlencoded' } : {}) }, body: method === 'POST' ? body.toString() : undefined });
    const text = await r.text(); let j; try { j = JSON.parse(text); } catch (e) { j = { raw: text }; }
    if (r.status >= 400) { const e = new Error('Twilio said ' + r.status + ': ' + (j.message || text).slice(0, 300)); e.status = r.status; e.body = j; throw e; }
    return j;
  };
  return { sid, post: (u, p) => call('POST', u, p), get: (u, p) => call('GET', u, p) };
}

/* ---------- a stand-in Twilio for dry runs and tests: answers like Twilio, changes nothing ---------- */
export function fakeTwilio(opts) {
  opts = opts || {}; let n = 0; const calls = [];
  const id = p => p + String(++n).padStart(32 - p.length + 2, '0').slice(-32);
  const res = (x, s) => ({ status: s || 200, text: async () => JSON.stringify(x) });
  const fetch = async (url, o) => {
    calls.push({ url, method: o.method, body: o.body ? Object.fromEntries(new URLSearchParams(o.body)) : null, all: o.body ? new URLSearchParams(o.body) : null });
    if (opts.fail && opts.fail.test(url)) return res({ message: 'nope' }, 400);
    if (/\/Accounts\.json$/.test(url)) return res({ sid: id('AC'), auth_token: 'subtoken' }, 201);
    if (/AvailablePhoneNumbers/.test(url)) return res({ available_phone_numbers: opts.noNumbers && /AreaCode/.test(url) ? [] : [{ phone_number: '+16155550142' }] });
    if (/IncomingPhoneNumbers\.json$/.test(url)) return res({ sid: id('PN'), phone_number: '+16155550142' }, 201);
    if (/\/Addresses\.json$/.test(url)) return res({ sid: id('AD') }, 201);
    if (/\/Services\/MG\w+\/PhoneNumbers$/.test(url)) return res({ sid: 'PN' }, 201);
    if (/\/Compliance\/Usa2p$/.test(url)) return res({ sid: id('QE'), campaign_status: 'IN_PROGRESS' }, 201);
    if (/\/Compliance\/Usa2p\/QE/.test(url)) return res({ campaign_status: opts.campaign || 'IN_PROGRESS' });
    if (/\/Services$/.test(url)) return res({ sid: id('MG') }, 201);
    if (/\/EndUsers$/.test(url)) return res({ sid: id('IT') }, 201);
    if (/\/SupportingDocuments$/.test(url)) return res({ sid: id('RD') }, 201);
    if (/\/EntityAssignments$/.test(url)) return res({ sid: id('BV') }, 201);
    if (/\/Evaluations$/.test(url)) return res({ status: opts.evalFail ? 'noncompliant' : 'compliant', results: opts.evalFail ? [{ friendly_name: 'Business Information', passed: false, fields: [{ friendly_name: 'EIN', passed: false, failure_reason: 'missing' }] }] : [] }, 201);
    if (/\/(CustomerProfiles|TrustProducts)$/.test(url)) return res({ sid: id('BU'), status: 'draft' }, 201);
    if (/\/(CustomerProfiles|TrustProducts)\/BU\w+$/.test(url)) return res({ status: o.method === 'POST' ? 'pending-review' : (opts.profile || 'twilio-approved') });
    if (/\/BrandRegistrations$/.test(url)) return res({ sid: id('BN'), status: 'PENDING' }, 201);
    if (/\/BrandRegistrations\/BN/.test(url)) return res({ status: opts.brand || 'PENDING', failure_reason: opts.brand === 'FAILED' ? 'EIN does not match' : null });
    return res({ message: 'fake twilio: no route for ' + url }, 404);
  };
  return { fetch, calls };
}

/* ---------- the steps ---------- */
export async function onboard(v, cfg) {
  const log = cfg.log || console.log, S = cfg.state, save = () => cfg.save(S);
  const problems = venueProblems(v).concat(['twilioSid', 'twilioToken', 'primaryProfile', 'relayUrl'].filter(k => !cfg[k]).map(k => 'setting ' + k + ' is missing'));
  if (cfg.primaryProfile && !/^BU\w{32}$/.test(cfg.primaryProfile)) problems.push('PRIMARY_PROFILE must be Staygent\'s BU... profile id');
  if (problems.length) { problems.forEach(x => log('FIX  ' + x)); return { ok: false, problems }; }
  const relay = cfg.relayUrl.replace(/\/+$/, ''), site = encodeURIComponent(v.site);
  const main = client(cfg.twilioSid, cfg.twilioToken, cfg.fetch, log);
  const step = async (key, label, fn) => { if (S[key]) return S[key]; log('--  ' + label); S[key] = await fn(); save(); return S[key]; };

  // 1. the venue's own sub-account (Staygent's card pays; each venue's usage shows separately)
  await step('account', 'sub-account', async () => { const a = await main.post(API + '/Accounts.json', { FriendlyName: 'Staygent - ' + v.name }); return { sid: a.sid, token: a.auth_token }; });
  const tw = client(S.account.sid, S.account.token, cfg.fetch, log), A = API + '/Accounts/' + S.account.sid;

  // 2. a local number: calls the venue misses get forwarded here, the relay answers
  await step('number', 'local number', async () => {
    let list = v.areaCode ? (await tw.get(A + '/AvailablePhoneNumbers/US/Local.json', { AreaCode: v.areaCode, SmsEnabled: 'true', VoiceEnabled: 'true' })).available_phone_numbers : [];
    if (!list || !list.length) list = (await tw.get(A + '/AvailablePhoneNumbers/US/Local.json', { InRegion: v.address.region, SmsEnabled: 'true', VoiceEnabled: 'true' })).available_phone_numbers;
    if (!list || !list.length) throw new Error('no local numbers free in ' + (v.areaCode || v.address.region));
    const pn = await tw.post(A + '/IncomingPhoneNumbers.json', { PhoneNumber: list[0].phone_number, FriendlyName: v.name, VoiceUrl: relay + '/twilio/voice?site=' + site, VoiceMethod: 'POST' });
    return { sid: pn.sid, number: pn.phone_number };
  });

  // 3. the Messaging Service that will hold the campaign; texts coming in go to the relay
  await step('service', 'messaging service', async () => {
    const mg = await tw.post(MSG + '/Services', { FriendlyName: v.name + ' reminders', InboundRequestUrl: relay + '/twilio/sms?site=' + site, InboundMethod: 'POST', UseInboundWebhookOnNumber: 'false', StickySender: 'true' });
    await tw.post(MSG + '/Services/' + mg.sid + '/PhoneNumbers', { PhoneNumberSid: S.number.sid });
    return mg.sid;
  });

  // 4-5. the venue's business profile (their legal name + EIN), linked to Staygent's primary profile
  const review = async (kind, bu, policy) => {
    const ev = await tw.post(HUB + '/' + kind + '/' + bu + '/Evaluations', { PolicySid: policy });
    if (ev.status !== 'compliant') {
      (ev.results || []).forEach(r => (r.fields || []).filter(f => !f.passed).forEach(f => log('FIX  ' + r.friendly_name + ': ' + f.friendly_name + ' (' + (f.failure_reason || 'not accepted') + ')')));
      throw new Error(kind + ' is not complete yet: fix the lines above, then run again');
    }
    await tw.post(HUB + '/' + kind + '/' + bu, { Status: 'pending-review' });
  };
  await step('profile', 'business profile (sent to Twilio review)', async () => {
    const bu = (await tw.post(HUB + '/CustomerProfiles', { PolicySid: POLICY_CUSTOMER, FriendlyName: v.name + ' (Staygent)', Email: v.email, StatusCallback: cfg.statusCallback || undefined })).sid;
    const link = sid => tw.post(HUB + '/CustomerProfiles/' + bu + '/EntityAssignments', { ObjectSid: sid });
    const info = await tw.post(HUB + '/EndUsers', { Type: 'customer_profile_business_information', FriendlyName: v.name + ' business info', Attributes: {
      business_name: v.legalName, business_identity: 'direct_customer', business_type: v.businessType, business_industry: 'HOSPITALITY',
      business_registration_identifier: 'EIN', business_registration_number: String(v.ein).replace(/\D/g, ''),
      business_regions_of_operation: 'USA_AND_CANADA', website_url: v.website, social_media_profile_urls: v.social || '' } });
    await link(info.sid);
    const rep = await tw.post(HUB + '/EndUsers', { Type: 'authorized_representative_1', FriendlyName: v.name + ' owner', Attributes: {
      first_name: v.rep.first, last_name: v.rep.last, email: v.rep.email, phone_number: v.rep.phone, business_title: v.rep.title, job_position: v.rep.position || 'Director' } });
    await link(rep.sid);
    const ad = await tw.post(A + '/Addresses.json', { FriendlyName: v.name + ' address', CustomerName: v.legalName, Street: v.address.street, City: v.address.city, Region: v.address.region, PostalCode: v.address.postal, IsoCountry: 'US' });
    const doc = await tw.post(HUB + '/SupportingDocuments', { Type: 'customer_profile_address', FriendlyName: v.name + ' address', Attributes: { address_sids: ad.sid } });
    await link(doc.sid);
    await link(cfg.primaryProfile);
    if (cfg.dry) log('     (dry run: a real run stops here if Twilio finds anything missing)');
    await review('CustomerProfiles', bu, POLICY_CUSTOMER);
    return bu;
  });
  await step('a2p', 'A2P messaging profile (sent to Twilio review)', async () => {
    const bu = (await tw.post(HUB + '/TrustProducts', { PolicySid: POLICY_A2P, FriendlyName: v.name + ' A2P', Email: v.email })).sid;
    const eu = await tw.post(HUB + '/EndUsers', { Type: 'us_a2p_messaging_profile_information', FriendlyName: v.name + ' messaging profile', Attributes: { company_type: 'private' } });
    await tw.post(HUB + '/TrustProducts/' + bu + '/EntityAssignments', { ObjectSid: eu.sid });
    await tw.post(HUB + '/TrustProducts/' + bu + '/EntityAssignments', { ObjectSid: S.profile });
    await review('TrustProducts', bu, POLICY_A2P);
    return bu;
  });

  // 6. the brand (carriers check legal name + EIN). Low-volume standard: cheapest, plenty for reminders.
  await step('brand', 'brand registration (carriers review it: a few days)', async () => (await tw.post(MSG + '/a2p/BrandRegistrations', {
    CustomerProfileBundleSid: S.profile, A2PProfileBundleSid: S.a2p, SkipAutomaticSecVet: v.lowVolume === false ? 'false' : 'true' })).sid);

  // 7. the campaign, only once the brand is approved
  if (!S.campaign) {
    const b = await tw.get(MSG + '/a2p/BrandRegistrations/' + S.brand);
    if (b.status === 'FAILED') { log('STOP brand was refused: ' + (b.failure_reason || 'no reason given') + '. Fix the venue file (legal name and EIN must match the IRS letter), then ask Twilio support to resubmit.'); return { ok: false, waiting: 'brand failed', state: S }; }
    if (b.status !== 'APPROVED') { log('WAIT brand is ' + (b.status || 'pending') + '. Run this again in a day or two.'); return { ok: true, waiting: 'brand', state: S }; }
    await step('campaign', 'campaign (carriers review it: 1 to 3 weeks)', async () => (await tw.post(MSG + '/Services/' + S.service + '/Compliance/Usa2p', { BrandRegistrationSid: S.brand, ...campaignCopy(v) })).sid);
  }
  const c = await tw.get(MSG + '/Services/' + S.service + '/Compliance/Usa2p/' + S.campaign);
  if (c.campaign_status === 'FAILED') { log('STOP campaign was refused. Check the copy in Twilio Console > Messaging > Campaigns, fix, resubmit.'); return { ok: false, waiting: 'campaign failed', state: S }; }
  const ready = c.campaign_status === 'VERIFIED';
  log(ready ? 'DONE campaign approved. Paste these settings:' : 'WAIT campaign is ' + (c.campaign_status || 'in review') + '. You can paste these settings now; texts only flow once it is approved and TEXTING is on.');
  const out = settings(v, S, relay);
  out.forEach(l => log('     ' + l));
  return { ok: true, waiting: ready ? '' : 'campaign', settings: out, state: S };
}

export function settings(v, S, relay) {
  return [
    'Relay (Cloudflare > Worker > Settings > Variables):',
    `  secret TWILIO_TOKEN_${v.site} = <sub-account token, in the state file>`,
    `  SITES: add "${v.site}": {"engine":"${v.engine || '<venue engine /exec link>'}","name":"${v.name}"}`,
    'Venue engine (Project Settings > Script properties):',
    `  TWILIO_SID = ${S.account.sid}`, '  TWILIO_TOKEN = <sub-account token, in the state file>',
    `  TWILIO_MSG_SERVICE_${v.site} = ${S.service}`, `  TWILIO_FROM_${v.site} = ${S.number.number}`, '  RELAY_SECRET = <same as the relay>',
    'Venue site: config.js window.RV_SMS = true (shows the "Text me tour reminders" box).',
    `Venue phone: forward unanswered calls to ${S.number.number} (carrier setting "forward when no answer").`,
    'Then in the engine: textingTest(), ring the venue line, text the number. Then textingOn().'
  ];
}

/* ---------- command line ---------- */
async function main() {
  const args = process.argv.slice(2), file = args.find(a => !a.startsWith('--')), live = args.includes('--live');
  if (!file) { console.log('Usage: node relay/onboard-venue.mjs <venue.json> [--live]'); process.exit(1); }
  const v = JSON.parse(fs.readFileSync(file, 'utf8'));
  const dir = process.env.STATE_DIR || path.join(os.homedir(), '.staygent', 'texting'), sf = path.join(dir, v.site + '.json');
  const state = live && fs.existsSync(sf) ? JSON.parse(fs.readFileSync(sf, 'utf8')) : {};
  const fake = fakeTwilio({ brand: 'APPROVED' }); // the dry run shows every step
  const cfg = live
    ? { fetch: globalThis.fetch, twilioSid: process.env.TWILIO_SID, twilioToken: process.env.TWILIO_TOKEN, primaryProfile: process.env.PRIMARY_PROFILE, relayUrl: process.env.RELAY_URL,
        state, save: s => { fs.mkdirSync(dir, { recursive: true, mode: 0o700 }); fs.writeFileSync(sf, JSON.stringify(s, null, 2), { mode: 0o600 }); } }
    : { fetch: fake.fetch, dry: true, twilioSid: 'AC' + '0'.repeat(32), twilioToken: 'dry', primaryProfile: 'BU' + '0'.repeat(32), relayUrl: process.env.RELAY_URL || 'https://staygent-relay.example.workers.dev', state, save: () => {} };
  if (!live) console.log('DRY RUN: nothing is sent to Twilio. Add --live to do it for real.\n');
  try { const r = await onboard(v, cfg); if (!r.ok) process.exitCode = 1; }
  catch (e) { console.log('STOP ' + e.message + '\n     Progress is saved; run again after fixing.'); process.exitCode = 1; }
}
if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(new URL(import.meta.url).pathname)) main();
