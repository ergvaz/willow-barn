/* The Lumen Loft: sample venue module for the Reply Vow demo. Inquiry form type: instant date checker. */
window.RV_VENUES = window.RV_VENUES || {};
(function () {
  var IMG = 'assets/img/lumen/';

  var config = {
    key: 'lumen',
    name: 'The Lumen Loft', initials: 'LL', owner: 'Marcus',
    email: 'hello@lumenloft.example', phone: '(555) 010-2180', address: '218 Foundry Street, 5th floor, Riverton', instagram: '@thelumenloft',
    brand: { primary: ['#16181d', '#d9d3c8'], accent: ['#c8693a', '#e08a5b'] },
    photos: { hero: IMG + 'hero.webp', heroAlt: 'Rooftop terrace set for a wedding dinner under string lights, with the city skyline at sunset', flow: IMG + 'g-firstdance.webp', cta: IMG + 'accent-table.webp' },
    tagline: 'A top-floor loft downtown with skyline windows and a rooftop terrace. Vows at sunset, dinner in the hall, dancing over the city.',
    facts: [['220', 'guests seated'], ['5th floor', 'skyline on three sides'], ['14 ft', 'factory windows'], ['1 AM', 'last dance']],
    capacity: 220, mainRoom: 'the Main Hall',
    overflowText: 'we open the Rooftop Terrace for dinner as well, which brings us to 280 seated across the two spaces',
    overflowShort: 'We open the Rooftop Terrace too, for 280 seated.',
    spacesTitle: 'Three rooms, one floor', spacesLede: 'Vows on the roof at sunset, dinner in the hall, a nightcap in the lounge. Nobody ever leaves the fifth floor.',
    spaces: [
      { name: 'The Main Hall', img: IMG + 'space-hall.webp', cap: 'Seats 220', text: 'Pressed-tin ceilings, cast-iron columns and tall windows on two sides. Dinner and dancing happen here.', best: 'Best for dinner and dancing', alt: 'Bright loft hall with tall windows and white chairs set for a ceremony' },
      { name: 'The Rooftop Terrace', img: IMG + 'space-terrace.webp', cap: 'Holds 180', text: 'One flight up, open to the sky, with the whole skyline behind you. Fire tables come on at dusk.', best: 'Best for ceremonies and cocktail hour', alt: 'Rooftop terrace with white sofas and a fire table, city skyline at twilight' },
      { name: 'The Skyline Lounge', img: IMG + 'space-lounge.webp', cap: 'Seats 40', text: 'A quiet corner room with floor-to-ceiling glass. Getting ready by day, whiskey and a view by night.', best: 'Best for getting ready and late-night drinks', alt: 'Dark lounge with marble tables beside floor-to-ceiling windows over downtown' }
    ],
    gallery: [
      [IMG + 'g-firstdance.webp', 1.5, 'First dance under the terrace lights'],
      [IMG + 'g-marquee.webp', .667, 'A quiet minute by the marquee wall'],
      [IMG + 'g-toast.webp', .667, 'Toasts on the roof at blue hour'],
      [IMG + 'g-table.webp', .667, 'Candlelit table in the Main Hall'],
      [IMG + 'g-bar.webp', .667, 'The terrace bar just before guests arrive'],
      [IMG + 'g-walk.webp', 1.5, 'Two minutes from the front door'],
      [IMG + 'g-terrace.webp', 1.78, 'The terrace on a clear afternoon']
    ],
    pricing: {
      peakMonths: [4, 5, 6, 7, 8, 9], peakLabel: 'May to Oct', offLabel: 'Nov to Apr', depositPct: 25, balanceDays: 60,
      rows: [
        { name: 'Saturday', days: [6], peak: 9800, off: 7800 },
        { name: 'Friday', days: [5], peak: 7200, off: 5900 },
        { name: 'Sunday', days: [0], peak: 6400, off: 5200 },
        { name: 'Monday to Thursday', days: [1, 2, 3, 4], peak: 4200, off: 3600 }
      ],
      includes: ['The whole fifth floor and the rooftop', 'Tables, chairs and linens for 220', 'House sound system and lighting', 'Two getting-ready suites', 'Venue manager on the day', 'Any licensed caterer'],
      includesShort: 'the whole floor and rooftop, tables, chairs, linens, sound, lighting and a venue manager on the day'
    },
    tourWord: 'tour', tourTitle: 'Tour the loft', tourTimes: [[3, 17.5], [6, 11], [6, 14]], tourWhen: 'Wednesday evenings and Saturdays', tourLength: 'about 30 minutes',
    tourHours: 'Wednesdays at 5:30 PM<br>Saturdays at 11 AM and 2 PM',
    directions: 'Use the Foundry Street entrance and take the elevator to 5. The garage next door is free for tours.',
    meetSpot: 'Marcus will meet you at the elevator on the fifth floor.',
    planQuestion: 'are you picturing the ceremony on the rooftop, or inside the Main Hall?',
    guestOptions: [['Under 80', 60], ['80 to 150', 120], ['150 to 220', 180], ['More than 220', 250]],
    budgets: [['Under $6k', 0, 6000], ['$6k to $9k', 6000, 9000], ['$9k to $14k', 9000, 14000], ['Not sure yet']],
    eventTypes: ['Wedding', 'Elopement or micro wedding', 'Rehearsal dinner', 'Birthday, quinceañera or other party', 'Company or corporate event'],
    answers: [
      [/skyline|window|view|rooftop|sunset/i, 'The skyline at sunset is the reason most couples choose us.', 'start'],
      [/rain|weather|wind/i, 'If the weather turns, the ceremony moves into the Main Hall in front of the west windows, so you keep the skyline behind you. We make the call together by noon that day, and the terrace still opens for cocktails if it clears.'],
      [/cater|food|menu/i, 'Any licensed caterer is welcome and there is no food minimum. The loft has a full prep kitchen, and I can send our list of six caterers who know the space well.'],
      [/bar|alcohol|drink|liquor/i, 'You can bring your own alcohol with a licensed bartender, and there is no corkage fee. Both built-in bars are included.'],
      [/park|garage|valet/i, 'The Foundry Street garage next door has 150 spaces at a flat $8 evening rate, and valet can be added.'],
      [/elevator|access|wheelchair|stairs/i, 'Two elevators run from the lobby to the fifth floor, and a lift goes up to the terrace, so every space is step-free.'],
      [/music|band|dj|curfew|noise|late/i, 'Music can run until 12:45 AM indoors, with the last dance at 1. On the terrace, amplified music ends at 10 PM.']
    ],
    followups: [
      'Did the tour times work for you? I can hold Wednesday at 5:30 or a Saturday slot, or you can book your date online from the link in my first note.',
      'Here is the terrace at sunset last weekend. Your date is still open, and tours run Wednesday evenings and Saturdays.',
      'Quick one: are you still looking at venues for your date? Even a "not yet" helps us plan.',
      'Should we keep your date in mind? Reply and we will hold a tour time for you. Otherwise this is our last note.'
    ],
    thankYou: 'Thank you for celebrating with us. Seeing the terrace full of your people at sunset was a joy, and we hope you are still smiling.',
    faq: [
      ['What happens if it rains?', 'The ceremony moves into the Main Hall in front of the west windows, so the skyline is still behind you. We decide together by noon on the day.'],
      ['Can we bring our own caterer?', 'Yes. Any licensed and insured caterer is welcome, and there is no food minimum. The loft has a full prep kitchen.'],
      ['Can we bring our own alcohol?', 'Yes, with a licensed bartender. There is no corkage fee, and both built-in bars are yours for the night.'],
      ['How do we hold our date?', 'A signed agreement and a 25% deposit hold your date, and you can do both online. The balance is due 60 days before.'],
      ['How late can the music go?', 'Until 12:45 AM in the Main Hall, with the last dance at 1. Amplified music on the terrace ends at 10 PM.'],
      ['Is there parking?', 'The Foundry Street garage next door has 150 spaces at a flat $8 evening rate. Valet can be added.'],
      ['Is the loft step-free?', 'Yes. Two elevators reach the fifth floor, and a lift goes up to the terrace.'],
      ['Can we visit first?', 'Please do. Tours run Wednesdays at 5:30 PM and Saturdays at 11 AM and 2 PM, and you can pick a time right from your reply.']
    ],
    reviews: [
      ['I checked our date on my lunch break and had the price and tour times before my coffee went cold. We booked online that weekend.', 'Imani, married September 2026'],
      ['Sunset vows on the roof, then one flight down to dinner. Our guests still bring up that skyline.', 'Sofia, married June 2026'],
      ['Rain at four, so we moved in front of the big windows. Honestly it was the better photo.', 'Grace, married October 2026']
    ],
    lostReasons: ['Date taken', 'Over budget', 'Chose another venue', 'Guest count too big', 'Other'],
    sources: ['Website', 'Website', 'Website', 'Instagram', 'The Knot', 'Google', 'Zola'],
    sampleCouple: { type: 'Wedding', guests: '150 to 220', name: 'Zoe Martin', partner: 'Theo', email: 'zoe.martin@example.com', phone: '(555) 014-3318', budget: '$9k to $14k', msg: 'We love the skyline windows! Hoping for a rooftop ceremony at sunset. What happens if it rains?' },

    booking: { style: 'online', schedLink: '', bookLink: '' },
    voice: { persona: 'assistant', assistantName: 'Nova' },
    approve: 'none',
    mail: { design: 'loft', colors: { main: '#16181d', accent: '#c8693a', paper: '#f2f0ec', soft: '#ece8e1', ink: '#16181d' } },
    fonts: {
      href: 'https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,400..800&family=Instrument+Sans:wght@400..700&family=Instrument+Serif:ital@1&display=swap',
      display: '"Bricolage Grotesque", "Arial Narrow", system-ui, sans-serif', body: '"Instrument Sans", system-ui, sans-serif'
    },
    picker: { blurb: 'City loft. Books online.', form: 'Instant date checker', swatch: ['#16181d', '#c8693a'] }
  };

  var css = `
.site-lumen{--lm-bg:#16181d;--lm-bg2:#1e2128;--lm-ink:#f2f0ec;--lm-mute:#b3afa7;--lm-line:rgba(242,240,236,.16);--lm-cu:#c8693a;--lm-cu2:#e08a5b;--lm-paper:#f2f0ec;--lm-soft:#e6e1d8;--lm-dark:#16181d;--lm-cud:#9c4a22;--lm-pline:rgba(22,24,29,.16);--lm-pad:clamp(16px,5vw,64px);--lm-nav:60px;
 --lm-d:"Bricolage Grotesque","Arial Narrow",system-ui,sans-serif;--lm-b:"Instrument Sans",system-ui,sans-serif;--lm-s:"Instrument Serif",Georgia,serif;
 color-scheme:dark;background:var(--lm-bg);color:var(--lm-ink);font:400 17px/1.55 var(--lm-b);-webkit-font-smoothing:antialiased;overflow-x:clip}
.site-lumen *,.site-lumen *::before,.site-lumen *::after{box-sizing:border-box}
.site-lumen img{display:block;max-width:100%}
.site-lumen h1,.site-lumen h2,.site-lumen h3,.site-lumen p,.site-lumen ul,.site-lumen figure,.site-lumen blockquote{margin:0;padding:0}
.site-lumen ul{list-style:none}
.site-lumen button,.site-lumen input,.site-lumen select,.site-lumen textarea{font:inherit;color:inherit;border-radius:0}
.site-lumen button{cursor:pointer;-webkit-tap-highlight-color:transparent}
.site-lumen a{color:inherit}
.site-lumen :focus-visible{outline:2px solid var(--lm-cu2);outline-offset:2px}
.site-lumen .lm-wrap{max-width:1280px;margin:0 auto;padding-inline:var(--lm-pad)}
.site-lumen .lm-i{font-family:var(--lm-s);font-style:italic;font-weight:400;letter-spacing:-.01em;color:var(--lm-cu2)}

/* buttons */
.site-lumen .lm-btn{display:inline-flex;align-items:center;justify-content:center;gap:10px;min-height:52px;padding:0 24px;border:1.5px solid var(--lm-cu);background:var(--lm-cu);color:#16181d;font:650 17px/1 var(--lm-b);text-decoration:none;white-space:nowrap;transition:background .15s,color .15s,border-color .15s}
.site-lumen .lm-btn::after{content:"";width:9px;height:9px;border-top:2px solid currentColor;border-right:2px solid currentColor;transform:rotate(45deg);flex:none;margin-left:2px}
.site-lumen .lm-btn:hover{background:var(--lm-cu2);border-color:var(--lm-cu2)}
.site-lumen .lm-btn.lm-ghost{background:transparent;color:var(--lm-ink);border-color:rgba(242,240,236,.55)}
.site-lumen .lm-btn.lm-ghost::after{transform:rotate(135deg);margin:-4px 0 0 2px}
.site-lumen .lm-btn.lm-ghost:hover{border-color:var(--lm-ink);background:rgba(242,240,236,.08)}
.site-lumen .lm-btn.lm-sm{min-height:44px;padding:0 16px;font-size:15px}
.site-lumen .lm-btn.lm-sm::after{display:none}
.site-lumen .lm-btn.lm-ink{background:var(--lm-dark);border-color:var(--lm-dark);color:var(--lm-paper)}
.site-lumen .lm-btn.lm-ink:hover{background:#2a2e37;border-color:#2a2e37}
.site-lumen .lm-btn.lm-wide{width:100%}

/* nav */
.site-lumen .lm-nav{position:sticky;top:var(--bar,0px);z-index:30;height:var(--lm-nav);display:flex;align-items:center;justify-content:space-between;gap:16px;padding-inline:var(--lm-pad);background:rgba(22,24,29,.92);backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);border-bottom:1px solid var(--lm-line)}
.site-lumen .lm-logo{display:inline-flex;align-items:center;gap:10px;min-height:44px;font:800 20px/1 var(--lm-d);letter-spacing:-.02em;text-decoration:none;white-space:nowrap}
.site-lumen .lm-logo i{display:block;width:12px;height:12px;background:var(--lm-cu);flex:none}
.site-lumen .lm-nav nav{display:flex;align-items:center;gap:clamp(14px,2.2vw,30px)}
.site-lumen .lm-nav nav a{display:none;align-items:center;justify-content:center;min-height:44px;min-width:44px;font-size:15px;font-weight:500;text-decoration:none;color:var(--lm-mute)}
.site-lumen .lm-nav nav a:hover{color:var(--lm-ink)}

/* hero */
.site-lumen .lm-hero{position:relative;display:grid;isolation:isolate}
.site-lumen .lm-hero-pic{position:relative;min-height:min(540px,60svh);display:flex;align-items:flex-end;overflow:hidden}
.site-lumen .lm-hero-pic>img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:50% 40%;z-index:-2}
.site-lumen .lm-hero-pic::before{content:"";position:absolute;inset:0;z-index:-1;background:linear-gradient(180deg,rgba(22,24,29,.25) 0%,rgba(22,24,29,.1) 30%,rgba(22,24,29,.82) 78%,#16181d 100%)}
.site-lumen .lm-hero-txt{padding:96px var(--lm-pad) 24px;width:100%}
.site-lumen .lm-kick{display:flex;align-items:center;gap:12px;font-size:14px;font-weight:600;letter-spacing:.04em;color:var(--lm-ink);margin-bottom:16px}
.site-lumen .lm-kick::before{content:"";width:32px;height:2px;background:var(--lm-cu);flex:none}
.site-lumen .lm-hero h1{font:800 clamp(52px,14.5vw,84px)/.9 var(--lm-d);letter-spacing:-.045em;text-wrap:balance}
.site-lumen .lm-hero h1 .lm-i{font-size:1.04em;letter-spacing:-.03em;padding-right:.04em}
.site-lumen .lm-hero-txt>p{margin-top:18px;max-width:34em;font-size:17px;color:#dcd8d0}
.site-lumen .lm-hero-cta{display:flex;gap:12px;margin-top:24px;flex-wrap:wrap}
.site-lumen .lm-hero-txt{padding-bottom:36px}
.site-lumen .lm-date{padding-block:clamp(40px,7vw,96px)}
.site-lumen .lm-date-grid{display:grid;gap:24px}
.site-lumen .lm-date-intro .lm-lede{margin-bottom:0}
.site-lumen .lm-date-pts{list-style:none;margin:20px 0 0;padding:0;display:grid;gap:10px}
.site-lumen .lm-date-pts li{position:relative;padding-left:22px;color:#dcd8d0;font-size:16px}
.site-lumen .lm-date-pts li::before{content:"";position:absolute;left:0;top:.6em;width:10px;height:2px;background:var(--lm-cu)}
.site-lumen .lm-date .lm-hero-form{padding:0}@media (max-width:399px){.site-lumen .lm-chk{padding-inline:4px!important}}@media (max-width:359px){.site-lumen .lm-logo{font-size:17px!important;gap:7px}.site-lumen .lm-nav{gap:8px;padding-inline:12px}.site-lumen .lm-nav nav>*{padding-inline:10px!important;font-size:14px!important}.site-lumen .lm-date-grid{padding-inline:4px!important}.site-lumen .lm-date-intro{padding-inline:12px}}
.site-lumen .lm-hero-form{padding:0 0 8px;scroll-margin-top:calc(var(--bar,0px) + var(--lm-nav))}

/* date checker (paper card) */
.site-lumen .lm-chk{color-scheme:light;background:var(--lm-paper);color:var(--lm-dark);border-top:4px solid var(--lm-cu);padding:20px 12px 20px;position:relative}
.site-lumen .lm-chk-head{display:flex;align-items:flex-end;justify-content:space-between;gap:12px;padding:0 4px 14px}
.site-lumen .lm-chk-head h2{font:800 30px/1 var(--lm-d);letter-spacing:-.035em}
.site-lumen .lm-chk-head p{font-size:14px;color:#565a63;margin-top:6px}
.site-lumen .lm-steps{display:flex;gap:6px;flex:none;font-size:13px;font-weight:600;color:#6a6e77}
.site-lumen .lm-steps span{display:flex;align-items:center;justify-content:center;width:26px;height:26px;border:1.5px solid var(--lm-pline)}
.site-lumen .lm-steps span.on{background:var(--lm-dark);border-color:var(--lm-dark);color:var(--lm-paper)}
.site-lumen .lm-cal-top{display:flex;align-items:center;justify-content:space-between;border:1px solid var(--lm-pline);border-bottom:0}
.site-lumen .lm-cal-top b{font:700 19px/1 var(--lm-d);letter-spacing:-.02em}
.site-lumen .lm-cal-top button{width:52px;height:48px;border:0;background:none;display:flex;align-items:center;justify-content:center}
.site-lumen .lm-cal-top button::before{content:"";width:10px;height:10px;border-top:2px solid var(--lm-dark);border-right:2px solid var(--lm-dark);transform:rotate(45deg);margin-right:4px}
.site-lumen .lm-cal-top button[data-m="-1"]::before{transform:rotate(-135deg);margin:0 0 0 4px}
.site-lumen .lm-cal-top button:disabled{opacity:.25;cursor:default}
.site-lumen .lm-cal-top button:not(:disabled):hover{background:var(--lm-soft)}
.site-lumen .lm-dow{display:grid;grid-template-columns:repeat(7,1fr);border:1px solid var(--lm-pline);border-bottom:0;background:var(--lm-dark);color:var(--lm-paper);font-size:12px;font-weight:600;text-align:center;line-height:26px}
.site-lumen .lm-grid{display:grid;grid-template-columns:repeat(7,1fr);border-left:1px solid var(--lm-pline);border-top:1px solid var(--lm-pline)}
.site-lumen .lm-grid>span,.site-lumen .lm-day{border-right:1px solid var(--lm-pline);border-bottom:1px solid var(--lm-pline);min-height:52px}
.site-lumen .lm-day{position:relative;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;padding:4px 0;background:none;border-top:0;border-left:0;min-width:0;font:600 16px/1 var(--lm-b);color:var(--lm-dark);font-variant-numeric:tabular-nums}
.site-lumen .lm-day small{font-size:11px;font-weight:500;color:#5d616a;letter-spacing:-.01em}
.site-lumen .lm-day.lm-prime small{color:var(--lm-cud);font-weight:700}
.site-lumen .lm-day:not(:disabled):hover{background:var(--lm-soft)}
.site-lumen .lm-day:disabled{color:#a8a6a0;cursor:default}
.site-lumen .lm-day.lm-taken{color:#8b8984;background:repeating-linear-gradient(135deg,transparent 0 5px,rgba(22,24,29,.07) 5px 6px)}
.site-lumen .lm-day.lm-taken b{font-weight:600;text-decoration:line-through}
.site-lumen .lm-day.lm-taken small{color:#8b8984}
.site-lumen .lm-day b{font-weight:600}
.site-lumen .lm-day.lm-sel,.site-lumen .lm-day.lm-sel:hover{background:var(--lm-dark);color:var(--lm-paper)}
.site-lumen .lm-day.lm-sel small{color:var(--lm-cu2)}
.site-lumen .lm-day.lm-sel.lm-taken{background:#55585f;color:#fff}
.site-lumen .lm-day.lm-sel.lm-taken small{color:#e6e1d8}
.site-lumen .lm-legend{display:flex;flex-wrap:wrap;gap:6px 16px;padding:10px 4px 0;font-size:13px;color:#565a63}
.site-lumen .lm-legend span{display:inline-flex;align-items:center;gap:6px}
.site-lumen .lm-legend i{width:12px;height:12px;border:1px solid var(--lm-pline);display:block}
.site-lumen .lm-legend i.t{background:repeating-linear-gradient(135deg,transparent 0 3px,rgba(22,24,29,.3) 3px 4px)}
.site-lumen .lm-flex{display:flex;align-items:center;gap:10px;width:100%;min-height:48px;margin-top:12px;padding:0 14px;border:1.5px solid var(--lm-pline);background:none;font-size:16px;font-weight:600;color:var(--lm-dark);text-align:left}
.site-lumen .lm-flex::before{content:"";width:18px;height:18px;border:1.5px solid var(--lm-dark);flex:none}
.site-lumen .lm-flex[aria-pressed="true"]{border-color:var(--lm-dark);background:var(--lm-soft)}
.site-lumen .lm-flex[aria-pressed="true"]::before{background:var(--lm-dark);box-shadow:inset 0 0 0 3px var(--lm-paper)}
.site-lumen .lm-lab{display:block;font-size:14px;font-weight:650;margin:18px 4px 8px;color:var(--lm-dark)}
.site-lumen .lm-lab em{font-style:normal;font-weight:400;color:#62666f}
.site-lumen .lm-chips{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.site-lumen .lm-chip{min-height:46px;padding:4px 8px;border:1.5px solid var(--lm-pline);background:none;font-size:15.5px;font-weight:550;color:var(--lm-dark)}
.site-lumen .lm-chip:hover{border-color:var(--lm-dark)}
.site-lumen .lm-chip[aria-pressed="true"]{background:var(--lm-dark);border-color:var(--lm-dark);color:var(--lm-paper)}
.site-lumen .lm-res{margin-top:12px;border-left:4px solid var(--lm-cu);background:#fff;padding:14px 14px 14px 16px;min-height:86px;display:flex;flex-direction:column;justify-content:center}
.site-lumen .lm-res.lm-empty{background:none;border:1.5px dashed var(--lm-pline);color:#565a63;font-size:15px;padding:14px 16px}
.site-lumen .lm-res.lm-no{border-left-color:var(--lm-dark)}
.site-lumen .lm-res-t{font:750 21px/1.15 var(--lm-d);letter-spacing:-.025em;text-wrap:balance}
.site-lumen .lm-res-t u{text-decoration:none;color:var(--lm-cud)}
.site-lumen .lm-res-s{font-size:15px;line-height:1.45;color:#3c4048;margin-top:6px}
.site-lumen .lm-alt{display:flex;flex-wrap:wrap;gap:8px;margin-top:10px}
.site-lumen .lm-alt button{min-height:46px;padding:0 14px;border:1.5px solid var(--lm-dark);background:none;font-size:15.5px;font-weight:650;color:var(--lm-dark)}
.site-lumen .lm-alt button:hover{background:var(--lm-dark);color:var(--lm-paper)}
.site-lumen .lm-err{display:none;font-size:14.5px;font-weight:600;color:#a3271b;margin:8px 4px 0}
.site-lumen .lm-err.on{display:block}
.site-lumen .lm-go{margin-top:18px}
.site-lumen .lm-fine{font-size:13.5px;line-height:1.45;color:#565a63;margin:10px 4px 0;text-align:center}
.site-lumen .lm-sum{display:flex;align-items:center;justify-content:space-between;gap:10px;border:1.5px solid var(--lm-dark);padding:10px 8px 10px 14px}
.site-lumen .lm-sum div{font-size:15px;line-height:1.35;min-width:0}
.site-lumen .lm-sum b{display:block;font:750 18px/1.15 var(--lm-d);letter-spacing:-.02em}
.site-lumen .lm-sum button{min-height:44px;padding:0 10px;border:0;background:none;font-size:15px;font-weight:650;text-decoration:underline;text-underline-offset:3px;color:var(--lm-dark);flex:none}
.site-lumen .lm-f2{display:grid;grid-template-columns:1fr;gap:0 10px}
.site-lumen .lm-fld label{display:block;font-size:14px;font-weight:650;margin:14px 4px 6px}
.site-lumen .lm-fld label em{font-style:normal;font-weight:400;color:#62666f}
.site-lumen .lm-fld input,.site-lumen .lm-fld select,.site-lumen .lm-fld textarea{display:block;width:100%;min-height:50px;padding:10px 12px;border:1.5px solid rgba(22,24,29,.32);background:#fff;color:var(--lm-dark);font-size:16px;line-height:1.35;appearance:none;-webkit-appearance:none}
.site-lumen .lm-fld textarea{min-height:84px;resize:vertical}
.site-lumen .lm-fld select{background-image:linear-gradient(45deg,transparent 50%,#16181d 50%),linear-gradient(135deg,#16181d 50%,transparent 50%);background-position:calc(100% - 20px) 22px,calc(100% - 14px) 22px;background-size:6px 6px,6px 6px;background-repeat:no-repeat;padding-right:36px}
.site-lumen .lm-fld input:focus,.site-lumen .lm-fld select:focus,.site-lumen .lm-fld textarea:focus{outline:2px solid var(--lm-dark);outline-offset:0;border-color:var(--lm-dark)}
.site-lumen .lm-fld.bad input{border-color:#a3271b;background:#fff6f4}
.site-lumen .lm-done{text-align:left;padding:8px 4px 0}
.site-lumen .lm-done h3{font:800 28px/1.02 var(--lm-d);letter-spacing:-.035em}
.site-lumen .lm-done p{margin:10px 0 16px;font-size:16px;color:#3c4048}
.site-lumen [hidden]{display:none!important}

/* facts */
.site-lumen .lm-facts{display:grid;grid-template-columns:1fr 1fr;border-top:1px solid var(--lm-line);border-bottom:1px solid var(--lm-line);margin-top:0}
.site-lumen .lm-facts div{padding:20px var(--lm-pad) 20px;border-right:1px solid var(--lm-line);border-bottom:1px solid var(--lm-line)}
.site-lumen .lm-facts div:nth-child(2n){border-right:0;padding-left:20px}
.site-lumen .lm-facts div:nth-last-child(-n+2){border-bottom:0}
.site-lumen .lm-facts b{display:block;font:800 clamp(34px,8.6vw,64px)/.95 var(--lm-d);letter-spacing:-.045em;white-space:nowrap}
.site-lumen .lm-facts span{display:block;margin-top:6px;font-size:14.5px;color:var(--lm-mute)}

/* sections */
.site-lumen .lm-sec{padding-block:clamp(56px,9vw,120px);scroll-margin-top:calc(var(--bar,0px) + var(--lm-nav))}
.site-lumen .lm-num{display:flex;align-items:center;gap:12px;font-size:14px;font-weight:600;letter-spacing:.04em;color:var(--lm-cu2);margin-bottom:14px}
.site-lumen .lm-num::after{content:"";height:1px;flex:1;background:var(--lm-line)}
.site-lumen .lm-h2{font:800 clamp(40px,9.5vw,88px)/.92 var(--lm-d);letter-spacing:-.045em;text-wrap:balance}
.site-lumen .lm-lede{margin-top:16px;max-width:36em;font-size:clamp(17px,1.5vw,20px);color:var(--lm-mute)}

/* spaces */
.site-lumen .lm-space{display:grid;gap:18px;margin-top:40px}
.site-lumen .lm-space+.lm-space{margin-top:56px}
.site-lumen .lm-space-pic{position:relative;overflow:hidden;aspect-ratio:4/3;background:var(--lm-bg2)}
.site-lumen .lm-space-pic img{width:100%;height:100%;object-fit:cover}
.site-lumen .lm-space-pic span{position:absolute;left:0;bottom:0;background:var(--lm-cu);color:#16181d;font-size:14px;font-weight:700;padding:8px 12px}
.site-lumen .lm-space-n{font:800 15px/1 var(--lm-d);color:var(--lm-cu2);letter-spacing:.02em}
.site-lumen .lm-space h3{font:800 clamp(32px,6.4vw,56px)/.95 var(--lm-d);letter-spacing:-.04em;margin-top:8px}
.site-lumen .lm-space p{margin-top:12px;color:#d5d1c9;max-width:30em}
.site-lumen .lm-space .lm-best{margin-top:16px;padding-top:12px;border-top:1px solid var(--lm-line);font-size:15px;color:var(--lm-mute)}

/* how (paper) */
.site-lumen .lm-how{background:var(--lm-paper);color:var(--lm-dark);color-scheme:light}
.site-lumen .lm-how .lm-num{color:var(--lm-cud)}
.site-lumen .lm-how .lm-num::after{background:var(--lm-pline)}
.site-lumen .lm-how .lm-lede{color:#454952}
.site-lumen .lm-how .lm-i{color:var(--lm-cud)}
.site-lumen .lm-how-grid{display:grid;margin-top:36px;border-top:2px solid var(--lm-dark)}
.site-lumen .lm-step{padding:22px 0 24px;border-bottom:1px solid var(--lm-pline);display:grid;grid-template-columns:64px 1fr;gap:0 8px;align-items:start}
.site-lumen .lm-step>b{font:800 52px/.85 var(--lm-d);letter-spacing:-.05em;color:var(--lm-cu)}
.site-lumen .lm-step h3{font:800 25px/1.05 var(--lm-d);letter-spacing:-.03em}
.site-lumen .lm-step p{margin-top:8px;font-size:16.5px;color:#3c4048}
.site-lumen .lm-step small{display:inline-block;margin-top:12px;font-size:13.5px;font-weight:650;border:1.5px solid var(--lm-dark);padding:4px 8px}
.site-lumen .lm-how-foot{display:flex;flex-wrap:wrap;align-items:center;gap:14px 20px;margin-top:28px}
.site-lumen .lm-how-foot p{font-size:15px;color:#454952;max-width:30em}

/* gallery */
.site-lumen .lm-gal{display:grid;grid-template-columns:repeat(2,1fr);grid-auto-flow:dense;gap:6px;margin-top:36px;padding-inline:6px}
.site-lumen .lm-gal figure{position:relative;overflow:hidden;background:var(--lm-bg2);aspect-ratio:2/3}
.site-lumen .lm-gal figure.w{grid-column:span 2;aspect-ratio:3/2}
.site-lumen .lm-gal img{width:100%;height:100%;object-fit:cover;transition:transform .5s}
.site-lumen .lm-gal figure:hover img{transform:scale(1.03)}
.site-lumen .lm-gal figcaption{position:absolute;left:0;right:0;bottom:0;padding:28px 12px 10px;font-size:13.5px;line-height:1.3;color:#fff;background:linear-gradient(transparent,rgba(12,13,16,.78))}
.site-lumen .lm-gal .lm-tile{grid-column:span 2;background:var(--lm-cu);color:#16181d;display:flex;flex-direction:column;justify-content:space-between;gap:20px;padding:20px;min-height:200px}
.site-lumen .lm-tile b{font:800 clamp(30px,7.4vw,54px)/.94 var(--lm-d);letter-spacing:-.04em}
.site-lumen .lm-tile span{font-size:15px;font-weight:600}

/* pricing */
.site-lumen .lm-price-grid{display:grid;gap:36px;margin-top:36px}
.site-lumen .lm-tbl{border-top:2px solid var(--lm-ink)}
.site-lumen .lm-tr{display:grid;grid-template-columns:1.25fr 1fr 1fr;align-items:baseline;gap:8px;padding:16px 0;border-bottom:1px solid var(--lm-line)}
.site-lumen .lm-tr.lm-th{font-size:13.5px;color:var(--lm-mute);padding:10px 0}
.site-lumen .lm-tr>*:not(:first-child){text-align:right}
.site-lumen .lm-tr span:first-child{font-weight:600;font-size:16.5px;line-height:1.25}
.site-lumen .lm-tr b{font:800 clamp(24px,6vw,40px)/1 var(--lm-d);letter-spacing:-.04em;font-variant-numeric:tabular-nums}
.site-lumen .lm-tr b+b{color:var(--lm-mute)}
.site-lumen .lm-tr.lm-top b:nth-child(2){color:var(--lm-cu2)}
.site-lumen .lm-pnote{margin-top:14px;font-size:15px;color:var(--lm-mute)}
.site-lumen .lm-incl h3{font:800 24px/1.1 var(--lm-d);letter-spacing:-.03em;margin-bottom:6px}
.site-lumen .lm-incl li{display:flex;gap:12px;align-items:baseline;padding:12px 0;border-bottom:1px solid var(--lm-line);font-size:16.5px}
.site-lumen .lm-incl li::before{content:"";width:8px;height:8px;background:var(--lm-cu);flex:none;transform:translateY(-1px)}
.site-lumen .lm-incl .lm-btn{margin-top:24px}

/* reviews */
.site-lumen .lm-rev{background:var(--lm-bg2);border-top:1px solid var(--lm-line);border-bottom:1px solid var(--lm-line)}
.site-lumen .lm-rev-grid{display:grid;gap:32px;margin-top:32px}
.site-lumen .lm-rev-pic{aspect-ratio:4/5;overflow:hidden;max-height:520px;width:100%}
.site-lumen .lm-rev-pic img{width:100%;height:100%;object-fit:cover;object-position:50% 75%}
.site-lumen .lm-quotes{display:grid}
.site-lumen .lm-q{padding:22px 0;border-top:1px solid var(--lm-line)}
.site-lumen .lm-q:last-child{border-bottom:1px solid var(--lm-line)}
.site-lumen .lm-q blockquote{font:600 clamp(21px,2.3vw,28px)/1.22 var(--lm-d);letter-spacing:-.02em;text-wrap:pretty}
.site-lumen .lm-q:first-child blockquote{font-size:clamp(26px,3.6vw,44px);font-weight:750;line-height:1.08;letter-spacing:-.035em}
.site-lumen .lm-q cite{display:flex;align-items:center;gap:10px;margin-top:12px;font-style:normal;font-size:14.5px;color:var(--lm-mute)}
.site-lumen .lm-q cite::before{content:"";width:18px;height:2px;background:var(--lm-cu)}
.site-lumen .lm-tag{display:inline-block;font-size:13.5px;font-weight:600;border:1px solid var(--lm-line);padding:5px 10px;color:var(--lm-mute);margin-top:16px}

/* faq */
.site-lumen .lm-faq-grid{display:grid;gap:28px}
.site-lumen .lm-faq-pic{display:none}
.site-lumen .lm-faq-list{border-top:2px solid var(--lm-ink)}
.site-lumen .lm-faq-list details{border-bottom:1px solid var(--lm-line)}
.site-lumen .lm-faq-list summary{display:flex;align-items:center;justify-content:space-between;gap:16px;min-height:64px;padding:12px 0;cursor:pointer;list-style:none;font:700 clamp(19px,2vw,23px)/1.2 var(--lm-d);letter-spacing:-.02em}
.site-lumen .lm-faq-list summary::-webkit-details-marker{display:none}
.site-lumen .lm-faq-list summary::after{content:"+";flex:none;width:32px;height:32px;display:flex;align-items:center;justify-content:center;border:1px solid var(--lm-line);font:400 22px/1 var(--lm-b);color:var(--lm-cu2)}
.site-lumen .lm-faq-list details[open] summary::after{content:"\\2212";background:var(--lm-cu);color:#16181d;border-color:var(--lm-cu)}
.site-lumen .lm-faq-list details p{padding:0 48px 20px 0;color:#d5d1c9;max-width:40em}

/* closing band + footer */
.site-lumen .lm-end{position:relative;isolation:isolate;overflow:hidden;padding-block:clamp(72px,12vw,150px);border-top:1px solid var(--lm-line)}
.site-lumen .lm-end>img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;z-index:-2}
.site-lumen .lm-end::before{content:"";position:absolute;inset:0;z-index:-1;background:linear-gradient(90deg,rgba(22,24,29,.94) 0%,rgba(22,24,29,.7) 60%,rgba(22,24,29,.45) 100%)}
.site-lumen .lm-end p{margin:16px 0 26px;max-width:30em;font-size:18px;color:#dcd8d0}
.site-lumen .lm-foot{border-top:1px solid var(--lm-line);padding-block:40px 36px;font-size:15.5px;color:var(--lm-mute)}
.site-lumen .lm-foot-grid{display:grid;gap:28px}
.site-lumen .lm-foot .lm-logo{font-size:26px;color:var(--lm-ink)}
.site-lumen .lm-foot h3{font:700 14px/1 var(--lm-b);color:var(--lm-ink);margin-bottom:10px;letter-spacing:.02em}
.site-lumen .lm-foot-end{margin-top:32px;padding-top:18px;border-top:1px solid var(--lm-line);display:flex;flex-wrap:wrap;gap:6px 24px;justify-content:space-between;font-size:14.5px}

@media (min-width:480px){
 .site-lumen .lm-chk{padding:24px 20px}
}
@media (min-width:600px){
 .site-lumen .lm-chk{max-width:640px;margin:0 auto;padding:28px}
 .site-lumen .lm-chips{grid-template-columns:repeat(4,1fr)}
 .site-lumen .lm-chip{font-size:15px;padding:4px}
 .site-lumen .lm-f2{grid-template-columns:1fr 1fr}
 .site-lumen .lm-gal{gap:8px;padding-inline:8px}
 .site-lumen .lm-foot-grid{grid-template-columns:1.3fr 1fr 1fr}
}
@media (min-width:768px){
 .site-lumen{--lm-nav:68px}
 .site-lumen .lm-nav nav a{display:inline-flex}
 .site-lumen .lm-logo{font-size:22px}
 .site-lumen .lm-hero h1{font-size:clamp(84px,11.5vw,104px)}
 .site-lumen .lm-facts{grid-template-columns:repeat(4,1fr)}
 .site-lumen .lm-facts div,.site-lumen .lm-facts div:nth-child(2n){border-bottom:0;border-right:1px solid var(--lm-line);padding:26px 24px}
 .site-lumen .lm-facts div:first-child{padding-left:var(--lm-pad)}
 .site-lumen .lm-facts div:last-child{border-right:0}
 .site-lumen .lm-facts b{font-size:clamp(34px,4.6vw,64px)}
 .site-lumen .lm-space{grid-template-columns:7fr 5fr;gap:clamp(24px,4vw,56px);align-items:end;margin-top:56px}
 .site-lumen .lm-space+.lm-space{margin-top:clamp(56px,7vw,96px)}
 .site-lumen .lm-space:nth-of-type(even){grid-template-columns:5fr 7fr}
 .site-lumen .lm-space:nth-of-type(even) .lm-space-pic{order:2}
 .site-lumen .lm-space-pic{aspect-ratio:3/2}
 .site-lumen .lm-space-body{padding-bottom:8px}
 .site-lumen .lm-how-grid{grid-template-columns:repeat(3,1fr)}
 .site-lumen .lm-step{display:block;padding:26px 24px 28px 0;border-bottom:1px solid var(--lm-pline)}
 .site-lumen .lm-step+.lm-step{padding-left:24px;border-left:1px solid var(--lm-pline)}
 .site-lumen .lm-step>b{display:block;font-size:84px;margin-bottom:18px}
 .site-lumen .lm-gal{grid-template-columns:repeat(4,1fr)}
 .site-lumen .lm-gal figure.w{aspect-ratio:auto;min-height:100%}
 .site-lumen .lm-gal figure.w.solo{aspect-ratio:3/2}
 .site-lumen .lm-gal .lm-tile{padding:28px;min-height:0}
 .site-lumen .lm-tile b{font-size:clamp(40px,5.2vw,76px)}
 .site-lumen .lm-price-grid{grid-template-columns:7fr 5fr;gap:clamp(32px,5vw,72px);align-items:start}
 .site-lumen .lm-rev-grid{grid-template-columns:4fr 8fr;gap:clamp(28px,5vw,64px);align-items:start}
 .site-lumen .lm-rev-pic{max-height:none;position:sticky;top:calc(var(--bar,0px) + var(--lm-nav) + 24px)}
 .site-lumen .lm-faq-grid{grid-template-columns:5fr 7fr;gap:clamp(28px,5vw,72px);align-items:start}
 .site-lumen .lm-faq-pic{display:block;margin-top:28px;aspect-ratio:16/9;overflow:hidden}
 .site-lumen .lm-faq-pic img{width:100%;height:100%;object-fit:cover;object-position:50% 12%}
 .site-lumen .lm-faq-side{position:sticky;top:calc(var(--bar,0px) + var(--lm-nav) + 24px)}
}
@media (min-width:1024px){
 .site-lumen .lm-hero-pic{min-height:min(780px,calc(100svh - var(--bar,0px) - var(--lm-nav)))}
 .site-lumen .lm-hero-pic>img{object-position:50% 45%}
 .site-lumen .lm-hero-pic::before{background:linear-gradient(90deg,rgba(22,24,29,.62) 0%,rgba(22,24,29,.3) 45%,rgba(22,24,29,.55) 100%),linear-gradient(180deg,rgba(22,24,29,.35) 0%,rgba(22,24,29,0) 30%,rgba(22,24,29,.85) 100%)}
 .site-lumen .lm-hero-txt{padding:120px var(--lm-pad) 64px;max-width:1280px;margin:0 auto}
 .site-lumen .lm-date-grid{grid-template-columns:minmax(0,1fr) 480px;gap:clamp(32px,5vw,80px);align-items:start}
 .site-lumen .lm-date-intro{position:sticky;top:calc(var(--bar,0px) + var(--lm-nav) + 32px)}
 .site-lumen .lm-hero h1{font-size:clamp(88px,9.4vw,136px)}
 .site-lumen .lm-hero-txt>p{font-size:19px}
 .site-lumen .lm-chk{max-width:none;margin:0;padding:24px}
 .site-lumen .lm-chips{grid-template-columns:1fr 1fr}
 .site-lumen .lm-chip{font-size:15.5px}
 .site-lumen .lm-chips.lm-g4{grid-template-columns:repeat(4,1fr)}
 .site-lumen .lm-chips.lm-g4 .lm-chip{font-size:14px;padding:4px 2px}
 .site-lumen .lm-day{min-height:46px}
}
@media (prefers-reduced-motion:reduce){.site-lumen *{transition:none!important;scroll-behavior:auto!important}}
`;

  function render(root, RV) {
    var V = RV.V, P = V.pricing, esc = RV.esc, S = RV.sample || {};
    var st = { step: 1, date: '', flex: false, guests: S.guests || V.guestOptions[1][0], budget: S.budget || V.budgets[V.budgets.length - 1][0], month: null };
    var kfmt = function (n) { return '$' + (n / 1000).toFixed(1).replace('.0', '') + 'k'; };
    var cheapest = Math.min.apply(null, P.rows.map(function (r) { return r.off; }));
    var first = RV.nextOpen(1)[0] || RV.today();
    st.month = new Date(first.getFullYear(), first.getMonth(), 1);
    var minMonth = new Date(RV.today().getFullYear(), RV.today().getMonth(), 1);
    var maxMonth = new Date(minMonth.getFullYear(), minMonth.getMonth() + 30, 1);
    var cta = function (cls) { return '<button type="button" class="lm-btn ' + (cls || '') + '" data-start data-lm-cta>Check your date</button>'; };
    var G = V.gallery, gfig = function (i, cls) { var g = G[i]; return '<figure class="' + (cls || '') + '"><img src="' + g[0] + '" alt="' + esc(g[2]) + '" loading="lazy"><figcaption>' + esc(g[2]) + '</figcaption></figure>'; };

    root.innerHTML =
      '<header class="lm-nav"><a class="lm-logo" href="#lumen-top" data-scroll><i></i>' + esc(V.name) + '</a><nav><a href="#lumen-spaces" data-scroll>Spaces</a><a href="#lumen-how" data-scroll>Booking</a><a href="#lumen-gallery" data-scroll>Gallery</a><a href="#lumen-pricing" data-scroll>Pricing</a><a href="#lumen-faq" data-scroll>FAQ</a>' + cta('lm-sm') + '</nav></header>' +

      '<section class="lm-hero" id="lumen-top"><div class="lm-hero-pic"><img src="' + V.photos.hero + '" alt="' + esc(V.photos.heroAlt) + '" fetchpriority="high">' +
      '<div class="lm-hero-txt"><div class="lm-kick">Fifth floor, downtown Riverton</div><h1>Marry <span class="lm-i">above</span> the city.</h1><p>' + esc(V.tagline) + '</p>' +
      '<div class="lm-hero-cta">' + cta('') + '<a class="lm-btn lm-ghost" href="#lumen-spaces" data-scroll>See the spaces</a></div></div></div></section>' +

      '<div class="lm-facts">' + V.facts.map(function (f) { return '<div><b>' + esc(f[0]) + '</b><span>' + esc(f[1]) + '</span></div>'; }).join('') + '</div>' +

      '<section class="lm-sec lm-date" id="lumen-date"><div class="lm-wrap lm-date-grid"><div class="lm-date-intro"><div class="lm-num">Start here</div><h2 class="lm-h2">Is your date <span class="lm-i">open?</span></h2><p class="lm-lede">Tap a day to see if it is free and what it costs. No form to wait on.</p>' +
      '<ul class="lm-date-pts"><li>Live calendar with the starting price on every open day</li><li>A reply in about a minute with tour times</li><li>Book your date online whenever you are ready</li></ul></div>' +

      '<div class="lm-hero-form" id="lumen-check"><div class="lm-chk" id="lumen-chk">' +
      '<div class="lm-chk-head"><div><h2 id="lumen-chk-title" tabindex="-1">Check your date</h2><p id="lumen-chk-sub">Live calendar with prices. No waiting.</p></div><div class="lm-steps" aria-hidden="true"><span id="lumen-s1" class="on">1</span><span id="lumen-s2">2</span></div></div>' +

      '<div id="lumen-step1">' +
      '<div class="lm-cal-top"><button type="button" data-m="-1" aria-label="Previous month"></button><b id="lumen-month" aria-live="polite"></b><button type="button" data-m="1" aria-label="Next month"></button></div>' +
      '<div class="lm-dow" aria-hidden="true"><span>S</span><span>M</span><span>T</span><span>W</span><span>T</span><span>F</span><span>S</span></div>' +
      '<div class="lm-grid" id="lumen-grid"></div>' +
      '<div class="lm-legend"><span><i></i>Open, with its starting price</span><span><i class="t"></i>Taken</span></div>' +
      '<div id="lumen-res" aria-live="polite"></div>' +
      '<button type="button" class="lm-flex" id="lumen-flex" aria-pressed="false">We\'re flexible on the date</button>' +
      '<span class="lm-lab" id="lumen-glab">How many guests?</span><div class="lm-chips lm-g4" role="group" aria-labelledby="lumen-glab" id="lumen-guests">' +
      V.guestOptions.map(function (g) { return '<button type="button" class="lm-chip" data-g="' + esc(g[0]) + '">' + esc(g[0]) + '</button>'; }).join('') + '</div>' +
      '<p class="lm-err" id="lumen-err1" role="alert">Pick a date on the calendar, or tap "We\'re flexible on the date".</p>' +
      '<button type="button" class="lm-btn lm-ink lm-wide lm-go" id="lumen-next">Continue</button>' +
      '</div>' +

      '<form id="lumen-step2" novalidate hidden>' +
      '<div class="lm-sum"><div id="lumen-sum"></div><button type="button" id="lumen-back">Change</button></div>' +
      '<div class="lm-f2">' +
      '<div class="lm-fld" id="lumen-f-name"><label for="lumen-name">Your name</label><input id="lumen-name" name="name" autocomplete="name" value="' + esc(S.name || '') + '"><p class="lm-err" id="lumen-e-name">Please tell us your name.</p></div>' +
      '<div class="lm-fld"><label for="lumen-partner">Partner\'s name <em>(optional)</em></label><input id="lumen-partner" name="partner" autocomplete="off" value="' + esc(S.partner || '') + '"></div>' +
      '<div class="lm-fld" id="lumen-f-email"><label for="lumen-email">Email</label><input id="lumen-email" name="email" type="email" inputmode="email" autocomplete="email" autocapitalize="off" value="' + esc(S.email || '') + '"><p class="lm-err" id="lumen-e-email">Please enter an email like name@example.com so we can send your reply.</p></div>' +
      '<div class="lm-fld"><label for="lumen-phone">Phone <em>(optional)</em></label><input id="lumen-phone" name="phone" type="tel" inputmode="tel" autocomplete="tel" value="' + esc(S.phone || '') + '"></div>' +
      '</div>' +
      '<span class="lm-lab" id="lumen-blab">Venue budget</span><div class="lm-chips" role="group" aria-labelledby="lumen-blab" id="lumen-budgets">' +
      V.budgets.map(function (b) { return '<button type="button" class="lm-chip" data-b="' + esc(b[0]) + '">' + esc(b[0]) + '</button>'; }).join('') + '</div>' +
      '<div class="lm-fld"><label for="lumen-type">What are you planning?</label><select id="lumen-type" name="type"><option value=""' + (S.type ? '' : ' selected') + '>Pick one</option>' + V.eventTypes.map(function (t) { return '<option' + (t === S.type ? ' selected' : '') + '>' + esc(t) + '</option>'; }).join('') + '</select><p class="lm-err" id="lumen-e-type">Please pick what you are planning. Not listed? Pick the closest and tell us more below.</p></div>' +
      '<div class="lm-fld"><label for="lumen-msg">Anything you want to ask? <em>(optional)</em></label><textarea id="lumen-msg" name="msg" rows="3">' + esc(S.msg || '') + '</textarea></div>' +
      '<button type="submit" class="lm-btn lm-ink lm-wide lm-go">Get my reply</button>' +
      '<p class="lm-fine">Your reply arrives in about a minute, written by ' + esc(V.voice.assistantName) + ', our virtual assistant. ' + esc(V.owner) + ' reads every one.</p>' +
      '</form>' +

      '<div class="lm-done" id="lumen-done" hidden><h3>Your reply is on its way.</h3><p>It has your date, your price and tour times, plus a link to book online.</p><button type="button" class="lm-btn lm-ink lm-wide" id="lumen-see">See your reply</button></div>' +
      '</div></div></div></section>' +

      '<section class="lm-sec" id="lumen-spaces"><div class="lm-wrap"><div class="lm-num">01 / The spaces</div><h2 class="lm-h2">Three rooms, <span class="lm-i">one</span> floor</h2><p class="lm-lede">' + esc(V.spacesLede) + '</p>' +
      V.spaces.map(function (s, i) { return '<article class="lm-space"><div class="lm-space-pic"><img src="' + s.img + '" alt="' + esc(s.alt) + '" loading="lazy"><span>' + esc(s.cap) + '</span></div><div class="lm-space-body"><div class="lm-space-n">0' + (i + 1) + ' of 0' + V.spaces.length + '</div><h3>' + esc(s.name) + '</h3><p>' + esc(s.text) + '</p><div class="lm-best">' + esc(s.best) + '</div></div></article>'; }).join('') +
      '</div></section>' +

      '<section class="lm-sec lm-how" id="lumen-how"><div class="lm-wrap"><div class="lm-num">02 / How booking works</div><h2 class="lm-h2">Date to done, <span class="lm-i">online</span></h2><p class="lm-lede">No inquiry forms that vanish into an inbox. You see your date, get a real answer, and book when you are ready.</p>' +
      '<div class="lm-how-grid">' +
      '<div class="lm-step"><b>1</b><div><h3>Check your date</h3><p>Tap a day on the calendar. You see right away whether it is open and what it costs.</p><small>Takes 10 seconds</small></div></div>' +
      '<div class="lm-step"><b>2</b><div><h3>Get your reply</h3><p>' + esc(V.voice.assistantName) + ', our virtual assistant, sends your price, what is included and answers to your questions. Any hour, any day.</p><small>About a minute</small></div></div>' +
      '<div class="lm-step"><b>3</b><div><h3>Tour or book online</h3><p>Pick a ' + esc(V.tourWord) + ' time from your reply (' + esc(V.tourWhen) + '), or hold your date online with a ' + P.depositPct + '% deposit.</p><small>No phone tag</small></div></div>' +
      '</div><div class="lm-how-foot"><button type="button" class="lm-btn lm-ink" data-start data-lm-cta>Check your date</button><p>Dates from ' + RV.money(cheapest) + '. Every reply is read by ' + esc(V.owner) + ', who runs the loft.</p></div></div></section>' +

      '<section class="lm-sec" id="lumen-gallery"><div class="lm-wrap"><div class="lm-num">03 / Gallery</div><h2 class="lm-h2">Nights at <span class="lm-i">the</span> loft</h2><p class="lm-lede">From the first look to the last song.</p></div>' +
      '<div class="lm-gal">' + gfig(0, 'w') + gfig(1) + gfig(2) + gfig(3) +
      '<div class="lm-tile"><b>The sun sets behind the skyline at dinner.</b><span>' + esc(V.instagram) + '</span></div>' + gfig(4) + gfig(5, 'w solo') + gfig(6, 'w solo') + '</div></section>' +

      '<section class="lm-sec" id="lumen-pricing" style="padding-top:0"><div class="lm-wrap"><div class="lm-num">04 / Pricing</div><h2 class="lm-h2">One price, <span class="lm-i">whole</span> floor</h2><p class="lm-lede">Every date includes all three spaces from 10 AM to 1 AM. No room fees, no surprises.</p>' +
      '<div class="lm-price-grid"><div><div class="lm-tbl" role="table" aria-label="Venue prices by day and season"><div class="lm-tr lm-th" role="row"><span role="columnheader">Day</span><span role="columnheader">' + esc(P.peakLabel) + '</span><span role="columnheader">' + esc(P.offLabel) + '</span></div>' +
      P.rows.map(function (r, i) { return '<div class="lm-tr' + (i ? '' : ' lm-top') + '" role="row"><span role="cell">' + esc(r.name) + '</span><b role="cell">' + RV.money(r.peak) + '</b><b role="cell">' + RV.money(r.off) + '</b></div>'; }).join('') +
      '</div><p class="lm-pnote">A ' + P.depositPct + '% deposit holds your date. The balance is due ' + P.balanceDays + ' days before.</p></div>' +
      '<div class="lm-incl"><h3>Included with every date</h3><ul>' + P.includes.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>' + cta('') + '</div></div></div></section>' +

      '<section class="lm-sec lm-rev" id="lumen-reviews"><div class="lm-wrap"><div class="lm-num">05 / Kind words</div><h2 class="lm-h2">What couples <span class="lm-i">say</span></h2><p class="lm-tag">Sample reviews, written for this demo</p>' +
      '<div class="lm-rev-grid"><div class="lm-rev-pic"><img src="' + IMG + 'g-portrait.webp" alt="Newlyweds kissing in a beam of evening window light" loading="lazy"></div><div class="lm-quotes">' +
      V.reviews.map(function (r) { return '<figure class="lm-q"><blockquote>' + esc(r[0]) + '</blockquote><cite>' + esc(r[1]) + '</cite></figure>'; }).join('') +
      '</div></div></div></section>' +

      '<section class="lm-sec" id="lumen-faq"><div class="lm-wrap lm-faq-grid"><div class="lm-faq-side"><div class="lm-num">06 / Questions</div><h2 class="lm-h2">Good to <span class="lm-i">know</span></h2><div class="lm-faq-pic"><img src="' + IMG + 'accent-windows.webp" alt="Steel-framed factory windows glowing at dusk" loading="lazy"></div></div>' +
      '<div class="lm-faq-list">' + V.faq.map(function (f) { return '<details><summary>' + esc(f[0]) + '</summary><p>' + esc(f[1]) + '</p></details>'; }).join('') + '</div></div></section>' +

      '<section class="lm-end"><img src="' + V.photos.cta + '" alt="Long candlelit dinner table under hanging greenery" loading="lazy"><div class="lm-wrap"><h2 class="lm-h2">Is your date <span class="lm-i">open?</span></h2><p>Find out in ten seconds. Your price and tour times land in about a minute.</p>' + cta('') + '</div></section>' +

      '<footer class="lm-foot"><div class="lm-wrap"><div class="lm-foot-grid"><div><div class="lm-logo"><i></i>' + esc(V.name) + '</div><p style="margin-top:12px;max-width:24em">A top-floor loft with a rooftop terrace, downtown Riverton.</p></div>' +
      '<div><h3>Find us</h3><p>' + esc(V.address) + '<br>' + esc(V.phone) + '<br>' + esc(V.email) + '<br>' + esc(V.instagram) + '</p></div>' +
      '<div><h3>Tours</h3><p>' + V.tourHours + '<br>' + esc(V.tourLength.charAt(0).toUpperCase() + V.tourLength.slice(1)) + '</p></div></div>' +
      '<div class="lm-foot-end"><span>Sample venue made up for this demo.</span><span>Website and instant replies by Reply Vow</span></div></div></footer>';

    var $ = function (id) { return root.querySelector('#lumen-' + id); };
    var grid = $('grid'), res = $('res');

    function dayWord(k) { return /to/.test(k) ? 'Weekdays' : k + 's'; }
    function drawCal() {
      var y = st.month.getFullYear(), mo = st.month.getMonth(), start = new Date(y, mo, 1).getDay(), dim = new Date(y, mo + 1, 0).getDate(), t = RV.today(), h = '';
      for (var i = 0; i < start; i++) h += '<span></span>';
      for (var d = 1; d <= dim; d++) {
        var dt = new Date(y, mo, d), k = RV.iso(dt), past = dt <= t, b = !past && RV.isBooked(k), pr = RV.priceFor(k), prime = dt.getDay() === P.rows[0].days[0];
        var lab = RV.fmt(dt, { weekday: 'long', month: 'long', day: 'numeric' }) + (past ? '' : b ? ', taken' : ', open, from ' + RV.money(pr.amt));
        h += '<button type="button" class="lm-day' + (b ? ' lm-taken' : '') + (prime ? ' lm-prime' : '') + (k === st.date ? ' lm-sel' : '') + '" data-d="' + k + '"' + (past ? ' disabled' : '') + ' aria-label="' + lab + '"' + (k === st.date ? ' aria-pressed="true"' : '') + '><b>' + d + '</b>' + (past ? '' : '<small>' + (b ? 'taken' : kfmt(pr.amt)) + '</small>') + '</button>';
      }
      var tail = (7 - (start + dim) % 7) % 7; for (var j = 0; j < tail; j++) h += '<span></span>';
      grid.innerHTML = h;
      $('month').textContent = st.month.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
      root.querySelector('[data-m="-1"]').disabled = st.month <= minMonth;
      root.querySelector('[data-m="1"]').disabled = st.month >= maxMonth;
    }
    function big() { var o = V.guestOptions[V.guestOptions.length - 1]; return st.guests === o[0]; }
    function drawRes() {
      var h;
      if (st.flex) {
        var nx = RV.nextOpen(2).map(function (d) { return RV.fmt(d, { month: 'long', day: 'numeric' }); });
        h = '<div class="lm-res"><p class="lm-res-t">Flexible works. <u>We will send our best open dates.</u></p><p class="lm-res-s">Dates start at ' + RV.money(cheapest) + '. Next open Saturdays: ' + nx.join(' and ') + '.</p></div>';
      } else if (!st.date) {
        h = '<div class="lm-res lm-empty">Tap a day to see if it is open and what it costs.</div>';
      } else {
        var d = RV.parse(st.date), nm = RV.fmt(d, { weekday: 'long', month: 'long', day: 'numeric' }), pr = RV.priceFor(st.date);
        if (RV.isBooked(st.date)) {
          var alt = RV.openNear(st.date) || [];
          h = '<div class="lm-res lm-no"><p class="lm-res-t">' + nm + ' is taken.</p><p class="lm-res-s">' + (alt.length ? 'The closest open ' + (/to/.test(pr.k) ? 'weekdays' : pr.k + 's') + ':' : 'Tap another day, or choose flexible below.') + '</p><div class="lm-alt">' +
            alt.map(function (a) { return '<button type="button" data-alt="' + RV.iso(a) + '">' + RV.fmt(a, { weekday: 'short', month: 'short', day: 'numeric' }) + '</button>'; }).join('') + '</div></div>';
        } else {
          h = '<div class="lm-res"><p class="lm-res-t">' + nm + ' <u>is open.</u></p><p class="lm-res-s">' + dayWord(pr.k) + ' in ' + (pr.peak ? 'peak season' : 'the quiet season') + ' start at ' + RV.money(pr.amt) + '. ' +
            (big() ? esc(V.overflowShort) : 'A ' + P.depositPct + '% deposit of ' + RV.money(pr.amt * P.depositPct / 100) + ' holds it.') + '</p></div>';
        }
      }
      res.innerHTML = h;
    }
    function drawChips() {
      root.querySelectorAll('[data-g]').forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.g === st.guests ? 'true' : 'false'); });
      root.querySelectorAll('[data-b]').forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.b === st.budget ? 'true' : 'false'); });
      $('flex').setAttribute('aria-pressed', st.flex ? 'true' : 'false');
    }
    function pick(iso) {
      st.date = iso; st.flex = false; var p = RV.parse(iso); st.month = new Date(p.getFullYear(), p.getMonth(), 1);
      $('err1').classList.remove('on'); drawCal(); drawRes(); drawChips();
    }
    function ready() { return st.flex || (st.date && !RV.isBooked(st.date)); }
    function show(step) {
      st.step = step;
      $('step1').hidden = step !== 1; $('step2').hidden = step !== 2; $('done').hidden = step !== 3;
      $('s1').className = step === 1 ? 'on' : ''; $('s2').className = step === 2 ? 'on' : '';
      root.querySelector('.lm-steps').style.visibility = step === 3 ? 'hidden' : '';
      $('chk-title').textContent = step === 1 ? 'Check your date' : step === 2 ? 'Where do we send it?' : 'All set';
      $('chk-sub').textContent = step === 1 ? 'Live calendar with prices. No waiting.' : step === 2 ? 'Your reply lands in about a minute.' : 'Thanks for checking your date.';
      if (step === 2) {
        var d = st.date ? RV.parse(st.date) : null, pr = st.date ? RV.priceFor(st.date) : null;
        $('sum').innerHTML = '<b>' + (d ? RV.fmt(d, { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' }) : 'Flexible on the date') + '</b>' + esc(st.guests) + ' guests, from ' + RV.money(pr ? pr.amt : cheapest);
      }
    }
    function toTop() { var el = $('check'); if (el && el.getBoundingClientRect().top < 0) el.scrollIntoView({ block: 'start' }); }
    function sync() {
      var replied = RV.flowState() === 'replied';
      root.querySelectorAll('[data-lm-cta]').forEach(function (b) { var t = replied ? 'See your reply' : 'Check your date'; if (b.textContent !== t) b.textContent = t; });
      if (replied && st.step !== 3) show(3);
      if (!replied && st.step === 3) show(1);
    }
    root._lumenSync = sync;

    root.addEventListener('click', function (e) {
      var t = e.target, b;
      if ((b = t.closest('[data-m]'))) { st.month = new Date(st.month.getFullYear(), st.month.getMonth() + (+b.dataset.m), 1); drawCal(); }
      else if ((b = t.closest('[data-d]'))) { if (!b.disabled) pick(b.dataset.d); }
      else if ((b = t.closest('[data-alt]'))) { pick(b.dataset.alt); }
      else if ((b = t.closest('[data-g]'))) { st.guests = b.dataset.g; drawChips(); drawRes(); }
      else if ((b = t.closest('[data-b]'))) { st.budget = b.dataset.b; drawChips(); }
      else if (t.closest('#lumen-flex')) { st.flex = !st.flex; if (st.flex) st.date = ''; $('err1').classList.remove('on'); drawCal(); drawRes(); drawChips(); }
      else if (t.closest('#lumen-next')) {
        if (!ready()) { var er = $('err1'); er.textContent = st.date ? 'That date is taken. Pick one of the open dates above, or tap "We\'re flexible on the date".' : 'Pick a date on the calendar, or tap "We\'re flexible on the date".'; er.classList.add('on'); return; }
        show(2); toTop();
      }
      else if (t.closest('#lumen-back')) { show(1); toTop(); }
      else if (t.closest('#lumen-see')) { RV.openReply(); }
      setTimeout(sync, 0);
    });

    var form = $('step2');
    function check(id, ok) { $('f-' + id).classList.toggle('bad', !ok); $('e-' + id).classList.toggle('on', !ok); $(id).setAttribute('aria-invalid', ok ? 'false' : 'true'); return ok; }
    var okName = function () { return $('name').value.trim().length > 1; };
    var okEmail = function () { return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test($('email').value.trim()); };
    $('name').addEventListener('input', function () { if ($('f-name').classList.contains('bad')) check('name', okName()); });
    $('email').addEventListener('input', function () { if ($('f-email').classList.contains('bad')) check('email', okEmail()); });
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (!ready()) { show(1); $('err1').classList.add('on'); return; }
      var n = check('name', okName()), m = check('email', okEmail()), ty = !!$('type').value;
      $('e-type').classList.toggle('on', !ty);
      if (!n) { $('name').focus(); return; }
      if (!m) { $('email').focus(); return; }
      if (!ty) { $('type').focus(); return; }
      RV.submit({
        type: $('type').value, date: st.flex ? '' : st.date, flex: !!st.flex, guests: st.guests,
        name: $('name').value.trim(), partner: $('partner').value.trim(), email: $('email').value.trim(), phone: $('phone').value.trim(),
        budget: st.budget, msg: $('msg').value.trim()
      });
      sync(); setTimeout(sync, 400);
    });
    document.addEventListener('visibilitychange', function () { if (root.isConnected) sync(); });
    /* live site: the core says when an inquiry was sent (rv-flow) and when fresh booked dates arrive (rv-data) */
    document.addEventListener('rv-flow', function () { if (root.isConnected) sync(); });
    document.addEventListener('rv-data', function () { if (root.isConnected) { if (st.date && RV.isBooked(st.date) && st.step !== 1) show(1); drawCal(); drawRes(); } });

    drawCal(); drawRes(); drawChips(); sync();
  }

  function start(RV) {
    var root = document.querySelector('.site-lumen'); if (!root) return;
    if (root._lumenSync) root._lumenSync();
    if (RV.flowState() === 'replied') { RV.openReply(); return; }
    var el = root.querySelector('#lumen-check'); if (!el) return;
    var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
    var t = root.querySelector('#lumen-chk-title'); if (t) { try { t.focus({ preventScroll: true }); } catch (e) { } }
  }

  RV_VENUES.lumen = { config: config, css: css, render: render, start: start };
})();
