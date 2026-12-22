# Jouw to-do deze week (21 dec 2026): Stripe voor Crash Explainer + RoamGem live

## Update 22 dec: prioriteit van hoog naar laag

Je vroeg (22 dec): "zet op elke to-do-lijst altijd de prioriteit van hoogst naar laag, zodat ik zie wat dringend is en
wat minder". Mijn to-do, Vandaag, RoamGem en Crash Explainer tonen nu bij elke regel 🔴 Dringend, 🟠 Deze week of
⚪ Later, de hoogste eerst. Volgens de volledige controle van 22 dec:

| Prioriteit | Wat | Link | Klaar als |
|---|---|---|---|
| 🔴 Dringend | RoamGem: Resend-domein herstellen. send.roamgem.com heeft geen MX/TXT, dus elke RoamGem-mail faalt (wachtwoord, aankoopbevestiging, "mail me deze trip") | https://resend.com/domains, records in https://dash.cloudflare.com | de DNS het MX- en SPF-record toont (https://dns.google/resolve?name=send.roamgem.com&type=MX); vinkt zichzelf af |
| 🔴 Dringend | RoamGem: bedrijfsgegevens op /terms en /privacy (naam, adres dat openbaar mag, land, hello@roamgem.com) | https://roamgem.com/terms | de site geen "[Company name]" meer toont; vinkt zichzelf af |
| 🔴 Dringend | RoamGem: één Trip pass kopen als test, daarna terugbetalen | https://roamgem.com/plan, terugbetalen: https://dashboard.stripe.com/payments | Klaar |
| 🔴 Dringend | YouTube: kanalen RoamGem en What If verifiëren (telefoon), anders weigert YouTube de thumbnails (HTTP 403) | https://www.youtube.com/verify | 48 uur geen 403 meer, of een upload met thumbnail |
| 🟠 Deze week | RoamGem: delen op 3 plekken uit de lanceringskit | https://ai-workflow-production-4c95.up.railway.app/dashboard/#docs | Klaar |
| 🟠 Deze week | RoamGem: Google Search Console | https://search.google.com/search-console/welcome | Klaar |
| 🟠 Deze week | clipzss: nieuwe Content Rewards-campagnes kiezen (materiaal van de huidige is op) | https://contentrewards.com/c/discover | er weer clips gemaakt worden |
| 🟠 Deze week | Games: Dewlines, Chirpy Swings en Fruit Plunk indienen op CrazyGames, of zeg dat ze weg mogen | https://developer.crazygames.com/ | geen spel meer op "klaar" |
| ⚪ Later | Apify: identiteit verifiëren (KYC) als je thuis bent; titel in de Store; logo | https://console.apify.com (Development → Insights → Payouts → Verify identity) | Klaar / vanzelf |
| ⚪ Later | Živnost / IČO | https://rzp.gov.cz | Klaar |
| ⚪ Later | Meta Pixel-ID (pas vóór betaalde advertenties) | https://business.facebook.com | Klaar |
| ⚪ Later | Booking.com via CJ (wacht op goedkeuring) | https://members.cj.com/ | vanzelf |

Van de lijst gehaald: INDEXNOW_KEY (klaar op 22 dec: https://roamgem.com/1b14c814ddd288512dff0b75892c0899.txt geeft 200;
vinkt zichzelf af), "Copy-trade live: €100 storten" (echt handelen mag niet), en de Etsy-stappen (Etsy is gestopt).

---

Je vroeg (21 dec): "zet het in mijn to-do-lijst, met de correcte links en wat ik moet doen", voor het Stripe-account
van Crash Explainer en voor RoamGem, zodat RoamGem deze week live gaat met marketing. Dezelfde regels staan op het
dashboard onder **Mijn to-do** (https://ai-workflow-production-4c95.up.railway.app/dashboard/#todo); daar heeft elke
regel ook de knop **Stappen lezen** die dit document opent.

**Volgorde = wat het snelst geld oplevert.** Crash Explainer eerst: de mails naar advocaten vertrekken nu, en een kantoor
dat wil bestellen moet kunnen betalen ($390 tot $1.450 per bestelling). Daarna RoamGem.

| # | Wat | Tijd | Link |
|---|---|---|---|
| A | Crash Explainer: Stripe activeren (en eerst: in welk account staan de betaallinks?) | 20 min | https://dashboard.stripe.com/account/onboarding |
| 1 | RoamGem: zelf één Trip pass kopen (test van de kassa) | 10 min | https://roamgem.com/plan |
| 2 | RoamGem: delen op 3 plekken uit de lanceringskit | 30 min | https://ai-workflow-production-4c95.up.railway.app/dashboard/#docs |
| 3 | RoamGem: Google Search Console | 10 min | https://search.google.com/search-console/welcome |
| 4 | RoamGem: INDEXNOW_KEY op Railway | 2 min | https://railway.com/project/b1ed4444-48a6-4e40-ad44-f4142df4f6b2/service/180b3298-1101-43ef-82a7-75e605097d50/variables |
| 5 | RoamGem: Resend-domein herstellen | 10 min | https://resend.com/domains |

Elke regel verdwijnt van Mijn to-do als ze klaar is: A na de eerste betaalde bestelling (de Brain heeft geen
Stripe-sleutel en kan de activatie zelf niet zien), 1-5 met de knop **Klaar**.

---

## A. Crash Explainer: Stripe activeren (20 min)

### Wat we weten (uit de code en de instellingen)

- De Brain (ai-workflow) heeft **geen** Stripe-sleutel: Crash Explainer werkt alleen met betaallinks. Het kan dus niet
  zelf zien of het account geactiveerd is.
- RoamGem heeft een **eigen** Stripe-koppeling (sleutels alleen op de Railway-service `roamgem`), sinds 27 nov
  geverifieerd, met **Managed Payments** (Stripe is daar de verkoper en regelt de btw).
- De 3 betaallinks van Crash Explainer staan in de instellingen en zijn **live**-links (geen `test_` in het adres):
  - Single case $390: https://buy.stripe.com/7sYdR94scbid7Uw6bcfrW00
  - 3-case pack $990: https://buy.stripe.com/8x2bJ1gaU861b6IfLMfrW01
  - 5-case pack $1,450: https://buy.stripe.com/28EcN54scdqlb6I0QSfrW02
  Ze komen uit hetzelfde account (zelfde reeks), maar **welk** account dat is, kan ik van hieruit niet zien.

Waarom dat belangrijk is:
- Stripe: "You must use separate Stripe accounts for projects, websites, or businesses that operate independently"
  (https://docs.stripe.com/get-started/account/multiple-accounts). Anders ziet een advocaat "RoamGem" op zijn
  kaartafschrift, wat tot betwistingen leidt.
- Managed Payments is alleen voor digitale producten (SaaS, software, downloads):
  https://docs.stripe.com/payments/managed-payments. Een animatie op maat voor een advocatenkantoor is een dienst.

### Stappen

1. **Kijk in welk account de links staan.** Open https://dashboard.stripe.com/payment-links. Linksboven staat de naam
   van het account; klik erop om te wisselen. Staan de 3 links (bedragen $390, $990, $1,450) in een account met de naam
   **Crash Explainer**? Ga naar stap 3. Staan ze in het **RoamGem**-account? Ga naar stap 2.
2. **Alleen als ze in RoamGem staan: maak een apart account.** Klik linksboven op de accountnaam → **New account**
   → naam `Crash Explainer` (uitleg: https://docs.stripe.com/get-started/account/multiple-accounts). Je mag dezelfde
   persoon, hetzelfde adres en dezelfde bankrekening gebruiken. Maak in dat nieuwe account de 3 links opnieuw zoals in
   `docs/crash-explainer/STEPS-JARNE.md` stap 4 (https://dashboard.stripe.com/payment-links/create, eenmalig, USD,
   na betaling doorsturen naar `https://crashexplainer.com/crash-explainer/thanks`) en plak ze in dashboard →
   Crash Explainer → Instellingen → bij elk pakket **Stripe-betaallink** → Bewaren. Deactiveer daarna de 3 oude links
   in RoamGem (link openen → **Deactivate**).
3. **Activeer het account.** Open https://dashboard.stripe.com/account/onboarding (staat bovenaan "Activate payments"
   of "Verify your business", dan is het nog niet gedaan). Stripe vraagt
   (https://docs.stripe.com/get-started/account/set-up):
   - **Land en soort bedrijf**: Czech Republic. Soort: individueel/eenmanszaak (zoals je bij RoamGem op 27 nov koos), of
     je bedrijf als je er een hebt. Heb je een **IČO**, vul het in; zo niet, laat Stripe zeggen wat het vraagt. (De
     živnost staat al apart op je lijst.)
   - **Jouw gegevens**: volledige naam, geboortedatum, thuisadres, telefoon, e-mail.
   - **Over het bedrijf**: website `https://crashexplainer.com`; omschrijving bijvoorbeeld (Engels):
     *"Illustrative 2D crash reconstruction animations made to order for personal-injury law firms, delivered as a
     video within 72 hours. Sold per case or in packs of 3 or 5 cases."* Branche: iets als *professional services /
     creative services*.
   - **Publieke gegevens** (de klant ziet ze op zijn afschrift en bonnetje): naam `Crash Explainer`, support-e-mail
     (een van je Crash-mailboxen), telefoon, adres `Na Bitevní pláni 40, 140 00 Praha 4` (zoals op de site), en de
     **statement descriptor**, bv. `CRASHEXPLAINER` (uitleg:
     https://docs.stripe.com/get-started/account/statement-descriptors).
   - **Bankrekening voor uitbetalingen**: je IBAN. De klant betaalt in USD; Stripe zet om naar de munt van je rekening.
   - **ID**: Stripe probeert eerst automatisch. Lukt dat niet, dan vraagt het in Europa **twee documenten**: een bewijs
     van identiteit (paspoort of identiteitskaart) en een bewijs van thuisadres (bv. een recente rekening of
     bankafschrift), in kleur, leesbaar, met dezelfde gegevens als in je account
     (https://support.stripe.com/questions/documents-for-identity-and-home-address-verification;
     lijst per land: https://docs.stripe.com/acceptable-verification-documents). Nakijken duurt tot 24 uur.
4. **Zet tweestapsverificatie aan** (passkey of authenticator-app): https://dashboard.stripe.com/settings/user.
5. **Controle**: open de Single-case-link https://buy.stripe.com/7sYdR94scbid7Uw6bcfrW00 in een privévenster.
   Bovenaan moet **Crash Explainer** staan (niet RoamGem) en je moet een kaart kunnen invullen. Betaal niet zelf $390;
   de regel op Mijn to-do verdwijnt bij de eerste echte betaalde bestelling (dashboard → Crash Explainer → bij de
   bestelling **💳 Betaald**).

---

## RoamGem: 5 stappen deze week

Stripe voor RoamGem staat al live (27 nov, Managed Payments, Plus €9/maand of €59/jaar, Trip pass €4,99; RoamGem meldt
zelf `setup.stripe = true`). Daarvoor hoef je niets meer te doen, behalve stap 1 als bewijs.

Wat **niet** op je lijst staat en waarom:
- **Video's goedkeuren**: RoamGem-video's gaan sinds 12 dec zelf online op YouTube, Instagram en Facebook zodra de
  tweede controle ze goedkeurt (dashboard → Video's → "Zelf plaatsen": alle drie aan). Op 21 dec wachtte er geen enkele
  RoamGem-video op jou. Komt er een op Telegram (afgekeurd door de controle), keur ze daar of op
  https://ai-workflow-production-4c95.up.railway.app/dashboard/#videos goed of af.
- **Bing Webmaster Tools**: staat sinds 5 dec voor roamgem.com.

### 1. Zelf één Trip pass kopen (10 min)

Waarom: vóór we bezoekers sturen, bewijzen dat betalen echt werkt. Er is nog geen echte klantbetaling.

1. Open https://roamgem.com/plan in een privévenster, plan een trip (bv. München → Venetië), klik op de Trip pass €4,99.
2. Betaal met je eigen kaart. Daarna moet de trip volledig opengaan (alle gems, geen slot).
3. Kijk in Stripe (RoamGem-account) of de betaling er staat: https://dashboard.stripe.com/payments
4. Werkt iets niet: screenshot naar Claude. Werkt alles: op die betaling **Refund**, en op Mijn to-do **Klaar**.

### 2. Delen op 3 plekken uit de lanceringskit (30 min)

Waarom: sinds de lancering kwamen er bijna geen bezoekers van buiten (18 dec: 0 gemeten). Deze 3 eerst: geen nieuw
account of weinig ban-risico. Gebruik altijd de link met `utm_…`; de Brain ziet dan per bron wat het oplevert
(RoamGem bewaart de bron sinds 17 dec; uitleg in de roadgem-repo: `docs/roamgem-launch/utm-links.md`).

De teksten staan op het dashboard: https://ai-workflow-production-4c95.up.railway.app/dashboard/#docs

1. **Eigen netwerk** (WhatsApp of mail aan 10-20 mensen; vraag om doorsturen, niet om reviews). Tekst: Docs →
   **RoamGem: testers uitnodigen** (`docs/roamgem-launch/testers.md`). Link:
   `https://roamgem.com/?utm_source=whatsapp&utm_medium=social&utm_campaign=launch`
2. **Facebook-campergroepen NL/BE**: zoek op Facebook "camper", "camperen", "caravan"; stuur eerst de **beheerder** het
   bericht uit Docs → **RoamGem: posts voor de lancering** §8 "Bericht aan de beheerder (NL)" (`docs/roamgem-launch/launch-posts.md`).
   Post pas na een ja (tekst §8 "Post (NL)"), en nooit dezelfde tekst in meerdere groepen op één dag. Link per groep:
   `https://roamgem.com/?utm_source=facebook&utm_medium=social&utm_campaign=launch&utm_content=groep-NAAM`
3. **r/SideProject**: https://www.reddit.com/r/SideProject/ — lees eerst de vastgepinde regels. Tekst §4b in
   "posts voor de lancering". Link:
   `https://roamgem.com/?utm_source=reddit&utm_medium=social&utm_campaign=launch&utm_content=sideproject`

Daarna, als je tijd hebt: Indie Hackers (§7), AlternativeTo (https://alternativeto.net/) en de rest van
Docs → **RoamGem: waar delen** (`docs/roamgem-launch/where-to-share.md`, 32 plekken met regels en tijden). Stuur Claude
welke je deed.

### 3. Google Search Console (10 min, gratis)

Waarom: Google is de grootste bron voor de kostenpagina's (60+ routes in 6 talen). Bing staat er al, Google nog niet.
Een **domeineigendom** (alle pagina's, ook www) kan alleen met een DNS-record; roamgem.com staat bij Cloudflare.
(Bronnen: https://support.google.com/webmasters/answer/34592 en https://support.google.com/webmasters/answer/9008080)

1. Open https://search.google.com/search-console/welcome en log in.
2. Kies links **Domain**, typ `roamgem.com` (zonder https://) → **Continue**.
3. Google toont "Verify domain ownership via DNS record":
   - Staat **Cloudflare** in de lijst: kies het → **Start verification** → log in bij Cloudflare → toestaan. Klaar.
   - Anders: kopieer de waarde `google-site-verification=…`. Open https://dash.cloudflare.com → roamgem.com → **DNS** →
     **Records** → **Add record**: Type `TXT`, Name `@`, Content = die waarde → **Save**. Terug in Google: **Verify**.
     Mislukt het: een dag wachten en opnieuw (Google zegt tot 2-3 dagen). Nakijken of het record er staat:
     https://toolbox.googleapps.com/apps/dig/#TXT/roamgem.com
4. Links **Sitemaps** → typ `sitemap.xml` → **Submit** (dus https://roamgem.com/sitemap.xml).
5. Laat het DNS-record staan, anders vervalt de verificatie. Gegevens verschijnen na een paar dagen.

### 4. INDEXNOW_KEY op Railway (2 min)

Waarom: dan meldt RoamGem bij elke deploy zelf alle nieuwe pagina's aan Bing en de andere IndexNow-zoekmachines (Bing
voedt ook ChatGPT-zoeken). De code staat er al (`roadgem/backend/src/seo/indexNow.ts`, `server.ts`): hij leest
`INDEXNOW_KEY`, toont hem op `https://roamgem.com/<sleutel>.txt` en stuurt een minuut na de start de nieuwe adressen
naar https://api.indexnow.org. De sleutel is geen geheim (hij staat publiek op de site); IndexNow wil 8-128 letters,
cijfers of streepjes (https://www.bing.com/indexnow/getstarted).

1. Open Railway, project **renewed-growth** (RoamGem) → service **roamgem** → **Variables**:
   https://railway.com/project/b1ed4444-48a6-4e40-ad44-f4142df4f6b2/service/180b3298-1101-43ef-82a7-75e605097d50/variables
2. **New Variable**: naam `INDEXNOW_KEY`, waarde `1b14c814ddd288512dff0b75892c0899` (door Claude gemaakt) → **Add**.
3. Klik bovenaan **Deploy** in de balk met de wijzigingen.
4. Controle na de deploy: https://roamgem.com/1b14c814ddd288512dff0b75892c0899.txt toont dezelfde 32 tekens. In Bing
   Webmaster Tools (https://www.bing.com/webmasters) → **IndexNow** zie je de adressen binnenkomen.

### 5. Resend-domein roamgem.com herstellen (10 min)

Waarom: sinds 10 dec staat het domein op **Failed** bij Resend, dus "mail me deze trip" en de aankoopbevestiging met de
triplink komen niet aan (afzender `hello@roamgem.com`). Je mailbox hello@roamgem.com blijft werken: Resend gebruikt alleen
het subdomein `send` en `resend._domainkey`, niet de gewone MX van roamgem.com.
(Bron: https://resend.com/docs/knowledge-base/cloudflare en https://resend.com/docs/dashboard/domains/introduction)

1. Open https://resend.com/domains en klik op **roamgem.com**.
2. Snelste weg: klik **Sign in to Cloudflare** → log in → toestaan. Resend zet de records zelf (Domain Connect).
3. Lukt dat niet, zet ze met de hand: https://dash.cloudflare.com → roamgem.com → **DNS** → **Records** → **Add record**,
   met precies de waarden die Resend toont:
   | Type | Name | Waarde | Extra |
   |---|---|---|---|
   | MX | `send` | `feedback-smtp.<regio>.amazonses.com` (zoals Resend toont) | Priority `10` |
   | TXT | `send` | `v=spf1 include:amazonses.com ~all` | |
   | TXT | `resend._domainkey` | `p=…` (lange waarde uit Resend) | Proxy uit (DNS only) |
   Typ bij **Name** alleen `send` of `resend._domainkey`, **niet** `send.roamgem.com`: Cloudflare plakt het domein er zelf
   achter, en die dubbele naam is de meest voorkomende fout. Staat er al een record met dezelfde naam en een andere
   waarde, verwijder het oude.
4. Terug in Resend: **Verify DNS records** / **Restart verification**. Na een paar minuten: **Verified**.
5. Staat er nog geen `RESEND_API_KEY` op Railway (service roamgem → Variables, link bij stap 4)? Maak er een op
   https://resend.com/api-keys (Sending access, domein roamgem.com), plak hem direct in Railway (nooit in een chat) →
   **Deploy**.

---

Wat Claude ondertussen zelf doet (zonder jou): nieuwe kostenpagina's, video's na de controle, de cijfers per bron
(Brain → Marketing), en de Crash Explainer-mails nakijken voor ze vertrekken.
