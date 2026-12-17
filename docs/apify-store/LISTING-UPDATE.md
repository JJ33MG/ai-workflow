# Top Sights: de Store-pagina bijwerken (voor Jarne, 17 dec 2026)

Waarom: zie `GET-USERS.md`. Kort: Top Sights staat **niet** in de gewone zoekfunctie van de Apify Store (en dus ook
niet bij AI-agents), waarschijnlijk omdat de identiteitscontrole (KYC) nog niet gedaan is. Daarna helpen titel, SEO,
README, logo en kortingsniveaus.

Wat Claude al gedaan heeft (in de code, nog niet op Apify):

- **README** herschreven volgens Apify's eigen structuur (± 2.400 woorden): wat het is, stappen, "How much does it
  cost?" met voorbeelden aan $2 per 1.000, voorbeeldoutput, AI-agents (MCP), API-voorbeelden, vergelijking met Google
  Places / Tripadvisor / OpenTripMap, "Is it legal?", FAQ.
- **Voorbeeldinvoer** (prefill) verkleind naar **1 stad (Lisbon) en 10 bezienswaardigheden**: Apify's dagelijkse test
  draait die invoer en moet binnen 5 minuten resultaten hebben.
- **actor.json**: nieuwe titel en beschrijving (hieronder), geheugen 256 MB standaard (min 256, max 1024).
- **De Brain** controleert elke ochtend om 07:43 of onze Actors in de zoekfunctie staan (Datawinkel-pagina, blok
  "Vindbaarheid in de Store-zoekfunctie", en één regel in het overzicht als het verandert).

Niets hiervan is al op Apify gezet: dat doe jij met de stappen hieronder. Alle stappen komen uit Apify's eigen
documentatie (apify-docs, 17 dec 2026): Publishing-tab, Display information, Monetization, Payouts.

---

## Stap 1. Identiteit verifiëren (KYC), 10 min — het belangrijkste

1. Open https://console.apify.com en log in.
2. Links: **Development** > **Insights** > tab **Payouts** > **Verify identity**.
3. Volg de stappen (foto van identiteitskaart of rijbewijs).
4. Controle (geen login nodig, kan een paar uur tot een dag duren na goedkeuring):
   https://api.apify.com/v2/store?search=sights moet `waypoint-data` / `top-sights-ranked` bevatten.
   De Brain ziet het ook vanzelf: de Datawinkel-pagina toont dan "Zichtbaar, plaats N voor 'sights'".

## Stap 2. Nieuwe code opladen (`apify push`), 5 min

1. Download de nieuwe zip: Brain-dashboard > **Datawinkel** > **⬇ Zip (code)** bij Top Sights, of rechtstreeks
   https://ai-workflow-production-4c95.up.railway.app/apify/top-sights-ranked.zip (na de deploy van deze wijziging).
2. Pak de zip uit (rechtsklik > **Alles uitpakken**). Je krijgt een map `top-sights-ranked`.
3. Open PowerShell (Windows) of Terminal (Mac). Typ `cd` + spatie, sleep de map in het venster, Enter.
4. Typ precies:

   ```
   apify push
   ```

   Wacht op "Build finished" / succeeded. (Ben je op deze computer nog niet ingelogd: eerst `apify login`, zie
   `STEPS-JARNE.md` stap 2.) De versie blijft 0.1; de build met tag `latest` krijgt de nieuwe README en voorbeeldinvoer.
5. Controle: https://apify.com/waypoint-data/top-sights-ranked toont de nieuwe tekst (begint met "What is Tourist
   Attractions API?").

## Stap 3. Titel, beschrijving, SEO en logo, 5 min

1. https://console.apify.com/actors > **Development** > **My Actors** > klik **top-sights-ranked** > tab **Publishing**.
2. Open **Display information** en vul in (kopieer exact):

   - **Title** (42 tekens):
     ```
     Tourist Attractions API: Top Sights Ranked
     ```
   - **Description** (278 tekens, max 300):
     ```
     Top tourist attractions and things to do in any city as clean JSON, ranked by real popularity (60-day Wikipedia pageviews). Type, heritage status, coordinates, distance, image and summary. Any place, any Wikipedia language. No API key. Works as a tool for AI agents (Apify MCP).
     ```
   - **SEO title / SEO name** (50 tekens):
     ```
     Tourist Attractions API - Things to Do in Any City
     ```
   - **SEO description** (149 tekens, Apify raadt 145-155 aan):
     ```
     Get the top tourist attractions and things to do in any city as JSON, ranked by real popularity. Images, types, coordinates. No API key. Try it free.
     ```
     ("Try it free" mag: het gratis plan heeft $5 per maand, genoeg voor tot ± 2.500 bezienswaardigheden.)
   - **Logo**: laad `top-sights-ranked-logo.png` op (dashboard > Datawinkel > **⬇ Logo voor de Store**, of
     https://ai-workflow-production-4c95.up.railway.app/apify/top-sights-ranked-logo.png).
3. **Verander de URL / technische naam niet** (`top-sights-ranked`): dan breken bestaande links.
4. **Save**.

## Stap 4. Kortingsniveaus (tiered pricing), 5 min

Apify noemt kortingen per niveau in de kwaliteitsscore ("pricing transparency"); alle vijf de leiders in onze niche
hebben ze. Prijs per **resultaat** (event `apify-default-dataset-item`):

| Niveau | Per 1.000 bezienswaardigheden | In het veld (per resultaat) |
|---|---|---|
| FREE | $2.00 | `0.002` |
| BRONZE | $1.80 | `0.0018` |
| SILVER | $1.60 | `0.0016` |
| GOLD | $1.40 | `0.0014` |

1. Tab **Publishing** > **Monetization** > **Set up monetization** (of het potloodje / "Change" als er al iets staat).
2. Stap **Pricing**: kies **Store pricing discounts** (in plaats van één prijs voor iedereen).
3. Stap **Primary event**: laat **apify-default-dataset-item** staan.
4. Stap **Default events**: vul per niveau de prijzen uit de tabel in. Laat **apify-actor-start** op $0.00005 staan.
5. Stap **Additional events**: niets.
6. Stap **Summary**: controleer, laat bij **Advanced options** de rekenkosten bij ons. **Finish monetization setup**.

Prijzen verlagen gaat meteen in (geen 14 dagen wachten); omdat FREE gelijk blijft, verhoogt er niets. Zie je
PLATINUM/DIAMOND: die zijn alleen voor enterprise-klanten; zet ze gelijk aan GOLD.

## Stap 5. Standaardgeheugen op 256 MB, 2 min

De openbare API zegt nu `defaultRunOptions.memoryMbytes: 4096` (4 GB), terwijl de code 256 MB vraagt. Bij 4 GB betaalt
elke gebruiker 4 startevents in plaats van 1 en kost elke run ons meer rekentijd.

1. Open de Actor > tab **Settings**, zoek de standaard-run-opties (**Memory**) en zet ze op **256 MB**. **Save**.
2. Controle: https://api.apify.com/v2/acts/waypoint-data~top-sights-ranked moet bij `defaultRunOptions`
   `"memoryMbytes": 256` tonen.

(Vind je het veld niet op die tab: zeg het me, dan zoek ik het exacte scherm op in plaats van te gokken.)

## Klaar? Dan zie je dit

- Dag na stap 1: Datawinkel-pagina toont 🟢 "Zichtbaar, plaats N voor 'sights'", en het ochtendoverzicht heeft één
  regel "Datawinkel top-sights-ranked: Zichtbaar ...".
- Console > **Insights** > **Actor quality** toont de kwaliteitsscore; die zou na README, logo en kortingen moeten
  stijgen.
