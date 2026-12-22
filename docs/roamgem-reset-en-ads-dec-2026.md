# RoamGem: oude video's weg, nieuwe mix + betaalde reclame (22 dec 2026)

Jouw vraag (22 dec): "RoamGem is af. Alles van YouTube en Instagram afhalen, de nieuwe video's (de mix van de 3 pilots)
beginnen, samen met betaalde advertenties, 2-3 weken, en zien of we tractie creëren."

Kort antwoord:
- **YouTube**: de Brain kan de oude video's zelf op **privé** zetten (terug te draaien). Geen werk voor jou.
- **Instagram**: de Brain kan **niet** verwijderen of archiveren (ontbrekende toestemming). Jij: 5 reels archiveren, 3 minuten.
- **Facebook**: 7 oude reels, jij verwijdert ze in Business Suite (2 minuten). Via de API is het onzeker.
- **Wachtrij**: 7 oude video's staan nog ingepland. De eerste gaat **vandaag om 19:45** online, tenzij we hem eruit halen.
- **Reclame**: de code is er grotendeels (pixel, cookiebanner, bronmeting per campagne). Er ontbreken nog jouw Meta-pixel-ID,
  een advertentieaccount met betaalkaart en jouw budget. Mijn advies: **Meta (Instagram + Facebook Reels), €10 per dag, 21 dagen (€210)**.

---

## 1. Oude inhoud weghalen

### 1a. YouTube (kanaal roamgem, 27 video's, alle 27 publiek)

**Kan de Brain het?** Ja. We hebben bij de koppeling deze toestemmingen gevraagd: `youtube`, `youtube.force-ssl`,
`youtube.upload` en `yt-analytics.readonly` (`src/lib/youtube.ts`, `YT_SCOPES`). Volgens Google's documentatie zijn
`youtube` en `youtube.force-ssl` genoeg voor `videos.update` (privé zetten) en `videos.delete`. Elke aanroep kost
50 quota-eenheden: 27 × 50 = 1.350 van de 10.000 per dag.

**Advies: privé zetten, niet verwijderen.** Bij privé blijven de weergaven en cijfers bewaard en kun je het altijd
terugdraaien. De Brain heeft al `setPublic` (`src/integrations/youtube.ts`). Een `setPrivate` ernaast is een kleine
toevoeging en gebeurt zonder jou.

Alle 27 zijn **oud formaat**. Er staat nog geen enkele video in het nieuwe mix-formaat op YouTube: RoamGem 39-43 staan
pas vanaf 26 dec ingepland.

| Datum | Weergaven | Titel |
|---|---|---|
| 6 dec | 240 | Alps road trip: lakes, castles and mountain passes |
| 7 dec | 136 | Six Christmas markets, one road trip |
| 7 dec | 115 | What does a drive from Amsterdam to Lake Garda really cost? |
| 8 dec | 280 | Famous or hidden? |
| 8 dec | 97 | Tuscany with kids |
| 9 dec | 199 | Do you need a vignette in Austria? |
| 9 dec | 209 | Do you need a vignette in Switzerland? |
| 12 dec | 160 | A week of Norway's fjords by campervan |
| 13 dec | 239 | Do you need a vignette to drive in Norway? |
| 13 dec | 156 | Neuschwanstein, or a lookout 10 km away? |
| 14 dec | 24 | Ronda's bridge: top or below? |
| 14 dec | 61 | Is an electric car cheaper on a road trip? |
| 15 dec | 103 | Dubrovnik, or a lookout 18 km away? |
| 15 dec | 16 | Is a campervan cheaper than a hotel? |
| 16 dec | 177 | Do you pay tolls in Italy? |
| 16 dec | 141 | Lake Bled, or a waterfall 19 km away? |
| 17 dec | 30 | 4 days, Würzburg to Füssen |
| 17 dec | 10 | Mont-Saint-Michel, or a spot 5 km away |
| 18 dec | 18 | Manarola, or a hike 5 km away? |
| 18 dec | 17 | Would you give someone a road trip for Christmas? |
| 19 dec | 16 | Pena Palace, or a cliff village 8 km away? |
| 19 dec | 10 | Vignette in Hungary? |
| 20 dec | 38 | Eilean Donan Castle, or a mountain lake |
| 20 dec | 33 | Vignette in Germany? |
| 21 dec | 12 | Vignette in Slovenia? |
| 21 dec | 9 | Plitvice or hidden? |
| 22 dec | 4 | Do you pay tolls in France? |

Samen ongeveer 2.540 weergaven en 0 abonnees (cijfers van 22 dec, 14:41 UTC).

### 1b. Instagram en Facebook

**Wat staat er online?** Volgens onze eigen postlijst:
- **Instagram**: 5 oude reels (RoamGem 1, 2, 3, 4 en 6). RoamGem 41 ("Zagreb to Split: the toll-free road…") is
  vandaag gepost in het nieuwe formaat. **Die laten we staan.**
- **Facebook**: 7 oude reels (RoamGem 1 t/m 7) en vandaag RoamGem 41 (nieuw, laten staan).

**Kan de Brain het?**
- **Instagram: nee.** Meta's documentatie ("IG Media → Deleting") vraagt voor `DELETE /<IG_MEDIA_ID>` de toestemming
  `instagram_manage_contents` en een user-token. Wij hebben die toestemming niet gevraagd (`src/integrations/meta.ts`: wel
  `instagram_basic`, `instagram_content_publish`, `pages_manage_posts` en andere). We bewaren ook alleen een pagina-token.
  **Archiveren** kan helemaal niet via de API. Voor 5 reels loont het niet om opnieuw te koppelen.
- **Facebook: onzeker.** Met `pages_manage_posts` zou `DELETE /{post-id}` moeten werken. Meta's pagina "Page Post" zegt
  nu echter "Only select developers can perform this operation using the API". Met de hand gaat het sneller.

**Jouw stappen, Instagram (archiveren, je kunt het terugzetten):**
1. Open de Instagram-app, ga naar het profiel van RoamGem en open het tabblad Reels.
2. Open de oudste reel ("Alps road trip").
3. Tik rechtsboven (of onderaan) op **⋯** en kies **Archiveren**.
4. Doe hetzelfde voor de andere 4 oude reels: Christmas markets, Amsterdam–Lake Garda, Famous or hidden? en Tuscany with kids.
5. Laat "Zagreb to Split" staan.
Terugzetten kan later via profiel → ☰ → **Archief** → reel → ⋯ → **Weergeven op profiel**. Verwijderen kan in hetzelfde
menu (**Verwijderen**). Het belandt dan 30 dagen in "Onlangs verwijderd".

Directe links naar de 5 oude reels:
- https://www.instagram.com/reel/Dgn1MBvgup6/
- https://www.instagram.com/reel/DgpTMY5p2SM/
- https://www.instagram.com/reel/DgqGm98N4OC/
- https://www.instagram.com/reel/Dgr36umM4Vf/
- https://www.instagram.com/reel/DgsrcDyB5zm/

**Jouw stappen, Facebook (Meta Business Suite, op de computer):**
1. Open https://business.facebook.com/latest/content_management en kies bovenaan de pagina RoamGem.
2. Ga naar het tabblad **Posts & reels** (of **Reels**).
3. Vink de 7 oude reels aan, of open ze één voor één.
4. Klik **⋯** → **Delete** en bevestig.
5. Laat "Zagreb to Split" staan.

De 7 oude Facebook-reels:
https://www.facebook.com/reel/1774988753569074 ·
https://www.facebook.com/reel/1535173655095596 ·
https://www.facebook.com/reel/1715199583553459 ·
https://www.facebook.com/reel/1752580053157107 ·
https://www.facebook.com/reel/1174907811601921 ·
https://www.facebook.com/reel/1592030116276479 ·
https://www.facebook.com/reel/2222253105308413

### 1c. De wachtrij (alleen nog het nieuwe formaat)

Op YouTube staan 12 video's ingepland (slots 12:15 en 19:45 Praag):
- **Oud, eruit halen (7):** RoamGem 30 Rothenburg (**vandaag 19:45**), 33 Czechia, 32 Lake Como, 35 Matterhorn,
  34 Slovakia, 36 Spain, 37 Colmar.
- **Nieuw, laten staan (5):** 43 Cinque Terre (app plans my trip), 42 Lago di Braies (gem 11 km away),
  41 Zagreb–Split (toll-free road), 40 Lake Garda (app), 39 Hallstatt (gem).
- Nog in de bibliotheek maar niet ingepland, ook oud: RoamGem 8, 9 en 16.

**Hoe:** `DELETE /api/videos/library` met `{ videoUrl }` haalt een video uit de bibliotheek. De upload-taak slaat hem
daarna over ("niet meer in de bibliotheek", `uploadTask`). Twee kleine gaten (werk voor de Brain, niet voor jou):
1. `dropVideo` haalt het **upload-moment** niet uit het plan. De oude video's houden hun slots tot 25 dec vast, en de
   5 nieuwe schuiven dus niet naar voren. Oplossing: bij het verwijderen ook het plan, de open taken en de open
   goedkeuringen opruimen.
2. Bewaar eerst een kopie van de 10 bibliotheekregels (titel, kit, bestand), zodat terugzetten kan.

**Let op: voorraad.** Er bestaan maar 5 video's in het nieuwe formaat. Bij 2 per dag is dat genoeg voor 2,5 dag.
Voor een test van 21 dagen zijn er ongeveer 40 nodig (of 21 bij 1 per dag). Het maken gebeurt met
`productions/roamgem_reels` (pilot 1-3, `library_mix.py`: versie A met stem voor YouTube, B zonder stem voor IG/FB).

---

## 2. Betaalde reclame: wat staat er al klaar?

| Onderdeel | Status (gecontroleerd in de code / live) |
|---|---|
| Meta Pixel-code | **Ja**, `frontend/src/lib/pixel.ts`. Laadt alleen met een ID én een "ja" op marketingcookies. |
| Pixel-ID live | **Nee.** `VITE_META_PIXEL_ID` is niet gezet (de live bundle bevat geen ID). De Dockerfile heeft de `ARG` al. |
| Cookiebanner | Ja. Verschijnt zodra er een pixel-ID is. |
| Events | `PageView`, `Lead` (trip gepland), `CompleteRegistration` (account), `InitiateCheckout` (Trip pass, Plus, kado, kinderboekje), `Purchase` met bedrag in EUR. |
| Conversions API (server) | **Nee.** Zonder CAPI mist Meta iedereen die "nee" zegt op cookies, en dat zijn er veel in de EU. |
| Eigen bronmeting | **Ja**, first-party (`attribution.ts`, `x-rg-src`). `/api/stats` → `channels.campaigns30d` telt per campagne: bezoeken → trips → aanmeldingen → aankopen → omzet. Zonder cookies, dus de echte waarheid. |
| UTM voor Meta | Klaar (`docs/roamgem-launch/utm-links.md`): `utm_source={{site_source_name}}&utm_medium=paid&utm_campaign=…&utm_content={{ad.name}}` |
| Google Ads / YouTube-ads tag | **Nee.** Geen gtag, geen Google Ads-conversie, geen Consent Mode v2 (verplicht in de EER). |
| TikTok Pixel | Code ja, ID nee. |

Nulmeting (Brain, deze week): ongeveer 45 trips per week, 0 nieuwe gebruikers, 0 Plus, 0 aankopen.

### Wat moet er klaar zijn vóór de eerste euro?

1. **Kassa getest**: koop zelf één Trip pass en betaal hem terug (open taak "j-trippass"). **Dringend.**
2. **Juridische pagina's**: de naam Mignon, Praag, Tsjechië en hello@roamgem.com staan in de code (commit 54094d6).
   Het straatadres (virtueel kantoor) en het IČO ontbreken nog.
3. **Resend (mail)**: de DNS van send.roamgem.com toont nu een MX- en een SPF-record (via CNAME naar
   send.forge.rmta.net). Kijk op https://resend.com/domains of het domein op **Verified** staat. Anders mislukken de
   wachtwoordmail en de aankoopbevestiging.
4. **Google Cloud-facturering** (open taak): zonder facturering toont een trip vaak geen echte hotels of campings. Betaalde
   bezoekers zien dan een mindere trip.
5. **Živnost**: je eigen taak zegt "zodra je reclame maakt". Doe dit parallel; het blokkeert de Meta-instellingen niet.
6. **Video-voorraad**: minstens 6 verschillende video's in het nieuwe formaat (2 per concept) als advertentie.

---

## 3. Jouw stappen (Meta), één lijst

Nagekeken in Meta's eigen helppagina's (22 dec). Reken op ongeveer 30 minuten. Telefoon en kaart heb je nodig in stap 4.

1. **Business-portfolio**: open https://business.facebook.com/settings. Bestaat er nog geen portfolio voor RoamGem,
   klik dan **Create a business portfolio**. Naam: RoamGem. Hang de Facebook-pagina en het Instagram-account eraan
   (Settings → Accounts → Pages / Instagram accounts).
2. **Pixel maken**: open https://www.facebook.com/events_manager2/ → **Connect data** → **Web** → **Connect** → naam
   `RoamGem web` → **Create pixel**. Website: `https://roamgem.com` → **Check** → **Next** → **Do it yourself** →
   **Conversions API and Meta Pixel** → manueel. Stuur Claude het **pixel-ID** (alleen cijfers, niet geheim).
3. **CAPI-token** (voor de server): in Events Manager → je pixel → **Settings** → **Conversions API** → **Generate
   access token**. Dit is **wel geheim**: zet het niet in de chat. Claude vraagt het via het beveiligde formulier, of jij
   zet het zelf in Railway als `META_CAPI_TOKEN`.
4. **Advertentieaccount + betaalkaart**: open https://business.facebook.com/settings/ad-accounts → **Add** → **Create a
   new ad account**. Naam: RoamGem ads, tijdzone Europe/Prague, valuta **EUR** (later niet te wijzigen). Ga daarna naar
   https://business.facebook.com/latest/billing_hub → **Payment settings** → **Add payment method** → kaart (houd je
   telefoon bij de hand voor de sms-code).
5. **Domein verifiëren**: open https://business.facebook.com/settings/owned-domains → **+ Add** → **Create a domain** →
   `roamgem.com` → kies **DNS TXT record**. Zet het TXT-record in Cloudflare (https://dash.cloudflare.com → roamgem.com →
   DNS → Records → Add record, type TXT, name `@`) → terug naar Meta → **Verify domain**. Lukt de meta-tag makkelijker,
   stuur Claude dan de tag; die zet hem in de site.
6. **EU-gegevens**: bij je eerste advertentie vraagt Meta om "begunstigde en betaler" (EU-regel voor transparantie).
   Vul in: Mignon / RoamGem.
7. **Budget**: stuur Claude één zin, bijvoorbeeld "€10 per dag, 21 dagen, maximaal €210". Zet in Ads Manager ook een
   **campaign spending limit** van dat totaal: dat is de harde rem, en de Brain verhoogt hem nooit.

Hulp van Meta: pixel https://www.facebook.com/business/help/952192354843755 · domein
https://www.facebook.com/business/help/321167023127050 · betaalmethode
https://www.facebook.com/business/help/132073386867900

---

## 4. Testplan: 21 dagen

**Platform: Meta (Instagram + Facebook Reels).** Daar passen onze verticale video's het best, de pixel en de bronmeting
staan klaar, en een kaart volstaat. Google Search op "toll / vignette / road trip cost" past goed bij onze /costs-pagina's,
maar mist nog een tag en Consent Mode v2. Dat wordt een tweede arm, pas na week 1. YouTube Shorts-ads lopen ook via
Google Ads en zijn voor later.

**Landen** (Engelse video's, veel automobilisten richting de Alpen en de Middellandse Zee): VK, Ierland, Nederland,
België, Duitsland, Oostenrijk, Zweden, Denemarken. Leeftijd 25-60. Geen interesses: Advantage+-doelgroep, de video
zelf kiest de kijker.

**Advertenties:** versie B (zonder stem, grote ondertitels) van de 3 concepten, 2 per concept: "I let an app plan my
trip", "skip the tolls", "Everyone goes to X, 11 km away is this". Elke advertentie linkt naar de bijpassende pagina:
het concept tol → de /costs-pagina van die route, de andere → /plan.

**Doel in Meta:** de eerste week **Landing page views** (te weinig trips om op te sturen). Vanaf ongeveer 50 Leads per
week stappen we over naar **Leads** (trip gepland).

| Budget | Totaal (21 dagen) | Opzet | Wat je ongeveer mag verwachten (schatting, te toetsen in week 1) |
|---|---|---|---|
| €5/dag | €105 | 1 campagne, 1 advertentieset, 3 advertenties | 150-350 klikken, 30-100 trips. Te weinig om te leren welk concept wint. |
| **€10/dag (advies)** | **€210** | 1 campagne, 3 advertentiesets (één per concept), 2 advertenties per set | 300-700 klikken, 60-200 trips, genoeg om het beste concept te kiezen |
| €20/dag | €420 | €15 Meta zoals hierboven + €5 Google Search (vanaf week 2, na de tag) | 600-1.400 klikken, ook een vergelijking zoeken vs. reels |

Alle drie liggen boven de goedkeuringsgrens van €20. Volgens CLAUDE.md beslis jij het budget, en daarna mag de Brain
binnen dat budget zelf draaien.

**Wat telt als tractie** (gemeten in onze eigen cijfers, `campaigns30d`, niet in die van Meta):
- **Kost per geplande trip** uit betaalde bezoekers ≤ **€2,50**. Dit is de hoofdmaat.
- ≥ **2 aankopen** (Trip pass, Plus of kinderboekje) op de hele test, en
- een tweede teken van leven: aanmeldingen, terugkerende gebruikers of organische groei op IG/YouTube.
Haalt de test op dag 21 de eerste twee, dan noemen we het tractie en schalen we op (×2 budget). Haalt hij ze niet, dan
stoppen we en ligt het probleem bij de pagina of het aanbod, niet bij de video's.

**Stopregels** (de Brain past ze dagelijks toe):
- Advertentie: na €15 uitgegeven en een link-CTR onder 0,6 % → uit, en de volgende video gaat erin.
- Advertentieset: na €40 en 0 trips → uit.
- Hele test: op dag 10 een kost per trip boven €6 → pauze, en we kijken eerst naar de pagina.
- Een dag waarop de uitgaven 1,75× boven het dagbudget komen (Meta mag per dag tot 75 % meer uitgeven) → melding.
  De spending limit blijft de harde rem.

**Start**: zo snel als stap 1-5 klaar zijn. Tussen Kerst en Nieuwjaar is reclame duurder. Kunnen we pas na 27 dec
beginnen, dan is dat geen verlies: januari is goedkoop, en dan plannen mensen hun zomertrip.

---

## 5. Wat de Brain bouwt (zonder jou)

1. **YouTube privé**: `setPrivate` + een endpoint dat de 27 oude video's op privé zet. Wordt gelogd en is terug te draaien.
2. **Wachtrij opruimen**: bij `DELETE /api/videos/library` ook het plan, de taken en de open goedkeuringen weghalen, zodat
   RoamGem 39-43 meteen naar voren schuiven. Eerst een back-up van de 10 oude regels.
3. **Productie**: elke dag nieuwe mix-video's (A + B) tot er 40 klaarstaan, met de bestaande controle en Claude's tweede blik.
4. **Pixel live**: `VITE_META_PIXEL_ID` in Railway (service roamgem) + deploy, testen met Meta's Test events.
5. **Conversions API** in de RoamGem-backend: Lead, CompleteRegistration en Purchase (uit de Stripe-webhook), met
   hetzelfde `event_id` als de pixel (geen dubbeltelling) en alleen met toestemming.
6. **Reclamewachter** (agent): leest elke dag de cijfers via de Marketing API met `ads_read` (al in onze Meta-scopes),
   legt ze naast `campaigns30d` en toont één blok op het dashboard (uitgegeven, CTR, trips, kost per trip, aankopen,
   "bijgewerkt om HH:MM"). Hij past de stopregels toe. Voor zelf pauzeren is `ads_management` nodig (één keer opnieuw
   koppelen). Tot dan stuurt hij een korte `urgent()` als er geld verloren gaat.
7. **UTM**: campagnenaam `roamgem-test-jan`, advertentienamen als slug (`app-garda-b`, `tolls-zagreb-b`, `gem-hallstatt-b`).

Bronnen: Google, YouTube Data API (videos.update / videos.delete, quota) · Meta, IG Media reference (Deleting:
`instagram_manage_contents`) · Meta, Page Post reference (Deleting) · Meta Business Help 952192354843755,
321167023127050 en 132073386867900 · eigen code: `src/lib/youtube.ts`, `src/integrations/meta.ts`,
`src/agents/youtubeUpload.ts`, `roadgem/frontend/src/lib/pixel.ts` · live: /api/youtube/stats, /api/videos/upload-queue,
/api/videos/library en /api/videos/approved (22 dec, 14:41 UTC).

---

## 6. Eén keer instellen, daarna draait de Brain de test zelf (22 dec, avond)

Jarne: "Is er een manier waardoor jij dit allemaal kan automatiseren? Dat ik dit gewoon 1 keer instel en daarna jij dit
allemaal kan doen?" Ja. Jarne stelt Meta één keer in (stappenlijst: to-do "Reclame op Instagram en Facebook",
`j-meta-pixel` in `src/routifyLaunch.ts`) en klikt **Start de test** op de RoamGem-pagina van het dashboard.

### Toegang: gekozen weg

**Gekozen: de bestaande koppeling "RoamGem opnieuw koppelen" vraagt voortaan ook `ads_management`** (alleen voor
RoamGem: `scopesFor` in `src/integrations/meta.ts`; de andere bedrijven houden hun rechten, zodat hun koppeling nooit
afhangt van de reclamerechten van de app). Waarom:
- Meta: een app die alleen het **eigen** advertentieaccount beheert, heeft genoeg aan het laagste niveau ("Limited
  access", tot 4 mei 2026 "Ads Management Standard Access") met `ads_read` + `ads_management`; geen App Review, zolang
  de gebruiker die koppelt beheerder van de app en van het advertentieaccount is. Advanced/Full access is alleen nodig
  voor advertentieaccounts van anderen.
- De app moet de use case **Create & manage ads with Marketing API** hebben (anders weigert Facebook de scope); dat is
  één klik in het App Dashboard (stap 6 van de lijst).
- De lange gebruikerstoken van de koppeling geldt ongeveer 60 dagen; de test duurt 21 dagen. Verloopt hij, dan meldt de
  watcher "koppel RoamGem opnieuw".
- Minder stappen dan een **systeemgebruiker** (Business Settings → Users → System users: app aan het portfolio hangen,
  systeemgebruiker maken, advertentieaccount, pagina, Instagram en dataset toewijzen, systeemgebruiker rol in de app
  geven, token genereren met verloop "Never", token in Railway plakken). Die weg blijft mogelijk als plan B: zet de token
  als Railway-variabele **`META_ADS_TOKEN`** (service ai-workflow); die gaat dan vóór de koppeling.

Waar de token staat: de koppeling bewaart hem in de setting `meta.connection.routify` (`userToken`), net als de
paginatoken voor het posten; `META_ADS_TOKEN` (Railway) heeft voorrang. Hij komt nooit in een log, setting met
resultaten, Telegram of het dashboard (getest).

### Wat de Brain doet na "Start de test" (`src/agents/roamgemAdsManager.ts`, taak `routify:ads_start`)

Marketing API v25.0 (`META_ADS_GRAPH_VERSION` overschrijft). Elk object wordt eerst op naam gezocht (veilig om opnieuw
te draaien):
1. Controleert: budget ≤ wat Jarne goedkeurde (€168; een hoger totaal wordt geweigerd tot Jarne een nieuw bedrag geeft,
   veld `approvedTotalEur` in `roamgem.ads`), token met `ads_management`, pagina RoamGem gekoppeld, account in EUR en actief.
2. `POST act_…/campaigns`: `roamgem-test-jan`, `OUTCOME_TRAFFIC`, `daily_budget` 800 (cent), `spend_cap` 16800 = de harde
   rem, PAUSED. Bestaat ze al met een hogere limiet of budget: alleen verlagen, nooit verhogen.
3. `POST act_…/adsets`: `LANDING_PAGE_VIEWS`, `IMPRESSIONS`, NL BE DE AT GB, 25-65 (Advantage+-doelgroep uit, zodat de
   leeftijd hard is), Instagram Reels + Stories en Facebook Reels + Stories, mobiel, `dsa_beneficiary` RoamGem en
   `dsa_payor` Mignon (verplicht voor de EU).
4. Per mixvideo (RoamGem 39-43, versie B uit de bibliotheek, `social.videoUrl`): `POST act_…/advideos` (file_url),
   wachten tot Meta hem verwerkt heeft, de voorkeursminiatuur, `POST act_…/adcreatives` (`video_data` met pagina,
   `instagram_user_id`, eerste regel van de caption, kop "Plan your road trip free", LEARN_MORE naar
   https://roamgem.com/plan, `url_tags` met de UTM) en `POST act_…/ads` (naam rg39-hallstatt … rg43-cinque, de pixel
   919801391193736 via `tracking_specs`).
5. Zet de advertenties, de set en als laatste de campagne op ACTIVE, en zet `roamgem.ads.start` op vandaag.
DRY_RUN: geen enkele aanroep; de exacte payloads komen in het logboek en in `roamgem.ads.setup`.

Daarna past de watcher (3× per dag) de stopregels **zelf** toe: advertentie, set of hele campagne op PAUSED, met één
digestregel "zelf uitgezet". Alleen als pauzeren mislukt, krijgt Jarne een `urgent()`. Een dag boven 1,75× blijft een
melding (de limiet van €168 houdt). Pauzeren van alles: knop **Pauzeer** (taak `routify:ads_pause`).

Bronnen (opgezocht 22 dec; developers.facebook.com was vanuit deze sessie niet direct te openen, dus via zoekresultaten
van Meta's eigen pagina's): Marketing API Authorization (https://developers.facebook.com/docs/marketing-api/get-started/authorization),
Marketing API access tier / changelog 4 mei 2026 (https://developers.facebook.com/documentation/ads-commerce/marketing-api/marketing-api-changelog),
System users (https://developers.facebook.com/docs/marketing-api/system-users/overview), Advantage campaign budget en
`is_adset_budget_sharing_enabled` (https://developers.facebook.com/docs/marketing-api/bidding/guides/advantage-campaign-budget),
EU DSA-velden (https://developers.facebook.com/blog/post/2023/05/16/new-marketing-mpa-api-requirements-for-facebook-and-instagram-ads-targeting-eu/),
v22 `instagram_user_id` (https://developers.facebook.com/docs/marketing-api/marketing-api-changelog/version22.0),
Graph API v25/v26 (https://developers.facebook.com/docs/graph-api/changelog).
