/* Willow Barn: venue module for the Reply Vow demo. Settings, site look and site markup for this one venue. */
window.RV_VENUES = window.RV_VENUES || {};
RV_VENUES.willow = {
 config: {
 key:'willow',
 name:'Willow Barn',initials:'WB',owner:'Hannah',
 email:'hello@willowbarn.example',phone:'(555) 010-4477',address:'4120 Old Mill Road, Cedar Hollow',instagram:'@willowbarnweddings',
 brand:{primary:['#2f5d46','#86c4a1'],accent:['#d9a441','#e7b95a'],
  vars:{bg:['#ffffff','#0f1712'],ink:['#18231d','#edf2ee'],mut:['#5a6a60','#a6b5ab'],gd:['#1f3f2f','#0a120e'],gl:['#eef4f0','#17251d'],bl:['#fbeae5','#33231f'],b:['#f2cfc6','#c98d80'],ln:['#e1e7e3','#26352c'],card:['#ffffff','#141f19'],on:['#ffffff','#0b1410']}},
 booking:{style:'slots',schedLink:'',bookLink:''},
 voice:{persona:'person',assistantName:'Wren'},
 approve:'none',
 mail:{design:'barn',colors:{main:'#2f5d46',accent:'#d9a441',paper:'#fbf8f1',soft:'#eef4f0',ink:'#18231d'}},
 fonts:{href:'https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@500;600;700&family=Hanken+Grotesk:wght@400;500;600;700;800&display=swap',display:'"Cormorant Garamond", Georgia, serif',body:'"Hanken Grotesk", system-ui, sans-serif'},
 picker:{blurb:'Restored barn on 40 acres. Tours book in one tap.',form:'Guided questions, one at a time',swatch:['#2f5d46','#d9a441']},
 photos:{hero:'assets/img/hero.webp',heroAlt:"The venue's open-sided barn glowing at dusk with guests inside",flow:'assets/img/flow.webp',cta:'assets/img/space-pavilion.webp'},
 tagline:'A restored 1890s barn on 40 acres of willow and meadow. Ceremony to last dance, all in one place.',
 facts:[['180','guests seated'],['40 acres','of willow and meadow'],['12 hours','of venue time'],['2 suites','for getting ready']],
 capacity:180,mainRoom:'the Hayloft',overflowText:'we add a lawn tent beside the Hayloft, which seats up to 250 comfortably',overflowShort:'We add a lawn tent that seats 250.',
 spacesTitle:'Three spaces, one day',spacesLede:'Say your vows under the willows, toast in the pavilion, and dance in the hayloft until 11.',
 spaces:[{name:'Willow Meadow',img:'assets/img/space-meadow.webp',cap:'Seats 220',text:'Your ceremony under 100-year-old willows, with the meadow behind you.',best:'Best for ceremonies and golden-hour photos',alt:'Ceremony chairs set under a huge old tree'},
  {name:'The Hayloft',img:'assets/img/space-hayloft.webp',cap:'Seats 180',text:'Hand-hewn beams, bistro lights and a 30-foot dance floor.',best:'Best for dinner and dancing',alt:'Barn reception with round tables and string lights'},
  {name:'Willow Pavilion',img:'assets/img/space-pavilion.webp',cap:'Holds 200',text:'Covered and open to the meadow. Cocktail hour, and the rain plan.',best:'Best for cocktail hour and rainy days',alt:'Outdoor reception under string lights at dusk'}],
 gallery:[['assets/img/g-altar.webp',1.5,'Ceremony altar inside the barn'],['assets/img/g-couple.webp',.667,'First dance under the lights'],['assets/img/g-lawn.webp',1.5,'Long-table dinner on the lawn'],['assets/img/g-headtable.webp',.75,'Head table in the Hayloft'],['assets/img/g-barn.webp',1.5,'The barn on a summer morning'],['assets/img/g-table.webp',.667,'Place settings in the pavilion'],['assets/img/g-glasses.webp',1.73,'Toasts in the Hayloft']],
 pricing:{peakMonths:[4,5,6,7,8,9],peakLabel:'May to Oct',offLabel:'Nov to Apr',depositPct:30,balanceDays:60,
  rows:[{name:'Saturday',days:[6],peak:8500,off:6500},{name:'Friday',days:[5],peak:5500,off:4500},{name:'Sunday',days:[0],peak:5500,off:4500},{name:'Monday to Thursday',days:[1,2,3,4],peak:3500,off:3000}],
  includes:['Tables, chairs and linens','Bistro string lights','Bridal and groom suites','Day-of coordinator','Rain plan under the pavilion','Any licensed caterer'],
  includesShort:'tables, chairs, lights, both suites and a day-of coordinator'},
 tourWord:'tour',tourTitle:'Tour the barn',tourTimes:[[4,16],[6,10],[6,13],[0,12]],tourWhen:'Thursday evenings and weekends',tourLength:'about 45 minutes',
 tourHours:'Thursdays 4 to 7 PM<br>Saturdays and Sundays 10 AM to 2 PM',directions:'Park by the red gate.',meetSpot:'Hannah will meet you at the barn doors.',
 planQuestion:'will the ceremony be here too, or just the reception?',
 guestOptions:[['Under 75',60],['75 to 125',100],['125 to 180',150],['More than 180',200]],
 budgets:[['Under $5k',0,5000],['$5k to $8k',5000,8000],['$8k to $12k',8000,12000],['Not sure yet']],
 eventTypes:['Wedding','Elopement or micro wedding','Rehearsal dinner','Birthday, quinceañera or other party','Company or corporate event'],
 answers:[[/willow/i,'The willows are our favorite part too.','start'],
  [/rain/i,'If it rains, the ceremony moves under the covered willow pavilion and the barn doors open right onto it, so nobody gets wet and the photos still feel like the meadow.'],
  [/cater|food/i,"Any licensed caterer is welcome, with no minimum, and I'll send you our list of five favorites."],
  [/dog|pup/i,'Well-behaved dogs are welcome at the ceremony. Just have a friend on leash duty.'],
  [/park/i,'There is free parking for 120 cars, plus a shuttle from the Cedar Hollow Inn.']],
 followups:['Did you get a chance to look at tour times? Happy to hold one for you this weekend.','Here is the meadow at sunset last week. Your date is still open, and tours are Thursday evening and the weekend.','Quick one: are you still looking for a venue for your date? Even a "not yet" helps me plan.','Should I keep your date in mind? Just reply and I will hold a tour for you. Otherwise this is my last note.'],
 thankYou:"Thank you for celebrating with us. Watching your day come together under the willows was a joy, and we hope you are still smiling.",
 faq:[['Do you have a rain plan?','The ceremony moves under the covered willow pavilion, and the barn doors open right onto it.'],['Can we bring our own caterer?','Yes. Any licensed and insured caterer is welcome, and there is no catering minimum. We share a list of five we love.'],['How do we hold our date?','A signed agreement and a 30% deposit hold your date. The rest is due 60 days before.'],['Is there a noise curfew?','Amplified music runs until 10:30 PM, with the last dance at 11.'],['Where do guests stay?','The Cedar Hollow Inn is 12 minutes away, and our shuttle loops between it and the barn all night.'],['Is there parking?','Free parking for 120 cars on site.'],['Can we visit first?','Please do. Tours run Thursdays and weekends, and you can book one right from your reply.']],
 reviews:[['We asked about our date at 11 at night and had prices and tour times before we went to bed. That sold us.','Priya, married September 2026'],['The ceremony under the willows was even prettier in person. We toured on a Saturday and booked that week.','Ana, married June 2026'],['Rain moved us to the pavilion and nobody minded. The barn doors open right onto it.','Kayla, married October 2026']],
 lostReasons:['Date taken','Over budget','Chose another venue','Guest count too big','Other'],
 sources:['Website','Website','Website','Instagram','The Knot','WeddingWire','Google'],
 sampleCouple:{type:'Wedding',guests:'125 to 180',name:'Maya Torres',partner:'Jordan',email:'maya.t@example.com',phone:'(555) 014-2290',budget:'$5k to $8k',msg:'We love the willow trees! Hoping for an outdoor ceremony. Is there a rain plan?'}
 },
 css: `@ROOT{--bg:light-dark(#ffffff,#0f1712);--ink:light-dark(#18231d,#edf2ee);--mut:light-dark(#5a6a60,#a6b5ab);--g:light-dark(#2f5d46,#86c4a1);--gd:light-dark(#1f3f2f,#0a120e);--gl:light-dark(#eef4f0,#17251d);--bl:light-dark(#fbeae5,#33231f);--b:light-dark(#f2cfc6,#c98d80);--au:light-dark(#d9a441,#e7b95a);--ln:light-dark(#e1e7e3,#26352c);--card:light-dark(#ffffff,#141f19);--on:light-dark(#ffffff,#0b1410);background:var(--bg);color:var(--ink);font:16px/1.55 "Hanken Grotesk",system-ui,sans-serif}
.site-willow *{min-width:0}
.site-willow img{max-width:100%;display:block}
.site-willow h1,.site-willow h2,.site-willow h3{line-height:1.05;letter-spacing:-.02em;text-wrap:balance;margin:0}
.site-willow .serif{font-family:"Cormorant Garamond",Georgia,serif;font-weight:600}
.site-willow a{color:var(--g)}
.site-willow button{font:inherit;font-size:16px;color:inherit;cursor:pointer}
.site-willow .wrap{max-width:1240px;margin:0 auto}
.site-willow .band{padding-block:clamp(40px,6vw,88px);padding-left:max(5vw,16px);padding-right:max(5vw,16px)}
.site-willow .btn{background:var(--g);color:var(--on);border:0;border-radius:999px;padding:12px 22px;font-weight:700;min-height:48px;display:inline-flex;align-items:center;justify-content:center;gap:8px;text-decoration:none;transition:transform .15s;white-space:nowrap}
.site-willow .btn:active{transform:scale(.97)}
.site-willow .btn.sm{min-height:44px;padding:8px 14px;font-size:15px}
.site-willow .btn.light{background:#fff;color:#1f3f2f}
.site-willow .btn.outline-light{background:transparent;color:#fff;border:1.5px solid #ffffffcc}
.site-willow :focus-visible{outline:3px solid var(--au);outline-offset:2px}
.site-willow .row{display:flex;gap:10px;flex-wrap:wrap;align-items:center}
.site-willow .small{font-size:14px;color:var(--mut)}
.site-willow .stars{color:var(--au);letter-spacing:1px}
.site-willow .nav{display:flex;justify-content:space-between;align-items:center;gap:12px;padding:12px max(5vw,16px);position:sticky;top:var(--bar);z-index:20;background:var(--bg);transition:box-shadow .25s}
.site-willow .nav.sc{box-shadow:0 2px 14px #0000001f}
.site-willow .logo{font-size:30px;color:var(--g);display:flex;align-items:center;gap:8px;text-decoration:none;white-space:nowrap}
.site-willow .nav nav{display:flex;gap:22px;align-items:center;font-weight:600}
.site-willow .nav nav a{text-decoration:none;color:var(--ink);display:inline-flex;align-items:center;justify-content:center;min-height:44px;min-width:44px}
.site-willow .hero{position:relative;height:clamp(500px,80vh,780px);overflow:hidden;background:#24302a}
.site-willow .hero>img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:50% 62%}
.site-willow .hero::after{content:"";position:absolute;inset:0;background:linear-gradient(90deg,#0b160fd9 0%,#0b160f8c 40%,#0b160f00 72%),linear-gradient(0deg,#0b160fa6 0%,#0b160f00 45%)}
.site-willow .hero .txt{position:absolute;z-index:1;left:max(5vw,16px);bottom:clamp(36px,9vh,96px);max-width:min(620px,62%);color:#fff}
.site-willow .hero h1{font-family:"Cormorant Garamond",Georgia,serif;font-weight:600;font-size:clamp(56px,7vw,100px);letter-spacing:-.03em}
.site-willow .hero p{font-size:19px;color:#e6eee8;margin:12px 0 24px;max-width:28em}
.site-willow .under{display:none;background:var(--gd);color:#fff;padding:24px 16px 28px}
.site-willow .under h1{font-family:"Cormorant Garamond",Georgia,serif;font-size:48px;font-weight:600}
.site-willow .under p{margin:8px 0 18px;color:#dce9e1}
.site-willow .strip{background:var(--g);color:#fff}
.site-willow .facts{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:16px;padding-block:22px}
.site-willow .facts b{display:block;font-family:"Cormorant Garamond",Georgia,serif;font-size:36px;line-height:1}
.site-willow .facts span{font-size:15px;opacity:.88}
.site-willow .sec h2{font-size:clamp(38px,4.6vw,56px);font-family:"Cormorant Garamond",Georgia,serif;font-weight:600;color:var(--g);margin-bottom:12px}
.site-willow .lede{font-size:18px;max-width:36em;color:var(--mut);margin:0 0 28px}
.site-willow .spaces{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:20px}
.site-willow .space{border-radius:20px;overflow:hidden;background:var(--gl)}
.site-willow .space .pic{position:relative;aspect-ratio:4/3;overflow:hidden;background:#cfd8d2}
.site-willow .space .pic img{width:100%;height:100%;object-fit:cover;transition:transform .6s cubic-bezier(.3,.7,.2,1)}
@media(hover:hover){.site-willow .space:hover .pic img{transform:scale(1.05)}
}
.site-willow .cap{position:absolute;left:12px;top:12px;background:#fffffff2;color:#1f3f2f;border-radius:999px;padding:4px 12px;font-weight:700;font-size:14px}
.site-willow .space .body{padding:16px 18px 20px}
.site-willow .space h3{font-size:30px;font-family:"Cormorant Garamond",Georgia,serif}
.site-willow .space p{margin:6px 0 0;color:var(--mut)}
.site-willow .space .best{margin-top:10px;font-size:14px;font-weight:700;color:var(--g)}
.site-willow .galw{position:relative}
.site-willow .gal{display:flex;gap:12px;overflow-x:auto;scroll-snap-type:x mandatory;scroll-padding-inline:max(5vw,16px);padding:0 max(5vw,16px) 10px;scrollbar-width:none}
.site-willow .gal::-webkit-scrollbar{display:none}
.site-willow .gal figure{flex:none;margin:0;height:clamp(280px,38vw,440px);border-radius:16px;overflow:hidden;position:relative;scroll-snap-align:start;background:#cfd8d2}
.site-willow .gal img{height:100%;width:100%;object-fit:cover}
.site-willow .gal figcaption{position:absolute;left:0;right:0;bottom:0;padding:28px 14px 12px;color:#fff;font-size:14px;font-weight:600;background:linear-gradient(0deg,#000a,#0000)}
.site-willow .galbtns{display:flex;gap:8px;justify-content:flex-end;padding:0 max(5vw,16px);margin-top:-6px}
.site-willow .round{width:44px;height:44px;border-radius:50%;border:1.5px solid var(--g);background:var(--bg);color:var(--g);font-size:20px;display:grid;place-items:center}
.site-willow .steps{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:20px;margin-bottom:28px}
.site-willow .step{background:var(--card);border:1px solid var(--ln);border-radius:18px;padding:20px}
.site-willow .step .si{width:48px;height:48px;border-radius:14px;background:var(--gl);color:var(--g);display:grid;place-items:center;margin-bottom:12px}
.site-willow .step .si svg{width:24px;height:24px}
.site-willow .step small{display:block;font-weight:700;color:var(--mut);font-size:14px}
.site-willow .step h3{font-size:24px;margin:2px 0 6px}
.site-willow .step p{margin:0;color:var(--mut)}
.site-willow .two{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:clamp(24px,5vw,64px);align-items:start}
.site-willow .blush{background:var(--bl)}
.site-willow .soft{background:var(--gl)}
.site-willow .price{width:100%;border-collapse:collapse;background:var(--card);border-radius:16px;overflow:hidden}
.site-willow .price td,.site-willow .price th{padding:14px 16px;border-bottom:1px solid var(--ln);text-align:left}
.site-willow .price th{font-size:14px;color:var(--mut);font-weight:600}
.site-willow .price td:not(:first-child),.site-willow .price th:not(:first-child){text-align:right;white-space:nowrap;font-variant-numeric:tabular-nums}
.site-willow .price tr:last-child td{border-bottom:0}
.site-willow .incl{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px 16px;padding:0;list-style:none}
.site-willow .incl li::before{content:"✓ ";color:var(--g);font-weight:800}
.site-willow .revs{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:18px}
.site-willow .rev{background:var(--card);border-radius:18px;padding:22px;border:1px solid var(--ln);display:flex;flex-direction:column;gap:12px}
.site-willow .rev q{font-family:"Cormorant Garamond",Georgia,serif;font-size:24px;line-height:1.25;quotes:"“" "”"}
.site-willow .rev span{font-size:14px;color:var(--mut);margin-top:auto}
.site-willow details{border-bottom:1px solid var(--ln);padding:5px 0}
.site-willow summary{font-weight:700;cursor:pointer;min-height:44px;padding:9px 0;font-size:17px}
.site-willow details p{margin:0 0 10px;color:var(--mut)}
.site-willow .cta{position:relative;color:#fff;text-align:center;overflow:hidden;background:#13261c}
.site-willow .cta>img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;opacity:.35}
.site-willow .cta .wrap{position:relative}
.site-willow .cta h2{color:#fff;font-family:"Cormorant Garamond",Georgia,serif;font-size:clamp(40px,5vw,64px);font-weight:600}
.site-willow .cta p{color:#dce9e1;margin:10px auto 24px;max-width:30em}
.site-willow footer{background:#13261c;color:#b9d3c3;font-size:15px}
.site-willow footer .cols{display:grid;grid-template-columns:2fr 1fr 1fr;gap:24px}
.site-willow footer b{color:#fff;display:block;margin-bottom:6px}
.site-willow footer a{color:#dce9e1}
.site-willow footer .by{border-top:1px solid #ffffff22;margin-top:24px;padding-top:16px;font-size:14px;color:#8fae9b;display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap}
@media(max-width:1000px){.site-willow .revs{grid-template-columns:minmax(0,1fr)}
.site-willow .steps{grid-template-columns:minmax(0,1fr)}
}
@media(max-width:820px){.site-willow .spaces{grid-template-columns:minmax(0,1fr)}
.site-willow .two{grid-template-columns:minmax(0,1fr)}
.site-willow .facts{grid-template-columns:repeat(2,minmax(0,1fr))}
.site-willow .nav nav a{display:none}
.site-willow .hero .txt{display:none}
.site-willow .hero::after{display:none}
.site-willow .hero{height:min(66vw,440px);min-height:240px}
.site-willow .under{display:block}
.site-willow footer .cols{grid-template-columns:minmax(0,1fr)}

}
@media(max-width:640px){.site-willow .incl{grid-template-columns:minmax(0,1fr)}
}
@media(prefers-reduced-motion:reduce){.site-willow *{transition:none!important;animation:none!important}
}

`,
 render(root, RV){
  const V=RV.V,P=V.pricing,esc=RV.esc,money=RV.money;
  const ICON={cal:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4M9 15l2 2 4-4"/></svg>',pin:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11z"/><circle cx="12" cy="10" r="2.5"/></svg>',heart:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20.8 5.6a5 5 0 0 0-7.1 0L12 7.3l-1.7-1.7a5 5 0 0 0-7.1 7.1L12 21.5l8.8-8.8a5 5 0 0 0 0-7.1z"/></svg>'};
  const cta='<div class="row"><button class="btn light" data-start>Check your date</button><a class="btn outline-light" href="#willow-spaces" data-scroll>See the spaces</a></div>';
  root.innerHTML=`<div class="nav" id="willow-nav"><a class="logo serif" href="#site">${esc(V.name)}</a><nav><a href="#willow-spaces" data-scroll>Spaces</a><a href="#willow-gallery" data-scroll>Gallery</a><a href="#willow-pricing" data-scroll>Pricing</a><a href="#willow-faq" data-scroll>FAQ</a><button class="btn sm" data-start data-short>Check your date</button></nav></div>
 <div class="hero"><img src="${V.photos.hero}" alt="${esc(V.photos.heroAlt)}" fetchpriority="high"><div class="txt"><h1>${esc(V.name)}</h1><p>${esc(V.tagline)}</p>${cta}</div></div>
 <div class="under"><h1>${esc(V.name)}</h1><p>${esc(V.tagline)}</p>${cta}</div>
 <div class="strip" style="padding-inline:max(5vw,16px)"><div class="wrap facts">${V.facts.map(([b,s])=>`<div><b>${esc(b)}</b><span>${esc(s)}</span></div>`).join('')}</div></div>
 <div class="band sec" id="willow-spaces"><div class="wrap"><h2>${esc(V.spacesTitle)}</h2><p class="lede">${esc(V.spacesLede)}</p><div class="spaces">${V.spaces.map(s=>`<div class="space"><div class="pic"><img src="${s.img}" alt="${esc(s.alt)}" loading="lazy"><span class="cap">${esc(s.cap)}</span></div><div class="body"><h3>${esc(s.name)}</h3><p>${esc(s.text)}</p><div class="best">${esc(s.best)}</div></div></div>`).join('')}</div></div></div>
 <div class="sec" id="willow-gallery" style="padding-block:0 clamp(40px,6vw,88px)"><div class="wrap" style="padding-inline:max(5vw,16px)"><h2>A day at ${esc(V.name)}</h2><p class="lede">Real weddings, start to finish.</p></div>
  <div class="galw"><div class="gal" id="willow-gal" tabindex="0" aria-label="Photo gallery">${V.gallery.map(([f,ar,c])=>`<figure style="aspect-ratio:${ar}"><img src="${f}" alt="${esc(c)}" loading="lazy"><figcaption>${esc(c)}</figcaption></figure>`).join('')}</div>
  <div class="galbtns"><button class="round" id="willow-gprev" aria-label="Previous photos">←</button><button class="round" id="willow-gnext" aria-label="Next photos">→</button></div></div></div>
 <div class="band sec soft" id="willow-how"><div class="wrap"><h2>From first look to booked</h2><p class="lede">No forms that vanish into an inbox. You get a real answer in about a minute, any hour.</p><div class="steps">
  <div class="step"><div class="si">${ICON.cal}</div><small>Step 1</small><h3>Check your date</h3><p>A few quick questions. Your reply, with real availability and prices, lands in about a minute.</p></div>
  <div class="step"><div class="si">${ICON.pin}</div><small>Step 2</small><h3>${esc(V.tourTitle)}</h3><p>Pick a ${esc(V.tourWord)} time right from your reply. ${esc(V.tourWhen[0].toUpperCase()+V.tourWhen.slice(1))}, ${esc(V.tourLength)}.</p></div>
  <div class="step"><div class="si">${ICON.heart}</div><small>Step 3</small><h3>Make it yours</h3><p>A ${P.depositPct}% deposit holds your date. That's it.</p></div></div><button class="btn" data-start>Check your date</button></div></div>
 <div class="band sec blush" id="willow-pricing"><div class="wrap two"><div><h2>Honest pricing</h2><p class="lede" style="margin-bottom:16px">Every date includes the whole property and the things couples usually pay extra for.</p><ul class="incl">${P.includes.map(x=>`<li>${esc(x)}</li>`).join('')}</ul></div>
  <div><table class="price"><thead><tr><th>Day</th><th>${esc(P.peakLabel)}</th><th>${esc(P.offLabel)}</th></tr></thead><tbody>${P.rows.map(r=>`<tr><td>${esc(r.name)}</td><td>${money(r.peak)}</td><td>${money(r.off)}</td></tr>`).join('')}</tbody></table><p class="small" style="margin:12px 4px 0">A ${P.depositPct}% deposit holds your date. The rest is due ${P.balanceDays} days out.</p></div></div></div>
 <div class="band sec" id="willow-reviews"><div class="wrap"><h2>What couples say</h2><p class="small" style="margin:-4px 0 20px">Sample reviews for this demo.</p><div class="revs">${V.reviews.map(([q,w])=>`<div class="rev"><span class="stars">★★★★★</span><q>${esc(q)}</q><span>${esc(w)}</span></div>`).join('')}</div></div></div>
 <div class="band sec soft" id="willow-faq"><div class="wrap two"><div><h2>Questions couples ask</h2><p class="lede">Still wondering about something? Check your date and ask us anything on the last step.</p></div><div>${V.faq.map(([q,a])=>`<details><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join('')}</div></div></div>
 <div class="band cta"><img src="${V.photos.cta}" alt="" loading="lazy"><div class="wrap"><h2>Is your date still open?</h2><p>A few quick questions. You'll get a personal reply with availability and ${esc(V.tourWord)} times in about a minute, any hour.</p><button class="btn light" data-start>Check your date</button></div></div>
 <footer class="band" style="padding-block:36px 24px"><div class="wrap"><div class="cols"><div><span class="serif" style="font-size:30px;color:#fff">${esc(V.name)}</span><br>${esc(V.address)}<br>${esc(V.phone)} · ${esc(V.email)}</div><div><b>Tours</b>${V.tourHours}</div><div><b>Follow along</b>Instagram ${esc(V.instagram)}<br><a href="#site" data-start style="display:inline-block;padding:12px 0">Check your date</a></div></div>
  <div class="by"><span>Sample venue made up for this demo.</span><span>Website and instant replies by Reply Vow</span></div></div></footer>`;
  const q=s=>root.querySelector(s);
  const galMove=dir=>{const g=q('#willow-gal'),figs=[...g.children],x=g.scrollLeft,pad=parseFloat(getComputedStyle(g).paddingLeft);let t;if(dir>0)t=figs.find(f=>f.offsetLeft-pad>x+8);else t=[...figs].reverse().find(f=>f.offsetLeft-pad<x-8);t=t||figs[dir>0?figs.length-1:0];g.scrollTo({left:t.offsetLeft-pad,behavior:'smooth'})};
  q('#willow-gprev').addEventListener('click',()=>galMove(-1));q('#willow-gnext').addEventListener('click',()=>galMove(1));
  q('#willow-gal').addEventListener('keydown',e=>{if(e.key==='ArrowRight'){e.preventDefault();galMove(1)}if(e.key==='ArrowLeft'){e.preventDefault();galMove(-1)}});
  addEventListener('scroll',()=>{const n=q('#willow-nav');if(n)n.classList.toggle('sc',scrollY>40)},{passive:true});
  /* button wording follows where the couple is: new, half-done, or already answered */
  const labels=()=>{const st=RV.flowState();root.querySelectorAll('button[data-start]').forEach(b=>{const short=b.hasAttribute('data-short');b.textContent=st==='replied'?'See your reply':st==='draft'?(short?'Continue':'Finish checking your date'):'Check your date'})};
  labels();document.addEventListener('rv-flow',labels);
 }
};
