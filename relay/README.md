# Staygent relay (texts, missed calls, Instagram and Facebook DMs)

A tiny Cloudflare Worker (free plan) that Twilio and Meta call. It checks their signatures,
answers them fast, and passes a signed copy to the venue's reply engine (`engine/Texting.gs`).

Nothing sends until the engine's script property `TEXTING` is `test` or `on`. Default is off.

Status (Dec 16): everything below is BUILT and OFF. Eli's call: no texting sign-ups until the first paying venue.

## Set up once (Staygent)
1. EIN for Staygent (free, irs.gov, ~10 minutes). Twilio account in Staygent's name, card on file.
   Twilio Console > Trust Hub: Staygent's **primary customer profile** (uses Staygent's EIN). Its id (BU...) = `PRIMARY_PROFILE`.
2. Cloudflare account (free) > Workers > Create > paste `worker.js` > Deploy. Optional: a KV namespace bound as `PAGES`
   (then venues that connect through connect.html are routed with no `SITES` edit).
3. Settings > Variables: `SITES` (JSON, see top of worker.js), secrets `RELAY_SECRET`, `META_APP_SECRET`, `META_VERIFY_TOKEN`, `META_APP_ID`.
4. Meta: business verification + app review for pages_messaging, instagram_manage_messages, pages_manage_metadata, pages_show_list,
   instagram_basic, business_management. The screencast is connect.html end to end. Data deletion page: https://staygent.ai/data-deletion.
   Webhook: `https://<relay>/meta`, fields messages + message_echoes, for Page and Instagram.
5. Site `config.js`: `window.RV_META_APP_ID` and `window.RV_RELAY` (both empty = connect page says "not open yet").

## Per venue (texting)
1. Fill a venue file like `venue-texting.example.json` (their legal name, EIN, address, owner as contact; from the setup page).
2. `TWILIO_SID=… TWILIO_TOKEN=… PRIMARY_PROFILE=BU… RELAY_URL=https://<relay> node relay/onboard-venue.mjs venue.json`
   is a dry run. Add `--live` to do it: sub-account, local number, messaging service (calls + texts point at the relay),
   business profile, A2P profile and brand, all sent to review. Run it again in a few days: once the brand is approved
   it files the campaign (reminder copy, 4 samples). Run it again after: it prints the settings to paste below.
   Progress and the sub-account key are kept in ~/.staygent/texting/<site>.json (private).
3. Relay secret `TWILIO_TOKEN_<venue>` = the sub-account token (in that file). Add the venue to `SITES`.
4. Engine script properties it prints: `TWILIO_SID`, `TWILIO_TOKEN`, `TWILIO_MSG_SERVICE_<venue>`, `TWILIO_FROM_<venue>`, plus `RELAY_SECRET`, `TEST_PHONE`.
5. Venue's phone: forward unanswered calls to the Twilio number (their carrier's "forward when no answer").
6. Site: `config.js` gets `window.RV_SMS = true` (shows the "Text me tour reminders" box). Needed live before the carrier review.

## Per venue (Instagram and Facebook DMs: PAID ADD-ON, $75/mo, never in a package)
0. Only once they buy it: engine script property `DMS` = `on`. Without it no DM is answered and no connect link is made.
1. In the venue's engine run `metaConnectLink()`: a private link (14 days) to connect.html. Send it to the owner.
2. They sign in with Facebook and pick their Page. The relay subscribes the Page to our webhook and hands the Page key
   to their engine (`META_PAGE_TOKEN_<venue>`, `META_PAGE_ID_<venue>`, `META_IG_ID_<venue>`). Staygent gets an email.

## Switch on
Run `textingStatus()`, then `textingTest()`: call the venue line and let it ring out, text the number, DM the Page. Then `textingOn()`.

## Tests
`node relay/test-onboard.mjs` (Twilio sign-up, fake Twilio). Engine side in the project files (reply-engine/v20/test):
`run-texting.js`, `run-relay.mjs`, `run-connect.mjs` (connect link -> relay -> fake Facebook -> engine).
