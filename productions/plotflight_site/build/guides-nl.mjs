// The two Dutch guides (/nl/gids/bouwgrond-verkopen, /nl/gids/landbouwgrond-verkopen), 30 Dec 2026. Same rules as
// guides.mjs: a rule from outside carries its link, figures of a parcel only from our own examples, no legal or tax advice,
// and never that our sheet gives the P- or G-score. nl.mjs draws them with its own header, footer, films and price list.
const DATE_NL = '2026-12-30';
const SRC = {
  uittreksel: ['https://stad.gent/nl/wonen-bouwen/vastgoedinformatie-opzoeken/stedenbouwkundig-uittreksel', 'Stad Gent: stedenbouwkundig uittreksel'],
  inlicht: ['https://www.vlaanderen.be/vastgoedinlichtingen-voor-overdracht', 'Vlaanderen: vastgoedinlichtingen voor overdracht'],
  water: ['https://www.vlaanderen.be/informatieplicht-over-de-overstromingsgevoeligheid-van-vastgoed', 'Vlaanderen: informatieplicht over overstromingen'],
  bodem: ['https://www.vlaanderen.be/bodemattest', 'Vlaanderen: bodemattest'],
  verkavel: ['https://www.vlaanderen.be/omgevingsvergunning/verkaveling/nieuwe-verkaveling', 'Vlaanderen: omgevingsvergunning voor een verkaveling'],
  voorkoop: ['https://www.vlaanderen.be/het-recht-van-voorkoop', 'Vlaanderen: recht van voorkoop'],
  grb: ['https://www.vlaanderen.be/digitaal-vlaanderen/onze-diensten-en-platformen/basiskaart-vlaanderen-grb/actualisatie-grb/percelen-en-kadastrale-informatie', 'Digitaal Vlaanderen: percelen in het GRB'],
  prijsVl: ['https://www.vlaanderen.be/prijzen-van-bouwgrond', 'Vlaanderen: prijzen van bouwgrond'],
  barometer: ['https://www.notaire.be/node/2772', 'Notarissen: Landbouwbarometer'],
  pachtVl: ['https://codex.vlaanderen.be/PrintDocument.ashx?id=1038974', 'Vlaams Pachtdecreet van 13 oktober 2023'],
  pachtBb: ['https://www.boerenbond.be/sites/default/files/media/pdf_files/2024-05/Pachtwet_brochure_2024.pdf', 'Boerenbond: brochure over het Vlaams Pachtdecreet'],
  kaart: ['https://iplo.nl/digitaal-stelsel/omgevingsloket/regels-kaart/', 'IPLO: Regels op de kaart'],
  plan: ['https://iplo.nl/regelgeving/instrumenten/omgevingsplan/omgevingsplan-rechtswege/', 'IPLO: bestemmingsplannen in het omgevingsplan'],
  vkr: ['https://iplo.nl/thema/ruimtelijke-ontwikkelingen/instrumenten-grondbeleid/voorkeursrecht-omgevingswet/belangrijkste-veranderingen-voorkeursrecht/', 'IPLO: voorkeursrecht van de gemeente'],
  kad: ['https://www.kadaster.nl/zakelijk/producten/eigendom/kadastrale-kaart', 'Kadaster: kadastrale kaart'],
  recon: ['https://www.kadaster.nl/producten/grenzen/grensreconstructie', 'Kadaster: grensreconstructie'],
  splits: ['https://www.kadaster.nl/situaties/grenzen/grond-kopen-of-verkopen/splitsen-perceel-in-5-stappen', 'Kadaster: perceel splitsen in 5 stappen'],
  rvo: ['https://www.rvo.nl/onderwerpen/pachten-en-pachtovereenkomsten/voorkeursrecht-taxatie', 'RVO: voorkeursrecht en taxatie bij pacht'],
  rvoLib: ['https://www.rvo.nl/onderwerpen/pachten-en-pachtovereenkomsten/geliberaliseerde-pacht', 'RVO: geliberaliseerde pacht'],
  rabo: ['https://www.rabobank.nl/kennis/d011432962-agrarische-grondprijzen-zet-de-stijging-door', 'Rabobank: agrarische grondprijzen'],
};
const a = (k, t) => `<a href="${SRC[k][0]}" rel="noopener">${t}</a>`;
const bronnen = (...k) => `<h2>Bronnen</h2><ul>${k.map((x) => `<li>${a(x, SRC[x][1])}</li>`).join('')}</ul><p style="font-size:14px">Bronnen verzameld op 30 december 2026. Kijk bij twijfel altijd op de pagina zelf. Dit is algemene informatie, geen juridisch of fiscaal advies en geen opmeting.</p>`;

export const GUIDES_NL = [
  {
    path: '/nl/gids/bouwgrond-verkopen', nav: 'Bouwgrond verkopen', query: 'bouwgrond verkopen', date: DATE_NL,
    title: 'Bouwgrond verkopen: wat u nodig hebt — PlotFlight',
    desc: 'Zelf bouwgrond of een bouwkavel verkopen in Vlaanderen of Nederland: de papieren, de grens, een deel afsplitsen, de prijs en een duidelijke advertentie.',
    eyebrow: 'Gids · Vlaanderen en Nederland', h1: 'Bouwgrond <i>verkopen</i>.', headline: 'Bouwgrond verkopen',
    lede: 'Een koper van bouwgrond koopt een plan in zijn hoofd. Hoe beter u kunt tonen wat er ligt en wat er mag, hoe minder hij moet gokken.',
    art: 'zwalm', film: 'tieltwinge', end: 'beemster', next: ['/nl/bouwgrond-video', 'Video van bouwgrond'],
    note: 'Dit is een woning op haar perceel, geen bouwgrond. We tonen ze omdat u er goed ziet hoe een perceel in een dorp op film komt.',
    body: `<h2>1. Kijk eerst wat er <i>mag</i></h2>
<p>De eerste vraag van elke koper is wat hij er mag bouwen. Zoek dat op voor u een advertentie schrijft.</p>
<p><strong>In Vlaanderen</strong> vraagt u het stedenbouwkundig uittreksel en de andere inlichtingen op bij de gemeente. Dat loopt nu via de ${a('inlicht', 'vastgoedinlichtingen voor overdracht')}. U leest er de bestemming in, de vergunningen, een eventuele verkaveling en of er een recht van voorkoop is. ${a('uittreksel', 'De stad Gent')} legt uit dat een deel daarvan ook in uw advertentie moet staan, ook als u zelf verkoopt zonder makelaar.</p>
<p><strong>In Nederland</strong> zoekt u uw adres of perceel op bij ${a('kaart', 'Regels op de kaart')} in het Omgevingsloket. De oude bestemmingsplannen zijn nu ${a('plan', 'een deel van het omgevingsplan')} van de gemeente. Tot de gemeente alles herschreven heeft, leest u ze samen. Twijfelt u, vraag het dan schriftelijk aan de gemeente. Een antwoord op papier kunt u aan de koper geven.</p>
<h2>2. Verzamel <i>de papieren</i></h2>
<div class="scroll"><table class="tbl stack">
<tr><th></th><th>Vlaanderen</th><th>Nederland</th></tr>
<tr><td>Eigendom</td><td data-col="Vlaanderen">Uw eigendomsakte, en het kadastraal uittreksel</td><td data-col="Nederland">Uw akte van levering, en het bericht van het Kadaster</td></tr>
<tr><td>Bodem</td><td data-col="Vlaanderen">${a('bodem', 'Bodemattest')} van de OVAM: nodig bij elke overdracht van grond, ook zonder gebouw</td><td data-col="Nederland">Een bodemonderzoek als u er een hebt. Vraag de gemeente wat er bekend is</td></tr>
<tr><td>Water</td><td data-col="Vlaanderen">De P-score van het perceel, die ${a('water', 'in de advertentie moet')}. U vindt ze in het gratis overstromingsrapport op waterinfo.vlaanderen.be</td><td data-col="Nederland">Zeg wat u weet over de hoogte, het grondwater en natte plekken</td></tr>
<tr><td>Voorrang</td><td data-col="Vlaanderen">${a('voorkoop', 'Recht van voorkoop')}: op te zoeken op Geopunt</td><td data-col="Nederland">${a('vkr', 'Voorkeursrecht van de gemeente')}: rust dat op uw grond, dan biedt u eerst aan de gemeente aan</td></tr>
</table></div>
<p style="margin-top:18px">Vraag het bodemattest aan voor u iets ondertekent. De inhoud moet bij de koper bekend zijn voor hij tekent.</p>
<h2>3. Weet waar <i>de grens</i> loopt</h2>
<p>De lijn op een kadasterkaart is geen opmeting. In Vlaanderen ${a('grb', 'vervangt ze het plan van een landmeter niet')}. In Nederland zegt het Kadaster dat de grenzen op de kaart ${a('kad', 'ter referentie')} zijn en dat u er geen maten van kunt aflezen. Voor bouwgrond telt elke meter, want de bouwregels rekenen vaak vanaf de grens.</p>
<p>Zijn er oude palen of een opmetingsplan? Leg ze erbij. Zo niet, vraag dan een prijs aan een landmeter-expert in Vlaanderen, of aan het Kadaster voor een ${a('recon', 'grensreconstructie')} in Nederland. Een koper die weet waar zijn hoeken liggen, beslist makkelijker.</p>
<h2>4. Verkoopt u <i>een deel</i>?</h2>
<p>Een stuk van uw tuin of weide als bouwgrond verkopen vraagt meer dan een lijn op een plan.</p>
<ul>
<li><strong>Vlaanderen:</strong> splitst u grond in minstens twee loten om er minstens één onbebouwd als bouwgrond te verkopen, dan hebt u een ${a('verkavel', 'omgevingsvergunning voor het verkavelen van gronden')} nodig. Begin daar ruim op tijd mee.</li>
<li><strong>Nederland:</strong> het Kadaster ${a('splits', 'splitst het perceel')}. Koper en verkoper wijzen samen de nieuwe grens aan in het terrein. Of er op het nieuwe stuk gebouwd mag worden, staat daar los van: dat bepaalt het omgevingsplan.</li>
</ul>
<h2>5. Bepaal <i>een prijs</i></h2>
<p>De Vlaamse overheid zegt het zelf: ${a('prijsVl', 'er bestaan geen algemene prijzen voor bouwgrond')}, want alles hangt af van de streek en de ligging. Vergelijk dus met grond die in uw buurt echt verkocht is, van een vergelijkbare breedte en diepte. Breedte aan de straat, zon in de tuin, riolering en aansluitingen wegen vaak zwaarder dan een paar extra vierkante meter. Een landmeter-expert, een taxateur of een makelaar uit de streek kan het schatten. Vraag aan de notaris welke belastingen op de verkoop komen: dat hangt af van uw situatie.</p>
<h2>6. Schrijf een advertentie die <i>vragen beantwoordt</i></h2>
<p>Dit hoort er zeker in:</p>
<ul>
<li>Gemeente, oppervlakte en breedte aan de straat, met de bron</li>
<li>Bestemming, en of er een vergunning of verkavelingsplan is</li>
<li>Open, halfopen of gesloten bebouwing, als dat vastligt</li>
<li>Water, elektriciteit, riolering: aan de straat of niet</li>
<li>De verplichte inlichtingen voor Vlaanderen</li>
<li>Wat u niet weet, en bij wie de koper dat kan navragen</li>
</ul>
<p>Een foto vanaf de straat toont vooral gras. Neem er een kaart bij met de grens, foto's van de straat in beide richtingen en een beeld van boven. Dat laatste kan met een drone, of zonder: wij tekenen de officiële grens op het gemeten terrein. Hoe dat eruitziet leest u op <a href="/nl/bouwgrond-video">video van bouwgrond</a>.</p>
<h2>7. Naar <i>de notaris</i></h2>
<p>In beide landen gaat de overdracht via een akte bij de notaris. Laat ook de overeenkomst die eraan voorafgaat nakijken, zeker als de koper wil wachten op een vergunning of een lening. Zet zo'n voorwaarde op papier, met een einddatum. Een gesprek met de notaris voor u adverteert, kan later weken schelen.</p>`,
    faq: [
      ['Mag ik zelf bouwgrond verkopen, zonder makelaar?', 'Ja. U doet dan zelf het werk van de makelaar: de inlichtingen opvragen, de advertentie, de bezoeken en de onderhandeling. De notaris regelt de akte.'],
      ['Kan ik tonen welk huis er kan komen?', 'Alleen als er een vergunning of een goedgekeurd plan is. Zeg er anders bij dat het een idee is. In onze video tekenen we geen gebouw dat er niet staat.'],
      ['Staat de P-score op de fiche van PlotFlight?', 'Nee. De P-score en de G-score staan er niet op. U haalt ze uit het gratis overstromingsrapport op waterinfo.vlaanderen.be en zet ze zelf in de advertentie.'],
    ],
    bronnen: bronnen('inlicht', 'uittreksel', 'bodem', 'water', 'voorkoop', 'verkavel', 'prijsVl', 'grb', 'kaart', 'plan', 'vkr', 'kad', 'recon', 'splits'),
  },
  {
    path: '/nl/gids/landbouwgrond-verkopen', nav: 'Landbouwgrond verkopen', query: 'landbouwgrond verkopen', date: DATE_NL,
    title: 'Landbouwgrond verkopen: pacht, papieren, prijs — PlotFlight',
    desc: 'Een akker of weide verkopen in Vlaanderen of Nederland: is de grond verpacht, wie heeft voorrang, welke papieren zijn er nodig en wat wil een koper zien?',
    eyebrow: 'Gids · Vlaanderen en Nederland', h1: 'Landbouwgrond <i>verkopen</i>.', headline: 'Landbouwgrond verkopen',
    lede: 'Bij een akker of een weide draait het om drie vragen: wie gebruikt de grond nu, wie mag hem eerst kopen, en wat ligt er precies?',
    art: 'beemster', film: 'zwalm', end: 'beemster', next: ['/nl/landbouwgrond-video', 'Video van landbouwgrond'],
    note: '',
    body: `<h2>1. Is de grond <i>verpacht</i>?</h2>
<p>Begin hier, want het antwoord bepaalt aan wie u mag verkopen. Een pacht kan ook mondeling afgesproken zijn. Gebruikt een landbouwer uw grond tegen betaling, ga er dan niet van uit dat hij vrij is. Laat het nakijken.</p>
<p><strong>In Vlaanderen</strong> heeft de pachter een recht van voorkoop. Dat staat in ${a('pachtVl', 'het Vlaams Pachtdecreet')}, dat op 1 november 2023 inging. Bij een verkoop uit de hand brengt de notaris de pachter op de hoogte. Die heeft dan ${a('pachtBb', '30 dagen')} om te zeggen dat hij koopt, aan dezelfde prijs en voorwaarden. Er zijn uitzonderingen, bijvoorbeeld binnen de familie.</p>
<p><strong>In Nederland</strong> biedt u bij reguliere pacht de grond ${a('rvo', 'eerst aan de pachter')} aan. Worden u en de pachter het niet eens over de prijs, dan kan de grondkamer de waarde bepalen. Bij ${a('rvoLib', 'geliberaliseerde pacht')} geldt dat voorkeursrecht niet. Ook hier zijn er uitzonderingen. Kijk dus welk contract u hebt en of het bij de grondkamer bekend is.</p>
<p>Zet in uw advertentie of de grond vrij is of verpacht, en tot wanneer. Een belegger en een landbouwer rekenen daar heel anders mee.</p>
<h2>2. Heeft nog iemand <i>voorrang</i>?</h2>
<p>Naast de pachter kan ook een overheid voorrang hebben. In Vlaanderen zoekt u op Geopunt op of er ${a('voorkoop', 'een Vlaams recht van voorkoop')} op het perceel rust, bijvoorbeeld voor natuur. De notaris biedt de grond dan aan via een digitaal loket. In Nederland kan een gemeente een ${a('vkr', 'voorkeursrecht')} vestigen: wilt u verkopen, dan komt eerst de gemeente. Dat verplicht u niet om te verkopen.</p>
<p>Vraag dit na voor u een koper iets belooft. Een koper die maanden wacht en dan hoort dat een ander voorgaat, komt niet terug.</p>
<h2>3. Verzamel <i>de papieren</i></h2>
<ul>
<li><strong>Eigendom:</strong> uw akte, en de perceelnummers met hun oppervlakte. Zijn er meer eigenaars, bijvoorbeeld na een erfenis, zorg dan dat iedereen akkoord is</li>
<li><strong>Erfdienstbaarheden:</strong> een recht van overweg, een leiding onder de grond, een afspraak over een gracht</li>
<li><strong>Vlaanderen:</strong> een ${a('bodem', 'bodemattest')} voor elk perceel, de ${a('inlicht', 'inlichtingen van de gemeente')} en de P-score, die ${a('water', 'ook voor grond zonder gebouw')} in de advertentie hoort</li>
<li><strong>Nederland:</strong> het bestemmingsplan of omgevingsplan, te bekijken bij ${a('kaart', 'Regels op de kaart')}</li>
<li><strong>Gebruik:</strong> welke teelten er stonden, wanneer er gedraineerd is, en of er regels gelden voor natuur of water</li>
</ul>
<h2>4. Vertel wat <i>een landbouwer</i> wil weten</h2>
<p>Een buur kent uw grond, maar een koper van twintig kilometer verder niet. Deze punten maken voor hem het verschil:</p>
<ul>
<li>De vorm: lange, rechte kanten werken vlotter dan veel hoeken</li>
<li>De toegang: aan welke weg, en kan er een vrachtwagen draaien</li>
<li>Het water: grachten, sloten, natte plekken, drainage</li>
<li>De hoogte en de helling, en de grondsoort</li>
<li>Hoeveel er echt bruikbaar is, als er een houtkant, een oever of een stuk natuur bij hoort</li>
</ul>
<p>Hoe concreet dat kan, ziet u aan onze twee voorbeelden. In Zwalm ligt 2,73 ha op 7 meter van een beek. Van dat perceel staat 61% op de open overstromingskaarten en is 23% natuurgebied. In de Beemster is het perceel van 4,25 ha vlak en ligt het 4,0 meter onder NAP, met een sloot langs ongeveer 830 meter van de grens. Dat zijn geen reclamezinnen. Het zijn feiten waarmee een koper kan rekenen. De bronnen staan op de fiches van <a href="/sample-sheet-zwalm-nl.pdf">Zwalm</a> en <a href="/sample-sheet-beemster-nl.pdf">de Beemster</a>.</p>
<h2>5. Bepaal <i>een prijs</i></h2>
<p>Voor Vlaanderen publiceren de notarissen een ${a('barometer', 'Landbouwbarometer')} met gemiddelden per provincie. Voor Nederland brengen het Kadaster en Wageningen Economic Research elk kwartaal cijfers uit; ${a('rabo', 'Rabobank')} bespreekt ze ook. Een gemiddelde zegt weinig over één perceel. De ligging naast een groeiend bedrijf, de grondsoort en een lopende pacht tellen zwaar. Laat bij twijfel een landmeter-expert of een agrarisch taxateur kijken.</p>
<h2>6. Een stuk <i>afsplitsen</i></h2>
<p>Verkoopt u maar een deel van een veld, dan moet de nieuwe grens vastgelegd worden. In Nederland ${a('splits', 'splitst het Kadaster het perceel')} en wijzen koper en verkoper de grens samen aan. In Vlaanderen maakt een landmeter-expert het plan. De lijn op de kaart alleen is niet genoeg: het Vlaamse percelenplan ${a('grb', 'vervangt geen opmeting')}, en ook de Nederlandse kaart is ${a('kad', 'alleen ter referentie')}.</p>
<h2>7. Breng het <i>onder de aandacht</i></h2>
<p>Praat eerst met de buren en de pachter. Zij kennen de grond en hebben er vaak het meeste aan. Zet hem daarna op de sites waar in uw land grond verkocht wordt, of geef hem aan een makelaar of notaris die vaak landbouwgrond doet.</p>
<p>Vanaf de weg ziet een koper alleen de eerste rijen. Toon het hele perceel van boven, met de grens erop en de weg erlangs. Dat kan met een drone of met onze <a href="/nl/landbouwgrond-video">video van landbouwgrond</a>, die we maken van de officiële kaarten. Staat er veel water of is er pas geoogst, dan toont een drone de toestand van vandaag beter dan een luchtfoto van dit voorjaar.</p>`,
    faq: [
      ['Kan ik verpachte grond verkopen aan iemand anders dan de pachter?', 'Dat kan als de pachter zijn voorrang niet gebruikt of als er een uitzondering geldt. De pacht loopt dan meestal gewoon door met de nieuwe eigenaar. Laat de notaris dit nakijken voor u iets tekent.'],
      ['Toont de video of er pacht op rust?', 'Nee. Pacht staat niet in open data. Zet het in uw advertentie, of geef het door bij uw bestelling.'],
      ['Mag een koper een huis op landbouwgrond zetten?', 'Ga daar niet van uit en beloof het nooit in een advertentie. De bestemming beslist, en die vraagt u na bij de gemeente.'],
    ],
    bronnen: bronnen('pachtVl', 'pachtBb', 'rvo', 'rvoLib', 'voorkoop', 'vkr', 'bodem', 'inlicht', 'water', 'kaart', 'barometer', 'rabo', 'splits', 'grb', 'kad'),
  },
];
