/* Larkspur Gardens: sample venue module for the Reply Vow demo.
   Garden estate, classic one-page inquiry form, tours by request. */
window.RV_VENUES = window.RV_VENUES || {};
(function () {
  var IMG = 'assets/img/larkspur/';

  var config = {
    key: 'larkspur',
    name: 'Larkspur Gardens', initials: 'LG', owner: 'Eleanor',
    email: 'hello@larkspurgardens.example', phone: '(555) 010-7714', address: '77 Larkspur Lane, Ashby Glen', instagram: '@larkspurgardens',
    brand: { primary: ['#4b3a63', '#b9a3d9'], accent: ['#d98f7c', '#eaa896'] },
    photos: { hero: IMG + 'hero.webp', heroAlt: 'The glass conservatory at the end of a formal garden walk lined with wisteria', flow: IMG + 'accent-door.webp', cta: IMG + 'space-conservatory.webp' },
    tagline: 'A garden estate with a glass conservatory and a walled rose garden. Vows among the roses, dinner under glass.',
    facts: [['140', 'guests seated'], ['6 acres', 'of garden and orchard'], ['10 hours', 'of estate time'], ['2 suites', 'for getting ready']],
    capacity: 140, mainRoom: 'the Conservatory',
    overflowText: 'we open the Conservatory doors and add a clear-top marquee on the Orchard Lawn, which seats up to 190 comfortably',
    overflowShort: 'We add a clear-top marquee on the Orchard Lawn that seats 190.',
    spacesTitle: 'Three garden rooms',
    spacesLede: 'Say your vows in the Walled Rose Garden, raise a glass on the Orchard Lawn, then dine under glass in the Conservatory.',
    spaces: [
      { name: 'The Conservatory', img: IMG + 'space-conservatory.webp', cap: 'Seats 140', text: 'A glass house full of palms and soft light. Dinner and dancing here, with the garden all around you and the stars overhead.', best: 'Best for dinner, dancing and rainy days', alt: 'Ceremony chairs and white blossom trees under a glass roof, with tall green plants behind' },
      { name: 'The Walled Rose Garden', img: IMG + 'space-rose.webp', cap: 'Seats 150', text: 'Old stone walls, a wooden gate and climbing roses on every side. The aisle is a gravel walk between the rose beds.', best: 'Best for ceremonies and portraits', alt: 'Pale pink climbing roses growing over a wooden garden gate beside a stone wall' },
      { name: 'The Orchard Lawn', img: IMG + 'space-orchard.webp', cap: 'Holds 180', text: 'A quiet lawn ringed by old apple and pear trees. Drinks and lawn games in the shade while the Conservatory is set for dinner.', best: 'Best for cocktail hour and garden parties', alt: 'White chairs set on a lawn in front of a simple flower arch, with tall trees behind' }
    ],
    gallery: [
      [IMG + 'g-arch.webp', .668, 'A rose and hydrangea arch on the terrace'],
      [IMG + 'g-dinner.webp', 1.5, 'Long tables set for dinner in the garden'],
      [IMG + 'g-couple.webp', .744, 'A quiet moment under the old rose tree'],
      [IMG + 'g-glass.webp', 1.5, 'The Conservatory roof on a clear morning'],
      [IMG + 'g-longtable.webp', .665, 'Place settings under glass'],
      [IMG + 'g-path.webp', 1.1, 'The gravel walk through the rose arches'],
      [IMG + 'g-sweets.webp', 1.5, 'The cake table on the Orchard Lawn'],
      [IMG + 'g-border.webp', 1.62, 'The long border in July']
    ],
    pricing: {
      peakMonths: [4, 5, 6, 7, 8, 9], peakLabel: 'May to Oct', offLabel: 'Nov to Apr', depositPct: 30, balanceDays: 60,
      rows: [
        { name: 'Saturday', days: [6], peak: 7200, off: 5800 },
        { name: 'Friday', days: [5], peak: 5200, off: 4400 },
        { name: 'Sunday', days: [0], peak: 4800, off: 4000 },
        { name: 'Monday to Thursday', days: [1, 2, 3, 4], peak: 3200, off: 2800 }
      ],
      includes: ['All three garden rooms, just for you', 'Tables, gold chairs and ivory linens', 'Garden suite and library suite', 'An estate host on the day', 'Rain plan under glass', 'Any licensed caterer'],
      includesShort: 'tables, chairs, linens, both getting-ready suites and an estate host on the day'
    },
    tourWord: 'private tour', tourTitle: 'Walk the gardens',
    tourTimes: [[2, 10], [3, 14], [4, 16], [5, 11], [6, 10]],
    tourWhen: 'by appointment, Tuesday to Saturday', tourLength: 'about an hour',
    tourHours: 'Private tours by appointment<br>Tuesday to Saturday, 10 AM to 5 PM',
    directions: 'Come through the green gate on Larkspur Lane and park under the lime trees.',
    meetSpot: 'Eleanor will meet you at the Conservatory doors.',
    planQuestion: 'are you picturing the ceremony in the rose garden, or under glass in the Conservatory?',
    guestOptions: [['Under 50', 40], ['50 to 90', 70], ['90 to 140', 120], ['More than 140', 160]],
    budgets: [['Under $4k', 0, 4000], ['$4k to $6k', 4000, 6000], ['$6k to $9k', 6000, 9000], ['Not sure yet']],
    eventTypes: ['Wedding', 'Elopement or micro wedding', 'Engagement or anniversary party', 'Birthday, quinceañera or other party', 'Garden party or private dinner', 'Company or corporate event'],
    answers: [
      [/rose garden|roses/i, 'The rose garden is where most couples fall for this place, and I did too.', 'start'],
      [/bloom|flower|season/i, 'The roses are at their fullest from late May to early July, with a second flush in September. The Conservatory is green all year.'],
      [/rain|weather|wet/i, 'If it rains, the ceremony moves under glass in the Conservatory. You still see the garden on every side, and nobody gets wet.'],
      [/cater|food|menu/i, 'Any licensed caterer is welcome, with no minimum, and I will send you the four we see most often.'],
      [/dog|pup/i, 'Well-behaved dogs are welcome in the gardens for the ceremony and photos. Just have a friend on lead duty.'],
      [/park/i, 'There is free parking for 70 cars under the lime trees, and a drop-off right at the garden gate.'],
      [/music|band|curfew|late/i, 'Music plays in the Conservatory until 10:30 PM, with the last dance at 11.']
    ],
    followups: [
      'Did you have a chance to think about a day for your private tour? Tell me a morning or afternoon that suits and I will set it aside.',
      'I took a walk through the rose garden this morning and thought of you both. Your date is still open, and I have tour times free from Tuesday to Saturday.',
      'A quick one: are you still looking for a venue for your date? Even a "not yet" helps me plan the diary.',
      'Shall I keep your date in mind? Just reply and I will arrange a private tour for you. Otherwise this is my last note.'
    ],
    thankYou: 'Thank you for celebrating with us. Seeing your day unfold in the gardens was a joy, and we hope you are still smiling.',
    faq: [
      ['What happens if it rains?', 'The ceremony moves under glass in the Conservatory. You still see the garden on every side, and dinner carries on as planned.'],
      ['When are the roses in bloom?', 'The roses are at their fullest from late May to early July, with a second flush in September. The Conservatory is green all year.'],
      ['Can we bring our own caterer?', 'Yes. Any licensed and insured caterer is welcome, and there is no catering minimum. We share a short list of the ones we see most often.'],
      ['How do we hold our date?', 'A signed agreement and a 30% deposit hold your date. The rest is due 60 days before.'],
      ['How do tours work?', 'Tours are private and by appointment, Tuesday to Saturday. Tell us which days suit you and Eleanor confirms a time personally.'],
      ['How late can the music play?', 'Music plays in the Conservatory until 10:30 PM, with the last dance at 11.'],
      ['Is there parking?', 'Free parking for 70 cars under the lime trees, and a drop-off right at the garden gate.']
    ],
    reviews: [
      ['We sent the form on a Sunday night and had our date, the price and a note about tours within a minute. Eleanor confirmed our visit the next morning.', 'Imogen, married June 2026'],
      ['We said our vows between the rose beds and ate under glass as the sun went down. Our guests still talk about it.', 'Daniel, married September 2026'],
      ['It poured all afternoon. We moved into the Conservatory and it turned out to be our favorite part of the day.', 'Sofia, married May 2026']
    ],
    lostReasons: ['Date taken', 'Over budget', 'Chose another venue', 'Guest count too big', 'Other'],
    sources: ['Website', 'Website', 'Website', 'Instagram', 'The Knot', 'WeddingWire', 'Google'],
    sampleCouple: { type: 'Wedding', guests: '90 to 140', name: 'Clara Bennett', partner: 'Theo', email: 'clara.b@example.com', phone: '(555) 014-3391', budget: '$6k to $9k', msg: 'We fell in love with the rose garden photos. When are the roses in bloom, and what happens if it rains?', tourPref: ['Thursday afternoon', 'Saturday morning'] },

    booking: { style: 'request', schedLink: '', bookLink: '' },
    voice: { persona: 'person' },
    approve: 'first',
    mail: { design: 'garden', colors: { main: '#4b3a63', accent: '#d98f7c', paper: '#fbf6ee', soft: '#f4e8e0', ink: '#2e2540' } },
    fonts: { href: 'https://fonts.googleapis.com/css2?family=Bodoni+Moda:ital,opsz,wght@0,6..96,400..600;1,6..96,400..600&family=Figtree:wght@400;500;600&display=swap', display: '"Bodoni Moda", "Didot", "Bodoni MT", Georgia, serif', body: '"Figtree", "Avenir Next", "Segoe UI", system-ui, sans-serif' },
    picker: { blurb: 'Garden estate. Tours by request.', form: 'Classic inquiry form', swatch: ['#4b3a63', '#d98f7c'] }
  };

  /* ---------- botanical line art (inline SVG, drawn in code) ---------- */
  function n(x) { return Math.round(x * 10) / 10; }
  function floret(cx, cy, r, rot) {
    var p = '';
    for (var k = 0; k < 5; k++) {
      p += '<path transform="rotate(' + (rot + k * 72) + ')" d="M0 0C' + n(r * .45) + ' ' + n(-r * .42) + ' ' + n(r * .95) + ' ' + n(-r * .34) + ' ' + n(r) + ' 0C' + n(r * .95) + ' ' + n(r * .34) + ' ' + n(r * .45) + ' ' + n(r * .42) + ' 0 0Z"/>';
    }
    return '<g transform="translate(' + n(cx) + ' ' + n(cy) + ')">' + p + '<circle r="' + n(Math.max(.9, r * .14)) + '" class="lk-dot"/></g>';
  }
  function leaf(x, y, len, ang, w) {
    w = w || .28;
    return '<g transform="translate(' + n(x) + ' ' + n(y) + ') rotate(' + ang + ')"><path d="M0 0C' + n(len * .3) + ' ' + n(-len * w) + ' ' + n(len * .75) + ' ' + n(-len * w * .8) + ' ' + n(len) + ' 0C' + n(len * .75) + ' ' + n(len * w * .8) + ' ' + n(len * .3) + ' ' + n(len * w) + ' 0 0Z"/><path class="lk-vein" d="M0 0L' + n(len * .82) + ' 0"/></g>';
  }
  /* A larkspur spire: tall stem, open blossoms low down, buds at the tip. */
  function spire(cls) {
    var N = 15, out = '', i, t, y, x, side, r, len, ex, ey;
    var sx = function (yy) { return 70 + 9 * Math.sin((420 - yy) / 420 * Math.PI) - (420 - yy) * .02; };
    out += '<path d="M' + n(sx(420)) + ' 420C' + n(sx(300) + 2) + ' 300 ' + n(sx(150) + 3) + ' 150 ' + n(sx(22)) + ' 22"/>';
    for (i = 0; i < N; i++) {
      t = i / (N - 1); y = 300 - t * 268; x = sx(y) + (t > .5 ? (t - .5) * 3 : 0); side = i % 2 ? 1 : -1; r = 17 - t * 12.5; len = r * 1.25 + 5;
      ex = x + side * len; ey = y - len * .5;
      out += '<path d="M' + n(x) + ' ' + n(y + 3) + 'Q' + n(x + side * len * .5) + ' ' + n(y - 1) + ' ' + n(ex) + ' ' + n(ey) + '"/>';
      if (t > .72) out += '<ellipse cx="' + n(ex + side * r * .3) + '" cy="' + n(ey - r * .5) + '" rx="' + n(r * .42) + '" ry="' + n(r * .85) + '" transform="rotate(' + (side * 28) + ' ' + n(ex) + ' ' + n(ey) + ')"/>';
      else out += floret(ex, ey, r, i * 41 + (side > 0 ? 10 : 30));
    }
    out += leaf(sx(372), 372, 62, -152, .2) + leaf(sx(352), 352, 56, -30, .2) + leaf(sx(398), 398, 44, -18, .22) + leaf(sx(404), 404, 40, -164, .22);
    return '<svg class="lk-art ' + (cls || '') + '" viewBox="0 0 140 430" aria-hidden="true" focusable="false">' + out + '</svg>';
  }
  /* A small leafy divider with one blossom in the middle. */
  function vine(cls) {
    var out = '<path d="M4 20C40 8 70 30 108 20"/><path d="M132 20C170 10 200 32 236 20"/>', xs = [22, 46, 70, 92, 148, 170, 194, 218], i;
    for (i = 0; i < xs.length; i++) out += leaf(xs[i], 20 + (i % 2 ? 3 : -3) * (i < 4 ? 1 : -1), 15, (i % 2 ? 38 : -38) + (i < 4 ? -8 : 8), .3);
    out += floret(120, 20, 10, 18);
    return '<svg class="lk-art ' + (cls || '') + '" viewBox="0 0 240 40" aria-hidden="true" focusable="false">' + out + '</svg>';
  }
  /* The little mark next to the name: a blossom inside an arch. */
  function mark() {
    return '<svg class="lk-art lk-mark" viewBox="0 0 32 40" aria-hidden="true" focusable="false"><path d="M3 39V16a13 13 0 0 1 26 0v23"/>' + floret(16, 19, 6.5, -90) + '<path d="M16 26v13M16 33c3-1 5-3 6-6M16 35c-3-1-5-3-6-6"/></svg>';
  }
  var CHECK = '<svg viewBox="0 0 20 20" aria-hidden="true" focusable="false"><path d="M4.5 10.5l3.5 3.5 7.5-8" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';

  var css = `
.site-larkspur{--lk-paper:#fbf6ee;--lk-soft:#f5ece2;--lk-blush:#d98f7c;--lk-blush-soft:#f7e4db;--lk-rose:#a04f3a;--lk-rose-lg:#c06c56;--lk-plum:#4b3a63;--lk-plum-deep:#33264a;--lk-ink:#2e2540;--lk-mute:#655a73;--lk-line:rgba(75,58,99,.2);--lk-serif:"Bodoni Moda","Didot","Bodoni MT",Georgia,serif;--lk-sans:"Figtree","Avenir Next","Segoe UI",system-ui,sans-serif;--lk-pad:max(20px,5vw);
 color-scheme:light;background:var(--lk-paper);color:var(--lk-ink);font-family:var(--lk-sans);font-size:17px;line-height:1.6;-webkit-font-smoothing:antialiased;text-align:left;overflow-wrap:break-word}
.site-larkspur *,.site-larkspur *::before,.site-larkspur *::after{box-sizing:border-box}
.site-larkspur h1,.site-larkspur h2,.site-larkspur h3,.site-larkspur p,.site-larkspur ul,.site-larkspur ol,.site-larkspur figure,.site-larkspur fieldset,.site-larkspur legend{margin:0;padding:0;border:0}
.site-larkspur ul,.site-larkspur ol{list-style:none}
.site-larkspur img{display:block;width:100%;height:100%;object-fit:cover;max-width:100%}
.site-larkspur a{color:inherit;text-decoration:none}
.site-larkspur button{font:inherit;color:inherit;background:none;border:0;padding:0;margin:0;cursor:pointer;text-transform:none;letter-spacing:0;-webkit-tap-highlight-color:transparent}
.site-larkspur h1,.site-larkspur h2,.site-larkspur h3{font-family:var(--lk-serif);font-weight:400;color:var(--lk-plum);letter-spacing:-.01em;text-transform:none}
.site-larkspur h2{font-size:clamp(34px,5.4vw,58px);line-height:1.04;text-wrap:balance}
.site-larkspur p,.site-larkspur blockquote,.site-larkspur figcaption,.site-larkspur h3{text-wrap:pretty}
.site-larkspur .lk-room-txt p,.site-larkspur .lk-lede,.site-larkspur .lk-tag,.site-larkspur .lk-rev blockquote,.site-larkspur .lk-gal figcaption,.site-larkspur .lk-form-head p{text-wrap:balance}
.site-larkspur h2 em,.site-larkspur h1 em{font-style:italic;color:var(--lk-rose-lg)}
.site-larkspur h3{font-size:clamp(26px,3.2vw,36px);line-height:1.1}
.site-larkspur :focus-visible{outline:2px solid var(--lk-plum);outline-offset:3px;border-radius:6px}
.site-larkspur .lk-art{fill:none;stroke:currentColor;stroke-width:1.1;stroke-linecap:round;stroke-linejoin:round;overflow:visible}
.site-larkspur .lk-art .lk-dot{fill:currentColor;stroke:none}
.site-larkspur .lk-art .lk-vein{opacity:.6}
.site-larkspur .lk-wrap{max-width:1180px;margin-inline:auto;padding-inline:var(--lk-pad)}
.site-larkspur .lk-sec{padding-block:clamp(64px,9vw,128px);scroll-margin-top:calc(var(--bar,0px) + 64px)}
.site-larkspur .lk-eyebrow{font-family:var(--lk-serif);font-style:italic;font-size:19px;color:var(--lk-rose);display:block;margin-bottom:10px}
.site-larkspur .lk-lede{font-size:clamp(17px,1.5vw,19px);color:var(--lk-mute);max-width:54ch;margin-top:16px}
.site-larkspur .lk-head{text-align:center;display:flex;flex-direction:column;align-items:center;margin-bottom:clamp(36px,5vw,64px)}
.site-larkspur .lk-head .lk-vine{width:150px;color:var(--lk-blush);margin-bottom:18px}
.site-larkspur .lk-btn{display:inline-flex;align-items:center;justify-content:center;gap:8px;min-height:52px;padding:0 28px;border-radius:999px;background:var(--lk-plum);color:#fdf9f3;font-family:var(--lk-sans);font-size:16px;font-weight:600;line-height:1.2;text-align:center;border:1px solid var(--lk-plum);transition:background .2s,color .2s,transform .2s}
.site-larkspur .lk-btn:hover{background:var(--lk-plum-deep)}
.site-larkspur .lk-btn:active{transform:translateY(1px)}
.site-larkspur .lk-btn.lk-ghost{background:transparent;color:var(--lk-plum);border-color:rgba(75,58,99,.45)}
.site-larkspur .lk-btn.lk-ghost:hover{background:rgba(75,58,99,.07)}
.site-larkspur .lk-btn.lk-cream{background:#fdf9f3;color:var(--lk-plum);border-color:#fdf9f3}
.site-larkspur .lk-btn.lk-cream:hover{background:#fff}

/* nav */
.site-larkspur .lk-nav{position:sticky;top:var(--bar,0px);z-index:20;background:rgba(251,246,238,.93);-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px);border-bottom:1px solid var(--lk-line)}
.site-larkspur .lk-nav-in{display:flex;align-items:center;justify-content:space-between;gap:12px;min-height:64px;max-width:1280px;margin-inline:auto;padding-inline:max(16px,3.5vw)}
.site-larkspur .lk-logo{display:inline-flex;align-items:center;gap:10px;min-height:44px;font-family:var(--lk-serif);font-size:21px;color:var(--lk-plum);white-space:nowrap;letter-spacing:.005em}
.site-larkspur .lk-logo i{font-style:italic}
.site-larkspur .lk-mark{width:22px;height:28px;color:var(--lk-rose-lg);flex:none}
.site-larkspur .lk-links{display:none;align-items:center;gap:30px;font-size:15.5px;font-weight:500;color:var(--lk-plum)}
.site-larkspur .lk-links a{display:inline-flex;align-items:center;min-height:44px;position:relative}
.site-larkspur .lk-links a::after{content:"";position:absolute;left:0;right:0;bottom:9px;height:1px;background:var(--lk-blush);transform:scaleX(0);transform-origin:left;transition:transform .25s}
.site-larkspur .lk-links a:hover::after{transform:scaleX(1)}
.site-larkspur .lk-nav .lk-btn{min-height:44px;padding:0 18px;font-size:15px;white-space:nowrap}
@media (max-width:359px){.site-larkspur .lk-logo{font-size:16.5px!important;gap:6px}.site-larkspur .lk-nav-in{gap:8px;padding-inline:12px}.site-larkspur .lk-nav .lk-btn{padding:0 11px!important;font-size:14px!important}}@media (max-width:399px){.site-larkspur .lk-logo{font-size:18.5px;gap:7px}.site-larkspur .lk-mark{width:18px;height:23px}.site-larkspur .lk-nav .lk-btn{padding:0 14px;font-size:14.5px}}
@media (min-width:900px){.site-larkspur .lk-links{display:flex}.site-larkspur .lk-nav-in{min-height:72px}}

/* arch frame, used for every photo that matters */
.site-larkspur .lk-frame{position:relative;border-radius:999px 999px 0 0}
.site-larkspur .lk-frame::before{content:"";position:absolute;inset:-12px -12px 12px 12px;border:1px solid var(--lk-blush);border-radius:999px 999px 0 0;pointer-events:none}
.site-larkspur .lk-frame.lk-left::before{inset:-12px 12px 12px -12px}
.site-larkspur .lk-frame>.lk-pic{border-radius:999px 999px 0 0;overflow:hidden;position:relative;background:var(--lk-soft);height:100%}

/* hero */
.site-larkspur .lk-hero{position:relative;overflow:hidden;padding-block:clamp(36px,6vw,84px) clamp(56px,7vw,96px)}
.site-larkspur .lk-hero-in{display:grid;gap:44px;align-items:center}
.site-larkspur .lk-hero-txt{text-align:center;display:flex;flex-direction:column;align-items:center}
.site-larkspur .lk-hero h1{font-size:clamp(58px,17vw,84px);line-height:1;letter-spacing:-.02em}
.site-larkspur .lk-hero h1 em{display:block;padding-left:.5em;margin-top:-.04em}
.site-larkspur .lk-hero .lk-tag{font-size:clamp(17px,1.6vw,20px);color:var(--lk-mute);max-width:36ch;margin-top:22px}
.site-larkspur .lk-cta-row{display:flex;flex-direction:column;gap:12px;margin-top:28px;width:100%;max-width:340px}
.site-larkspur .lk-hero-note{margin-top:18px;font-size:15px;color:var(--lk-mute)}
.site-larkspur .lk-hero-note b{font-weight:600;color:var(--lk-plum)}
.site-larkspur .lk-hero-pic{position:relative;width:min(100%,400px);margin-inline:auto;padding:12px 12px 0 0}
.site-larkspur .lk-hero-pic .lk-frame{aspect-ratio:4/5}
.site-larkspur .lk-hero-pic .lk-spire{position:absolute;left:-14px;bottom:-30px;width:92px;color:var(--lk-plum);pointer-events:none;filter:drop-shadow(0 0 1px rgba(251,246,238,.9))}
.site-larkspur .lk-hero-pic .lk-spire.lk-b{left:auto;right:-6px;bottom:-34px;width:66px;color:var(--lk-rose-lg);transform:scaleX(-1) rotate(6deg)}
.site-larkspur .lk-seal{position:absolute;right:-2px;top:26%;width:104px;height:104px;border-radius:50%;background:var(--lk-plum);color:#fdf9f3;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;font-family:var(--lk-serif);line-height:1.05;box-shadow:0 10px 30px rgba(51,38,74,.25)}
.site-larkspur .lk-seal b{font-weight:400;font-size:30px}
.site-larkspur .lk-seal span{font-style:italic;font-size:14px;opacity:.92;margin-top:2px}
@media (min-width:600px){.site-larkspur .lk-cta-row{flex-direction:row;justify-content:center;max-width:none}.site-larkspur .lk-hero h1{font-size:clamp(84px,13vw,104px)}}
@media (min-width:960px){
 .site-larkspur .lk-hero-in{grid-template-columns:minmax(0,1.08fr) minmax(0,.92fr);gap:clamp(40px,6vw,96px)}
 .site-larkspur .lk-hero-txt{text-align:left;align-items:flex-start}
 .site-larkspur .lk-hero h1{font-size:clamp(88px,9.6vw,136px)}
 .site-larkspur .lk-cta-row{justify-content:flex-start}
 .site-larkspur .lk-hero-pic{width:min(100%,470px);margin-inline:auto 12px}
 .site-larkspur .lk-hero-pic .lk-spire{width:150px;left:-128px;bottom:-30px}
 .site-larkspur .lk-hero-pic .lk-spire.lk-b{width:84px;left:auto;right:-44px;bottom:-34px}
 .site-larkspur .lk-seal{width:124px;height:124px;right:-18px}.site-larkspur .lk-seal b{font-size:36px}.site-larkspur .lk-seal span{font-size:15.5px}
}

/* facts */
.site-larkspur .lk-facts{border-block:1px solid var(--lk-line)}
.site-larkspur .lk-facts ul{display:grid;grid-template-columns:1fr 1fr}
.site-larkspur .lk-facts li{padding:22px 8px;text-align:center;display:flex;flex-direction:column;gap:2px}
.site-larkspur .lk-facts li:nth-child(odd){border-right:1px solid var(--lk-line)}
.site-larkspur .lk-facts li:nth-child(-n+2){border-bottom:1px solid var(--lk-line)}
.site-larkspur .lk-facts b{font-family:var(--lk-serif);font-weight:400;font-size:clamp(30px,4vw,44px);line-height:1.1;color:var(--lk-plum)}
.site-larkspur .lk-facts span{font-size:15px;color:var(--lk-mute)}
@media (min-width:768px){.site-larkspur .lk-facts ul{grid-template-columns:repeat(4,1fr)}.site-larkspur .lk-facts li{border-bottom:0!important;border-right:1px solid var(--lk-line);padding:30px 12px}.site-larkspur .lk-facts li:last-child{border-right:0}}

/* spaces */
.site-larkspur .lk-rooms{display:grid;gap:clamp(56px,8vw,112px)}
.site-larkspur .lk-room{display:grid;gap:30px;align-items:center}
.site-larkspur .lk-room-pic{width:min(100%,400px);margin-inline:auto;padding:12px 12px 0 0}
.site-larkspur .lk-room:nth-child(even) .lk-room-pic{padding:12px 0 0 12px}
.site-larkspur .lk-room-pic .lk-frame{aspect-ratio:5/6}
.site-larkspur .lk-room-txt{text-align:center;display:flex;flex-direction:column;align-items:center}
.site-larkspur .lk-no{font-family:var(--lk-serif);font-style:italic;font-size:19px;color:var(--lk-rose);margin-bottom:6px}
.site-larkspur .lk-room-txt p{color:var(--lk-mute);max-width:44ch;margin-top:14px}
.site-larkspur .lk-meta{display:flex;flex-wrap:wrap;justify-content:center;gap:8px 10px;margin-top:20px}
.site-larkspur .lk-pill{display:inline-flex;align-items:center;min-height:34px;padding:4px 14px;border-radius:999px;font-size:14.5px;font-weight:500;line-height:1.25;background:var(--lk-blush-soft);color:var(--lk-plum-deep)}
.site-larkspur .lk-pill.lk-line{background:transparent;border:1px solid var(--lk-line);color:var(--lk-plum)}
@media (min-width:768px){
 .site-larkspur .lk-room{grid-template-columns:minmax(0,5fr) minmax(0,6fr);gap:clamp(40px,7vw,110px)}
 .site-larkspur .lk-room-pic{margin-inline:auto 0;width:min(100%,430px)}
 .site-larkspur .lk-room-txt{text-align:left;align-items:flex-start}
 .site-larkspur .lk-meta{justify-content:flex-start}
 .site-larkspur .lk-room:nth-child(even) .lk-room-pic{order:2;margin-inline:0 auto}
 .site-larkspur .lk-room:nth-child(even) .lk-room-txt{text-align:right;align-items:flex-end}
 .site-larkspur .lk-room:nth-child(even) .lk-meta{justify-content:flex-end}
}

/* gallery */
.site-larkspur .lk-gallery{background:var(--lk-soft)}
.site-larkspur .lk-gal{display:flex;align-items:flex-start;gap:12px}
.site-larkspur .lk-gal .lk-col{flex:1 1 0;min-width:0}
.site-larkspur .lk-gal figure{margin-bottom:22px}
.site-larkspur .lk-gal .lk-col figure:last-child{margin-bottom:0}
.site-larkspur .lk-gal .lk-gp{border-radius:14px;overflow:hidden;background:#eadfd3}
.site-larkspur .lk-gal figure.lk-tall .lk-gp{border-radius:999px 999px 0 0}
.site-larkspur .lk-gal figcaption{font-family:var(--lk-serif);font-style:italic;font-size:15.5px;line-height:1.3;color:var(--lk-mute);margin-top:8px;text-align:center;padding-inline:4px}
@media (min-width:768px){.site-larkspur .lk-gal{gap:24px}.site-larkspur .lk-gal figure{margin-bottom:34px}.site-larkspur .lk-gal figcaption{font-size:17px;margin-top:10px}}
@media (min-width:768px){.site-larkspur .lk-gal .lk-col:nth-child(2){margin-top:56px}}
@media (min-width:1180px){.site-larkspur .lk-gal{gap:36px}}

/* how booking works */
.site-larkspur .lk-how{background:var(--lk-plum);color:#f4ecf2;position:relative;overflow:hidden}
.site-larkspur .lk-how h2,.site-larkspur .lk-how h3{color:#fdf9f3}
.site-larkspur .lk-how h2 em{color:#f0b3a3}
.site-larkspur .lk-how .lk-eyebrow{color:#f0b3a3}
.site-larkspur .lk-how-in{display:grid;gap:48px;align-items:center}
.site-larkspur .lk-how-pic{position:relative;width:min(100%,340px);margin-inline:auto;padding:12px 0 0 12px}
.site-larkspur .lk-how-pic .lk-frame{aspect-ratio:3/4}
.site-larkspur .lk-how-pic .lk-frame::before{border-color:#f0b3a3}
.site-larkspur .lk-how-pic .lk-spire{position:absolute;right:-18px;bottom:-26px;width:84px;color:#f7d9cf;transform:scaleX(-1);pointer-events:none}
.site-larkspur .lk-how .lk-lede{color:#ded2e6}
.site-larkspur .lk-steps{margin-top:34px;display:grid;gap:0;counter-reset:lk}
.site-larkspur .lk-steps li{position:relative;padding:0 0 30px 66px;counter-increment:lk}
.site-larkspur .lk-steps li::before{content:counter(lk);position:absolute;left:0;top:-4px;width:46px;height:46px;border-radius:50%;border:1px solid #f0b3a3;display:flex;align-items:center;justify-content:center;font-family:var(--lk-serif);font-style:italic;font-size:23px;color:#f7d9cf}
.site-larkspur .lk-steps li::after{content:"";position:absolute;left:23px;top:48px;bottom:2px;width:1px;background:rgba(240,179,163,.45)}
.site-larkspur .lk-steps li:last-child{padding-bottom:0}
.site-larkspur .lk-steps li:last-child::after{display:none}
.site-larkspur .lk-steps h3{font-size:clamp(23px,2.4vw,28px)}
.site-larkspur .lk-steps p{color:#ded2e6;margin-top:6px;max-width:46ch}
.site-larkspur .lk-how .lk-btn{margin-top:34px}
@media (min-width:860px){.site-larkspur .lk-how-in{grid-template-columns:minmax(0,4fr) minmax(0,6fr);gap:clamp(56px,8vw,120px)}.site-larkspur .lk-how-pic{width:min(100%,390px);margin-inline:0 auto}.site-larkspur .lk-how-pic .lk-spire{right:-70px;width:110px}}

/* pricing */
.site-larkspur .lk-price-in{display:grid;gap:44px}
.site-larkspur .lk-card{background:#fffdf9;border:1px solid var(--lk-line);border-radius:26px;padding:clamp(22px,3.4vw,44px);position:relative}
.site-larkspur .lk-rates{width:100%}
.site-larkspur .lk-rate{display:grid;grid-template-columns:minmax(0,1fr) 70px 70px;gap:6px;align-items:baseline;padding:16px 0;border-bottom:1px solid var(--lk-line)}
.site-larkspur .lk-rate.lk-rh{padding:0 0 12px;font-size:14.5px;color:var(--lk-mute);font-weight:500}
.site-larkspur .lk-rate>span:nth-child(n+2){text-align:right}
.site-larkspur .lk-rate .lk-day{overflow-wrap:normal;font-family:var(--lk-serif);font-size:clamp(21px,2.3vw,27px);line-height:1.15;color:var(--lk-plum)}
@media (min-width:421px){.site-larkspur .lk-rate{grid-template-columns:minmax(0,1fr) 92px 92px}}
@media (max-width:420px){.site-larkspur .lk-rate .lk-amt{font-size:16.5px}.site-larkspur .lk-rate.lk-rh{font-size:13.5px}}
.site-larkspur .lk-rate .lk-amt{font-size:18px;font-weight:600;color:var(--lk-ink);font-variant-numeric:tabular-nums}
.site-larkspur .lk-rate .lk-amt.lk-off{font-weight:500;color:var(--lk-mute)}
.site-larkspur .lk-fine{font-size:15.5px;color:var(--lk-mute);margin-top:18px}
.site-larkspur .lk-incl{display:grid;gap:0;margin-top:26px}
.site-larkspur .lk-incl li{display:flex;gap:14px;align-items:flex-start;padding:13px 0;border-bottom:1px solid var(--lk-line)}
.site-larkspur .lk-incl li svg{width:18px;height:18px;flex:none;margin-top:5px;color:var(--lk-rose-lg);stroke-width:1.4}
.site-larkspur .lk-price-in .lk-btn{margin-top:30px}
@media (min-width:860px){.site-larkspur .lk-price-in{grid-template-columns:minmax(0,5fr) minmax(0,6fr);gap:clamp(48px,7vw,104px);align-items:start}.site-larkspur .lk-rate{grid-template-columns:minmax(0,1fr) 110px 110px}}

/* reviews */
.site-larkspur .lk-reviews{background:var(--lk-soft)}
.site-larkspur .lk-revs{display:grid;gap:18px}
.site-larkspur .lk-rev{background:var(--lk-paper);border-radius:160px 160px 22px 22px;padding:54px 26px 30px;text-align:center;display:flex;flex-direction:column;align-items:center;border:1px solid var(--lk-line)}
.site-larkspur .lk-rev .lk-q{display:block;width:96px;height:auto;color:var(--lk-rose-lg)}
.site-larkspur .lk-rev blockquote{margin:18px 0 0;padding:0;border:0;font-family:var(--lk-serif);font-style:italic;font-size:clamp(20px,1.9vw,23px);line-height:1.38;color:var(--lk-plum-deep);quotes:none}
.site-larkspur .lk-rev cite{font-style:normal;font-size:15px;color:var(--lk-mute);margin-top:auto;padding-top:18px}
.site-larkspur .lk-sample{display:inline-flex;align-items:center;min-height:30px;padding:2px 14px;border-radius:999px;border:1px solid var(--lk-line);font-size:14.5px;color:var(--lk-mute);margin-top:16px}
@media (min-width:860px){.site-larkspur .lk-revs{grid-template-columns:repeat(3,1fr);gap:26px}.site-larkspur .lk-rev{padding:70px 30px 34px;border-radius:220px 220px 22px 22px}}

/* inquiry form */
.site-larkspur .lk-inq{background:var(--lk-blush-soft);position:relative;overflow:hidden;padding-inline:0}
.site-larkspur .lk-inq-wrap{max-width:860px;margin-inline:auto;padding-inline:max(12px,4vw);position:relative}
.site-larkspur .lk-inq .lk-side{position:absolute;top:120px;width:150px;color:var(--lk-plum);opacity:.55;display:none;pointer-events:none}
.site-larkspur .lk-inq .lk-side.lk-l{left:calc(50% - 600px)}
.site-larkspur .lk-inq .lk-side.lk-r{right:calc(50% - 600px);transform:scaleX(-1)}
@media (min-width:1240px){.site-larkspur .lk-inq .lk-side{display:block}}
.site-larkspur .lk-form{background:#fffdf9;border-radius:168px 168px 26px 26px;padding:68px 18px 26px;box-shadow:0 30px 70px -40px rgba(75,58,99,.45);border:1px solid rgba(75,58,99,.12);position:relative}
.site-larkspur .lk-form-head{text-align:center;display:flex;flex-direction:column;align-items:center;margin-bottom:8px}
.site-larkspur .lk-form-head .lk-mark{width:30px;height:38px;margin-bottom:10px}
.site-larkspur .lk-form-head h2{font-size:clamp(34px,5vw,54px);outline:none}
.site-larkspur .lk-form-head p{color:var(--lk-mute);max-width:40ch;margin-top:12px;font-size:16.5px}
.site-larkspur .lk-group{padding-top:30px;margin-top:30px;border-top:1px solid var(--lk-line);min-width:0}
.site-larkspur .lk-group>legend{float:left;width:100%;display:flex;align-items:baseline;gap:10px;font-family:var(--lk-serif);font-size:26px;line-height:1.15;color:var(--lk-plum);margin-bottom:18px}
.site-larkspur .lk-group>legend+*{clear:both}
.site-larkspur .lk-group>legend i{font-style:italic;font-size:19px;color:var(--lk-rose)}
.site-larkspur .lk-field{margin-top:22px;min-width:0}
.site-larkspur .lk-field:first-of-type{margin-top:0}
.site-larkspur .lk-label{display:block;font-size:16px;font-weight:600;color:var(--lk-ink);margin-bottom:9px;line-height:1.35}
.site-larkspur .lk-label small{font-weight:400;font-size:15px;color:var(--lk-mute)}
.site-larkspur .lk-chips{display:flex;flex-wrap:wrap;gap:8px}
.site-larkspur .lk-chip{display:inline-flex;align-items:center;justify-content:center;gap:6px;min-height:46px;padding:6px 16px;border-radius:999px;border:1px solid rgba(75,58,99,.34);background:#fffdf9;color:var(--lk-plum-deep);font-size:15.5px;font-weight:500;line-height:1.2;text-align:center;transition:background .15s,color .15s,border-color .15s}
.site-larkspur .lk-chip svg{width:16px;height:16px;display:none;flex:none}
.site-larkspur .lk-chip:hover{border-color:var(--lk-plum)}
.site-larkspur .lk-chip[aria-pressed="true"]{background:var(--lk-plum);border-color:var(--lk-plum);color:#fdf9f3}
.site-larkspur .lk-chip[aria-pressed="true"] svg{display:block}
.site-larkspur .lk-chip.lk-alt{background:var(--lk-blush-soft);border-color:var(--lk-blush);min-height:44px}
.site-larkspur .lk-in{display:block;width:100%;max-width:100%;min-width:0;min-height:52px;padding:12px 16px;border:1px solid rgba(75,58,99,.34);border-radius:14px;background:#fffdf9;color:var(--lk-ink);font-family:var(--lk-sans);font-size:17px;line-height:1.35;margin:0;-webkit-appearance:none;appearance:none;box-shadow:none;transition:border-color .15s,box-shadow .15s}
.site-larkspur .lk-in::placeholder{color:#8b8196;opacity:1}
.site-larkspur .lk-in:focus{outline:none;border-color:var(--lk-plum);box-shadow:0 0 0 3px rgba(75,58,99,.16)}
.site-larkspur .lk-in[aria-invalid="true"]{border-color:#a8321f;box-shadow:0 0 0 3px rgba(168,50,31,.12)}
.site-larkspur input.lk-in[type="date"]{height:52px;text-align:left;-webkit-min-logical-width:0}
.site-larkspur input.lk-in[type="date"]::-webkit-date-and-time-value{text-align:left;margin:0}
.site-larkspur textarea.lk-in{min-height:128px;resize:vertical}
.site-larkspur .lk-datebox{min-width:0;max-width:100%;overflow:hidden;padding:3px;margin:-3px}
.site-larkspur .lk-status{margin-top:10px;font-size:15.5px;line-height:1.45;color:var(--lk-mute);min-height:24px}
.site-larkspur .lk-status .lk-st{display:flex;gap:8px;align-items:flex-start}
.site-larkspur .lk-status .lk-ico{flex:none;width:22px;height:22px;border-radius:50%;display:inline-flex;align-items:center;justify-content:center;margin-top:1px}
.site-larkspur .lk-status .lk-ico svg{width:14px;height:14px}
.site-larkspur .lk-status .lk-open{color:#2c5a3c}
.site-larkspur .lk-status .lk-open .lk-ico{background:#dcebdd;color:#2c5a3c}
.site-larkspur .lk-status .lk-taken{color:#8c3a26}
.site-larkspur .lk-status .lk-taken .lk-ico{background:#f6d9cf;color:#8c3a26;font-weight:700;font-size:14px}
.site-larkspur .lk-status .lk-chips{margin-top:10px}
.site-larkspur .lk-check{display:flex;align-items:center;gap:12px;min-height:46px;margin-top:8px;cursor:pointer;font-size:16px;width:fit-content;max-width:100%}
.site-larkspur .lk-check input{position:absolute;opacity:0;width:1px;height:1px;font-size:16px}
.site-larkspur .lk-check .lk-box{flex:none;width:26px;height:26px;border-radius:8px;border:1px solid rgba(75,58,99,.5);background:#fffdf9;display:inline-flex;align-items:center;justify-content:center;color:#fdf9f3}
.site-larkspur .lk-check .lk-box svg{width:18px;height:18px;opacity:0}
.site-larkspur .lk-check input:checked+.lk-box{background:var(--lk-plum);border-color:var(--lk-plum)}
.site-larkspur .lk-check input:checked+.lk-box svg{opacity:1}
.site-larkspur .lk-check input:focus-visible+.lk-box{outline:2px solid var(--lk-plum);outline-offset:3px}
.site-larkspur .lk-check small{display:block;font-size:14.5px;color:var(--lk-mute);line-height:1.3}
.site-larkspur .lk-err{display:none;margin-top:8px;font-size:15px;font-weight:500;color:#a8321f;line-height:1.35}
.site-larkspur .lk-err.lk-on{display:block}
.site-larkspur .lk-two{display:grid;gap:22px}
.site-larkspur .lk-two .lk-field{margin-top:0}
.site-larkspur .lk-two+.lk-two,.site-larkspur .lk-two+.lk-field,.site-larkspur .lk-field+.lk-two{margin-top:22px}
.site-larkspur .lk-send{margin-top:34px;display:flex;flex-direction:column;align-items:center;gap:12px;text-align:center}
.site-larkspur .lk-send .lk-btn{width:100%;max-width:420px;min-height:58px;font-size:17px}
.site-larkspur .lk-send p{font-size:15px;color:var(--lk-mute);max-width:44ch}
@media (min-width:640px){
 .site-larkspur .lk-form{border-radius:300px 300px 30px 30px;padding:110px clamp(34px,7vw,84px) 48px}
 .site-larkspur .lk-two{grid-template-columns:1fr 1fr;gap:20px}
 .site-larkspur .lk-datebox{max-width:340px}
}

/* faq */
.site-larkspur .lk-faq-in{display:grid;gap:36px}
.site-larkspur .lk-faq-list{border-top:1px solid var(--lk-line)}
.site-larkspur .lk-faq-list details{border-bottom:1px solid var(--lk-line)}
.site-larkspur .lk-faq-list summary{list-style:none;cursor:pointer;display:flex;align-items:center;justify-content:space-between;gap:16px;min-height:66px;padding:14px 2px;font-family:var(--lk-serif);font-size:clamp(21px,2.1vw,25px);line-height:1.2;color:var(--lk-plum)}
.site-larkspur .lk-faq-list summary::-webkit-details-marker{display:none}
.site-larkspur .lk-faq-list summary::after{content:"";flex:none;width:34px;height:34px;border-radius:50%;border:1px solid var(--lk-blush);background:linear-gradient(var(--lk-rose),var(--lk-rose)) center/12px 1px no-repeat,linear-gradient(var(--lk-rose),var(--lk-rose)) center/1px 12px no-repeat;transition:transform .25s}
.site-larkspur .lk-faq-list details[open] summary::after{transform:rotate(45deg)}
.site-larkspur .lk-faq-list details p{color:var(--lk-mute);padding:0 50px 22px 2px;max-width:62ch}
.site-larkspur .lk-faq-side{position:relative}
.site-larkspur .lk-faq-side .lk-btn{margin-top:26px}
@media (min-width:860px){.site-larkspur .lk-faq-in{grid-template-columns:minmax(0,4fr) minmax(0,7fr);gap:clamp(48px,7vw,104px);align-items:start}.site-larkspur .lk-faq-side{position:sticky;top:calc(var(--bar,0px) + 104px)}}

/* footer */
.site-larkspur .lk-foot{background:var(--lk-plum-deep);color:#e4d9ea;padding-block:clamp(56px,7vw,88px) 34px;text-align:center}
.site-larkspur .lk-foot .lk-vine{width:170px;color:#f0b3a3;margin-inline:auto;display:block}
.site-larkspur .lk-foot-name{font-family:var(--lk-serif);font-size:clamp(40px,6vw,68px);line-height:1;color:#fdf9f3;margin-top:18px}
.site-larkspur .lk-foot-name i{font-style:italic;color:#f0b3a3}
.site-larkspur .lk-foot-grid{display:grid;gap:26px;margin-top:38px;font-size:16px}
.site-larkspur .lk-foot-grid h3{font-family:var(--lk-serif);font-style:italic;font-size:19px;color:#f0b3a3;margin-bottom:4px}
.site-larkspur .lk-foot-grid a{display:inline-flex;align-items:center;min-height:44px;padding-inline:6px;text-decoration:underline;text-decoration-color:rgba(240,179,163,.5);text-underline-offset:4px}
.site-larkspur .lk-foot-grid .lk-rowl{display:flex;flex-direction:column;align-items:center}
.site-larkspur .lk-foot .lk-btn{margin-top:34px}
.site-larkspur .lk-legal{margin-top:44px;padding-top:24px;border-top:1px solid rgba(240,179,163,.25);font-size:14.5px;color:#c4b6cf;display:flex;flex-direction:column;gap:4px}
@media (min-width:768px){.site-larkspur .lk-foot-grid{grid-template-columns:repeat(3,1fr);max-width:900px;margin-inline:auto}.site-larkspur .lk-legal{flex-direction:row;justify-content:center;gap:28px}}
@media (prefers-reduced-motion:reduce){.site-larkspur *{transition:none!important}}
`;

  var LABEL_NEW = 'Check your date', LABEL_DONE = 'See your reply';
  var PERIODS = function (h) { return h < 12 ? 'morning' : h < 17 ? 'afternoon' : 'evening'; };
  var DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

  function render(root, RV) {
    var V = RV.V || config, P = V.pricing, esc = RV.esc, money = RV.money, S = RV.sample || V.sampleCouple || {};
    var tourOpts = [];
    (V.tourTimes || []).forEach(function (t) { var l = DAYS[t[0]] + ' ' + PERIODS(t[1]); if (tourOpts.indexOf(l) < 0) tourOpts.push(l); });
    var leafIco = '<svg class="lk-art" viewBox="0 0 20 20" aria-hidden="true" focusable="false">' + floret(10, 10, 8.5, -90) + '</svg>';
    var cta = function (cls) { return '<button type="button" class="lk-btn ' + (cls || '') + '" data-start data-lk-cta>' + LABEL_NEW + '</button>'; };
    var nameParts = String(V.name).split(' '), n1 = esc(nameParts[0]), n2 = esc(nameParts.slice(1).join(' '));
    var SEND_NOTE = V.approve === 'none' ? 'Your reply arrives in about a minute, any hour of the day.' : V.owner + ' reads every inquiry. Your reply comes by email, usually the same day.';
    var chips = function (group, list, multi) {
      return '<div class="lk-chips" role="group" data-group="' + group + '"' + (multi ? ' data-multi' : '') + '>' + list.map(function (l) { return '<button type="button" class="lk-chip" data-val="' + esc(l) + '" aria-pressed="false">' + CHECK + '<span>' + esc(l) + '</span></button>'; }).join('') + '</div>';
    };

    root.innerHTML =
      '<header class="lk-nav"><div class="lk-nav-in"><a class="lk-logo" href="#larkspur-top" data-scroll aria-label="' + esc(V.name) + ', back to top">' + mark() + '<span>' + n1 + ' <i>' + n2 + '</i></span></a>' +
      '<nav class="lk-links" aria-label="Sections"><a href="#larkspur-spaces" data-scroll>The gardens</a><a href="#larkspur-gallery" data-scroll>Gallery</a><a href="#larkspur-how" data-scroll>Booking</a><a href="#larkspur-pricing" data-scroll>Pricing</a><a href="#larkspur-faq" data-scroll>Questions</a></nav>' +
      cta() + '</div></header>' +

      '<section class="lk-hero" id="larkspur-top"><div class="lk-wrap lk-hero-in"><div class="lk-hero-txt"><span class="lk-eyebrow">A garden estate in Ashby Glen</span><h1>' + n1 + ' <em>' + n2 + '</em></h1>' +
      '<p class="lk-tag">' + esc(V.tagline) + '</p><div class="lk-cta-row">' + cta() + '<a class="lk-btn lk-ghost" href="#larkspur-spaces" data-scroll>See the gardens</a></div>' +
      '<p class="lk-hero-note">Private tours with ' + esc(V.owner) + ', <b>Tuesday to Saturday</b></p></div>' +
      '<div class="lk-hero-pic"><div class="lk-frame"><div class="lk-pic"><img src="' + esc(V.photos.hero) + '" alt="' + esc(V.photos.heroAlt) + '" width="1600" height="1067" fetchpriority="high"></div></div>' + spire('lk-spire') + spire('lk-spire lk-b') +
      '<div class="lk-seal"><b>' + esc(V.capacity) + '</b><span>guests<br>under glass</span></div></div></div></section>' +

      '<section class="lk-facts" aria-label="At a glance"><div class="lk-wrap"><ul>' + V.facts.map(function (f) { return '<li><b>' + esc(f[0]) + '</b><span>' + esc(f[1]) + '</span></li>'; }).join('') + '</ul></div></section>' +

      '<section class="lk-sec" id="larkspur-spaces"><div class="lk-wrap"><div class="lk-head">' + vine('lk-vine') + '<h2>' + esc(V.spacesTitle).replace(/garden rooms/, '<em>garden rooms</em>') + '</h2><p class="lk-lede">' + esc(V.spacesLede) + '</p></div><div class="lk-rooms">' +
      V.spaces.map(function (s, i) {
        return '<article class="lk-room"><div class="lk-room-pic"><div class="lk-frame' + (i % 2 ? ' lk-left' : '') + '"><div class="lk-pic"><img src="' + esc(s.img) + '" alt="' + esc(s.alt) + '" loading="lazy"></div></div></div>' +
          '<div class="lk-room-txt"><span class="lk-no">Room ' + (i + 1) + ' of ' + V.spaces.length + '</span><h3>' + esc(s.name) + '</h3><p>' + esc(s.text) + '</p><div class="lk-meta"><span class="lk-pill">' + esc(s.cap) + '</span><span class="lk-pill lk-line">' + esc(s.best) + '</span></div></div></article>';
      }).join('') + '</div></div></section>' +

      '<section class="lk-sec lk-gallery" id="larkspur-gallery"><div class="lk-wrap"><div class="lk-head"><span class="lk-eyebrow">From the garden diary</span><h2>A day among <em>the roses</em></h2></div><div class="lk-gal">' +
      V.gallery.map(function (g) { return '<figure class="' + (g[1] < 1 ? 'lk-tall' : '') + '"><div class="lk-gp" style="aspect-ratio:' + g[1] + '"><img src="' + esc(g[0]) + '" alt="' + esc(g[2]) + '" loading="lazy"></div><figcaption>' + esc(g[2]) + '</figcaption></figure>'; }).join('') +
      '</div></div></section>' +

      '<section class="lk-sec lk-how" id="larkspur-how"><div class="lk-wrap lk-how-in"><div class="lk-how-pic"><div class="lk-frame lk-left"><div class="lk-pic"><img src="' + esc(V.photos.flow) + '" alt="A sage green door in the old stone garden wall, with roses beside it" loading="lazy"></div></div>' + spire('lk-spire') + '</div>' +
      '<div><span class="lk-eyebrow">How booking works</span><h2>From first note to <em>garden gate</em></h2><p class="lk-lede">No form that disappears into an inbox. ' + (V.approve === 'none' ? 'You hear back in about a minute, at any hour, and ' : 'You hear back by email, usually the same day, and ') + esc(V.owner) + ' arranges your visit herself.</p>' +
      '<ol class="lk-steps"><li><h3>Send your inquiry</h3><p>One short form: your date, your guest count and the days that suit you for a visit.</p></li>' +
      '<li><h3>' + (V.approve === 'none' ? 'Get a reply in about a minute' : 'Get a personal reply') + '</h3><p>Whether your date is open, the price for that day and what is included.</p></li>' +
      '<li><h3>Ask for a tour time</h3><p>Tours are private, ' + esc(V.tourWhen) + ', and take ' + esc(V.tourLength) + '. ' + esc(V.owner) + ' confirms your time personally, or offers the nearest ones.</p></li></ol>' +
      cta('lk-cream') + '</div></div></section>' +

      '<section class="lk-sec" id="larkspur-pricing"><div class="lk-wrap lk-price-in"><div><span class="lk-eyebrow">Pricing</span><h2>One price, the <em>whole estate</em></h2><p class="lk-lede">Every date is yours alone. One celebration a day, with all three garden rooms.</p>' +
      '<ul class="lk-incl">' + P.includes.map(function (x) { return '<li>' + leafIco + '<span>' + esc(x) + '</span></li>'; }).join('') + '</ul>' + cta() + '</div>' +
      '<div class="lk-card"><div class="lk-rates" role="table" aria-label="Venue prices by day and season"><div class="lk-rate lk-rh" role="row"><span role="columnheader">Day</span><span role="columnheader">' + esc(P.peakLabel) + '</span><span role="columnheader">' + esc(P.offLabel) + '</span></div>' +
      P.rows.map(function (r) { return '<div class="lk-rate" role="row"><span class="lk-day" role="cell">' + esc(r.name) + '</span><span class="lk-amt" role="cell">' + money(r.peak) + '</span><span class="lk-amt lk-off" role="cell">' + money(r.off) + '</span></div>'; }).join('') +
      '</div><p class="lk-fine">A ' + P.depositPct + '% deposit holds your date. The rest is due ' + P.balanceDays + ' days before.</p></div></div></section>' +

      '<section class="lk-sec lk-reviews" id="larkspur-reviews"><div class="lk-wrap"><div class="lk-head"><span class="lk-eyebrow">Kind words</span><h2>What couples <em>tell us</em></h2><span class="lk-sample">Sample reviews for this demo</span></div><div class="lk-revs">' +
      V.reviews.map(function (r) { return '<figure class="lk-rev">' + vine('lk-q') + '<blockquote>' + esc(r[0]) + '</blockquote><cite>' + esc(r[1]) + '</cite></figure>'; }).join('') + '</div></div></section>' +

      '<section class="lk-sec lk-inq" id="larkspur-inquire">' + spire('lk-side lk-l') + spire('lk-side lk-r') + '<div class="lk-inq-wrap"><form class="lk-form" id="larkspur-form" novalidate autocomplete="on">' +
      '<div class="lk-form-head">' + mark() + '<h2 id="larkspur-form-title" tabindex="-1">Check <em>your date</em></h2><p>Fill this in once. ' + (V.approve === 'none' ? 'Your reply arrives in about a minute, and ' : esc(V.owner) + ' reads every inquiry, so your reply comes by email, usually the same day, and she ') + (V.approve === 'none' ? esc(V.owner) + ' confirms' : 'confirms') + ' your tour herself.</p></div>' +

      '<fieldset class="lk-group"><legend><i>1.</i> Your celebration</legend>' +
      '<div class="lk-field"><span class="lk-label" id="larkspur-l-type">What are you celebrating?</span>' + chips('type', V.eventTypes) + '<p class="lk-err" id="larkspur-type-err" role="alert"></p></div>' +
      '<div class="lk-field"><label class="lk-label" for="larkspur-date">Your date</label><div class="lk-datebox"><input class="lk-in" type="date" id="larkspur-date" name="date" aria-describedby="larkspur-date-status larkspur-date-err"></div>' +
      '<div class="lk-status" id="larkspur-date-status" aria-live="polite"></div>' +
      '<label class="lk-check"><input type="checkbox" id="larkspur-flex" name="flex"><span class="lk-box">' + CHECK + '</span><span>We\'re flexible<small>Show us nearby dates too</small></span></label>' +
      '<p class="lk-err" id="larkspur-date-err" role="alert"></p></div>' +
      '<div class="lk-field"><span class="lk-label">How many guests?</span>' + chips('guests', V.guestOptions.map(function (g) { return g[0]; })) + '</div></fieldset>' +

      '<fieldset class="lk-group"><legend><i>2.</i> About you</legend>' +
      '<div class="lk-two"><div class="lk-field"><label class="lk-label" for="larkspur-name">Your name</label><input class="lk-in" type="text" id="larkspur-name" name="name" autocomplete="name" autocapitalize="words" aria-describedby="larkspur-name-err"><p class="lk-err" id="larkspur-name-err" role="alert"></p></div>' +
      '<div class="lk-field"><label class="lk-label" for="larkspur-partner">Partner\'s name <small>(optional)</small></label><input class="lk-in" type="text" id="larkspur-partner" name="partner" autocomplete="off" autocapitalize="words"></div></div>' +
      '<div class="lk-two"><div class="lk-field"><label class="lk-label" for="larkspur-email">Email</label><input class="lk-in" type="email" id="larkspur-email" name="email" autocomplete="email" inputmode="email" autocapitalize="off" spellcheck="false" aria-describedby="larkspur-email-err"><p class="lk-err" id="larkspur-email-err" role="alert"></p></div>' +
      '<div class="lk-field"><label class="lk-label" for="larkspur-phone">Phone <small>(optional)</small></label><input class="lk-in" type="tel" id="larkspur-phone" name="phone" autocomplete="tel" inputmode="tel"></div></div></fieldset>' +

      '<fieldset class="lk-group"><legend><i>3.</i> Budget and your visit</legend>' +
      '<div class="lk-field"><span class="lk-label">Venue budget</span>' + chips('budget', V.budgets.map(function (b) { return b[0]; })) + '</div>' +
      '<div class="lk-field"><span class="lk-label">Which days suit you for a private tour? <small>Pick any that work</small></span>' + chips('tourPref', tourOpts, true) + '</div>' +
      '<div class="lk-field"><label class="lk-label" for="larkspur-msg">Anything you would like ' + esc(V.owner) + ' to know? <small>(optional)</small></label><textarea class="lk-in" id="larkspur-msg" name="msg" rows="4"></textarea></div></fieldset>' +

      '<div class="lk-send"><p class="lk-err" id="larkspur-form-err" role="alert"></p><button type="submit" class="lk-btn" id="larkspur-submit">Send my inquiry</button><p id="larkspur-send-note">' + esc(SEND_NOTE) + '</p></div>' +
      '</form></div></section>' +

      '<section class="lk-sec" id="larkspur-faq"><div class="lk-wrap lk-faq-in"><div class="lk-faq-side"><span class="lk-eyebrow">Good to know</span><h2>Questions, <em>answered</em></h2><p class="lk-lede">Something else on your mind? Add it to your inquiry and it gets answered in your reply.</p>' + cta('lk-ghost') + '</div>' +
      '<div class="lk-faq-list">' + V.faq.map(function (f, i) { return '<details' + (i === 0 ? ' open' : '') + '><summary>' + esc(f[0]) + '</summary><p>' + esc(f[1]) + '</p></details>'; }).join('') + '</div></div></section>' +

      '<footer class="lk-foot"><div class="lk-wrap">' + vine('lk-vine') + '<p class="lk-foot-name">' + n1 + ' <i>' + n2 + '</i></p>' +
      '<div class="lk-foot-grid"><div class="lk-rowl"><h3>Find us</h3><span>' + esc(V.address) + '</span><span>' + esc(V.directions) + '</span></div>' +
      '<div class="lk-rowl"><h3>Say hello</h3><a href="tel:' + esc(String(V.phone).replace(/[^0-9+]/g, '')) + '">' + esc(V.phone) + '</a><a href="mailto:' + esc(V.email) + '">' + esc(V.email) + '</a><span>' + esc(V.instagram) + '</span></div>' +
      '<div class="lk-rowl"><h3>Visit</h3><span>' + V.tourHours + '</span></div></div>' + cta('lk-cream') +
      '<div class="lk-legal"><span>Sample venue made up for this demo.</span><span>Website and instant replies by Reply Vow</span></div></div></footer>';

    /* ---------- form wiring ---------- */
    var q = function (s) { return root.querySelector(s); }, qa = function (s) { return Array.prototype.slice.call(root.querySelectorAll(s)); };
    var form = q('#larkspur-form'), dateEl = q('#larkspur-date'), flexEl = q('#larkspur-flex'), statusEl = q('#larkspur-date-status');
    var st = { type: '', guests: '', budget: '', tourPref: [] };
    var has = function (list, v) { return list.indexOf(v) >= 0; };
    st.type = has(V.eventTypes, S.type) ? S.type : ''; // nothing chosen for them: a birthday must never arrive labelled as a wedding
    var gl = V.guestOptions.map(function (g) { return g[0]; }), bl = V.budgets.map(function (b) { return b[0]; });
    st.guests = has(gl, S.guests) ? S.guests : '';
    st.budget = has(bl, S.budget) ? S.budget : bl[bl.length - 1];
    st.tourPref = (S.tourPref || []).filter(function (x) { return has(tourOpts, x); });
    q('#larkspur-name').value = S.name || ''; q('#larkspur-partner').value = S.partner || ''; q('#larkspur-email').value = S.email || '';
    q('#larkspur-phone').value = S.phone || ''; q('#larkspur-msg').value = S.msg || '';
    var tomorrow = new Date(RV.today()); tomorrow.setDate(tomorrow.getDate() + 1); dateEl.min = RV.iso(tomorrow);
    /* live site: no date is filled in for the couple. Fresh booked dates from the engine repaint the date line. */
    document.addEventListener('rv-data', function () { if (root.isConnected) paintDate(); });

    function paintChips() {
      qa('.lk-chips[data-group]').forEach(function (g) {
        var k = g.getAttribute('data-group'), multi = g.hasAttribute('data-multi');
        Array.prototype.forEach.call(g.children, function (b) { var v = b.getAttribute('data-val'); b.setAttribute('aria-pressed', String(multi ? has(st[k], v) : st[k] === v)); });
      });
    }
    function setErr(id, msg, input) {
      var e = q('#' + id); e.textContent = msg || ''; e.classList.toggle('lk-on', !!msg);
      if (input) { if (msg) input.setAttribute('aria-invalid', 'true'); else input.removeAttribute('aria-invalid'); }
    }
    var long = { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' };
    function validDate() { var v = dateEl.value; if (!/^\d{4}-\d{2}-\d{2}$/.test(v)) return ''; return RV.parse(v) > RV.today() ? v : ''; }
    function paintDate() {
      var raw = dateEl.value, v = validDate(), h = '';
      if (!raw) h = flexEl.checked ? '<div class="lk-st"><span>No date yet is fine. Your reply will list the open dates.</span></div>' : '<div class="lk-st"><span>Pick a date to see if it is open.</span></div>';
      else if (!v) h = '<div class="lk-st lk-taken"><span class="lk-ico" aria-hidden="true">!</span><span>That date has passed. Please pick a later one.</span></div>';
      else if (RV.isBooked(v)) {
        var near = []; try { near = RV.openNear(v) || []; } catch (e) { }
        h = '<div class="lk-st lk-taken"><span class="lk-ico" aria-hidden="true">!</span><span><b>' + esc(RV.fmt(RV.parse(v), long)) + '</b> is already booked.' + (near.length ? ' The closest open dates:' : '') + '</span></div>' +
          (near.length ? '<div class="lk-chips">' + near.map(function (d) { return '<button type="button" class="lk-chip lk-alt" data-alt="' + RV.iso(d) + '">' + esc(RV.fmt(d, { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })) + '</button>'; }).join('') + '</div>' : '');
      } else {
        var p = RV.priceFor(v);
        h = '<div class="lk-st lk-open"><span class="lk-ico" aria-hidden="true">' + CHECK + '</span><span><b>' + esc(RV.fmt(RV.parse(v), long)) + '</b> is open. ' + esc(p.k) + ' rate, ' + esc(p.peak ? P.peakLabel : P.offLabel) + ': ' + money(p.amt) + '.</span></div>';
      }
      statusEl.innerHTML = h;
    }
    function paintCta() {
      var done = RV.flowState() === 'replied', sb = q('#larkspur-submit');
      qa('[data-lk-cta]').forEach(function (b) { var t = done ? LABEL_DONE : LABEL_NEW; if (b.textContent !== t) b.textContent = t; });
      if (sb) { var t2 = done ? LABEL_DONE : 'Send my inquiry'; if (sb.textContent !== t2) sb.textContent = t2; }
      var note = q('#larkspur-send-note'); if (note) { var t3 = done ? 'Your inquiry is in. Open your reply any time.' : SEND_NOTE; if (note.textContent !== t3) note.textContent = t3; }
    }

    root.addEventListener('click', function (e) {
      var chip = e.target.closest ? e.target.closest('.lk-chip') : null; if (!chip || !root.contains(chip)) return;
      var alt = chip.getAttribute('data-alt');
      if (alt) { dateEl.value = alt; setErr('larkspur-date-err', '', dateEl); paintDate(); return; }
      var g = chip.parentNode, k = g.getAttribute('data-group'), v = chip.getAttribute('data-val'); if (!k) return;
      if (g.hasAttribute('data-multi')) { var i = st[k].indexOf(v); if (i >= 0) st[k].splice(i, 1); else st[k].push(v); } else st[k] = v;
      if (k === 'type') setErr('larkspur-type-err', '');
      paintChips();
    });
    ['input', 'change'].forEach(function (ev) { dateEl.addEventListener(ev, function () { setErr('larkspur-date-err', '', dateEl); paintDate(); }); });
    flexEl.addEventListener('change', function () { setErr('larkspur-date-err', '', dateEl); paintDate(); });
    q('#larkspur-name').addEventListener('input', function () { setErr('larkspur-name-err', '', this); });
    q('#larkspur-email').addEventListener('input', function () { setErr('larkspur-email-err', '', this); });

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (RV.flowState() === 'replied') { RV.openReply(); return; }
      var nameEl = q('#larkspur-name'), emailEl = q('#larkspur-email'), bad = [];
      var name = nameEl.value.trim().replace(/\s+/g, ' '), email = emailEl.value.trim(), date = validDate(), flex = flexEl.checked;
      if (dateEl.value && !date) { setErr('larkspur-date-err', 'Please pick a date in the future.', dateEl); bad.push(dateEl); }
      else if (!date && !flex) { setErr('larkspur-date-err', 'Please pick a date, or tick "We\'re flexible".', dateEl); bad.push(dateEl); }
      else setErr('larkspur-date-err', '', dateEl);
      if (!st.type) { setErr('larkspur-type-err', 'Please pick what you are celebrating. Not listed? Pick the closest one and tell us more below.'); bad.push(q('.lk-chips[data-group="type"] .lk-chip')); } else setErr('larkspur-type-err', '');
      if (name.length < 2) { setErr('larkspur-name-err', 'Please tell us your name.', nameEl); bad.push(nameEl); } else setErr('larkspur-name-err', '', nameEl);
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) { setErr('larkspur-email-err', email ? 'That email does not look right. Please check it.' : 'Please add your email so we can send your reply.', emailEl); bad.push(emailEl); } else setErr('larkspur-email-err', '', emailEl);
      if (bad.length) {
        setErr('larkspur-form-err', bad.length === 1 ? 'One thing to fix above, then you are all set.' : bad.length + ' things to fix above, then you are all set.');
        bad[0].focus({ preventScroll: true }); (bad[0].closest('.lk-field') || bad[0]).scrollIntoView({ behavior: smooth(), block: 'center' });
        return;
      }
      setErr('larkspur-form-err', '');
      var order = function (list) { return tourOpts.filter(function (o) { return has(list, o); }); };
      RV.submit({ type: st.type, date: date, flex: flex, guests: st.guests, name: name, partner: q('#larkspur-partner').value.trim(), email: email, phone: q('#larkspur-phone').value.trim(), budget: st.budget, msg: q('#larkspur-msg').value.trim(), tourPref: order(st.tourPref) });
      paintCta();
    });

    /* gallery: spread the photos over 2 or 3 columns so the columns end level */
    var galEl = q('.lk-gal'), figs = qa('.lk-gal figure'), mq = window.matchMedia ? window.matchMedia('(min-width:768px)') : null, lastCols = 0;
    function layGallery() {
      var cols = mq && mq.matches ? 3 : 2; if (cols === lastCols || !root.contains(galEl)) return; lastCols = cols;
      var hs = V.gallery.map(function (g) { return 1 / g[1] + (cols === 2 ? .34 : .17); }), lift = cols === 3 ? .17 : 0, nI = hs.length, best = null, bestScore = 1e9, total = Math.pow(cols, nI), c, i, k, sums, a, score;
      if (nI > 12) total = 0;
      for (c = 0; c < total; c++) {
        sums = []; for (k = 0; k < cols; k++) sums.push(0); a = []; k = c;
        for (i = 0; i < nI; i++) { a.push(k % cols); sums[k % cols] += hs[i]; k = Math.floor(k / cols); }
        if (a[0] !== 0) continue; if (cols === 3) sums[1] += lift;
        score = Math.max.apply(null, sums) - Math.min.apply(null, sums);
        if (score < bestScore - 1e-9) { bestScore = score; best = a; }
      }
      if (!best) best = hs.map(function (h, j) { return j % cols; });
      galEl.innerHTML = ''; var colEls = [];
      for (k = 0; k < cols; k++) { var d = document.createElement('div'); d.className = 'lk-col'; galEl.appendChild(d); colEls.push(d); }
      figs.forEach(function (f, j) { colEls[best[j]].appendChild(f); });
    }
    layGallery();
    if (mq) { var onMq = function () { layGallery(); }; if (mq.addEventListener) mq.addEventListener('change', onMq); else if (mq.addListener) mq.addListener(onMq); }

    paintChips(); paintDate(); paintCta();
    if (root._lkTimer) clearInterval(root._lkTimer);
    root._lkTimer = setInterval(function () { if (!root.isConnected || !root.contains(form)) { clearInterval(root._lkTimer); return; } paintCta(); }, 700);
  }

  function smooth() { try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'; } catch (e) { return 'auto'; } }

  function start(RV) {
    if (RV.flowState() === 'replied') { RV.openReply(); return; }
    var sec = document.getElementById('larkspur-inquire'), title = document.getElementById('larkspur-form-title');
    if (!sec) { RV.openGuided(); return; }
    sec.scrollIntoView({ behavior: smooth(), block: 'start' });
    /* once the scroll settles, nudge once if late-loading photos moved the page */
    var last = null, still = 0, tries = 0, want = function () { return sec.getBoundingClientRect().top; };
    clearInterval(start._t);
    var stop = function () { clearInterval(start._t); };
    ['wheel', 'touchstart', 'keydown', 'pointerdown'].forEach(function (ev) { window.addEventListener(ev, stop, { once: true, passive: true }); });
    start._t = setInterval(function () {
      var t = want(); tries++;
      if (last !== null && Math.abs(t - last) < 1) still++; else still = 0; last = t;
      if (still >= 3 || tries > 60) { clearInterval(start._t); var pad = parseFloat(getComputedStyle(sec).scrollMarginTop) || 0; if (still >= 3 && Math.abs(t - pad) > 24) sec.scrollIntoView({ behavior: 'auto', block: 'start' }); }
    }, 80);
    if (title) { try { title.focus({ preventScroll: true }); } catch (e) { } }
  }

  RV_VENUES.larkspur = { config: config, css: css, render: render, start: start };
})();
