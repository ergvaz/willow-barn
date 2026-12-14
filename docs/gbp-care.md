# Google profile care: ops guide

Service id: `gbp`. This is Reply Vow's own hands-on monthly work on a venue's Google Business Profile.
On the 1st of each month (from 7 AM), the engine emails the Reply Vow operator one checklist per venue that has the service on.
The engine sends only that reminder. Everything else on this page is done by a person.

## Access we need

- The venue adds Reply Vow as a **Manager** on their Business Profile. In their profile: Menu, Business Profile settings, Managers, Add, then our Google account email, role **Manager**.
- Manager is enough for everything below. We never ask to be Owner or Primary owner.
- **Never take a password or sign-in code.** If a venue offers one, politely say no and send the Manager steps above.
- Photos: a shared Drive folder or the photos they uploaded on the setup page. Couples' photos only with the couple's OK.
- If the profile is not verified or is suspended, stop and tell the venue. Verification is theirs to complete with Google.

## What we do each month

| Task | Detail | Time |
| --- | --- | --- |
| Post 4 updates | About one a week: a recent wedding (with permission), the grounds this season, open dates or tour times, a behind-the-scenes or vendor spotlight. Each with a photo and a "Book" or "Learn more" button to the venue site. | 40 min |
| Add 10 new photos | Recent, bright and real: ceremony, reception setup, suites, exterior this season, details. Descriptive file names. No stock photos. | 20 min |
| Check hours and holiday hours | Regular and tour hours correct. Special hours set for holidays in the next two months (the checklist lists them). Name, address and phone match the website exactly. | 10 min |
| Answer Q&A | Answer every new question, flag spam, add 1 or 2 missing common questions with good answers (capacity, rain plan, catering). | 10 min |
| Check categories and attributes | Primary category "Wedding venue", sensible secondary categories, attributes, services, description, website and booking links. Undo any unwanted "suggested edits" from Google. | 10 min |
| Reviews | Write down the total review count and overall rating. Check every review has a reply (the `reviews` service drafts them for the owner; we never post replies on the venue's behalf unless they ask in writing). | 10 min |
| Report | Short email to the venue (below). | 10 min |

**Time per month: about 2 hours per venue.** Allow 3 hours the first month for cleanup (categories, old photos, description).

## What to report to the venue

Send one short email after the work is done, by the 10th:

- Posts published this month (titles or one line each) and photos added (count).
- Any changes made to hours, holiday hours, categories, attributes or description.
- Q&A answered (count) and anything they should answer themselves.
- Reviews: total count and overall rating now vs last month, new reviews this month, and any without a reply.
- Profile Performance numbers if visible to Managers: searches, views, calls, website clicks, direction requests, vs last month.
- One suggestion for next month (for example, photos we need from them).

## Where the numbers come from

- The checklist email shows reviews seen on the **Reviews** tab of the lead sheet (filled by the `reviews` service from Google, The Knot and WeddingWire notification emails): count, average stars and change vs the month before.
- The tab only knows reviews that came in by email after the service started, so always take the official total and rating from the profile itself.

## Switching it on

- Willow Barn: the venue picks the service on the setup page (`svc.gbp`). Sample venues always have it on.
- Script property `SERVICES_ALL=yes` turns every service on for testing.
- The checklist goes to the account that runs the script (`Session.getEffectiveUser()`), never to the venue.
