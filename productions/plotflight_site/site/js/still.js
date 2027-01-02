// PlotFlight: the short form for a free preview, a clip and a still (/free-preview and, with data-lang="nl",
// /nl/gratis-beeld). Email and address, and the county and state in the US or the municipality on the Dutch page.
// Posts to the same address as an order, as package "preview"; the server checks the same things again.
(function () {
  var form = document.getElementById('still-form');
  if (!form) return;
  var box = document.getElementById('still-status'), btn = document.getElementById('s-submit');
  var btnText = btn.textContent, f = form.elements, nl = form.getAttribute('data-lang') === 'nl';
  function t(en, dutch) { return nl ? dutch : en; }
  // The labels of the ad or link this visit came from (source.js carries them here); sent with the form, stored nowhere.
  var q = new URLSearchParams(location.search), source = {};
  ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term'].forEach(function (k) { if (q.get(k)) source[k] = q.get(k); });

  function isUs() { return f.country.value === 'United States'; }
  function places() { form.querySelectorAll('[data-us]').forEach(function (el) { el.hidden = !isUs(); }); }
  f.country.addEventListener('change', places);
  places();
  function val(name) { return String(f[name].value || '').trim(); }

  function show(kind, title, lines) {
    box.hidden = false; box.className = 'status ' + kind; box.textContent = '';
    var h = document.createElement('h3'); h.textContent = title; box.appendChild(h);
    lines.forEach(function (line) { var p = document.createElement('p'); p.textContent = line; box.appendChild(p); });
    box.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    form.querySelectorAll('.err-field').forEach(function (el) { el.classList.remove('err-field'); });
    var bad = ['email', 'address', 'country'].concat(nl ? ['county'] : isUs() ? ['county', 'state'] : []).filter(function (n) { return !val(n); });
    if (val('email') && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val('email'))) bad.unshift('email');
    if (bad.length) {
      bad.forEach(function (n) { f[n].classList.add('err-field'); });
      show('err', t('Almost there', 'Bijna klaar'), [t('Please fill in the highlighted fields.', 'Vul de gemarkeerde velden in.')]);
      f[bad[0]].focus({ preventScroll: true });
      return;
    }
    if (val('website')) { show('ok', t('Thank you', 'Bedankt'), [t('We received your request.', 'We hebben uw aanvraag ontvangen.')]); return; } // honeypot
    var payload = { package: 'preview', email: val('email'), address: val('address'), country: val('country'), source: source };
    if (nl) { payload.site = 'nl'; payload.county = val('county'); }
    else if (isUs()) { payload.county = val('county'); payload.state = val('state'); }
    btn.disabled = true; btn.textContent = t('Sending…', 'Versturen…');
    fetch(form.getAttribute('data-api'), { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify(payload) })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { return { ok: r.ok, j: j }; }); })
      .then(function (res) {
        if (!res.ok || !res.j || res.j.ok !== true) { var err = new Error('failed'); err.user = res.j && typeof res.j.error === 'string' ? res.j.error : ''; throw err; }
        form.hidden = true;
        show('ok', t('Request received', 'Aanvraag ontvangen') + (res.j.id ? ' · ' + res.j.id : ''), [
          t('We send a confirmation to ' + payload.email + ' (look in spam if it is not there in a few minutes).', 'We sturen een bevestiging naar ' + payload.email + ' (kijk bij spam als ze er na enkele minuten niet is).'),
          t('We check the public map data for your property and email you the clip and the still within 24 hours. If the data is missing, we tell you. It is free.', 'We kijken de openbare kaartgegevens van uw perceel na en mailen u het filmpje en het beeld binnen 24 uur. Ontbreken de gegevens, dan zeggen we dat. Het is gratis.'),
        ]);
      })
      .catch(function (err) {
        btn.disabled = false; btn.textContent = btnText;
        if (err && err.user) { show('err', t('Please check your request', 'Kijk uw aanvraag even na'), [err.user]); return; }
        show('err', t('Your request did not go through', 'Uw aanvraag is niet verstuurd'), [t('Sorry, something went wrong on our side. Your details are still in the form, so you can try again, or email the address to ', 'Sorry, er ging bij ons iets mis. Uw gegevens staan nog in het formulier: probeer het opnieuw, of mail het adres naar ') + form.getAttribute('data-email') + '.']);
      });
  });
})();
