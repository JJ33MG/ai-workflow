# Rustige belegger: de test op het verleden, de gekozen regels en wat je mag verwachten (22 dec 2026)

**Wat nu draait: deel 2 (Basis 85% + Speelpot 15%) en deel 3 (goud, zilver, fysiek metaal).** Deel 1 is de vorige
versie (één pot), bewaard voor de vergelijking.

Jarne (22 dec): *"Ja, bouw deze belegger, maar zorg wel dat hij echt wel geoptimaliseerd wordt"* en *"met zoveel mogelijk
informatie, want het moet echt iets top zijn voor mij, gewoon waar ik mijn geld in kan steken, en dan toch iets van
procentueel winst per jaar"*. Ontwerp: `docs/robo-belegger-ontwerp-dec-2026.md`. Code: `src/lib/robo.ts` (de regels),
`src/lib/roboBacktest.ts` (de test), `src/agents/robo.ts` (de dagelijkse ronde), dashboard Beleggen → Rustige belegger.

**Geen garantie en geen financieel advies.** Het verleden is geen belofte; alle cijfers hieronder zijn een test op
historische gegevens met benaderingen (zie "Bronnen"), na kosten.

---

## Deel 2 (22 dec, avond): Basis 85% + Speelpot 15%, en fysiek goud/zilver

Jarne (22 dec): *"dat hij voor mij een optimaal portfolio creëert, waar 85% van mijn geld zo goed als vast staat, dingen
op lange termijn; en zo'n 15% zou ik echt aan de belegger laten om mee te spelen: korte termijn beleggingen, obligaties,
whatever; een basis met die 85% en met die 15% eens uitschieten; we hebben het langs beide kanten; hopelijk de minkant zo
veel mogelijk minimaliseren."* En over goud: *"goud en misschien ook zilver, maar dat dan wel gewoon in het echt kopen in
de plaats van op stocks; dat zou mij een veiliger gevoel geven."*

Code: `src/lib/robo.ts` (Basis, Speelpot-regels, stop, verdelen, fysiek metaal), `src/lib/roboBacktest.ts`
(`simulateCS`, `backtestReport`), `src/agents/robo.ts`, dashboard Beleggen → Rustige belegger.
`test/robo-backtest.test.ts` draait deze test opnieuw en faalt als wat draait (`DEFAULT_CS`) afwijkt van wat de test kiest.
**Geen garantie en geen financieel advies.** Zelfde data, kosten en één maand signaalvertraging als deel 1 (hieronder).

### In het kort

- **Basis (85%)**: per profiel aandelen wereld + euro-staatsobligaties + 5% goud (Rustig 40/55/5, **Gebalanceerd 60/35/5**,
  Groei 80/15/5), gekocht en gehouden. Eén keer per jaar (januari) kijken; herbalanceren alleen buiten een band van
  10 procentpunt (of de helft van een klein blok). In 1999-2026: **6 keer in 28 jaar**. Verkopen eerst uit aankopen ouder
  dan 3 jaar. **Geen trendfilter in de Basis** (zie onder).
- **Speelpot (15%)**: **"Rotatie: de sterkste twee van drie"**: elke maand de twee blokken (aandelen, obligaties, goud)
  met het beste 12-maandsrendement, elk de helft, elk alleen als het beter deed dan de geldmarkt; anders dat deel
  geldmarkt. Harde stop: **−20% onder zijn eigen top → alles naar de geldmarkt tot het signaal draait**.
- **Tussen de potten**: winst gaat één kant op. Is de Speelpot in januari meer dan 15% van het geheel (of op eender welke
  dag meer dan 20%), dan gaat het teveel naar de Basis. De Basis vult de Speelpot **nooit** bij; nieuwe stortingen vullen
  een geslonken Speelpot eerst.
- **Resultaat (Gebalanceerd, na kosten)**: sinds 2007 **9,40% per jaar, diepste daling −12,8%**, tegen 9,27% / −18,9%
  voor 100% Basis en 8,10% / −23,4% voor 60/40. Over 1999-2026 7,60% / −26,4% (100% Basis 7,43% / −29,8%).
- **Eerlijk**: de vorige versie (één pot met trendfilter op alles) had over 1999-2026 een ondiepere put (−18,5%), want de
  Basis staat nu bijna stil, ook in 2000-2003. Dat is de prijs van "zo goed als vast". In 2013-2026 haalde Basis +
  Speelpot 0,25 pp per jaar minder dan 100% Basis (zelfde Sharpe): de Speelpot verdient zich vooral terug in slechte jaren.

### Vooraf vastgelegde keuzeregels

1. Trendfilter in de Basis alleen als hij het geheel sinds 2007 **én** over de hele test meer dan +0,05 Sharpe én een
   hogere Calmar geeft (een hogere drempel dan in deel 1, omdat Jarne de Basis vast wil).
2. Een Speelpot-regel blijft alleen als het geheel (85/15) **beide maatstaven** verslaat — 15% extra aandelen en 15%
   geldmarkt — op Sharpe én Calmar, sinds 2007 én over de hele test. Van de geslaagde wint de hoogste Sharpe sinds 2007.
   Alle kandidaten zijn gepubliceerde regels met hun standaardgetallen (12 maanden momentum, 10-maandsgemiddelde).
3. De stop blijft (Jarne: de minkant minimaliseren) tenzij hij de Sharpe sinds 2007 meer dan 0,02 verlaagt.

Eerlijk: de kandidatenlijst en de regels zijn vastgelegd vóór de cijfers, maar door dezelfde persoon die daarna de cijfers
las; er is niets bijgesteld na het lezen (de ontwerpkeuze was "sterkste van drie"; de test koos "sterkste twee van drie").

### De Basis: trendfilter of niet?

| Basis (Gebalanceerd, 100%) | 2007-2026: rend / daling / Sharpe | 1999-2026: rend / daling / Sharpe |
|---|---|---|
| Basis | 2007-2026 | 1999-2026 |
| Basis vast: jaarlijks kijken, band 10 pp | 9,27% / −18,9% / 1,04 | 7,43% / −29,8% / 0,73 |
| Basis met trendfilter (helft aandelen naar geldmarkt) | 8,53% / −12,2% / 1,08 | 7,31% / −18,9% / 0,83 |
| Basis elke maand herbalanceren (band 5 pp) | 8,66% / −22,2% / 0,99 | 7,14% / −28,4% / 0,72 |
| Basis nooit herbalanceren | 9,49% / −17,4% / 1,01 | 7,35% / −28,7% / 0,74 |

Besluit: **geen trendfilter in de Basis**. Hij maakt de Basis rustiger (−12,2% in plaats van −18,9% sinds 2007), maar
kost sinds 2007 0,7 pp rendement per jaar, haalt de drempel niet (+0,04 Sharpe sinds 2007, moet > +0,05) en verkoopt elk
paar jaar de helft van de aandelen (kosten, belasting, en het tegendeel van "zo goed als vast"). Jaarlijks met een brede
band is ook beter dan elke maand met 5 pp, en bijna even goed als nooit herbalanceren (maar zonder dat de mix wegdrijft).

### De Speelpot: welke regel

| Regel | Bron | Geheel sinds 2007: rend / daling / Sharpe / Calmar | Geheel 1999-2026: rend / daling / Sharpe / Calmar | Speelpot alleen 1999-2026: rend / daling / Sharpe | Besluit |
|---|---|---|---|---|---|
| 15% extra aandelen | maatstaf | 9,58% / −23,0% / 1,00 / 0,42 | 7,62% / −32,6% / 0,71 / 0,23 | 8,4% / −60,8% / 0,55 | maatstaf |
| 15% geldmarkt | maatstaf | 8,70% / −15,5% / 1,06 / 0,56 | 7,02% / −25,3% / 0,75 / 0,28 | 1,4% / −4,5% / 0,00 | maatstaf |
| Aandelen met trendfilter | Faber (2007) | 9,39% / −15,8% / 1,06 / 0,59 | 7,70% / −26,9% / 0,77 / 0,29 | 9,1% / −19,9% / 0,77 | niet geslaagd |
| Trend per blok | Faber (2007), tactische spreiding | 9,12% / −13,6% / 1,11 / 0,67 | 7,36% / −25,9% / 0,79 / 0,28 | 6,7% / −8,6% / 0,93 | **geslaagd** |
| Dubbel momentum (aandelen/obligaties) | Antonacci (2014), Global Equity Momentum | 9,62% / −15,5% / 1,05 / 0,62 | 7,95% / −24,5% / 0,79 / 0,32 | 10,9% / −19,9% / 0,84 | niet geslaagd |
| Rotatie: de sterkste van drie | relatief + absoluut momentum (Antonacci 2014; Faber 2010) | 9,29% / −15,7% / 1,08 / 0,59 | 7,65% / −26,1% / 0,79 / 0,29 | 8,8% / −21,1% / 0,65 | **geslaagd** |
| Rotatie: de sterkste twee van drie | relatief + absoluut momentum (Faber 2010, top-N) | 9,40% / −12,8% / 1,12 / 0,74 | 7,60% / −26,4% / 0,80 / 0,29 | 8,7% / −10,5% / 0,89 | **geslaagd** |

"Aandelen met trendfilter" faalde nipt (Sharpe sinds 2007 gelijk aan de geldmarkt-maatstaf), "dubbel momentum" faalde
sinds 2007 (1,05 tegen 1,06): in 2022 vielen aandelen én obligaties, en die regel kan alleen tussen die twee kiezen.
**Gekozen: de sterkste twee van drie** (hoogste Sharpe sinds 2007: 1,12). Op zichzelf haalde die Speelpot 8,7% per jaar
met een diepste val van −10,5% (100% aandelen: 8,4% met −60,8%). Hij handelt ~3,4 keer per jaar.

**Bitcoin/ether**: niet opgenomen. Er was geen vrije, toegelaten koersreeks bereikbaar, en de geschiedenis (vanaf
2010-2015) dekt maar de helft van de test; met dalingen van 70-80% zou de stop van −20% telkens afgaan. Opnieuw te testen
als er een reeks van minstens één volledige crypto-cyclus buiten de steekproef is.

### De stop, en het verdelen tussen de potten

Stop −10/−15/−20/−25/−30% of geen: sinds 2007 telkens Sharpe 1,12. De gekozen regel viel zelf nooit dieper dan −10,5%,
dus de stop op −20% ging in 1999-2026 **0 keer** af. Hij blijft als verzekering: in een crash die de 12-maandssignalen
te laat zien, kost de Speelpot het geheel hooguit ~3% (20% van 15%).

| Verdelen | 2007-2026 | 1999-2026 | Keer winst naar Basis | Keer bijgevuld | Speelpot op het einde |
|---|---|---|---|---|---|
| alleen winst naar de Basis (gekozen: de Basis vult nooit bij) | 9,40% / −12,8% / 1,12 | 7,60% / −26,4% / 0,80 | 5 | 0 | 11,1% |
| beide kanten: ook bijvullen uit de Basis | 9,36% / −12,8% / 1,12 | 7,59% / −26,1% / 0,81 | 11 | 16 | 14,5% |
| nooit herverdelen | 9,37% / −12,1% / 1,13 | 7,58% / −26,3% / 0,81 | 0 | 0 | 18,2% |

Eén richting kost tegenover beide kanten 0,003 Sharpe: verwaarloosbaar, en het is wat Jarne vroeg. Zonder herverdelen
zou de Speelpot tot 18% van het geheel groeien (meer risico dan afgesproken).

### Vergelijking (Gebalanceerd)

| Strategie | Periode | Rendement/jaar | Diepste daling | Sharpe | Sortino | Slechtste 12 mnd |
|---|---|---|---|---|---|---|
| Basis 85% + Speelpot 15% (Rotatie: de sterkste twee van drie) | 1999-2026 | 7,60% | −26,4% | 0,80 | 1,22 | −17,3% |
| 100% Basis (60% aandelen, 35% obligaties, 5% goud) | 1999-2026 | 7,43% | −29,8% | 0,73 | 1,09 | −20,4% |
| Gewoon 60/40 (maandelijks herbalanceerd) | 1999-2026 | 6,64% | −27,7% | 0,67 | 0,98 | −20,5% |
| 100% aandelen (kopen en houden) | 1999-2026 | 8,43% | −60,8% | 0,55 | 0,77 | −39,5% |
| Vorige versie: één pot 60/30/5/5 met trendfilter | 1999-2026 | 7,13% | −18,5% | 0,83 | 1,27 | −12,8% |
| Basis 85% + Speelpot 15% (Rotatie: de sterkste twee van drie) | 2007-2026 | 9,40% | −12,8% | 1,12 | 1,77 | −10,5% |
| 100% Basis (60% aandelen, 35% obligaties, 5% goud) | 2007-2026 | 9,27% | −18,9% | 1,04 | 1,62 | −14,2% |
| Gewoon 60/40 (maandelijks herbalanceerd) | 2007-2026 | 8,10% | −23,4% | 0,94 | 1,41 | −16,3% |
| 100% aandelen (kopen en houden) | 2007-2026 | 11,42% | −46,6% | 0,81 | 1,17 | −34,7% |
| Vorige versie: één pot 60/30/5/5 met trendfilter | 2007-2026 | 8,28% | −11,0% | 1,07 | 1,65 | −10,1% |
| Basis 85% + Speelpot 15% (Rotatie: de sterkste twee van drie) | 1999-2012 | 4,88% | −26,4% | 0,35 | 0,51 | −17,3% |
| 100% Basis (60% aandelen, 35% obligaties, 5% goud) | 1999-2012 | 4,29% | −29,8% | 0,25 | 0,35 | −20,4% |
| Gewoon 60/40 (maandelijks herbalanceerd) | 1999-2012 | 3,72% | −27,7% | 0,19 | 0,27 | −20,5% |
| 100% aandelen (kopen en houden) | 1999-2012 | 1,63% | −60,8% | 0,02 | 0,03 | −39,5% |
| Vorige versie: één pot 60/30/5/5 met trendfilter | 1999-2012 | 5,15% | −18,5% | 0,44 | 0,66 | −12,8% |
| Basis 85% + Speelpot 15% (Rotatie: de sterkste twee van drie) | 2013-2026 | 10,29% | −10,2% | 1,27 | 2,02 | −9,5% |
| 100% Basis (60% aandelen, 35% obligaties, 5% goud) | 2013-2026 | 10,54% | −10,7% | 1,27 | 2,03 | −10,3% |
| Gewoon 60/40 (maandelijks herbalanceerd) | 2013-2026 | 9,64% | −11,8% | 1,24 | 1,95 | −11,6% |
| 100% aandelen (kopen en houden) | 2013-2026 | 15,68% | −19,9% | 1,22 | 1,86 | −9,5% |
| Vorige versie: één pot 60/30/5/5 met trendfilter | 2013-2026 | 9,11% | −11,0% | 1,21 | 1,83 | −10,1% |

Per profiel (Basis + Speelpot): Rustig sinds 2007 7,82% / −10,6% / Sharpe 1,19 (1999-2026: 6,66% / −13,2%); Groei 10,92% /
−25,1% / 1,01 (8,51% / −37,2%).

### Wat kun je verwachten? (Basis + Speelpot, 1999-2026, na kosten)

"Slecht / mediaan / goed" = de 10% slechtste, de middelste en de 10% beste uitkomst over alle startmaanden (overlappende
vensters: de randen zijn onzeker). Inflatie eurozone: 2,3% per jaar.

| | Rustig (Basis + Speelpot) | Gebalanceerd (Basis + Speelpot) | Groei (Basis + Speelpot) | 100% Basis Gebalanceerd | 60/40 |
|---|---|---|---|---|---|
| Gewoon jaar (mediaan) | 6,9% (na inflatie 4,7%) | 8,3% (na inflatie 6,2%) | 9,2% (na inflatie 7,0%) | 8,4% (na inflatie 6,3%) | 8,0% (na inflatie 5,7%) |
| 8 op 10 jaren tussen | −1,4% en 16,8% | −5,0% en 19,6% | −8,8% en 24,7% | −6,9% en 19,7% | −7,2% en 17,8% |
| Per jaar over 5 jaar: slecht / mediaan / goed | 2,5% / 7,0% / 9,9% | 0,9% / 8,9% / 12,2% | −0,7% / 11,0% / 15,0% | 0,3% / 9,3% / 12,9% | 0,0% / 8,0% / 12,1% |
| Per jaar over 10 jaar: slecht / mediaan / goed | 3,7% / 7,4% / 8,9% | 2,0% / 9,1% / 11,1% | 0,3% / 10,5% / 13,4% | 1,2% / 9,1% / 11,6% | 0,8% / 8,0% / 11,0% |
| Idem na inflatie (mediaan) | 5,0% | 7,0% | 8,5% | 7,0% | 5,9% |
| Slechtste kalenderjaar | −10,2% (2022) | −11,5% (2002) | −18,8% (2002) | −13,9% (2002) | −16,0% (2008) |
| Kans op een verliesjaar | 15% | 15% | 15% | 15% | 15% |
| Kans op verlies na 5 jaar | 1% | 7% | 12% | 8% | 10% |
| Diepste daling | −13,2% (terug na 40 mnd) | −26,4% (terug na 83 mnd) | −37,2% (terug na 95 mnd) | −29,8% (terug na 86 mnd) | −27,7% (terug na 93 mnd) |
| €200/maand, 5 jaar (€12.000) | €12.839 / €14.541 / €15.585 | €12.200 / €15.074 / €16.410 | €11.581 / €15.808 / €17.508 | €11.882 / €15.127 / €16.559 | €11.708 / €14.779 / €16.162 |
| €200/maand, 10 jaar (€24.000) | €31.838 / €36.279 / €38.555 | €31.005 / €40.049 / €42.766 | €29.452 / €44.695 / €48.522 | €29.311 / €40.426 / €43.500 | €27.650 / €38.068 / €41.673 |
| €200/maand, 20 jaar (€48.000) | €101.733 / €111.030 / €117.092 | €119.812 / €132.210 / €149.859 | €132.230 / €161.952 / €194.431 | €119.485 / €135.049 / €150.720 | €110.332 / €122.124 / €133.400 |

Gewone taal (Gebalanceerd): reken over lange periodes op **ongeveer 7-9% per jaar vóór inflatie, 5-7% erna**, met
ongeveer één verliesjaar op zeven, een slecht jaar rond −10% à −12%, en een zeldzame diepe put (2000-2003: −26%) die jaren
kan duren. €200 per maand werd na 20 jaar in het midden ~€132.000 (60/40: ~€122.000).

## Deel 3 (22 dec): goud en zilver als bouwsteen, en fysiek metaal

Data: goud en zilver, maandgemiddelde in dollar per ounce (World Bank Pink Sheet; zilver: datahub `silver-prices`,
CC-BY 4.0), omgerekend naar euro, 1990-2026.

| | Rendement/jaar | Na inflatie | Schommeling/jaar | Diepste daling | Langst onder een oude top | Slechtste 10 jaar |
|---|---|---|---|---|---|---|
| Goud (euro, 1990-2026) | 6,4% | 3,6% | 12,4% | −34,2% | 15,5 jaar (feb 1990 → sep 2005) | −2,3% per jaar (1990-2000) |
| Zilver (euro, 1990-2026) | 6,3% | 3,5% | 23,6% | −58,5% | 13,4 jaar (apr 2011 → okt 2024) | −3,4% per jaar (2011-2021) |

"Het stijgt wel altijd" klopt dus niet: goud deed in euro 15 jaar niets en stond in 1990-2000 elk jaar lager; zilver
schommelt bijna twee keer zo hard als goud en viel tot −58%. Over lange periodes hielden ze ongeveer de inflatie bij
plus 3-4%. Sinds 1999 had goud een uitzonderlijk goede periode (9,9% per jaar in euro).

Effect op het hele portefeuille (Basis + Speelpot, Gebalanceerd):

| Basis | 2007-2026: rend / daling / Sharpe | 1999-2026: rend / daling / Sharpe |
|---|---|---|
| Basis zonder goud | 9,32% / −15,2% / 1,07 | 7,45% / −27,8% / 0,76 |
| Basis met 5% goud (ETF) — gekozen | 9,40% / −12,8% / 1,12 | 7,60% / −26,4% / 0,80 |
| Basis met 10% goud (ETF) | 9,48% / −10,6% / 1,16 | 7,74% / −25,0% / 0,85 |
| Basis met 15% goud (ETF) | 9,55% / −10,0% / 1,20 | 7,88% / −23,8% / 0,88 |
| Basis met 5% goud + 5% zilver (ETC) | 9,52% / −11,5% / 1,13 | 7,82% / −25,3% / 0,84 |
| Basis met 5% goud, fysiek gekocht | 9,38% / −12,8% / 1,12 | 7,58% / −26,4% / 0,80 |
| Basis met 10% goud, fysiek gekocht | 9,44% / −10,6% / 1,16 | 7,71% / −25,0% / 0,84 |
| Basis met 5% goud + 5% zilver, fysiek gekocht | 9,31% / −11,7% / 1,13 | 7,67% / −25,3% / 0,84 |

Lezing: meer goud deed het in deze 28 jaar telkens beter (ondiepere putten, hogere Sharpe), ook in beide helften. Maar dat
is precies de periode waarin goud uitzonderlijk sterk was; in 1990-2005 was het een blok dat niets opbracht. Daarom blijft
**5% de standaard** (zoals ontworpen, niet bijgesteld op één gunstige periode), en kan Jarne het zelf op **10% of 15%** zetten
(dashboard, knoppen "Goud in de Basis"): dan neemt goud pro rata plaats van aandelen en obligaties. **Zilver komt niet in de
Basis**: kleine winst over de hele test, geen winst sinds 2007, veel meer schommeling, en fysiek ~31% boven spot.

### Fysiek in plaats van ETF (Jarne woont in Tsjechië) — schattingen, bij de handelaar nakijken

| | Goud (baren/munten) | Zilver |
|---|---|---|
| Btw | **vrij** (beleggingsgoud, EU-richtlijn 2006/112 art. 346) | **21%** in Tsjechië (margeregeling op sommige munten: minder) |
| Premie boven spot bij aankoop | ~2-4% (1 oz munt, 100 g baar; kleinere stukken duurder) | ~5-10% bovenop de btw |
| Terugkoop door de handelaar | ~1% onder spot | rond spot, zonder de btw terug |
| Bewaren | thuis (verzekering nakijken) of kluis/bank ~0,3-0,5% per jaar | idem, maar 50-80× zoveel volume per euro |
| In de test | 3% aankoop, 1% verkoop, 0,4% per jaar | ≈ 23% van het betaalde bedrag weg bij aankoop (1 − 1/(1,08 × 1,21)), 3% bij verkoop, 0,6% per jaar |

Met 5% goud kost fysiek in plaats van ETF het geheel ~0,02 pp per jaar (er wordt zelden gehandeld); bij zilver zit de
klap in de aankoop. Belasting op winst bij verkoop van fysiek metaal (roerende zaak, geen effect): **laten nakijken, geen
advies** — het hangt af van fiscale woonplaats (Tsjechië of België) en bezitsduur.

### Hoe de robo met fysiek metaal omgaat

- Jarne vult het in op het dashboard (blok "Fysiek goud en zilver"): metaal, gewicht fijn metaal in gram of troy ounce,
  vorm, aankoopdatum, betaalde prijs. Bewaard in `RoboMetal`; "Weg" markeert het als verkocht (de geschiedenis blijft).
- Elke werkdag waardeert de robo het tegen de spotprijs in euro per gram uit twee bronnen (Yahoo GC=F/SI=F met EURUSD,
  Stooq XAUUSD/XAGUSD met EURUSD; ≤ 2% verschil, niet ouder dan 4 dagen; lukt het niet, dan de prijs van ≤ 7 dagen oud
  met een melding, anders geen beslissing).
- Het telt mee in het goudblok van de Basis (goud én zilver samen als edelmetaal). De robo houdt alleen goud-ETF voor wat
  het fysieke metaal niet dekt; is het fysieke metaal alleen al boven het doel, dan 0 goud-ETF en de rest pro rata over
  aandelen en obligaties. Hij koopt of verkoopt het metaal **nooit**: hij geeft een zin ("koop ongeveer X gram goud bij",
  "niets bijkopen", "niets doen") in het logboek en op het dashboard.
- Het telt ook mee in het geheel voor de 85/15-verdeling (het is deel van "mijn geld").

---

## Deel 1 — de vorige versie: één pot met trendfilter (22 dec, middag)

## In het kort

- Profiel **Gebalanceerd** (60% aandelen wereld, 30% euro-obligaties, 5% goud, 5% geldmarkt) met de gekozen regels haalde
  in 1999-2026 **7,13% per jaar** tegen 6,64% voor gewoon 60/40, met een **diepste daling van −18,5% in plaats van −27,7%**.
  €10.000 in 1999 werd ~€68.000 (60/40: ~€60.000; 100% aandelen: ~€95.000, maar met −61% onderweg).
- **Buiten de steekproef (sinds 2007)**: 8,28% per jaar tegen 8,10%, diepste daling **−11,0% tegen −23,4%** →
  **geslaagd** volgens het ontwerp (≤ 1 pp minder rendement én ≥ 25% minder diep: 53% minder diep).
- Eerlijk: in **2013-2026 alleen** (een lange stijgende markt zonder diepe crash) **faalt** hij die toets: 0,53 pp per jaar
  minder dan 60/40 en maar 7% minder diepe daling. De trendfilter is een verzekering: hij kost in rustige jaren wat
  rendement en betaalt zich terug in een crash als 2000-2003 of 2008.
- Van de drie extra regels uit het ontwerp bleef er **één**: de trendfilter. Het volatiliteitsdoel en de dalingsstop gingen
  eruit (zie "Welke regels bleven").

## Bronnen (gratis, vrij te gebruiken) en benaderingen

De omgeving waarin dit gebouwd is, kon FRED, ECB, Bundesbank, Yahoo en Stooq niet bereiken. Daarom zijn de reeksen
gebouwd uit de "core"-datasets van datahub.io, gespiegeld op GitHub, allemaal publiek domein (ODC-PDDL) of CC-BY:

| Reeks | Bron | Staat voor | Let op |
|---|---|---|---|
| Aandelen | S&P 500 maandgemiddelde + dividend (Robert Shiller, `datasets/s-and-p-500`), in euro | VWCE / IWDA+EIMI | **alleen VS-aandelen**: de wereldindex is nu ~65-70% VS, vroeger minder. Okt-nov 2026 zonder dividendcijfer: laatste rendement doorgetrokken |
| Obligaties | synthetische 10-jaarsobligatie uit de VS-10-jaarsrente (Fed H.15 via Shiller), lokale munt | euro-staatsobligaties (~7-8 jaar looptijd) | **VS-rente in plaats van euro-rente**; "lokale munt" = alsof valuta-afgedekt, zonder het renteverschil van de afdekking (voor een euro-belegger meestal −1 tot −2 pp per jaar). Dat bevoordeelt 60/40 (40% obligaties) meer dan de robo (30%), dus de vergelijking is eerder streng voor de robo. Gevoeligheid zonder afdekking hieronder |
| Goud | World Bank Pink Sheet, maandgemiddelde (`datasets/gold-prices`), in euro | fysiek goud-ETC | maandgemiddelde |
| Geldmarkt | 1-maands Euribor (EMMI, `datasets/euribor`) − 0,10 pp | XEON (€STR) | begint in 1999: daarom start de test in feb 1999 |
| Wisselkoers | Fed H.10, maandgemiddelde (`datasets/exchange-rates`); vóór 1999 D-mark / 1,95583 | ECB-koers | |
| Inflatie | eurozone, jaarcijfer (World Bank, `datasets/inflation`, CC-BY 4.0), gelijk over de maanden | HICP | 2026 nog niet gepubliceerd: cijfer 2025 |

Opbouw: `src/scripts/roboBuildHistory.ts` → `src/data/roboHistory.json` (443 maanden, 1990-2026; de test gebruikt
1999-2026, de jaren ervoor alleen om de trendfilter op te warmen).

**Maandgemiddelden en vooruitkijken.** Alle reeksen zijn maandgemiddelden. Het rendement van het ene gemiddelde naar het
volgende begint een halve maand vóór het einde van de maand waarop een signaal genomen wordt; een signaal op dezelfde
maand zou dus een deel van zijn eigen rendement "zien" (dat flatteert trendregels). Elk signaal komt daarom **één extra
maand later** (`SIGNAL_LAG`). Zonder die vertraging was de robo mooier (7,25% en −15,8%); dat cijfer gebruiken we niet.
Maandgemiddelden maken dalingen ook iets minder diep dan ze op slotkoersen waren (bij alle strategieën even).

**Kosten** (in elke strategie, ook 60/40): lopende kosten VWCE 0,22%, obligaties 0,15%, goud 0,25%, XEON 0,10% per jaar;
per handel 0,10% (aandelen, obligaties), 0,15% (goud), 0,03% (geldmarkt) voor spread en slippage. Geen commissie en geen
wisselkoerskost (Trading 212, euronoteringen). Bij dubbele handelskosten verandert weinig (7,08% i.p.v. 7,13%).

## Opzet van de test (vooraf vastgelegd)

- Vergelijking: **60/40** (60% aandelen, 40% obligaties, elke maand herbalanceerd, zelfde kosten) en **100% aandelen**
  (kopen en houden). De robo herbalanceert alleen buiten de band (5 pp of 25% van een klein blok).
- Elke regel uit het ontwerp is **niet** afgesteld: de getallen (10 maanden, 2% marge, helft naar de geldmarkt, 10%
  volatiliteit, −15%, 5 pp) komen uit het ontwerp of uit Faber (2007), niet uit deze data.
- **Buiten de steekproef = sinds 2007.** Faber legde de 10-maandsregel in 2007 vast op data tot 2006; 2007-2026 heeft
  dus niemand gezien bij het kiezen. Daarnaast worden twee helften getoond (1999-2012 en 2013-2026).
- Een regel blijft **alleen** als hij **sinds 2007 én over de hele test** de Sharpe niet verlaagt (meer dan 0,02) en de
  Calmar (rendement per eenheid diepste daling) verhoogt, tegen dezelfde robo zonder die regel. Wat een helft verliest,
  staat erbij. Een regel die nooit iets veranderde, gaat eruit (minder code = minder kans op fouten).
- `test/robo-backtest.test.ts` draait deze test opnieuw en faalt als de regels die echt draaien (`DEFAULT_RULES`)
  afwijken van wat de test kiest, of als de slaagcriteria sinds 2007 niet meer gehaald worden.

Eén ding eerlijk vermeld: ik heb eerst de twee helften bekeken, en pas daarna "sinds 2007" als hoofdtoets vastgelegd.
De keuze is te verdedigen (het is de enige periode die écht buiten zicht lag van wie de regel bedacht), maar ze is niet
blind gemaakt. Daarom staat de mislukte tweede helft overal naast het resultaat, ook op het dashboard.

## Resultaten (Gebalanceerd, na kosten)

| Periode | Strategie | Rendement/jaar | Schommeling | Sharpe | Sortino | Diepste daling | Slechtste 12 mnd | Langst onder water |
|---|---|---|---|---|---|---|---|---|
| **1999-2026** | Robo | **7,13%** | 6,8% | **0,83** | 1,27 | **−18,5%** | −12,8% | 62 mnd |
| | 60/40 | 6,64% | 7,9% | 0,67 | 0,98 | −27,7% | −20,5% | 121 mnd |
| | 100% aandelen | 8,43% | 13,8% | 0,55 | 0,77 | −60,8% | −39,5% | 161 mnd |
| | Gebalanceerd vast (zonder regels) | 6,89% | 8,0% | 0,69 | 1,01 | −29,2% | −21,9% | 116 mnd |
| **2007-2026** (buiten steekproef) | Robo | **8,28%** | 6,8% | **1,07** | 1,65 | **−11,0%** | −10,1% | 30 mnd |
| | 60/40 | 8,10% | 7,6% | 0,94 | 1,41 | −23,4% | −16,3% | 35 mnd |
| | 100% aandelen | 11,42% | 13,3% | 0,81 | 1,17 | −46,6% | −34,7% | 56 mnd |
| **1999-2012** | Robo | 5,15% | 6,5% | 0,44 | 0,66 | −18,5% | −12,8% | 62 mnd |
| | 60/40 | 3,72% | 8,4% | 0,19 | 0,27 | −27,7% | −20,5% | 121 mnd |
| **2013-2026** | Robo | 9,11% | 7,1% | 1,21 | 1,83 | −11,0% | −10,1% | 23 mnd |
| | 60/40 | 9,64% | 7,3% | 1,24 | 1,95 | −11,8% | −11,6% | 25 mnd |
| | 100% aandelen | 15,68% | 12,2% | 1,22 | 1,86 | −19,9% | −9,5% | 10 mnd |

Slaagcriteria van het ontwerp (≥ 60/40 − 1 pp per jaar én ≥ 25% minder diepe daling):
**sinds 2007 geslaagd** (+0,17 pp, 53% minder diep), **hele test geslaagd** (+0,49 pp, 33% minder diep),
**2013-2026 niet geslaagd** (−0,53 pp, maar 7% minder diep).

De trendfilter stond 22% van de maanden "uit" (dan half aandelen); de robo herbalanceert ~1,5 keer per jaar, omzet
~31% per jaar, kosten van handelen ~0,05% per jaar.

## Welke regels bleven, en waarom

Getest in volgorde, telkens tegen dezelfde robo zonder die regel:

| Regel (uit het ontwerp) | Sinds 2007: Sharpe / Calmar met vs zonder | Hele test | 1999-2012 | 2013-2026 | Besluit |
|---|---|---|---|---|---|
| Trendfilter (10 mnd, 2% marge, helft naar geldmarkt) | 1,05 / 0,71 vs 0,96 / 0,38 | 0,83 vs 0,71 | beter | slechter | **aan** |
| Volatiliteitsdoel 10% (zonder hefboom) | 1,05 / 0,71 vs 1,07 / 0,75 | 0,83 vs 0,83 | beter | slechter | **uit** |
| Daling −15%: geen nieuwe aandelen tot de trend terug is | geen verschil | geen verschil | – | – | **uit** (deed nooit iets: de trendfilter grijpt eerder in) |

De −10%-melding aan Jarne blijft (dat is geen handelsregel, alleen een bericht in het overzicht).

Waarom de volatiliteitsregel weinig doet: met maandcijfers is een schatting over 12 maanden traag, en de trendfilter
haalt het grootste deel van het risico er al uit. Live zou hij op 60 dagkoersen rekenen; ook daar is het bewijs uit deze
test te zwak om hem aan te zetten.

## Gevoeligheid (de gekozen robo, telkens één ding anders)

| Variant | 2007-2026: rendement / daling / Sharpe | 1999-2026: rendement / daling / Sharpe |
|---|---|---|
| Gekozen | 8,28% / −11,0% / 1,07 | 7,13% / −18,5% / 0,83 |
| Band 3 pp | 8,22% / −11,3% / 1,07 | 7,10% / −18,1% / 0,83 |
| Band 8 pp | 8,34% / −11,3% / 1,08 | 7,20% / −17,9% / 0,84 |
| Trend: alle aandelen eruit (Faber klassiek) | 7,82% / −12,6% / 1,05 | 7,07% / −12,6% / 0,87 |
| Trend: zonder 2% marge | 8,22% / −11,0% / 1,10 | 7,18% / −15,9% / 0,87 |
| Trend: 12 maanden | 8,30% / −10,7% / 1,07 | 7,23% / −15,9% / 0,85 |
| + volatiliteitsdoel 8% | 7,66% / −11,1% / 1,01 | 6,60% / −15,4% / 0,79 |
| + volatiliteitsdoel 12% | 8,20% / −11,4% / 1,06 | 7,12% / −17,6% / 0,83 |
| Handelskosten ×2 | 8,22% / −11,1% / 1,07 | 7,08% / −18,6% / 0,83 |
| Zonder extra maand vertraging (flatteert) | 8,15% / −11,5% / 1,06 | 7,25% / −15,8% / 0,86 |
| Obligaties zonder valuta-afdekking: robo | 8,62% / −12,2% / 1,00 | 7,25% / −23,0% / 0,74 |
| idem: 60/40 | 8,46% / −22,3% / 0,86 | 6,66% / −36,5% / 0,58 |

Lezing: geen klif. Band 3, 5 of 8 maakt weinig uit (5 blijft, zoals ontworpen). "Zonder marge" en "12 maanden" zien er
iets beter uit over de hele test, maar dat is precies het soort bijstellen op dezelfde data dat we vermijden; de
ontwerpwaarden blijven. "Alles eruit" (Faber klassiek) geeft een ondiepere daling over de hele test, maar kost sinds 2007
rendement en verdubbelt de omzet; de helft blijft. Zonder valuta-afdekking van de obligaties blijft de robo duidelijk
rustiger dan 60/40.

## Wat kun je verwachten? (per profiel, 1999-2026, na kosten)

"Slecht / mediaan / goed" = de 10% slechtste, de middelste en de 10% beste uitkomst over alle startmaanden. De vensters
overlappen: 27 jaar bevat maar een paar echt verschillende periodes van 10 of 20 jaar, dus de randen zijn onzeker.
Inflatie eurozone in deze periode: **2,3% per jaar**.

| | Rustig (40/50/5/5) | **Gebalanceerd** (60/30/5/5) | Groei (80/15/5/0) | 60/40 ter vergelijking |
|---|---|---|---|---|
| Gemiddeld per jaar 1999-2026 | 6,05% | 7,13% | 8,21% | 6,64% |
| Gewoon jaar (mediaan, 1 jaar) | +6,0% (na inflatie +3,7%) | +6,7% (+4,8%) | +7,8% (+5,7%) | +8,0% (+5,7%) |
| 8 op 10 jaren tussen | −0,9% en +14,1% | −3,4% en +18,1% | −6,4% en +23,5% | −7,2% en +17,8% |
| Per jaar over 5 jaar: slecht / mediaan / goed | +3,3% / +5,9% / +8,5% | +2,1% / +7,7% / +10,8% | +0,8% / +9,3% / +13,7% | 0,0% / +8,0% / +12,1% |
| Per jaar over 10 jaar: slecht / mediaan / goed | +4,2% / +6,3% / +7,7% | +2,9% / +8,2% / +9,6% | +1,8% / +9,7% / +11,9% | +0,8% / +8,0% / +11,0% |
| Idem na inflatie (mediaan) | +3,9% | +6,0% | +7,7% | +5,9% |
| Slechtste kalenderjaar | −11,4% (2022) | −10,1% (2022) | −15,8% (2002) | −16,0% (2008) |
| Beste kalenderjaar | +16,4% (2024) | +23,3% (2024) | +30,2% (2024) | +21,6% (2019) |
| Kans op een verliesjaar | 8% | 15% | 19% | 15% |
| Kans op verlies na 5 jaar | 0% | 2% | 6% | 10% |
| Diepste daling | −12,9% (dec 2021 → okt 2022, terug mrt 2024: 17 mnd) | −18,5% (sep 2000 → feb 2003, terug dec 2005: 34 mnd) | −29,3% (sep 2000 → feb 2003, terug mrt 2010: 85 mnd) | −27,7% (terug nov 2010: 93 mnd) |
| €200/maand, 5 jaar (€12.000 ingelegd) | €12.863 / €14.080 / €15.072 | €12.403 / €14.571 / €15.903 | €11.945 / €15.131 / €16.959 | €11.708 / €14.779 / €16.162 |
| €200/maand, 10 jaar (€24.000) | €30.097 / €33.940 / €36.202 | €30.878 / €37.006 / €40.183 | €30.144 / €41.256 / €45.494 | €27.650 / €38.068 / €41.673 |
| €200/maand, 20 jaar (€48.000) | €89.913 / €97.906 / €101.448 | €107.859 / €116.689 / €129.040 | €119.025 / €140.519 / €166.803 | €110.332 / €122.124 / €133.400 |

Lezing in gewone taal (Gebalanceerd): reken op **ongeveer 6-8% per jaar over lange periodes vóór inflatie, 4-6% erna**,
met ongeveer **één verliesjaar op zeven**, een slecht jaar van rond −10%, en een daling tot ~−20% die een paar jaar kan
duren. Over 20 jaar haalde de robo bij een maandelijkse inleg iets minder in het midden dan 60/40 (de trendfilter kost
in stijgende jaren), maar met minder diepe putten onderweg: dat is de ruil die "zo steady mogelijk" vraagt.
Wie meer rendement wil en langere, diepere dalingen aankan: Groei. Wie rust boven alles zet: Rustig (geen enkele
5-jaarsperiode met verlies in deze test).

## Wat ik zou veranderen als het faalt, en wat nog beter kan

1. **Echte euro-data** zodra de omgeving FRED/ECB mag lezen: euro-staatsrentes (ECB/Bundesbank), MSCI World of de
   ETF-koersen zelf (IWDA sinds 2009, VWCE sinds 2019) en €STR. De test opnieuw draaien met dezelfde vooraf vastgelegde
   regels; als de trendfilter dan sinds 2007 niet meer helpt, gaat hij uit (de test faalt dan vanzelf).
2. **Maandeinde-koersen** in plaats van maandgemiddelden; dan kan de extra maand vertraging weg.
3. Als 2013-2026-achtige jaren de norm worden (lange stijging zonder crash), kost de trendfilter ~0,5 pp per jaar.
   Een alternatief om dan te testen (niet nu, geen bijstellen achteraf): "Gebalanceerd vast" zonder regels, die in de
   tweede helft 9,99% haalde maar in 2008 dieper ging.

## Papier, demo, echt

- **Papier (nu)**: €10.000 (instelbaar), werkdagen 16:47 Praag (Xetra open, niet in het eerste/laatste kwartier),
  koersen uit twee bronnen (Yahoo + Stooq of de andere euronotering, ≤ 1% verschil, niet ouder dan 4 dagen), elke
  beslissing met reden in `RoboDecision`, orders met eigen sleutel in `RoboOrder`, aankopen met datum in `RoboLot`.
- **Demo**: Trading 212-demo via de officiële API, alleen als `T212_DEMO_API_KEY` en `T212_DEMO_API_SECRET` in Railway
  staan en `robo.settings.mode = "demo"`. Elke ronde stemt hij de posities af; elk verschil of een order zonder bekende
  uitkomst zet alles stil (nooit opnieuw versturen: de API is niet idempotent).
- **Echt**: bestaat niet in de code. De live host wordt geweigerd; "echt" is geen instelling. Pas na de demo-fase en
  Jarnes akkoord.

### Wat Jarne moet doen voor de demo (alleen dit; nagekeken tegen de officiële hulp en docs, 22 dec)

1. Log in op Trading 212 (app of https://app.trading212.com) met een **Invest**-rekening (de API werkt alleen voor
   Invest en Stocks ISA).
2. Schakel naar het oefenaccount: **"Switch to Practice"** (een sleutel die in Practice gemaakt wordt, is een
   demosleutel; een sleutel van het echte account werkt niet op de demo).
3. Ga naar **Settings → API (Beta)**, accepteer de verplichte risicowaarschuwing, en tik **Generate API key**.
   Geef hem een naam (bv. "Brain robo demo") en vink alleen aan: account data, portfolio, orders (lezen én plaatsen),
   metadata. Geen IP-beperking: Railway heeft geen vast uitgaand IP-adres.
4. Je krijgt een **API key** en een **API secret**; het secret wordt maar één keer getoond.
5. Zet ze in Railway bij de Brain-service (Variables): `T212_DEMO_API_KEY` en `T212_DEMO_API_SECRET`. Niet in de chat.
6. Zeg "demo aan" (of zet op het dashboard de modus op demo via `POST /api/robo/settings { "mode": "demo" }`).

Bronnen: Trading 212 Help Centre "Trading 212 API key"
(https://helpcentre.trading212.com/hc/en-us/articles/14584770928157-Trading-212-API-key), Trading 212 Public API docs
(https://docs.trading212.com/api, sectie Authentication: Basic met key:secret; equity orders: verkopen met negatieve
hoeveelheid, live alleen marktorders, alleen in de hoofdmunt). Kon docs.trading212.com zelf niet openen vanuit deze
omgeving; de punten komen uit de zoekresultaten van die pagina's en uit de open-source client `bennycode/trading212-api`
(eindpunten `/api/v0/equity/orders/market`, `/equity/portfolio`, `/equity/account/cash`, `/equity/metadata/instruments`).
De ISIN's en Xetra-symbolen van de ETF's (VWCE IE00BK5BQT80, Xtrackers Eurozone Government Bond 1C LU0290355717,
Xetra-Gold DE000A0S9GB0, XEON LU0290358497) moeten vóór de demo nagekeken worden bij Trading 212: de robo zoekt de
euronotering zelf op ISIN en doet niets als die ontbreekt.
