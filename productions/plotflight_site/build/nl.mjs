// The Dutch pages of plotflight.com, under /nl (29 Dec 2026): for estate agents, notaries and owners in Flanders and the
// Netherlands. Same design, the same parcels in their Dutch films and sheets (EXAMPLES_NL in config.mjs), same prices and Stripe links as the English site (PRICING in config.mjs is the only
// place with numbers; here only their Dutch names). build.mjs calls buildNl() with its own helpers.
// What may be said here comes from what be_flanders.py and nl_pdok.py really put on a sheet
// (docs/plotflight-regios-dec-2026.md, parts 2C, 2D and 5): never a P- or G-score, never "the information duty is done".
import { SITE, EXAMPLES, EXAMPLES_NL as FNL, HERO_NL, PRICING as P, HOUSE, HOUSE_PAGES, houseLive, legalDate, byId, ORDER_SAMPLE, packageGroups } from './config.mjs';
import { GUIDES_NL } from './guides-nl.mjs';
import { articleLd, breadcrumbLd } from './guides.mjs';
import { houseBlock, houseBody, houseBtn, houseFaq, houseFields, houseVideoLd, sendBody } from './house.mjs';

const DATE = '2026-12-29';
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const money = (n) => P.symbol + (Number.isInteger(n) ? String(n) : n.toFixed(2).replace('.', ','));
const LAND = byId('land').price, HOME = byId('home').price, KIT = P.kit.price, PLAN = P.plan;
const NAME = {
  land: ['Video van een perceel grond', 'Bouwgrond, landbouwgrond, weide of bos: de officiële perceelgrens op het gemeten terrein, met de feitenfiche'],
  home: ['Video van een woning en haar buurt', 'De woning in haar straat en omgeving op de luchtfoto, met de feitenfiche'],
  home_inside: ['Woningfilm, buiten en binnen', `Het perceel en zijn feiten van boven, het huis in 3D, dan tot ${HOUSE.maxRooms} kamers met uw eigen foto's. Binnen ${HOUSE.hours} uur na betaling, zodra alle foto's binnen zijn`],
};
const IF = (html) => (houseLive ? html : ''); // the house film: on the site only while it is live
const KIT_NAME = 'Beeldpakket', KIT_TEXT = '5 beelden zonder tekst, een teaser van 15 seconden en een vierkante versie, uit dezelfde vlucht';
const CITY = 'Praag, Tsjechië';

const DOLLAR = 'Alle prijzen zijn in Amerikaanse dollar; uw bank rekent het bedrag om naar euro.';
const LANGUAGE = 'De tekst in de film en op de fiche is in het Nederlands.';
const COVER = 'Vandaag maken we video\'s van percelen in Vlaanderen en in heel Nederland. In Wallonië en Brussel maakten we er nog geen: daar kijken we het perceel eerst na, en u betaalt niets als het niet lukt.';
const DUTY = 'De fiche vervult de informatieplicht niet. De P-score en de G-score staan er niet op: die haalt u uit het gratis overstromingsrapport op waterinfo.vlaanderen.be. Ook het bodemattest (OVAM), het stedenbouwkundig uittreksel (gemeente) en het EPC vraagt u zelf aan.';
const LIMIT = 'De grens op het beeld komt van het officiële kadasterplan en is geen opmeting door een landmeter.';

// Our three examples from here, in Dutch. Figures: EXAMPLES in config.mjs and the sheets themselves.
const EXNL = {
  zwalm: { kind: 'Landbouwgrond aan een beek', place: 'Zwalm, Oost-Vlaanderen', size: '2,73 ha', h: '2,73 hectare <i>langs de Zwalmbeek</i>', noun: 'het perceel van 2,73 ha in Zwalm',
    p: 'Vlakke landbouwgrond op 7 meter van de Zwalmbeek, met een weg aan twee kanten. Bijna een kwart is natuurgebied en een deel is van nature overstroombaar: de film toont waar.',
    facts: [['Oppervlakte', '2,73 ha', '27.342 m² volgens het kadasterplan · GRB, Digitaal Vlaanderen'],
      ['Breedte aan de weg', '≈ 315 m', 'Langs Gavelink en Zijpgrachtstraat · GRB, Digitaal Vlaanderen'],
      ['Overstromingskaarten', '61% op de kaart', 'Volgens de open kaarten van de VMM. Dat is niet de P-score of de G-score · VMM'],
      ['Bestemming', '76% agrarisch, 23% natuur', 'Gewestplan: landschappelijk waardevol agrarisch gebied en natuurgebied · Departement Omgeving']] },
  tieltwinge: { kind: 'Woning in een dorp', place: 'Tielt-Winge, Vlaams-Brabant', size: '1.186 m²', h: 'Een woning in <i>Tielt-Winge</i>', noun: 'een woning in Tielt-Winge',
    p: 'Een vrijstaande woning op een vlak perceel van 1.186 m², tussen huizen en velden. In deze film staan de huizen rechtop: hun hoogte komt uit de openbare lasermeting van 2013–2015. Nieuwere gebouwen blijven vlak.',
    facts: [['Oppervlakte', '1.186 m²', 'De woning staat op ongeveer 143 m² daarvan · GRB, Digitaal Vlaanderen'],
      ['Breedte aan de straat', '≈ 25 m', 'De straatnaam zetten we niet op deze pagina · GRB, Digitaal Vlaanderen'],
      ['Bestemming', 'Landelijk wonen', 'Gewestplan: woongebied met landelijk karakter · Departement Omgeving'],
      ['Overstromingskaarten', 'Niet op de kaart', 'Volgens de open kaarten van de VMM. Dat is niet de P-score of de G-score · VMM']] },
  beemster: { kind: 'Akker in de polder', place: 'Purmerend, Noord-Holland', size: '4,25 ha', h: '4,25 hectare <i>in de Beemster</i>', noun: 'het perceel van 4,25 ha in de Beemster',
    p: 'Vlakke akker in droogmakerij De Beemster, 4,0 meter onder NAP, met een sloot langs ongeveer 830 meter van de grens. Het hele perceel ligt in het UNESCO-werelderfgoed.',
    facts: [['Oppervlakte', '4,25 ha', '42.460 m² geregistreerd door het Kadaster · BRK, via PDOK'],
      ['Hoogte', '4,0 m onder NAP', 'Tussen −4,1 en −3,8 m NAP · AHN'],
      ['Breedte aan de weg', '≈ 235 m', 'Langs de Hobrederweg · NWB, Rijkswaterstaat'],
      ['Bestemming', 'Agrarisch', 'Op 99% van het perceel, volgens het bestemmingsplan (nu deel van het omgevingsplan) · Kadaster, via PDOK']] },
};
// Three from elsewhere in the strip, with their own caption in Dutch.
const ELSEWHERE = { crescent: ['Grond aan een meer', 'Putnam County, Florida'], bridger: ['Berggrond', 'Gallatin County, Montana'], blanco: ['Beboste heuvelflank', 'Blanco County, Texas'] };

const FAQ = [
  ['Hoe snel heb ik de video?', 'Binnen 24 uur na uw betaling, per mail. U betaalt pas nadat we uw perceel nagekeken hebben; dat duurt enkele uren. Een drone laten komen duurt meestal dagen of weken, door het weer, de afspraak met de piloot en soms een toelating om te vliegen.'],
  ['Is dit met een drone gefilmd?', 'Nee. We bouwen het terrein na in 3D met de officiële hoogtemetingen en leggen de officiële luchtfoto erop. Bomen en meestal ook huizen zijn een vlak deel van die foto. We verkopen het nooit als dronebeeld.'],
  ['In welke taal zijn de film en de fiche?', `In het Nederlands, voor elk perceel in Vlaanderen en Nederland. Hebt u een Engelse versie nodig, bijvoorbeeld voor een koper uit het buitenland? Zeg het bij de opmerkingen.`],
  ['Wat staat er op de feitenfiche?', 'In Vlaanderen: de oppervlakte volgens het kadasterplan, hoogte en helling, de breedte aan de weg, de bestemming (gewestplan en RUP), de open overstromingskaarten, natuur, erfgoed, voorkooprecht en waterlopen. In Nederland: de oppervlakte volgens het Kadaster, de hoogte ten opzichte van NAP, het bestemmingsplan, sloten en dijken, Natura 2000, erfgoed en de bodemkaart. Bij elk feit staat de bron.'],
  ['Is de informatieplicht daarmee in orde?', `Nee. ${DUTY}`],
  ['Hoe juist is de perceelgrens?', `${LIMIT} De oppervlakte in de akte kan anders zijn.`],
  ['Hoe oud is de luchtfoto?', 'We nemen de nieuwste openbare luchtfoto. Voor onze voorbeelden in Zwalm en de Beemster is die van 2026. Het jaar staat op de fiche. Wat daarna gebouwd of gekapt is, ziet u niet.'],
  ['Wat staat er niet in open data?', 'De eigenaar, hypotheken en erfdienstbaarheden (notaris of Kadaster), het kadastraal inkomen, vergunningen en de waarde. Dat zeggen we op de fiche. We vullen nooit zelf iets in.'],
  ['Wanneer betaal ik, en waarom in dollar?', `Pas nadat we bevestigd hebben dat we uw video kunnen maken. U krijgt dan een beveiligde betaallink van Stripe per mail. ${DOLLAR}`],
  ['Wat als de video niet goed is?', 'Zeg ons binnen 14 dagen na de levering wat er fout is. We maken de video opnieuw, of u krijgt uw geld terug.'],
];

const NAV = [['/nl#werkwijze', 'Werkwijze'], ['/nl#voorbeelden', 'Voorbeelden'], ['/nl#prijzen', 'Prijzen'], ['/nl#vragen', 'Vragen']];
const header = (path) => `<header class="site-head"><div class="wrap">
  <a class="logo" href="/nl" aria-label="${SITE.name} startpagina"><i></i><span>${SITE.name}</span></a>
  <nav aria-label="Hoofdmenu">${NAV.map(([h, t]) => `<a class="nl" href="${h}">${t}</a>`).join('')}<a class="lang" href="/" hreflang="en" lang="en" aria-label="English">EN</a><a class="order" href="/nl/bestellen"${path === '/nl/bestellen' ? ' aria-current="page"' : ''}>Bestellen</a>
  <details class="menu"><summary>Menu</summary><div class="drop">${[['/nl', 'Start'], ...NAV, ['/nl/bouwgrond-video', 'Bouwgrond'], ['/nl/landbouwgrond-video', 'Landbouwgrond'], ...GUIDES_NL.map((g) => [g.path, `Gids: ${g.nav.toLowerCase()}`]), ...(houseLive ? [[HOUSE_PAGES.nl, 'Woning']] : []), ['/nl/gratis-beeld', 'Gratis filmpje'], ['/nl/bestellen', 'Bestellen']].map(([h, t]) => `<a href="${h}">${t}</a>`).join('')}</div></details></nav>
</div></header>`;
const footer = () => `<footer><div class="wrap">
  <div class="fgrid">
    <div><a class="logo" href="/nl"><i></i><span>${SITE.name}</span></a>
      <p style="margin-top:14px;max-width:320px">3D-video's van grond en woningen, zonder drone, gemaakt van officiële openbare kaartgegevens. Binnen 24 uur na betaling per mail.${IF(' Woningen ook van binnen, met uw eigen foto\'s.')}</p>
      <p style="margin-top:14px"><a href="mailto:${SITE.email}">${SITE.email}</a></p></div>
    <div><h4>Aanbod</h4><ul>${NAV.map(([h, t]) => `<li><a href="${h}">${t}</a></li>`).join('')}<li><a href="/nl/bestellen">Bestellen</a></li><li><a href="/nl/gratis-beeld">Gratis filmpje</a></li></ul></div>
    <div><h4>${houseLive ? 'Grond en woningen' : 'Voor welke grond'}</h4><ul><li><a href="/nl/bouwgrond-video">Bouwgrond en bouwkavels</a></li><li><a href="/nl/landbouwgrond-video">Landbouwgrond</a></li>${IF(`<li><a href="${HOUSE_PAGES.nl}">Woningfilm, buiten en binnen</a></li>`)}</ul></div>
    <div><h4>Gidsen</h4><ul>${GUIDES_NL.map((g) => `<li><a href="${g.path}">${g.nav}</a></li>`).join('')}</ul></div>
    <div><h4>Meer zien</h4><ul><li><a href="/examples">Alle ${EXAMPLES.length} voorbeelden (Engels)</a></li></ul></div>
  </div>
  <div class="legal"><span>© 2026 ${SITE.name} · uitgebaat door ${SITE.operator}, ${CITY}</span><span><a href="/nl/voorwaarden">Voorwaarden</a> · <a href="/nl/privacy">Privacy</a></span></div>
</div></footer>`;

for (const [s, e] of Object.entries(FNL)) for (const k of ['wide', 'tall']) if (!/\/\w+\.mp4$/.test(e[k])) throw new Error(`EXAMPLES_NL.${s}.${k} in config.mjs has no file name yet: upload the Dutch film first`);

export function buildNl({ page: basePage, exImg, tallSet, IMAGES, EX, faqLd, ORG }) {
  const page = (path, meta, body, opts) => basePage(path, { image: IMAGES[HERO_NL].og, ...meta, lang: 'nl', header, footer, date: meta.date ?? DATE }, body, opts);
  const order = (pkg) => (pkg === 'preview' ? '/nl/gratis-beeld#ask' : `/nl/bestellen?package=${pkg}`);
  const previewBtn = `<a class="btn ghost" href="${order('preview')}">Vraag een gratis filmpje</a>`;
  const landBtn = `<a class="btn" href="${order('land')}">Bestel een video · ${money(LAND)}</a>`;
  const altOf = (s) => `Luchtbeeld in 3D van ${EXNL[s].noun}, met de perceelgrens als lichte lijn`;
  const film = (s, key = 'wide') => { const [src, w, h] = IMAGES[s].posterNl; return `<video data-ex="${s}" controls preload="none" playsinline poster="${src}" width="${w}" height="${h}" aria-label="${esc(`Video van ${EXNL[s].noun}, liggend 16:9`)}"><source src="${FNL[s][key]}" type="video/mp4"></video>`; };
  const facts = (s) => `<div class="facts">${EXNL[s].facts.map(([k, v, d]) => `<div class="fact"><div class="k">${k}</div><div class="v">${v}</div><div class="s">${d}</div></div>`).join('')}</div>`;
  const phead = ({ crumb, eyebrow, h1, lede, art }) => `<div class="phead">
  ${exImg(art, { cls: 'bg', lazy: false })}
  <div class="wrap">
    <div class="crumbs"><a href="/nl">Start</a> / ${crumb}</div>
    <div class="eyebrow" style="margin-top:14px">${eyebrow}</div>
    <h1>${h1}</h1>
    <p class="lede">${lede}</p>
  </div>
</div>`;
  const finalCta = (art) => `<div class="final">
  ${exImg(art, { sizes: '(max-width:760px) 230vw, 100vw' })}
  <div class="wrap"><h2>Uw grond of woning,<br><i>van boven gezien</i>.</h2><p>Stuur ons het adres of het perceelnummer. We kijken het binnen enkele uren na en u betaalt pas nadat we bevestigd hebben dat we de video kunnen maken.</p><div class="btns">${landBtn}${previewBtn}</div><p style="font-size:15px;margin-top:16px">Prijs in Amerikaanse dollar; uw bank rekent om naar euro.</p></div>
</div>`;
  const exSection = (s, i, id = s) => `<section class="ex${i % 2 ? '' : ' alt'}" id="${id}">
  <div class="wrap">
    <div class="head2"><div><div class="eyebrow">${EXNL[s].place} · ons eigen voorbeeld</div><h2 class="mt">${EXNL[s].h}.</h2></div><p>${EXNL[s].p}</p></div>
    <div class="exgrid">
      <div>
        <div class="cinema">${film(s)}<span class="lbl">Voorbeeld · ${EXNL[s].size}</span></div>
        <div class="btns">${FNL[s].sheet ? `<a class="btn" href="${FNL[s].sheet}">Open de fiche (PDF)</a>` : `<a class="btn" href="${order('home')}">Bestel een woningvideo · ${money(HOME)}</a>`}<a class="btn ghost" href="${FNL[s].tall}">Staande versie 9:16</a></div>${FNL[s].sheet ? '' : '<p class="onreq">De fiche van deze woning staat hier niet: ze noemt het adres. We tonen van een woning alleen de gemeente.</p>'}
      </div>
      <div>${facts(s)}</div>
    </div>
  </div>
</section>`;
  const faqHtml = (items) => items.map(([q, a]) => `<div class="qa"><h3>${q}</h3><p>${a}</p></div>`).join('\n');
  const pageLd = (path, name, description) => ({ '@context': 'https://schema.org', '@type': 'WebPage', name, description, url: SITE.base + path, inLanguage: 'nl', isPartOf: { '@type': 'WebSite', name: SITE.name, url: SITE.base + '/' }, publisher: ORG });
  const service = (path, name, description) => ({ '@context': 'https://schema.org', '@type': 'Service', name, description, url: SITE.base + path, serviceType: '3D-video van percelen grond en woningen', provider: ORG,
    areaServed: [{ '@type': 'AdministrativeArea', name: 'Vlaanderen' }, { '@type': 'Country', name: 'Nederland' }],
    offers: { '@type': 'AggregateOffer', priceCurrency: P.currency, lowPrice: Math.min(...P.private.map((p) => p.price)), highPrice: Math.max(...P.bundles.map((b) => b.price)) } });

  // ---------- start ----------
  const row = (id, name, small, price, label = 'Bestel') => `<div class="pr"><span>${name}<small>${small}</small></span><span class="p"><b>${price}</b><a class="go" href="${order(id)}">${label}</a></span></div>`;
  const strip = ['beemster', 'tieltwinge', 'crescent', 'zwalm', 'bridger', 'blanco'];
  const tile = (s) => { const [kind, place, href] = EXNL[s] ? [EXNL[s].kind, `${EXNL[s].size} · ${EXNL[s].place}`, `/nl#${s}`] : [ELSEWHERE[s][0], ELSEWHERE[s][1], `/examples#${s}`];
    return `<a href="${href}">${exImg(s, { sizes: '(max-width:760px) 72vw, 34vw', alt: EXNL[s] ? altOf(s) : `Luchtbeeld in 3D: ${kind.toLowerCase()} in ${place}`, extra: ` style="object-position:50% ${Math.round((EX[s].focus?.[1] ?? 0.5) * 100)}%"` })}<span class="capn"><b>${kind}</b>${place}</span></a>`; };
  page('/nl', {
    title: `3D-video van uw grond of woning, zonder drone — ${SITE.name}`,
    desc: `Video van grond of een woning te koop: in 3D van boven gezien, met een feitenfiche die elke bron noemt. Vlaanderen en Nederland, binnen 24 uur na betaling.`,
    priority: 0.9,
    ld: [service('/nl', `${SITE.name} perceelvideo`, '3D-video van een perceel grond of een woning uit officiële openbare kaartgegevens, met een feitenfiche van één pagina.'), faqLd(FAQ)],
  }, `<div class="hero">
  <picture>
    <source media="(max-width:700px)" srcset="${tallSet(HERO_NL)}" sizes="100vw" width="${IMAGES[HERO_NL].tall.at(-1)[0]}" height="${IMAGES[HERO_NL].tall.at(-1)[1]}">
    ${exImg(HERO_NL, { alt: altOf(HERO_NL), lazy: false, extra: ' fetchpriority="high"' })}
  </picture>
  <div class="tag"><b>Voorbeeld</b>${EXNL[HERO_NL].place}<br>${EXNL[HERO_NL].size}</div>
  <div class="copy"><div class="wrap">
    <h1>Uw grond of woning<br>van boven.<br><i>Per mail, 24&nbsp;uur na&nbsp;betaling.</i></h1>
    <div class="side"><span class="fast">Geen drone · geen plaatsbezoek</span>Een foto vanaf de straat toont gras. Onze 3D-video toont waar de grens loopt, hoe het terrein ligt en welke weg erlangs gaat. Met een feitenfiche waarop bij elk feit de bron staat.
      <div class="btns"><a class="btn" href="/nl/gratis-beeld#ask">Eerst uw eigen perceel zien · gratis</a><a class="btn ghost" href="${order('land')}">Bestel een video · ${money(LAND)}</a></div>
      <p class="sub">Vlaanderen en Nederland · u betaalt pas na onze controle · prijs in Amerikaanse dollar${IF(`<br>Verkoopt u een huis? <a href="${HOUSE_PAGES.nl}">Wij tonen het ook van binnen</a>, met uw foto's`)}</p></div>
  </div></div>
</div>

<div class="kinds">
  <div class="wrap kh"><div class="eyebrow">Elke soort grond</div><p>Van een akker in de polder tot een woning in een dorp: echte percelen, gemaakt van openbare gegevens alleen. <a href="/examples">Alle ${EXAMPLES.length} voorbeelden (Engels) →</a></p></div>
  <div class="strip" style="--cols:3">
    ${strip.map(tile).join('\n    ')}
  </div>
</div>
${IF(houseLive && houseBlock(true, { id: 'woningfilm' }) + '\n')}
<section class="alt" id="werkwijze">
  <div class="wrap">
    <div class="head2"><div><div class="eyebrow">Werkwijze</div><h2 class="mt">U stuurt een adres.<br>Wij sturen een <i>film</i>.</h2></div><p>Een drone laten komen duurt meestal dagen of weken: het weer, de afspraak met de piloot, soms een toelating. Wij werken met de officiële kaartgegevens, dus er hoeft niets te vliegen.</p></div>
    <div class="steps four">
      <div class="step"><div class="n">1</div><h3>U stuurt het perceel</h3><p>Het adres of het kadastrale perceelnummer, en de gemeente.</p></div>
      <div class="step"><div class="n">2</div><h3>Wij kijken het na</h3><p>Binnen enkele uren weten we of de gegevens goed genoeg zijn. Zo ja, dan mailen we u de betaallink. Zo nee, dan betaalt u niets.</p></div>
      <div class="step"><div class="n">3</div><h3>Wij maken de film</h3><p>Kadasterplan, hoogtemeting, luchtfoto, bestemming en water: alles uit de officiële bronnen van Vlaanderen of Nederland.</p></div>
      <div class="step"><div class="n">4</div><h3>U krijgt hem per mail</h3><p>Binnen 24 uur na uw betaling: liggend voor uw advertentie, staand voor sociale media, en de feitenfiche als pdf.</p></div>
    </div>
  </div>
</section>

<section class="tight" id="voorbeelden">
  <div class="wrap">
    <div class="eyebrow">Voorbeelden uit Vlaanderen en Nederland</div><h2 class="mt">Kijk <i>zelf</i>.</h2>
    <p class="limit" style="max-width:820px;margin-top:24px;color:var(--sand-2);font-size:18px">Deze films maakten we zelf, van openbare gegevens en zonder plaatsbezoek. Het zijn geen opdrachten van klanten. ${LIMIT}</p>
  </div>
</section>
${['zwalm', 'tieltwinge', 'beemster'].map((s, i) => exSection(s, i)).join('\n')}

<section id="fiche">
  <div class="wrap split">
    <div class="intro"><div class="eyebrow">De feitenfiche</div><h2 class="mt">Bij elk feit<br><i>de bron</i>.</h2><p>Eén pagina bij elke video. Oppervlakte, hoogte en helling, breedte aan de weg, bestemming, water, natuur en erfgoed. Staat iets niet in open data, dan zegt de fiche dat, en waar u het opvraagt.</p><p>${DUTY}</p><div class="btns"><a class="btn" href="${FNL.zwalm.sheet}">Bekijk de fiche van Zwalm (PDF)</a></div></div>
    <a href="${FNL.zwalm.sheet}" aria-label="Open de fiche van het voorbeeld in Zwalm als pdf" style="display:block;background:#fff;padding:10px;border-radius:6px;box-shadow:0 18px 50px rgba(0,0,0,.45);max-width:460px;justify-self:end"><img src="/img/fiche-zwalm.jpg" alt="De feitenfiche van het perceel in Zwalm: één pagina met een kaart, de hellingen en de bron van elk feit" loading="lazy" width="911" height="1288" style="display:block;width:100%;height:auto"></a>
  </div>
</section>

<section class="alt" id="prijzen">
  <div class="wrap">
    <div class="eyebrow">Prijzen</div><h2 class="mt">Eén perceel, of <i>uw hele aanbod</i>.</h2>
    <p style="margin-top:22px;max-width:760px;color:var(--sand);font-size:18px">${DOLLAR}</p>
    <div class="cols">
      <div class="pc dense">${exImg('tieltwinge', { sizes: '(max-width:860px) 100vw, 50vw' })}
        <h3>Eén pand of perceel</h3><div class="who">Voor eigenaars, en voor kantoren die eerst willen proberen</div>
        ${P.private.map((p) => row(p.id, ...NAME[p.id], money(p.price))).join('')}
        <div class="pr addon"><span>+ ${KIT_NAME}<small>${KIT_TEXT} · bij een losse bestelling</small></span><span class="p"><b>+${money(KIT)}</b></span></div>
      </div>
      <div class="pc dense">${exImg('beemster', { sizes: '(max-width:860px) 100vw, 50vw' })}
        <h3>Kantoren</h3><div class="who">Voor makelaars, notarissen en ontwikkelaars · uw logo op elke video</div>
        <div class="pr plan"><span><em class="tagline">Elke maand</em>Kantoorplan: ${PLAN.count} video's per maand<small>Telkens met feitenfiche en uw logo · elk binnen 24 uur nadat u het adres stuurt · op elk moment opzegbaar, de betaalde maand blijft van u</small></span><span class="p"><b>${money(PLAN.price)}<small>/mnd</small></b><a class="go" href="${order(PLAN.id)}">Start</a></span></div>
        ${P.bundles.map((b) => row(b.id, `${b.count} video's`, `${money(b.price / b.count)} per perceel · grond of woningen`, money(b.price))).join('')}
        <div class="pr custom"><span>Meer dan ${P.bundles.at(-1).count} video's<small>Prijs op maat</small></span><span class="p"><b>Op aanvraag</b><a class="go" href="${order('custom')}">Vraag</a></span></div>
      </div>
    </div>
    <div class="notes3"><div><b>Eerst de controle</b>We kijken uw perceel na. U betaalt pas nadat we bevestigd hebben dat we de video kunnen maken.</div><div><b>Startprijs</b>Deze prijzen gelden voor onze eerste 20 klanten.</div><div><b>Geld terug</b>Is de video niet goed? We maken hem opnieuw, of u krijgt uw geld terug.</div></div>
  </div>
</section>

<section id="wie">
  <div class="wrap">
    <div class="head2"><div><div class="eyebrow">Voor wie</div><h2 class="mt">Voor wie <i>grond of een woning verkoopt</i>.</h2></div><p>${COVER}</p></div>
    <div class="cards">
      <a class="card" href="/nl/bouwgrond-video"><h3>Makelaars en notarissen</h3><p>Een bouwgrond of bouwkavel waar op een gewone foto weinig aan te zien is.</p><span class="more">Video van bouwgrond →</span></a>
      <a class="card" href="/nl/landbouwgrond-video"><h3>Landbouwgrond</h3><p>De omtrek, de sloten en beken, de weg en de bestemming in één film.</p><span class="more">Video van landbouwgrond →</span></a>
      <a class="card" href="${order('land')}"><h3>Eigenaars</h3><p>U verkoopt zelf een perceel en wilt kopers tonen wat ze op een kaart niet zien.</p><span class="more">Bestel één video →</span></a>
      <a class="card" href="/nl/gratis-beeld"><h3>Eerst proberen</h3><p>Een filmpje van 6 seconden van uw eigen perceel, met watermerk. Gratis en zonder betaling.</p><span class="more">Gratis filmpje →</span></a>
    </div>
    <p style="margin-top:26px;color:var(--sand-2)">Verkoopt u zelf? Lees onze gidsen: ${GUIDES_NL.map((g) => `<a href="${g.path}" style="color:var(--gold)">${g.nav.toLowerCase()}</a>`).join(' en ')}.</p>
  </div>
</section>

<section class="alt" id="vragen">
  <div class="wrap faqgrid">
    <div><div class="eyebrow">Vragen</div><h2 class="mt">Goed om<br>te <i>weten</i>.</h2><p style="color:var(--sand-2);margin-top:20px;max-width:320px">Staat uw vraag er niet bij? Mail ons op <span style="user-select:all">${SITE.email}</span>.</p></div>
    <div>${faqHtml(FAQ)}</div>
  </div>
</section>

${finalCta('zwalm')}`);

  // ---------- landing pages ----------
  const asideNl = `<aside class="aside">
      <h3>Kort</h3>
      <ul>
        <li><b>Prijs</b> · ${money(LAND)} per perceel, 10 voor ${money(P.bundles[0].price)}. ${DOLLAR}</li>
        <li><b>${KIT_NAME}</b> · +${money(KIT)}: ${KIT_TEXT}</li>
        <li><b>Snel</b> · binnen 24 uur na uw betaling per mail</li>
        <li><b>Zonder risico</b> · u betaalt pas na onze controle; niet goed is opnieuw of geld terug</li>
        <li><b>Taal</b> · ${LANGUAGE}</li>
      </ul>
      <div class="btns">${landBtn}${previewBtn}</div>
    </aside>`;
  const landing = ({ path, title, desc, crumb, h1, lede, art, end, examples, body, faq, name }) => page(path, { title, desc, priority: 0.8, image: IMAGES[art].og, ld: [service(path, name, desc), faqLd(faq)] },
    `${phead({ crumb, eyebrow: 'Vlaanderen en Nederland', h1, lede, art })}
${examples}
<section>
  <div class="wrap two">
    <div class="prose">${body}<h2>Vragen</h2>${faq.map(([q, a]) => `<h3>${q}</h3><p>${a}</p>`).join('')}</div>
    ${asideNl}
  </div>
</section>
${finalCta(end)}`);

  landing({
    path: '/nl/bouwgrond-video', name: 'Video van bouwgrond', crumb: 'Bouwgrond', art: 'zwalm', end: 'beemster',
    title: `Video van bouwgrond of bouwkavel te koop — ${SITE.name}`,
    desc: `Bouwgrond video voor makelaars en notarissen: het perceel in 3D, met grens, breedte aan de straat en bestemming. ${money(LAND)}, binnen 24 uur na betaling.`,
    h1: 'Video van <i>bouwgrond</i>.',
    lede: 'Een lege bouwgrond ziet er op een foto uit als gras. In onze 3D-video ziet een koper de perceelgrens, de breedte aan de straat, de hoogteverschillen en de buurt.',
    examples: `<section class="tight"><div class="wrap"><p style="max-width:820px;padding:16px 18px;border-left:2px solid var(--gold);background:var(--earth);font-size:17px">We hebben nog geen eigen voorbeeld van een bouwgrond. Hieronder staat wat er het dichtst bij komt: een bebouwd perceel van 1.186 m² in een dorp in Vlaams-Brabant. Een bouwgrond maken we op dezelfde manier. Wilt u die van u eerst zien? <a href="/nl/gratis-beeld" style="color:var(--gold)">Vraag een gratis filmpje</a>.</p></div></section>
${exSection('tieltwinge', 0, 'film')}`,
    body: `<h2>Wat de koper <i>ziet</i>.</h2>
      <ul>
        <li><strong>Waar het perceel ligt</strong>: eerst de streek en de dichtstbijzijnde kern, dan het perceel zelf</li>
        <li><strong>De grens en de maten</strong>: de oppervlakte in m² en de breedte aan de straat, op het terrein getekend</li>
        <li><strong>Het reliëf</strong>: vlak of hellend, uit de officiële lasermeting van het terrein</li>
        <li><strong>De bestemming</strong>: in Vlaanderen het gewestplan of het RUP, in Nederland het bestemmingsplan (nu deel van het omgevingsplan)</li>
        <li><strong>De open overstromingskaarten</strong> in Vlaanderen, als achtergrond</li>
      </ul>
      <h2>Voor makelaars en <i>notarissen</i>.</h2>
      <p>U hoeft niemand te sturen en geen vlucht te plannen. Stuur het adres of het perceelnummer. U krijgt een liggende film voor uw website en de advertentie, een staande voor sociale media en een feitenfiche met de bron van elk feit. Bij het kantoorplan en de bundels staat uw logo op de video.</p>
      <h2>Wat u <i>zelf</i> nog doet.</h2>
      <p>${DUTY}</p>
      <p>Bouwvoorschriften, vergunningen en de voorwaarden van een verkaveling staan niet in de film. Die vraagt u bij de gemeente. In Nederland zijn de regels in het Omgevingsloket bindend. ${LIMIT}</p>
      <p>${COVER}</p>
      <p>Verkoopt u zelf? Onze gids <a href="/nl/gids/bouwgrond-verkopen">bouwgrond verkopen</a> gaat stap voor stap door de papieren, de grens en de advertentie.</p>`,
    faq: [
      ['Is een bouwgrond hetzelfde als een bouwkavel?', 'Ja. In Vlaanderen zegt men bouwgrond, in Nederland bouwkavel. We maken beide, met de officiële gegevens van het land waar het perceel ligt.'],
      ['Kan de film tonen welk huis er mag komen?', 'Nee. We tekenen geen gebouw dat er niet staat en we beloven niet wat er gebouwd mag worden. We tonen het perceel zoals het in de officiële gegevens staat.'],
      ['Kan een verkaveling met verschillende loten?', 'Ja, met één video per lot, als elk lot al een eigen perceel op het kadasterplan is. Vanaf 10 video\'s is er een bundelprijs. Staan de nieuwe loten nog niet op het plan, laat het ons dan weten bij de opmerkingen: we zeggen u vooraf of het kan.'],
      ['Mag ik de video in mijn advertentie zetten?', 'Ja, op uw website, op vastgoedsites, op sociale media en in advertenties voor dat perceel. De muziek is daarvoor gelicentieerd.'],
    ],
  });
  landing({
    path: '/nl/landbouwgrond-video', name: 'Video van landbouwgrond', crumb: 'Landbouwgrond', art: 'beemster', end: 'zwalm',
    title: `Video van landbouwgrond te koop — ${SITE.name}`,
    desc: `Akker, weide of polderperceel te koop? Een 3D-video met perceelgrens, hectares, water en bestemming, plus een fiche met bronnen. ${money(LAND)}, zonder drone.`,
    h1: 'Video van <i>landbouwgrond</i>.',
    lede: 'Vanaf de weg ziet een koper alleen de eerste meters van een akker. Van boven is het hele perceel te zien: de vorm, de hectares, het water en de weg erlangs.',
    examples: `${exSection('zwalm', 0)}
${exSection('beemster', 1)}`,
    body: `<h2>Wat er op film en fiche <i>staat</i>.</h2>
      <div class="scroll"><table class="tbl">
        <tr><th></th><th>Vlaanderen</th><th>Nederland</th></tr>
        <tr><td>Grens en oppervlakte</td><td>Kadasterplan (GRB)</td><td>Kadastrale kaart (BRK), met de geregistreerde oppervlakte</td></tr>
        <tr><td>Hoogte en helling</td><td>Hoogtemodel Vlaanderen, in TAW</td><td>AHN, in NAP</td></tr>
        <tr><td>Bestemming</td><td>Gewestplan en RUP</td><td>Bestemmingsplan (nu deel van het omgevingsplan)</td></tr>
        <tr><td>Water</td><td>Waterlopen en de open overstromingskaarten van de VMM</td><td>Sloten, waterschap, dijken en hun beschermingszones</td></tr>
        <tr><td>Natuur</td><td>VEN, Natura 2000, beschermd grasland</td><td>Natura 2000</td></tr>
        <tr><td>Verder</td><td>Voorkooprecht, erfgoed, landbouwstreek</td><td>Geregistreerd gewas, bodemkaart, erfgoed</td></tr>
      </table></div>
      <p style="margin-top:18px">De film toont de belangrijkste feiten, één voor één. De fiche geeft ze allemaal, telkens met de bron.</p>
      <h2>Wat er <i>niet</i> op staat.</h2>
      <p>Pacht, erfdienstbaarheden, hypotheken en de eigenaar staan niet in open data: die gaat u na bij de notaris of het Kadaster. We geven ook geen schatting van de waarde.</p>
      <p>${DUTY}</p>
      <p>${LIMIT} ${COVER}</p>
      <p>Is de grond verpacht, of wilt u weten welke papieren u nodig hebt? Lees onze gids <a href="/nl/gids/landbouwgrond-verkopen">landbouwgrond verkopen</a>.</p>`,
    faq: [
      ['Kan één video meer dan één perceel tonen?', 'Liggen de percelen aan elkaar en verkoopt u ze samen, geef dan alle perceelnummers op bij de opmerkingen. We zeggen u vooraf of het in één video kan.'],
      ['Ziet men welk gewas er staat?', 'Op de luchtfoto ziet u het perceel zoals het die dag was. In Nederland staat ook het geregistreerde gewas op de fiche.'],
      ['Toont de film of het perceel verpacht is?', 'Nee. Pacht staat niet in open data. Zet het in uw advertentie, of geef het ons door bij de opmerkingen.'],
      ['Werkt het ook voor bos of weide?', 'Ja. Bomen zijn dan een vlak deel van de luchtfoto; het terrein eronder is echt gemeten.'],
    ],
  });

  // ---------- guides ----------
  for (const g of GUIDES_NL) page(g.path, {
    title: g.title, desc: g.desc, priority: 0.7, date: g.date, image: IMAGES[g.art].og,
    ld: [articleLd({ base: SITE.base, path: g.path, headline: g.headline, desc: g.desc, image: IMAGES[g.art].og, org: ORG, lang: 'nl' }), breadcrumbLd(SITE.base, [['/nl', 'Start'], [g.path, g.nav]]), faqLd(g.faq)],
  }, `${phead({ crumb: g.nav, eyebrow: g.eyebrow, h1: g.h1, lede: g.lede, art: g.art })}
<section style="padding-top:30px">
  <div class="wrap two">
    <div class="prose">${g.body}<h2>Vragen</h2>${g.faq.map(([q, x]) => `<h3>${q}</h3><p>${x}</p>`).join('')}${g.bronnen}${g.note ? `<p class="cov">Hieronder staat een van onze eigen films. ${g.note}</p>` : ''}</div>
    ${asideNl.replace('</aside>', `<p>Lees ook: <a href="${g.next[0]}">${g.next[1]}</a>${GUIDES_NL.filter((o) => o !== g).map((o) => ` · <a href="${o.path}">${o.nav}</a>`).join('')}</p>\n    </aside>`)}
  </div>
</section>
${exSection(g.film, 0, 'film')}
${finalCta(g.end)}`);

  // ---------- order ----------
  const options = [
    ...P.private.map((p) => [p.id, `${NAME[p.id][0]}: ${money(p.price)}`, p.price, '']),
    [PLAN.id, `Kantoorplan, ${PLAN.count} video's per maand: ${money(PLAN.price)} per maand`, PLAN.price, 'maand'],
    ...P.bundles.map((b) => [b.id, `Bundel van ${b.count} video's: ${money(b.price)}`, b.price, '']),
    ['custom', `Meer dan ${P.bundles.at(-1).count} video's: prijs op maat`, '', ''],
    ['preview', 'Gratis filmpje en beeld met watermerk', 0, ''],
  ];
  const roles = [['private_seller', 'Eigenaar, ik verkoop zelf'], ['agent', 'Makelaar of immokantoor'], ['notary', 'Notaris'], ['investor', 'Ontwikkelaar of belegger'], ['other', 'Iets anders']];
  const countries = [['Belgium', 'België (Vlaanderen)'], ['Netherlands', 'Nederland'], ['Other (tell us in the notes)', 'Ander land (zeg het bij de opmerkingen)']];
  const opt = (list) => list.map(([v, t]) => `<option value="${v}">${t}</option>`).join('');
  page('/nl/bestellen', {
    title: `Bestel een video van uw perceel of woning — ${SITE.name}`,
    desc: `Bestel een 3D-video van uw grond of woning. We kijken uw perceel binnen enkele uren na en u betaalt pas na onze bevestiging. Binnen 24 uur per mail.`,
    priority: 0.9, ld: [pageLd('/nl/bestellen', 'Bestel een video van uw perceel', 'Bestelformulier voor een 3D-video van een perceel grond of een woning.')],
  }, `${phead({ crumb: 'Bestellen', eyebrow: 'Bestellen', h1: 'Om welk <i>perceel</i> gaat het?', lede: 'U krijgt een 3D-film van uw eigen perceel of woning en een feitenblad met de bron bij elk feit, op basis van officiële openbare gegevens. We kijken uw perceel eerst na en mailen u binnen enkele uren. U betaalt pas nadat we bevestigd hebben dat we de video kunnen maken. Daarna is hij er binnen 24 uur.', art: 'zwalm' })}
<section style="padding-top:30px">
  <div class="wrap two">
    <div>
      ${ORDER_SAMPLE({ film: '/img/ex/zwalm-640.jpg', filmAlt: '3D-beeld van een landbouwperceel in Zwalm met de perceelgrens', filmUrl: '/nl#zwalm', filmCap: '<b>De film</b> · bekijk deze', sheet: '/img/fiche-zwalm.jpg', sheetSize: [911, 1288], sheetAlt: 'Feitenblad van hetzelfde perceel, met een kaart en de bron van elk feit', sheetUrl: FNL.zwalm.sheet, sheetCap: '<b>Het feitenblad</b> · open de pdf', free: 'Liever eerst uw eigen perceel zien? <a href="/nl/gratis-beeld">Vraag een gratis filmpje</a>: binnen 24 uur per mail, zonder te betalen.', label: 'Wat u krijgt, getoond met een voorbeeld in Zwalm' })}
      <div id="order-status" class="status" role="status" aria-live="polite" hidden></div>
      <form id="order-form" class="form" novalidate data-lang="nl" data-api="${SITE.orderApi}" data-email="${SITE.email}">
        <div><label for="f-name">Naam</label><input id="f-name" name="name" autocomplete="name" required maxlength="120"></div>
        <div><label for="f-email">E-mail</label><input id="f-email" name="email" type="email" autocomplete="email" required maxlength="200"></div>
        <div><label for="f-role">U bent <small>(niet verplicht)</small></label><select id="f-role" name="role"><option value="">Kies…</option>${opt(roles)}</select></div>
        <div><label for="f-country">Land van het perceel</label><select id="f-country" name="country" required><option value="">Kies…</option>${opt(countries)}</select></div>
        <div class="full"><label for="f-address">Adres of perceelnummer</label><input id="f-address" name="address" required maxlength="300" placeholder="Straat en nummer, of het kadastrale perceelnummer"><div class="hint">Geen huisnummer? Geef het perceelnummer. In Vlaanderen staat het op Geopunt en op het kadastraal uittreksel, in Nederland bij het Kadaster.</div></div>
        <div><label for="f-county">Gemeente</label><input id="f-county" name="county" maxlength="120" placeholder="bv. Zwalm"></div>
        <div><label for="f-listing">Link naar de advertentie <small>(mag leeg${IF(', of een map met foto\'s')})</small></label><input id="f-listing" name="listingUrl" type="url" maxlength="500" placeholder="https://"></div>
        <div class="full"><label for="f-package">Pakket</label><select id="f-package" name="package" required>${packageGroups(options, 'Eén perceel of woning', 'Voor kantoren: meerdere video\'s')}</select>
          <div class="hint">${DOLLAR}</div>
          <div class="hint" id="f-preview-note" hidden>Een filmpje van 6 seconden en één beeld van uw grond of woning van boven, met watermerk, binnen 24 uur per mail. Gratis, zonder betaling. Hooguit ${P.preview.perDay} per dag.</div></div>
${IF(`        ${houseLive && houseFields(true)}\n`)}        <div class="full" id="f-kit-row"><label class="check" for="f-kit"><input id="f-kit" name="kit" type="checkbox" value="1" data-price="${KIT}" data-for="${P.kit.for.join(' ')}"><span><strong style="color:var(--sand)">Voeg het beeldpakket toe, +${money(KIT)}</strong>: ${KIT_TEXT}.</span></label></div>
        <div class="full"><label for="f-notes">Opmerkingen <small>(mag leeg)</small></label><textarea id="f-notes" name="notes" maxlength="2000" placeholder="Wat moeten we weten? Bijvoorbeeld de sterke punten, de toegangsweg of meer perceelnummers."></textarea></div>
        <div class="hp" aria-hidden="true"><label for="f-web">Laat dit leeg</label><input id="f-web" name="website" tabindex="-1" autocomplete="off"></div>
        <div class="full"><label class="check" for="f-consent"><input id="f-consent" name="consent" type="checkbox" required><span>U mag mij mailen over deze aanvraag. (We gebruiken uw gegevens alleen daarvoor; lees onze <a href="/nl/privacy" style="color:var(--gold)">privacyverklaring</a>.)</span></label></div>
        <div class="full submitrow"><button class="btn" type="submit" id="f-submit">Verstuur mijn bestelling</button><span class="total" id="f-total" aria-live="polite" data-symbol="${P.symbol}"></span></div>
        <div class="full"><p class="hint" id="f-paynote">Er wordt nu niets aangerekend: u betaalt pas nadat we bevestigd hebben dat we de video kunnen maken.</p><p class="hint"><b>Wie zit hierachter?</b> ${SITE.name} is van ${SITE.operator} in Praag, Tsjechië. U betaalt op een beveiligde pagina van Stripe, en klopt de video niet, dan maken we hem opnieuw of krijgt u uw geld terug. Een vraag, of lukt het formulier niet? Mail ons op <span style="user-select:all;color:var(--sand)">${SITE.email}</span>.</p></div>
      </form>
    </div>
    <aside class="aside">
      <h3>Wat er daarna gebeurt</h3>
      <ul>
        <li><b>Meteen</b> · een bevestiging per mail met uw bestelnummer</li>
        <li><b>Binnen enkele uren</b> · we kijken uw perceel na en mailen u</li>
        <li><b>U betaalt</b> · pas als we de video kunnen maken, via de link van Stripe in die mail</li>
        <li><b>Binnen 24 uur na betaling</b> · de video in twee formaten en de feitenfiche in uw mailbox</li>
${IF(`        <li><b>Woningfilm met binnendeel</b> · u voegt uw foto's toe in de volgende stap; de film is er binnen ${HOUSE.hours} uur na betaling, zodra alle foto's binnen zijn</li>\n`)}        <li><b>Niet goed?</b> · zeg het binnen 14 dagen: opnieuw, of uw geld terug</li>
      </ul>
      <p>${COVER}</p>
      <p>Twijfelt u nog? Vraag eerst een <a href="/nl/gratis-beeld">gratis filmpje</a>.</p>
      <p>Lees ook onze <a href="/nl/voorwaarden">voorwaarden</a>.</p>
    </aside>
  </div>
</section>`, { scripts: '<script src="/js/order.js" defer></script>' });

  // ---------- free still ----------
  const pvFaq = [
    ['Is het echt gratis?', 'Ja. U betaalt niets, maakt geen account en hoeft niets te bestellen.'],
    ['Kan het ook voor een woning?', 'Ja. U ziet de woning van boven, op haar perceel, met de omtrek erop. Daken en bomen horen bij de luchtfoto, en het filmpje toont niets van binnen.'],
    ['Staan er gegevens over mijn perceel op?', 'Nee. U ziet uw grond of woning van boven en de omtrek. De feiten, zoals de breedte aan de weg en de bestemming, komen bij de volledige video en haar feitenfiche.'],
    ['Mag ik het filmpje in mijn advertentie zetten?', 'Nee, er staat een watermerk op en het dient alleen om te kijken of u wilt bestellen. Beelden zonder watermerk zitten in het beeldpakket.'],
    ['Wat gebeurt er met mijn adres en e-mail?', 'We gebruiken ze alleen voor deze aanvraag. In de <a href="/nl/privacy">privacyverklaring</a> staat hoelang we ze bewaren.'],
  ];
  const stillForm = `<div id="ask" class="ask">
      <h2>Vraag uw gratis filmpje</h2>
      <div id="still-status" class="status" role="status" aria-live="polite" hidden></div>
      <form id="still-form" class="form" novalidate data-lang="nl" data-api="${SITE.orderApi}" data-email="${SITE.email}">
        <div class="full"><label for="s-email">Uw e-mail</label><input id="s-email" name="email" type="email" autocomplete="email" required maxlength="200"></div>
        <div class="full"><label for="s-address">Adres of perceelnummer</label><input id="s-address" name="address" required maxlength="300" placeholder="Straat en nummer, of het perceelnummer"></div>
        <div><label for="s-county">Gemeente</label><input id="s-county" name="county" required maxlength="120" placeholder="bv. Zwalm"></div>
        <div><label for="s-country">Land</label><select id="s-country" name="country" required><option value="Belgium">België</option><option value="Netherlands">Nederland</option></select></div>
        <div class="hp" aria-hidden="true"><label for="s-web">Laat dit leeg</label><input id="s-web" name="website" tabindex="-1" autocomplete="off"></div>
        <div class="full submitrow"><button class="btn" type="submit" id="s-submit">Stuur mijn gratis filmpje</button><span class="total">Gratis · per mail binnen 24 uur</span></div>
        <div class="full"><p class="hint">We gebruiken uw e-mail en adres alleen voor deze aanvraag; lees de <a href="/nl/privacy">privacyverklaring</a>. Lukt het formulier niet? Mail naar <span style="user-select:all;color:var(--sand)">${SITE.email}</span>.</p></div>
      </form>
      </div>`;
  const pvBtn = `<div class="btns"><a class="btn" href="${order('preview')}">Vraag mijn gratis filmpje</a></div>`;
  page('/nl/gratis-beeld', {
    title: `Gratis filmpje van uw grond of woning — ${SITE.name}`,
    desc: 'Gratis filmpje van 6 seconden van uw eigen grond of woning van boven, met de officiële grens. Binnen 24 uur per mail, zonder betaling of account.',
    priority: 0.8, image: IMAGES.beemster.og, ld: [pageLd('/nl/gratis-beeld', 'Gratis filmpje van uw perceel', 'Een filmpje van 6 seconden van uw eigen perceel met watermerk, binnen 24 uur per mail.'), faqLd(pvFaq)],
  }, `${phead({ crumb: 'Gratis filmpje', eyebrow: 'Gratis filmpje', h1: 'Zie eerst <i>uw eigen</i> perceel.', lede: 'Grond of een woning: stuur ons het adres of het perceelnummer. Binnen 24 uur krijgt u per mail een filmpje van 6 seconden van boven, waarin de officiële grens zichzelf tekent, en één beeld. Gratis.', art: 'beemster' })}
<section style="padding-top:30px">
  <div class="wrap two">
    <div>
      ${stillForm}
    <div class="prose">
      <figure style="margin:0 0 34px">
        <video controls autoplay muted loop playsinline preload="none" poster="/img/gratis-beeld-1280.jpg" width="1280" height="720" style="width:100%;height:auto;display:block" aria-label="Voorbeeld van een gratis filmpje: landbouwgrond in Zwalm terwijl de perceelgrens getekend wordt, met een watermerk"><source src="/film/gratis-beeld.mp4" type="video/mp4"></video>
        <figcaption style="margin-top:10px;font-size:14px;opacity:.75">Een voorbeeld: landbouwgrond in Zwalm, met het watermerk van het gratis filmpje.</figcaption>
      </figure>
      <h2 style="margin-top:0">Wat u krijgt</h2>
      <ul>
        <li><strong>Een filmpje van 6 seconden</strong> rond uw grond of woning, van boven, 1280×720 en zonder geluid: de officiële luchtfoto op het gemeten terrein</li>
        <li><strong>Eén beeld</strong> vanuit hetzelfde standpunt, 1920×1080</li>
        <li><strong>De omtrek</strong> volgens het kadasterplan</li>
        <li><strong>Een watermerk van ${SITE.name}</strong>: filmpje en beeld zijn voor u, niet voor een advertentie</li>
      </ul>
      ${pvBtn}
      <h2>Wat het niet toont</h2>
      <p>Er staan geen feiten op en er zit geen fiche bij. Van een woning ziet u het dak en de grond eromheen, niet het huis van dichtbij en niets van binnen. De omtrek komt van het kadasterplan en is geen opmeting. De luchtfoto is de nieuwste openbare en kan enkele jaren oud zijn.</p>
      <p>De volledige video voegt de vlucht, de belangrijkste feiten en de fiche met bronnen toe. Bekijk <a href="/nl#voorbeelden">de voorbeelden</a> of <a href="/nl#prijzen">de prijzen</a>.</p>
      <h2>Zo vraagt u het aan</h2>
      <ol>
        <li>Vul hierboven uw e-mail, het adres of het perceelnummer en de gemeente in.</li>
        <li>U krijgt meteen een bevestiging per mail.</li>
        <li>Binnen 24 uur mailen we u het filmpje en het beeld. Volstaan de openbare gegevens niet, dan zeggen we dat.</li>
      </ol>
      <p>We maken hooguit ${P.preview.perDay} gratis filmpjes per dag. Zijn ze op, dan zegt het formulier dat en kunt u het de volgende dag opnieuw proberen.</p>
      <h2>Vragen</h2>
      ${pvFaq.map(([q, a]) => `<h3>${q}</h3><p>${a}</p>`).join('')}
    </div>
    </div>
    <aside class="aside">
      <h3>Kort</h3>
      <ul>
        <li><b>Prijs</b> · gratis, we vragen geen betaalgegevens</li>
        <li><b>Per mail</b> · binnen 24 uur</li>
        <li><b>Filmpje van 6 seconden en één beeld</b> · met uw perceelgrens en een watermerk</li>
        <li><b>Geen verplichting</b> · u bestelt alleen als u dat wilt</li>
      </ul>
      ${pvBtn}
      <p>${COVER}</p>
    </aside>
  </div>
</section>
${finalCta('zwalm')}`, { scripts: '<script src="/js/still.js" defer></script>' });

  // ---------- the house film (only while it is live) ----------
  if (houseLive) {
    const price = money(byId('home_inside').price), desc = `Eén film van het perceel, het huis in 3D en de kamers van binnen, gemaakt met uw eigen foto's. Zonder drone of bezoek. ${price}, binnen ${HOUSE.hours} uur na betaling.`;
    page(HOUSE_PAGES.nl, { title: `Woningfilm: perceel, huis en kamers in één video — ${SITE.name}`, desc, priority: 0.9, image: IMAGES.zwalm.og,
      ld: [service(HOUSE_PAGES.nl, 'Woningfilm, buiten en binnen', desc), houseVideoLd(true), faqLd(houseFaq(true))],
    }, `${phead({ crumb: 'Woningfilm', eyebrow: 'Woningfilm · voor huizen met grond, en elke woning', h1: 'Het perceel, het huis<br><i>en de kamers</i>.', lede: 'Verkoopt u een hoeve, een villa met tuin of een huis met grond? Foto\'s tonen de kamers, een kaart toont het perceel. Deze film toont allebei: eerst het perceel van boven met zijn grens en feiten, dan het huis in 3D, dan van binnen. Gemaakt met uw eigen foto\'s, dus er komt niemand langs.', art: 'zwalm' })}
<section style="padding:0 0 40px"><div class="wrap"><div class="btns">${houseBtn(true)}${previewBtn}</div></div></section>
${houseBody(true, { rest: `<section id="alleen-buiten">
  <div class="wrap prose">
    <div class="eyebrow">Alleen buiten · ${money(HOME)}</div>
    <h2 class="mt">Liever alleen de woning <i>in haar buurt</i>?</h2>
    <p>De video zonder binnendeel toont de woning in haar straat en omgeving op de luchtfoto, met de belangrijkste feiten. U stuurt geen foto's en hij is er binnen 24 uur na betaling. Hij toont het huis niet van dichtbij en gaat niet naar binnen.</p>
    <p>${DUTY}</p>
    <div class="btns"><a class="btn ghost" href="${order('home')}">Bestel alleen buiten · ${money(HOME)}</a></div>
  </div>
</section>
${exSection('tieltwinge', 0, 'voorbeeld-buiten')}` })}
${finalCta('beemster')}`);
    page(HOUSE_PAGES.sendNl, { title: `Stuur de foto's voor uw woningfilm — ${SITE.name}`, desc: "Voeg de foto's van de kamers, de buitenkant en de plattegrond toe voor uw woningfilm van PlotFlight. Het werkt met uw telefoon, via de link in onze mail.", noindex: true },
      `${phead({ crumb: 'Foto\'s', eyebrow: 'Woningfilm', h1: 'Uw <i>foto\'s</i>.', lede: 'De kamers, de buitenkant, en de plattegrond als u die hebt.', art: 'zwalm' })}\n${sendBody(true)}`, { scripts: '<script src="/js/house.js" defer></script>' });
  }

  // ---------- legal: the English pages /terms and /privacy in Dutch; change both together ----------
  const legal = (path, crumb, h1, lede, art, title, desc, body) => page(path, { title, desc, priority: 0.3, ld: [pageLd(path, crumb, desc)] }, `${phead({ crumb, eyebrow: 'Juridisch', h1, lede, art })}
<section style="padding-top:20px"><div class="wrap prose">
${body}
</div></section>`);
  const mail = `<span style="user-select:all">${SITE.email}</span>`;
  legal('/nl/voorwaarden', 'Voorwaarden', 'Onze <i>voorwaarden</i>.', 'Duidelijke afspraken voor een eenvoudige dienst. Laatst bijgewerkt op ' + legalDate('29 december 2026', 'nl-BE') + '.', 'beemster',
    `Voorwaarden: bestellen, levering en geld terug — ${SITE.name}`, 'Bestellen, prijzen in dollar, levering binnen 24 uur na betaling, opnieuw of geld terug, en wat u met uw video van PlotFlight mag doen.', `  <h2>1. Wie we zijn</h2>
  <p>${SITE.name} wordt uitgebaat door ${SITE.operator}, ${CITY} ("wij"). Contact: ${mail}.</p>
  <h2>2. De dienst</h2>
  <p>We maken een 3D-video van een perceel grond of een woning en een feitenfiche van één pagina, met openbare kaartgegevens en openbare registers. De video is met de computer gemaakt en is geen dronebeeld. De getoonde grens komt van het officiële kadasterplan en is geen opmeting. De fiche verzamelt openbare informatie met de bron erbij. Ze is geen juridisch, landmeetkundig, fiscaal of milieuadvies en geen schatting, en ze vervangt geen enkele informatie die een verkoper volgens de wet moet geven.</p>
${IF(`  <h2>2a. Woningfilm</h2>\n  <p>De woningfilm voegt een 3D-model van het huis toe en tot ${HOUSE.maxRooms} kamers. We bouwen het na met de foto's en de plattegrond die u stuurt. Met een plattegrond toont de film de indeling, en de maten die op uw plan staan; zonder toont hij het huis van buiten en de kamers met uw foto's, zonder indeling en zonder maten. Meubels zijn vereenvoudigd en kleuren benaderen de werkelijkheid. Het is geen opmeting, geen schatting en geen virtuele rondleiding. U krijgt ook een versie zonder onze naam erin.</p>\n`)}  <h2>3. Bestellen en prijzen</h2>
  <p>U bestelt via het formulier. We kijken na of de openbare gegevens van het perceel er zijn en antwoorden per mail. Er is pas een overeenkomst als wij de bestelling bevestigen en u betaalt. De prijzen zijn die op de site op het moment van uw bestelling, in Amerikaanse dollar. Uw bank of kaartmaatschappij bepaalt de wisselkoers en eventuele kosten. De startprijzen gelden voor onze eerste 20 klanten. De video's van een bundel gebruikt u voor percelen naar keuze, één video per perceel. Het beeldpakket is er alleen bij een losse bestelling.</p>
  <h2>3a. Kantoorplan</h2>
  <p>Het kantoorplan kost ${money(PLAN.price)} per maand, vooraf betaald, en geeft ${PLAN.count} video's per betaalde maand, elk met feitenfiche en uw logo, elk binnen 24 uur nadat u het adres stuurde (na onze controle van het perceel). U kunt op elk moment opzeggen; het plan stopt dan op het einde van de betaalde maand, die van u blijft. Een begonnen maand betalen we niet terug, behalve volgens punt 5.</p>
  <h2>3b. Gratis filmpje</h2>
  <p>Het gratis voorproefje is een filmpje van ongeveer 6 seconden en één beeld van uw perceel, beide met watermerk, binnen 24 uur per mail. Het kost niets en verplicht u tot niets. We maken er een beperkt aantal per dag (${P.preview.perDay}) en kunnen een aanvraag weigeren als de openbare gegevens ontbreken. U mag ze alleen gebruiken om te beslissen of u wilt bestellen.</p>
  <h2>4. Levering</h2>
  <p>We leveren de video's en de fiche per mail (of met een downloadlink) binnen 24 uur nadat we de bestelling bevestigd en de betaling ontvangen hebben.${IF(` Een woningfilm met binnendeel volgt binnen ${HOUSE.hours} uur na de betaling, zodra alle foto's binnen zijn.`)} Loopt een levering vertraging op door iets waar wij niets aan kunnen doen, dan zeggen we u dat meteen en kunt u annuleren en alles terugkrijgen.</p>
  <h2>5. Opnieuw of geld terug</h2>
  <p>Is de video niet goed (een verkeerd perceel, een fout feit, een technisch gebrek, of toont hij gewoon niet wat we beloofden), zeg het ons dan binnen 14 dagen na de levering. We maken hem opnieuw of, als u dat liever hebt, krijgt u uw geld terug.</p>
  <h2>6. Consumenten in de EU</h2>
  <p>De video is digitale inhoud die voor uw perceel gemaakt wordt. Vraagt u ons om te beginnen voordat de herroepingstermijn van 14 dagen voorbij is, dan gaat u ermee akkoord dat het herroepingsrecht vervalt zodra we geleverd hebben. Dat verandert niets aan onze belofte hierboven (opnieuw of geld terug) en niets aan uw wettelijke rechten bij digitale inhoud met een gebrek.</p>
  <h2>7. De video gebruiken</h2>
  <p>U mag de video en de fiche gebruiken om het getoonde pand of perceel te verkopen: op vastgoedsites, uw website, sociale media, in advertenties en in drukwerk. De muziek is daarvoor gelicentieerd. Verkoop de bestanden niet door en stel de video niet voor als dronebeeld of de fiche als een opmeting. Video's voor kantoren kunnen uw logo dragen; u bevestigt dat u dat mag gebruiken.</p>
  <h2>8. Uw gegevens</h2>
  <p>Geef een juist adres of perceelnummer op. Bleek het toch een ander perceel dan u bedoelde, dan maken we de video één keer gratis opnieuw voor het juiste.${IF(' Voor een woningfilm bevestigt u dat u de foto\'s en de plattegrond mag gebruiken, dat ze het huis tonen zoals het nu is, en dat de verkoper met de film akkoord gaat. Wij mogen ze alleen gebruiken om die film te maken.')}</p>
  <h2>9. Aansprakelijkheid</h2>
  <p>We zorgen dat elk feit juist uit de bron is overgenomen, met de datum. Openbare gegevens kunnen verouderd of fout zijn. Onze aansprakelijkheid is beperkt tot de prijs van de bestelling, behalve waar de wet geen beperking toelaat (bijvoorbeeld bij opzet of grove nalatigheid, of voor de dwingende rechten van een consument).</p>
  <h2>10. Recht</h2>
  <p>Op deze voorwaarden is het Tsjechische recht van toepassing. Bent u consument, dan houdt u de bescherming van de dwingende regels van het land waar u woont. Voor hulp bij een klacht kunt u ook terecht bij het Europees Centrum voor de Consument in uw land.</p>`);
  legal('/nl/privacy', 'Privacy', 'Uw <i>privacy</i>.', 'Kort en duidelijk. Laatst bijgewerkt op ' + legalDate('29 december 2026', 'nl-BE') + '.', 'zwalm',
    `Privacyverklaring: wat we bewaren en hoelang — ${SITE.name}`, 'Welke gegevens PlotFlight bij een bestelling vraagt, waarom, hoelang we ze bewaren en welke rechten u hebt. De site plaatst geen cookies.', `  <h2>Wie is verantwoordelijk</h2>
  <p>${SITE.name} wordt uitgebaat door ${SITE.operator}, ${CITY}. Contact: ${mail}. ${SITE.operator} is de verwerkingsverantwoordelijke voor de persoonsgegevens hieronder.</p>
  <h2>Wat we verzamelen</h2>
  <p>Wat u in het formulier invult of ons mailt: uw naam, e-mailadres, uw rol (eigenaar, makelaar, notaris, ontwikkelaar), het land, het adres of perceelnummer, de gemeente, een link naar uw advertentie als u die geeft, het pakket en uw opmerkingen${IF(', en voor een woningfilm uw foto\'s en plattegrond')}. We bewaren ook dat u de Nederlandse pagina's gebruikte, zodat we u in het Nederlands mailen. Als u betaalt, verwerkt de betaaldienst uw betaalgegevens; wij zien of bewaren geen kaartnummers.</p>
  <p>Kwam u via een van onze advertenties of links, dan blijft het label daarvan (bijvoorbeeld de campagne en het zoekwoord) in het webadres staan terwijl u rondkijkt. Het gaat mee met uw bestelling of aanvraag, zodat we weten uit welke advertentie ze komt. Daarvoor wordt niets op uw toestel bewaard.</p>
  <p>We gebruiken ook openbare gegevens over het perceel (kadasterplan, luchtfoto's, registers). Sommige openbare gegevens noemen een eigenaar; die nemen we niet over in video's of fiches.</p>
${IF(`  <h2>Foto's voor een woningfilm</h2>\n  <p>Voor een woningfilm stuurt u foto's van de kamers en de buitenkant, en een plattegrond als u wilt, of een link ernaartoe. We gebruiken ze alleen om die film te maken en te verbeteren. Uw browser verkleint de foto's en haalt de locatie eruit voordat ze verstuurd worden; een plattegrond in pdf gaat mee zoals ze is. We bewaren ze versleuteld, alleen wij kunnen ze openen en we tonen ze nooit op deze site. We wissen ze 60 dagen na de levering. Maakt u het opladen niet af, dan wissen we na 48 uur wat al binnen is; gaat de bestelling niet door, na 60 dagen. U kunt een foto zelf weghalen via uw link, of het ons mailen. Stuur geen foto's met mensen erop en geen papieren met persoonlijke gegevens.</p>\n`)}  <h2>Waarom, en op welke grond</h2>
  <ul>
    <li><strong>Om uw bestelling na te kijken, te maken en te leveren</strong> en u te antwoorden (uitvoering van een overeenkomst, artikel 6, lid 1, b AVG). Met het vinkje op het formulier bevestigt u dat we u over deze aanvraag mogen mailen.</li>
    <li><strong>Om facturen en boekhouding te bewaren</strong> zoals de wet dat vraagt (wettelijke verplichting, artikel 6, lid 1, c AVG).</li>
  </ul>
  <p>We sturen klanten geen nieuwsbrief of reclame zonder dat apart te vragen, en we verkopen geen persoonsgegevens.</p>
  <h2>Wie ze nog verwerkt</h2>
  <p>Onze hostingdienst (de servers van deze site en het bestelsysteem), onze maildienst en onze betaaldienst. Elk verwerkt de gegevens alleen voor ons. Sommige zijn gevestigd in de Verenigde Staten; gaan gegevens buiten de EU, dan vallen ze onder het EU-VS-kader voor gegevensbescherming of onder modelcontractbepalingen.</p>
  <h2>Hoelang we ze bewaren</h2>
  <p>Gegevens van een bestelling bewaren we zolang we eraan werken en vragen erover beantwoorden, facturen zolang de Tsjechische boekhoud- en belastingwet dat vraagt. Aanvragen die geen bestelling werden, wissen we binnen 12 maanden.</p>
  <h2>Cookies en tellingen</h2>
  <p>Deze site plaatst geen cookies, bewaart niets in uw browser en heeft geen advertentietrackers. We tellen hoe vaak pagina's geopend worden, of een bezoeker tien seconden blijft, een film start of het formulier opent of begint in te vullen, en via welke advertentie of link hij kwam. Dat zijn alleen totalen op onze eigen server: geen naam, geen bezoekersnummer, geen IP-adres. Om misbruik te stoppen houdt onze server het IP-adres van zo'n telling ongeveer een uur in het geheugen, zonder het op te slaan. De lettertypes komen van Google Fonts: uw browser maakt daarvoor verbinding met de servers van Google en geeft zo uw IP-adres door.</p>
  <h2>Uw rechten</h2>
  <p>U kunt een kopie van uw gegevens vragen, ze laten verbeteren, wissen, beperken of overdragen, en u kunt bezwaar maken. Mail ons op ${mail}. U kunt ook een klacht indienen bij de Tsjechische toezichthouder (Úřad pro ochranu osobních údajů, uoou.gov.cz) of bij die van uw eigen land: de Gegevensbeschermingsautoriteit in België, de Autoriteit Persoonsgegevens in Nederland.</p>`);
}
