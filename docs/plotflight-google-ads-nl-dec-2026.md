# PlotFlight: Google-zoekadvertenties in Vlaanderen en Nederland (29 dec 2026)

**Goedgekeurd door Jarne op 30 december** ("Ja, doe maar"), met prijzen in euro (zelfde getal als in dollar) en meteen, niet
pas op 6 januari. De drie groepen draaien in de bestaande campagne `pf-land-us-jan` (groepsnamen `nl-…` in
`ads-plan.json`), zodat het maximum van €8 per dag en €168 vanzelf voor alles samen geldt. Jarne voegde Vlaanderen en
Nederland zelf toe. Waar hieronder een aparte campagne, keuze A/B of een nieuw script staat, geldt dat dus niet meer.

## Kort

- **Wat:** advertenties boven de zoekresultaten, alleen als iemand in het Nederlands zoekt naar beeld van een perceel of grond.
- **Voor wie:** makelaars, notarissen en eigenaars die grond verkopen. Eerst Vlaanderen, daarna Nederland.
- **Geld:** niets extra. Het blijft binnen **dezelfde €8 per dag en dezelfde €168** als de proef in de VS (`pf-land-us-jan`), samen geteld.
- **Prijs in de advertentie:** €99, de prijs die een klant in de eurozone bij Stripe betaalt.
- **Wat we niet weten:** hoe vaak hierop gezocht wordt en wat een klik kost. We hebben geen zoekvolume. Dat staat in Google's Keyword Planner en moet eerst bekeken worden. De kans is groot dat er in Vlaanderen weinig gezocht wordt op "video" en "grond" samen; dan raakt het geld niet op, en ook dat is een antwoord.

## Hoe het binnen €168 past

De proef in de VS loopt sinds 28 december met een totaalbudget van €168. Een tweede campagne met een eigen €168 zou het
maximum verdubbelen. Dat mag niet. Twee manieren:

| | Wat er gebeurt | Voordeel | Nadeel |
|---|---|---|---|
| **A (ons advies)** | De VS stopt op een afgesproken dag. Het deel van de €168 dat dan over is, wordt het totaalbudget van Vlaanderen | Eén campagne tegelijk, het maximum klopt altijd | De VS krijgt minder klikken dan de 60 van de stopregel |
| **B** | Beide lopen naast elkaar, elk €4 per dag, samen hooguit €168 | Beide markten tegelijk gemeten | Bij hooguit €2,50 per klik zijn dat 1 à 2 klikken per dag per campagne: te weinig om iets te besluiten |

Voorbeeld bij A: is er op dag 10 in de VS €80 uitgegeven, dan krijgt Vlaanderen hooguit €88, of 11 dagen aan €8.
Nederland start pas als Vlaanderen klaar is en er geld over is, met dezelfde teksten. De keuze en de dag zijn aan Jarne.

## Instellingen

| Instelling | Waarde |
|---|---|
| Naam | `pf-grond-vl-jan` (later `pf-grond-nl-jan`) |
| Soort | Search, zonder hulp bij een doel. Geen Smart, geen Performance Max |
| Netwerken | Alleen Google Search. Uit: Search partners en Display Network |
| AI Max, tekstaanpassing, uitbreiding van de link, automatische aanbevelingen | Alles uit |
| Zoekwoorden | Alleen "woordgroep" en [exact], nooit breed |
| Locaties | De 5 Vlaamse provincies: Antwerpen, Limburg, Oost-Vlaanderen, Vlaams-Brabant, West-Vlaanderen. Niet Brussel en Wallonië: die percelen kunnen we nog niet maken |
| Locatie-optie | Presence: alleen mensen die er zijn of er vaak zijn |
| Taal | Nederlands en Engels (veel browsers staan in het Engels; de zoekwoorden zijn toch Nederlands) |
| Bieden | Maximise clicks, hooguit €2,50 per klik |
| Budget | Totaalbudget: wat er van de €168 over is (zie A) |
| Politieke advertentie in de EU? | Nee |
| Auto-tagging | Uit, zoals bij de VS: onze eigen labels volstaan |

## Groep 1 · Bouwgrond

Link: `https://plotflight.com/nl/bouwgrond-video?utm_source=google&utm_medium=cpc&utm_campaign=pf-grond-vl-jan&utm_content=bouwgrond&utm_term={keyword}`

Getoond pad: `bouwgrond` / `video`

### Zoekwoorden

```
"bouwgrond video"
"video bouwgrond"
"bouwkavel video"
"luchtfoto bouwgrond"
"dronebeelden bouwgrond"
"drone bouwgrond"
[bouwgrond verkopen makelaar]
```

### Koppen

```
Video van uw bouwgrond
Bouwgrond in 3D van boven
Toon de grens van uw perceel
Klaar 24 uur na betaling
€99 per perceel
Geen drone, geen plaatsbezoek
Voor makelaars en notarissen
Betaal pas na onze controle
Met feitenfiche en bronnen
Vraag een gratis beeld
Voor uw advertentie en website
Bestemming en breedte op film
```

### Beschrijvingen

```
Een 3D-video van uw bouwgrond met de officiële perceelgrens. De prijs is in euro.
Wij gebruiken officiële kaartgegevens. Stuur het adres of het perceelnummer, meer niet.
We kijken uw perceel eerst na. Is de video niet goed? Dan opnieuw, of uw geld terug.
Liggende en staande video en een fiche van één pagina, met de tekst in het Nederlands.
```

## Groep 2 · Landbouwgrond

Link: `https://plotflight.com/nl/landbouwgrond-video?utm_source=google&utm_medium=cpc&utm_campaign=pf-grond-vl-jan&utm_content=landbouwgrond&utm_term={keyword}`

Getoond pad: `landbouwgrond` / `video`

### Zoekwoorden

```
"landbouwgrond video"
"video landbouwgrond"
"luchtfoto landbouwgrond"
"drone landbouwgrond"
"dronebeelden landbouwgrond"
[landbouwgrond verkopen makelaar]
```

### Koppen

```
Video van uw landbouwgrond
Akker of weide in 3D
Toon het hele perceel
Hectares, water en weg op film
Klaar 24 uur na betaling
€99 per perceel
Geen drone, geen plaatsbezoek
Betaal pas na onze controle
Met feitenfiche en bronnen
Vraag een gratis beeld
Bekijk ons voorbeeld in Zwalm
```

### Beschrijvingen

```
Toon kopers de vorm, de hectares en het water van uw grond. De prijs is in euro.
Gemaakt van het kadasterplan, de hoogtemeting en de nieuwste openbare luchtfoto.
Bekijk de film van 2,73 ha in Zwalm, een voorbeeld dat we zelf maakten van open data.
Liggende en staande video en een fiche van één pagina, met de tekst in het Nederlands.
```

## Groep 3 · Perceel en grond te koop

Link: `https://plotflight.com/nl?utm_source=google&utm_medium=cpc&utm_campaign=pf-grond-vl-jan&utm_content=perceel&utm_term={keyword}`

Getoond pad: `perceel` / `3d-video`

### Zoekwoorden

```
"perceel video"
"video perceel"
"video grond te koop"
"grond te koop video"
"dronebeelden perceel"
"luchtfoto perceel laten maken"
"3d video perceel"
```

### Koppen

```
3D-video van uw perceel
Uw grond van boven gezien
Verkoopt u een perceel grond?
Klaar 24 uur na betaling
€99 per perceel
10 percelen voor €390
Geen drone, geen plaatsbezoek
Betaal pas na onze controle
Bij elk feit staat de bron
Vraag een gratis beeld
Vlaanderen en Nederland
```

### Beschrijvingen

```
Stuur een adres of perceelnummer. We maken een 3D-video met de officiële perceelgrens.
We kijken uw perceel eerst na. U betaalt pas als we de video kunnen maken.
Voor makelaars, notarissen en eigenaars. Met een fiche waarop bij elk feit de bron staat.
Eerst zien? Vraag één gratis beeld van uw eigen perceel, met watermerk, zonder betaling.
```

## Uitgesloten woorden

Voor de hele campagne. Kaarten, werk, cursussen, woningen en gratis software kosten alleen klikken.

```
"geopunt"
"cadgis"
"google maps"
"google earth"
"kadasterkaart"
"kadaster opvragen"
"gratis kaart"
"gratis kaarten"
"gratis luchtfoto"
"topografische kaart"
"overstromingskaart"
"oude luchtfoto"
"historische luchtfoto"
"vacature"
"vacatures"
"job"
"jobs"
"loon"
"stage"
"cursus"
"opleiding"
"brevet"
"certificaat"
"vliegbewijs"
"drone kopen"
"drone te koop"
"drone huren"
"dji"
"huis"
"huizen"
"woning"
"woningen"
"appartement"
"te huur"
"huren"
"pachtprijs"
"software"
"app"
"minecraft"
"sims"
"youtube"
"spuiten"
"zaaien"
"bemesten"
"prijs per m2"
```

Op "gratis" alleen sluiten we niet uit: we hebben zelf een gratis beeld.

## Sitelinks

```
Gratis beeld | Eén beeld van uw eigen perceel | Met watermerk, zonder betaling | /nl/gratis-beeld
Video van bouwgrond | Grens, breedte en bestemming | Voor makelaars en notarissen | /nl/bouwgrond-video
Video van landbouwgrond | Voorbeelden in Zwalm en Beemster | Hectares, water en de weg erlangs | /nl/landbouwgrond-video
Bestellen | Stuur een adres of perceelnummer | U betaalt pas na onze controle | /nl/bestellen
```

## Callouts

```
Geen drone nodig
Officiële kaartgegevens
Betaal pas na controle
Niet goed, geld terug
Bron bij elk feit
Liggend en staand
```

## Hoe het bestaande script dit draagt

`productions/plotflight_ads/google_ads_script.js` kent vandaag één campagne en stopt die bij €160 of na 21 dagen. Het telt
een tweede campagne **niet** mee. Er is niets aan veranderd. Voor deze proef is dit nodig, vóór de start:

1. Een tweede naam en een tweede plan (de groepen en uitgesloten woorden hierboven), naast `pf-land-us-jan`.
2. De stop kijkt naar de **som** van alle campagnes waarvan de naam met `pf-` begint: samen €160 uitgegeven = allebei uit. Ook het dagbudget samen hooguit €8.
3. Ongewijzigd: het script zet nooit een campagne aan en verhoogt nooit een budget of bod.

Claude maakt en test die versie na het ja op de teksten. Jarne plakt ze dan één keer over de oude in Google Ads → Scripts,
maakt de lege campagne met de instellingen hierboven en zet haar zelf aan.

## Stopregels

- Een zoekwoord met 15 klikken en geen enkele aanvraag gaat uit.
- 60 klikken in Vlaanderen zonder bestelling of gratis beeld: de campagne stopt. Door het gedeelde budget halen we die 60 misschien niet; dan zeggen we "te weinig gemeten", niet "werkt niet".
- Na 5 dagen minder dan 10 vertoningen: er wordt op deze woorden niet gezocht. Dan stoppen we.
- We tellen aanvragen op het dashboard (PlotFlight → Bestellingen, kolom Bron). Eigen proefbestellingen tellen niet.

## Eerst in orde

1. **Jarne keurt de teksten goed**, kiest A of B en de dag.
2. De Nederlandse pagina's staan live en een proefbestelling via een advertentielink toont de juiste bron.
3. Keyword Planner bekeken voor Vlaanderen: zoekvolume en klikprijs.
4. De Nederlandse films en fiches staan op de Nederlandse pagina's (gemaakt op 29 december). De advertenties starten pas als dat live nagekeken is.
