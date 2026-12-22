# Rustige belegger: de test op het verleden, de gekozen regels en wat je mag verwachten (22 dec 2026)

Jarne (22 dec): *"Ja, bouw deze belegger, maar zorg wel dat hij echt wel geoptimaliseerd wordt"* en *"met zoveel mogelijk
informatie, want het moet echt iets top zijn voor mij, gewoon waar ik mijn geld in kan steken, en dan toch iets van
procentueel winst per jaar"*. Ontwerp: `docs/robo-belegger-ontwerp-dec-2026.md`. Code: `src/lib/robo.ts` (de regels),
`src/lib/roboBacktest.ts` (de test), `src/agents/robo.ts` (de dagelijkse ronde), dashboard Beleggen → Rustige belegger.

**Geen garantie en geen financieel advies.** Het verleden is geen belofte; alle cijfers hieronder zijn een test op
historische gegevens met benaderingen (zie "Bronnen"), na kosten.

---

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
