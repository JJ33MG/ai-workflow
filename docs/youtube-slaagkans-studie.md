# Studie: welk onderwerp geeft een nieuw kanaal de beste kans? (vastgelegd 29 dec 2026, vóór het eerste cijfer)

**Vraag.** Welk van twaalf onderwerpen geeft een nieuw Engelstalig kanaal met lange video's de grootste kans? Voor het nieuwe onderwerp van Black Box.

**Wie doet mee.** Van 30 dec t/m 18 jan zoekt de Brain elke dag voor drie onderwerpen (vaste zoekwoorden, `TOPICS` in `src/lib/ytOdds.ts`) uploads van 2 tot 9 dagen oud, op datum en niet op views. Een kanaal doet mee als zijn eerste lange video (4 minuten of meer) hoogstens 90 dagen oud is. Twee modellen beoordelen los van elkaar, zonder cijfers te zien, of het past; bij verschil telt het niet mee en tonen we het als twijfelgeval.

**Uitkomst.** Na 30 dagen lezen we precies die video's opnieuw. Een kanaal lukt als de mediaan minstens 5.000 views is. Verwijderd, privé of verdwenen telt als 0. Een kanaal met meer uploads was makkelijker te vinden en weegt daarom evenredig minder.

**Beslisregel.** Niemand ziet tussenstanden. Op 18 feb 2027:
1. Minstens 60 (effectieve) kanalen per onderwerp, anders "te weinig".
2. Een winnaar moet elk ander onderwerp verslaan buiten toeval (95%, gecorrigeerd voor 11 vergelijkingen) en ook bovenaan staan bij 1.000 en 10.000 views.
3. Anders is het gelijkspel. Dan kiezen we op wat wij goed kunnen maken (10 sterke titels en thumbnails), concurrentie en opbrengst per view, en testen we met eigen proefjes.

**Wat de tweede lezer afkeurde aan de eerste versie:** uploads van weken oud (de zoekfunctie laat dan vooral bekeken video's zien), gestopte kanalen vielen weg, ongelijke leeftijd van video's, een enkele beoordelaar, en een koploper al bij 40 kanalen (die is vaak toeval).

**Grenzen, eerlijk.**
- YouTube zelf zegt dat zoeken op datum onvolledig kan zijn; we zien niet alles.
- Kanalen die langer volhouden zijn vaker te vinden dan snelle stoppers.
- Kanalen van dezelfde eigenaar tellen los; op het einde met de hand nakijken.
- De kans van anderen is niet onze kans: verpakking en uitvoering beslissen mee.
- Rond 10 jan controleert Claude met de hand 100 beoordelingen (minstens 90% juist, anders melden we dat).
