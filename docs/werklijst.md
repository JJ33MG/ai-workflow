# Werklijst van Claude (Jarne, 10 dec: "jij moet nooit rust hebben; maak de Brain zo goed en winstgevend mogelijk")

Elk werkblok: neem het bovenste punt dat niet op Jarne wacht, werk het af (test-first, commit), zet het resultaat in de
kalender en in het dashboard, en streep het hier af. Nieuwe ideeën komen onderaan bij "Ideeën". Regels blijven gelden:
geen geld uitgeven, niets posten zonder Approve, niets wat een ban riskeert, RoamGem pas live na Jarnes akkoord, niet
pushen tussen 01:00 en 06:30 (Brain).

## Nu (24 dec, Jarne 23 dec: "blijf nadenken totdat ze mij op zijn minst 5 ideeën geven die erdoor geraken; stop niet tot dat erdoor is")

- [ ] (24 dec: 1 landing op de trip LIVE, 3 trip per mail LIVE, 4 retargeting gebouwd en wacht op doelgroepgrootte; 2 nog te doen: 3 nieuwe advertentievideo's naar Jarne) RoamGem marketing (Jarne 24 dec: "doe alles maar ja"; "nog altijd niet optimaal; meer tractie"): 1) advertenties landen op de vooraf gemaakte trip uit de video (geen formulier/wachttijd), knop "Pas aan voor jouw reis" + "stuur me deze trip"; 2) 3 nieuwe trade-off advertentievideo's (Zwitsers vignet, Franse tol vs kleine wegen, Bled-parkeren vs Bohinj) — eerst naar Jarne; 3) trip per mail zonder account + 2 opvolgmails; 4) retargeting van bezoekers zonder trip binnen de €168 (goedgekeurd), read-back in Meta. Cijfers 24 dec: 2.013 vertoningen, 129 kliks (6,4% CTR), 224 bezoeken, 2 trips (~1%): het lek zit op de site.
- [x] (opgelost 24 dec ~11:50: tegoed bijgevuld, planner, reclame en ideeënlab terug aan; bewaking gebouwd) DRINGEND (24 dec 03:50 UTC): Anthropic-tegoed op → roamgem.com plant geen trips meer (502 sinds 23 dec ~23:00 UTC) en de Claude-taken van de Brain staan stil. Meta-campagne roamgem-test-jan door Claude gepauzeerd om 03:52 UTC (geen geld naar een kapotte planner). Zodra Jarne tegoed koopt: (1) test POST roamgem.com/api/trips/generate met x-rg-internal: 1, (2) campagne terug aan (POST /api/roamgem/ads/start) en read-back (POST /api/roamgem/ads/verify), (3) de 4 verhaalvideo's van 24 dec opnieuw maken (briefing /tmp/claude-0/s/653606993107/scratchpad/rg_story_brief.txt: story10 Bled-Bohinj → RoamGem 48, story11 Zürich-Luzern-Grindelwald → 49, story12 Provence (liever Lyon/Marseille → Roussillon voor echte tol) → 50, + één), (4) het ideeënlab opnieuw starten.
- [ ] Ideeënlab opnieuw starten in het eerste werkblok van 24 dec (POST /api/idea-lab/until {"target":5}). Stand 23 dec: 12 rondes, ~170 kandidaten, 0 door. Bewijs zoeken werkt nu (gericht bewijs: gevonden), de echte rem is "te basic". Sinds 22:02 schrijft het sterkere model 8 diepere kandidaten per ronde (pas 1 ronde getest). Kijk na elke ronde de redenen van de criticus; blijft "te basic" domineren: geef de generator de goedgekeurde ijkvoorbeelden (Crash Explainer, Datawinkel, gem-guessr) als voorbeeld van het niveau en laat hem vanuit gevonden betalingsbewijs (wie betaalt nu veel voor iets slechts) bedenken in plaats van vanuit een markt. Nooit de lat verlagen. Budget: ~€0,35 per ronde, daggrens lab €2,40 (instelbaar tot €3).

## Nu (22 dec avond, Jarne: "zoveel mogelijk tractie")
- [x] (geparkeerd 23 dec, Jarne: "niet overtuigd dat dit gaat opleveren") Kinderserie "Bumble & the Gem Team": proef v1 en v2 gemaakt ($1,93); geen verder werk of uitgaven tenzij Jarne erop terugkomt.
  Daarna: blok op het dashboard (Dashboard first), lipsync en een echt introliedje (Suno) pas na zijn ja; budget per aflevering ~$9-13.
- [x] (23 dec) Grok Imagine: parallel gestarte videoshots verloren een opdracht (betaald, niet opgehaald): opslag onder slot (imagine-jobs-db test).
- [x] (23 dec 13:20) Leadzoektocht Crash Explainer crashte 3x op "URI malformed" (één kantoorsite met een kapotte link stopte de hele
  OSM-ronde): veilig decoderen + test (pf-leads). Live zodra de Brain-push weer mag.
- [x] (23 dec werkblok) Crash Explainer-mails nagelezen (6 verbeterd: alinea's, aanhef "Richmond Vona" i.p.v. "Richard Vona", "Hines Law",
  opvolgmails zonder "PLLC." en zonder verkeerde weekdag); testarm B (gratis preview) schreef alleen te lange mails (2/2 vastgehouden): prompt
  55-70 woorden en één korte prijsregel (test crash-ab); 19 verdedigerskantoren ingestuurd (1 lead: 10 zonder algemeen adres, 5 onbereikbaar);
  RoamGem: hondenpension/boerderij geen gem meer (live), homepage-h1-test live in 6 talen (meting tot 6 jan)
- [ ] Rustige belegger: concreet portefeuilleplan voor echt geld tegen 16 feb 2027 (Jarne 22 dec: "binnen 8 weken een portfolio dat redelijk concreet is; dit zijn dingen waar we best op lange termijn op zouden investeren; ik heb redelijk wat geld op een spaarrekening"): exacte ETFs met ISIN en kosten, 85/15, broker, instapplan (in één keer vs gespreid, met bewijs), noodbuffer op de spaarrekening, belastingpunten voor de adviseur, demo-resultaten van Trading 212; Jarne beslist
- [x] Rustige belegger slim maken (Jarne 22 dec): gebouwd 22 dec, zie docs/robo-slimme-punten-dec-2026.md: 16 hefbomen met bronnen, formules in €/jaar per woonplaats en status (Beleggen → Slimme punten), wat de robo zelf toepast (Ierse herbeleggende ETF's, oudste lots eerst met kalender-3-jaarstest, CZK 100.000-boekje bij elke verkoop, nieuw geld i.p.v. verkopen, euro-noteringen, geen zilver), wekelijks onderzoek met twee bronnen (za 07:23) en weekverslag (zo 18:41). Open: Jarnes fiscale woonplaats bevestigen en de nakijkpunten aan een adviseur voorleggen (DIP, BE-punten); "Wat koop je concreet" staat op het dashboard
- [x] (22 dec, oorzaak: de "altijd een test"-lus kwam pas om 11:07 live en mkt_daily draait 's nachts; ze hield maar 1 test, koos prompt/bronnen boven paginateksten, de SEO-cijfers stonden op hun maximum (niets te bewegen) en een paginatest had geen weg naar het werkblok. Nu: bezoeken/trips per bron uit RoamGem /api/stats als KPI's, 3 tests tegelijk op verschillende meetgetallen, meetgetal op zijn grens geweigerd, hefboom reel-caption, paginatest als exact voorstel na controle in de wachtrij; "klaar" start de klok) RoamGem-marketingagent heeft 0 experimenten lopen (strijdig met "Experiment without asking"): start er minstens 3 met hypothese, einddatum en meetgetal (hooks van de reels, de tekst boven de planner, de kostenpagina's naar /plan), en kijk waarom de lus geen experimenten voorstelt
- [x] (22 dec: eigen regel voor mkt-roadgem: deze agent geeft nooit zelf geld uit en start/wijzigt geen betaalde test; de Meta-test van €168 loopt apart via de reclame-agent) Les "hard-loop-no-spend" van mkt-roadgem in lijn brengen met de reclametest van €8/dag (de reclame-agent mag binnen Jarnes budget; de marketingagent zelf start niets betaalds)
- [ ] Black Box/nieuw kanaal (Jarne 22 dec: "de eerste [Hidden Machinery] het beste, maar nog steeds niet overtuigend genoeg"): nieuwe onderzoeksronde zodra Firecrawl weer tegoed heeft, met verse YouTube-cijfers (kanalen < 60 dagen oud, snelste groei), breder dan uitleg-formats; alleen terug naar Jarne met korte proefvideo's die duidelijk sterker zijn dan Hidden Machinery
- [x] Failure Exhibit-leads (22 dec, 51 kantoren ingestuurd, 4 leads): 25 hadden geen info@/contact@ op de eigen site, 14 werden afgewezen als "geen productaansprakelijkheid-verdediging" terwijl ze fabrikanten verdedigen in andere woorden (pfLeads-zinnen verruimen, test-first, nooit eisers); volgende bron: kleine Primerus-kantoren met een algemeen adres (lijst in de scratchpad pf/batch*.json als voorbeeld) — gedaan 22 dec (lib/pfLeads.ts, test/pf-leads.test.ts + pf-osm-db): verdediging herkend in de woorden van grote kantoren ("represent leading manufacturers", "on behalf of automotive manufacturers", "counsel to manufacturers, distributors and retailers", "defense of products liability claims", "products-liability", "mass tort defense", design defect/failure to warn), eisers in meer vormen geweigerd ("free consultation", "hold manufacturers accountable", "you don't pay unless", "if you or a loved one", "were you injured"); zonder adres op home/contact leest de PF-zoektocht nog max. 2 eigen offices/locations/about-pagina's. Open: kleine Primerus-kantoren als volgende bron
- [x] (22 dec, c35eda0: roamgem.ads.videos; 5 verhaalvideo's live na Jarnes ja) RoamGem-reclame: de advertentievideo's instelbaar maken (nu vast RoamGem 39-43 in src/lib/roamgemAdsPlan.ts AD_VIDEOS) zodat de verhaalvideo's na Jarnes ja de oude vervangen; campagne roamgem-test-jan staat opgebouwd en gepauzeerd (1 oude video geüpload, nog geen advertenties)
- [x] (22 dec: verhaalstijl goedgekeurd, nu het dagformaat) RoamGem-video's "zonder ziel" (Jarne 22 dec): proefvideo in een nieuwe stijl voor Jarne (pilot eerst, pas dagelijks na zijn ja)

## Nu (17 dec avond, Jarne)
- [x] (17 dec 22:15 live; SEO-score Brain 61 -> 100, basis 0% -> 100%, plannerlink 8% -> 100%) RoamGem stap 1 (pagina's leesbaar voor Google en AI, SEO-score van het Brain naar 99) en stap 2 (bron van aanmeldingen/trips/aankopen meten): helpers bezig op rg-seo en rg-attrib
- [x] (17 dec 22:47 live; elke nacht 05:43, avondregel 20:43, dashboard Meer → Verbeterlijst) Verbeterlijst in het Brain (alle bevindingen van alle agents, automatisch zelf oplossen): helper bezig op brain-selfimprove
- [x] (17 dec 22:55: RoamGem SEO 6 punten + 2 voorstellen, Crash Explainer titel + nieuwe pagina demonstrative-evidence (audit 100), allemaal opgelost; open: Crash-mailbox hervatten (Jarne), ideeënlab (morgen 07:37 met de nieuwe lat), datawinkel-README (Jarnes apify push)) Daarna meteen: ALLE bevindingen van alle agents van de laatste dagen ophalen (SEO-audits, mislukte taken, goedgekeurde maar niet uitgevoerde voorstellen, Overleg-bewijs, slechter wordende KPI's, open vragen in de strategieën) en zelf oplossen zonder Jarne te vragen, behalve wat een regel voor hem bewaart. Vanaf dan gebeurt dat elke dag vanzelf (CLAUDE.md "Improve yourself, don't ask")

- [x] (18 dec 13:29 live, roadgem 2b8ae53: geen restaurants/hotels als gem, labels alleen uit eigen types, Commons-foto moet echt de plek zijn, gems binnen de landen van de trip, verborgen plekken voor bekende) (18 dec, gevonden bij RoamGem 31, zelf) RoamGem gem-kwaliteit: restaurant als "viewpoint" (Les Cèdres - Bertrand Frères, keukenfoto), verkeerde Commons-foto (Le Suquet = handafdruk), gem buiten het land van de trip (Panoramic view of Monaco in een Frankrijk-trip); bij Rothenburg/Würzburg zijn de "gems" vooral bekende bezienswaardigheden in de stad zelf, geen verborgen plekken in de buurt (RoamGem 30). Oorzaak zoeken in de gem-filters en foto-keuze, test-first oplossen

## Nu (lancering RoamGem 17 dec)
- [x] Verbeterlijst (Jarne 17 dec: "zichzelf verbeteren, niet aan mij vragen"): agent self-improve 05:43 + 20:43, Meer → Verbeterlijst, GET /api/self-improve. Elk werkblok leest die lijst EERST en lost de "zelf"-punten op
- [x] Nieuwe homepage live (10 dec)
- [x] Jaarprijs Plus €35 live (10 dec); Jarne controleert het bedrag in Stripe-checkout
- [x] Huurauto- en camperblok gebouwd (geen prijzen: geen openbare prijs-API) — live (10 dec, akkoord Jarne)
- [x] Nieuwe trip-pagina gebouwd — live (10 dec, akkoord Jarne)
- [x] Kostenpagina's: 37 nieuwe routes vanuit NL/BE/DE, per voertuig en 18 landpagina's, in NL/DE/EN (10 dec) — live (10 dec, akkoord Jarne)
- [x] Lanceringskit klaar: docs/roamgem-launch/ (testers, posts, 32 plekken, pixels)
- [x] Pixel-stappen uitgezocht (docs/roamgem-launch/pixels.md); Dockerfile geeft pixel-ID's nu door
- [x] TikTok-pixel in de code — live; wacht op pixelnummers van Jarne
- [x] Instagram-reels: oorzaak gevonden (Meta trok het recht om op RoamGems Instagram te posten in, nacht 8-9 dec); fix + retry-knop gebouwd. Na deploy: Jarne koppelt RoamGem opnieuw (Video's → RoamGem opnieuw koppelen), daarna gaan de 2 reels vanzelf alsnog

## Nu (15 dec: nieuwe bedrijven)
- [x] Ideeënlab: Scout leert elke dag zelf (bewijsbank, criticus, debat, lessen) — live 15 dec
- [x] Datawinkel (Apify): 2 robots op waypoint-data; Top Sights werkt op echte data (v0.3 zonder gesloopte plekken)
- [ ] Datawinkel: Places Along a Route op eigen kaartdatabank (GitHub Actions + Cloudflare R2, €0/maand) — code klaar (15 dec); wacht op Jarne: lege publieke repo JJ33MG/osm-poi-index + R2 (docs/apify-store/STEPS-INDEX.md)
- [x] Datawinkel-agent: wekelijkse Store-studie, voorstellen met cijfers, leert van onze eigen robots — live 15 dec. Top Sights gepubliceerd ($2 per 1000)
- [x] Crash Explainer fase 1: demo's, verkooppagina, documenten (zonder jurist, Jarne 15 dec), bestandsbescherming
- [x] Crash Explainer live (15 dec): crashexplainer.com, mailbox jarne@crashexplainer.com (SPF/DKIM/DMARC ok), Stripe-links $390/$990/$1.450, landenpoort, opwarmen vanaf 16 dec (10/dag), 8 mails door Jarne goedgekeurd; elke werknacht 02:17 nieuwe kantoren + 02:47 nieuwe concepten (30 staten)
- [x] Dashboard altijd actueel (afgeleide status overal, bewakingstest, dagelijkse controle 08:31) — live 15 dec
- [x] Websites met 3D-scrollgevoel: skills geïnstalleerd, Crash Explainer 3D-pagina live (akkoord Jarne 15 dec). RoamGem-versie later, met screenshots
- [x] Swing-handel op papier naast de daghandel, zelfde leermachine (15 dec); eerste resultaten 16 dec 03:21
- [x] Leerlus voor alle agents: gedeelde machine + RoamGem-groeistrateeg (15 dec)
- [x] Leerlus: YouTube-coaches + Crash Explainer (15 dec); Clipping, Beleggingsradar, CEO/Debug staan in de nachtlijst

## Nacht 15-16 dec (Jarne: alles uit de controle van 15 dec, start 01:02; Brain pas pushen na 06:30)
Al gedaan op 15 dec 's avonds: inbox vanzelf lezen + verzendrem, geen dubbele mails, DRY_RUN in live handelen, limiet op bestelformulier, JSON-grens, leerlus YouTube-kanalen + Crash Explainer.
Niets pauzeren of stoppen (Jarne): Ideeënlab, What If, Clipping en de papieren handel blijven lopen.
- [x] (18 dec: 9 in voorraad + formattest) EERST: The Sticks heeft nog maar 4 video's klaar (15 dec 23:00): maak nieuwe afleveringen (volgens productions/the-sticks en de coachvoorstellen) zodat het kanaal elke dag blijft uploaden; What If heeft er 21, RoamGem 11
- [x] (15 dec, live) RoamGem: na betaling van reispas/Plus direct openen met "betaling ontvangen" (TripResultsPage.tsx:117, DashboardPage.tsx:26; patroon uit KidsBook.tsx:44-53)
- [x] (15 dec, live) RoamGem: daggrens telt geen kopieën en blokkeert geen Plus-leden; uurgrens telt alleen geslaagde trips; waarschuwing bij 80% (backend/src/middleware/limits.ts)
- [x] (15 dec, live) RoamGem: Claude-timeout 45 s + 1 herhaling; geen trip opslaan met minder dan 2 stops (backend/src/utils/claude.ts, routes/trips.ts)
- [x] (16 dec nacht, branch rg-conversion, wacht op Jarnes akkoord) RoamGem: bestemmingspagina's openen de planner ingevuld (DestinationDetailPage.tsx:124,272; lib/tripPlan.ts); "PDF met Plus" en filterlink naar #trip-pass; reispasblok ook op trips zonder gems
- [x] (16 dec nacht, branch rg-conversion, wacht op akkoord + RESEND_API_KEY) RoamGem: "mail me deze trip" + aankoopbevestiging met triplink uit de Stripe-webhook; anonieme trip aan account koppelen na aanmelden
- [x] (15 dec, live; Jarne: webhook-gebeurtenis checkout.session.async_payment_succeeded aanzetten in Stripe) RoamGem: opstartcontrole JWT_SECRET in productie; checkout alleen openen bij payment_status paid; dubbele subscription.deleted wist geen bonusdagen
- [x] (16 dec nacht, branch rg-home-redesign, wacht op Jarnes akkoord) RoamGem-website minder AI-achtig (Jarne 15 dec: zoals de 3D-scrollpagina van Crash Explainer): nieuw ontwerp homepage met skills frontend-design/gsap/threejs, op preview, schermafbeeldingen desktop + gsm naar Jarne; pas live na akkoord
- [x] (16 dec nacht) Brain: Crash Explainer-antwoorden direct naar Jarne op Telegram met conceptantwoord (nu alleen in het overzicht); e-mails die in "sending" blijven hangen melden
- [x] (16 dec nacht) Brain: taken met maxAttempts 1 niet opnieuw starten na een deploy (lib/tasks.ts); tijdslimiet per taak; tweede spoor voor korte taken (send_tick, telegram_tick, reels)
- [x] (16 dec nacht) Brain: test die elke /api-route zonder inlog aanroept en 401 verwacht; state-controle op Instagram-OAuth; SSRF-rem en bytelimiet bij het ophalen van kantoorsites
- [x] (16 dec nacht) Brain: oude taken en logs wissen (nachtelijk)
- [x] (16 dec) Brain: settings met lees-wijzig-schrijf achter een slot (video.library en andere)
- [x] (16 dec) Dashboard: knop om clipzss-Instagram opnieuw te koppelen via /api/instagram/clips/connect (de oude koppellink werkt niet meer sinds de state-controle)
- [x] (16 dec, live) Dashboard (schermafbeeldingen eerst): pagina "Vandaag" (geld, wat op Jarne wacht max 5, wat misging), menu van 20 naar 6, samenvatting boven en details ingeklapt; to-do's en lessen van gestopte bedrijven verbergen; verouderde to-do's opruimen
- [x] (16 dec, live) Brain: code van gestopte bedrijven naar archiefmap buiten de importgraaf; server.ts opsplitsen in routebestanden
- [x] (16 dec) Leerlus: Clipping en Beleggingsradar; (17 dec 00:40) CEO en Debug ook (nachtelijke post-mortem van eigen fouten, Telegram- en goedkeurings-KPI's, alleen interne voorstellen) (docs/learning-agents/ROLLOUT.md)

- [x] (15 dec) Marketing- en SEO-strateeg per bedrijf live; crashexplainer.com sitemap, canonical en gestructureerde gegevens live
- [x] (15 dec) Prototype The Sticks: Tiny Town op het dashboard (Games); wacht op Jarnes oordeel (10 min spelen)
- [x] (16 dec 00:45) The Sticks S2E6-8 gemaakt en in de bibliotheek (cadeau voor mama, Biscuit ziek, 47 familiefoto's); passeren de controle. S2E2 en S2E3 halen de tekstcontrole niet en wachten op Jarnes Approve

- [x] (16 dec, uit Jarnes video's; gebouwd 16 dec: marketing-taak youtube_outliers 03:33, blok op Video's; referentiekanalen nog leeg tot Jarne ze invult) Uitschieters bij concurrenten: elke nacht 5-10 referentiekanalen per niche via de officiële YouTube Data API, elke video gedeeld door de mediaan van het kanaal; boven ~10x = bewezen onderwerp/verpakking -> hypotheses voor de YouTube-coaches + 5 hooks en 10 titels met score vóór een script; top 20 per niche op de pagina Video's
- [x] (16 dec, live: timemachine elke 30 min, studie zondag 04:23) (16 dec, uit Jarnes video's) "Tijdmachine" voor de papieren handel: vóór elke papieren instap de rest van het venster ~2.000 keer naspelen uit vroegere koersen (kans op winstdoel / stop / geen van beide), positiegrootte zo dat het verlies bij de stop een vast papieren bedrag is; na 2 weken nagaan of hoge kansen echt beter doen
- [x] (16 dec: 3 scripts met gescoorde hooks in productions/sticks/FORMAT_TEST_day_counter.md; script 1 "Dad om 5 uur" wordt gemaakt als test) (16 dec, na de uitschieters) Test voor The Sticks: korte motiverende verhaaltjes in het "Day 1 / 5 AM"-formaat, eigen verhalen, eerst 3 scripts met gescoorde hooks

- [x] (16 dec, live: research_web elk uur 07:27-23:27, methods 08:37; extra gratis bronnen geblokkeerd door het netwerk) (16 dec, Jarne akkoord €1/dag) Handelaar: eigen onderzoeksbudget €1/dag (elk uur gericht zoeken + kruiscontrole met tweede bron), gratis bronnen vaker (trending/nieuws om de 5 min, extra gratis bronnen), mini-brein dat elke dag een nieuwe bron/methode zoekt en een week op papier test

- [x] (16 dec) Overleg live: agents delen lessen/bewijs/voorstellen, stellen elkaar vragen (elke 20 min, 07-23 u), pitches eerst aan het team, nachtelijke discussie, CEO beslist, grote dingen naar Jarne; pagina Overleg; max €0,50/dag
- [x] (16 dec, live; ook: ballon opent het gesprek, menu "Mijn dashboard") Overleg: grote voorstellen van de leerlus en de marketingstrategen ook eerst via het team (de "approval"-afronder bestaat al)

- [x] (16 dec, live) Ideeënlab: elke onderzoeksrun neemt een nieuwe invalshoek (extra runs zochten steeds hetzelfde thema)
- [x] (16 dec, live) Korte controletaken die een deploy onderbreekt, verdwijnen stil (niet meer in "Wat misging")

- [x] (17 dec 13:35 live, akkoord Jarne) (17 dec, gevonden bij RoamGem 29) RoamGem: een trip binnen één land met plaatsnamen zonder land ("Ljubljana" -> "Piran") mist het vignet en de landbrandstofprijs (backend/src/utils/routeGems.ts, countryOfAddress); land afleiden uit de geocode van de stop. Kosten die bezoekers zien: eerst Jarnes akkoord

- [ ] (17 dec, docs/apify-store/GET-USERS.md) Datawinkel: Top Sights is onzichtbaar in de Store-zoekfunctie (waarschijnlijk geen KYC). Jarne: identiteit bevestigen (Console > Development > Insights > Payouts > Verify identity), titel + SEO-velden, logo + profiel. Claude (17 dec, klaar): README herschreven (2.400 woorden), kleinere prefill, teksten en kortingen in docs/apify-store/LISTING-UPDATE.md, dagelijkse zichtbaarheidscheck 07:43 op het dashboard; Jarne: apify push + Console-stappen

- [x] (18 dec 16:30, roadgem 58bf45a: testdata had generieke namen sinds de filter van 9 dec; alle 609 tests groen) (18 dec) RoamGem: 4 tests in backend/src/community/seed.test.ts falen al sinds begin december ("team moments"); oorzaak zoeken en oplossen

- [x] (19 dec 10:30 live, roadgem 931a23a) (19 dec, gevonden bij RoamGem 33, zelf) RoamGem gem-filter: een verblijf (Řehenický Dvorek: tuin met sauna en yurts, 5.0/47) kwam door als "nature"-gem; lodging/glamping/wellness-types ook weren tenzij eerst een bezienswaardigheid

- [x] (19 dec 13:25 live, roadgem d856d5c) RoamGem kostenpagina's: tekstlink "Plan this route in the RoamGem planner" direct onder de kosten (goedgekeurd SEO-voorstel mkt-roadgem~7f563c9b; 6 talen, ook in de servertekst)
- [x] (19 dec, 80e6747) Verbeterlijst: geen werkpunt meer voor Jarnes eigen wachtende beslissingen; Ideeënlab-punt alleen als de laatste labdag leeg is (19 dec: 2 ideeën door de poorten)

- [x] (19 dec, roadgem 53a5945 + fff0c43) RoamGem: 56 nieuwe kostenroutes (Dolomieten, Comomeer, Zwarte Woud, Split, fjorden, vanuit Groot-Brittannië en meer vertrekplaatsen) = 280 nieuwe pagina's in 6 talen, SEO-score 100; Britse brandstof volgens RAC 14 dec. (19 dec 16:30, ebb9830: /costs-intro noemt nu ook het VK.) Nog: vraag naar routes meten zodra Google-suggesties of Wikimedia bereikbaar zijn

## Daarna
- [ ] (22 dec, Jarne: "het ideeënlab moet echt geoptimaliseerd worden, heel belangrijk voor de toekomst") Ideeënlab: (1) pitch met bewijs: vóór een pitch zoekt het lab 20 echte kopers uit openbare bronnen, wat ze nu aan concurrenten betalen, en of onze mailcontrole hun adres haalt, zodat een ja de volgende dag een test kan starten; (2) leren van uitkomsten, niet alleen van stemmen: antwoorden en verkopen van gebouwde ideeën (Crash Explainer, Failure Exhibit Boards) gaan terug in de scores (scoreboard firstEuro); (3) voorrang voor ideeën die bestaande productie en de mailbox hergebruiken (snel te testen). Amazon zelf verkopen en Amazon-merkcontent: Jarne nee (22 dec).
- [ ] (22 dec, Jarne vroeg of samenwerken iets oplevert; eerlijk antwoord: nog niet) Overleg moet tot experimenten leiden: (1) elke lerende agent draait elke week 1 klein meetbaar experiment binnen wat hij al mag (onderwerpregel, hook, titel, uploaduur), met einddatum en doelcijfer; (2) elke Overleg-beslissing krijgt een actie met datum, "eerst meten" is geen einde; (3) dashboard: weekoverzicht wat elk experiment aan de cijfers veranderde. Eerste resultaat aan Jarne op 29 dec.
- [x] (22 dec, gebouwd: lib/pfLeads.ts gedeelde regels; de letselschade-gather maakt van een verdediger (eigen site: product liability defense, geen eiserstaal, eventueel één gelinkte praktijkpagina) een pf_new-lead zolang outreach + pagina aan staan, en een verdediger wordt nooit een letselschadelead; taak pf_gather_osm werkdagen 02:32: tot 15 PF-leads uit dezelfde OSM-staten als er minder dan 10 wachten; dashboardblok toont herkomst OSM vs aangeleverd) Failure Exhibit Boards: betere bron voor leads. Webzoeken levert ~10% op (34 sites → 4 leads; grote kantoren hebben geen info@). Plan: de OpenStreetMap-advocatenkantoren die de letselschade-gather nu overslaat, ook nakijken met looksLikePfDefense (regionale verdedigers en insurance-defense-kantoren), zodat pf_new vanzelf aangevuld wordt; test-first in src/lib/productFailure.ts + crashExplainer.ts.
- [x] Partnerprogramma's uitgezocht (10 dec): top 5 CamperDays, Goboony, Eurocampings/ACSI, Ferryhopper, Direct Ferries — dashboard Werklijst → Partnerprogramma's. Aanvragen wacht op Jarne
- [x] "Kopieer deze trip" gebouwd (10 dec) — live (10 dec, akkoord Jarne)
- [x] Gems beoordelen na bezoek — live (14 dec, akkoord Jarne)
- [x] Wandelingen bij elke overnachting (link naar Google Maps; Komoot/AllTrails hebben geen openbare link op coördinaten) — live (10 dec, akkoord Jarne)
- [x] RoamGem sneller op gsm: pagina's laden apart, hoofdbundel 470 → 205 kB, trip-pagina 200 → 23 kB (10 dec) — live (10 dec)
- [x] Lichtere foto's, /costs in fr/es/it — live (14 dec, akkoord Jarne)
- [x] Games: Plank to Paradise 3D-proef live (12 dec): eiland, bouwen met +, mikhulp, Q/E-wisselen
- [x] Plank to Paradise hoofdstuk 1-3 live (12 dec): crash/haai, zeilen/storm/huisdier, eiland (kamp, boerderij, boog, antenne)
- [x] Plank to Paradise hoofdstuk 4 + indienpakket CrazyGames klaar (13 dec: SDK, zip 1,4 MB, covers, previews; alleen desktop). Wacht op Jarne: spelen en indienen
- [x] Trader: gratis bronnen (nieuws, CoinGecko, DexScreener), terugblik gemiste winnaars, €100-portefeuille op papier, Grok op X + web (3+1 vragen/dag, max €0,35/dag) — live (12 dec)
- [x] Black Box nieuwe stijl: voorbeeld afgekeurd door Jarne (te statisch; bewegende AI-video te duur). Black Box Shorts gepauzeerd (12 dec) tot er een goedkopere verbetering is
- [x] Telegram rustig: 2 overzichten per dag (08:45, 21:05), korte goedkeuringen, ideeën in vast kort formaat, nachtrust — live (12 dec, akkoord Jarne); clipzss-reels op 3 vaste momenten
- [x] Clips: Marvel-materiaal kwam 's nachts nooit binnen (Drive-quota); de Brain haalt ontbrekend materiaal nu overdag op (10 dec). Trollheim en Sandbox: alle momenten gebruikt, nieuwe campagnes nodig
- [x] Clips: campagne-speurtocht verbreed (11 dec): ook campagnes voor alleen Instagram, en de overzichtspagina's van Content Rewards zelf
- [x] (17 dec 13:36 live, akkoord Jarne; nieuwe campagnes en meer uploads nog open) Clips: betere layout (grotere facecam, scherpere ondertitels), nieuwe campagnes, meer YouTube-uploads via opslag op de server
- [x] (19 dec: al gedekt door de YouTube-coaches per kanaal, src/agents/youtubeCoach.ts, lerende lus met lessen in LEARNINGS.md) YouTube: cijfers per kanaal wekelijks omzetten in betere titels/openingen (LEARNINGS.md)
- [x] Crypto: "welke signalen klopten" op de pagina Beleggen: de top 5 van elk rapport een week later tegen BTC (11 dec; eerste uitslag 17 dec)
- [x] Brain: elke week kosten vs. opbrengst per bedrijf (dashboard Bedrijven → Kosten vs. opbrengst; maandag 08:40 stopkandidaten in het ochtendoverzicht; stopt zelf niets) — gebouwd 13 dec, push na 06:30
- [x] Opruimen (pitch, akkoord Jarne 15 dec): elk bedrijf heeft nu een status in src/businesses.ts (actief / geparkeerd / gestopt, met datum en reden). Gestopt: Etsy-winkel (ook de download-agent, winkelposts op Facebook/Instagram, Etsy-SEO en -tests, Pinterest-pins), Dropshipping (nooit gestart) en eBay (al sinds 12 dec). Geparkeerd: Kleurboeken (de tekenstraat blijft voor een nieuw product). Hun agents staan bij elke start op pauze; planner, werker en chat slaan hun taken over. Uitzondering: een Etsy-bestelling wordt nog opgehaald, naar Printful gestuurd en de tracking doorgegeven, want de listings blijven op Etsy staan. Dashboard: eerst de actieve bedrijven, de rest ingeklapt onder "Gestopt / geparkeerd" met reden en datum; geen stopkandidaat-regels meer voor gestopte bedrijven; hun cijfers blijven zichtbaar. Niets gewist, niets op Etsy of Meta aangeraakt. Terugdraaien: de status weghalen en herstarten
- [x] Kosten vs. opbrengst: een kost kan zijn bedrijf zelf dragen (Cost.businessId, 13 dec): YouTube-vertalingen per kanaal, Etsy-marketing (SEO, Pinterest, Meta, Etsy Ads), marketingreview per bedrijf, Grok van de lerende trader, imagine met businessId. Nog open: Black Box-scripts in productions/ geven businessId nog niet mee aan /api/imagine; videotekstcontrole (videoCheck) en chat blijven onder het eigen bedrijf van de agent

## Wacht op Jarne
- **15 dec:** Top Sights v0.3 pushen en publiceren (uitbetaling + prijs $0.003); Places Along a Route nog niet
- **15 dec:** Crash Explainer: domeinnaam kiezen, postadres, CRASH_FILES_KEY in Railway, Stripe-link $390
- **Belangrijkst (12 dec): nieuwe clipcampagnes kiezen** — alle campagnes (ook Marvel) hebben geen nieuwe momenten meer; 144 nieuwe op Telegram, kies er 2-3 en stuur de links
- **RoamGem-video's 8-19 goedkeuren** (Video's → Naar YouTube sturen): sinds 9 dec niets meer online; de openingstest wacht daarop
- Black Box: kies nieuwe onderwerpen (advies: Austin, dan Shetland; ook schepen/duikboten mogen nu); lijst is op. (1 per dag: gedaan 12 dec)
- IndexNow-sleutel (INDEXNOW_KEY) in Railway van RoamGem zetten: akkoord nodig
- Partnerprogramma's aanvragen (top 5 in dashboard → Werklijst → Partnerprogramma's); Awin kan als particulier
- Resend staat op Failed (10 dec): screenshot van resend.com/domains nodig om het foute record te vinden
- Reddit voor de trader: overgeslagen (Reddit vereist goedkeuring per app; Grok dekt het)
- Juridische gegevens (naam, adres, IČO); Resend-verificatie; testers; spellen testen en indienen; video's goedkeuren

## Ideeën
- (21 dec, Jarne) Idee: AI die meeluistert tijdens sollicitatiegesprekken en live antwoorden geeft. Mening Claude: bestaat al (Final Round AI, LockedIn AI, Cluely, Interview Coder), misleidt de werkgever (ban-/reputatierisico) en is een consumentenabonnement, dus onder de lat van 17 dec. Eerlijke variant om door het Ideeënlab te laten toetsen: B2B-recruitertool die gesprekken (met toestemming) samenvat en kandidaten vergelijkt (concurrenten Metaview, BrightHire).
- (21 dec, bevinding) RoamGem-toltabel: Italië rekent €0,06/km, terwijl de 2026-tarieven klasse A €0,076 (A22, autobrennero.it) tot €0,081 (A4) zijn; München-Venetië toont ~€20 tol waar het ~€30 is. Niet zomaar aangepast: het gemiddelde dekt ook tolvrije stukken (A2, Sicilië) en de gepubliceerde reel 'Tolls in Italy?' noemt het huidige bedrag. Voorstel: per route-stuk een echte tolprijs voor de grote tolwegen (A22, A4, A1) i.p.v. één gemiddelde.
- [x] (20 dec, roadgem 3f53269, zelf) RoamGem-landpagina's (/costs/country/*) beantwoorden "Do you need a vignette in X?" en "Do you pay tolls in X?" als FAQ-gegevens voor Google en AI-antwoorden (6 talen, alleen waar de tabellen een vignet/tol hebben); aanleiding: de vignetvraag is RoamGems beste vraag op YouTube
- (18 dec, cijfers) RoamGem heeft sinds de lancering en de bronmeting (17 dec 22:15) 0 nieuwe bezoekers gemeten en 0 aanmeldingen in 7 dagen; alle 35 trips van deze week komen van onze eigen videohelpers of van vóór de meting. Verkeer is nu het grootste probleem: de lanceringskit (docs/roamgem-launch/where-to-share.md, 32 plekken) wacht op Jarne (nieuwe platformen/accounts); UTM-links staan klaar. Voorstel: elke dag 1-2 plekken uit de kit, Jarne post, het Brain schrijft de tekst en meet via de bron
- [x] (21 dec, roadgem a37a66f, zelf) 12 nieuwe kostenroutes (60 pagina's x 6 talen): London-Paris, Amsterdam-Paris, Brussels-Paris, Paris-Barcelona, Munich-Venice/Rome/Vienna/Prague/Dubrovnik, Berlin-Prague, Amsterdam-Prague, London-Edinburgh; gekozen op concurrentiepagina's en forumvragen. Nog: wekelijks meten welke pagina's bezoekers brengen

- (13 dec) Gedaan: notities in de videobibliotheek werden op 500 tekens afgekapt, waardoor What If en RoamGem bijna altijd naar Jarne gingen. Opgelost + 32 notities hersteld. RoamGem 12-19: herstelde geluidsversies staan klaar, wachten op Jarne (goedkeuringen weigeren zodat ze gewisseld kunnen worden).
