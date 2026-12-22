# Copytrader doorgelicht + ontwerp van een rustige robo-belegger (22 dec 2026)

Jarne (22 dec): *"dat ik met de copytrader een bepaald bedrag kan geven en hij trade, belegt in ETF's, whatever, alles
voor mij doet, zo steady mogelijk, en alles zelf berekent, zelf bepaalt waarom hij koopt, waarom hij een trade stopt,
waarom hij verkoopt. En als er dingen bij moeten komen, aangepast, extra API's, moet het gebeuren."*

Dit document heeft drie delen: (1) wat er nu draait en wat eraan mankeert, met de cijfers van vandaag, (2) een ontwerp
voor wat Jarne eigenlijk vraagt: een rustige, uitlegbare robo-belegger, en (3) wat we houden, herstellen en vervangen.
Echt geld blijft Jarnes beslissing (CLAUDE.md "Autonomy widened"): dit is een plan voor papier eerst.

**Gebouwd (22 dec, na Jarnes "Ja, bouw deze belegger"):** de test op 1999-2026, welke regels bleven en waarom, en wat je
per profiel mag verwachten staan in `docs/robo-belegger-backtest-dec-2026.md`. Wat afwijkt van dit ontwerp, door de test:
het volatiliteitsdoel en de dalingsstop (−15%) staan uit (geen verbetering buiten de steekproef); de profielen heten
Rustig (40/50/5/5), Gebalanceerd (60/30/5/5) en Groei (80/15/5/0); de copytrader is geparkeerd als geldbeheerder.

**Herzien (22 dec, avond; Jarne: "85% zo goed als vast, 15% om mee te spelen", en fysiek goud/zilver):** de robo is nu
een Basis (85%: aandelen/obligaties/5% goud per profiel, kopen en houden, jaarlijks kijken met een band van 10 pp, géén
trendfilter) plus een Speelpot (15%: elke maand de sterkste twee van aandelen/obligaties/goud als ze de geldmarkt
verslaan, stop op −20% van zijn eigen top, winst alleen richting de Basis). Jarnes fysieke goud en zilver telt mee in het
goudblok en wordt nooit verhandeld. Cijfers en keuzes: deel 2 en 3 van `docs/robo-belegger-backtest-dec-2026.md`.

**Geen beleggings- of belastingadvies.** De belastingpunten hieronder zijn wat je moet laten nakijken, geen antwoord.

---

## Deel 1 — Wat er nu draait

| Onderdeel | Agent | Wat het doet | Stand 22 dec |
|---|---|---|---|
| Copy-trader | `copytrade` (bedrijf `copy-trade`) | Volgt FOMO-traders, Solana-wallets en Hyperliquid-traders op papier, 10 strategieën | 7 memecoin-strategieën gestopt op 12 dec (allemaal verlies); `hl` −€23,77 op 1.620 trades, `patterns` −€49,57 op 987, `brain` −€35,89 op 162 |
| Lerende trader | `learner` | Dagboek van elk signaal, model + lessen, papieren portefeuille van €100 | €81,86 (−18,1% sinds 12 dec; BTC −5,5%), 0 posities open, laatste aankoop 16 dec |
| Swing | `swing` | Dagkaarsen, 2 weken–12 maanden | €100, nog nooit een trade (7 dagen) |
| Beleggingsradar | `invest` (bedrijf `beleggen`) | Aandelenscan VS/EU, Coinbase-crypto-overzicht, stortingsplan (85% brede ETF) | Werkt; 0 eigen posities ingevuld, koopt nooit zelf |

Wat het verhandelt: **memecoins op Solana** (FOMO, wallets) en **perpetuals op Hyperliquid** (o.a. BTC, ZEC, MORPHO,
VVV, en tokenized aandelen zoals `xyz:NVDA`, `xyz:ANT`). Dat is het tegenovergestelde van "steady, ETF's".

## Deel 1b — Wat er mis is (met bewijs)

### Bugs (2 hersteld in deze commit)

1. **Eén order werd 10–20 signalen** *(hersteld)*. Een Hyperliquid-trader die één order plaatst, krijgt die vaak in
   stukjes gevuld. Elke vulling werd een apart signaal: op 20 dec 14:27 stond "MORPHO niet gekocht (al 5 posities open)"
   **20 keer** in dezelfde seconde in het logboek; op 22 dec 13:37 kwamen **10 identieke BTC-signalen** binnen. Gevolg:
   de instapcontrole liep 20 keer, en het model en de lessen telden één trade 20 keer (grote orders wogen tot 20× zwaarder).
   Fix: `pollHl` (`src/agents/copytradeSources.ts`) maakt alleen een signaal bij de eerste opening van een trader in een
   munt en richting; bijkopen terwijl zijn signaal nog open staat, is geen nieuwe beslissing.
2. **Eén verkeerd geprijsde memecoin maakte het weekscorebord zinloos** *(hersteld)*. Week 52: "alles kopiëren"
   **+808%** gemiddeld over 605 trades — één signaal met ~4.900× (zelfde soort fout als de what-if-melding
   "LENDR boven 100x weggelaten"). Fix: `weeklyScores` (`src/lib/scoreboard.ts`) laat resultaten boven 100× weg, zoals
   de what-if al deed.

### Logica en resultaten

3. **Er is geen voorspellende kracht.** Het model van de lerende trader heeft op de nieuwste 2.064 trades een AUC van
   **0,53** (0,50 = muntje opgooien). Alle papieren strategieën staan na kosten in het rood.
4. **De backtest liegt door selectie.** De Hyperliquid-backtest zegt **+€1.441, 62,6% winst** op 4.943 trades; dezelfde
   traders live gevolgd: **43% winst, −€23,77**. Traders worden gekozen *omdat* hun verleden goed was (survivorship /
   selectiebias); dat verleden herhaalt zich niet.
5. **De regels draaien rond.** De patronen-studie vindt elke 12 uur andere regels ("nieuw 9, vervallen 25, terug 12" op
   20 dec; "nieuw 4, vervallen 25, terug 9" op 21 dec). Regels die zo snel komen en gaan, zijn ruis (overfitting).
6. **Scorebord meet iets anders dan de portefeuille.** Week 51 "eigen oordeel +5,8% per trade" terwijl de €100-portefeuille
   in die week van €112 naar €84 ging. Het scorebord middelt per trade (€10 per stuk, alles even zwaar); de portefeuille
   rekent met echte inzet, limieten en de BROK-fout. Voor Jarne telt alleen de portefeuille.
7. **BROK (16–21 dec)**: 5× dezelfde munt in 0,1 s (race), gekocht op de top met score 100 terwijl het nieuws negatief
   was, niet verkocht na een scammelding op X, dode posities blokkeerden 5 dagen alles (341 geweigerde instappen). Op
   21 dec hersteld (databaseslot, dubbele scamcheck, scamverkoop, dode posities tellen niet mee). Les: de hele aanpak
   draait op munten waar oplichting de norm is (onderzoek dat de trader zelf vond: ~98,6% van de Pump.fun-tokens werd
   pump-and-dump of rugpull).
8. **Stilstand sinds de herstart.** Sinds 21 dec 16:04 geen enkele papieren aankoop: de Solana-signalen zijn bijna weg
   (FOMO/wallets), en de Hyperliquid-signalen scoren onder 55 ("twijfel"/"overslaan"). Swing deed in 7 dagen niets.
9. **Wallets-bron levert al 8 dagen niets**: "0/131 goede wallets" elke ochtend, terwijl er dagelijks ~4.200 Helius-credits
   aan opgaan.

### Herhaalde fouten in de logs

10. **Decrypt-nieuws time-out** (21 dec 03:39, 23:09; 22 dec 02:54) en **CoinDesk elke run "niet bereikbaar"** sinds
    zeker 20 dec: 1 van de 4 nieuwsfeeds valt structureel weg. Niet vanuit deze omgeving te testen (host geblokkeerd);
    de bron faalt zacht, de rest loopt door. Te doen: CoinDesk-feed-URL nakijken of de bron vervangen.
11. **Hyperliquid "te veel aanvragen" (429)** bijna elke ochtend bij het vernieuwen van de bronnen, en GeckoTerminal/CoinGecko
    429 af en toe.
12. **Patronen-uitleg afgekapt** (max_tokens, 16–21 dec): al opgelost op 21 dec (sinds 22 dec geen melding meer).
13. **Beleggingsradar: Yahoo-koers ROG.SW HTTP 404** elke werkdag (Roche); en "0 posities gecontroleerd" omdat er geen
    eigen posities ingevuld zijn.

### Risicobeheer: wat ontbreekt

- Geen doel op portefeuilleniveau (geen maximale daling, geen volatiliteitsdoel); alleen limieten per trade en per dag.
- Geen spreiding: alles is crypto, grotendeels memecoins, met korte posities op perpetuals.
- Echte-geldpaden bestaan in de code (Hyperliquid-orders via `hyperliquidTrade.ts`, een Solana-wallet in
  `copytradeLive.ts`), achter Jarnes akkoord en uitgeschakeld (`live.on = false`). Ze passen niet bij het doel.

**Conclusie deel 1:** de copytrader is een onderzoeksmachine voor kortetermijnspeculatie. Hij is technisch rijk (dagboek,
walk-forward, tijdmachine, lessen), maar de markt die hij bespeelt heeft geen voorspelbare winst na kosten, en het doel
van Jarne (rustig vermogen beheren) vraagt iets anders.

---

## Deel 2 — Ontwerp: een rustige robo-belegger

### Het idee in één zin

Jarne geeft een bedrag; de robo verdeelt het over een paar brede, goedkope ETF's volgens een vaste mix, houdt die mix
in balans, en schakelt alleen naar defensief volgens een paar eenvoudige, decennia lang geteste regels. Elke beslissing
(ook "niets doen") krijgt een reden in gewone taal.

### Wat hij mag kopen (universum)

Alleen **UCITS-ETF's in euro** (EU-beleggers mogen de meeste Amerikaanse ETF's niet kopen: geen KID onder PRIIPs),
**accumulerend** waar het kan (geen jaarlijkse dividendbelasting om te regelen), genoteerd op Xetra of Euronext:

| Blok | Voorbeeld (nakijken of de broker het heeft) | Rol |
|---|---|---|
| Wereldaandelen | Vanguard FTSE All-World (VWCE) of iShares MSCI World (IWDA/EUNL) + Emerging Markets | groei |
| Euro-staatsobligaties | iShares Core € Govt Bond of vergelijkbaar | buffer bij een crash |
| Geldmarkt (cash met rente) | Xtrackers EUR Overnight Rate Swap (XEON) | veilige haven, rente ~ECB |
| Goud (klein) | fysiek goud-ETC | spreiding bij inflatie/crisis |
| Crypto (optioneel, apart) | hoogstens 5%, alleen BTC/ETH | kleine kans-pot; nooit memecoins |

Geen hefboom, geen short, geen losse aandelen in de kern, geen derivaten.

### De strategie (bewezen en uitlegbaar)

1. **Vaste mix per profiel.** Voorbeeld "Rustig": 60% aandelen, 30% obligaties, 5% goud, 5% geldmarkt. Jarne kiest het
   profiel één keer ("Voorzichtig" 40/50/5/5, "Rustig" 60/30/5/5, "Groei" 80/15/5/0).
2. **Herbalanceren met banden.** Elke dag gecontroleerd, maar alleen gehandeld als een blok meer dan **5 procentpunt**
   (of 25% relatief) van zijn doel afwijkt. Nieuw geld koopt altijd eerst wat onder zijn doel zit (dan hoeft er bijna
   nooit verkocht te worden: goedkoper en beter voor de belasting).
3. **Trendfilter (maandelijks).** Op de laatste handelsdag van de maand: staat wereldaandelen onder zijn
   10-maandsgemiddelde (met 2% marge), dan gaat de helft van het aandelenblok naar de geldmarkt tot het er weer boven
   staat. Bron: Faber (2007) "A Quantitative Approach to Tactical Asset Allocation" — minder diepe dalingen (2008, 2022),
   ongeveer hetzelfde rendement. Alleen maandelijks, zodat hij niet heen en weer zwiept.
4. **Volatiliteitsdoel.** Als de beweeglijkheid van aandelen (60 dagen) zo hoog is dat de hele portefeuille boven ~10%
   per jaar zou schommelen, wordt het aandelenblok kleiner (nooit groter dan de mix: geen hefboom).
5. **Dalingsregels.** Portefeuille −10% van de top: melding aan Jarne, niets verkopen. −15%: geen nieuwe aankopen van
   aandelen tot de trend weer positief is. Nooit "alles verkopen uit paniek": de regels hierboven doen het werk.

Elke regel is een getal dat in een tabel staat; de bestaande zelfverbetering (`levers`, walk-forward) mag ze **alleen
testen op papier** en alleen voorstellen, binnen vaste grenzen (bijv. band 3–8 pp). Niet elke nacht iets nieuws: de
waarde van deze aanpak is juist dat hij stil zit.

### Wanneer koopt, verkoopt of stopt hij — en waarom

| Moment | Actie | Reden in het logboek (voorbeeld) |
|---|---|---|
| Storting van Jarne | kopen van wat onder het doel zit | "€500 gestort: obligaties 26% (doel 30%) → €400 obligaties; goud 4% → €100 goud" |
| Dagcontrole, alles binnen de banden | niets | "Geen actie: grootste afwijking aandelen +2,1 pp (band 5 pp)" |
| Blok buiten de band | herbalanceren (verkoop te veel, koop te weinig) | "Aandelen 66,3% (doel 60%, band 5): €630 aandelen → obligaties" |
| Maandeinde, aandelen onder 10-maandsgemiddelde | helft aandelen → geldmarkt | "VWCE €101,2 < 10-mnd-gem €104,9 −2%: trendfilter uit, 30% → geldmarkt" |
| Volatiliteit hoog | aandelenblok kleiner | "60-d-volatiliteit 28%: aandelen naar 45% om op ~10% totaal te blijven" |
| Daling −15% | geen nieuwe aandelenaankopen | "Portefeuille −15,4% van de top: pauze aandelen tot trend positief" |
| Fout of twijfel aan data | niets, en melden | "Twee koersbronnen verschillen 3,2% bij IWDA: geen order vandaag" |

Elke beslissing wordt bewaard met: datum, actie, ETF, aantal, prijs, regel + getallen, gewichten vóór en na, kosten.
Dat is dezelfde aanpak als de papieren portefeuille nu (elke koop/verkoop met reden), maar dan ook voor "niets doen".

### Risicolimieten (hard, in code)

- Hoogstens 1 herbalancering per week, hoogstens 10 orders per maand; geen order onder €25.
- Geen order als de koers van twee bronnen meer dan 1% verschilt, of de laatste koers ouder is dan 1 handelsdag.
- Elke order idempotent met een eigen sleutel (Trading 212's API is in beta *niet* idempotent: twee keer versturen = twee
  orders — precies de BROK-fout; daarom: eerst opslaan, dan versturen, en nooit opnieuw zonder de stand bij de broker te
  lezen).
- Elke dag afstemmen: wat de broker zegt dat we hebben = wat wij denken dat we hebben. Verschil → alles stil, melding.
- Crypto-blok hoogstens 5%, nooit hefboom, nooit iets buiten BTC/ETH.

### Kosten

- Trading 212: geen commissie op ETF's; wisselkoerskost 0,15% als je niet in euro koopt → alleen euronoteringen kopen.
- Spread: handelen alleen tijdens de beurs (Xetra 09:00–17:30), niet in het eerste en laatste kwartier.
- Lopende kosten ETF's ~0,07–0,25% per jaar.
- Met weinig orders (een paar per maand) blijven de kosten ruim onder 0,5% per jaar.

### Belastingen (Belg die in Praag woont) — te laten nakijken

Wat bepaalt alles: **in welk land is Jarne fiscaal inwoner?** Dat zegt een belastingadviseur, niet deze tekst.

- **Als Tsjechisch inwoner** (waarschijnlijk als hij er woont en werkt): winst op effecten is vrijgesteld na **3 jaar
  bezit** (time test), of als de **bruto verkoopopbrengst onder CZK 100.000 per jaar** blijft; de grens van CZK 40 miljoen
  voor de time test vervalt vanaf 2026 voor effecten. Crypto heeft sinds 2025 ook een 3-jaarstest en een eigen
  CZK 100.000-grens. Gevolg voor het ontwerp: **zo weinig mogelijk verkopen**, herbalanceren met nieuw geld, per aankoop
  (lot) de aankoopdatum bewaren en liefst lots ouder dan 3 jaar verkopen. Accumulerende ETF's: geen jaarlijkse dividenden.
- **Als Belgisch inwoner**: sinds 1 jan 2026 een **meerwaardebelasting van 10%** op financiële activa met een vrijstelling
  van ~€10.000 per jaar (wet van april 2026); de **beurstaks (TOB)** op elke aankoop/verkoop (tarief hangt af van het soort
  ETF; bij een buitenlandse broker vaak zelf aangeven); de **Reynderstaks** bij fondsen met veel obligaties; en een
  buitenlandse rekening melden bij het Centraal Aanspreekpunt van de NBB.
- Nakijken bij een Tsjechische *daňový poradce*: fiscale woonplaats, de time test per lot, aangifte van een buitenlandse
  broker, en de Belgisch-Tsjechische dubbelbelastingregels.

### Welke broker en API (voor een EU-belegger in Tsjechië)

| Broker | Officiële API | Echte orders via API | Goed | Minder goed |
|---|---|---|---|---|
| **Trading 212** (Invest-rekening) | ja, sleutel + geheim (HTTP basic), **demo- en live-omgeving** | ja, live alleen *marktorders* op aantal (fracties kunnen) | eenvoudig, geen commissie, UCITS-ETF's, fracties, demo-omgeving met dezelfde API | beta, niet idempotent, live geen limietorders, alleen in de hoofdmunt |
| **Interactive Brokers** (IBKR Pro) | Web API via Client Portal Gateway (retail), of TWS API | ja, alle ordertypes | professioneel, goedkoop, alles verhandelbaar | retail moet de gateway draaien en regelmatig opnieuw inloggen met 2FA: lastig op Railway zonder toezicht |
| **Saxo** | OpenAPI, persoonlijk gebruik toegestaan voor retail | ja | volwaardig | voor retail geen refresh-tokens (opnieuw inloggen), hogere kosten; welke Saxo-entiteit Tsjechische klanten bedient nakijken |
| Alpaca | ja | ja | goede API | Amerikaanse broker; EU-retail mag de meeste VS-ETF's niet kopen → past niet |
| Lightyear, Scalable, XTB | geen open trading-API voor retail (XTB sloot zijn API in 2025; nakijken) | — | — | — |

**Aanbeveling: Trading 212** voor de start. Reden: de enige die met één sleutel onbemand op een server kan werken, met
een **demo-omgeving op exact dezelfde API** — de papierfase draait dus al op de echte API (orders, posities, afstemming),
zonder geld. Marktorders op aantal zijn genoeg voor een paar orders per maand in liquide ETF's tijdens de beurs.
De beta-zwakte (niet idempotent) vangen we zelf op (zie risicolimieten). **IBKR** is de upgrade als het bedrag groot
wordt of limietorders nodig zijn.

Koersdata: voor de papierfase de Trading 212-demo plus dagkoersen die de Brain al gebruikt (Yahoo, voor de radar);
**altijd een tweede bron** ter controle (bv. Stooq-dagkoersen of de koers die de broker teruggeeft), volgens Jarnes regel
"alles dubbel checken". Wisselkoersen: ECB (officieel, gratis). Yahoo's voorwaarden zijn niet bedoeld voor productie:
vóór echt geld de broker als hoofdbron gebruiken, en een betaalde bron (bv. EODHD) pas voorstellen als het nodig blijkt.

### De papierfase en wanneer Jarne beslist

1. **Historische test (meteen)**: de regels afspelen op 20+ jaar (2000–2026, met 2008, 2020, 2022), na kosten, tegen gewoon
   60/40 vasthouden. Geslaagd als: ongeveer hetzelfde rendement (≥ 60/40 − 1 pp per jaar) met een duidelijk kleinere
   maximale daling (≥ 25% minder diep), op de helft van de periode die de regels niet zag.
2. **Demo-fase (minstens 8 weken, Trading 212 demo)**: elke dag de robo laten beslissen en orders plaatsen op de demo.
   Geslaagd als: **0 dubbele of foute orders**, elke dag afstemming klopt, elke beslissing heeft een reden, geen dag
   gemist, alle meldingen correct.
3. **Rapport voor Jarne**: één pagina op het dashboard (Beleggen): wat hij deed en waarom, test 1 en 2 met cijfers,
   wat er misging en wat we leerden. Een tweede Claude-controle (criticus) leest het eerst.
4. **Jarne beslist** over echt geld en het bedrag. Begin klein (bv. €500–1.000), na 3 foutloze maanden pas meer.

Een rustige strategie bewijst zich niet in 8 weken op rendement; dat doet de historische test. De demo-fase bewijst dat
**de machine** foutloos werkt — en dat was precies wat er misliep bij BROK.

### Wat Jarne later moet doen (pas na de demo-fase; nog niet nu)

Dit is een ruwe lijst; vóór het versturen worden de schermen van dat moment nagekeken en krijgt hij één gecontroleerde
lijst met directe links (CLAUDE.md "Steps for Jarne").

1. Bij een belastingadviseur nagaan: fiscale woonplaats en de punten hierboven.
2. Een Trading 212 **Invest**-rekening openen (identiteit en telefoon: alleen hij kan dat).
3. In de app een API-sleutel maken met alleen de rechten die nodig zijn (rekening, portefeuille, orders), liefst beperkt
   tot het IP-adres van de server; sleutel + geheim in Railway zetten (nooit in de chat).
4. Profiel kiezen (Voorzichtig/Rustig/Groei) en het startbedrag.
5. Zijn akkoord voor echt geld (zoals nu: alleen hij).

---

## Deel 3 — Huidige opzet: houden, herstellen, vervangen

**Houden**
- Het dagboek-met-reden-principe, de papieren portefeuille-boekhouding, de dubbele check en het databaseslot bij
  instappen (BROK-fix), de walk-forward-test van hefbomen en de tijdmachine: hergebruiken voor de robo.
- De Beleggingsradar en zijn stortingsplan (85% brede ETF): de robo neemt de ETF-kern over; de radar blijft voor ideeën.
- Het leerloop-dashboard (scorebord, lessen, kosten).

**Hersteld (deze commit)**
- Eén Hyperliquid-order = één signaal (`src/agents/copytradeSources.ts`).
- Weekscorebord zonder geprijsfoute uitschieters boven 100× (`src/lib/scoreboard.ts`).

**Nog te herstellen (klein)**
- CoinDesk-feed (URL nakijken of vervangen), Decrypt langere time-out of minder vaak.
- Wallets-bron die al 8 dagen 0 goede wallets geeft maar dagelijks Helius-credits kost: pauzeren tot er een betere
  selectie is.
- Yahoo-symbool van Roche (ROG.SW → 404).
- Scorebord: naast "per trade" ook het resultaat van de €100-portefeuille tonen, zodat het niet mooier lijkt dan het is.

**Vervangen (voorstel, Jarne beslist want het raakt het stoppen van een onderdeel)**
- De memecoin- en Hyperliquid-copytrading als "geldbeheerder": na 3+ weken papier is er geen winst na kosten, het model
  voorspelt niets (AUC 0,53) en de markt zit vol oplichting. Voorstel: het als onderzoekszandbak laten draaien (of
  parkeren), de echte-geldpaden ervan uit laten, en de robo-belegger bouwen als nieuw onderdeel onder `beleggen`.

## Bouwvolgorde (voorstel)

1. Pure kern `src/lib/robo.ts`: mix, banden, trendfilter, volatiliteitsdoel, dalingsregels → beslissing + reden (getest).
2. Historische test met dagkoersen (2000–2026) tegen 60/40, na kosten.
3. Papieren robo-portefeuille in de database (lots met aankoopdatum, elke beslissing met reden), dagelijkse taak.
4. Trading 212-koppeling (demo eerst): instrumenten, posities, marktorder met eigen idempotentie, afstemming.
5. Dashboardblok "Robo-belegger" onder Beleggen: waarde, mix vs doel, laatste beslissingen met reden, testresultaten.
