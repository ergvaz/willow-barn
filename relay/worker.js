/* Staygent relay (Cloudflare Worker, free plan).
 *
 * Why it exists: Twilio and Meta need a web address that answers fast and checks their signatures.
 * Google Apps Script answers with a redirect, which Meta refuses, and it is slow for phone calls.
 * This worker answers them at once, checks they are real, and passes a signed copy to the venue's engine.
 *
 * Routes (put these URLs into Twilio and Meta):
 *   POST /twilio/voice?site=willow      Twilio number "A call comes in"   (only missed calls reach this number)
 *   POST /twilio/recorded?site=willow   (set by the voice answer itself)
 *   POST /twilio/sms?site=willow        Twilio number / Messaging Service "A message comes in"
 *   GET+POST /meta                      Meta app webhook (Page "messages" and Instagram "messages")
 *   POST /meta/connect                  the venue's "Connect Instagram and Facebook" page (connect.html) hands us their sign-in
 *
 * Settings (Cloudflare > Worker > Settings > Variables):
 *   SITES              JSON, e.g. {"willow":{"engine":"https://script.google.com/macros/s/.../exec","name":"Willow Barn","meta":["<page id>","<instagram account id>"]}}
 *   RELAY_SECRET       secret, same as the engine's RELAY_SECRET
 *   TWILIO_TOKEN_<site> secret, the venue's Twilio auth token (checks Twilio's signature)
 *   META_APP_SECRET    secret, checks Meta's signature
 *   META_VERIFY_TOKEN  any words, typed into Meta when you add the webhook
 *   META_APP_ID        our app id, so our own DM replies are not mistaken for the owner's
 *   PAGES              optional KV namespace binding: pages connected through connect.html are remembered here
 *                      (page or Instagram id -> venue), so nobody has to edit SITES by hand
 *
 * Off until Staygent's Meta app is approved: without META_APP_ID and META_APP_SECRET, /meta/connect answers "not open yet".
 */

const enc = new TextEncoder();
const xml = s => String(s).replace(/[<>&"']/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;', "'": '&apos;' }[c]));
const twiml = body => new Response('<?xml version="1.0" encoding="UTF-8"?><Response>' + body + '</Response>', { headers: { 'Content-Type': 'text/xml' } });
const b64 = buf => btoa(String.fromCharCode(...new Uint8Array(buf)));

async function hmac(algo, key, text) {
  const k = await crypto.subtle.importKey('raw', enc.encode(key), { name: 'HMAC', hash: algo }, false, ['sign']);
  return crypto.subtle.sign('HMAC', k, enc.encode(text));
}
function same(a, b) { // constant-time compare
  a = String(a || ''); b = String(b || ''); if (a.length !== b.length) return false;
  let d = 0; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i); return d === 0;
}
function sites(env) { try { return JSON.parse(env.SITES || '{}'); } catch (e) { return {}; } }

/* Twilio: base64(HMAC-SHA1(token, full URL + each POST param key+value, sorted by key)) */
async function twilioOk(env, site, url, params, sig) {
  const token = env['TWILIO_TOKEN_' + site]; if (!token || !sig) return false;
  const data = url + Object.keys(params).sort().map(k => k + params[k]).join('');
  return same(b64(await hmac('SHA-1', token, data)), sig);
}
/* Meta: "sha256=" + hex(HMAC-SHA256(app secret, raw body)) */
async function metaOk(env, raw, sig) {
  if (!env.META_APP_SECRET || !sig) return false;
  const hex = [...new Uint8Array(await hmac('SHA-256', env.META_APP_SECRET, raw))].map(x => x.toString(16).padStart(2, '0')).join('');
  return same('sha256=' + hex, sig);
}

/* Signed hand-off to the venue's engine. Same recipe as relayIn() in Texting.gs. */
async function forward(env, site, kind, data) {
  const S = sites(env)[site]; if (!S || !S.engine) return { ok: false, error: 'unknown site ' + site };
  data = Object.assign({ nonce: crypto.randomUUID() }, data); // signed with the rest: the engine handles each message once (replays within 10 minutes are ignored)
  const ts = Date.now(), body = JSON.stringify(data);
  const sig = b64(await hmac('SHA-256', env.RELAY_SECRET, ts + '.' + kind + '.' + site + '.' + body)).replace(/\+/g, '-').replace(/\//g, '_');
  const r = await fetch(S.engine, { method: 'POST', redirect: 'follow', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ api: 'relay', kind, site, data, ts, sig }) });
  try { return await r.json(); } catch (e) { return { ok: false, error: 'engine said ' + r.status }; }
}

async function twilio(req, env, ctx, url) {
  const site = url.searchParams.get('site') || '', S = sites(env)[site];
  if (!S) return new Response('unknown site', { status: 404 });
  const params = Object.fromEntries(new URLSearchParams(await req.text()));
  if (!(await twilioOk(env, site, url.toString(), params, req.headers.get('X-Twilio-Signature')))) return new Response('bad signature', { status: 403 });
  const from = params.From || '';
  if (url.pathname === '/twilio/voice') {
    ctx.waitUntil(forward(env, site, 'missed', { from, to: params.To || '', callSid: params.CallSid || '' }));
    const back = url.origin + '/twilio/recorded?site=' + encodeURIComponent(site);
    return twiml(`<Say voice="Polly.Joanna">Thanks for calling ${xml(S.name || '')}. Sorry we missed you. Leave a message after the tone and we will call you back. If you are on a mobile, we will text you, and you can reply with your email.</Say>` +
      `<Record maxLength="120" playBeep="true" timeout="5" action="${xml(back)}"/><Say voice="Polly.Joanna">We did not get a message. Talk soon.</Say>`);
  }
  if (url.pathname === '/twilio/recorded') {
    if (params.RecordingUrl && Number(params.RecordingDuration || 0) >= 2)
      ctx.waitUntil(forward(env, site, 'voicemail', { from, url: params.RecordingUrl + '.mp3', seconds: Number(params.RecordingDuration || 0) }));
    return twiml('<Say voice="Polly.Joanna">Thank you. Talk soon.</Say><Hangup/>');
  }
  if (url.pathname === '/twilio/sms') {
    ctx.waitUntil(forward(env, site, 'sms', { from, body: params.Body || '', optOutType: params.OptOutType || '' }));
    return twiml(''); // Twilio's own opt-out handling answers STOP / HELP / START
  }
  return new Response('not found', { status: 404 });
}

/* ---------- connect.html: a venue owner signs in with Facebook and picks their Page ---------- */
const GRAPH = 'https://graph.facebook.com/v23.0';
const json = (x, status) => new Response(JSON.stringify(x), { status: status || 200, headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' } });
// The link to connect.html is made by the venue's engine (metaConnectLink) and signed with RELAY_SECRET, so a stranger can't attach their Page to a venue.
async function connectOk(env, site, x, k) {
  if (!env.RELAY_SECRET || !/^\d{12,14}$/.test(String(x || '')) || Number(x) < Date.now()) return false;
  const want = b64(await hmac('SHA-256', env.RELAY_SECRET, 'connect.' + site + '.' + x)).replace(/\+/g, '-').replace(/\//g, '_');
  return same(want, k);
}
async function graph(path, o) { const r = await fetch(GRAPH + path, o); try { return await r.json(); } catch (e) { return { error: { message: 'Facebook said ' + r.status } }; } }
async function metaConnect(req, env) {
  if (req.method === 'OPTIONS') return new Response(null, { headers: { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'POST', 'Access-Control-Allow-Headers': 'Content-Type' } });
  if (!env.META_APP_ID || !env.META_APP_SECRET) return json({ ok: false, error: 'not open yet' }, 503);
  let d = null; try { d = JSON.parse(await req.text()); } catch (e) {}
  if (!d || typeof d.site !== 'string' || typeof d.userToken !== 'string' || !d.userToken) return json({ ok: false, error: 'bad request' }, 400);
  if (!sites(env)[d.site]) return json({ ok: false, error: 'unknown venue' }, 404);
  if (!(await connectOk(env, d.site, d.x, d.k))) return json({ ok: false, error: 'This link has expired. Ask Staygent for a new one.' }, 403);
  const e = encodeURIComponent;
  // a long-lived sign-in, so the Page key we get from it never expires
  const lt = await graph('/oauth/access_token?grant_type=fb_exchange_token&client_id=' + e(env.META_APP_ID) + '&client_secret=' + e(env.META_APP_SECRET) + '&fb_exchange_token=' + e(d.userToken));
  if (!lt.access_token) return json({ ok: false, error: 'Facebook did not accept the sign-in. Try again.' }, 400);
  const pg = await graph('/me/accounts?limit=100&fields=id,name,access_token,instagram_business_account{id,username}&access_token=' + e(lt.access_token));
  const list = (pg.data || []).filter(p => p && p.id && p.access_token);
  const igOf = p => (p.instagram_business_account || {});
  if (!d.pageId) return json({ ok: true, pages: list.map(p => ({ id: String(p.id), name: p.name || '', ig: igOf(p).username || '' })) });
  const p = list.find(x => String(x.id) === String(d.pageId));
  if (!p) return json({ ok: false, error: 'That Page is not one you manage.' }, 404);
  // ask Meta to send this Page's (and its Instagram's) messages to our webhook
  const sub = await graph('/' + e(p.id) + '/subscribed_apps?subscribed_fields=messages,message_echoes&access_token=' + e(p.access_token), { method: 'POST' });
  if (!sub.success) return json({ ok: false, error: 'Facebook would not connect the Page: ' + ((sub.error || {}).message || 'no reason given') }, 502);
  const ig = igOf(p);
  if (env.PAGES) { await env.PAGES.put('meta:' + p.id, d.site); if (ig.id) await env.PAGES.put('meta:' + ig.id, d.site); }
  const r = await forward(env, d.site, 'metaconnect', { pageId: String(p.id), igId: ig.id ? String(ig.id) : '', pageName: p.name || '', igName: ig.username || '', token: p.access_token });
  if (!r || !r.ok) return json({ ok: false, error: 'Connected on Facebook, but the venue robot did not save it. Staygent will fix it.' }, 502);
  return json({ ok: true, page: p.name || '', ig: ig.username || '', routed: !!env.PAGES });
}

async function meta(req, env, ctx, url) {
  if (req.method === 'GET') { // Meta's one-time check when the webhook is added
    const ok = url.searchParams.get('hub.mode') === 'subscribe' && env.META_VERIFY_TOKEN && same(url.searchParams.get('hub.verify_token'), env.META_VERIFY_TOKEN);
    return ok ? new Response(url.searchParams.get('hub.challenge') || '') : new Response('no', { status: 403 });
  }
  const raw = await req.text();
  if (!(await metaOk(env, raw, req.headers.get('X-Hub-Signature-256')))) return new Response('bad signature', { status: 403 });
  let body = {}; try { body = JSON.parse(raw); } catch (e) { return new Response('ok'); }
  const S = sites(env), fixed = id => Object.keys(S).find(k => (S[k].meta || []).map(String).indexOf(String(id)) >= 0);
  const platform = body.object === 'instagram' ? 'instagram' : 'facebook', jobs = [];
  for (const e of (body.entry || [])) {
    let site = fixed(e.id);
    if (!site && env.PAGES) { const k = await env.PAGES.get('meta:' + e.id); if (k && S[k]) site = k; } // connected through connect.html
    if (!site) continue;
    (e.messaging || []).forEach(m => {
      const msg = m.message; if (!msg || msg.is_deleted) return;
      const echo = !!msg.is_echo;
      jobs.push(forward(env, site, 'dm', {
        platform, sender: m.sender && m.sender.id, recipient: m.recipient && m.recipient.id, echo,
        ours: echo && !!env.META_APP_ID && String(msg.app_id || '') === String(env.META_APP_ID),
        text: msg.text || (msg.attachments ? '[sent a photo or file]' : '')
      }));
    });
  }
  ctx.waitUntil(Promise.all(jobs));
  return new Response('ok'); // Meta wants a fast 200
}

export default {
  async fetch(req, env, ctx) {
    const url = new URL(req.url);
    try {
      if (url.pathname.startsWith('/twilio/') && req.method === 'POST') return await twilio(req, env, ctx, url);
      if (url.pathname === '/meta/connect') return await metaConnect(req, env);
      if (url.pathname === '/meta') return await meta(req, env, ctx, url);
      if (url.pathname === '/') return new Response('Staygent relay is running.');
      return new Response('not found', { status: 404 });
    } catch (err) {
      if (url.pathname === '/meta/connect') return json({ ok: false, error: 'Something went wrong. Try again.' }, 500);
      return url.pathname.startsWith('/twilio/') ? twiml('') : new Response('ok');
    }
  }
};
