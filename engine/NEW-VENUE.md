# New venue: its own engine, its own Google account, no password

Each venue runs its own copy of the engine inside its own Google account. Emails send from their address,
tours land on their calendar, leads stay in their Drive. Staygent never gets a password.

## On the setup call (owner shares screen, about 5 minutes)
1. Owner opens the Staygent template link and clicks **Make a copy** (Overview page, top right).
   Signed in to several Google accounts? The copy can open on a "Page not found": go to script.google.com, the copy is under My Projects.
   Google Workspace accounts may block files shared from outside: then share the template with a personal Gmail they own, or ask their admin.
2. In the copy: pick **turnOn** in the function menu, click **Run**, then **Allow**.
   Google shows "Google hasn't verified this app": click **Advanced**, then **Go to ... (unsafe)**. It is their own copy, so this is expected.
3. **Project Settings** (gear on the left) > **Time zone**: pick the venue's. Do this BEFORE deploying: the web pages keep the time zone they were deployed with,
   and only the owner can deploy (a deploy by Staygent would send email from Staygent's account).
4. **Deploy > New deployment > gear > Web app**. Execute as **Me**, who has access **Anyone**. Click **Deploy**, then **Allow** again if asked.
5. **Share** (top right): add the Staygent address as **Editor**.

## After the call (Staygent, no owner needed)
6. Open the copy > Project Settings > Script Properties. Add **VENUE** = the venue file (see `venue-template.json`),
   Check **Time zone** (same page) is the venue's. `timeZone` in the file must match, or nothing sends. If it had to be changed here,
   the owner must make a new version (Deploy > Manage deployments > pencil > New version): the copy emails Staygent if so.
   Use `engine` = this copy's web app link (Deploy > Manage deployments) and `agencyEmail` = the Staygent inbox.
   If the venue keeps its weddings on other Google calendars, share them with this account and list their ids in `calendars`.
   On those, any all-day event (or 4+ hours on a weekend or evening) blocks the date even without "wedding" in the title.
   `busyRule`: "keywords" = titles only everywhere; "long" = the same rule on the account's own calendar too.
7. Within 10 minutes the engine emails Staygent the owner's private setup link and a list of anything still missing.
   Nothing reaches couples until the list is empty.
8. Owner fills in the setup page (connect, voice, tours, approvals). Staygent finishes the venue file from those answers.
9. "Ready for test inquiries" email arrives. Send 5 test inquiries from an address that is not the owner's.
10. Add the Claude key (Script Property ANTHROPIC_API_KEY). Point their website form and listing emails at the inbox. Live.
   Week 1 replies wait as Gmail drafts for the owner's OK (approve = all).

## Updating a venue later
- Facts: edit the VENUE property. Takes effect on the next run, no redeploy.
- Code: paste the new bundle (`./bundle.sh`) into their copy, save. Timers use it at once.
  Web page changes (booking, setup) also need **Deploy > Manage deployments > edit > New version**, done by the owner (it runs as them).

## Safety nets (Dec 16)
- **Errors**: every failure goes to an **Errors** tab in the lead sheet. Staygent gets one digest email a day from 7 AM, only on days with errors.
- **A send that gives up** after 3 tries: the owner and Staygent both hear right away.
- **Hourly limit**: more than 40 emails to couples in one hour pauses couple emails until the next hour (nothing is lost). Change with Script Property `SEND_CAP`.
- **AI cost**: counted per month. Over $25 Staygent hears; over $100 (4x) the AI switches off for the month and templates write the replies. Change with `COST_ALERT` (dollars).
- **Setup chase**: if the setup page isn't sent, the owner gets reminders on day 2 and day 4, and Staygent is told to call on day 5.
- **Dry run**: after the setup page, run **testPast** (or open `?api=dryrun&k=<admin key>`). It writes a reply for each past inquiry the owner pasted (or each row of a **Past inquiries** tab) into a **Dry run** tab and emails Staygent what to check. Nothing is sent to couples.
- **Results emails**: day 30, 60, 90, then monthly, to the owner (and their coordinator if given), replies to Staygent, Staygent in Bcc. Asks for a quote at day 30, a referral at day 60. Things the owner asks for outside their plan go in the **Later** tab and show up in the next email.
- **Change it with a note**: draft alerts have a button where the owner types what to change; the AI rewrites the draft (needs the Claude key).
- **Daily limits** (Dec 16, phase 3): runs every 10 minutes and opens only the email threads that changed. Under 15 emails left today (`QUOTA_LOW`), follow-ups, after-tour, booked-couple, after-wedding and results emails wait; first replies, answers, reminders and owner alerts still go. Staygent hears once a day.
- **Website floods**: over 20 new form/chat leads an hour or 60 a day (`FORM_CAP_HOUR`, `FORM_CAP_DAY`), leads are still saved but first replies wait in Drafts; one alert an hour. Chat AI answers: `CHAT_AI_HOUR` (40).
- **Nightly cleanup** (after 2 AM): stored notes of leads closed 30+ days are removed; unfinished online bookings live in a **Started** tab.
- **Health check-ins** (Dec 17, `Health.gs`): every run tells Staygent HQ it is alive (counts only, no couple names or emails). HQ emails eli if a copy stops checking in for 40 minutes, leaves an inquiry 30+ minutes without a first reply, or crashes, and again when a stopped copy is back. The first check-in from a new copy emails eli "checking in for the first time". Run **healthNow** to send one at once. `HEALTH_URL=off` stops them. If this copy can't reach HQ for 6 hours, Staygent hears from here once a day.
