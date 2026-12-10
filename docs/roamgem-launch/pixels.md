# RoamGem: TikTok Pixel en Meta Pixel aanmaken

Voor jou, in het Nederlands. Doel: jij maakt twee pixels aan voor **roamgem.com** en stuurt ons de twee ID's. Wij zetten ze daarna in Railway en in de code.

## Eerst eerlijk: wat is bevestigd en wat niet

- De officiële helppagina's van TikTok (ads.tiktok.com) en Meta (facebook.com) waren **niet bereikbaar** vanuit deze sessie (netwerk geblokkeerd). De stappen hieronder komen uit de **zoekresultaten van die officiële pagina's** (titels en uittreksels) en uit recente gidsen van derden (2026). Knoppen die we niet letterlijk op een officiële pagina zagen, staan als **UNCONFIRMED**.
- Daarom: volg de lijst, maar als een knop anders heet, zoek de knop met dezelfde betekenis. Het eindresultaat is in beide gevallen hetzelfde: **een getal (Meta, 15–16 cijfers) of een code van letters/cijfers (TikTok)** dat je ons stuurt. De ID's zijn niet geheim (ze staan later in de broncode van de site), dus je mag ze gewoon in de chat plakken.
- Kies in beide gevallen **handmatige installatie / zelf de code plaatsen** (niet Shopify, Wix, WordPress, Google Tag Manager): de site laadt de pixel zelf, en alleen na een "ja" op de cookiebanner.

## Wat de site nu al doet (gecontroleerd in de code, /home/user/roadgem)

| | Meta Pixel | TikTok Pixel |
|---|---|---|
| Code | **Ja.** `frontend/src/lib/pixel.ts` laadt Meta's `fbevents.js` | **Nee.** Er is nog geen TikTok-code (geen `ttq`, geen `analytics.tiktok.com`, ook niet in de live bundle). **De hoofdsessie voegt dit toe.** |
| Welke variabele | `VITE_META_PIXEL_ID` (wordt tijdens de **build** in de site gebakken, niet tijdens het draaien) | Nog geen; voorstel: `VITE_TIKTOK_PIXEL_ID` |
| Alleen met toestemming | Ja: laadt pas als `VITE_META_PIXEL_ID` gezet is **én** de bezoeker "ja" zegt op marketingcookies (`lib/consent.ts`). Zonder ID verschijnt er geen cookiebanner. | Moet hetzelfde worden (zelfde banner, zelfde "ja") |
| Events | `PageView` (elke pagina), `Lead` (trip gepland, `useTripGeneration.ts`), `InitiateCheckout` (betaalknop, `TripResultsPage.tsx`), `Purchase` met bedrag in EUR (na Stripe, `usePurchaseEvent.ts`). `CompleteRegistration` staat in de commentaar maar wordt **nergens** verstuurd. | Nog geen |
| Privacy/cookietekst | Noemt de Meta Pixel al (privacy `collect7`, `who7`, `cookies`; banner `consent.body`) | Moet erbij in alle 6 talen (TikTok als ontvanger, gezamenlijke verantwoordelijkheid zoals bij Meta) |
| Live nu (10 dec) | In de live bundle staat de ID leeg (`""`): **de Meta Pixel draait nog niet**, en er is dus ook nog geen cookiebanner | — |

### Belangrijk: alleen de Railway-variabele zetten is NIET genoeg

De site wordt gebouwd met de `Dockerfile` in de root van de roadgem-repo. Railway geeft service-variabelen tijdens een Docker-build alleen door als ze in de Dockerfile met `ARG` staan (Railway-docs, "Using variables at build time": *"you must specify them in the Dockerfile using the ARG command"*, https://docs.railway.com/builds/dockerfiles#using-variables-at-build-time). De huidige Dockerfile heeft **geen** `ARG VITE_META_PIXEL_ID`. Zonder die regel komt de ID nooit in de site, ook al staat hij in Railway.

**Code-wijziging voor de hoofdsessie** (Dockerfile, build-stage, vóór `RUN cd frontend && npm run build`):

```dockerfile
ARG VITE_META_PIXEL_ID=
ARG VITE_TIKTOK_PIXEL_ID=
```

(Vite leest `VITE_*` uit de procesomgeving; een `ARG` is tijdens `RUN` als omgevingsvariabele beschikbaar.) Plus de TikTok-loader naast `lib/pixel.ts`, gekoppeld aan dezelfde consent en dezelfde events, plus de privacyteksten.

### Welke Railway-variabelen jij (of wij) invullen

Project **renewed-growth**, service **roamgem**, environment **production**:
https://railway.com/project/b1ed4444-48a6-4e40-ad44-f4142df4f6b2/service/180b3298-1101-43ef-82a7-75e605097d50/variables

| Variabele | Waarde | Status nu |
|---|---|---|
| `VITE_META_PIXEL_ID` | de Meta Pixel ID (alleen cijfers) | **bestaat nog niet** (gecontroleerd 10 dec) |
| `VITE_TIKTOK_PIXEL_ID` | de TikTok Pixel ID | bestaat nog niet; werkt pas na de code-wijziging hierboven |

In Railway: **+ New Variable** → naam en waarde → **Add** → bovenaan **Deploy** (de wijziging wordt eerst "staged"; zonder deploy gebeurt er niets). Je mag ons ook gewoon de ID's sturen: dan zetten wij ze erin en deployen, samen met de Dockerfile-fix (anders deployen we voor niets).

---

## A. TikTok Pixel aanmaken (TikTok Ads Manager)

Wat je nodig hebt: een TikTok For Business / TikTok Ads Manager-account voor RoamGem (bij voorkeur aangemaakt met hello@roamgem.com). Heb je dat nog niet: https://ads.tiktok.com/ → **Sign up** / **Create account**; land en tijdzone kiezen (Tsjechië of België, valuta **EUR**: valuta is later niet meer te wijzigen). Je hoeft voor de pixel nog geen geld op te laden. *(registratieschermen UNCONFIRMED)*

1. Ga naar **https://ads.tiktok.com/** en log in.
2. Bovenaan: **Tools** → **Events Manager**. Direct (werkt alleen als je ingelogd bent): https://ads.tiktok.com/i18n/events_manager *(directe URL UNCONFIRMED)*
3. Klik **Connect data source** (in sommige accounts: **Set up web events**). *(beide labels gezien in officiële zoekuittreksels en gidsen; welk je ziet hangt van het account af)*
4. Kies **Web** en klik **Next**.
5. Vul je website in: `https://roamgem.com` → **Next**.
6. Kies **Manual setup** (niet een partner zoals Shopify/GTM). *(officieel uittreksel: "choosing Manual Setup")*
7. Kies **TikTok Pixel + Events API** als dat de enige optie is; als je **TikTok Pixel** apart kunt kiezen, is dat ook goed. Wij beginnen met de pixel; Events API kan later. *(officieel uittreksel noemt "TikTok Pixel + Events API")*
8. Naam: `RoamGem web` → **Create**.
9. TikTok toont nu de installatiecode en/of vraagt om events. **Je hoeft niets te installeren**: dat doen wij. Je mag **Event Builder** en **Auto/automatic event setup** overslaan of uitzetten (wij sturen de events zelf, en alleen met cookie-toestemming). Klik door met **Next** / **Skip** / sluit de wizard. *(UNCONFIRMED: exacte knop)*
10. De **Pixel ID** vinden: **Tools** → **Events Manager** → onder **Data sources** / **Web** klik je op `RoamGem web`. De ID staat onder de naam (een code van ongeveer 20 hoofdletters en cijfers, bv. `C1ABCD2EFGHIJ3KLMN4O`). Klik het kopieericoon.
11. **Stuur ons die ID.**

Controle achteraf (doen wij): in de pixel het tabblad **Test Events** en **Diagnostics**, en de Chrome-extensie **TikTok Pixel Helper**.

## B. Meta Pixel aanmaken (Meta Events Manager)

Wat je nodig hebt: een Meta Business-portfolio (Business Manager) voor RoamGem, liefst met hello@roamgem.com als zakelijk e-mailadres, en de Facebook-pagina van RoamGem eraan gekoppeld. Heb je nog geen portfolio: https://business.facebook.com/ → **Create an account** *(UNCONFIRMED: exact label)*.

1. Open **Events Manager**: https://business.facebook.com/events_manager2 (of via https://business.facebook.com/ → menu ☰ → **Events Manager**). Kies bovenaan het juiste Business-portfolio (RoamGem).
2. Klik links op het groene **+ Connect data sources** (in nieuwere versies kortweg **Connect data**). *(officiële helppagina 952192354843755: "click Connect data and select Web")*
3. Kies **Web** → **Connect**.
4. Naam: `RoamGem` → **Create pixel**. *(officieel: "name the pixel, and click Create pixel"; in sommige accounts heet het nu een **dataset**: dan "Create dataset" — de dataset ID is dezelfde als de Pixel ID)*
5. Meta vraagt om je website: `roamgem.com` → **Check**. Meta zoekt naar partnerintegraties; er zijn er geen voor onze site, dat is goed.
6. Kies **Meta Pixel only** (niet "Conversions API and Meta Pixel"; Conversions API kan later). → **Next**. *(officieel: "Conversions API and Meta pixel or Meta pixel only")*
7. Kies **Install code manually** / **Do it yourself**. Je hoeft de code **niet** te kopiëren of te plaatsen; sluit de wizard zodra je de installatiecode ziet. *(UNCONFIRMED: exact label "Install code manually")*
8. Sla **automatic advanced matching** en de **Event setup tool** over (wij sturen zelf `PageView`, `Lead`, `InitiateCheckout`, `Purchase`).
9. De **Pixel ID** vinden: in Events Manager links je pixel/dataset `RoamGem` aanklikken → bovenaan (of onder **Settings**) staat **Dataset ID** / **Pixel ID**: een getal van 15 of 16 cijfers. Kopiëren.
10. **Stuur ons die ID.**

Optioneel maar nuttig (kan later): in **Business Settings** → **Brand safety** → **Domains** het domein `roamgem.com` verifiëren (wij kunnen dan een meta-tag of DNS-record toevoegen; stuur de code die Meta geeft). *(UNCONFIRMED: menupad)*

Controle achteraf (doen wij): Events Manager → je pixel → **Test events** met `https://roamgem.com`, en de Chrome-extensie **Meta Pixel Helper**.

---

## C. Wat wij doen zodra de ID's er zijn

1. **Dockerfile:** `ARG VITE_META_PIXEL_ID=` en `ARG VITE_TIKTOK_PIXEL_ID=` in de build-stage (zie boven). Zonder dit werkt geen van beide.
2. **TikTok-loader** in `frontend/src/lib/` naast `pixel.ts`, met precies dezelfde toestemmingsregel: niets laden zonder "ja"; bij "nee" na "ja" de TikTok-cookies (`_ttp`) wissen zoals nu `_fbp`/`_fbc`. Eén `pixelEvent` die beide pixels bedient, met de TikTok-namen: `Lead` → `SubmitForm` of `Lead` *(TikTok standaard-eventnaam UNCONFIRMED)*, `InitiateCheckout` → `InitiateCheckout`, `Purchase` → `CompletePayment` met `value` + `currency: 'EUR'`, PageView → `ttq.page()`.
3. **Privacy en cookiebanner** in alle zes talen aanvullen met TikTok (zelfde vorm als de Meta-tekst: wat, wanneer, wie verantwoordelijk).
4. **Railway:** `VITE_META_PIXEL_ID` en `VITE_TIKTOK_PIXEL_ID` zetten in service roamgem (production) en deployen.
5. **Controleren op de live site:** cookiebanner verschijnt; bij "Nee" geen enkel verzoek naar `connect.facebook.net` of `analytics.tiktok.com`; bij "Ja" `PageView` in Meta **Test events** en TikTok **Test Events**; een trip plannen geeft `Lead`; Trip pass-knop geeft `InitiateCheckout`.
6. **Ads**: pas daarna kan een campagne optimaliseren op "trip gepland" (Lead) of aankoop (Purchase). Elke uitgave boven de limiet gaat via `requestApproval`; geen advertentie online zonder je Approve op Telegram.

## D. Wat je ons stuurt (kopieer en vul in)

```
Meta Pixel ID:   ________________
TikTok Pixel ID: ________________
Meta domeinverificatie-code (optioneel): ________________
```
