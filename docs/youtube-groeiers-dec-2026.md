# Onderzoek: welke YouTube-kanalen groeien nu snel, en wat maken we van Black Box?

**Datum:** 22 december 2026 · **Voor:** Jarne · **Gemaakt door:** Claude (alleen onderzoek: niets gepost, niets verwijderd, niets gekocht)

**Vraag:** "Zoek YouTube-kanalen die de laatste maand zijn opgeblazen, die we in onze eigen stijl kunnen nabouwen. Dan veranderen we Black Box naar die stijl."

**Uitgangspunt:** The Black Box Files heeft 2 abonnees en ~78 views per week na 16 afleveringen. What If (~1.000 views per Short) is het enige wat werkt. We maken alles zelf: Python + ffmpeg, gratis Kokoro-stem, eigen 2D/3D-tekeningen, open beelden (Wikimedia, Pexels, Mixkit), gratis data, Claude voor scripts. Geen gezicht, geen filmen, geen betaalde AI-video, geen clips van anderen.

---

## In het kort

- **Beste kandidaat: simulatieverhalen ("I Simulated …").** Sim Terminal plaatste zijn eerste video op **26 nov 2026** en had op **22 dec 2026 al 50.700 abonnees** met maar 9 video's. Eén video: 2,95 miljoen views. Een tweede kanaal (Pressed Run) doet hetzelfde en haalde 480.000 views op zijn eerste grote video. Dit is het enige snelle format waar **onze echte sterkte (code schrijven) het product is**. Wij kunnen echte simulaties draaien in Python.
- **Tweede: "Wat gebeurt er echt als …"-documentaires over één wereld.** Inside the Ranks USA (leger) ging van 1.130 naar 16.800 abonnees in 8 weken. Dat format past perfect op luchtvaart, met al het onderzoek dat Black Box al heeft.
- **Derde: geanimeerde overlevingsverhalen in de jij-vorm.** Headlamp Guy: 54.900 abonnees, meerdere video's boven 1 miljoen. Werkt, maar wordt nu al druk gekopieerd.
- **Lange video's winnen.** Van 100 jonge kanalen die verdubbelden, zitten er 55 op gemiddeld 15+ minuten; bij de 100 die instortten 39 (Primal Robin, telling van 12 dec 2026). Verhalen winnen van feitenlijstjes.
- **Pas op: de meeste faceless kanalen krimpen nu.** 6 op 10 Engelstalige faceless kanalen hadden minder views dan de maand ervoor; bij jonge verhaal-/docukanalen stortten er 4× meer in dan er verdubbelden (Primal Robin, 12 dec 2026).
- **YouTube betaalt niet voor sjabloonwerk.** Sinds juli 2026 staat het zwart op wit: video's die "uitwisselbaar" voelen, slideshows met weinig verhaal en "AI-content uit generieke sjablonen" krijgen geen geld. Elke video moet een eigen verhaal, eigen beelden en een eigen kijk hebben (§2).
- **Advies:** maak van Black Box een **simulatiekanaal over dingen die misgaan (vliegtuigen, luchthavens, steden, rampen)**. Maak eerst 1 pilot van format 1 en 1 van format 2, laat jou kiezen, en pas dan dagelijks/wekelijks. Zet de 16 oude video's op **privé** in plaats van ze te wissen (zelfde effect, maar omkeerbaar).

---

## 1. Hoe ik gezocht heb

| Bron | Wat | Datum |
|---|---|---|
| YouTube zelf (kanaal- en videodata opgevraagd via de Firecrawl/Alexandria YouTube-koppeling) | Abonnees, aantal video's, views per video, publicatiedatum | 22 dec 2026 |
| [Primal Robin, "Everyone Is Quitting Faceless YouTube. These 12 Channels Are Growing Anyway"](https://www.youtube.com/watch?v=2x0_-8ccCzk) | Meting van 89.490 Engelstalige faceless kanalen + 12 groeiers, dag per dag gevolgd | video 14 dec 2026, cijfers van 12 dec 2026 |
| [Domain Dollar, "20 New Faceless Channels That Blew Up in 2026"](https://www.youtube.com/watch?v=nBVzXFLJdmo) | 20 nieuwe kanalen met cijfers | 21 okt 2026 |
| [GEN, "Trending Faceless YouTube Niches in December 2026"](https://gen.pro/blog/top-trending-faceless-youtube-niches-december-2026/) | Zoekmeting 11 dec 2026 | 13 dec 2026 |
| [Fyre Interactive / data @PhedEU](https://fyreinteractive.co/blog/faceless-youtube-niches-2026/) | RPM (geld per 1.000 views) voor 50 faceless niches | bijgewerkt 1 dec 2026 |
| [YouTube-monetisatiebeleid](https://support.google.com/youtube/answer/1311392?hl=en), [Tubefilter](https://www.tubefilter.com/2026/07/13/youtube-inauthentic-content-monetization-policy-update/) | Regels over "inauthentic content" | gelezen 22 dec 2026; update 13 jul 2026 |

**Onzeker:** abonnees en views zijn wat YouTube toont (afgerond). "Groei sinds" komt van Primal Robin of Domain Dollar; ik heb hun cijfers waar het kon zelf nagekeken op 22 dec. Of een kanaal echt geld verdient, kan ik niet zien. RPM-cijfers zijn gemiddelden van één bron; ze schommelen per land en seizoen (december is altijd hoger).

---

## 2. Wat YouTube nu wel en niet betaalt (belangrijk voor ons)

Op 15 juli 2025 hernoemde YouTube "repetitious content" naar **"inauthentic content"**: "content that is repetitive or mass-produced" ([YouTube Help](https://support.google.com/youtube/answer/1311392?hl=en)). In juli 2026 kwam er uitleg met drie soorten die **geen geld** krijgen ([Tubefilter, 13 jul 2026](https://www.tubefilter.com/2026/07/13/youtube-inauthentic-content-monetization-policy-update/)). Volgens YouTube is dat geen nieuwe regel, alleen duidelijkere taal.

| Soort | Niet betaald (citaten YouTube) | Wel betaald (citaten YouTube) |
|---|---|---|
| **Generic or repetitive** | "content that looks like it's made with a template"; "channels where content feels interchangeable from video to video"; "AI-generated content made with generic or unoriginal templates giving the impression of mass production"; "image slideshows, templated storylines, or scrolling text with minimal or no narrative" | zelfde intro/outro als de rest verschilt; "a series following a set of characters across episodes … in which each video has a distinct storyline, focus, or concept" |
| **Unsatisfying or off-putting** | "mimics existing formats or stories to a degree that the videos feel interchangeable"; "stitch together unrelated or inconsistent AI clips to surprise or shock viewers"; realistische nep-rampen | "using AI to visualize a unique character and narrative you invented"; "using AI to edit your video scripts or generate a unique background visual" |
| **AI personas over gevoelige onderwerpen** | een AI die zich voordoet als arts, advocaat, financieel of politiek expert | — |

YouTube zegt ook: "If you use automated tools or templates to help create your content, the final product must still demonstrate your creative vision" ([via TubeChef, citaat uit de YouTube-pagina](https://tubechef.ai/blog/is-ai-youtube-content-allowed)). Reviewers kijken naar het hoofdthema, de best bekeken en nieuwste video's, titels, thumbnails en de "About"-tekst.

**Wat dit voor ons betekent:**

- Een volledig automatische fabriek is op zich niet verboden. Wat telt: **voelt elke video anders en heeft ze een eigen verhaal?**
- Onze Kokoro-stem is geen probleem op zich (TTS-voice hoeft meestal niet gemeld te worden, [faceless.my](https://faceless.my/youtube/youtube-inauthentic-content-policy-faceless-ai-2026/); onzeker, secundaire bron).
- Het grootste risico zit in **"zelfde sjabloon, ander onderwerp"**. Precies wat een pijplijn graag doet. Elke video moet een eigen opbouw, eigen tekeningen en een eigen uitkomst hebben.
- Mensen melden demonetisatie na goedkeuring ("YouTube suspended our monetization for generic or repetitive content" 11 dagen na goedkeuring; reacties onder [YouTube Creator Insider](https://www.youtube.com/watch?v=14Vm0CiyUVE)). Het risico is echt.
- Om geld te verdienen moet een kanaal nog altijd eerst in het YouTube Partner Programma: 1.000 abonnees + 4.000 kijkuren in 12 maanden, of 10 miljoen Shorts-views (vanaf 1 feb 2027 voor nieuwe kanalen het dubbele: 8.000 kijkuren of 20 miljoen Shorts-views in 90 dagen) in 90 dagen ([YouTube Help](https://support.google.com/youtube/answer/72851)). Lange video's zijn dus de snelste weg naar kijkuren.

---

## 3. De kandidaten (14 kanalen)

Cijfers "22 dec" = zelf opgevraagd op YouTube op 22 dec 2026. "PR 12 dec" = Primal Robin, telling van 12 dec 2026. "DD 21 okt" = Domain Dollar, 21 okt 2026.

| # | Kanaal | Format | Groei (bewijs) | Kunnen wij het? |
|---|---|---|---|---|
| 1 | [Sim Terminal](https://www.youtube.com/@simterminal) | "I Simulated …": een wereld met regels, laten lopen, personages volgen. 22-57 min. | 1e video 26 nov 2026 → **50.700 abonnees, 9 video's** (22 dec). "I Simulated 100 Days of a Zombie Apocalypse" (28 nov): **2,95 mln** views; "I Simulated a Planet for 4 Billion Years" (26 nov): 907.000. | **Ja, en beter dan de meesten**: echte simulatie in Python, kaartjes/stipjes/grafieken in onze stijl. Zwaarste bouw. |
| 2 | [Pressed Run](https://www.youtube.com/@PressedRun) | Zelfde idee, 3D low-poly, "every number on screen is the simulation's own number". 14-23 min. | 5 video's, **4.970 abonnees** (22 dec). Cruiseschip-video (3 dec): **480.000** views. | Ja. Bewijs dat een 2e kanaal in dit format ook views krijgt. |
| 3 | [Headlamp Guy](https://www.youtube.com/@guyheadlamp) | Geanimeerde overlevingsverhalen, jij-vorm, stokfiguren, 15-60 min + delen als Shorts. | **54.900 abonnees, 77 video's** (22 dec). Hits: 2,7 mln / 1,7 mln / 1,4 mln / 1,1 mln (laatste 5 weken). Sinds 6 nov elke dag >80.000 views (PR 12 dec). | Ja (2D-tekenstijl). Veel personage-animatie nodig. |
| 4 | [What If Survival](https://www.youtube.com/@wwhatifsurvival) | Zelfde soort, "one guy, every disaster", in delen. | **21.400 abonnees**, 35 video's (22 dec). "Hidden Survival Station Underwater": 1,6 mln. | Ja. Toont dat het format al druk is. |
| 5 | [Miko](https://www.youtube.com/@MikoIf) | Lange geanimeerde "What if" (10-38 min). | 3.500 abonnees in okt → 63.000 (PR 12 dec) → **117.000** (22 dec), 41 video's. "1,000-Pound Weights for 10 Years": **8,4 mln**. | Ja, maar dat is het terrein van ons **What If-kanaal**, niet van Black Box (zie §5). |
| 6 | [Hypo Room](https://www.youtube.com/@thehypotheticalroom) | "What if" als verhaal (20-25 min), ideeën uit de reacties. | Start nov 2026 → 63.900 (PR 12 dec) → **80.100** (22 dec), 62 video's. "Infinite ELO in Chess": 1,3 mln. | Idem: What If-terrein. |
| 7 | [Inside the Ranks USA](https://www.youtube.com/@InsidetheRanksUSA) | "Wat gebeurt er echt in het leger", op echte regels en bronnen. 15-29 min. | 1.130 (28 okt) → 15.900 (PR 12 dec) → **16.800** (22 dec), 43 video's. "What Witnesses Saw When Nidal Hasan Faced the Firing Squad": **2,8 mln**. | **Ja, makkelijk**: zelfde aanpak als Black Box (officiële bronnen), andere vraag. |
| 8 | [Mystery Robot](https://www.youtube.com/@mysteryrobotytb) | Mysterie-docs rond historische foto's, ~20 min. | 390 (10 nov, PR) → 4.620 (PR 12 dec) → **6.390** (22 dec), 10 video's. Hits: 1,7 mln en 1,5 mln. | Deels: alleen vrije foto's (Wikimedia). Risico "slideshow". Klonen krijgen al bijna niets (zie §4). |
| 9 | [Mafia Secrets](https://www.youtube.com/@MafiaSecrets01) | Maffiageschiedenis, 25-43 min. | **15.200 abonnees, 71 video's** (22 dec); 48 video's in 6 weken, daarna ~100.000 views/dag zonder te posten (PR 12 dec). Top 1,5 mln. | Ja (archieffoto's), maar views per video heel ongelijk (1.400 tot 1,5 mln). |
| 10 | [The Phone Guardian](https://www.youtube.com/@ThePhoneGuardian) | Telefoon-instellingen tegen oplichters, 6-9 min. | **93.000 abonnees, 148 video's** (22 dec); ~15.000 nieuwe sinds 10 nov (PR). Top 2 mln. | Moeilijk: echte schermopnames van telefoons nodig, en fouten = schade. |
| 11 | [Henry Whitmore Stories](https://www.youtube.com/@HenryWhitmoreStories) | Fictieve "goedheid"-verhalen voor ouderen, 20-78 min, "created with AI assistance". | 446 (10 nov, PR) → **7.740** (22 dec), 15 video's. Twee hits (2,4 mln, 1,6 mln), de rest 1.000-40.000. | Technisch ja, maar **hoog risico** "emotionally manipulative / interchangeable". Nee. |
| 12 | [Found Villages](https://www.youtube.com/@FoundVillages) | Lange docu's over ouderen in afgelegen dorpen. | **19.800 abonnees, 13 video's** (22 dec). "Still in Love at 85": **10 mln**. | **Nee**: echte filmbeelden nodig. |
| 13 | [S zone](https://www.youtube.com/@Szone-r2w) | Weer- en rampennieuws, 4 video's/dag. | Was dé groeier: 42.600 abonnees in 2 maanden (DD 21 okt). Nu **44.100** en recente video's maar **250-4.400 views** (22 dec). | **Waarschuwing**: clickbait-massaproductie zakt in. |
| 14 | [telly](https://www.youtube.com/@telly-3d) | 3D-uitleg van techniek, ook vliegtuigcrashes. 8-18 min. | Gevestigd (2,03 mln abonnees), niet nieuw. Crash-uitleg: Learjet 60 Florida 392.000, B-52 472.000 (laatste 6 maanden). | Toont dat **3D-luchtvaartuitleg nog werkt**, als je groot bent. |

**Wat de groeiers samen hebben** (PR 12 dec, 100 verdubbelaars vs 100 instorters):

1. **Verhalen, geen feiten.** Bij de instorters 36/100 geschiedenis-, wetenschap- of dierenkanalen; bij de verdubbelaars 19. Bij de verdubbelaars 40 verhaal-/animatiekanalen; bij de instorters 24.
2. **Lang.** 55 van de 100 verdubbelaars gemiddeld 15+ minuten; bij de instorters 39. Geanimeerde verhalen zijn de uitzondering: korter mag.
3. **Niet stilvallen.** 25/100 instorters postten 4 weken niets; bij de verdubbelaars 9.
4. **Aantal video's maakt niet uit.** Mediaan ~45 vs ~41.

**Niche-geld (RPM, per 1.000 views, Engelstalig, data @PhedEU via [Fyre](https://fyreinteractive.co/blog/faceless-youtube-niches-2026/), bijgewerkt 1 dec 2026):** luchtvaart $3,66 · wetenschap $3,62 · sci-fi-verhalen $3,49 · leger $3,44 · rampen $4,80 · true crime $5,62 · paranormaal $7,66 · prepping $8,12. Luchtvaart en wetenschap hebben volgens dezelfde bron het **laagste kanaalrisico** (2,0 en 1,8 op 10). Onzeker: één bron, gemiddelden.

---

## 4. Hoe druk is het al?

- **What if (lang):** zeer druk. Miko's "1,000-Pound Weights for 10 Years" (8,4 mln) werd binnen 2 weken nagemaakt door minstens 5 kanalen. Die klonen: 296.000, 3.970, 104, 8 en 1 view (YouTube-zoekopdracht, 22 dec). PR telde ook 7 what-if-kanalen bij de 100 grootste instorters. **Kopiëren werkt dus niet.**
- **Overlevingsverhalen:** druk en groeiend. ZSurvive deed bijna dezelfde titel als Headlamp Guy ("Shelter Inside a Wind Turbine") en haalde 464.000; "Backpack Guy" kopieerde de TV-toren-titel: 1.344 views (22 dec).
- **"Photos taken moments before …":** klonen van Mystery Robot halen 4 tot 3.300 views (zoekopdracht "photos taken moments before", laatste maand, 22 dec). Verzadigd.
- **Simulaties ("I Simulated …"):** nog jong. Ik vond 2 echte simulatiekanalen (Sim Terminal, Pressed Run). Minecraft/Roblox-"100 days" is iets anders (games). **Dit is het minst drukke snelle format.** Onzeker: klonen komen zeker, maar een echte simulatie is moeilijk na te maken zonder code.
- **"Wat gebeurt er echt als …" per wereld:** het format is bekend, maar per onderwerp (leger, gevangenis, luchtvaart) nog open. In luchtvaart vond ik geen nieuw snelgroeiend kanaal met dit format (zoekopdrachten 22 dec). GEN noemt "airline baggage routing case studies" als idee met 19/20 actieve kandidaat-kanalen maar zonder hit (13 dec 2026).

---

## 5. Advies: top 3 formats voor de nieuwe Black Box

### Nummer 1 — Simulaties van dingen die misgaan

**Naam-idee:** *Failure Mode* ("I build worlds in code and break them"). Alternatief: *Stress Test*.

**Wat:** elke video is één echte, geseede simulatie in Python. Wij schrijven de regels vóór we op "run" drukken, niet het einde. We volgen 4-8 personages door de run. Elk getal op het scherm komt uit de run. Aan het eind: "één ding veranderd, opnieuw gedraaid", met het verschil. Thema: luchtvaart, luchthavens, steden en rampen. Zo blijft het dicht bij wat Black Box al kent, en we kunnen echte regels gebruiken (bv. de 90-secondenregel voor het evacueren van een vliegtuig, [FAA 14 CFR 25.803](https://www.ecfr.gov/current/title-14/chapter-I/subchapter-C/part-25/subpart-D/subject-group-ECFR4b1ad7cd5e1a73a/section-25.803)).

**Waarom het werkt:** Sim Terminal 0 → 50.700 abonnees in 26 dagen met 9 video's; Pressed Run 480.000 views op video 1. Nieuwsgierigheid ("wie overleeft?") + een eerlijk "dit is echt uitgerekend". Kijkers kiezen een kant in de reacties (Sim Terminal vraagt dat letterlijk).

**Eerste 5 titels (hook = titel, eerste zin = de spannendste regel uit de run):**

1. **I Simulated Evacuating a Full A380 in 90 Seconds** — hook: "853 people. 16 doors. The rule says 90 seconds. My first run took 2 minutes 41."
2. **I Simulated 1,000 Flights Through the Same Storm** — hook: "997 landed. Three didn't. They all made the same choice at minute 14."
3. **I Simulated One Sick Passenger on a 14-Hour Flight** — hook: "Seat 34C coughs once, over Greenland. By landing, 61 people have it."
4. **I Simulated an Airport Where the Power Never Comes Back** — hook: "Hour one: 40,000 people, zero screens. Day three: the terminal has its own government."
5. **I Simulated 100 Days of a City With No Air Traffic Control** — hook: "No one is watching the sky. The first near-miss happens in 19 minutes."

**Beeld:** onze eigen stijl: bovenaanzicht/isometrisch in 2D of eenvoudige 3D, stipjes en figuurtjes per agent, live tellers en grafieken, kaarten uit OpenStreetMap-data. Rustige Kokoro-stem als "verteller van de run". Elke video een eigen wereld en eigen set (Pressed Run belooft dat ook, en het is precies wat YouTube wil zien).

**Lengte en ritme:** 18-30 min. Start met 2 per week (Sim Terminal deed 9 in 26 dagen). Per video 2-3 Shorts met het spannendste moment, met link naar de lange video.

**Werk per video:** zwaar in het begin. Eerst een herbruikbare simulatiemotor (agents, kaart, logboek, renderer): schatting 3-5 werkdagen agentwerk. Daarna per video ~1 dag: nieuwe regels + run + script uit het logboek van de run + rendering (rendertijd bij 20+ min kan uren zijn). Claude-kosten per script klein (< €1, schatting).

**Grootste risico:** dat het een sjabloon wordt ("zelfde stipjes, andere ramp") → "generic or repetitive". Tegengif: elke video nieuwe wereld, nieuwe personages, echt andere uitkomst, en de run-log als bewijs in de beschrijving. Tweede risico: een simulatie die saai afloopt. Oplossing: meerdere seeds draaien en eerlijk de interessantste tonen, met de andere uitkomsten genoemd. Onzeker: of het format na de eerste golf blijft groeien; Sim Terminal is pas 4 weken oud.

### Nummer 2 — "Wat gebeurt er echt als …" in de luchtvaart

**Naam-idee:** *Behind the Cockpit Door*.

**Wat:** het Inside the Ranks-format op luchtvaart. Eén concrete vraag per video, beantwoord met echte regels (FAA, EASA, ICAO), ongevalsrapporten (NTSB, AAIB) en verhalen. Uitleg met onze eigen tekeningen en 3D-vliegtuigjes. Alles wat Black Box al heeft (onderzoek, bronnen, cockpit-tekeningen) is herbruikbaar.

**Waarom het werkt:** Inside the Ranks: 1.130 → 16.800 abonnees in 8 weken, één hit van 2,8 mln. Zijn "About" zegt: "Every story is built on real regulations, veteran accounts and official sources." Telly toont dat luchtvaart-uitleg 392.000-472.000 views kan halen (22 dec). De vraag zelf is de hook; er is geen spoiler-probleem zoals bij crashverhalen.

**Eerste 5 titels:**

1. **What Happens to a Pilot Who Falls Asleep in the Cockpit** — hook: "Both pilots were asleep. The plane flew 150 km past its airport."
2. **What Really Happens in the 24 Hours After an Emergency Landing** — hook: "The passengers go home. The plane doesn't move for weeks. Here is why."
3. **Why the Captain and First Officer Never Eat the Same Meal** — hook: "It's not a rule from a cookbook. It's a rule from a poisoning."
4. **What Happens When a Passenger Tries to Open the Door Mid-Flight** — hook: "At 35,000 feet that door is held shut by the weight of a car."
5. **What Happens to Your Bag After You Check It In** — hook: "Your suitcase travels 3 km before you reach your gate."

(Elke claim wordt vóór de opname tegen de bron gecheckt; deze hooks zijn voorbeelden, geen geverifieerde feiten.)

**Beeld:** zoals Black Box nu, maar vooral uitleg: doorsneden, kaarten, tijdlijnen, cockpit-tekeningen. Geen echte crashbeelden.

**Lengte en ritme:** 14-22 min, 3 per week. Shorts met één verrassend feit per video.

**Werk per video:** middelmatig. Script + bronnen 1-2 uur agentwerk, beeld grotendeels herbruikbaar uit de Black Box-kit (`productions/blackbox/bbkit.py`). Snelste om te starten.

**Grootste risico:** lager plafond (luchtvaart-RPM $3,66, bron hierboven) en minder "binge" dan verhalen. Feiten moeten kloppen, anders vallen piloten in de reacties ons af. Ik vond geen snelgroeiend luchtvaartkanaal in dit format (22 dec): open kans, maar ook geen bewijs dat het in luchtvaart zo hard gaat als in het leger.

### Nummer 3 — Geanimeerde overlevingsverhalen in de jij-vorm (luchtvaart-hoek)

**Naam-idee:** *Last Gate*.

**Wat:** een doorlopend personage ("jij") overleeft een ramp op of rond een vliegveld/vliegtuig, verteld als film in delen. Echte overlevingskennis als ruggengraat.

**Waarom het werkt:** Headlamp Guy 54.900 abonnees, 4 video's > 1 mln in 5 weken; What If Survival 21.400 abonnees. Delen als Shorts brengen kijkers naar de volledige film.

**Eerste 5 titels:**

1. **I Survived 100 Days Inside an Abandoned Airport During Eternal Winter**
2. **Your Plane Lands. Everyone Else on Earth Is Gone.**
3. **I Built a Bunker Inside a Grounded 747 for 1 Year**
4. **Stranded at the Most Remote Airport on Earth for 30 Days**
5. **The Power Went Out at 35,000 Feet, and Never Came Back**

**Beeld:** eenvoudige 2D-stokfiguur-stijl met hoofdlamp-achtig licht (eigen ontwerp, niet die van Headlamp Guy), donkere decors, warme lichtbronnen.

**Lengte en ritme:** 15-30 min + 3-4 delen als Shorts, 2 per week.

**Werk per video:** middel tot zwaar: veel personage-animatie en decors per verhaal.

**Grootste risico:** **al druk en snel gekopieerd** (zie §4) en dicht tegen "templated storylines" ("X dagen in Y" telkens opnieuw). Botst ook met ons What If-kanaal. Daarom derde.

### Niet doen voor Black Box

- **Lange what-if-verhalen:** beter als **lange video's op het What If-kanaal zelf** (Miko 117.000 en Hypo Room 80.100 abonnees bewijzen het format; 22 dec). Dat past bij jouw regel van 21 dec (wekelijkse lange compilatie). Het advies: maak die lange What If-video's als **één verhaal van 15-25 min** in plaats van een losse compilatie. Aparte beslissing.
- **AI-fictie voor ouderen (Henry Whitmore), rampennieuws (S zone), dorpsdocu's (Found Villages), telefoontips (Phone Guardian):** te groot beleids- of feitenrisico, echte beelden nodig, of al aan het instorten.

---

## 6. Voorstel om te starten

1. **Oude video's:** pas als het nieuwe format start (afspraak in CLAUDE.md, 22 dec) de 16 Black Box-video's op **privé** zetten (niet wissen). Voor de nieuwe kijker is het effect hetzelfde, maar het is omkeerbaar. Wissen kan later nog. Kanaalnaam, banner, "About" en handle veranderen naar het nieuwe format. (Onzeker: YouTube zegt niets over straf voor een kanaal dat van onderwerp wisselt; met 2 abonnees is er weinig te verliezen.)
2. **Twee pilots:** 1 video van format 1 (simulatie, bv. "I Simulated Evacuating a Full A380 in 90 Seconds") en 1 van format 2 (bv. "What Happens to a Pilot Who Falls Asleep in the Cockpit"). Jij kiest, zoals bij RoamGem (nieuw format = eerst pilot).
3. **Meten na 14 dagen:** gemiddelde kijkduur (doel > 40%), views per video t.o.v. Black Box nu (~78 per week), abonnees per 1.000 views. Daarna verder met het format dat wint.
4. **Beslispunt** blijft 17 feb 2027 (jouw regel van 17 dec voor Black Box, The Sticks en RoamGem-kanaal).

---

## 7. Wat ik niet weet

- Of deze kanalen geld verdienen (in het Partner Programma zitten). Dat is niet publiek.
- Hoe lang de golf duurt. Primal Robin: van de 100 grootste jonge verdubbelaars waren er maar 40 een week later nog in de lift (12 dec 2026).
- Of YouTube een simulatie met TTS-stem als "origineel" ziet. Het beleid zegt dat het om de eigen creatieve visie gaat; een echte simulatie met eigen regels is daar een sterk argument voor, maar een garantie is er niet.
- Exacte startdata van Headlamp Guy, Mafia Secrets en Phone Guardian; ik zag alleen hun recentste uploads.
