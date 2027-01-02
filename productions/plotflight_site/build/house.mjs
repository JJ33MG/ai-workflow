// The house film on the site (29 Dec 2026): the block, the page and the "send your photos" page, in English and Dutch.
// build.mjs and nl.mjs only call this while houseLive is true (config.mjs). What may be said here: the inside is built
// from the customer's photos; the open house with its layout and areas only with a floor plan; never a survey or an
// appraisal, nothing staged. The example is a museum house and says so everywhere it is shown.
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { SITE, HOUSE, HOUSE_FILM as F, HOUSE_PAGES as PATHS, money, byId, filmSources } from './config.mjs';

const SITE_ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', 'site');
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** Width and height of a JPEG under site/; stops the build for a missing, small or heavy picture. */
export function picture(src) {
  const file = [process.env.PF_SITE, SITE_ROOT].filter(Boolean).map((r) => join(r, src)).find((f) => existsSync(f));
  if (!file) throw new Error(`HOUSE_FILM: ${src} is not in site/`);
  const b = readFileSync(file);
  if (b.length > 350 * 1024) throw new Error(`HOUSE_FILM: ${src} is ${Math.round(b.length / 1024)} KB, at most 350`);
  for (let i = 2; i < b.length - 9;) {
    if (b[i] !== 0xff) break;
    const m = b[i + 1];
    if (m >= 0xc0 && m <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(m)) {
      const h = b.readUInt16BE(i + 5), w = b.readUInt16BE(i + 7);
      if (w < 1600) throw new Error(`HOUSE_FILM: ${src} is ${w} px wide, at least 1600 for a sharp picture`);
      return { src, w, h };
    }
    i += 2 + b.readUInt16BE(i + 2);
  }
  throw new Error(`HOUSE_FILM: ${src} is not a JPEG`);
}

const PRICE = () => money(byId('home_inside').price), OUT = () => money(byId('home').price);
const R = HOUSE.maxRooms, H = HOUSE.hours;
export const housePath = (nl) => PATHS[nl ? 'nl' : 'en'];
const orderHref = (nl) => `${nl ? '/nl/bestellen' : '/order'}?package=home_inside`;
export const houseBtn = (nl, ghost = false) => `<a class="btn${ghost ? ' ghost' : ''}" href="${orderHref(nl)}">${nl ? 'Bestel een woningfilm' : 'Order a house film'} · ${PRICE()}</a>`;

const film = (nl) => { const p = picture(F.poster); return `<video controls preload="none" playsinline poster="${p.src}" width="${p.w}" height="${p.h}" aria-label="${nl ? 'Voorbeeld van een woningfilm: een museumhuis van buiten en binnen, liggend 16:9' : 'Example house film: a museum house, outside and inside, widescreen 16:9'}">${filmSources(F.wide)}</video>`; };
const label = (nl) => (nl ? 'Voorbeeld · museumhuis' : 'Example · museum house');
export const houseVideoLd = (nl) => ({ '@context': 'https://schema.org', '@type': 'VideoObject', name: nl ? 'Voorbeeld van een woningfilm: buiten en binnen' : 'Example house film: outside and inside', description: F.about[nl ? 'nl' : 'en'], thumbnailUrl: SITE.base + F.poster, contentUrl: F.wide, uploadDate: F.made, duration: `PT${F.seconds}S` });

/** The film with what it is and its credits: on the home page, the examples and the house page. */
export function houseBlock(nl, { id = 'house', link = true, alt = true, h2 = null } = {}) {
  return `<section class="${alt ? 'alt ' : ''}ex" id="${id}">
  <div class="wrap">
    <div class="head2"><div><div class="eyebrow">${nl ? 'Woningen · buiten en binnen in één film' : 'Homes · outside and inside in one film'}</div><h2 class="mt">${h2 ?? (nl ? 'Van de perceelgrens<br>tot in de <i>woonkamer</i>.' : 'From the boundary<br>to the <i>living room</i>.')}</h2></div><p>${nl ? 'Eerst het perceel met zijn feiten, dan het huis in 3D, dan de kamers. Wij bouwen het binnendeel na met uw eigen foto\'s, dus er komt niemand langs.' : 'First the land and its facts, then the house in 3D, then the rooms. We build the inside from your own photos, so nobody has to visit.'}</p></div>
    <div class="cinema">${film(nl)}<span class="lbl">${label(nl)}</span></div>
    <p class="hfnote">${F.about[nl ? 'nl' : 'en']} <span${nl ? ' lang="en"' : ''}>${esc(F.credit)}</span></p>
    <div class="btns">${houseBtn(nl)}${link ? `<a class="btn ghost" href="${housePath(nl)}">${nl ? 'Wat u krijgt en wat u stuurt' : 'What you get and what you send'}</a>` : `<a class="btn ghost" href="${F.tall}">${nl ? 'Staande versie 9:16' : 'Vertical 9:16 version'}</a>`}</div>
  </div>
</section>`;
}

const still = (what, nl) => { const s = F.stills.find((x) => x.what === what); if (!s) return ''; const p = picture(s.src); return `<img src="${p.src}" width="${p.w}" height="${p.h}" loading="lazy" alt="${esc(nl ? s.altNl : s.alt)}">`; };

const PLAN_LINE = {
  en: 'Have one? Add it. Your buyers will then see the whole layout in 3D, with the size of every room.',
  nl: 'Hebt u er een? Voeg hem toe. Kopers zien dan de hele indeling in 3D, met de grootte van elke kamer.',
};
const withOrWithout = (nl) => `<section id="${nl ? 'plattegrond' : 'floor-plan'}">
  <div class="wrap">
    <div class="head2"><div><div class="eyebrow">${nl ? 'De plattegrond' : 'The floor plan'}</div><h2 class="mt">${nl ? 'Met of zonder<br><i>plattegrond</i>.' : 'With or without<br>a <i>floor plan</i>.'}</h2></div><p>${nl ? 'Een plattegrond hoeft niet. Hij maakt wel het grootste verschil in de film. De prijs is dezelfde.' : 'You do not need one, but it makes the biggest difference to the film. The price is the same.'}</p></div>
    <div class="vs hfvs">
      <div class="us">${still('plan', nl)}<div class="eyebrow">${nl ? 'Met plattegrond' : 'With a floor plan'}</div><h3 class="mt">${nl ? 'Het dak gaat open' : 'The roof opens'}</h3>
        <ul>${(nl ? ['Het huis van buiten in 3D, op zijn perceel', 'Het dak gaat eraf en de indeling staat rechtop, verdieping per verdieping', 'Bij elke kamer de naam, en de oppervlakte als de maten op uw plan staan', 'Daarna de kamers van binnen, met uw foto\'s'] : ['The house from outside in 3D, on its land', 'The roof comes off and the layout stands up, floor by floor', 'The name on every room, and its area when your plan gives the sizes', 'Then the rooms inside, with your photos']).map((x) => `<li>${x}</li>`).join('')}</ul></div>
      <div>${still('room', nl)}<div class="eyebrow">${nl ? 'Zonder plattegrond' : 'Without a floor plan'}</div><h3 class="mt">${nl ? 'Van buiten naar de kamers' : 'From outside to the rooms'}</h3>
        <ul>${(nl ? ['Het huis van buiten in 3D, op zijn perceel', 'Daarna de kamers van binnen, één voor één, met uw foto\'s', 'Geen open huis en geen indeling: die kunnen we niet uit foto\'s afleiden', 'Geen oppervlaktes: zonder plan weten we ze niet, dus tonen we ze niet'] : ['The house from outside in 3D, on its land', 'Then the rooms inside, one by one, from your photos', 'No open house and no layout: photos alone do not show us how the rooms connect', 'No room sizes: without a plan we do not know them, so we do not show them']).map((x) => `<li>${x}</li>`).join('')}</ul></div>
    </div>
  </div>
</section>`;

const TIPS = {
  en: ['Stand in a doorway or a corner', 'Hold the camera level, at chest height', 'Get two walls in, with some floor and some ceiling', 'Lights on, curtains open', 'Nobody in the picture, and nothing private lying around', 'Outside: all four sides of the house'],
  nl: ['Ga in een deuropening of in een hoek staan', 'Hou de camera recht, op borsthoogte', 'Zet twee muren in beeld, met een stuk vloer en plafond', 'Lampen aan, gordijnen open', 'Niemand in beeld, en niets persoonlijks dat rondslingert', 'Buiten: alle vier de kanten van het huis'],
};
const tips = (nl) => `<ul>${TIPS[nl ? 'nl' : 'en'].map((t) => `<li>${t}</li>`).join('')}</ul>`;

const FAQ = {
  en: [
    ['Do you need to visit the house?', 'No. You send the photos, from your phone if you like. Nobody comes by and nothing flies.'],
    ['Is it a virtual tour a buyer can walk through?', 'No. It is a film: it plays anywhere a video plays, on a listing page, in an email or on a phone. A buyer cannot steer it.'],
    ['Do I need a floor plan?', 'No. With one, the roof opens and the buyer sees the layout, with room sizes when they are on your plan. Without one, the film shows the house from outside and then the rooms from your photos: no layout and no sizes.'],
    ['How real does the inside look?', 'The photos in the film are yours. The 3D parts are a model: the shape of the rooms, the windows, doors and floors follow your photos and plan, furniture is simplified and colours are close, not exact. We do not add furniture that is not there, and we do not hide a fault.'],
    ['Can I use it in the MLS?', 'Many MLS systems do not accept a video with a company name in it. So you also get the film without our name. It is computer-made: check what your MLS and your state ask you to say about that.'],
    ['What if the house has more rooms?', `${R} rooms fit in the film. Choose the ones that sell the house. For more, tell us in the notes and we answer with a price first.`],
    ['Who sees my photos?', 'Only we do, to make this film. They are stored encrypted and never shown on our site. We delete them 60 days after delivery. An upload you do not finish is deleted after 48 hours.'],
    ['When do I pay?', `After we have checked the public data and your photos and confirmed we can make the film. The film then arrives within ${H} hours of your payment, once all photos are in.`],
    ['Does it work for apartments?', 'The outside shows the whole building in its place. The inside works from your photos and plan like any home. Tell us the floor in the notes.'],
    ['Which places do you cover?', null],
  ],
  nl: [
    ['Moet er iemand langskomen?', 'Nee. U stuurt de foto\'s, dat kan gewoon met uw telefoon. Er komt niemand langs en er vliegt niets.'],
    ['Kan een koper er zelf door wandelen?', 'Nee, het is een film. Hij speelt overal waar een video speelt: in een advertentie, in een mail, op een telefoon. Een koper kan hem niet zelf sturen.'],
    ['Heb ik een plattegrond nodig?', 'Nee. Met een plattegrond gaat het dak open en ziet de koper de indeling, met de oppervlaktes als de maten op uw plan staan. Zonder toont de film het huis van buiten en daarna de kamers met uw foto\'s: geen indeling en geen maten.'],
    ['Hoe echt ziet het binnendeel eruit?', 'De foto\'s in de film zijn die van u. De 3D-delen zijn een model: de vorm van de kamers, de ramen, deuren en vloeren volgen uw foto\'s en plan, meubels zijn vereenvoudigd en kleuren benaderen de werkelijkheid. We zetten er geen meubels bij die er niet staan en we verbergen geen gebreken.'],
    ['Staat jullie naam in de film?', 'U krijgt hem ook zonder onze naam, voor sites die geen andere bedrijfsnaam in een video toelaten.'],
    ['Wat als het huis meer kamers heeft?', `Er passen ${R} kamers in de film. Kies de kamers die het huis verkopen. Wilt u er meer, zeg het bij de opmerkingen; dan krijgt u eerst een prijs.`],
    ['Wie ziet mijn foto\'s?', 'Alleen wij, om deze film te maken. We bewaren ze versleuteld en tonen ze nooit op onze site. We wissen ze 60 dagen na de levering. Maakt u het opladen niet af, dan wissen we ze na 48 uur.'],
    ['Wanneer betaal ik?', `Nadat we de openbare gegevens en uw foto's nagekeken hebben en bevestigd hebben dat we de film kunnen maken. De film is er dan binnen ${H} uur na uw betaling, zodra alle foto's binnen zijn.`],
    ['In welke taal is de film?', 'In het Nederlands voor een woning in Vlaanderen of Nederland. Alleen ons voorbeeld hierboven is in het Engels.'],
  ],
};
export const houseFaq = (nl, coverage) => FAQ[nl ? 'nl' : 'en'].map(([q, a]) => [q, a ?? coverage]);

/** The body of the page for homes. `rest` = what the page already had (the outside-only film and its example). */
export function houseBody(nl, { coverage, rest }) {
  const L = nl ? 'nl' : 'en', faq = houseFaq(nl, coverage);
  const steps = nl ? [
    ['U stuurt het adres', 'Vul het formulier in. Er wordt nu niets aangerekend.'],
    ['U voegt de foto\'s toe', 'Meteen, met uw telefoon of computer, of later via de link in onze mail. Een link naar uw advertentie of map kan ook.'],
    ['Wij kijken het na', 'De openbare gegevens van het perceel en uw foto\'s. Is alles er, dan mailen we u de betaallink.'],
    [`Binnen ${H} uur per mail`, 'Gerekend vanaf uw betaling, zodra alle foto\'s binnen zijn.'],
  ] : [
    ['You send the address', 'Fill in the form. Nothing is charged now.'],
    ['You add the photos', 'Right away, from your phone or computer, or later through the link in our email. A link to your listing or folder works too.'],
    ['We check it', 'The public data of the property and your photos. If all is there, we email you the payment link.'],
    [`Within ${H} hours by email`, 'Counted from your payment, once all photos are in.'],
  ];
  return `${houseBlock(nl, { id: nl ? 'film' : 'film', link: false })}
${withOrWithout(nl)}
<section class="alt" id="${nl ? 'wat-u-stuurt' : 'what-you-send'}">
  <div class="wrap two">
    <div class="prose">
      <h2>${nl ? 'Wat u <i>krijgt</i>.' : 'What you <i>get</i>.'}</h2>
      <ul>${(nl ? [
    '<strong>Eén film</strong>: het perceel met zijn grens en de belangrijkste feiten van boven, het huis in 3D, en de kamers van binnen',
    '<strong>Twee formaten</strong>: liggend 16:9 voor uw advertentie, staand 9:16 voor sociale media',
    '<strong>Een versie zonder onze naam</strong>, voor sites die geen andere bedrijfsnaam in een video toelaten',
    '<strong>De feitenfiche</strong> van het perceel als pdf, met de bron van elk feit'] : [
    '<strong>One film</strong>: the land with its boundary and key facts from above, the house in 3D, and the rooms inside',
    '<strong>Two formats</strong>: widescreen 16:9 for the listing, vertical 9:16 for social media',
    '<strong>A version without our name in it</strong>: many MLS systems do not accept branded video',
    '<strong>The fact sheet</strong> of the property as a PDF, with the source of every fact']).map((x) => `<li>${x}</li>`).join('')}</ul>
      <h2>${nl ? 'Wat u <i>stuurt</i>.' : 'What you <i>send</i>.'}</h2>
      <ul>${(nl ? [
    '<strong>Het adres</strong>',
    `<strong>Foto's van elke kamer</strong> die in de film moet, hooguit ${R} kamers. Eén of twee foto's per kamer, vanuit een andere hoek`,
    '<strong>Foto\'s van de buitenkant</strong>, liefst van de vier kanten',
    `<strong>De plattegrond met maten</strong>, als u die hebt. ${PLAN_LINE.nl}`] : [
    '<strong>The address</strong>',
    `<strong>Photos of each room</strong> you want in the film, up to ${R} rooms. One or two photos per room, from different corners`,
    '<strong>Photos of the house outside</strong>, all four sides if you can',
    `<strong>The floor plan with sizes</strong>, if there is one. ${PLAN_LINE.en}`]).map((x) => `<li>${x}</li>`).join('')}</ul>
      <h3>${nl ? 'Zo worden de foto\'s goed' : 'How to take the photos'}</h3>
      ${tips(nl)}
    </div>
    <aside class="aside">
      <h3>${nl ? 'Kort' : 'The short version'}</h3>
      <ul>${(nl ? [
    ['Prijs', `${PRICE()} voor één woning, tot ${R} kamers. In Amerikaanse dollar; uw bank rekent om naar euro`], ['Levering', `binnen ${H} uur na uw betaling, zodra alle foto's binnen zijn`],
    ['Betalen', 'pas nadat we alles nagekeken hebben'], ['Alleen buiten?', `De film zonder binnendeel kost ${OUT()}`], ['Niet goed?', 'zeg het binnen 14 dagen: opnieuw, of uw geld terug']] : [
    ['Price', `${PRICE()} for one home, up to ${R} rooms`], ['Delivery', `within ${H} hours of payment, once all photos are in`],
    ['You pay', 'only after we checked everything'], ['Outside only?', `The film without the inside is ${OUT()}`], ['Not right?', 'Tell us within 14 days: we redo it, or you get your money back']]).map(([a, b]) => `<li><b>${a}</b> · ${b}</li>`).join('')}</ul>
      <div class="btns">${houseBtn(nl)}</div>
      <p><a href="${orderHref(nl).replace('home_inside', 'home')}">${nl ? 'Liever alleen de buitenkant' : 'I only want the outside'}</a></p>
    </aside>
  </div>
</section>
<section id="${nl ? 'zo-werkt-het' : 'how-it-goes'}">
  <div class="wrap">
    <div class="eyebrow">${nl ? 'Zo werkt het' : 'How it works'}</div><h2 class="mt" style="margin-bottom:40px">${nl ? 'Vier <i>stappen</i>.' : 'Four <i>steps</i>.'}</h2>
    <div class="steps four">${steps.map(([a, b], i) => `<div class="step"><div class="n">${i + 1}</div><h3>${a}</h3><p>${b}</p></div>`).join('')}</div>
  </div>
</section>
<section class="alt" id="${nl ? 'eerlijk' : 'limits'}">
  <div class="wrap faqgrid">
    <div><div class="eyebrow">${nl ? 'Eerlijk gezegd' : 'Plainly said'}</div><h2 class="mt">${nl ? 'Wat het <i>niet</i> is.' : 'What it is <i>not</i>.'}</h2></div>
    <div class="prose"><ul>${(nl ? [
    'Geen opmeting en geen schatting. De perceelgrens komt van het officiële kadasterplan, de maten binnen komen van uw plattegrond.',
    'Geen dronebeeld. De grond is de nieuwste openbare luchtfoto, en die kan enkele jaren oud zijn.',
    'Geen exacte kopie. Meubels zijn vereenvoudigd en kleuren benaderen de werkelijkheid; een schatting van ons noemen we een schatting.',
    'Geen make-over. We zetten er niets bij en halen geen gebreken weg. Klopt een foto niet meer met het huis, zeg het ons dan.'] : [
    'Not a survey and not an appraisal. The boundary is the official mapped one, the room sizes come from your floor plan.',
    'Not drone footage. The land is the newest public aerial photo, which can be a few years old.',
    'Not an exact copy. Furniture is simplified and colours are close; where we estimate, we say so.',
    'Not staged. We add nothing and hide no faults. If a photo no longer matches the house, tell us.']).map((x) => `<li>${x}</li>`).join('')}</ul></div>
  </div>
</section>
${rest}
<section id="${nl ? 'vragen' : 'questions'}">
  <div class="wrap faqgrid">
    <div><div class="eyebrow">${nl ? 'Vragen' : 'Questions'}</div><h2 class="mt">${nl ? 'Goed om te <i>weten</i>.' : 'Good to <i>know</i>.'}</h2></div>
    <div>${faq.map(([q, a]) => `<div class="qa"><h3>${q}</h3><p>${a}</p></div>`).join('\n')}</div>
  </div>
</section>`;
}

/** On the order form, shown while the house film is chosen. order.js reads the data attributes. */
export function houseFields(nl) {
  const a = nl ? {
    btn: 'Verder: foto\'s toevoegen',
    note: 'Er wordt nu niets aangerekend. U betaalt pas nadat we uw foto\'s nagekeken hebben.',
    steps: ['Antwoord op onze mail met de foto\'s, of met een link naar uw map of advertentie.', 'We kijken de openbare gegevens en uw foto\'s na en mailen u dan de betaallink.', `Binnen ${H} uur na uw betaling, zodra alle foto's binnen zijn, krijgt u de film per mail.`],
    tick: 'Vink aan dat u de foto\'s mag gebruiken en dat de verkoper akkoord is.',
  } : {
    btn: 'Next: add the photos',
    note: 'Nothing is charged now. You only pay after we checked your photos.',
    steps: ['Reply to our email with the photos, or with a link to your folder or listing.', 'We check the public data and your photos, then email you the payment link.', `Within ${H} hours of your payment, once all photos are in, the film arrives by email.`],
    tick: 'Please tick that you may use the photos and that the seller agrees.',
  };
  return `<div class="full hfbox" id="f-house" hidden data-package="home_inside" data-next="${PATHS[nl ? 'sendNl' : 'send']}" data-btn="${esc(a.btn)}" data-note="${esc(a.note)}" data-tick="${esc(a.tick)}" data-steps="${esc(JSON.stringify(a.steps))}">
          <h3>${nl ? 'De foto\'s komen in de volgende stap' : 'The photos come in the next step'}</h3>
          <p>${nl ? 'U hebt nodig: foto\'s van elke kamer en van het huis van buiten. Een plattegrond met maten is niet verplicht.' : 'You need photos of each room and of the house outside. A floor plan with sizes is optional.'}</p>
          <p>${nl ? 'Staan ze al online? Zet dan hierboven de link naar uw advertentie of map.' : 'Already online? Put the link to your listing or cloud folder in the field above.'}</p>
          <label class="check" for="f-rights"><input id="f-rights" name="photoRights" type="checkbox" value="1"><span>${nl ? 'Ik mag deze foto\'s en dit plan gebruiken, en de verkoper gaat akkoord met deze film.' : 'I may use these photos and this plan, and the seller agrees to this film.'}</span></label>
          <p id="f-house-err" role="alert"></p>
        </div>`;
}

const ROOMS = {
  en: ['Living room', 'Kitchen', 'Dining room', 'Bedroom', 'Bathroom', 'Hall', 'Office', 'Laundry', 'Garage', 'Porch'],
  nl: ['Woonkamer', 'Keuken', 'Eetkamer', 'Slaapkamer', 'Badkamer', 'Hal', 'Bureau', 'Wasplaats', 'Garage', 'Terras'],
};
/** The page behind the personal link: house.js fills it once the server accepts the link. */
export function sendBody(nl) {
  const t = nl ? {
    wait: 'Even kijken…', noscript: 'Deze pagina heeft JavaScript nodig. Of antwoord op onze mail met de foto\'s.',
    rooms: 'De kamers', roomsP: `Foto's van elke kamer die in de film moet, hooguit ${R} kamers. Kies er gerust veel tegelijk.`, roomsB: 'Kies foto\'s van binnen',
    out: 'De buitenkant', outP: 'Liefst de vier kanten van het huis.', outB: 'Kies foto\'s van buiten',
    plan: 'De plattegrond', planP: PLAN_LINE.nl, planB: 'Kies de plattegrond', opt: 'niet verplicht',
    link: 'Of stuur een link', linkP: 'Staan de foto\'s in uw advertentie of in een map in de cloud? Plak hier de link. Zorg dat we de map zonder wachtwoord kunnen openen.',
    tips: 'Zo worden de foto\'s goed', done: 'Klaar, verstuur alles',
    priv: 'Alleen wij zien uw foto\'s, voor deze film. We halen de locatie eruit, bewaren ze versleuteld en wissen ze 60 dagen na de levering. Niet afgemaakt? Dan wissen we ze na 48 uur.', privL: 'Privacy',
  } : {
    wait: 'One moment…', noscript: 'This page needs JavaScript. Or reply to our email with the photos.',
    rooms: 'The rooms', roomsP: `Photos of each room you want in the film, up to ${R} rooms. You can pick many at once.`, roomsB: 'Choose photos of the inside',
    out: 'The outside', outP: 'All four sides of the house, if you can.', outB: 'Choose photos of the outside',
    plan: 'The floor plan', planP: PLAN_LINE.en, planB: 'Choose the floor plan', opt: 'optional',
    link: 'Or send a link', linkP: 'Are the photos on your listing page or in a cloud folder? Paste the link here. Make sure we can open the folder without a password.',
    tips: 'How to take the photos', done: 'That is everything, send it',
    priv: 'Only we see your photos, for this film. We remove the location from them, store them encrypted and delete them 60 days after delivery. Not finished? Then we delete them after 48 hours.', privL: 'Privacy',
  };
  const part = (kind, n, h, p, b, accept, many) => `<section class="hfpart" data-kind="${kind}">
          <h2><b>${n}</b>${h}${kind === 'plan' ? ` <small>${t.opt}</small>` : ''}</h2>
          <p>${p}${kind === 'room' ? ` <a href="#tips">${t.tips}</a>.` : ''}</p>
          <label class="btn${kind === 'plan' ? ' ghost' : ''} hfpick">${b}<input type="file" accept="${accept}"${many ? ' multiple' : ''}></label>
          <div class="hftiles"></div>
        </section>`;
  return `<section style="padding-top:30px">
  <div class="wrap two">
    <div id="house-send" data-lang="${nl ? 'nl' : 'en'}" data-email="${SITE.email}" data-rooms="${esc(JSON.stringify(ROOMS[nl ? 'nl' : 'en']))}">
      <noscript><p class="status err">${t.noscript}</p></noscript>
      <div id="hf-status" class="status" role="status" aria-live="polite">${t.wait}</div>
      <div id="hf-form" hidden>
        ${part('room', 1, t.rooms, t.roomsP, t.roomsB, 'image/*', true)}
        ${part('outside', 2, t.out, t.outP, t.outB, 'image/*', true)}
        ${part('plan', 3, t.plan, t.planP, t.planB, 'image/*,application/pdf', true)}
        <section class="hfpart form"><div class="full"><h2>${t.link}</h2><p id="hf-link-p">${t.linkP}</p><input id="hf-link" type="url" maxlength="500" placeholder="https://" aria-labelledby="hf-link-p"></div></section>
        <div class="hfdone"><div id="hf-sum" aria-live="polite"></div><button class="btn" type="button" id="hf-done">${t.done}</button></div>
      </div>
    </div>
    <aside class="aside">
      <h3 id="tips">${t.tips}</h3>
      ${tips(nl)}
      <p>${t.priv} <a href="${nl ? '/nl/privacy' : '/privacy'}">${t.privL}</a></p>
    </aside>
  </div>
</section>`;
}
