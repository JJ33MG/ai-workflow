# Onderzoek deel 2: welke soorten YouTube-kanalen ontploffen nu? En welk nieuw thema krijgt Black Box?

**Datum:** 22 december 2026 · **Voor:** Jarne · **Gemaakt door:** Claude (alleen onderzoek: niets gepost, niets verwijderd, niets gekocht)

**Vraag (Jarne, 22 dec):** "Echt concreet onderzoek doen welke soort YouTube-pagina's de laatste maand exploderen, en ons onderwerp daarop baseren." Een **heel ander thema** dan luchtvaart.

**Vervolg op:** [deel 1, de 14 kanalen](youtube-groeiers-dec-2026.md). Dat ging over losse kanalen. Dit gaat over **soorten** (niches): ik tel, ik vertel geen losse verhalen.

---

## In het kort

- **Nummer 1: simulaties ("I Simulated …").** Van de 20 meest bekeken "I simulated"-video's van de laatste maand komen er **14 van 7 kanalen die hooguit 2 maanden oud zijn**. Zes nieuwe kanalen haalden 10.000+ abonnees of een video van 500.000+ views. Geen andere niche kwam in de buurt.
- **Nummer 2: 3D-uitleg "How X actually works".** Eén nieuw kanaal (Exploded Works) ging naar **51.800 abonnees** in ~2 maanden, met **6 video's boven 650.000 views**. Maar de eerste kloon (MegaProcess3D) haalt meestal maar ~1.700 views.
- **Nummer 3: kaart-uitleg ("Why people live here").** Aiden Maps: **2 video's, 1 mln en 823.000 views**, 2.650 abonnees. Weinig nieuwe kanalen, dus nog open.
- **Nummer 4 en 5:** geanimeerde overlevingsverhalen (werkt, maar vol en klonen floppen) en diepzee-wetenschap (werkt, maar de winnaar is al 6 maanden oud).
- **Groot maar niet voor ons:** true crime met bodycam (tot 8,8 mln views), want dat vraagt echte politiebeelden.
- **Afgevallen:** "dark psychology", "day in the life medieval", "what really happened"-rampen, "ancient technology". Daar zijn veel nieuwe kanalen, maar de meeste halen **minder dan 1.000 views**.
- **Advies voor Black Box:** een **simulatiekanaal op de echte aarde**. Echte kaarten en hoogtedata (gratis), echte regels, en dan laten lopen. Dat combineert niche 1 en 3. Het is iets anders dan de bestaande simulatiekanalen (die doen verzonnen planeten, zombies en zeemonsters). Werknaam: **Terra Run**.

---

## 1. Hoe ik gemeten heb

| Stap | Wat | Datum |
|---|---|---|
| 1 | **16 YouTube-zoekopdrachten** (Firecrawl/Alexandria YouTube-koppeling), filter "deze maand", gesorteerd op views. Per niche de top 20 = **320 video's**. | 22 dec 2026 |
| 2 | Van **12 opvallende kanalen** alle uploads opgevraagd: abonnees, aantal video's, views per video, leeftijd van de oudste upload. Plus 14 kanalen uit deel 1. | 22 dec 2026 |
| 3 | Webonderzoek naar trend- en RPM-cijfers (zie bronnen per tabel). | 22 dec 2026 |

**Meetlat per niche:**

- **Nieuwe winnaars:** kanalen met een oudste zichtbare upload van hooguit ~90 dagen, die nu 10.000+ abonnees hebben **of** een video van 500.000+ views (deze maand).
- **Mediaan views** van hun recente uploads.
- **Drukte:** hoeveel gelijkaardige kanalen in de top 20, en hoe hun klonen het doen.
- **RPM** (geld per 1.000 views): uit bronnen, met datum.
- **Kunnen wij het?** Volledig automatisch, op hoog niveau, met onze gratis pijplijn (Python/ffmpeg, eigen tekeningen, simulaties, Kokoro-stem, open beelden, Claude-scripts). Geen gezicht, geen filmen, geen betaalde tools.
- **Risico "inauthentic content":** de YouTube-regel tegen sjabloonwerk (uitleg in deel 1, §2).

**Wat ik NIET kon (eerlijk):**

- Mijn Firecrawl-tegoed was op na 16 zoekopdrachten en 12 kanalen. Geplande extra zoekopdrachten (o.a. "I gave 100 people", "what happens to your body", "iceberg explained", geld-uitleg) zijn **niet** gedaan.
- YouTube, Playboard, Social Blade, Reddit en de meeste blogs zijn vanuit deze omgeving **niet bereikbaar** (netwerk geblokkeerd). Reddit-draadjes (r/NewTubers, r/PartneredYoutube, r/YouTubeAutomation) heb ik dus **niet** gelezen.
- **Startdatum = oudste zichtbare upload** ("2 maanden geleden"), geen exacte datum. Een kanaal kan oudere video's gewist of verborgen hebben.
- De zoekfunctie van YouTube toont wat YouTube kiest; het is een steekproef, geen volledige telling.

---

## 2. Alle niches op een rij

Top 20 per zoekopdracht, uploads van de laatste maand (zoekopdracht 22 dec 2026).

| Niche (zoekopdracht) | #1 video deze maand | Nieuwe winnaars | Drukte / klonen | Wij? | Oordeel |
|---|---|---|---|---|---|
| Simulaties ("I simulated") | Spoke 12,2 mln (Minecraft, telt niet); Sim Terminal 2,95 mln | **6** | 14/20 van jonge kanalen; zeemonster-subniche al 2× gekloond | **Ja, sterk** | **Top 1** |
| 3D "how it actually works" | Exploded Works 1,1 mln | **1** (sterk) | 1 kloon, die flopt meestal | Ja, maar 3D-niveau is hoog | **Top 2** |
| Kaart / geografie ("map explained why") | Aiden Maps 824.000 | **1–2** | Top 20 vooral Indiase examenles; weinig echte concurrenten | **Ja, sterk** | **Top 3** |
| Geanimeerde overleving ("survival story animated") | Seven 3,2 mln (Roblox); Headlamp Guy 1,77 mln | 1 (Kinmorrow, één hit) | Druk, klonen floppen (deel 1, §4) | Ja | Top 4 |
| Diepzee ("deep ocean creatures") | TerraGreen 11,7 mln (aquarium, gefilmd); BlackWater Labs 1,98 mln | 0 (BlackWater is ~6 mnd oud) | Matig | Deels (NOAA-beelden zijn publiek domein) | Top 5 |
| True crime ("true crime documentary") | Dr Insanity 8,8 mln | ? | Zeer druk | **Nee**: bodycambeelden nodig | Afgevallen |
| Ruimte ("space documentary universe") | SciCo 6,0 mln (gevestigd) | 0 duidelijk | "Voyager found something impossible"-clickbait | Deels | Afgevallen (clickbait, grote spelers) |
| Slaapgeschiedenis ("history for sleep") | Absolute History 980.000 | 0 duidelijk | Zeer druk (89% van de slaapkanalen is faceless, TubeMind) | Ja | Afgevallen (laag plafond nieuwe kanalen) |
| "What happens inside prison" | GTA 6-gaming 4,9 mln; Inside the Ranks 374.000 | 0 nieuw | Gaming domineert | Ja | Afgevallen |
| Mysteries ("unsolved mystery documentary") | Visual Venture 1,8 mln (gevestigd) | 0 | Grote spelers | Deels | Afgevallen |
| "Disaster what really happened" | PBS Terra 1,9 mln | 0 | **13 van 20 onder 10.000 views**, veel minikanalen | Ja | Afgevallen (verzadigd) |
| "Day in the life medieval" | Bernard 482.000 (gevestigd) | 0 | **15 van 20 onder 1.000 views** | Ja | Afgevallen (verzadigd) |
| "Ancient technology explained" | HISTORY 348.000 | 0 | Rest < 175.000, veel "AI analyzed …"-clickbait | Ja | Afgevallen |
| "Dark psychology explained" | J Wisdom 370.000 | 0 | Vooral Hindi, klein | Ja | Afgevallen (zwak + gevoelig) |
| "The economics of" | Harsha Bhogle 607.000 (cricket) | 0 Engelstalig | Vooral Hindi winkel-uitleg | Ja | Afgevallen |
| "What if history" | Futcrunch 13 mln (gefilmd) | 0 | Zit al bij ons What If-kanaal | — | Niet voor Black Box |

---

## 3. Top 5 met bewijs

"Oudste upload" = oudste video op het Videos-tabblad, zoals YouTube die toont. Alles nagekeken op **22 dec 2026** via de YouTube-koppeling, tenzij anders vermeld.

### 1. Simulaties: "I Simulated …"

**Wat:** een wereld met regels bouwen, op "run" drukken, vertellen wat er gebeurt. 15-57 minuten.

| Kanaal | Oudste upload | Abonnees | Video's | Beste video (laatste maand) | Mediaan recente uploads |
|---|---|---|---|---|---|
| [Sim Terminal](https://www.youtube.com/@simterminal) | 26 nov 2026 (deel 1) | 50.700 | 9 | 2,95 mln (zombie-apocalyps) | ~480.000 (4 in zoekresultaten: 2,95 mln / 907k / 480k / 311k) |
| [Sim Log](https://www.youtube.com/@SimLog_exe) | ~2 weken | 14.200 | 7 | 613.000 (planeet 6 mld jaar) | 136.000 (6 video's) |
| [The Long Run](https://www.youtube.com/@TheLongRunSim) | ~1 maand | 21.300 | 6 | 361.000 (100 mensen op een eiland) | 123.000 (6) |
| [Covalence](https://www.youtube.com/@Covalence-Tv) | ~2 maanden (sims sinds ~2 weken) | 13.000 | 13 | 791.000 ("3 AIs their own Earth") | 376.000 (6 sim-video's) |
| [Wildness Theory](https://www.youtube.com/@WildnessTheory) | ~2 weken | 4.550 | 10 | 518.000 (zeemonster) | 470.000 (4 zichtbaar) |
| [Unnatural History](https://www.youtube.com/@UnnaturalHistory-i3t) | 5 dagen | 1.320 | 3 | 544.000 (zeemonster) | 49.000 (3) |
| [Pressed Run](https://www.youtube.com/@PressedRun) | dec 2026 (deel 1) | 4.970 | 5 | 481.000 (cruiseschip) | — |
| [Earth404 Files](https://www.youtube.com/@Earth404Files) | ~1 maand | 4.700 | 10 | 415.000 (zombies, leger wint) | 47.000 (10) — **haalt de lat niet** |

- **Nieuwe winnaars: 6** (Sim Terminal, Sim Log, The Long Run, Covalence, Wildness Theory, Unnatural History).
- **Drukte:** groeit snel. 14 van de top-20 "I simulated"-video's komen van deze 7 jonge kanalen. Sub-niches zijn al bezet: planeten (Sim Terminal, Sim Log), zombies (Sim Terminal, Earth404), zeemonsters uit Subnautica (Wildness Theory, Unnatural History), "100 mensen" (The Long Run). **Echte aarde met echte data: nog niemand gevonden.**
- **RPM:** wetenschap $3,62 en sci-fi-verhalen $3,49 ([Fyre / @PhedEU](https://fyreinteractive.co/blog/faceless-youtube-niches-2026/), bijgewerkt 1 dec 2026). Educatie & wetenschap mediaan $10,22 ([AIR Media-Tech, 300 kanalen, mei 2025–mei 2026](https://air.io/en/air-data-findings/which-youtube-niche-makes-the-most-money-in-2026-ranked-by-real-rpm-and-cpm)). De bronnen verschillen een factor 3: **reken op $3-10, onzeker.**
- **Wij?** Ja, beter dan de meesten: wij kunnen een **echte** simulatie in Python draaien en elk getal op het scherm uit de run halen.
- **Inauthentic-risico:** middel. Gevaar = "zelfde stipjes, andere ramp". Tegengif: elke video andere regels, andere kaart, andere uitkomst.

### 2. 3D-uitleg: "How X Actually Works"

| Kanaal | Oudste upload | Abonnees | Video's | Beste video's | Mediaan |
|---|---|---|---|---|---|
| [Exploded Works](https://www.youtube.com/@explodedworks) | ~2 maanden | 51.800 | 26 | AI 1,1 mln · WiFi 962k · brandstof 904k · internet 862k · vliegtuig 803k · elektriciteit 672k | 238.000 (13 recentste) |
| [MegaProcess3D](https://www.youtube.com/@MegaProcess3D) | 11 dagen | 2.570 | 12 | Riool 359.000 | **1.700** (11) |

- **Nieuwe winnaars: 1**, maar wel het sterkste kanaal uit dit onderzoek (0 → 51.800 in ~2 maanden).
- **Drukte:** laag, maar de eerste kloon kopieert zelfs de titels ("How AI Actually Works") en haalt meestal maar ~1.000 views. **Kopiëren werkt niet.**
- **RPM:** educatie $10,22 mediaan (AIR, zie boven); onzeker.
- **Wij?** Deels. Mooie, juiste 3D-machines zijn veel werk per video (Blender is gratis, maar elk model is nieuw). Fouten worden door ingenieurs in de reacties afgestraft.
- **Inauthentic-risico:** laag (elke video ander onderwerp).

### 3. Kaart-uitleg: "Why people live here / makes no sense until you see the map"

| Kanaal | Oudste upload | Abonnees | Video's | Beste video's | Mediaan |
|---|---|---|---|---|---|
| [Aiden Maps](https://www.youtube.com/@AidenMaps) | ~1 maand | 2.650 | 2 | 1 mln (Long Island) · 823.000 (Central Valley) | 912.000 (2) |
| [cartogram](https://www.youtube.com/@cartogram-earth) | ≥2 maanden (66 video's, startdatum onzeker) | 10.900 | 66 | 691.000 (bergketens) · 321.000 (Indochina) | 56.000 (13 zichtbaar) |
| [GlobeRot](https://www.youtube.com/@GlobeRot) | niet nagekeken | — | — | 277.000 (How big is Russia) | — |

- **Nieuwe winnaars: 1 zeker** (Aiden Maps), cartogram mogelijk.
- **Drukte:** laag voor nieuwe Engelstalige kanalen (top 20 is vooral Indiase examenles). Grote oude spelers bestaan wel (RealLifeLore e.a.).
- **RPM:** educatie, zie boven.
- **Wij?** **Ja, sterk.** Kaarten uit gratis data (Natural Earth = publiek domein; NOAA ETOPO-hoogtes = publiek domein), eigen stijl, Claude-script.
- **Inauthentic-risico:** laag, als elke plek een eigen verhaal heeft.

### 4. Geanimeerde overlevingsverhalen ("you"-vorm)

| Kanaal | Oudste upload | Abonnees | Beste video (laatste maand) |
|---|---|---|---|
| [Headlamp Guy](https://www.youtube.com/@guyheadlamp) | onbekend (deel 1) | 54.900 | 1,77 mln · 1,11 mln |
| [What If Survival](https://www.youtube.com/@wwhatifsurvival) | onbekend | 21.400 | 1,6 mln |
| [Kinmorrow](https://www.youtube.com/@Kinmorrow-s8h) | ~8 dagen | 271 | 544.000 — andere 4 video's 123 tot 1.700 views |

- **Nieuwe winnaars: 1** (Kinmorrow, één toevalstreffer; mediaan ~500 views).
- **Drukte:** hoog; klonen halen 1.000-1.500 views (deel 1, §4). Botst met ons What If-kanaal.
- **Wij?** Ja, maar veel personage-animatie. **Risico:** "templated storylines" (X dagen in Y).

### 5. Diepzee- en oceaanwetenschap

| Kanaal | Oudste upload | Abonnees | Video's | Beste video's |
|---|---|---|---|---|
| [BlackWater Labs](https://www.youtube.com/@BlackWater_Labs) | ~6 maanden | 66.400 | 11 | 8,1 mln (2 mnd) · 4,6 mln · 1,9 mln (2 weken) |
| [Pelago](https://www.youtube.com/@PeIago) | niet nagekeken | — | — | 923.000 ("Real Sea Monsters Caught on Camera") |

- **Nieuwe winnaars (90 dagen): 0.** BlackWater is ouder, maar groeit nog: 1,9 mln deze maand met maar 11 video's.
- **Wij?** Deels: NOAA Ocean Exploration-beelden zijn publiek domein, maar het aanbod is beperkt en iedereen gebruikt dezelfde clips.
- **Risico:** "slideshow" met andermans beelden.

---

## 4. Advies: één nieuw thema voor Black Box

### Simulaties op de echte aarde

**Idee in één zin:** wij bouwen de **echte aarde** na in code (echte hoogtes, rivieren, kusten, klimaat), zetten er mensen, dieren of water op met eerlijke regels, drukken op "run" en laten zien wat er gebeurt.

**Waarom dit thema:**

1. **Bewezen vraag:** simulaties = de niche met de meeste nieuwe winnaars (6), kaart-uitleg = 1-2 hits van bijna 1 mln met een kanaal van 2 video's (§3).
2. **Eigen plek:** de bestaande simulatiekanalen doen verzonnen planeten, zombies en zeemonsters. Op de echte kaart vond ik niemand (zoekopdracht 22 dec). Dat maakt het **geen kopie**.
3. **Past bij onze pijplijn:** alles is code + gratis data. Geen filmen, geen gezicht, geen betaalde tools.
4. **Sterk tegen de "inauthentic"-regel:** elke run is echt uitgerekend, met andere regels en een andere kaart. Het runlog en de bronnen gaan in de beschrijving.
5. **Niet luchtvaart** en geen overlap met What If (geen "wat als jij …", maar "wat gebeurt er als ik de regels laat lopen").

**Naam-ideeën (handle nog te checken):**

1. **Terra Run** — "Real Earth. Real rules. Press play."
2. **Seed Earth** — "Same planet, new seed, new history."
3. **Ground Truth Sims** — "Every number on screen comes from the run."

**Positionering:** "I rebuild the real Earth in code and let it run." Rustig, eerlijk, nieuwsgierig. Elke video eindigt met "één regel veranderd, opnieuw gedraaid".

**10 eerste titels met hook** (hook = eerste 1-3 seconden; de getallen zijn voorbeelden, de echte komen uit de run):

| # | Titel | Hook (eerste zin) |
|---|---|---|
| 1 | I Simulated 1,000 People Landing in an Empty North America | "Nobody has ever lived here. I dropped 1,000 people on the east coast and pressed play." |
| 2 | I Simulated Every Drop of Rain on Europe for 10,000 Years | "I deleted every river in Europe. In 40 simulated years, the Rhine came back exactly where it is." |
| 3 | I Simulated the Sea Rising 100 Meters on the Real Earth | "At plus 12 meters, the first capital city goes under. Guess which one." |
| 4 | I Released 20 Wolves Into the Real Yellowstone and Ran It for 200 Years | "The wolves didn't change the deer first. They changed the rivers." |
| 5 | I Simulated Settling Australia 1,000 Times | "In 1,000 runs, the first big city lands in the same spot 742 times. It's not Sydney." |
| 6 | I Simulated a Plague on the Real Medieval Trade Routes | "One sick sailor in Messina. 19 simulated months later, it reaches Iceland." |
| 7 | I Simulated the Next Ice Age on Today's Map | "At minus 6 degrees, Canada is gone. At minus 8, so is Berlin." |
| 8 | I Let 10,000 Ants Design America's Highways | "No engineers. Just ants and the real mountains. Their map is 84% the same as the real one." |
| 9 | I Simulated 24 Rabbits Released in Australia | "24 rabbits. In the real world it took 50 years to reach 10 billion. In mine, 38." |
| 10 | I Simulated 100 Tribes Competing for the Real Nile | "Every run, the winner holds the same 60 kilometers of river." |

(Alles wat als echt feit gebracht wordt, wordt vóór de opname gecheckt. Titels zonder "realistisch" waar het geen voorspelling is, en in beeld altijd "simulation, not a prediction".)

**Format:**

- **Lang:** 18-30 minuten (55/100 verdubbelende jonge kanalen zitten op 15+ min, Primal Robin 12 dec 2026, zie deel 1).
- **Ritme:** start met **2 per week** (Sim Terminal: 9 video's in 26 dagen). Nooit 4 weken stil.
- **Shorts:** 2-3 per lange video (het spannendste moment, verticaal herrenderd), met link naar de lange video.
- **Beeld:** bovenaanzicht van de echte kaart in onze eigen stijl, stipjes/figuurtjes per agent, live tellers en grafieken, een "run-klok". Kokoro-stem als verteller.

**Wat een pilot nodig heeft (bouwen, geen kosten):**

1. **Kaartlaag:** Natural Earth (kusten, rivieren, steden; publiek domein) + NOAA ETOPO-hoogtedata (publiek domein) → raster per regio.
2. **Simulatiemotor:** agents op dat raster (bewegen, eten, groeien, sterven, handelen), geseed en herhaalbaar, met een **eventlog**.
3. **Renderer:** numpy/Pillow-frames → ffmpeg, 1920×1080, 30 fps. Camera die inzoomt op events.
4. **Script uit het log:** Claude schrijft het verhaal uit de echte events (5 hooks schrijven, de sterkste kiezen, regel "Hook first").
5. **Check:** bestaande `src/lib/videoCheck.ts` (geluid, lengte, tekst) + Claude bekijkt de video zelf.
6. **Pilot = titel 1 of 4**, naar Jarne als pilot (regel: nieuw format eerst pilot).

**Schatting werk:** motor + kaartlaag 3-5 werkdagen agentwerk, daarna ~1 dag per video (incl. renderen). Schatting, onzeker.

**Risico's:**

- **Sjabloon-gevoel** → demonetisatie. Tegengif: elke video andere regels én andere kaart; nooit twee keer dezelfde opbouw.
- **"Realistische nep-ramp"** (YouTube noemt dat "off-putting") → altijd duidelijk "simulatie", geen nepnieuws-stijl.
- **De golf kan zakken.** De simulatiekanalen zijn 5 dagen tot 2 maanden oud. Van de 100 grootste jonge verdubbelaars zaten er een week later maar 40 nog in de lift (Primal Robin, 12 dec 2026).
- **Klonen komen** (zeemonster-subniche werd in 2 weken gekloond). Ons voordeel: echte data + echte simulatie is moeilijk na te maken.
- **Saaie run.** Meerdere seeds draaien, eerlijk de interessantste tonen en zeggen hoe de rest afliep.
- **Rendertijd** bij 20-30 min video kan uren zijn.
- **Oud kanaal:** Black Box heeft 2 abonnees, dus weinig te verliezen. Oude video's op **privé** zodra het nieuwe format start (afspraak in CLAUDE.md, 22 dec), naam, banner en "About" aanpassen.
- **Geld pas na het Partner Programma** (1.000 abonnees + 4.000 kijkuren, of 10 mln Shorts-views in 90 dagen (vanaf 1 feb 2027 voor nieuwe kanalen het dubbele: 8.000 kijkuren of 20 miljoen Shorts-views in 90 dagen); [YouTube Help](https://support.google.com/youtube/answer/72851)).

**Plan B** als de pilot niet overtuigt: kaart-uitleg zonder simulatie (niche 3), met dezelfde kaartlaag. Daarom is de kaartlaag het eerste wat we bouwen: hij is voor beide plannen nodig.

---

## 5. Bronnen

- YouTube-zoekopdrachten en kanaaldata: Firecrawl/Alexandria `youtube-com` (search_videos met upload_date=month, sort=view_count; channel_videos), 22 dec 2026.
- Deel 1: [youtube-groeiers-dec-2026.md](youtube-groeiers-dec-2026.md) (Primal Robin 12 dec 2026, Domain Dollar 21 okt 2026, YouTube-beleid).
- RPM: [Fyre Interactive / @PhedEU](https://fyreinteractive.co/blog/faceless-youtube-niches-2026/) (1 dec 2026); [AIR Media-Tech](https://air.io/en/air-data-findings/which-youtube-niche-makes-the-most-money-in-2026-ranked-by-real-rpm-and-cpm) (mei 2025–mei 2026, 300 kanalen).
- Drukte slaapkanalen: TubeMind-index via [tubemind.io](https://tubemind.io/blog/youtube-automation) (zoekresultaat, niet zelf gelezen).
- Trendartikelen (zoekresultaten, niet zelf gelezen, verkopers met belang): [Glock Media, nov 2026](https://www.glockmedia.com/Glock-Media-Blog/faceless-youtube-niches-breaking-out-november-2026) (documentaire-format in 16 van 40 doorbrekende faceless kanalen, true crime sterkst); [Branzly](https://www.branzly.com/youtube-insights/fastest-growing-faceless-youtube-channels) (1 nov 2026).
- YouTube Partner-voorwaarden: [YouTube Help](https://support.google.com/youtube/answer/72851).
