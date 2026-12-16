// node relay/test-onboard.mjs   Checks the Twilio sign-up script against a fake Twilio (nothing real is called).
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
import { onboard, fakeTwilio, venueProblems, campaignCopy } from './onboard-venue.mjs';
const DIR = path.dirname(fileURLToPath(import.meta.url));
let pass = 0, fail = 0; const ok = (c, m) => { if (c) pass++; else { fail++; console.log('  FAIL: ' + m); } };
const V = JSON.parse(fs.readFileSync(path.join(DIR, 'venue-texting.example.json'), 'utf8'));
const cfgFor = (fake, state, logs) => ({ fetch: fake.fetch, twilioSid: 'AC' + 'm'.repeat(32), twilioToken: 'main', primaryProfile: 'BU' + 'p'.repeat(32),
  relayUrl: 'https://relay.example.dev/', state, save: s => { saved = JSON.parse(JSON.stringify(s)); }, log: x => logs.push(x) });
let saved = null;

// 1. the venue file is checked before anything is sent
ok(venueProblems(V).length === 0, 'example venue file is complete');
const bad = venueProblems({ ...V, ein: '123', businessType: 'Sole Proprietorship', rep: { ...V.rep, phone: '555' }, website: 'http://x' });
ok(bad.some(x => /^ein/.test(x)) && bad.some(x => /sole proprietor/.test(x)) && bad.some(x => /rep\.phone/.test(x)) && bad.some(x => /https/.test(x)), 'bad EIN, sole proprietor, phone and website are caught');
let f = fakeTwilio(), logs = [];
let r = await onboard({ ...V, ein: '' }, cfgFor(f, {}, logs));
ok(!r.ok && f.calls.length === 0, 'a missing EIN stops it before any Twilio call');
r = await onboard(V, { ...cfgFor(f, {}, logs), primaryProfile: '' });
ok(!r.ok && f.calls.length === 0 && r.problems.some(x => /primaryProfile/.test(x)), 'no Staygent primary profile: nothing sent');

// 2. first run: everything up to the brand, then waits for carriers
f = fakeTwilio(); logs = []; const st = {};
r = await onboard(V, cfgFor(f, st, logs));
ok(r.ok && r.waiting === 'brand', 'first run stops waiting on the brand');
const post = re => f.calls.filter(c => c.method === 'POST' && re.test(c.url));
ok(post(/\/Accounts\.json$/).length === 1 && f.calls[0].url.endsWith('/Accounts.json') && post(/\/Accounts\.json$/)[0].body.FriendlyName === 'Staygent - Willow Barn', 'sub-account made under Staygent');
ok(/AreaCode=615/.test(f.calls[1].url), 'number searched in the venue area code');
const pn = post(/IncomingPhoneNumbers/)[0].body;
ok(pn.VoiceUrl === 'https://relay.example.dev/twilio/voice?site=willow' && pn.VoiceMethod === 'POST', 'calls to the number go to the relay');
const mg = post(/messaging\.twilio\.com\/v1\/Services$/)[0].body;
ok(mg.InboundRequestUrl === 'https://relay.example.dev/twilio/sms?site=willow' && mg.UseInboundWebhookOnNumber === 'false', 'texts in go to the relay');
ok(post(/\/Services\/MG\w+\/PhoneNumbers$/).length === 1, 'number added to the messaging service');
const prof = post(/\/CustomerProfiles$/)[0].body;
ok(prof.PolicySid === 'RNdfbf3fae0e1107f8aded0e7cead80bf5' && prof.Email === V.email && !('StatusCallback' in prof), 'secondary profile with Twilio\'s policy, no empty fields sent');
const eus = post(/\/EndUsers$/).map(c => ({ type: c.body.Type, a: JSON.parse(c.body.Attributes) }));
const biz = eus.find(e => e.type === 'customer_profile_business_information').a;
ok(biz.business_registration_number === '123456789' && biz.business_name === 'Willow Barn Events LLC' && biz.business_identity === 'direct_customer' && biz.business_industry === 'HOSPITALITY', 'venue legal name + EIN (digits only) on the profile');
const rep = eus.find(e => e.type === 'authorized_representative_1').a;
ok(rep.first_name === 'Hannah' && rep.phone_number === '+15550102231', 'owner as authorized contact');
ok(eus.find(e => e.type === 'us_a2p_messaging_profile_information').a.company_type === 'private', 'A2P profile: private company');
const assigned = post(/CustomerProfiles\/BU\w+\/EntityAssignments$/).map(c => c.body.ObjectSid);
ok(assigned.length === 4 && assigned.includes('BU' + 'p'.repeat(32)) && assigned.some(x => /^RD/.test(x)), 'profile gets business info, owner, address and Staygent\'s primary profile');
ok(post(/TrustProducts\/BU\w+\/EntityAssignments$/).map(c => c.body.ObjectSid).includes(st.profile), 'A2P profile linked to the venue profile');
ok(post(/\/(CustomerProfiles|TrustProducts)\/BU\w+$/).every(c => c.body.Status === 'pending-review') && post(/\/(CustomerProfiles|TrustProducts)\/BU\w+$/).length === 2, 'both profiles sent to review');
const br = post(/BrandRegistrations$/)[0].body;
ok(br.CustomerProfileBundleSid === st.profile && br.A2PProfileBundleSid === st.a2p && br.SkipAutomaticSecVet === 'true', 'low-volume brand registered with both profiles');
ok(post(/Compliance\/Usa2p$/).length === 0, 'no campaign before the brand is approved');
ok(saved && saved.account && saved.account.token === 'subtoken' && saved.brand, 'progress saved (with the sub-account key)');
ok(logs.some(l => /^WAIT brand is PENDING/.test(l)), 'says to run again later');

// 3. second run, brand still pending: nothing new is created
let n0 = f.calls.length; logs = [];
r = await onboard(V, cfgFor(f, st, logs));
ok(r.waiting === 'brand' && f.calls.slice(n0).every(c => c.method === 'GET'), 'rerun while pending only checks status');

// 4. brand approved: campaign goes in with the reminder copy
const f2 = fakeTwilio({ brand: 'APPROVED' }); n0 = 0; logs = [];
r = await onboard(V, cfgFor(f2, st, logs));
const camp = f2.calls.find(c => /Compliance\/Usa2p$/.test(c.url));
ok(camp && camp.body.BrandRegistrationSid === st.brand && camp.body.UsAppToPersonUsecase === 'LOW_VOLUME', 'campaign made on the approved brand');
const samples = camp.all.getAll('MessageSamples');
ok(samples.length === 4 && samples.every(s => /Reply STOP to opt out/.test(s) && s.length <= 160), 'four samples, each one text long with STOP');
ok(/unticked box/.test(camp.body.MessageFlow) && camp.body.MessageFlow.indexOf(V.termsUrl) > 0 && /Msg & data rates/.test(camp.body.MessageFlow), 'opt-in flow names the box and the terms page');
ok(camp.body.TermsAndConditionsUrl === V.termsUrl && camp.body.PrivacyPolicyUrl === 'https://staygent.ai/privacy', 'terms + privacy links');
ok(!f2.calls.some(c => c.method === 'POST' && /Accounts\.json|IncomingPhoneNumbers|CustomerProfiles$|BrandRegistrations$/.test(c.url)), 'nothing made twice');
ok(r.waiting === 'campaign' && r.settings.some(l => /TWILIO_MSG_SERVICE_willow = MG/.test(l)) && r.settings.some(l => /forward unanswered calls to \+1615/.test(l)), 'prints the settings to paste');
ok(!r.settings.join('\n').includes('subtoken'), 'the key itself is never printed');

// 5. approved campaign, refused brand, incomplete profile
r = await onboard(V, cfgFor(fakeTwilio({ campaign: 'VERIFIED' }), st, logs = []));
ok(r.ok && !r.waiting && logs.some(l => /^DONE campaign approved/.test(l)), 'approved campaign: done');
r = await onboard(V, cfgFor(fakeTwilio({ brand: 'FAILED' }), { ...st, campaign: undefined }, logs = []));
ok(!r.ok && logs.some(l => /EIN does not match/.test(l)), 'refused brand explains why');
let err = null; logs = [];
try { await onboard(V, cfgFor(fakeTwilio({ evalFail: true }), {}, logs)); } catch (e) { err = e; }
ok(err && /not complete/.test(err.message) && logs.some(l => /FIX  Business Information: EIN/.test(l)), 'Twilio\'s missing fields are listed, nothing sent to review');
err = null;
try { await onboard(V, cfgFor(fakeTwilio({ fail: /IncomingPhoneNumbers/ }), {}, [])); } catch (e) { err = e; }
ok(err && /Twilio said 400/.test(err.message), 'a Twilio error stops it with the reason');
const fn = fakeTwilio({ noNumbers: true });
await onboard(V, cfgFor(fn, {}, []));
ok(fn.calls.some(c => /InRegion=TN/.test(c.url)), 'no number in the area code: tries the state');

// 6. the copy carriers read
const cc = campaignCopy(V);
ok(/tour reminders/.test(cc.Description) && /Willow Barn/.test(cc.HelpMessage) && /START/.test(cc.OptOutMessage), 'description, help and opt-out words');

console.log('\n' + pass + ' passed, ' + fail + ' failed');
process.exitCode = fail ? 1 : 0;
