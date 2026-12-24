// PlotFlight order form: validate, POST JSON to the same-origin API, show the result.
(function () {
  var form = document.getElementById('order-form');
  if (!form) return;
  var box = document.getElementById('order-status');
  var btn = document.getElementById('f-submit');
  var api = form.getAttribute('data-api');
  var email = form.getAttribute('data-email');

  // Preselect the package from ?package=
  var q = new URLSearchParams(location.search);
  var pkg = q.get('package');
  var sel = document.getElementById('f-package');
  if (pkg && sel.querySelector('option[value="' + pkg.replace(/[^a-z0-9_-]/gi, '') + '"]')) sel.value = pkg;
  else if (!pkg) sel.value = 'land';

  // Package-dependent parts: kit (single orders only), free preview copy, live total.
  var kit = document.getElementById('f-kit');
  var kitRow = document.getElementById('f-kit-row');
  var total = document.getElementById('f-total');
  var prevNote = document.getElementById('f-preview-note');
  var payNote = document.getElementById('f-paynote');
  var sym = total.getAttribute('data-symbol') || '$';
  var kitFor = (kit.getAttribute('data-for') || '').split(' ');
  function fmt(n) { return sym + (Math.round(n) === n ? String(n) : n.toFixed(2)); }
  function isPreview() { return sel.value === 'preview'; }
  function btnText() { return isPreview() ? 'Send my free preview' : 'Send my order'; }
  function update() {
    var opt = sel.options[sel.selectedIndex];
    var kitOk = kitFor.indexOf(sel.value) !== -1;
    kitRow.hidden = !kitOk; kit.disabled = !kitOk;
    if (!kitOk) kit.checked = false;
    prevNote.hidden = !isPreview();
    payNote.textContent = isPreview() ? 'Free: nothing to pay, now or later.' : 'Nothing is charged now: you only pay once we confirm we can make it.';
    if (!btn.disabled) btn.textContent = btnText();
    var price = opt.getAttribute('data-price');
    total.textContent = '';
    if (isPreview()) { total.textContent = 'Free · no payment'; return; }
    if (price === '' || price === null) { total.textContent = 'Custom price: we reply with a quote'; return; }
    var sum = Number(price) + (kit.checked ? Number(kit.getAttribute('data-price')) : 0);
    var unit = opt.getAttribute('data-unit');
    total.appendChild(document.createTextNode('Total after our check: '));
    var b = document.createElement('b'); b.textContent = fmt(sum) + (unit ? ' per ' + unit : ''); total.appendChild(b);
  }
  sel.addEventListener('change', update);
  kit.addEventListener('change', update);
  update();

  function show(kind, title, text, withMail) {
    box.hidden = false;
    box.className = 'status ' + kind;
    box.textContent = '';
    var h = document.createElement('h3'); h.textContent = title; box.appendChild(h);
    var p = document.createElement('p'); p.textContent = text; box.appendChild(p);
    if (withMail) {
      var m = document.createElement('p'); m.style.marginTop = '8px';
      m.appendChild(document.createTextNode('Email: '));
      var s = document.createElement('span'); s.className = 'mail'; s.textContent = email; m.appendChild(s);
      box.appendChild(m);
    }
    box.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  function val(name) { var el = form.elements[name]; return el ? String(el.value || '').trim() : ''; }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var bad = [];
    form.querySelectorAll('.err-field').forEach(function (el) { el.classList.remove('err-field'); });
    ['name', 'email', 'role', 'country', 'address', 'package'].forEach(function (n) { if (!val(n)) bad.push(form.elements[n]); });
    if (val('email') && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val('email'))) bad.push(form.elements.email);
    var listing = val('listingUrl');
    if (listing && !/^https?:\/\/\S+$/i.test(listing)) bad.push(form.elements.listingUrl);
    var consent = form.elements.consent.checked;
    if (bad.length || !consent) {
      bad.forEach(function (el) { el.classList.add('err-field'); });
      show('err', 'Almost there', bad.length ? 'Please fill in the highlighted fields.' : 'Please tick the box so we may email you about this order.', false);
      (bad[0] || form.elements.consent).focus();
      return;
    }
    if (val('website')) { show('ok', 'Thank you', 'We received your order.', false); return; } // honeypot

    var payload = {
      name: val('name'), email: val('email'), role: val('role'), country: val('country'),
      address: val('address'), county: val('county'), listingUrl: listing || null,
      package: val('package'), kit: !kit.disabled && kit.checked, notes: val('notes'), consent: true,
      page: location.pathname + location.search, referrer: document.referrer || null,
      lang: navigator.language || null,
    };
    btn.disabled = true; btn.textContent = 'Sending…';
    fetch(api, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify(payload) })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { return { ok: r.ok, j: j }; }); })
      .then(function (res) {
        if (!res.ok || !res.j || res.j.ok !== true) { var e = new Error('failed'); e.user = res.j && typeof res.j.error === 'string' ? res.j.error : ''; throw e; }
        form.hidden = true;
        if (res.j.payUrl && /^https:\/\//.test(res.j.payUrl)) {
          show('ok', 'Order received', 'Taking you to secure payment…', false);
          setTimeout(function () { location.href = res.j.payUrl; }, 1200);
        } else if (payload.package === 'preview') {
          show('ok', 'Request received', 'Your free still arrives by email within 24 hours.', false);
        } else {
          show('ok', 'Order received' + (res.j.id ? ' · #' + String(res.j.id).slice(0, 12) : ''),
            'We check your parcel and email you within a few hours; you only pay once we confirm we can make it.', false);
        }
      })
      .catch(function (err) {
        btn.disabled = false; btn.textContent = btnText();
        if (err && err.user) { show('err', 'Please check your order', err.user, false); return; }
        show('err', 'Your order did not go through', 'Sorry, something went wrong on our side. Your details are still in the form, so you can try again, or email us the address and package and we will take it from there.', true);
      });
  });
})();
