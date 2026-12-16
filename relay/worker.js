/* Reply Vow relay (Cloudflare Worker, free plan).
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
 *
 * Settings (Cloudflare > Worker > Settings > Variables):
 *   SITES              JSON, e.g. {"willow":{"engine":"https://script.google.com/macros/s/.../exec","name":"Willow Barn","meta":["<page id>","<instagram account id>"]}}
 *   RELAY_SECRET       secret, same as the engine's RELAY_SECRET
 *   TWILIO_TOKEN_<site> secret, the venue's Twilio auth token (checks Twilio's signature)
 *   META_APP_SECRET    secret, checks Meta's signature
 *   META_VERIFY_TOKEN  any words, typed into Meta when you add the webhook
 *   META_APP_ID        our app id, so our own DM replies are not mistaken for the owner's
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

async function meta(req, env, ctx, url) {
  if (req.method === 'GET') { // Meta's one-time check when the webhook is added
    const ok = url.searchParams.get('hub.mode') === 'subscribe' && env.META_VERIFY_TOKEN && same(url.searchParams.get('hub.verify_token'), env.META_VERIFY_TOKEN);
    return ok ? new Response(url.searchParams.get('hub.challenge') || '') : new Response('no', { status: 403 });
  }
  const raw = await req.text();
  if (!(await metaOk(env, raw, req.headers.get('X-Hub-Signature-256')))) return new Response('bad signature', { status: 403 });
  let body = {}; try { body = JSON.parse(raw); } catch (e) { return new Response('ok'); }
  const S = sites(env), siteOf = id => Object.keys(S).find(k => (S[k].meta || []).map(String).indexOf(String(id)) >= 0);
  const platform = body.object === 'instagram' ? 'instagram' : 'facebook', jobs = [];
  (body.entry || []).forEach(e => {
    const site = siteOf(e.id); if (!site) return;
    (e.messaging || []).forEach(m => {
      const msg = m.message; if (!msg || msg.is_deleted) return;
      const echo = !!msg.is_echo;
      jobs.push(forward(env, site, 'dm', {
        platform, sender: m.sender && m.sender.id, recipient: m.recipient && m.recipient.id, echo,
        ours: echo && !!env.META_APP_ID && String(msg.app_id || '') === String(env.META_APP_ID),
        text: msg.text || (msg.attachments ? '[sent a photo or file]' : '')
      }));
    });
  });
  ctx.waitUntil(Promise.all(jobs));
  return new Response('ok'); // Meta wants a fast 200
}

export default {
  async fetch(req, env, ctx) {
    const url = new URL(req.url);
    try {
      if (url.pathname.startsWith('/twilio/') && req.method === 'POST') return await twilio(req, env, ctx, url);
      if (url.pathname === '/meta') return await meta(req, env, ctx, url);
      if (url.pathname === '/') return new Response('Staygent relay is running.');
      return new Response('not found', { status: 404 });
    } catch (err) {
      return url.pathname.startsWith('/twilio/') ? twiml('') : new Response('ok');
    }
  }
};
