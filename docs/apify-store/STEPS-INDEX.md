# Eigen kaartindex voor "Places Along a Route": jouw stappen

Waarom: de openbare OpenStreetMap-servers (Overpass) weigerden of faalden bij de eerste echte run (München-Verona:
km 0-60 en 91-330 leeg). Nu bouwt GitHub elke zondag zelf een index van alle tankstations, laadpalen, rustplaatsen,
toiletten, campings enz. van Europa, en zet die als kleine kaarttegels in Cloudflare R2. De Actor haalt alleen de
tegels langs de route: sneller (seconden), volledig, en goedkoper per run.

Kosten: **€0 per maand** (GitHub gratis voor een publieke repo; R2 gratis tot 10 GB opslag, 1 miljoen schrijf- en
10 miljoen leesacties per maand; wij gebruiken < 1 GB).

Je hebt al een GitHub- en Cloudflare-account: er komt **geen nieuw account** bij. De repo
**github.com/JJ33MG/osm-poi-index** zet Claude klaar (publiek: dat moet, de licentie van OpenStreetMap vraagt dat
we tonen hoe de index gemaakt wordt).

Samen ongeveer **30 minuten werk**, plus wachten op de eerste bouw (1 tot 3 uur, je hoeft er niet bij te blijven).

Gecontroleerd op 15 dec 2026 in de officiële documentatie (de bronbestanden van developers.cloudflare.com,
docs.github.com en docs.apify.com). Knopnamen staan in het Engels, zoals op de sites zelf. De Cloudflare-schermen zelf
kon ik niet openen; zie "Wat ik niet zeker weet" onderaan.

**Plak nooit sleutels in de chat.** Ze gaan alleen in GitHub (stap 4) en nergens anders.

Onderweg noteer je 4 dingen (bv. in Kladblok, en daarna weggooien):
**Account ID**, **Access Key ID**, **Secret Access Key**, **publieke URL** (r2.dev).

---

## Stap 0. De lege GitHub-repo maken (1 min)

Claude mag vanuit zijn sessie geen nieuwe repo's aanmaken; dat doe jij, daarna zet Claude de code erin.

1. Open https://github.com/new
2. **Repository name**: `osm-poi-index`
3. Kies **Public** (verplicht: de OpenStreetMap-licentie vraagt dat de bouwmethode openbaar is, en GitHub Actions is
   dan gratis zonder limiet).
4. Vink **niets** aan (geen README, geen .gitignore, geen licentie): de repo moet leeg zijn.
5. **Create repository**. Zeg het tegen Claude; die zet de code erin.

## Stap 1. R2 aanzetten in Cloudflare (5 min)

1. Open https://dash.cloudflare.com/?to=/:account/r2/overview
   (of: dash.cloudflare.com > menu links **Storage & databases** > **R2** > **Overview**).
2. Zie je een knop om R2 te kopen/activeren, doorloop dan die **checkout**. Het R2-abonnement zelf kost niets; je
   betaalt alleen boven het gratis deel, en daar komen we niet in de buurt.
   - Vraagt Cloudflare een **betaalmethode** (kaart of PayPal), vul die in: dat is hun standaard bij R2, ook voor
     gratis gebruik. Er wordt niets afgeschreven zolang we onder het gratis deel blijven.
3. Je komt op de R2-overzichtspagina. Rechts (of onderaan) staat **Account Details** met je **Account ID**.
   Kopieer het **Account ID** naar je notitie.

## Stap 2. Bucket maken (2 min)

1. Op dezelfde pagina: **Create bucket**.
2. **Bucket name**: `osm-poi-index`
3. **Location**: laat **Automatic** staan. Kies **geen** "jurisdiction" (EU): dat geeft een ander adres en dan
   werkt de bouw niet.
4. **Default storage class**: **Standard** (belangrijk: het gratis deel geldt alleen voor Standard, niet voor
   Infrequent Access).
5. **Create bucket**.

## Stap 3. Bucket leesbaar maken voor iedereen (2 min)

We kiezen de **r2.dev-URL**: één schakelaar, geen eigen domein nodig. Cloudflare beperkt die URL bij veel verkeer en
noemt hem "voor ontwikkeling"; voor ons aantal runs is dat ruim genoeg. Groeit de Actor sterk, dan zetten we er later
een eigen domein op (dan verandert alleen de URL in stap 6).

Alleen **lezen** wordt publiek. Schrijven kan alleen met de sleutel van stap 4.

1. Open de bucket **osm-poi-index** > tab **Settings**.
2. Bij **Public Development URL**: **Enable**.
3. In het venster **Allow Public Access?** typ je `allow` en klik **Allow**.
4. Kopieer de **Public Bucket URL** (ziet eruit als `https://pub-0123456789abcdef.r2.dev`) naar je notitie,
   zonder `/` op het einde.
5. Controle: bij **Public URL Access** staat **Allowed**. (De URL zelf toont nog niets tot na de eerste bouw.)

## Stap 4. Sleutel maken voor GitHub, alleen voor deze bucket (3 min)

1. Terug naar https://dash.cloudflare.com/?to=/:account/r2/overview
2. Bij **Account Details**, naast **API Tokens**: **Manage**.
3. **Create Account API token**.
4. **Token name**: `osm-poi-index build`
5. **Permissions**: **Object Read & Write**.
6. Kies **Apply to specific buckets only** en selecteer `osm-poi-index`.
7. Laat de rest staan en klik **Create Account API token**.
8. Je ziet nu **Access Key ID** en **Secret Access Key**. Kopieer beide naar je notitie. De Secret Access Key zie je
   **maar één keer**. (Het "Token value" en het S3-endpoint op die pagina heb je niet nodig.)

## Stap 5. De 4 geheimen in GitHub zetten (5 min)

1. Open https://github.com/JJ33MG/osm-poi-index/settings/secrets/actions
   (of: de repo > **Settings** > links bij "Security" **Secrets and variables** > **Actions** > tab **Secrets**).
2. Klik **New repository secret**, vul **Name** en **Secret** in, klik **Add secret**. Vier keer:

   | Name | Secret |
   |---|---|
   | `R2_ACCOUNT_ID` | je Account ID (stap 1) |
   | `R2_ACCESS_KEY_ID` | de Access Key ID (stap 4) |
   | `R2_SECRET_ACCESS_KEY` | de Secret Access Key (stap 4) |
   | `R2_BUCKET` | `osm-poi-index` |

3. Tab **Variables** (zelfde pagina, of https://github.com/JJ33MG/osm-poi-index/settings/variables/actions) >
   **New repository variable**:
   - **Name**: `INDEX_PUBLIC_URL`
   - **Value**: je r2.dev-URL (stap 3), zonder `/` op het einde
   - **Add variable**. (Geen geheim: daarmee controleert de bouw na elke upload of de publieke URL klopt.)
4. Gooi je notitie met de twee sleutels nu weg.

## Stap 6. Eerste bouw starten (1 min, daarna 1-3 uur wachten)

Daarna gaat het elke zondag vanzelf (03:17 Belgische wintertijd, 04:17 zomertijd).

1. Open https://github.com/JJ33MG/osm-poi-index/actions/workflows/build.yml
2. Rechts: **Run workflow** > laat alles staan (branch `main`, regions `europe`) > groene knop **Run workflow**.
3. Na 1 tot 3 uur staat er een groen vinkje. Klik erop: onderaan staat de samenvatting (aantal plekken per groep).
   - Rood kruis: klik erop en stuur mij de naam van de stap die rood is en de laatste regels van de log. Er wordt dan
     niets halfs opgeladen; je hoeft niets op te ruimen.
4. Controle: open `<jouw r2.dev-URL>/manifest.json` in je browser: je ziet een lange tekst die begint met
   `{"schema":1,"name":"osm-poi-index",...`.

## Stap 7. De Actor de index laten gebruiken (5 min)

1. **Nieuwe code opladen**: download de nieuwe zip
   https://ai-workflow-production-4c95.up.railway.app/apify/route-corridor-places.zip
   (of dashboard > **Datawinkel (Apify)** > **Zip (code)**), pak hem uit, en in PowerShell/Terminal:
   `cd` + spatie + sleep de map `route-corridor-places` erin, Enter, dan `apify push` (zoals in STEPS-JARNE.md
   stap 2). Wacht op "Build finished".
2. Open https://console.apify.com/actors > **route-corridor-places** > tab **Source** (kan ook **Code** heten) >
   onderaan **Environment variables** > **Add**:
   - **Name**: `INDEX_BASE_URL`
   - **Value**: je r2.dev-URL, zonder `/` op het einde
   - **Secret**: mag uit (de URL is toch publiek).
3. **Save**, daarna **Build** (knop onderaan dezelfde pagina) en wacht op **Succeeded**.
4. Test: tab **Input**, laat München-Verona staan, **Start**. Bij **Output** staat bij elke plek
   `source: OpenStreetMap (weekly index)` en een `dataAsOf`-datum; in **Storage** > **Key-value store** > `SUMMARY`
   staat `"index": {"used": true, ...}`. De run duurt seconden in plaats van minuten.

5. Zeg het ook tegen de Brain: Railway, project **jubilant-courtesy** > service **ai-workflow** > tab **Variables** >
   **+ New Variable**, naam `OSM_INDEX_BASE_URL`, waarde dezelfde r2.dev-URL (zonder `/` op het einde), **Add** en
   bovenaan **Deploy**. Dan verdwijnt "wacht op de eigen kaartindex" uit **Mijn to-do** op het dashboard.

Zolang `INDEX_BASE_URL` niet ingevuld is, werkt de Actor zoals nu (rechtstreeks via Overpass). Er gaat dus niets
stuk als je de stappen later doet.

---

## Wat ik niet zeker weet

- **Betaalmethode bij R2**: de officiële documentatie zegt alleen "Complete the checkout flow to add an R2
  subscription"; Cloudflare's productpagina zegt "no credit card required". In de praktijk vraagt Cloudflare bij R2
  vaak toch een kaart of PayPal. Vul hem in als erom gevraagd wordt; kosten blijven €0 bij ons gebruik.
- **Schermteksten**: de stappen komen uit de huidige bronbestanden van de officiële documentatie, niet uit de
  schermen zelf. Heet een knop iets anders, zeg het me en ik stuur de hele lijst opnieuw, gecorrigeerd.
- **Eerste bouw**: de lijst met 49 Europese bestanden (regions/europe.txt) komt uit de index van Geofabrik zoals die
  eerder bekend was; heet een land daar intussen anders (bv. Noord-Macedonië), dan faalt de bouw met "404" bij dat
  land. Dan pas ik de lijst aan, en start je stap 6 opnieuw met **force** aangevinkt.

## Bronnen

- Cloudflare R2: https://developers.cloudflare.com/r2/get-started/ ,
  https://developers.cloudflare.com/r2/buckets/public-buckets/ , https://developers.cloudflare.com/r2/api/tokens/ ,
  https://developers.cloudflare.com/r2/pricing/
- GitHub secrets: https://docs.github.com/en/actions/how-tos/write-workflows/choose-what-workflows-do/use-secrets
- Apify environment variables:
  https://docs.apify.com/platform/actors/development/programming-interface/environment-variables
