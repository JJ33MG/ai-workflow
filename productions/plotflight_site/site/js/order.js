// PlotFlight order form: validate, POST JSON to the same-origin API, show the result.
(function () {
  var form = document.getElementById('order-form');
  if (!form) return;
  var box = document.getElementById('order-status');
  var btn = document.getElementById('f-submit');
  var api = form.getAttribute('data-api');
  var email = form.getAttribute('data-email');

  // Every text the visitor sees, in the language of the form (the Dutch form on /nl/bestellen carries data-lang="nl").
  var nl = form.getAttribute('data-lang') === 'nl';
  var T = nl ? {
    btnPreview: 'Vraag mijn gratis beeld', btnCustom: 'Verstuur mijn aanvraag', btnOrder: 'Verstuur mijn bestelling', sending: 'Bezig met versturen…',
    notePreview: 'Gratis: u hoeft niets te betalen, nu niet en later niet.', noteOrder: 'Er wordt nu niets aangerekend: u betaalt pas nadat we bevestigd hebben dat we de video kunnen maken.',
    free: 'Gratis · geen betaling', quote: 'Prijs op maat: we mailen u een voorstel', total: 'Totaal na onze controle: ', per: ' per ', mail: 'E-mail: ',
    almost: 'Bijna klaar', fields: 'Vul de gemarkeerde velden in.', consent: 'Vink het vakje aan, zodat we u over deze aanvraag mogen mailen.',
    thanks: 'Bedankt', gotIt: 'We hebben uw bestelling ontvangen.', order: 'Bestelling ontvangen', request: 'Aanvraag ontvangen', paying: 'U gaat nu naar de beveiligde betaalpagina…', next: 'Bedankt. Dit gebeurt er nu:',
    confirm: function (m) { return 'We sturen een bevestiging naar ' + m + ' (niets gekregen na enkele minuten? Kijk ook in uw spam).'; },
    preview: ['We kijken de openbare kaartgegevens van uw perceel na.', 'Binnen 24 uur krijgt u een filmpje van 6 seconden en één beeld van uw perceel, met watermerk, per mail. Het is gratis: u hoeft niets te betalen.'],
    custom: ['Binnen enkele uren mailen we u een prijs voor uw percelen. Er wordt nu niets aangerekend.'],
    steps: ['Binnen enkele uren kijken we de openbare kaartgegevens van uw perceel na.', 'Kunnen we de video maken, dan mailen we u een betaallink. Voordien wordt niets aangerekend.', 'Binnen 24 uur na uw betaling krijgt u de video en de feitenfiche per mail.'],
    stepsMany: ['Binnen enkele uren kijken we uw bestelling na.', 'Daarna mailen we u een betaallink. Voordien wordt niets aangerekend.', 'Na uw betaling stuurt u ons de adressen. Elke video komt met haar feitenfiche binnen 24 uur nadat we het adres kregen.'],
    check: 'Kijk uw bestelling even na', failed: 'Uw bestelling is niet verstuurd',
    sorry: 'Sorry, er ging iets mis aan onze kant. Uw gegevens staan nog in het formulier, dus u kunt het opnieuw proberen. Of mail ons het adres en het pakket, dan doen wij de rest.',
  } : {
    btnPreview: 'Send my free preview', btnCustom: 'Send my request', btnOrder: 'Send my order', sending: 'Sending…',
    notePreview: 'Free: nothing to pay, now or later.', noteOrder: 'Nothing is charged now: you only pay once we confirm we can make it.',
    free: 'Free · no payment', quote: 'Custom price: we reply with a quote', total: 'Total after our check: ', per: ' per ', mail: 'Email: ',
    almost: 'Almost there', fields: 'Please fill in the highlighted fields.', consent: 'Please tick the box so we may email you about this order.',
    thanks: 'Thank you', gotIt: 'We received your order.', order: 'Order received', request: 'Request received', paying: 'Taking you to secure payment…', next: 'Thank you. This is what happens next:',
    confirm: function (m) { return 'We send a confirmation to ' + m + ' (look in spam if it is not there in a few minutes).'; },
    preview: ['We check the public map data for your parcel.', 'Within 24 hours a 6-second watermarked clip of your parcel and one still arrive by email. It is free: there is nothing to pay.'],
    custom: ['Within a few hours we reply by email with a price for your properties. Nothing is charged now.'],
    steps: ['Within a few hours we check the public map data for your parcel.', 'If we can make it, we email you a payment link. Nothing is charged before that.', 'Within 24 hours of your payment the video and the fact sheet arrive by email.'],
    check: 'Please check your order', failed: 'Your order did not go through',
    sorry: 'Sorry, something went wrong on our side. Your details are still in the form, so you can try again, or email us the address and package and we will take it from there.',
  };

  // Preselect the package from ?package=
  var q = new URLSearchParams(location.search);
  var pkg = q.get('package');
  // The free still has its own short form (31 Dec); older links to this page still name the package. Labels go along.
  if (pkg === 'preview') {
    q.delete('package');
    location.replace(location.pathname.replace(/\/nl\/bestellen\/?$/, '/nl/gratis-beeld').replace(/\/order\/?$/, '/free-preview') + (String(q) ? '?' + q : '') + '#ask');
    return;
  }
  // The labels of the ad or link this visit came from (source.js carries them here); sent with the form, stored nowhere.
  var source = {};
  ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term'].forEach(function (k) { if (q.get(k)) source[k] = q.get(k); });
  var sel = document.getElementById('f-package');
  if (pkg && sel.querySelector('option[value="' + pkg.replace(/[^a-z0-9_-]/gi, '') + '"]')) sel.value = pkg;
  else if (!pkg) sel.value = 'land';

  // Package-dependent parts: kit (single orders only), free preview copy, live total.
  var kit = document.getElementById('f-kit');
  var kitRow = document.getElementById('f-kit-row');
  var total = document.getElementById('f-total');
  var prevNote = document.getElementById('f-preview-note');
  var payNote = document.getElementById('f-paynote');
  // A package may have its own block on the form, with one more tick and a next page.
  var house = document.getElementById('f-house'), hd = house ? house.dataset : {};
  function isHouse() { return !!house && sel.value === hd.package; }
  var sym = total.getAttribute('data-symbol') || '$';
  var kitFor = (kit.getAttribute('data-for') || '').split(' ');
  function fmt(n) { return sym + (Math.round(n) === n ? String(n) : n.toFixed(2)); }
  function isPreview() { return sel.value === 'preview'; }
  function btnText() { return isHouse() ? hd.btn : isPreview() ? T.btnPreview : sel.value === 'custom' ? T.btnCustom : T.btnOrder; }
  function update() {
    var opt = sel.options[sel.selectedIndex];
    var kitOk = kitFor.indexOf(sel.value) !== -1;
    kitRow.hidden = !kitOk; kit.disabled = !kitOk;
    if (!kitOk) kit.checked = false;
    if (house) { house.hidden = !isHouse(); form.elements.photoRights.disabled = !isHouse(); }
    prevNote.hidden = !isPreview();
    document.querySelectorAll('[data-paid]').forEach(function (el) { el.hidden = isPreview(); });
    payNote.textContent = isHouse() ? hd.note : isPreview() ? T.notePreview : T.noteOrder;
    if (!btn.disabled) btn.textContent = btnText();
    var price = opt.getAttribute('data-price');
    total.textContent = '';
    if (isPreview()) { total.textContent = T.free; return; }
    if (price === '' || price === null) { total.textContent = T.quote; return; }
    var sum = Number(price) + (kit.checked ? Number(kit.getAttribute('data-price')) : 0);
    var unit = opt.getAttribute('data-unit');
    total.appendChild(document.createTextNode(T.total));
    var b = document.createElement('b'); b.textContent = fmt(sum) + (unit ? T.per + unit : ''); total.appendChild(b);
  }
  sel.addEventListener('change', update);
  kit.addEventListener('change', update);
  if (house) form.elements.photoRights.addEventListener('change', function () { house.classList.remove('err'); document.getElementById('f-house-err').textContent = ''; });
  update();

  function show(kind, title, text, withMail, steps) {
    box.hidden = false;
    box.className = 'status ' + kind;
    box.textContent = '';
    var h = document.createElement('h3'); h.textContent = title; box.appendChild(h);
    var p = document.createElement('p'); p.textContent = text; box.appendChild(p);
    if (steps && steps.length) {
      var ol = document.createElement('ol'); ol.className = 'next';
      steps.forEach(function (t) { var li = document.createElement('li'); li.textContent = t; ol.appendChild(li); });
      box.appendChild(ol);
    }
    if (withMail) {
      var m = document.createElement('p'); m.style.marginTop = '8px';
      m.appendChild(document.createTextNode(T.mail));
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
    ['name', 'email', 'country', 'address', 'package'].forEach(function (n) { if (!val(n)) bad.push(form.elements[n]); });
    if (val('email') && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val('email'))) bad.push(form.elements.email);
    var listing = val('listingUrl');
    if (listing && !/^https?:\/\/\S+$/i.test(listing)) bad.push(form.elements.listingUrl);
    var consent = form.elements.consent.checked;
    if (bad.length || !consent) {
      bad.forEach(function (el) { el.classList.add('err-field'); });
      show('err', T.almost, bad.length ? T.fields : T.consent, false);
      (bad[0] || form.elements.consent).focus();
      return;
    }
    if (isHouse() && !form.elements.photoRights.checked) {
      // Said next to the tick itself: it is far below the box on top.
      house.classList.add('err'); document.getElementById('f-house-err').textContent = hd.tick;
      house.scrollIntoView({ behavior: 'smooth', block: 'center' });
      form.elements.photoRights.focus({ preventScroll: true });
      return;
    }
    if (val('website')) { show('ok', T.thanks, T.gotIt, false); return; } // honeypot

    var payload = {
      name: val('name'), email: val('email'), role: val('role'), country: val('country'),
      address: val('address'), county: val('county'), listingUrl: listing || null,
      package: val('package'), kit: !kit.disabled && kit.checked, notes: val('notes'), consent: true,
      page: location.pathname + location.search, referrer: document.referrer || null,
      lang: navigator.language || null, source: source,
    };
    if (isHouse()) payload.photoRights = true;
    if (nl) payload.site = 'nl'; // the server then answers and mails in Dutch
    btn.disabled = true; btn.textContent = T.sending;
    fetch(api, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify(payload) })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { return { ok: r.ok, j: j }; }); })
      .then(function (res) {
        if (!res.ok || !res.j || res.j.ok !== true) { var e = new Error('failed'); e.user = res.j && typeof res.j.error === 'string' ? res.j.error : ''; throw e; }
        // The secret of this one order travels after "#": never to a server, never in a log.
        if (payload.package === hd.package && res.j.upload) { location.href = hd.next + '#' + res.j.id + '.' + res.j.upload; return; }
        form.hidden = true;
        var no = res.j.id ? ' · ' + String(res.j.id) : '', many = T.stepsMany && /^(agency|plan)/.test(payload.package);
        if (res.j.payUrl && /^https:\/\//.test(res.j.payUrl)) {
          show('ok', T.order, T.paying, false);
          setTimeout(function () { location.href = res.j.payUrl; }, 1200);
        } else if (payload.package === 'preview') {
          show('ok', T.request + no, T.next, false, [T.confirm(payload.email)].concat(T.preview));
        } else if (payload.package === 'custom') {
          show('ok', T.request + no, T.next, false, [T.confirm(payload.email)].concat(T.custom));
        } else {
          show('ok', T.order + no, T.next, false, [T.confirm(payload.email)].concat(payload.package === hd.package ? JSON.parse(hd.steps) : many ? T.stepsMany : T.steps));
        }
      })
      .catch(function (err) {
        btn.disabled = false; btn.textContent = btnText();
        if (err && err.user) { show('err', T.check, err.user, false); return; }
        show('err', T.failed, T.sorry, true);
      });
  });
})();
