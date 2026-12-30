# PlotFlight: kleine proef met Google-zoekadvertenties (28 dec 2026)

**Gestart op 28 december 2026 door Jarne**, na zijn akkoord op de teksten, €8 per dag en hooguit €168. Uiterlijk tot en met
17 januari. Een script in Google Ads (`productions/plotflight_ads/google_ads_script.js`) zette de woorden, groepen en
advertenties klaar. Het stopt de campagne rond €160 of na 21 dagen, zolang het op "elk uur" staat (door Jarne te bevestigen).

**Bijgestuurd op 30 december:** in 3 dagen 2 vertoningen, 1 klik en €1,32. De woorden waren zo precies dat bijna niemand ze
intikt. Er kwamen in twee stappen 61 bredere woorden over grond bij (Jarne: "veel meer zoekwoorden waarop dat wij kunnen teruggevonden worden") en 11 uitsluitingen, zoals belasting en veiling (geen huizen); teksten, budget, staten en stopregels bleven gelijk. Het
script haalt ze op uit `plotflight.com/ads-plan.json`. Op 6 januari kijken we opnieuw.

## Kort

- **Wat:** advertenties boven de zoekresultaten van Google, alleen als iemand zoekt naar een video of marketing voor een stuk grond.
- **Voor wie:** mensen die grond verkopen (makelaars, eigenaars, beleggers) in Texas, North Carolina, Florida en Montana.
- **Geld:** gemiddeld €8 per dag, 21 dagen, samen hooguit **€168**.
- **Klik gaat naar:** plotflight.com/vacant-land-marketing-video.
- **We tellen:** hoeveel mensen een bestelling of een gratis beeld aanvragen. Op het dashboard (PlotFlight → Bestellingen, kolom **Bron**) staat vanaf nu bij elke aanvraag van welke advertentie en welk zoekwoord ze komt.
- **Wat we niet weten:** hoe vaak er op deze woorden gezocht wordt, en wat een klik kost. Dat zoeken we op in Google's Keyword Planner zodra het account er is (stap 5). Het kan zijn dat er zo weinig gezocht wordt dat de €168 niet opraakt. Ook dat is een antwoord.

## Eerst in orde, vóór de start

1. **De mailbox hello@plotflight.com moet werken.** Een klant die op onze mail antwoordt, moet ons bereiken (staat al op je to-do-lijst).
2. **De Stripe-betaallinks** voor perceel, perceel + kit, 10 en 25 video's moeten ingevuld zijn (PlotFlight → Betaallinks).
3. **De nieuwe versie van de site** (de bron per bestelling) moet live staan. Wij doen een proefbestelling via een advertentielink en kijken of de bron klopt.
4. **Teksten goedgekeurd door Jarne:** gedaan op 28 dec.

## Instellingen van de campagne

| Instelling | Waarde |
|---|---|
| Naam | `pf-land-us-jan` |
| Soort | **Search**, zonder hulp bij een doel ("without a goal's guidance"). Geen Smart, geen Performance Max |
| Netwerken | Alleen Google Search. **Uit:** Search partners en Display Network |
| AI Max, tekstaanpassing, uitbreiding van de link | **Alles uit** |
| Brede zoekwoorden (broad match) | **Uit.** Alleen "woordgroep" (phrase) en [exact] |
| Automatisch toegepaste aanbevelingen | **Alles uit** |
| Locaties | Texas, North Carolina, Florida, Montana (hele staten, nooit postcodes) |
| Locatie-optie | **Presence**: alleen mensen die er zijn of er vaak zijn, niet mensen met interesse |
| Taal | Engels |
| Leeftijd, geslacht, ouders | Niets uitsluiten of kiezen (Google's huisvestingsregels voor de VS) |
| Bieden | Maximise clicks, met een **maximum van €2,50 per klik** |
| Budget | **Totaalbudget €168** voor de hele campagne (= gemiddeld €8 per dag) |
| Looptijd | 21 dagen, einddatum meteen invullen |
| Uren | Dag en nacht. Bij 3 à 4 klikken per dag maakt een uurrooster de proef alleen trager |
| Advertenties roteren | Google laat zelf de best klikkende combinaties zien |
| Politieke advertentie in de EU? | Nee |
| Auto-tagging | **Uit.** Dan zet Google geen eigen klikcode in onze link; wij hebben genoeg aan onze eigen labels |

**Waarom een totaalbudget en geen dagbudget?** Bij een dagbudget van €8 mag Google op een drukke dag tot €16 uitgeven,
en het houdt pas op bij ongeveer €243 per maand. Bij een totaalbudget wordt volgens Google nooit meer dan het ingevulde
bedrag aangerekend. Is het totaalbudget er niet, neem dan €8 per dag met einddatum; dan zetten we de campagne zelf uit bij €168.

**Waarom €2,50?** Dan kosten 60 klikken hooguit €150. Zo komen we aan onze stopregel voordat het geld op is. Verschijnen
de advertenties na 3 dagen niet, dan kijken we eerst naar de zoekvolumes; het maximum gaat nooit boven €2,80 (60 × €2,80 = €168).

**Geen woningen.** De regels van Google voor huisvesting in de VS beperken het richten van zulke advertenties. We bieden
dus niet op woorden over huizen, en de advertenties gaan alleen over grond.

## Advertentiegroep 1: land-video

Mensen die al weten dat ze een video van hun grond willen.

Link: `https://plotflight.com/vacant-land-marketing-video?utm_source=google&utm_medium=cpc&utm_campaign=pf-land-us-jan&utm_content=land-video&utm_term={keyword}`

Getoond pad: `Land-Video` / `From-Map-Data`

### Zoekwoorden

```
"land listing video"
"vacant land video"
"land parcel video"
"land flyover video"
"acreage listing video"
"ranch listing video"
"video of land"
"video for land"
"land for sale video"
"acreage video"
"ranch video"
"farm listing video"
"virtual tour of land"
"land virtual tour"
"land video"
"video of my land"
"aerial video of my property"
"farm land video"
"acreage flyover video"
"3d land video"
"3d video of land"
"video to sell land"
"land listing photos"
[video for land listing]
[land for sale video]
```

### Koppen

```
Land Listing Video, $99
Your Land in a 3D Flyover
Video of Your Land Parcel
No Drone, No Site Visit
Parcel Outline on Screen
One-Page Fact Sheet Included
Each Fact Names Its Source
Get One Free Still First
Pay Once We Confirm It
Email Within 24h of Payment
Widescreen and Vertical
Road Frontage, Slope, Flood
A Redo or Your Money Back
Texas, NC, Florida, Montana
See Real Parcel Examples
```

### Beschrijvingen

```
3D flyover video of your parcel, made from official map data. $99 with a fact sheet.
We check your parcel first. You pay once we confirm, and get it within 24h of payment.
Not sure yet? Ask for one free watermarked still of your own parcel. No payment needed.
Not drone footage and not a survey: a rendered flyover with the official parcel outline.
```

## Advertentiegroep 2: land-marketing

Makelaars en beleggers die een manier zoeken om grond te verkopen, vaak meerdere percelen.

Link: `https://plotflight.com/vacant-land-marketing-video?utm_source=google&utm_medium=cpc&utm_campaign=pf-land-us-jan&utm_content=land-marketing&utm_term={keyword}`

Getoond pad: `Land-Marketing` / `Video`

### Zoekwoorden

```
"vacant land marketing"
"land marketing video"
"marketing vacant land"
"how to market vacant land"
"how to market land for sale"
"land listing marketing"
"land marketing"
"how to sell land by owner"
"how to sell vacant land"
"how to sell land faster"
"how to advertise land for sale"
"advertise land for sale"
"where to list land for sale"
"ranch marketing"
"sell land by owner"
"sell vacant land by owner"
"best way to sell land"
"how to sell a vacant lot"
"how to sell acreage"
"how to sell a ranch"
"how to sell farm land"
"sell land online"
"sell vacant land online"
"list my land for sale"
"websites to sell land"
"where to advertise land for sale"
"land marketing ideas"
"land marketing strategies"
"land advertising"
"farm and ranch marketing"
"marketing for land agents"
"marketing for land investors"
[market land for sale]
[marketing land for sale]
```

### Koppen

```
Vacant Land Marketing Video
Show Land to Remote Buyers
A Video for Every Lot
Land Parcel Video, $99
10 Videos for $390
25 Videos for $790
Your Logo on Bundle Videos
Fact Sheet With Every Video
Each Fact Names Its Source
No Drone, No Site Visit
Get One Free Still First
Email Within 24h of Payment
Vertical Version for Reels
A Redo or Your Money Back
Texas, NC, Florida, Montana
```

### Beschrijvingen

```
Buyers ask where the lines run, how steep it is and which road reaches it. Show them.
Each lot gets a 3D flyover video and a one-page fact sheet that names its sources.
One parcel $99, 10 videos $390, 25 videos $790. Bundles carry your logo.
We check every parcel first. You pay once we confirm we can make the video.
```

## Advertentiegroep 3: land-drone

Mensen die een drone zoeken voor grond. De advertentie zegt eerlijk dat het geen dronebeeld is.

Link: `https://plotflight.com/vacant-land-marketing-video?utm_source=google&utm_medium=cpc&utm_campaign=pf-land-us-jan&utm_content=land-drone&utm_term={keyword}`

Getoond pad: `Land-Video` / `No-Drone`

### Zoekwoorden

```
"drone video of land"
"land drone video"
"drone video for land listing"
"drone photography for land"
"aerial video of land"
"property line drone video"
"drone photos of land"
"drone pictures of land"
"land drone photography"
"aerial photos of land"
"aerial photography of land"
"aerial land photography"
"drone footage of land"
"drone for land for sale"
"drone video of property"
"drone pictures of property lines"
"drone property lines"
"land photography"
"ranch drone photography"
"acreage drone photography"
"farm land drone photography"
"cost of drone photography for land"
"aerial photos of my property"
"aerial video of property"
[drone video of property lines]
```

### Koppen

```
Land Video Without a Drone
No Drone, No Site Visit
Not Drone Footage: 3D Flyover
3D Flyover of Your Parcel
No Waiting on the Weather
Parcel Outline on Screen
Land Parcel Video, $99
Email Within 24h of Payment
Made From Official Map Data
Fact Sheet Included
Get One Free Still First
Pay Once We Confirm It
A Redo or Your Money Back
Texas, NC, Florida, Montana
```

### Beschrijvingen

```
A drone shoot usually takes days or weeks to schedule. We work from official map data.
Rendered from public aerial photos and elevation data, with the parcel outline drawn in.
$99 per land parcel with a one-page fact sheet. By email within 24 hours of payment.
Ask for one free watermarked still of your own parcel first. No payment, no account.
```

## Extra regels onder de advertentie

### Sitelinks

Titel, twee regels uitleg en de pagina. Zet achter elke pagina dezelfde labels, met `utm_content=sitelink`.

```
See Real Examples | Real parcels in four US states | Each with film and facts | /examples
Get One Free Still | One watermarked still by email | Free, no payment details asked | /free-preview
Prices | Land parcel video $99 | 10 videos $390, 25 videos $790 | /pricing
How It Works | Send an address or parcel number | We check it before you pay | /how-it-works
```

Labels: `?utm_source=google&utm_medium=cpc&utm_campaign=pf-land-us-jan&utm_content=sitelink&utm_term={keyword}`

### Callouts

```
No drone needed
No site visit
Fact sheet included
Two video formats
Licensed music
Pay after our check
Redo or money back
```

## Uitgesloten woorden

Op campagneniveau, als woordgroep. Google sluit meervouden niet vanzelf uit, daarom staan enkelvoud en meervoud er allebei in.

```
"house"
"houses"
"home"
"homes"
"apartment"
"apartments"
"condo"
"rental"
"rentals"
"job"
"jobs"
"salary"
"career"
"careers"
"course"
"courses"
"class"
"classes"
"training"
"license"
"part 107"
"stock footage"
"stock video"
"free footage"
"drone for sale"
"drones for sale"
"buy a drone"
"best drone"
"dji"
"software"
"app"
"apps"
"template"
"templates"
"google earth"
"landing"
"moon"
"landscape"
"landscaping"
"game"
"minecraft"
"roblox"
"loan"
"loans"
"surveyor"
"surveyors"
"mailing list"
"postcard"
"postcards"
"buy land"
"land for sale near"
"land for sale in"
"cheap land"
"wedding"
"roof"
"tax"
"taxes"
"capital gains"
"calculator"
"auction"
"auctions"
"deed"
"deeds"
"how to buy"
"inspection"
"inspections"
"repair"
```

Na 3 dagen, en daarna twee keer per week, kijken we op welke echte zoekopdrachten geklikt werd en vullen we deze lijst aan.

## Stopregels

"Aanvraag" = een bestelling **of** een gratis beeld, van een echte bezoeker (onze eigen proeven tellen niet).

1. **Een zoekwoord met 15 klikken en geen enkele aanvraag gaat uit.**
2. **60 klikken in totaal en geen enkele aanvraag: alles gaat uit.** Dan ligt het aan de pagina of het aanbod, niet aan het zoekwoord.
3. **€168 uitgegeven of dag 21: alles stopt.** Verder gaan mag alleen als jij een nieuw bedrag geeft.
4. **Fout in advertentie, link of prijs: meteen op pauze.**

**Let op:** de Brain heeft geen koppeling met Google Ads. De aanvragen ziet hij zelf, de klikken niet. Tijdens de proef
hebben we dus twee keer per week de klikken per zoekwoord van jou nodig (één schermafdruk, 2 min).

**Wat je mag verwachten.** €168 is goed voor ongeveer 65 klikken of meer. Dat is genoeg om te zien of iemand iets aanvraagt, te
weinig om te bewijzen dat reclame winst maakt.

## De pagina achter de klik

`/vacant-land-marketing-video` past het best: ze spreekt verkopers en beleggers van grond aan, toont de prijs, de
bundels, het gratis beeld en de eerlijke vergelijking met een drone.

Aangepast op 28 dec:

- De knop "Order" koos vooraf de bundel van $390, terwijl de advertentie $99 zegt. Nu kiest hij het perceel van $99.
- De pagina noemde alleen Texas als Amerikaanse staat. Nu staat er ook dat we voorbeelden maakten in Florida, North Carolina en Montana.
- De film van het perceel in Blanco (Texas) speelt nu bovenaan, met de feiten ernaast en de knop voor $99.

Wat nog niet ideaal is:

- "Texas, Flanders and the Netherlands today" staat er nog: buiten Texas kijken we elk perceel eerst na. Dat klopt, en in de advertentie staat ook dat we eerst nakijken.
- Een deel van de voorbeeldfoto's onderaan is Europees of een woning.

## Jouw stappen

**Eerlijk:** de hulppagina's van Google konden we vanuit deze omgeving niet zelf openen. Wat hieronder staat komt uit
zoekresultaten over die pagina's; de knoppen kunnen anders heten. Begin er pas aan als Claude zegt dat de lijst op de
echte pagina's is nagekeken. Totaal: ongeveer 1 uur, plus wachten op Google.

### Stap 1. Account maken zonder campagne (15 min)

1. Open https://ads.google.com en log in met het Google-account van PlotFlight (hello@plotflight.com), niet met je persoonlijke account.
2. Maak een nieuw account. Zoek tijdens het instellen naar **Create an account without a campaign** of, onderaan, **Switch to Expert Mode**. Uitleg van Google: https://support.google.com/google-ads/answer/6366720
3. **Zie je geen van beide?** Meerdere gebruikers melden dat op het forum van Google. Stop dan, vul geen budget of betaalkaart in en stuur ons een schermafdruk. Maak nooit een Smart-campagne "om verder te kunnen".

### Stap 2. Land, tijdzone en munt (2 min)

**Tijdzone en munt kun je later niet meer wijzigen**; dan moet er een nieuw account komen. Zie https://support.google.com/google-ads/answer/9842104

- Land: **Czechia**
- Tijdzone: **Prague**
- Munt: **EUR**, zodat het budget in euro's staat en past bij je kaart. Wordt euro niet aangeboden, stop dan en vraag het ons.

### Stap 3. Betaalgegevens (10 min)

1. Kies het soort betaalprofiel (persoon of organisatie) dat past bij de papieren die je **nu** hebt. Naam en adres moeten precies gelijk zijn aan je document.
2. Het doel van het account is **zakelijk**. Volgens Google kun je dat later niet meer wijzigen. Uitleg: https://support.google.com/google-ads/answer/2375370
3. Heb je een btw-nummer (DIČ), vul het in. Google rekent zakelijke klanten in de EU buiten Ierland geen btw aan; je geeft die zelf aan. **Laat door je boekhouder nakijken** wat dat in Tsjechië voor jou betekent, ook als je nog geen btw-nummer hebt.
4. Voeg je kaart toe.

### Stap 4. Bewijzen wie je bent (10 min, daarna meestal tot 5 werkdagen wachten)

1. Kijk in Google Ads bij **Admin → Policy → Account** of Google om verificatie vraagt. Doe het het liefst vóór de start: wie een termijn krijgt en die mist, wordt op pauze gezet.
2. Documenten voor Tsjechië: https://support.google.com/adspolicy/answer/9872280?co=GENIE.CountryCode%3DCZ (persoon: identiteitsbewijs uit de EER of Zwitserland, soms ook een adresbewijs; organisatie: uittreksel of btw-bewijs plus identiteitsbewijs).
3. **Weet vooraf:** Google toont daarna je wettelijke naam en land openbaar bij de advertenties.

### Stap 5. Zoekvolumes opvragen in de Keyword Planner (10 min)

1. Open in Google Ads **Tools → Planning → Keyword Planner → Get search volume and forecasts**. Uitleg: https://support.google.com/google-ads/answer/7337243
2. Plak de zoekwoorden van de drie groepen, kies de vier staten en Engels, en download het resultaat. Stuur ons het bestand. Een nieuw account ziet vaak alleen ruwe marges (bijvoorbeeld 10-100); dat is genoeg.
3. Wij schrappen woorden zonder zoekvolume en zeggen of €2,50 per klik haalbaar is.

### Stap 6. Campagne klaarzetten, op pauze (20 min)

Bij drie groepen is plakken uit dit document het eenvoudigst. Met een spreadsheet kan ook, op twee manieren:

- **In Google Ads zelf:** **Tools → Bulk actions → Uploads**, bestand kiezen, eerst **Preview**, dan pas **Apply**. Uitleg: https://support.google.com/google-ads/answer/10702932
- **Met het gratis programma Google Ads Editor:** **Account → Import → From file**, nakijken, dan **Post**. Kolommen in het Engels: https://support.google.com/google-ads/editor/answer/57747

De exacte kolomnamen voor deze soort advertentie konden we niet nalezen. Daarom zit er nog geen importbestand bij.
Zet de campagne op **Paused**.

Vraagt Google om een conversiedoel, plaats dan **geen** Google-tag op de site: onze privacypagina belooft dat er geen
reclametrackers zijn. Stuur een schermafdruk.

### Stap 7. Nakijken en starten (5 min)

Stuur schermafdrukken van de instellingen, de drie advertenties en het budget. Wij vergelijken ze met dit document. Pas
na jouw "ja" zet je de campagne aan.

## Wat is nagekeken

- Alle koppen (30 tekens), beschrijvingen (90), paden (15), sitelinks (25 en 35) en callouts (25) worden door een test geteld (`test/plotflight-ads-doc.test.ts`). Dezelfde test vergelijkt de prijzen met de site en kijkt of geen uitgesloten woord een eigen zoekwoord blokkeert.
- **Niet nagekeken:** zoekvolumes, prijs per klik, de precieze schermen van Google Ads, of euro mag bij Tsjechië, en de 35 tekens voor sitelink-regels (die limiet vonden we alleen in een forumantwoord).
