# Onderzoek deel 3: nieuw concept voor het oude Black Box-kanaal (na "ik vind het niks")

**Datum:** 22 december 2026 · **Voor:** Jarne · **Gemaakt door:** Claude (onderzoek + 3 proefvideo's; niets gepost, niets verwijderd, niets gekocht)

**Vraag (Jarne, 22 dec, na de Terra Run-pilot):** "Ik vind het niks. Stuur mij eerst een kleine proefvideo in plaats van een ganse video van 7 minuten. Het kan ook zijn dat we gans de naam veranderen. Het kan een random concept zijn dat de laatste maand is opgeblazen; het hoeft niks te maken te hebben met het een of het ander. Doe je onderzoek en concludeer daaruit."

**Vervolg op:** [deel 1](youtube-groeiers-dec-2026.md) (14 snelle kanalen) en [deel 2](youtube-niches-dec-2026.md) (16 niches, keuze simulaties = Terra Run, afgewezen). Simulaties vallen nu af: dat was de keuze van deel 2 en Jarne vond het niks. Dit deel kijkt opnieuw naar **alles** wat de laatste 30-60 dagen snel groeide en kiest drie andere concepten, elk met een proefvideo van 43-58 seconden.

---

## In het kort

| # | Concept (nieuwe kanaalnaam) | Wat | Hard bewijs (laatste 30-60 dagen) | Proefvideo |
|---|---|---|---|---|
| **1** | **Hidden Machinery** | "Wat gebeurt er echt" achter iets alledaags, stap voor stap getekend (betalen met je telefoon, een 112-oproep, je retourpakket) | **Exploded Works**: 0 → 51.800 abonnees in ~2 maanden, 6 video's boven 650.000 views. **Inside the Ranks USA**: 1.130 (28 okt) → 16.800 (22 dec), topvideo 2,8 mln. | "When you pay with your phone, the shop never sees your card number." (58 s) |
| **2** | **Scam Autopsy** | Eén echte oplichterstruc per video uit elkaar gehaald: de 3 verraders omcirkeld, wat er gebeurt als je klikt, wat je moet doen | **The Phone Guardian**: 93.000 abonnees, ~15.000 erbij sinds 10 nov, topvideo 2 mln. Oplichting is elke week nieuws (FBI/FTC). | "This text is fake. And three details give it away in five seconds." (51 s) |
| **3** | **Why Here** | Eén kaart verklaart één verrassend feit over waar mensen wonen | **Aiden Maps**: 2 video's, 1 mln en 823.000 views, kanaal ~1 maand oud. **Map Conquered**: +8.680 abonnees tussen 20 nov en 17 dec. | "112 million people live in Egypt. Almost all of them on this thin green line." (43 s) |

**Mijn advies:** begin met **1 (Hidden Machinery)**. Sterkste groeibewijs, het hoogste plafond (elk onderwerp ter wereld past erin), weinig risico op demonetisatie, en het past bij wat wij goed kunnen: tekenen, uitleggen en elk getal nakijken. **2 (Scam Autopsy)** is de beste tweede keus: snelst te maken, nuttig, en het onderwerp komt elke week opnieuw in het nieuws. **3 (Why Here)** werkt, maar lijkt qua beeld (kaarten) het meest op Terra Run. Daarom staat het derde.

Alle drie de proefvideo's slagen voor de technische check van `src/lib/videoCheck.ts`: 1080x1920, ongeveer -14 LUFS, piek onder -1,9 dBTP en geen piep. Zie het einde van dit document.

---

## 1. Hoe ik gezocht heb (en wat niet lukte)

| Bron | Wat | Datum |
|---|---|---|
| YouTube zelf, via de Firecrawl/Alexandria YouTube-koppeling (deel 1 en 2) | Abonnees, aantal video's, views per video, leeftijd van de oudste upload van ~26 kanalen, 320 zoekresultaten "deze maand" | opgevraagd 22 dec 2026 |
| WebSearch (vandaag) | Trendlijsten van faceless kanalen, Shorts-trends van december, vidIQ-, Taletok- en Vuela-ranglijsten, FBI/FTC/NPR over de tol-sms | 22 dec 2026 |
| Wikipedia (rechtstreeks gelezen) | NFC, EMV, tokenisatie, Visa, interchange, Nijl, Texas | 22 dec 2026 |
| CIA World Factbook (factbook.json-mirror op GitHub, rechtstreeks gelezen) | Egypte: inwoners, oppervlakte, waar de bevolking woont | 22 dec 2026 |

**Eerlijk over de grenzen:**

- Mijn Firecrawl-tegoed was vandaag **op** (HTTP 402). Daardoor kon ik **geen nieuwe YouTube-zoekopdrachten** doen. Gepland waren: quizzen ("guess the country"), "what happens to your body", iceberg-video's, schaalvergelijkingen, psychologie-shorts, geld-uitleg, data-races en marble races. De YouTube-cijfers hieronder komen dus uit de metingen van **vanmiddag (22 dec)** in deel 1 en 2. Ze zijn vers, maar het zijn dezelfde 26 kanalen. Ik heb ze opnieuw gelezen met een andere vraag: niet "wat past bij simulaties", maar "wat groeit het snelst, van welk onderwerp dan ook".
- YouTube, Social Blade, Playboard, vidIQ, Vuela en Branzly zijn vanuit deze omgeving **niet bereikbaar** (netwerk geblokkeerd). Cijfers van die sites komen alleen uit zoekresultaten en zijn niet zelf nagekeken. Dat staat er telkens bij.
- Een algemene "top van december" met echte cijfers vond ik niet. De meeste trendartikelen zijn reclame van AI-videotools en hun percentages spreken elkaar tegen. Die tel ik niet als bewijs.

---

## 2. Alle kandidaten op een rij (behalve simulaties)

Cijfers "22 dec" = zelf opgevraagd op YouTube (deel 1/2). "PR 12 dec" = Primal Robin, telling van 12 dec 2026.

| Concept | Snelste voorbeeld (bewijs) | Kunnen wij het in eigen stijl? | Oordeel |
|---|---|---|---|
| **Wat gebeurt er echt / hoe werkt het echt** | Exploded Works: ~2 mnd oud, 51.800 abonnees, 26 video's, AI 1,1 mln · WiFi 962k · brandstof 904k · internet 862k · vliegtuig 803k · elektriciteit 672k; mediaan 13 recentste 238.000 (22 dec). Inside the Ranks USA: 1.130 (28 okt) → 15.900 (PR 12 dec) → 16.800 (22 dec), top 2,8 mln. | **Ja.** 2D-uitlegtekeningen, schema's en tellers in Python. Geen 3D nodig. | **Top 1** |
| **Oplichting ontleden (telefoon, sms, mail)** | The Phone Guardian: 93.000 abonnees, 148 video's, ~15.000 erbij sinds 10 nov (PR), top 2 mln (22 dec). | **Ja, makkelijk.** We tekenen het telefoonscherm zelf. Geen echte schermopnames nodig. | **Top 2** |
| **Kaart verklaart één feit** | Aiden Maps: ~1 mnd oud, 2 video's: 1 mln (Long Island) en 823.000 (Central Valley), 2.650 abonnees (22 dec). cartogram: 691.000 (bergketens). Map Conquered (vidIQ via zoekresultaat, niet zelf gezien): gestart 16 aug 2026, +8.680 abonnees van 20 nov tot 17 dec. | **Ja.** Gratis kaartdata (Natural Earth, NOAA) die we al hebben. | **Top 3** |
| Geanimeerde overlevingsverhalen | Headlamp Guy 54.900 abonnees, hits van 1-2,7 mln; klonen halen 1.000-1.500 views (22 dec) | Ja, maar veel personage-animatie | Afgevallen: druk, klonen floppen |
| Lange "what if"-verhalen | Miko 3.500 (okt) → 117.000 (22 dec); Hypo Room 0 → 80.100 sinds nov | Ja | Afgevallen: dat is het terrein van ons What If-kanaal |
| Diepzee | BlackWater Labs 66.400 abonnees, 8,1 mln (2 mnd) | Deels: iedereen gebruikt dezelfde NOAA-clips | Afgevallen: winnaar al ~6 mnd oud, beelden beperkt |
| Maffiageschiedenis | Mafia Secrets 15.200 abonnees, top 1,5 mln | Ja, met archieffoto's | Afgevallen: views per video heel ongelijk (1.400 tot 1,5 mln), risico "slideshow" |
| Foto-mysteries ("moments before") | Mystery Robot 390 → 6.390 abonnees | Deels | Afgevallen: klonen halen 4-3.300 views |
| AI-"goedheid"-verhalen | Henry Whitmore Stories 446 → 7.740 | Technisch ja | Afgevallen: hoog risico "inauthentic / manipulatief" |
| True crime met bodycam | Dr Insanity 8,8 mln | Nee: echte politiebeelden nodig | Afgevallen |
| Stokfiguur-uitleg | Taletok noemt het "het snelst groeiende faceless format van 2026"; voorbeeldkanalen Mack en Axen (voorjaar 2026, >60.000 abonnees) | Ja | Geen cijfers van de laatste maand gevonden. Wel een bruikbare **tekenstijl** voor concept 1 |
| Simulaties ("I Simulated …") | 6 nieuwe winnaars (deel 2) | Ja | **Afgewezen door Jarne (22 dec)** |

---

## 3. De top 3 in detail

### 1. Hidden Machinery: "what really happens when you …"

**Idee:** elke video neemt één alledaags moment dat iedereen kent en laat zien wat er **echt** achter gebeurt, stap voor stap, met getallen. Bijvoorbeeld betalen met je telefoon, een 911-oproep, je retourpakket of je weggegooide smartphone. Eén vraag, één reis van begin tot eind.

**Bewijs:**

- **Exploded Works** ("How X actually works", 3D): oudste upload ~2 maanden geleden, nu **51.800 abonnees**, 26 video's, **6 video's boven 650.000 views**, mediaan van de 13 recentste **238.000** (YouTube, 22 dec).
- **Inside the Ranks USA** ("what really happens" in het leger, op echte regels en bronnen): **1.130 abonnees op 28 okt → 16.800 op 22 dec** (×15 in 8 weken), topvideo **2,8 mln** (YouTube, 22 dec; PR 12 dec).
- Educatie heeft de hoogste RPM van de groep: $3,62 (Fyre/@PhedEU, wetenschap) tot $10,22 mediaan (AIR Media-Tech, educatie). Twee bronnen, een factor 3 verschil, dus onzeker.

**Waarom het werkt:**

- De hook is een verrassende waarheid over iets wat de kijker gisteren nog deed ("the shop never sees your card number").
- Elke stap roept de volgende vraag op ("en dan?"). Dat houdt mensen vast.
- Het werkt wereldwijd en in het Engels.
- De onderwerpen raken nooit op.
- **Formaat:** Shorts (45-60 s) om te testen, daarna lange video's van 8-15 minuten met dezelfde opbouw. Lang levert kijkuren op voor het Partner Programma; Exploded Works zit op 8-15 minuten.

**Hoe moeilijk voor ons:** middel. Elke video krijgt een eigen schema en eigen tekeningen. Dat kost werk, maar het is precies wat YouTube wil zien. Wij tekenen in Python (Pillow) en kunnen elk getal uitrekenen en nakijken. 3D zoals Exploded Works hoeft niet: platte, strakke schema's werken ook, en de stokfiguur-stijl is volgens Taletok het snelst groeiende faceless format van 2026.

**Risico's:**

1. **Fouten worden afgestraft.** Ingenieurs lezen mee in de reacties, dus elk feit krijgt een bron in de beschrijving.
2. **Sjabloon-gevoel.** Telkens hetzelfde "4 blokjes en een pijl"-schema is gevaarlijk (YouTube: "content feels interchangeable"). Daarom krijgt elk onderwerp een eigen beeld: een telefoon, een kaart, een machine.
3. **De eerste kloon van Exploded Works haalt maar ~1.700 views** (MegaProcess3D, deel 2). Een eigen stijl en eigen onderwerpen zijn dus nodig. Titels kopiëren werkt niet.

**Naam:** **Hidden Machinery**. Alternatieven: *Behind the Beep*, *What Really Happens*. De handle kon ik niet nakijken (YouTube onbereikbaar).

**Eerste 5 titels (hook = titel):**

1. When You Pay With Your Phone, the Shop Never Sees Your Card Number
2. What Really Happens in the 60 Seconds After You Call 911
3. Where Your Returned Package Actually Goes
4. What Happens to Your Old Phone After You Recycle It
5. Why Your Bank Transfer Takes a Day (But Your Card Takes a Second)

### 2. Scam Autopsy: één oplichterstruc, uit elkaar gehaald

**Idee:** elke video neemt één echte, actuele oplichterstruc: een sms, een mail, een telefoontje of een nepwinkel. Op het scherm omcirkelen we de 3 dingen die hem verraden. Dan tonen we wat er gebeurt als je klikt, en wat je moet doen. De bronnen zijn altijd officiële waarschuwingen (FBI, FTC, banken).

**Bewijs:**

- **The Phone Guardian** (telefooninstellingen tegen oplichters, 6-9 min): **93.000 abonnees**, 148 video's, **~15.000 nieuwe sinds 10 nov** (PR 12 dec), topvideo **2 mln** (YouTube, 22 dec).
- Er is altijd nieuws om op in te haken. De tol-sms bijvoorbeeld kreeg een waarschuwing van de FBI (april 2024) en van de FTC (januari 2025), en NPR schreef er in maart 2025 nog over.

**Waarom het werkt:** het is meteen nuttig en wordt gedeeld (mensen sturen het door naar hun ouders). De hook zit in de vraag "zou ik erin trappen?". Kijkers blijven tot het einde om de 3 verraders te zien. Het werkt in het Engels en overal. **Formaat:** Shorts van 45-60 s, later lange versies ("10 scams this month").

**Hoe moeilijk voor ons:** **laag**. We tekenen het telefoonscherm, de sms en de nep-betaalpagina zelf. Eén video per dag is haalbaar.

**Risico's:**

1. **Fout advies doet echt schade.** Elk advies komt letterlijk uit FBI-, FTC- of bankbronnen, en die staan in de beschrijving.
2. **YouTube's regel tegen AI-personages bij gevoelige onderwerpen** (een AI die zich voordoet als financieel of juridisch expert, deel 1 §2). Daarom geen "ik ben expert"-figuur: wij tonen bronnen, geen gezag.
3. **Nooit een werkende scamlink tonen:** links zijn altijd gemaskeerd (zoals in de proefvideo).
4. Echte bedrijfsnamen staan in de sms die we tonen (E-ZPass), zoals in het nieuws. Dat is een gangbare voorstelling, maar het blijft "voorbeeld van een nep-sms".

**Naam:** **Scam Autopsy**. Alternatief: *Spot the Scam*.

**Eerste 5 titels:** "This 'Unpaid Toll' Text Is Fake. 3 Details Give It Away" · "The 'Your Package Is Held' Text, Taken Apart" · "Why Scammers Ask for Gift Cards" · "The Fake Bank Call That Sounds Real" · "This Facebook Marketplace Buyer Isn't Real"

### 3. Why Here: één kaart, één antwoord

**Idee:** één verrassend feit over waar mensen wonen of waarom een grens of stad daar ligt. Daarna één kaart die het verklaart, en een getal dat wij zelf op die kaart meten.

**Bewijs:**

- **Aiden Maps**: ~1 maand oud, **2 video's met 1 mln en 823.000 views**, 2.650 abonnees (YouTube, 22 dec). Dat is 350 keer zoveel views per video als abonnees.
- **cartogram**: 691.000 views op één video (22 dec).
- **Map Conquered**: gestart 16 aug 2026, +8.680 abonnees van 20 nov tot 17 dec. Dit komt van vidIQ via een zoekresultaat; niet zelf nagekeken.

**Waarom het werkt:** een hook in één beeld ("bijna iedereen woont op dit lijntje"), een antwoord dat je meteen snapt, en wereldwijd publiek. Er zijn weinig nieuwe Engelstalige kanalen in deze niche (deel 2). **Formaat:** Shorts, en lange video's (Aiden Maps: lang).

**Hoe moeilijk voor ons:** laag tot middel. De kaartlaag bestaat al (`productions/earthsim/geo.py`: Natural Earth + NOAA-reliëf, gelijke-oppervlakteprojectie, dus we kunnen oppervlaktes echt tellen).

**Risico's:**

1. **Het beeld lijkt op Terra Run** (kaarten), en dat vond Jarne niks. Het verschil: geen simulatie, maar één vraag en één antwoord in 45 seconden.
2. Er bestaan grote oude spelers (RealLifeLore e.a.).
3. "Slideshow-kaarten" zonder verhaal zijn het inauthentic-risico. Elk feit heeft daarom een eigen meting nodig.

**Naam:** **Why Here**. Alternatief: *Map Logic*.

**Eerste 5 titels:** "112 Million People Live on This Thin Green Line" · "Why Half of Canada Lives South of Seattle" · "Why Australia's Middle Is Empty" · "Why Chile Is So Long and Thin" · "Why Nobody Lives in 70% of Russia"

---

## 4. Proefvideo's (30-60 s, Shorts 1080x1920)

Gemaakt met onze eigen pijplijn: Python/Pillow-tekeningen, Kokoro-stem (gratis), Mixkit-muziek (Mixkit Stock Music Free License), de What If-mix (stem bovenaan, muziek eronder; `productions/whatif/mix.py`) en ondertitels in beeld. Code: `productions/concepts_v2/` (kit.py + p1/p2/p3). Video's, ondertitels (.srt) en contactbladen staan in `productions/concepts_v2/out/`; die map komt niet in git. Elke proefvideo opent in de eerste 0,15 s met de hookzin en het sterkste beeld (regel "Hook first").

| Proef | Bestand | Lengte | Stem / muziek | Loudness | videoCheck |
|---|---|---|---|---|---|
| 1 Hidden Machinery | `out/p1_tap_to_pay.mp4` | 57,8 s | af_heart / Mixkit 963 | -14,05 LUFS, piek -1,94 dBTP | geslaagd (1080x1920, geluid, geen piep) |
| 2 Scam Autopsy | `out/p2_toll_text.mp4` | 51,4 s | af_bella / Mixkit 288 | -14,06 LUFS, piek -1,98 dBTP | geslaagd |
| 3 Why Here | `out/p3_egypt_nile.mp4` | 43,0 s | bf_emma / Mixkit 839 | -14,03 LUFS, piek -1,99 dBTP | geslaagd |

### Hooks (5 kandidaten per proef, sterkste gekozen)

- **P1:** *"When you pay with your phone, the shop never sees your card number."* (gekozen). Andere kandidaten: "Your card number never leaves your phone." · "In the second you tap, your payment visits four companies." · "Every tap costs the shop about two percent." · "A copied tap payment is useless. Here's why."
- **P2:** *"This text is fake. And three details give it away in five seconds."* (gekozen). Andere kandidaten: "You owe $6.99 in tolls? You don't." · "The FBI warned about this exact text." · "Tap this link and you just gave away your card." · "This scam works because the amount is so small."
- **P3:** *"A hundred and twelve million people live in Egypt. Almost all of them on this thin green line."* (gekozen). Andere kandidaten: "95% of Egypt lives on 6% of it." · "This line holds a whole country." · "Egypt's water falls 1,400 km away."

### Bronnen per feit

**P1 Hidden Machinery (betalen met je telefoon)**

| Feit in de video | Bron |
|---|---|
| Telefoon-wallets (Apple Pay, Google Wallet, Samsung Pay) betalen met een token in plaats van het kaartnummer (PAN): "a process by which the primary account number (PAN) is replaced with a surrogate value called a token" (PCI Council) | [Wikipedia: Tokenization (data security)](https://en.wikipedia.org/wiki/Tokenization_(data_security)) |
| Per betaling een eenmalige code ("application cryptogram"); de bank antwoordt met een responscode | [Wikipedia: EMV](https://en.wikipedia.org/wiki/EMV) |
| NFC werkt over 4 cm of minder, op 13,56 MHz; het veld van de lezer voedt een passieve kaart | [Wikipedia: Near-field communication](https://en.wikipedia.org/wiki/Near-field_communication) |
| Route: terminal → bank van de winkel (acquirer) → kaartnetwerk → jouw bank (issuer) | Wikipedia: EMV; patentteksten over tokenbetalingen (zoekresultaat) |
| VisaNet verwerkte in 2025 257,5 miljard transacties → gemiddeld 8.165 per seconde (eigen berekening: 257,5e9 / 31.536.000 s) | [Wikipedia: Visa Inc.](https://en.wikipedia.org/wiki/Visa_Inc.) (Visa-jaarverslag) |
| Interchange in de VS "averages approximately 2% of transaction value" → 10 cent op $5, betaald door de kant van de winkel aan de bank van de kaarthouder | [Wikipedia: Interchange fee](https://en.wikipedia.org/wiki/Interchange_fee) |

De kaartnummers in beeld zijn verzonnen (testnummer-stijl 4000…).

**P2 Scam Autopsy (tol-sms)**

| Feit in de video | Bron |
|---|---|
| De FBI waarschuwde in april 2024 voor "unpaid toll"-sms'en, de FTC in januari 2025; de teksten zijn bijna gelijk, met gelijkaardige kleine bedragen | [NPR, 13 mrt 2025](https://www.npr.org/2025/03/13/nx-s1-5326090/dont-click-here-to-pay-your-tolls-how-you-can-stop-spam-texts-smishing); [FOX, FBI-citaten](https://www.fox5ny.com/news/smishing-scam-texts-tolls-fbi-warns) |
| Niet klikken; de tolinstantie zelf opzoeken; doorsturen naar 7726 (SPAM) of "report junk" | FTC-advies, geciteerd in NPR (zelfde link) |
| De nep-betaalpagina is uit op je kaartgegevens | FTC/NPR (zelfde link) |

De sms op het scherm is een verzonnen voorbeeld in de typische bewoording. Het nummer en de link zijn gemaskeerd, zodat ze naar niets echts wijzen.

**P3 Why Here (Egypte en de Nijl)**

| Feit in de video | Bron |
|---|---|
| 112.870.457 inwoners (schatting 2025), 1.001.450 km², woestijnklimaat; "approximately 95% of the population lives within 20 km (12 mi) of the Nile River and its delta" | CIA World Factbook, Egypte ([factbook.json-mirror](https://github.com/factbook/factbook.json)), gelezen 22 dec 2026 |
| Texas 695.662 km² → Egypte = 1,44 × Texas | [Wikipedia: Texas](https://en.wikipedia.org/wiki/Texas) |
| De strook binnen 20 km van de Nijl, de middellijn van het Nassermeer en de twee deltatakken = **6,2% van Egypte** (62.508 van 1.005.044 km² op onze kaart; de Factbook zegt 1.001.450 km², 0,4% verschil). De delta tussen de takken is aan zee breder dan 40 km, dus dit is eerder een krappe meting. | Eigen meting: Natural Earth 10m-landen en -rivieren, gelijke-oppervlakteprojectie, `out/p3_egypt_nile_measure.json` |
| ~68% van het Nijlwater komt uit de Ethiopische hooglanden (Blauwe Nijl + Atbarah) → "about two thirds" | [Wikipedia: Nile](https://en.wikipedia.org/wiki/Nile) (Senay 2014) |
| Tanameer → Aswan: 1.422 km in vogelvlucht → "more than 1,400 km" | Eigen berekening (grootcirkel) |
| Cairo, Asyut, Luxor en Aswan liggen in de strook | Eigen meting (Natural Earth-plaatsen) |

### Wat ik zelf nagekeken heb

- **Contactbladen** (een beeld per 3 s): `out/p1_tap_to_pay_sheet.png`, `out/p2_toll_text_sheet.png`, `out/p3_egypt_nile_sheet.png`. Na de eerste versie gerepareerd:
  - P1: het pakketje dekte de bloknamen af en "code: OK" stond deels buiten beeld.
  - P3: de tekstkaartjes overlapten, Caïro en Gizeh stonden op elkaar, de Blauwe Nijl ontbrak, en het label "Ethiopian Highlands" botste met de ondertitels.
  - P2: de tekst "real toll sites end in the agency's own name" was te stellig; die is vervangen door "look it up yourself".
- **`technicalCheck` uit `src/lib/videoCheck.ts`** op alle drie: geen redenen, alles geslaagd (zie tabel).
- **Niet gedaan:**
  - Geen Whisper-controle van de uitspraak (Whisper staat niet in deze omgeving). Plaatsnamen als "Asyut" en "Mastercard" zijn dus niet automatisch op uitspraak nagekeken.
  - De tekstcheck van videoCheck (die het goedkope model gebruikt) heb ik niet gedraaid, want er is nog geen bibliotheeknotitie of caption.

---

## 5. Wat nu

1. **Jarne kijkt de 3 proefvideo's** en kiest één concept (of zegt "geen van drie", dan zoek ik verder zodra het Firecrawl-tegoed terug is).
2. Pas na zijn ja:
   - de kanaalnaam, banner en "About" aanpassen;
   - de oude Black Box-video's op privé zetten (afspraak: pas als het nieuwe format start);
   - 5 Shorts maken in het gekozen format;
   - één lange versie (8-15 min) voor kijkuren.
3. Niets wordt geüpload voordat hij gekozen heeft.

## Bronnen (algemeen)

- Deel 1 en 2: [youtube-groeiers-dec-2026.md](youtube-groeiers-dec-2026.md), [youtube-niches-dec-2026.md](youtube-niches-dec-2026.md) (YouTube-data 22 dec 2026, Primal Robin 12 dec 2026, RPM Fyre/@PhedEU 1 dec 2026, AIR Media-Tech).
- Map Conquered-cijfers: [vidIQ](https://vidiq.com/youtube-stats/channel/@mapconquered/) (zoekresultaat, niet zelf geopend).
- Stokfiguur-uitleg: [Taletok, "Top 15 Faceless YouTube Channels in 2026"](https://taletok.io/blog/best-faceless-youtube-channels/) (zoekresultaat, ~72 dagen oud).
- Wekelijkse AI-kanalenlijst: [Vuela](https://vuela.ai/ai-youtube-channels) (week van 17 dec 2026; pagina niet bereikbaar, alleen namen in het zoekresultaat, vooral religieuze en AI-verhalenkanalen, niet bruikbaar voor ons).
- YouTube-beleid "inauthentic content": [YouTube Help](https://support.google.com/youtube/answer/1311392?hl=en), [Tubefilter 13 jul 2026](https://www.tubefilter.com/2026/07/13/youtube-inauthentic-content-monetization-policy-update/).
