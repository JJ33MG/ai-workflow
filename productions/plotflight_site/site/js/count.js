// PlotFlight: counts what happens on the site (opened, 10 seconds, film started, order page, form started), with the
// label of the ad or link when the address carries one. No cookie, nothing stored in the browser, no visitor id.
(function () {
  if (location.hostname !== 'plotflight.com' || !navigator.sendBeacon) return;
  var q = new URLSearchParams(location.search), source = {}, done = {};
  ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term'].forEach(function (k) { if (q.get(k)) source[k] = q.get(k).slice(0, 200); });
  function count(step) {
    if (done[step]) return;
    done[step] = true;
    var body = { step: step };
    if (Object.keys(source).length) body.source = source;
    navigator.sendBeacon('/api/plotflight/visit', JSON.stringify(body));
  }
  var arrived = document.referrer.indexOf(location.origin + '/') !== 0;
  if (arrived) count('visit');
  if (/^\/(order|nl\/bestellen)\/?$/.test(location.pathname)) count('order_open');
  if (arrived) {
    var seen = 0;
    var timer = setInterval(function () {
      if (document.visibilityState !== 'visible') return;
      if (++seen >= 10) { clearInterval(timer); count('stay_10s'); }
    }, 1000);
  }
  document.addEventListener('play', function (e) { if (e.target && e.target.tagName === 'VIDEO' && !e.target.autoplay) count('play'); }, true);
  document.addEventListener('input', function (e) { if (e.target && e.target.form && /^(order|still)-form$/.test(e.target.form.id)) count('form_start'); }, true);
})();
