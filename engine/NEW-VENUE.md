# New venue: its own engine, its own Google account, no password

Each venue runs its own copy of the engine inside its own Google account. Emails send from their address,
tours land on their calendar, leads stay in their Drive. Reply Vow never gets a password.

## On the setup call (owner shares screen, about 5 minutes)
1. Owner opens the Reply Vow template link and clicks **Make a copy** (Overview page, top right).
2. In the copy: pick **turnOn** in the function menu, click **Run**, then **Allow**.
   Google shows "Google hasn't verified this app": click **Advanced**, then **Go to ... (unsafe)**. It is their own copy, so this is expected.
3. **Deploy > New deployment > gear > Web app**. Execute as **Me**, who has access **Anyone**. Click **Deploy**, then **Allow** again if asked.
4. **Share** (top right): add the Reply Vow address as **Editor**.

## After the call (Reply Vow, no owner needed)
5. Open the copy > Project Settings > Script Properties. Add **VENUE** = the venue file (see `venue-template.json`),
   and set **Time zone** (same page) to the venue's. `timeZone` in the file must match, or nothing sends.
   Use `engine` = this copy's web app link (Deploy > Manage deployments) and `agencyEmail` = the Reply Vow inbox.
6. Within 5 minutes the engine emails Reply Vow the owner's private setup link and a list of anything still missing.
   Nothing reaches couples until the list is empty.
7. Owner fills in the setup page (connect, voice, tours, approvals). Reply Vow finishes the venue file from those answers.
8. "Ready for test inquiries" email arrives. Send 5 test inquiries from an address that is not the owner's.
9. Add the Claude key (Script Property ANTHROPIC_API_KEY). Point their website form and listing emails at the inbox. Live.
   Week 1 replies wait as Gmail drafts for the owner's OK (approve = all).

## Updating a venue later
- Facts: edit the VENUE property. Takes effect on the next run, no redeploy.
- Code: paste the new bundle (`./bundle.sh`) into their copy, save. Timers use it at once.
  Web page changes (booking, setup) also need **Deploy > Manage deployments > edit > New version**, done by the owner (it runs as them).
