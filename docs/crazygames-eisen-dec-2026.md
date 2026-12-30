# CrazyGames: eisen en onze poort voor Nordlight Rally (30 dec 2026)

Bron: de officiële docs (docs.crazygames.com), gelezen via zoekresultaten; de site zelf opent hier niet. Vlak voor het
indienen leest iemand de pagina's nog eens zelf na: requirements/ (gameplay, technical, quality, ads, game-covers, account-integration) en
resources/basic-launch-metrics. Wat niet letterlijk bevestigd is, staat onder "Nog na te kijken".

## Waarom we eerder afvielen
- Gravity Toss (12 dec): kwaliteit te laag bij de eerste controle.
- Plank to Paradise (28 dec): 15 van 20. Klikken 5, meteen spelen 5, speeltijd 3 (11 min), terugkomen na 1 dag 2 (3%).
- Dus: de rally wint of verliest op **speeltijd** en vooral op **terugkomen de dag erna**.

## Harde eisen (één fout = kans op afwijzing)
- [ ] Eerste download hoogstens 50 MB; hoogstens 20 MB voor de startpagina op gsm. Totaal hoogstens 250 MB en 1500 bestanden. Ons doel: eerste rit onder 3 MB, andere werelden later laden.
- [ ] Alleen relatieve paden; draait op alle CrazyGames-domeinen; geen verzoek naar buiten behalve hun SDK.
- [ ] Een nieuwe speler zit na hoogstens één klik in het spel. `gameplayStart` pas als je echt kunt rijden (niet in menu of bij laden), `gameplayStop` bij pauze, menu en resultaat.
- [ ] Werkt in Chrome en Edge; ook in Safari proberen (anders zetten zij het daar uit). Geen crash, geen fout in de console.
- [ ] Natuurkunde gelijk op 60, 120 en 144 Hz.
- [ ] Tekst minstens 11 px en leesbaar bij 800x450, 907x510 en op gsm, bij devicePixelRatio 1.
- [ ] Engels is de standaardtaal. Bediening is zonder uitleg te begrijpen.
- [ ] Toetsen volgen het toetsenbord van de speler (WASD = ZQSD op AZERTY: `event.code`). Escape en Ctrl/Cmd+W niet gebruiken.
- [ ] Geen eigen knop voor volledig scherm. Geen reclame of links naar andere spellen, geen App Store-link.
- [ ] Hoogstens PEGI 12.
- [ ] Naam, beeld en inhoud zijn van onszelf; niet te verwarren met een bestaand spel; geen echte automerken.
- [ ] Voortgang wordt bewaard via hun Data Module; een gast (geen account) kan alles spelen.
- [ ] Geluid volgt hun dempknop.

## Reclame (telt pas na Full Launch, maar moet nu al goed zitten)
- [ ] Zonder reclame en met een adblocker werkt alles gewoon (tijdens Basic Launch staat reclame uit; hapert het dan, dan wordt het afgewezen).
- [ ] Tussenreclame alleen na een race, nooit tijdens het rijden en nooit op een menuknop. Bij `adError` gaat het spel meteen verder.
- [ ] Spel stil en knoppen dicht zolang een reclame gevraagd is; geluid pas uit als ze echt start.
- [ ] Beloonde reclame zelden, altijd ook een weg zonder reclame, overslaan is even duidelijk; beloning alleen na `adFinished`.
- [ ] Nooit een tussenreclame en een beloonde reclame op hetzelfde moment.

## Covers en filmpjes
- [ ] 1920x1080, 800x1200 en 800x800, echt beeld uit het spel, eerlijk (een cover die iets anders belooft kost speeltijd).
- [ ] Filmpje liggend en staand, zonder geluid, niet versneld, eerste beeld = de cover.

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
- **Dus dienen we pas in als fase 1, 2 en 3 klaar zijn, elk vakje hierboven bewezen is en minstens twee mensen (Jarne en iemand anders) het van begin tot eind gespeeld hebben.** Dat laatste vraagt hun formulier ook; onze automatische tests tellen daarvoor niet. (Jarne, 31 dec: Nordlight Rally wacht niet op een tweede speler; het vakje op het formulier vinkt hij alleen aan als het waar is.)

## Nog na te kijken vlak voor het indienen
- Hun regels voor spellen die met AI gemaakt zijn (niets gevonden; op het formulier zijn we er eerlijk over).
- Eisen voor de gsm op iPhone (Safari) en op een goedkope Chromebook.
- Of het formulier intussen andere vragen heeft (zie productions/games/plank-to-paradise-3d/store/SUBMIT.md voor de schermen van 15 dec).
