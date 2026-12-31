# Jarvis: hoe maken we hem het best? (onderzoek, 31 december 2026)

**Advies:** geef ons eigen CEO-gesprek een stem met **ElevenLabs Speech Engine**. ElevenLabs luistert, spreekt en regelt de beurten. Claude denkt, op onze server, met onze cijfers en regels. Kosten: ongeveer **$36 per maand** bij 15 minuten per dag, plus Claude. Dat is meer dan €20, dus Jarne moet ja zeggen. Eerst de stemtest, dan pas bouwen.

Prijzen zijn in dollar, zonder btw. *(eigen cijfer)* = alleen de verkoper zegt het.

## Vergelijking

450 minuten per maand. Claude komt er bij A en B bovenop.

| | A. Zelf gebouwde ketting | B. ElevenLabs met onze Claude | C. Spraak-naar-spraakmodel | D. Gratis in de browser |
|---|---|---|---|---|
| Nederlands/Vlaams | Zelfde herkenning en stemmen als B, of Deepgram met apart Vlaams | Goed Nederlands; Vlaamse stemmen; Vlaams verstaan niet bewezen | Gemini noemt Nederlands. Bij OpenAI en xAI-spraak vond ik het niet in de lijst | Wisselend; geen eigen woorden |
| Eerste geluid | Hangt van onze bouw af | Stem ±0,1 s *(eigen cijfer)*, plus beurt en Claude. Totaal: meten | Snelst, vaak onder 1 s *(eigen cijfers)* | Niet gemeten |
| Onderbreken | Zelf bouwen | Zit erin | Zit erin | Op iPhone niet betrouwbaar |
| Eigen woorden | Ja | Ja (`keywords`) | xAI wel; bij OpenAI niet gevonden | Nee |
| Onze cijfers en regels | Volledig in onze code | Volledig in onze code | Het model praat zelf; meer kans op een verzonnen cijfer | In onze code |
| iPhone | Echo en geluid zelf oplossen | Kant-en-klare verbinding; bekende fouten, zie onder | Zelfde geluidsproblemen | Valt af |
| Privacy | Per leverancier | Bewaren staat standaard aan; uitzetten | Gemini gratis: inhoud mag gebruikt worden om te verbeteren | Spraak gaat naar de browsermaker |
| Per minuut | ±$0,02 | $0,08 | Gemini ±$0,02, OpenAI $0,05 + model, xAI $0,08 | $0 |
| Per maand | ±$10 | ±$36 | ±$5-10 / $23 + model / $36 | $0 |
| Gaat vaakst stuk | Beurten, echo | iPhone-geluid, te trage server | Cijfers, taal | Microfoon wordt doof |
| Moeilijkheid | Hoog | Middel | Middel | Laag, maar slecht |

Prijsbronnen: [ElevenLabs](https://elevenlabs.io/pricing/api), [xAI](https://docs.x.ai/developers/models), [OpenAI](https://developers.openai.com/api/docs/pricing), [Gemini](https://ai.google.dev/gemini-api/docs/pricing), [Deepgram](https://deepgram.com/pricing).

Rekensom A: 7,5 uur herkennen × $0,27 = $2, plus ongeveer 180 minuten spreken × $0,04 = $7.

## Waarom B

- **Gemaakt voor ons geval.** [Speech Engine](https://elevenlabs.io/docs/overview/capabilities/speech-engine) geeft onze server de uitgeschreven tekst en leest ons antwoord voor. Het hangt aan een [bestaande Node-server](https://elevenlabs.io/docs/eleven-api/resources/libraries/speech-engine/javascript-sdk-reference) en neemt de tekststroom van Claude rechtstreeks aan.
- **Onze namen kunnen mee.** De [instellingen](https://elevenlabs.io/docs/api-reference/speech-engine/create.md) hebben een lijst `keywords`: PlotFlight, RoamGem, Claude, CrazyGames.
- **Waarheid blijft bij ons.** Bij C praat het model zelf; bij B zegt de stem alleen wat onze code doorgeeft.
- **A is de goedkope uitwijk.** Zelfde herkenning en stemmen, ±$26 per maand minder, maar beurten, onderbreken en iPhone-geluid worden ons werk.

## Hoe goed is het Nederlands?

- Een [onafhankelijke test van december](https://techsy.io/nl/blog/speech-to-text-api) gaf ElevenLabs Scribe v2 4,5% foute woorden in het Nederlands. De beste had 3,2%, Deepgram Nova-3 13,0%. Het waren maar 12 voorgelezen zinnen per taal, geen Vlaams.
- Speech Engine gebruikt het nieuwere Scribe v3 Live. ElevenLabs zegt zelf: [22% minder fouten in het Nederlands](https://elevenlabs.io/docs/eleven-agents/customization/asr-models) dan zijn vorige live-versie. Een [onafhankelijke, Engelse test](https://www.coval.ai/blog/scribe-v3-live-benchmark/) zette het vierde van 30.
- **Vlaams is moeilijker.** Een ouder systeem (Whisper) maakte in telefoongesprekken [36,9% fouten in het Vlaams tegen 25,1% in het Nederlands](https://quasa.io/nl/media/whisper-voor-nederlands-en-vlaams-spreekstijl-vergroot-de-foutmarge-sterk). Ook [TU Delft](https://repository.tudelft.nl/record/uuid:5051d4fd-36d8-4362-9f56-ef6588cd11ba) zag dat zulke systemen slechter werken op Vlaams.
- Ik vond **geen enkele** Vlaamse test van de huidige systemen. Deepgram heeft wel een [aparte Vlaamse instelling](https://deepgram.com/product/speech-to-text/flemish); die testen we mee.
- Er zijn [Vlaamse stemmen](https://json2video.com/ai-voices/elevenlabs/languages/dutch/) in de ElevenLabs-bibliotheek, zoals "Petra Vlaams" en "Jeroen Vlaams". Of ze natuurlijk klinken, moet Jarne horen.

## iPhone

- De ingebouwde spraakherkenning kan [doof worden nadat er geluid speelde](https://bugs.webkit.org/show_bug.cgi?id=321436), ook in een app op het beginscherm. Die fout staat nog open. Daarom valt D af. "Inspreken" gebruikt dezelfde techniek en kan er dus ook last van hebben.
- ElevenLabs had een [iPhone-fout in zijn React-pakket](https://github.com/elevenlabs/packages/issues/663), gesloten in mei 2026. Wij gebruiken geen React en nemen het gewone pakket. Daar werd ook gemeld dat de eerste gesproken zin onhoorbaar kon zijn.
- Anderen melden dat de assistent op iPhone [zichzelf hoort](https://community.livekit.io/t/ios-aec-persistent-issue-stuck-between-a-rock-and-a-hard-place/1785). Dus: geen gesproken begroeting, en een knop "houd ingedrukt om te praten" als reserve.

## Wat maakt praten prettig?

- **Snel.** Mensen antwoorden elkaar gemiddeld na [ongeveer 0,2 seconde](https://pmc.ncbi.nlm.nih.gov/articles/PMC2705608/). Ons doel is 1,5 seconde.
- **Wachten op een denkpauze.** Bij onderbreken moeten [het geluid én het denkwerk stoppen](https://picovoice.ai/guide/voice-agents/voice-ux-latency-turn-taking/); een oud antwoord dat toch nog komt, is een bekende fout.
- **Eerlijk.** "Ik kijk het na" mag alleen als dat echt gebeurt.
- **Kort.** Eén tot drie zinnen; lijsten en cijfers op kaartjes.
- **[Bevestigen bij wat gevolgen heeft](https://www.oreilly.com/content/basic-principles-for-designing-voice-user-interfaces/)**, niet bij elke vraag.

## Zo zit het in elkaar

1. Nieuwe pagina "Jarvis" in het dashboard: bol, kaartjes, meelopende tekst, stopknop.
2. De server geeft alleen een ingelogde Jarne een tijdelijke toegangscode. De sleutel blijft op de server.
3. ElevenLabs stuurt de tekst naar onze server. Die gebruikt `talk()` en `gatherContext()` uit `src/ceoTalk.ts`, met een korte spreekvorm. Het planblok wordt nooit voorgelezen.
4. **Cijfers** komen uit de opgehaalde data. Hetzelfde getal gaat naar stem en kaartje, met "bijgewerkt om". Geen getal gevonden? Dan zegt hij dat.
5. **Ideeën** gaan naar `saveThought`, **"wat zeiden we over…"** naar `askBrein`.
6. **Opdrachten** worden een plankaart. Pas na "ja" of een tik gaat ze via `dispatchTask` naar de agent. Kopen, beleggen, stoppen en plaatsen krijgen geen knop.

Zelf te bouwen:

- **Echt afbreken.** Ik vond in `src/ceoTalk.ts` en `src/lib/claude.ts` geen afbreeksignaal, en een tweede vraag wordt nu geweigerd zolang het antwoord loopt.
- **Dubbel werk voorkomen.** ElevenLabs probeert opnieuw als onze server na 4 seconden (instelbaar tot 15) zwijgt. Dezelfde vraag mag dan niets twee keer starten.
- **Kosten meetellen.** Spraakminuten zitten nog niet in het dagbudget.
- **Privacy.** Opname uit, bewaartijd zo kort mogelijk ([standaard onbeperkt](https://elevenlabs.io/docs/eleven-agents/customization/privacy/retention)), daglimiet aan, en sluiten bij stilte.

## Eerste versie

Haalbaar binnen enkele dagen: praten, onderbreken, vijf soorten kaartjes (cijfers, to-do, drempel, plan, idee), gedachten opslaan en een plan uitdelen na "ja". Nog niet: een wekwoord of praten met het scherm uit. Volgens de werklijst komt dit na de drempels op de focussites.

## De test vooraf

**Verstaan.** Jarne spreekt 20 gewone zinnen in, op iPhone en pc, één keer stil en één keer met lawaai. Voorbeelden:

- "Hoeveel echte bezoekers had RoamGem gisteren?"
- "Zet op de lijst dat PlotFlight een nieuwe film nodig heeft."
- "Vraag Claude eens waarom CrazyGames nog niks heeft laten weten."
- "Wat is de grootste drempel bij Crash Explainer?"

Dezelfde opnames gaan door Inspreken (live meegelezen), Scribe v3 Live met en zonder woordenlijst, Deepgram Vlaams en xAI.

**Stem.** Jarne kiest blind uit vier Vlaamse stemmen.

**Gesprek.** Pas daarna een kaal proefgesprek van 20 vragen.

| Meting | Geslaagd bij |
|---|---|
| Namen juist | minstens 95% |
| Foute woorden | hoogstens 5% stil, 10% met lawaai |
| Einde zin tot eerste geluid | helft binnen 1,5 s, 95% binnen 3 s |
| Onderbreken | 10 van 10 stopt |
| Verzonnen cijfers | 0 |
| Stem | Jarne geeft minstens 8 op 10 |

Deze grenzen zijn ons voorstel. Testkosten: naar schatting onder €5. Verstaat alleen Deepgram hem goed, dan kiezen we A. Zakt alles, dan bouwen we niet.

## Kosten per maand

| Post | Bedrag |
|---|---|
| ElevenLabs, 450 minuten | ±$36 |
| Claude (Sonnet, ±1.350 korte beurten) | ±$5-15, **schatting** |
| **Samen** | **±$41-51** |

Het Claude-deel valt binnen het bestaande dagbudget.

## Wat Jarne zelf moet doen

1. Ja of nee zeggen op ongeveer $36 per maand voor de stem.
2. Nakijken welk abonnement er loopt op [elevenlabs.io](https://elevenlabs.io) en of de sleutel ook in Railway staat. In de TypeScript-code van de Brain vond ik nog geen gebruik van ElevenLabs.
3. Twintig zinnen inspreken en een stem kiezen.
4. Voor de vergelijking met Deepgram: een account met [$200 gratis tegoed](https://deepgram.com/pricing). Claude levert dan de stappen.

## Waarvoor hij hem het meest zou gebruiken

Afgeleid uit code en regels:

1. "Wat is er vandaag belangrijk?"
2. Echte bezoekers, advertenties en verkopen van RoamGem.
3. De grootste drempel voor de eerste euro.
4. Zijn to-do, het belangrijkste eerst.
5. Een idee dicteren onderweg.
6. Overleggen met de CEO en het plan uitdelen.
7. Wat op zijn goedkeuring wacht, en nieuwe klanten of antwoorden.
8. "Wat beslisten we over…?", met datum en bron.

## Niet bevestigd

- Hoe goed deze systemen **Vlaams** verstaan, en hoe natuurlijk de Vlaamse stemmen klinken.
- De totale antwoordtijd met onze Claude.
- De $0,08 per minuut staat alleen bij ElevenLabs zelf. Of `keywords` daar extra kost, vond ik niet.
- Of Speech Engine het nieuwste Scribe v3.5 Live kan gebruiken; het staat niet in de lijst met keuzes.
- Hoe het gesprek zich gedraagt in een app op het iPhone-beginscherm.
