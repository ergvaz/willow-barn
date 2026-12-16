/**
 * Staygent (formerly Reply Vow): instant quote calculator (service id 'quote') and pricing guide (service id 'guide').
 *
 *  - publicPrices(site): the public price rules for quote.js and guide.html (GET ?api=prices&site=<key>).
 *    Only what a couple may see on the venue's website: no emails, keys, review links, fact sheet or lead data.
 *    When the venue chose "Save it for the tour" on setup.html, no amounts are sent (show: 'none').
 *  - guideButtons(): the "See our pricing guide" button for the first reply to a couple, when svcOn('guide').
 *
 * Hooks in Code.gs: one line in doGet (api=prices) and the buttons option of the first reply in submitInquiry.
 */

/* The pricing guide page for the venue being worked on: SITE_URL + 'guide.html?site=<key>'. Empty when there is no site. */
function guideUrl() { const r = siteRoot(); return r ? withE(r + 'guide.html?site=' + encodeURIComponent(SITE)) : ''; }

/* Button for the first reply email. Nothing when the service is off, there is no site, or the venue keeps prices for the tour. */
function guideButtons() {
  try {
    if (!svcOn('guide') || SETTINGS.PRICE === 'none') return [];
    const url = guideUrl();
    return url ? [{ label: 'See our pricing guide', url: url }] : [];
  } catch (err) { Logger.log('Guide button failed: ' + err); return []; }
}

/* Public price rules. Same numbers priceFor() and the first reply use, so the widget and the email always agree. */
function publicPrices(site) {
  useVenue(site);
  let cache = null; try { cache = CacheService.getScriptCache(); const hit = cache.get('prices:' + SITE); if (hit) return JSON.parse(hit); } catch (err) { Logger.log(err); }
  const P = VENUE.pricing, show = ['start', 'range', 'none'].indexOf(SETTINGS.PRICE) >= 0 ? SETTINGS.PRICE : 'start', hide = show === 'none';
  const L = publicLook(SITE), E = SETTINGS.EVENT || {};
  const today = iso(new Date());
  let booked = [];
  try { booked = Array.from(bookedSet()).filter(d => /^\d{4}-\d{2}-\d{2}$/.test(d) && d >= today).sort(); } catch (err) { Logger.log('Prices: booked dates failed: ' + err); }
  const out = {
    ok: true, site: SITE, name: VENUE.name, owner: VENUE.human || VENUE.owner, phone: VENUE.phone, tagline: VENUE.tagline, address: VENUE.address,
    look: { main: L.main, accent: L.accent, font: L.font, shape: L.shape },
    show: show,
    rows: hide ? [] : P.rows.map(r => ({ name: r.name, days: r.days.slice(), peak: r.peak, off: r.off })),
    days: P.rows.map(r => ({ name: r.name, days: r.days.slice() })),
    peakMonths: P.peakMonths.slice(), depositPct: P.depositPct, balanceDays: P.balanceDays || 0,
    includes: P.includesShort, capacity: VENUE.capacity, mainRoom: VENUE.mainRoom, overflow: VENUE.overflowText,
    eventDays: (E.days || [0, 1, 2, 3, 4, 5, 6]).slice(), blocked: (E.blocked || []).slice(), booked: booked,
    tour: { days: VENUE.tourDays || '', length: VENUE.tourLength || '' },
    faq: (VENUE.faq || []).map(f => [f[0], f[2]]),
    formUrl: formLink(), guideUrl: guideUrl(),
    services: { quote: svcOn('quote'), guide: svcOn('guide') }
  };
  try { if (cache) cache.put('prices:' + SITE, JSON.stringify(out), 60); } catch (err) { Logger.log(err); }
  return out;
}
