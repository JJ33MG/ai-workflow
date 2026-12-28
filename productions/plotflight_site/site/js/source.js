// PlotFlight: when a page is opened from an ad or link with utm labels, carry those labels along on the links to our own
// pages, so the order form can say which ad an order came from. Nothing is stored in the browser: the labels only live
// in the page address. External links, files, anchors on the page and email links are left alone.
(function () {
  var q = new URLSearchParams(location.search);
  var keys = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term'].filter(function (k) { return q.get(k); });
  if (!keys.length) return;
  document.querySelectorAll('a[href]').forEach(function (a) {
    var href = a.getAttribute('href');
    if (!href || href.charAt(0) === '#') return;
    var u;
    try { u = new URL(href, location.href); } catch (e) { return; }
    if (u.origin !== location.origin || /\.[a-z0-9]{2,5}$/i.test(u.pathname)) return;
    keys.forEach(function (k) { if (!u.searchParams.has(k)) u.searchParams.set(k, q.get(k).slice(0, 200)); });
    a.setAttribute('href', u.pathname + u.search + u.hash);
  });
})();
