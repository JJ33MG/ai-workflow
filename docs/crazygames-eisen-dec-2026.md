# CrazyGames: eisen en onze poort voor Nordlight Rally (30 dec 2026)

Bron: de officiële docs (docs.crazygames.com), gelezen via zoekresultaten; de site zelf opent hier niet. Vlak voor het
indienen leest iemand de pagina's nog eens zelf na: requirements/ (gameplay, technical, quality, ads, game-covers, account-integration) en
resources/basic-launch-metrics. Wat niet letterlijk bevestigd is, staat onder "Nog na te kijken".

## Waarom we eerder afvielen
- Gravity Toss (12 dec): kwaliteit te laag bij de eerste controle.
- Plank to Paradise (28 dec): 15 van 20. Klikken 5, meteen spelen 5, speeltijd 3 (11 min), terugkomen na 1 dag 2 (3%).
- Dus: de rally wint of verliest op **speeltijd** en vooral op **terugkomen de dag erna**.

## Harde eisen (één fout = kans op afwijzing)
- [x] Eerste download hoogstens 50 MB; hoogstens 20 MB voor de startpagina op gsm. Totaal hoogstens 250 MB en 1500 bestanden. Ons doel: eerste rit onder 3 MB, andere werelden later laden.
  Bewijs 31 dec: eerste lading 826 KB in 6 bestanden, alles samen 885 KB in 14 bestanden, zip 309 KB; een andere wereld is 12 KB extra en komt pas als je ze kiest (`tools/test_zip.mjs`, `tools/test.mjs portal`).
- [x] Alleen relatieve paden; draait op alle CrazyGames-domeinen; geen verzoek naar buiten behalve hun SDK.
  Bewijs 31 dec: de uitgepakte zip draait in een diepe map in een afgeschermd iframe op een ander adres; enkel eigen bestanden en de SDK gevraagd, ook met de SDK geblokkeerd en met een SDK die nooit antwoordt (`tools/test_zip.mjs`, 31 punten).
- [x] Een nieuwe speler zit na hoogstens één klik in het spel. `gameplayStart` pas als je echt kunt rijden (niet in menu of bij laden), `gameplayStop` bij pauze, menu en resultaat.
  Bewijs 31 dec: één klik of tik op Season en je rijdt; `gameplayStart` pas bij GO, `gameplayStop` bij pauze, opnieuw, finish en verborgen tabblad (`test_zip`, `test.mjs portal`, `tools/quali.mjs`).
- [ ] Werkt in Chrome en Edge; ook in Safari proberen (anders zetten zij het daar uit). Geen crash, geen fout in de console.
  OPEN 31 dec: getest in Chromium (de motor van Chrome en Edge), geen crash en geen fout in de console. Edge zelf en Safari hebben we hier niet: iemand moet het daar één keer openen.
- [x] Natuurkunde gelijk op 60, 120 en 144 Hz.
  Bewijs 31 dec: een hele race geeft op 30, 60, 120 en 144 Hz exact dezelfde tijd, plaats en elk punt van de lijn (`test.mjs hz`).
- [x] Tekst minstens 11 px en leesbaar bij 800x450, 907x510 en op gsm, bij devicePixelRatio 1.
  Bewijs 31 dec: titel, race en resultaat gemeten op 800x450, 907x510 (dpr 1), 390x844 en 844x390: niets onder 11 px, niets buiten beeld (`test.mjs screens`); beelden bekeken.
- [x] Engels is de standaardtaal. Bediening is zonder uitleg te begrijpen.
  Bewijs 31 dec: Engels, ook als het portaal nl-BE zegt (`test_zip`). Toetsen staan op de voorpagina, op de gsm staan pijlen en rempedalen in beeld; wie op de computer na GO niets indrukt krijgt nu "Hold the up arrow or W to drive". Seizoen als nieuwe speler doorlopen op computer, gsm rechtop en gsm liggend (`tools/first.mjs`, rijden door de automaat). Of een vreemde het vanzelf snapt, ziet alleen een tweede speler.
- [x] Toetsen volgen het toetsenbord van de speler (WASD = ZQSD op AZERTY: `event.code`). Escape en Ctrl/Cmd+W niet gebruiken.
  Bewijs 31 dec: de plaats van W (Z op AZERTY) rijdt; Escape doet niets op het portaal, op de voorpagina en tijdens het rijden (`test.mjs portal`, `tools/menu.mjs`, `tools/sound.mjs`); Ctrl/Cmd-combinaties worden overgeslagen in de code.
- [x] Geen eigen knop voor volledig scherm. Geen reclame of links naar andere spellen, geen App Store-link.
  Bewijs 31 dec: geen link, geen window.open en geen requestFullscreen in de zip (`test_zip`).
- [x] Hoogstens PEGI 12.
  Nagekeken 31 dec: auto's botsen en rollen, geen gewonden, bloed, wapens, gokken of grove taal. Eigen beoordeling, geen officiële keuring.
- [ ] Naam, beeld en inhoud zijn van onszelf; niet te verwarren met een bestaand spel; geen echte automerken.
  OPEN 31 dec: beeld, code, geluid en namen zijn eigen werk en er zijn geen echte automerken (CREDITS.txt). Nog niet nagezocht: of er al een spel met een naam als "Nordlight Rally" bestaat.
- [x] Voortgang wordt bewaard via hun Data Module; een gast (geen account) kan alles spelen.
  Bewijs 31 dec: na een hele ronde staat alles in de Data Module, na herladen gaat het seizoen verder met ronde 2; zonder account of SDK bewaart de browser het (`test_zip`, `tools/tour.mjs`).
- [x] Geluid volgt hun dempknop.
  Bewijs 31 dec: gemeten aan het echte geluid: stil zodra het portaal dempt, stil bij starten met demping, terug bij aanzetten (`tools/sound.mjs`).

## Reclame (telt pas na Full Launch, maar moet nu al goed zitten)
- [x] Zonder reclame en met een adblocker werkt alles gewoon (tijdens Basic Launch staat reclame uit; hapert het dan, dan wordt het afgewezen).
  Bewijs 31 dec: reclame uit, fout, geblokkeerde SDK en een reclame die nooit antwoordt (na 8 s verder) getest (`test.mjs portal`, `test_zip`).
- [x] Tussenreclame alleen na een race, nooit tijdens het rijden en nooit op een menuknop. Bij `adError` gaat het spel meteen verder.
  Bewijs 31 dec: pas na de derde race, na `gameplayStop`, hoogstens één per 4 minuten; bij `adError` staat het resultaat er meteen (`test.mjs portal`).
- [x] Spel stil en knoppen dicht zolang een reclame gevraagd is; geluid pas uit als ze echt start.
  Bewijs 31 dec: geen knoppen en geen toetsen zolang de reclame gevraagd is; geluid pas uit bij `adStarted` (`test.mjs portal`, `tools/sound.mjs`).
- [x] Beloonde reclame zelden, altijd ook een weg zonder reclame, overslaan is even duidelijk; beloning alleen na `adFinished`.
  Niet van toepassing: het spel heeft geen beloonde reclame.
- [x] Nooit een tussenreclame en een beloonde reclame op hetzelfde moment.
  Niet van toepassing: er is geen beloonde reclame.

## Covers en filmpjes
- [x] 1920x1080, 800x1200 en 800x800, echt beeld uit het spel, eerlijk (een cover die iets anders belooft kost speeltijd).
  Bewijs 31 dec: `store/cover_*.png`, door het spel zelf op die maten getekend uit een echte race, enkel de titel erbij; bekeken.
- [x] Filmpje liggend en staand, zonder geluid, niet versneld, eerste beeld = de cover.
  Bewijs 31 dec: 1920x1080 (30,9 MB) en 1080x1620 (23,3 MB), 16,7 s, 30 beelden per seconde, geen geluidsspoor, eerste beeld = de cover; de racetijd in beeld loopt gelijk met de film. Beelden bekeken.

## Waar ze op scoren na 7 dagen en 500 spelers
| Meting | Sterk volgens hun docs | Rijspellen gemiddeld | Plank | Ons doel |
|---|---|---|---|---|
| Speeltijd | 10+ min | 8,7 min | 11 min | 13+ min |
| Terug na 1 dag | 10-15% | 5,7% | 3% | 8%+ |
| Begint echt te spelen | 80%+, geladen in minder dan 10 s | | 75% (langer dan 1 min) | 80%+ |
| Klikken | beste 20% van de categorie | | 2,4% (5/5) | gelijk houden |

De doelen zijn een inschatting, geen belofte.

## Regels rond indienen
- Eén spel tegelijk bij hen in behandeling. Drie na elkaar die niet verder raken = 14 dagen geen nieuwe. Nieuw indienen kan alleen met duidelijke verbeteringen.
- Een basic launch kan één keer herstart worden, alleen in de eerste 7 dagen.
- **Dus dienen we pas in als fase 1, 2 en 3 klaar zijn, elk vakje hierboven bewezen is en minstens twee mensen (Jarne en iemand anders) het van begin tot eind gespeeld hebben.** Dat laatste vraagt hun formulier ook; onze automatische tests tellen daarvoor niet.
  (31 dec: via de coördinator doorgegeven dat Jarne niet op een tweede speler wil wachten. De vraag op hun formulier, "iemand anders dan jij heeft het van begin tot eind gespeeld", blijft: pas aanvinken als het waar is.)

## Nog na te kijken vlak voor het indienen
- Hun regels voor spellen die met AI gemaakt zijn (niets gevonden; op het formulier zijn we er eerlijk over).
- Eisen voor de gsm op iPhone (Safari) en op een goedkope Chromebook.
- Of het formulier intussen andere vragen heeft (zie productions/games/plank-to-paradise-3d/store/SUBMIT.md voor de schermen van 15 dec).
