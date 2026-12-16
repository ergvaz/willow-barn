// The venue's reply engine (Google Apps Script web app link).
window.ENGINE = 'https://script.google.com/macros/s/AKfycbybYLKfqeHfQvoPc2BeXi0biw6tEsNp8YWxwSnUbZFYz3YTNnUYd4G1gpnuX1qxCTR8/exec';
window.VENUE = { name: 'Willow Barn', tagline: 'A restored 1890s barn on 40 acres of willow and meadow', phone: '(555) 010-4477' };
// A real venue runs its own engine in its own Google account. Its emails and private links carry e=<its id>,
// so these same pages talk to that venue's engine instead of the Willow Barn sample (and show no sample name).
(function () {
  var m = (location.search + '&' + location.hash).match(/[?&#]e=([\w-]{20,120})(?:&|$)/);
  if (m) { window.ENGINE = 'https://script.google.com/macros/s/' + m[1] + '/exec'; window.VENUE = { name: '', tagline: '', phone: '' }; window.RV_ENGINE_ID = m[1]; }
})();
// Instagram/Facebook DMs (connect.html): both empty = OFF. Fill in once Staygent's Meta app is approved and the relay is live.
window.RV_META_APP_ID = '';
window.RV_RELAY = '';
