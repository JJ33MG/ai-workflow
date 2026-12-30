// PlotFlight: sending the photos for a house film (/send-photos and /nl/fotos-sturen). build.mjs copies this file to
// site/js/house.js only while the house film is live. The order number and its secret are in the address after "#", so
// they never reach a server log. Every photo is made smaller here first (at most 3000 px), which also drops the
// location the phone wrote into it. Two photos go up at a time; a failed one is tried again by itself, then by a button.
(function () {
  var root = document.getElementById('house-send');
  if (!root) return;
  var MAX = 3000, TRIES = 4, SIDE = 2, STALL = 45000;
  var nl = root.getAttribute('data-lang') === 'nl', email = root.getAttribute('data-email'), ROOMS = JSON.parse(root.getAttribute('data-rooms'));
  var status = document.getElementById('hf-status'), form = document.getElementById('hf-form'), sum = document.getElementById('hf-sum'), doneBtn = document.getElementById('hf-done'), linkIn = document.getElementById('hf-link');
  var T = nl ? {
    bad: 'Deze link werkt niet', badP: 'Gebruik de link in onze mail. Lukt het niet, mail ons dan op ', net: 'Geen verbinding', netP: 'We konden uw bestelling niet openen. Kijk uw internet na en laad de pagina opnieuw.', again: 'Opnieuw laden',
    hi: 'Bestelling', hiP: 'Voeg uw foto\'s toe. U kunt stoppen en later verder via de link in onze mail.', closed: 'Deze bestelling neemt geen foto\'s meer aan', closedP: 'Moet er nog iets bij of af? Antwoord op onze mail.',
    prep: 'Verkleinen…', wait: 'In de rij', up: function (p) { return p + '%'; }, ok: 'Ontvangen', retry: 'Opnieuw', remove: 'Weg', removing: 'Even…', name: 'Welke kamer?', other: 'Andere naam', photo: 'Foto', planF: 'Plattegrond', auto: 'Opnieuw proberen…',
    heic: 'Deze foto is in het HEIC-formaat van Apple en deze browser kan dat niet lezen. Open deze pagina op uw iPhone of iPad en kies de foto daar, dan gaat het vanzelf goed. Of zet de foto eerst om naar JPEG.', broken: 'Deze foto kan niet geopend worden. Kies een JPEG of PNG.', pdf: 'Een pdf kan alleen voor de plattegrond.', large: 'Dit bestand is groter dan 12 MB.', fail: 'Niet verstuurd. Kijk uw verbinding na en tik op Opnieuw.', offline: 'Geen internet. We gaan verder zodra u weer verbinding hebt.',
    have: function (r, o, p) { return 'Ontvangen: ' + r + ' van binnen, ' + o + ' van buiten' + (p ? ', de plattegrond' : '') + '.'; }, busy: function (n) { return 'Nog ' + n + ' bezig.'; }, failed: function (n) { return n + ' niet gelukt.'; },
    missing: { rooms: 'foto\'s van de kamers', outside: 'foto\'s van de buitenkant' }, lack: 'Nog nodig: ', and: ' en ', sending: 'Versturen…', url: 'De link moet beginnen met https://',
    fin: 'Bedankt, alles is binnen', finP: ['We kijken de openbare gegevens van het perceel en uw foto\'s na.', 'Daarna mailen we u de betaallink. Voordien betaalt u niets.', 'U krijgt een bevestiging per mail. Niets gekregen na enkele minuten? Kijk ook in uw spam.'],
    part: 'Bewaard. Er ontbreekt nog iets', partP: ['De link van deze pagina staat in onze mail, zodat u de rest later kunt sturen.', 'Doet u dat graag binnen 48 uur? Daarna wissen we wat al binnen is.'], more: 'Nog iets toevoegen', doneFail: 'Dat lukte niet. Probeer het nog eens.'
  } : {
    bad: 'This link does not work', badP: 'Use the link in our email. Still stuck? Write to ', net: 'No connection', netP: 'We could not open your order. Check your internet and load the page again.', again: 'Load again',
    hi: 'Order', hiP: 'Add your photos. You can stop and go on later through the link in our email.', closed: 'This order no longer takes photos', closedP: 'Something to add or remove? Reply to our email.',
    prep: 'Making it smaller…', wait: 'Waiting', up: function (p) { return p + '%'; }, ok: 'Received', retry: 'Try again', remove: 'Remove', removing: 'One moment…', name: 'Which room?', other: 'Another name', photo: 'Photo', planF: 'Floor plan', auto: 'Trying again…',
    heic: 'This photo is in Apple\'s HEIC format and this browser cannot read it. Open this page on your iPhone or iPad and choose the photo there; it then converts by itself. Or save the photo as JPEG first.', broken: 'This photo cannot be opened. Please choose a JPEG or PNG.', pdf: 'A PDF works for the floor plan only.', large: 'This file is larger than 12 MB.', fail: 'Not sent. Check your connection and tap Try again.', offline: 'No internet. We go on as soon as you are back online.',
    have: function (r, o, p) { return 'Received: ' + r + ' inside, ' + o + ' outside' + (p ? ', the floor plan' : '') + '.'; }, busy: function (n) { return n + ' still on the way.'; }, failed: function (n) { return n + ' not sent.'; },
    missing: { rooms: 'photos of the rooms', outside: 'photos of the outside' }, lack: 'Still needed: ', and: ' and ', sending: 'Sending…', url: 'The link has to start with https://',
    fin: 'Thank you, we have everything', finP: ['We check the public data of the property and your photos.', 'Then we email you the payment link. There is nothing to pay before that.', 'You get a confirmation by email. Not there in a few minutes? Look in spam.'],
    part: 'Saved. Something is still missing', partP: ['The link to this page is in our email, so you can send the rest later.', 'Please do that within 48 hours. After that we delete what came in.'], more: 'Add something else', doneFail: 'That did not work. Please try again.'
  };

  var m = /^#(pf_[a-z0-9]{6,24})\.([\w-]+)$/.exec(location.hash);
  var api = m && '/api/plotflight/orders/' + m[1] + '/photos', token = m && m[2];
  var items = [], limits = { files: 60, fileBytes: 12 * 1024 * 1024 }, listing = false, preparing = false;

  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function say(kind, title, lines, extra) {
    status.hidden = false; status.className = 'status ' + kind; status.textContent = '';
    status.appendChild(el('h3', '', title));
    if (lines.length === 1) status.appendChild(el('p', '', lines[0]));
    else if (lines.length) { var ol = el('ol', 'next'); lines.forEach(function (l) { ol.appendChild(el('li', '', l)); }); status.appendChild(ol); }
    if (extra) status.appendChild(extra);
  }
  function button(cls, text, f) { var b = el('button', cls, text); b.type = 'button'; b.addEventListener('click', f); return b; }
  function call(method, path, body) {
    var h = { 'x-upload-token': token, Accept: 'application/json' };
    if (body) h['Content-Type'] = 'application/json';
    return fetch(api + path, { method: method, headers: h, body: body ? JSON.stringify(body) : undefined }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (j) { j.status = r.status; return j; });
    });
  }

  // ---------- one photo ----------
  function add(kind, file, saved) {
    var it = { kind: kind, file: file || null, room: saved ? saved.room : '', id: saved ? saved.id : null, state: saved ? 'ok' : 'new', tries: 0, note: '' };
    var t = it.box = el('div', 'hft'), pic = it.pic = el('div', 'hfpic');
    t.appendChild(pic); it.line = el('div', 'hfline'); it.bar = el('i'); it.track = el('div', 'hfbar'); it.track.appendChild(it.bar);
    it.acts = el('div', 'hfacts'); it.names = el('div', 'hfnames'); it.names.hidden = true;
    t.appendChild(it.track); t.appendChild(it.line); t.appendChild(it.acts); t.appendChild(it.names);
    pic.appendChild(el('span', '', saved ? (kind === 'plan' ? T.planF : T.photo) : ''));
    root.querySelector('.hfpart[data-kind="' + kind + '"] .hftiles').appendChild(t);
    items.push(it); draw(it);
    return it;
  }
  function draw(it) {
    var s = it.state;
    it.box.className = 'hft ' + s + (it.names.hidden ? '' : ' open');
    it.track.hidden = s !== 'up';
    it.line.textContent = s === 'ok' ? T.ok : s === 'up' ? (it.note || T.up(it.pct || 0)) : s === 'prep' ? T.prep : s === 'bad' || s === 'fail' ? it.note : s === 'gone' ? T.removing : T.wait;
    it.acts.textContent = '';
    if (it.kind === 'room' && s !== 'bad' && s !== 'gone') {
      var b = button('hfroom', it.room || T.name, function () { it.names.hidden = !it.names.hidden; it.box.classList.toggle('open', !it.names.hidden); b.setAttribute('aria-expanded', String(!it.names.hidden)); if (!it.names.hidden) chips(it); });
      b.setAttribute('aria-expanded', String(!it.names.hidden)); it.acts.appendChild(b);
    }
    if (s === 'fail') it.acts.appendChild(button('hfretry', T.retry, function () { it.tries = 0; it.state = it.blob ? 'ready' : 'new'; draw(it); pump(); }));
    if (s !== 'gone') it.acts.appendChild(button('hfrm', T.remove, function () { drop(it); }));
    total();
  }
  function chips(it) {
    it.names.textContent = '';
    ROOMS.forEach(function (r) { var c = button('chip', r, function () { rename(it, r); }); c.setAttribute('aria-pressed', String(it.room === r)); it.names.appendChild(c); });
    var i = el('input'); i.maxLength = 40; i.placeholder = T.other; i.setAttribute('aria-label', T.other); if (ROOMS.indexOf(it.room) < 0) i.value = it.room;
    i.addEventListener('change', function () { rename(it, i.value.trim()); });
    it.names.appendChild(i);
  }
  function rename(it, r) {
    it.room = r; it.names.hidden = true; draw(it);
    if (it.id) saveRoom(it, 0);
  }
  // Also after the photo was already on its way: the server then has the old name.
  function saveRoom(it, n) {
    var want = it.room;
    call('POST', '/' + it.id, { kind: 'room', room: want }).then(function (j) { if (!j.ok) throw 0; }).catch(function () { if (n < TRIES) setTimeout(function () { if (it.room === want && it.id) saveRoom(it, n + 1); }, 2000 * (n + 1)); });
  }
  function forget(it) { if (it.url) URL.revokeObjectURL(it.url); items.splice(items.indexOf(it), 1); it.box.parentNode.removeChild(it.box); total(); pump(); }
  function drop(it) {
    if (it.xhr) { var x = it.xhr; it.xhr = null; it.cancelled = true; x.abort(); }
    if (!it.id) { it.cancelled = true; forget(it); return; }
    it.state = 'gone'; draw(it);
    call('DELETE', '/' + it.id).then(function (j) {
      if (j.ok || j.code === 'gone') { forget(it); return; }
      it.state = 'ok'; draw(it); it.line.textContent = j.error || T.doneFail;
    }).catch(function () { it.state = 'ok'; draw(it); it.line.textContent = T.doneFail; });
  }

  // ---------- making it smaller, one at a time (a phone has little memory) ----------
  function isHeic(f) { return /\.(heic|heif)$/i.test(f.name) || /hei[cf]/i.test(f.type); }
  function decode(file) {
    function viaImg() {
      return new Promise(function (ok, no) { var u = URL.createObjectURL(file), i = new Image(); i.onload = function () { ok({ img: i, w: i.naturalWidth, h: i.naturalHeight, end: function () { URL.revokeObjectURL(u); } }); }; i.onerror = function () { URL.revokeObjectURL(u); no(new Error('decode')); }; i.src = u; });
    }
    if (!window.createImageBitmap) return viaImg();
    return createImageBitmap(file, { imageOrientation: 'from-image' }).then(function (b) { return { img: b, w: b.width, h: b.height, end: function () { if (b.close) b.close(); } }; }).catch(viaImg);
  }
  function draw2(d, max, type, q) {
    var k = Math.min(1, max / Math.max(d.w, d.h)), c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(d.w * k)); c.height = Math.max(1, Math.round(d.h * k));
    var g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.imageSmoothingQuality = 'high'; g.drawImage(d.img, 0, 0, c.width, c.height);
    return new Promise(function (ok, no) { c.toBlob(function (b) { c.width = c.height = 0; if (b) ok(b); else no(new Error('canvas')); }, type, q); });
  }
  function prepare(it) {
    var f = it.file;
    if (/\.pdf$/i.test(f.name) || f.type === 'application/pdf') {
      if (it.kind !== 'plan') return Promise.reject({ say: T.pdf });
      if (f.size > limits.fileBytes) return Promise.reject({ say: T.large });
      it.pic.firstChild.textContent = 'PDF'; it.blob = f; return Promise.resolve();
    }
    return decode(f).then(function (d) {
      return draw2(d, 360, 'image/jpeg', .7).then(function (small) {
        var i = el('img'); i.alt = ''; it.url = URL.createObjectURL(small); i.src = it.url; it.pic.textContent = ''; it.pic.appendChild(i);
        return draw2(d, MAX, 'image/jpeg', it.kind === 'plan' ? .92 : .86);
      }).then(function (b) { d.end(); it.blob = b; if (b.size > limits.fileBytes) throw { say: T.large }; }, function (e) { d.end(); throw e; });
    }).catch(function (e) { throw e && e.say ? e : { say: isHeic(f) ? T.heic : T.broken }; });
  }

  // ---------- the queue ----------
  function pump() {
    if (!preparing) {
      var next = items.filter(function (i) { return i.state === 'new'; })[0];
      // Never more than a few ready ones in memory: on a slow line the rest waits as the phone's own file.
      if (next && items.filter(function (i) { return i.state === 'ready'; }).length < 3) {
        preparing = true; next.state = 'prep'; draw(next);
        prepare(next).then(function () { if (!next.cancelled) { next.state = 'ready'; draw(next); } }, function (e) { if (!next.cancelled) { next.state = 'bad'; next.note = e.say; draw(next); } }).then(function () { preparing = false; pump(); });
      }
    }
    while (items.filter(function (i) { return i.state === 'up'; }).length < SIDE) {
      var it = items.filter(function (i) { return i.state === 'ready'; })[0];
      if (!it) break;
      send(it);
    }
  }
  function send(it) {
    it.state = 'up'; it.pct = 0; it.note = ''; it.tries++; draw(it);
    var x = it.xhr = new XMLHttpRequest(), last = Date.now(), room = it.room;
    var watch = setInterval(function () { if (Date.now() - last > STALL) x.abort(); }, 3000);
    x.open('POST', api + '?kind=' + it.kind + (it.kind === 'room' && room ? '&room=' + encodeURIComponent(room) : ''));
    x.setRequestHeader('x-upload-token', token); x.setRequestHeader('Content-Type', it.blob.type || 'application/octet-stream');
    x.upload.onprogress = function (e) { last = Date.now(); if (e.lengthComputable) { it.pct = Math.min(99, Math.round(100 * e.loaded / e.total)); it.bar.style.width = it.pct + '%'; it.line.textContent = T.up(it.pct); } };
    x.onloadend = function () {
      clearInterval(watch);
      if (it.cancelled) return;
      it.xhr = null;
      var j = {}; try { j = JSON.parse(x.responseText); } catch (e) { /* no answer, or a proxy's page */ }
      if (x.status === 200 && j.file) { it.id = j.file; it.state = 'ok'; it.blob = it.file = null; draw(it); if (it.kind === 'room' && it.room !== room) saveRoom(it, 0); pump(); return; }
      // Worth another try by itself: a lost line, a busy server. A refusal is not.
      if (!x.status || x.status === 502 || x.status === 504 || j.code === 'busy') { later(it); return; }
      it.state = ['many', 'disk', 'day'].indexOf(j.code) >= 0 ? 'fail' : 'bad'; it.note = j.error || T.fail; if (!j.error) it.state = 'fail'; draw(it); pump();
    };
    x.send(it.blob);
  }
  // The server knows a photo it already has (its line dropped just after it came in) and does not store it twice.
  function later(it) {
    if (it.tries >= TRIES) { it.state = 'fail'; it.note = T.fail; draw(it); pump(); return; }
    it.note = navigator.onLine === false ? T.offline : T.auto; it.line.textContent = it.note;
    var go = function () { if (!it.cancelled) send(it); };
    if (navigator.onLine === false) { it.tries--; window.addEventListener('online', go, { once: true }); } else setTimeout(go, 1500 * it.tries);
  }
  // ---------- the line at the bottom ----------
  function count(kind) { return items.filter(function (i) { return i.kind === kind && i.state === 'ok'; }).length; }
  function moving() { return items.filter(function (i) { return ['new', 'prep', 'ready', 'up', 'gone'].indexOf(i.state) >= 0; }).length; }
  function lack() { if (listing || linkIn.value.trim()) return []; var l = []; if (!count('room')) l.push(T.missing.rooms); if (!count('outside')) l.push(T.missing.outside); return l; }
  function total() {
    var b = moving(), f = items.filter(function (i) { return i.state === 'fail' || i.state === 'bad'; }).length, l = lack();
    sum.textContent = '';
    if (items.length) sum.appendChild(el('p', '', [T.have(count('room'), count('outside'), count('plan')), b ? T.busy(b) : '', f ? T.failed(f) : ''].filter(Boolean).join(' ')));
    if (!b && l.length) sum.appendChild(el('p', 'hflack', T.lack + l.join(T.and) + '.'));
    doneBtn.disabled = b > 0 || !(items.some(function (i) { return i.state === 'ok'; }) || linkIn.value.trim());
  }
  linkIn.addEventListener('input', total);

  root.querySelectorAll('.hfpart input[type=file]').forEach(function (inp) {
    inp.addEventListener('change', function () {
      var kind = inp.closest('.hfpart').getAttribute('data-kind'), left = limits.files - items.filter(function (i) { return i.state !== 'bad'; }).length;
      Array.prototype.slice.call(inp.files, 0, Math.max(0, left)).forEach(function (f) { add(kind, f); });
      inp.value = ''; pump();
    });
  });

  doneBtn.addEventListener('click', function () {
    var url = linkIn.value.trim();
    linkIn.classList.remove('err-field');
    if (url && !/^https?:\/\/\S+$/i.test(url)) { linkIn.classList.add('err-field'); linkIn.focus(); say('err', T.url, []); status.scrollIntoView({ block: 'center' }); return; }
    var was = doneBtn.textContent; doneBtn.disabled = true; doneBtn.textContent = T.sending;
    call('POST', '/done', url ? { listing: url } : {}).then(function (v) {
      doneBtn.textContent = was;
      if (!v.ok) throw v;
      listing = v.listing; form.hidden = true;
      var more = el('div', 'btns'); more.appendChild(button('btn ghost', T.more, function () { form.hidden = false; head(); total(); }));
      if (v.missing.length) say('ok', T.part, [T.lack + v.missing.map(function (k) { return T.missing[k]; }).join(T.and) + '.'].concat(T.partP), more);
      else say('ok', T.fin, T.finP, more);
      status.scrollIntoView({ block: 'center' });
    }).catch(function (e) { doneBtn.textContent = was; total(); say('err', (e && e.error) || T.doneFail, []); status.scrollIntoView({ block: 'center' }); });
  });
  window.addEventListener('beforeunload', function (e) { if (moving()) { e.preventDefault(); e.returnValue = ''; } });

  function head() { say('hfhead', T.hi + ' ' + m[1], [T.hiP]); }
  function wrong() { say('err', T.bad, [T.badP + email + '.']); }
  if (!m) { wrong(); return; }
  call('GET', '').then(function (v) {
    if (!v.ok) { if (v.status === 429 && v.error) say('err', v.error, []); else if (v.status >= 500) throw 0; else wrong(); return; }
    limits = v.limits || limits; listing = v.listing;
    if (!v.open) { say('err', T.closed, [T.closedP]); return; }
    v.files.forEach(function (f) { add(f.kind, null, f); });
    head(); form.hidden = false; total();
  }).catch(function () { var b = el('div', 'btns'); b.appendChild(button('btn', T.again, function () { location.reload(); })); say('err', T.net, [T.netP], b); });
})();
