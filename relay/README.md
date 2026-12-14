# Reply Vow relay (texts, missed calls, Instagram and Facebook DMs)

A tiny Cloudflare Worker (free plan) that Twilio and Meta call. It checks their signatures,
answers them fast, and passes a signed copy to the venue's reply engine (`engine/Texting.gs`).

Nothing sends until the engine's script property `TEXTING` is `test` or `on`. Default is off.

## Set up once (Reply Vow)
1. Cloudflare account (free) > Workers > Create > paste `worker.js` > Deploy.
2. Settings > Variables: `SITES` (JSON, see top of worker.js), secrets `RELAY_SECRET`, `META_APP_SECRET`, `META_VERIFY_TOKEN`, `META_APP_ID`.

## Per venue
1. Twilio subaccount for the venue, one local number, A2P 10DLC brand + campaign (copy in the go-live plan doc).
2. Number > Voice "A call comes in": `https://<relay>/twilio/voice?site=<venue>`.
   Messaging Service > Incoming: `https://<relay>/twilio/sms?site=<venue>`. Turn on Advanced Opt-Out.
3. Relay secret `TWILIO_TOKEN_<venue>` = that subaccount's auth token. Add the venue to `SITES`.
4. Venue's phone: forward unanswered calls to the Twilio number (their carrier's "forward when no answer").
5. Engine script properties: `RELAY_SECRET`, `TWILIO_SID`, `TWILIO_TOKEN`, `TWILIO_MSG_SERVICE_<venue>`, `TEST_PHONE`.
6. DMs: venue connects their Facebook Page (and the Instagram account linked to it) to the Reply Vow Meta app;
   put the Page id and Instagram account id in `SITES.<venue>.meta`, the Page token in `META_PAGE_TOKEN_<venue>`.
7. Site: `config.js` gets `window.RV_SMS = true` (shows the "Text me tour reminders" box). Needed live before the carrier review.
8. Run `textingTest()` in the engine, call the venue line and let it ring out, text the number, DM the Page. Then `textingOn()`.

## Tests
`node test/run-texting.js`, `node test/run-relay.mjs` (engine copy in /mnt/project-files/reply-engine/v13/).
