# Waarom What If aanslaat en Black Box niet (dec 2026)

Jarne, 22 dec: "checken waarom dit aanslaat en andere dingen niet, zoals de shorts van de vliegtuigrampen."

**Bron:** `GET /api/youtube/stats` (gelezen 22 dec 19:41 UTC, alle 5 kanalen, views, likes, lengte, % bekeken en
verkeersbronnen per video), `/api/videos/library` (hooks en notities), `productions/LEARNINGS.md` en de scripts in
`productions/whatif` en `productions/blackbox`. "Zeker" = veel video's en een duidelijk verschil, "redelijk" = één
kanaal of minder dan 10 video's, "gok" = geen eigen data, alleen redeneren of openbare info.

## In één zin

What If verliest niet op kwaliteit maar wint op **verdeling**: YouTube laat elke What If-Short binnen een paar uur aan
~1.000 mensen zien. Black Box kreeg die test bijna nooit. Het verschil zit in de opening (een vraag tegenover een
nieuwsbericht), in hoe breed het onderwerp is en in het uploadritme. Het ligt niet aan de lengte of het geluid.

## De cijfers naast elkaar (alleen Shorts, openbaar)

| Kanaal | Shorts | Mediaan views | Hoogste | Likes/views | % bekeken (gewogen) | Uit de Shorts-feed |
|---|---|---|---|---|---|---|
| What If | 21 | **836** | 1.378 | 1,4% | 63% | 96% |
| The Sticks | 19 | 155 | 1.248 | 1,1% | 49% | 96% |
| RoamGem | 27 | 61 | 280 | 0,3% | 36% | 91% |
| Black Box | 19 | **12** | 727 | 1,3% | 51% | 86% (zonder de ene hit: 63%) |
| clipzss | 20 | 8 | 219 | 0,6% | 85% | 85% |

Lange video's: Black Box 15 stuks, mediaan 7 views (samen 148). De Sticks-compilatie 104 views, waarvan 3% bekeken.
De What If-compilatie (21 dec): 0 views na 24 uur.

## De 7 sterkste bevindingen

1. **What If haalt nu bij elke Short ongeveer 1.000 views, ongeacht het onderwerp.** *Zeker* (18 Shorts).
   De 10 Shorts van 13-17 dec haalden mediaan 258 views. Vanaf 18 dec haalden alle 8 Shorts die minstens 24 uur oud
   zijn er 1.025-1.378. De nieuwste gaan nog sneller: "all the ice melted" had 1.140 views na 8 uur, "Mariana Trench"
   836 na 3 uur. Die sprong kwam na 5 dagen met precies 2 Shorts per dag, op vaste uren en in hetzelfde format. Het is
   dus een sprong voor het hele kanaal, niet voor één onderwerp. **Maar er zit ook een plafond op:** geen enkele Short
   kwam boven 1.400. YouTube geeft elke Short dezelfde eerste testgroep en daarna geen tweede, grotere ronde.

2. **Hoeveel mensen blijven kijken, verklaart de views niet. Of ze de eerste seconde wegswipen waarschijnlijk wel.**
   *Redelijk* (29 Shorts). Binnen Black Box en binnen What If hangen het % bekeken en het aantal views niet samen
   (Spearman −0,01 en 0,07). Black Box heeft Shorts die 83-100% bekeken worden en toch maar 31-117 views halen. Wie
   kijkt, blijft dus wel. Het probleem is dat bijna niemand ze te zien krijgt. Wat de feed beslist, is "bekeken of
   weggeswipet" (viewed vs swiped away). Dat cijfer staat alleen in YouTube Studio en niet in de API. Volgens YouTube
   is het een maat voor de eerste seconden. Dat het de verdeling stuurt, is een vermoeden van makers en geen
   officiële regel.

3. **De feed testte de Black Box-Shorts bijna niet.** *Zeker* (19 Shorts). Zonder de ene hit ("A turbine disc burst. 469
   people on board.", 727 views) kwam 34% van de views via **zoeken** en maar 63% uit de feed. Bij What If komt 96%
   uit de feed. Bij Black Box vonden mensen de video's dus vooral zelf. Twaalf van de 19 Black Box-Shorts bleven onder
   20 views.

4. **De opening: een vraag die je pas op het einde beantwoord krijgt, tegenover een bericht dat het nieuws meteen
   vertelt.** *Redelijk* (21 tegenover 19 Shorts, twee kanalen).
   - Bij elke What If-Short is de eerste gesproken zin ook de titel: "What if you could walk to the Moon?". Het
     antwoord komt pas aan het einde. Daarom kijken mensen tot het einde of opnieuw: "the Moon disappeared" 113%,
     "the Sun disappeared" 95%.
   - Black Box begint met een bericht: "Both engines stopped over the Atlantic.", "A turbine disc burst. 469 people on
     board." De kern ligt dan al op tafel en je moet iets van luchtvaart weten om het spannend te vinden. 12 van de 19
     Black Box-titels draaien om motoren ("Both engines…", "All four engines…").
   - De hits van The Sticks zijn één herkenbaar moment in de ik-vorm: "My tooth fell out on school photo day" (1.248),
     "Dad let go of my bike. He didn't tell me." (1.035), "My balloon flew away on my birthday" (778). Algemene titels
     scoren laag: "What's for Dinner?" 51, "I forgot my one line in the school play" 20.

5. **Een breed onderwerp tegenover een niche.** *Gok, wel in lijn met de data.* "What if" over de aarde, de ruimte en
   het lichaam vraagt geen voorkennis en spreekt elke leeftijd en elk land aan. Vliegtuigongelukken trekken een
   kleinere groep, die al bediend wordt door grote kanalen. Dat past bij bevinding 3: de feed vindt geen grote
   testgroep die het wil zien.

6. **Uploadritme: steeds evenveel uploaden wint, uitschieters en herhalingen verliezen.** *Redelijk* (3 kanalen).
   - Black Box zette 5 Shorts online op 5 dec, 4 op 9 dec en 4 op 10 dec. Daarna kwam er 7 dagen geen enkele Short.
     De Shorts van 9-10 dec bleven op 1-15 views.
   - Hetzelfde verhaal ging twee keer online: "All four engines stopped. At night. Over the ocean." op 1 en 5 dec, en
     de Gimli Glider als twee Shorts.
   - clipzss: de eerste 4 clips (6-7 dec) haalden 120-219 views. Daarna kwamen er clips per 5-6 in dezelfde minuut,
     met bijna dezelfde titel ("This fight on Arrakis got out of hand" 6 keer). Die bleven op 0-31 views.
   - What If (2 per dag om 12:45 en 17:30 Praag) en The Sticks (1 per dag om 19:45) hielden een vast ritme aan. Daar
     kwamen de hits.

7. **Lange video's krijgen nog geen kijkers.** *Zeker* (17 lange video's). Black Box mediaan 7 views, Sticks-compilatie
   104 views met 3% bekeken, What If-compilatie 0 views na 24 uur. Op een jong kanaal geeft de feed lange video's bijna
   niet door. De kijkers komen via "gerelateerde video" en via abonnees, en What If heeft er maar 8 (0,6 per 1.000 views).

**Wat het níet is** (*redelijk*): de lengte (bijna alle Shorts duren 55-75 s, op elk kanaal), de stem of de mix (die
is overal even goed), de likes per kijker (What If 1,4% en Black Box 1,3%: wie het ziet, vindt het even goed) en het
uploaduur (bij What If halen 12:45 en 17:30 hetzelfde: gemiddeld 1.173 tegenover 1.155 views sinds 18 dec).
**Tragedie en dood** (*gok*): YouTube kan reclame beperken bij gevoelige gebeurtenissen. Dat gaat over het geld, niet
over het bereik, en onze kanalen verdienen nog niet. Geen data wijst erop dat de verdeling daardoor geremd werd. Voor
een later kanaal over rampen telt het wel: elke view brengt minder op.

## (a) What If: wat we meer doen en wat we testen

Wat werkt, blijft de basis: één vraag die met "What if" begint en ook de titel is, in de eerste seconde gesproken. Een
alledaags ding op een enorme schaal of "het verdwijnt". Antwoord pas aan het einde. 60-70 s. Vaste uren. Nooit hetzelfde
onderwerp twee keer.

**Let op, en meteen rechtzetten:** ep49 (22 dec 20:31) en ep47-48 wijken af. Ep49 opent met "One grain of sand, at
ninety-nine percent of the speed of light…" zonder "What if". Ep47-48 zetten een tweede bewering achter de vraag. Dat is
een stille wijziging aan het enige format dat werkt. Het hoort óf terug naar het bekende format, óf in test W1
hieronder, nooit zomaar.

Elke test heeft een hypothese, een cijfer dat moet bewegen en een einddatum. Een Short beoordelen we op **views na
48 uur** (nu ±1.150). We stoppen meteen met wat het gemiddelde onder 800 laat zakken.

| # | Test | Cijfer | Klaar op |
|---|---|---|---|
| W1 | **Openingszin:** 6 Shorts met "What if …?" als eerste woorden (controle) tegenover 6 met de vraag zonder "What if" of met een bewering vooraf (zoals ep49). Om en om. | views na 48 u, % bekeken | 3 jan |
| W2 | **Door het plafond van 1.400:** 3 soorten onderwerpen, elk 5 Shorts: (a) alledaags ding op een enorme schaal (munt, theelepel, wandeling), (b) "het verdwijnt of stopt" (Zon, Maan, draaien), (c) het eigen lichaam (bloed, adem, haar). Welke soort gaat als eerste boven 2.000? | views na 48 u en na 7 d | 5 jan |
| W3 | **Derde slot (20:30, sinds 22 dec):** halen 3 Shorts per dag samen meer, zonder dat 12:45 en 17:30 zakken? | gemiddelde views na 48 u per slot tegenover de week ervoor (12:45 ±1.170, 17:30 ±1.155) | 29 dec; terug naar 2 per dag als het gemiddelde 3 dagen onder 800 blijft |
| W4 | **Korter:** 4 Shorts van 40-45 s (minder stappen, zelfde vraag) tegenover 4 van 60-70 s. "Earth twice as wide" (51 s) was een van de beste. | % bekeken, views na 48 u | 3 jan |
| W5 | **Abonneren op het einde** (sinds ep46): abonnees per 1.000 views, Shorts mét tegenover zonder de oproep. | abonnees/1.000 views (nu 0,6) | 5 jan |
| W6 | **Reacties:** sluit af met een keuze ("Coin or teaspoon: which scares you more?") in plaats van "Which what if next?". | reacties per 1.000 views (nu ±0,3) | 3 jan |
| W7 | **Compilatie vindbaar maken:** een titel die één sterke vraag is (niet "And 13 more answers"), een eigen thumbnail, en in YouTube Studio bij elke Short van die week de compilatie als "gerelateerde video" (dat kan alleen in Studio, niet via de API), plus een link in de beschrijving. | views compilatie na 7 d (nu 0), aandeel RELATED_VIDEO | 28 dec |

W1-W6 meet het Brein nu zelf (zie (c) hieronder): het uploaduur (W3) als rotatie met een eigen experiment, de andere
als labels per Short met een oordeel per factor. W7 kan alleen iemand met toegang tot Studio doen.

## (c) Gebouwd: de What If-optimalisatie (22 dec)

Jarne, 22 dec: "zoek het uit en probeer het te optimaliseren om zo de perfecte sweet spot te vinden van uploadtijd met
speeltijd, met whatever erop en eraan." Gebouwd in het Brein: `src/lib/whatifOptimiser.ts` (puur, getest),
`src/agents/whatifOptimiser.ts` (taak `yt-whatif:whatif_optimiser`, na elke uurmeting van `youtube_stats`), API
`GET /api/whatif/optimiser` (+ `POST …/refresh`), dashboard Video's → YouTube-statistieken, blok **What If-optimalisatie**.

**1. Cijfers per Short.** De koppeling vraagt al `yt-analytics.readonly` (`src/lib/youtube.ts` `YT_SCOPES`) en What If
geeft al % bekeken, kijkduur en verkeersbronnen, dus geen nieuwe koppeling nodig. Nieuw per Short:
- views na **1 u, 6 u, 24 u, 48 u en 7 d** (lineair tussen de uurmetingen; publiceren telt als 0; een gat van meer
  dan 3 u (1-6 u) of 8 u (24-48 u) geeft geen cijfer; eenmaal gemeten blijft het staan),
- **engaged views** (`engagedViews`: bekeken voorbij de eerste seconden, het dichtste wat de API heeft bij Studio's
  "bekeken of weggeswipet"; weigert YouTube die metric in het videorapport, dan loopt dezelfde vraag zonder en zegt het
  blok dat), likes, shares, reacties, **abonnees erbij**,
- **landen**: van het kanaal (28 dagen, elke 12 u) en van elke Short zodra hij 48 u oud is (VS/CA tegenover Europa).
- Niet in de API: views per uur na upload (daarom de eigen uurmetingen) en "bekeken of weggeswipet" zelf.
- Weigert Analytics met 401/403 en een scope-fout, dan zegt het blok: *koppel What If één keer opnieuw via Video's →
  YouTube koppelen en vink "YouTube Analytics bekijken" aan*. Al de rest blijft lopen. (Nu niet nodig: zie hierboven.)

**2. Labels per Short** (gok uit titel, ondertitels en lengte; een regel `Test: hook=…; topic=…; end=…` in de
bibliotheeknotitie gaat voor): uploaduur (Praag), lengte (≤45 / 46-60 / 61-75 / >75 s), openingszin (W1: *vraag* =
"What if …?" alleen, *vraag+bewering*, *zonder what if* volgens de eerste ondertitel), soort onderwerp (W2: schaal /
verdwijnt / lichaam / overig), abonneer-oproep (W5), slotvraag (W6: volgende / keuze / vraag / geen).

**3. Uploaduur-rotatie** (W3, vanaf 23 dec; vandaag blijven 12:45, 17:30, 20:30). Elke dag 3 uploads, één per band,
en elke band draait per dag door zijn kandidaten (dag *n*: kandidaat (*n* + band) mod 3):

| Band | Kandidaten (Praag) | Controle | Wie is dan wakker (eerste 3 u) |
|---|---|---|---|
| middag | 11:00 · 12:45 · 14:00 | 12:45 | Europa middag, Azië avond; VS-oost 05:00-08:00 |
| namiddag | 15:30 · 16:30 · 17:30 | 17:30 | Europa namiddag, VS-oost ochtend |
| avond | 20:30 · 22:00 · 23:30 | 20:30 | Europa avond, VS-oost 14:30-17:30, VS-west ochtend |

- Kandidaten komen uit de landen van het publiek: een kandidaat met een "wakker-score" (aandeel per land × hoe actief
  men is op dat lokale uur, eerste 3 u) onder 60% van de beste in zijn band valt weg; de controle blijft altijd. Geen
  landen nog: de tabel hierboven.
- Nooit 01:00-06:30 en nooit binnen 30 min van een ander kanaal (Sticks 19:45, Black Box 18:00, standaard 12:15/19:45).
  Minstens 90 min tussen de 3 uploads van een dag. De uploadplanning leest de rotatie (`slotsNow`, setting
  `whatif.slotRotation`); een upload-uurtest van de coach loopt niet tegelijk.
- **Minimum: 6 Shorts per uur na 48 u.** Met 3 kandidaten per band is dat 18 dagen; de ronde duurt dus minstens tot
  ±12 jan (18 dagen + 2 voor de laatste 48 u). Elke ronde is een experiment van `yt-whatif` (hypothese, KPI
  `views_48h`, einddatum ≤ 42 dagen).
- Een band zet zich vast op zijn winnaar; zonder verschil na 12 Shorts per uur (of na 42 dagen) blijft de controle.
  28 dagen na een afgeronde ronde start een nieuwe, met de landen van dat moment.

**4. De analyse** (zuiver, `analyse`): per factor de **mediaan views na 48 u** per groep, met n, % bekeken, engaged
en abonnees per 1.000 views. Alleen Shorts vanaf 18 dec (de sprong). Het uploaduur wordt per band en alleen binnen de
ronde vergeleken; de andere factoren over alle Shorts sinds 18 dec. **Een winnaar alleen als** beide groepen ≥ 6 Shorts
van 48 u hebben, de beste ≥ 15% boven de tweede ligt én de rangtest (Mann-Whitney, tweezijdig) p < 0,1 geeft;
"sterk" bij p < 0,05, anders "redelijk". Minder dan 6: "te weinig", nooit een conclusie. Shorts jonger dan 48 u
wachten (tellen nooit als 0).

**5. Winnaars werken door.** Een winnend uur wordt meteen het vaste uur in de planning en een les
(`taste-whatif-slot-<band>`); een winnende lengte, openingszin, onderwerp of slotvraag wordt een les
(`taste-whatif-<factor>-<waarde>`), elk hoogstens één stem per ISO-week (gehouden na 2 weken). De **brief** voor de
nachtelijke productie (`GET /api/whatif/optimiser` → `brief`): wat we houden (winnaar of de huidige manier, met de
doellengte in seconden) en de volgende 5 Shorts, elk met één factor anders zodat elke testarm 6 Shorts haalt, met de
exacte `Test:`-regel voor de bibliotheeknotitie. De What If-coach krijgt de uitkomsten mee in zijn prompts.

**6. Wat openbaar bekend is over de verdeling van Shorts (2026), als hypotheses.** YouTube zelf publiceert alleen dat
"bekeken of weggeswipet" bestaat (Studio), geen drempels of de rangschikking. De rest is makers-onderzoek:
- H1 *Weggeswipet in de eerste seconde beslist of een Short een grotere groep krijgt* (makers, niet officieel; de
  "70%"-drempel komt nergens van YouTube). Te toetsen: hangt engaged/views samen met views na 48 u? (kolom Engaged).
- H2 *Het uploaduur doet weinig voor het totaal* (vidIQ, analyse van ~40 miljoen video's: uploaduur heeft weinig
  meetbaar effect op views na 30 dagen). Daarom vergelijkt de rotatie op 48 u, met 6 per uur en een drempel van 15%:
  geen winnaar is ook een uitkomst, dan blijft het uur.
- H3 *Shorts krijgen vooral in hun eerste ~4 weken verdeling* (één bron, zwak). Te toetsen met views na 7 d tegenover
  48 u per Short.
Bronnen: [YouTube Help: content performance (viewed vs swiped away)](https://support.google.com/youtube/answer/12220281),
[vidIQ: best time to post, 40 miljoen video's](https://vidiq.com/blog/post/best-time-publish-video-youtube/),
[vidIQ: Shorts algorithm 2026](https://vidiq.com/blog/post/youtube-shorts-algorithm/),
[YouTube Analytics API: metrics (engagedViews)](https://developers.google.com/youtube/analytics/metrics).

## (b) Lessen voor elk kanaal

1. **Eén vast format, vaste uren, elke dag evenveel.** Nooit 4-5 Shorts op één dag en daarna een week niets. Meer per
   dag alleen als het gemiddelde per Short niet zakt (zie W3). *(What If, Sticks tegenover Black Box en clipzss)*
2. **Nooit hetzelfde verhaal of bijna dezelfde titel opnieuw**, ook niet "net anders geknipt". Op een jong kanaal kost
   elke herhaling de volgende upload zijn test. *(Black Box dubbel, clipzss 6× dezelfde titel)*
3. **De eerste zin is een vraag of een herkenbaar moment, geen nieuwsbericht.** Kijkers moeten zonder voorkennis willen
   weten hoe het afloopt. Gebruik dezelfde zin als titel. *(What If, Sticks)*
4. **Kies een breed onderwerp boven een niche:** iets wat iedereen kent (eigen lichaam, thuis, aarde, kindertijd).
5. **Beoordeel na 48 uur, niet na 3 uur**, en vergelijk met het eigen kanaal. Op een jong kanaal hangt % bekeken nauwelijks
   samen met views. Kijk ook naar "bekeken of weggeswipet" in Studio.
6. **Lange video's pas als de Shorts een publiek hebben.** Koppel elke Short aan de lange video ("gerelateerde video"),
   anders blijft die op 0-20 views.
7. **Voor Black Box (nieuw thema):** neem deze lessen mee in de proefvideo's. Een open vraag in de eerste seconde, een
   breed publiek, 1 per dag op een vast uur, geen herhaalde onderwerpen.

Bronnen (openbaar): [YouTube: content performance (viewed vs swiped away)](https://support.google.com/youtube/answer/12220281),
[Buffer: Shorts analytics](https://buffer.com/resources/the-creators-guide-to-youtube-shorts-analytics),
[YouTube: advertiser-friendly guidelines](https://support.google.com/youtube/answer/6162278),
[TechCrunch: monetisation for sensitive topics relaxed (jan 2026)](https://techcrunch.com/2026/01/16/youtube-relaxes-monetization-guidelines-for-some-controversial-topics/).
