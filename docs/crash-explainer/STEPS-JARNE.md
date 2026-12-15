# Crash Explainer: wat jij moet beslissen en doen (15 dec 2026)

Fase 1 staat klaar: 2 demo's, de aanbodpagina met bestelformulier, het zoeken van kantoren en het schrijven van
conceptmails. **Er wordt niets verstuurd en niets gekocht** tot jij de punten hieronder afrondt. Alles staat ook op het
dashboard, pagina **Crash Explainer**:
https://ai-workflow-production-4c95.up.railway.app/dashboard/ (menu Bedrijven → Crash Explainer)

Aanbodpagina (Engels, voor de advocaten): https://ai-workflow-production-4c95.up.railway.app/crash-explainer
Onderzoek met alle bronnen: `docs/crash-explainer/RESEARCH.md`

---

## Stap 1. Kijk de 2 demo's en de aanbodpagina na (10 min)

- Demo 1, afslaan naar links, voorrang niet verleend (43 s), demo 2, kop-staart aan een rood licht (35 s), en sinds
  16 dec demo 3, zijdelingse aanrijding bij wisselen van rijstrook op de snelweg (41 s), en demo 4, door een stopbord
  gereden op een T-kruispunt (42 s). Ze staan op de videoserver; je speelt ze af op de dashboardpagina en op de
  aanbodpagina (elk met een eigen voorbeeldbeeld, geen zwart scherm meer).
- Lees op de aanbodpagina vooral deze beloftes, want jij moet ze nakomen:
  - antwoord binnen **1 werkdag** op een bestelling;
  - levering binnen **72 uur**, 1 correctieronde inbegrepen;
  - bestanden **30 dagen na levering gewist**; nooit een klantvideo als demo zonder schriftelijke toestemming;
  - **betalen bij het bestellen** (jouw keuze, 16 dec): na het formulier gaat het kantoor meteen naar de Stripe-betaallink
    van zijn pakket; nieuwe kantoren kunnen eerst een **gratis preview** (een still uit hun eigen zaak, binnen 24 uur,
    met de betaallink) vragen, alleen bij hun eerste bestelling;
  - **geld terug** als we de animatie niet kunnen leveren of als het kantoor annuleert vóór de eerste draft;
  - ongebruikte zaken van een pakket vervallen na 6 maanden (jouw keuze).
- Klopt iets niet voor jou? Zeg welke zin en ik pas hem aan.

## Stap 2. Beslis: postadres onderaan elke mail (verplicht, CAN-SPAM)

Elke commerciële mail moet een geldig postadres tonen (straat, geregistreerde postbus of een private mailbox bij een
erkende postdienst). Kies één:

| Optie | Kosten | Let op |
|---|---|---|
| A. Adres van je bedrijf (BE of CZ) | $0 | Iedere ontvanger ziet dit adres |
| B. Virtueel adres in de VS, bv. iPostal1 (https://ipostal1.com/) | ongeveer $9,99-14,99 per maand | Vertrouwder voor Amerikaanse kantoren; ID-controle bij aanmelding |

Daarna: dashboard → Crash Explainer → Instellingen → **Postadres** invullen → Bewaren.
(Zolang dit leeg is, staat in elke conceptmail `[BUSINESS POSTAL ADDRESS - Jarne fills this in]` en kan er niets weg.)

## Stap 3. 2 verzenddomeinen + 3 mailboxen kopen en instellen (jij keurde dit goed op 15 dec)

Plan (15 dec): ongeveer **150 mails per dag** naar advocatenkantoren, eerst VS, daarna VK, Ierland en Canada
(landentabel: `docs/crash-explainer/COUNTRIES.md`). Daarvoor **3 mailboxen op 2 aparte domeinen**, max. 50 koude mails
per mailbox per dag, opgewarmd over 3 à 4 weken: dag 1 = 10 per mailbox (30 samen), werkdag 25 = 50 per mailbox
(150 samen). Nooit vanaf roamgem.com of een ander hoofddomein.

**Waarom Google Workspace en niet Zoho:** Zoho's gebruiksbeleid verbiedt uitdrukkelijk promotionele, marketing- en
geautomatiseerde mails vanuit Zoho Mail; ze blokkeren zulke accounts zonder terugbetaling
(https://www.zoho.com/mail/help/usage-policy.html). Google Workspace verbiedt "unsolicited bulk commercial email"
(https://workspace.google.com/terms/use_policy/); onze mails zijn persoonlijk, laag volume (max. 50 per mailbox per dag,
ver onder Google's limiet van 2.000), met afmeldlink en automatische pauze. Een klein risico op schorsing blijft: dat
is waarom het op aparte domeinen gebeurt.

Links die ik niet zelf kon openen (de hulppagina's van Google voor MX, SPF en DMARC) staan er niet in; de knoppen en
waarden hieronder komen uit Google's en Cloudflare's eigen documentatie zoals die op 15 dec gevonden werd. Wijkt een
scherm af, zeg het me en ik geef de hele verbeterde lijst in één keer.

Doe alles in deze volgorde. Totaal ongeveer 1 uur, plus wachten op DNS (meestal minuten, soms tot 48 uur).

### 3a. Twee domeinen kopen bij Cloudflare (je hebt al een account)

1. Kies 2 namen die bij Crash Explainer passen, bv. `getcrashexplainer.com` en `crashexplainer.co` (.com is het
   veiligst). Kies geen naam die op een ander bedrijf lijkt.
2. Open https://dash.cloudflare.com → links **Domain Registration** → **Register Domains**
   (uitleg: https://developers.cloudflare.com/registrar/get-started/register-domain/). Je e-mailadres bij Cloudflare
   moet geverifieerd zijn.
3. Zoek de eerste naam. Staat hij niet in de lijst, dan is hij niet vrij. Klik **Purchase**, vul de contactgegevens in
   (worden afgeschermd waar het register dat toelaat), betaal. Herhaal voor de tweede naam.
4. Cloudflare zet voor elk domein meteen de DNS klaar. Je vindt ze terug onder **Account Home** → het domein → **DNS** →
   **Records**. Daar komen alle records van stap 3b.

### 3b. Google Workspace: 1 abonnement, 3 gebruikers, 2 domeinen

1. Start op https://workspace.google.com/pricing → **Business Starter** → **Get started**. Kies "ik heb al een domein"
   en geef **domein 1** op. Maak de eerste gebruiker, bv. `jarne@domein1`.
2. **Domein 1 bevestigen:** Google toont een TXT-record (`google-site-verification=...`). In Cloudflare: domein 1 →
   DNS → Records → **Add record**: Type `TXT`, Name `@`, Content = die waarde → **Save**. Terug in Google: **Verify**.
   (Biedt Google aan om "in te loggen bij Cloudflare" en het zelf te zetten, dan mag dat ook.)
3. **Mail ontvangen (MX), domein 1:** Add record: Type `MX`, Name `@`, Mail server `smtp.google.com`, Priority `1`
   (zo staat het nu in Google's instelhulp; toont Google je iets anders, neem dan exact wat Google toont). Verwijder
   andere MX-records als die er staan.
4. **Domein 2 toevoegen:** https://admin.google.com → **Account** → **Domains** → **Manage domains** → **Add a domain**
   → domein 2 → kies **Secondary domain** → bevestig het met een TXT-record in Cloudflare (domein 2) zoals in stap 2 en
   zet daar ook het MX-record van stap 3.
5. **Twee gebruikers erbij:** https://admin.google.com → **Directory** → **Users** → **Add new user**: een tweede op
   domein 1 (bv. `hello@domein1`) en één op domein 2 (bv. `jarne@domein2`). Dat zijn 3 licenties.
6. **SPF, per domein:** Add record: Type `TXT`, Name `@`, Content `v=spf1 include:_spf.google.com ~all`
   Maar één SPF-record per domein (bestaat er al een, pas dat aan in plaats van een tweede te maken).
7. **DKIM, per domein:** https://admin.google.com → **Apps** → **Google Workspace** → **Gmail** → **Authenticate
   email** → kies het domein → **Generate new record** (2048 bit, prefix `google`) → kopieer. In Cloudflare: Add record:
   Type `TXT`, Name `google._domainkey`, Content = de lange waarde → Save. Terug in Google: **Start authentication**.
   Kan tot 48 uur duren (uitleg: https://support.google.com/a/answer/174124).
8. **DMARC, per domein:** Add record: Type `TXT`, Name `_dmarc`, Content
   `v=DMARC1; p=none; rua=mailto:jarne@domein1`. Na 2 weken
   zonder problemen zet ik je eraan om `p=none` te veranderen in `p=quarantine`.
9. **Controle:** stuur vanuit elke mailbox een mail naar je eigen Gmail, open hem → ⋮ → **Show original**: SPF, DKIM
   en DMARC moeten alle drie **PASS** zijn. Stuur me een screenshot als er iets anders staat.

### 3c. App-wachtwoorden (zodat de Brain kan versturen en bounces lezen)

Per gebruiker (log in als die gebruiker):
1. Zet 2-stapsverificatie aan: https://myaccount.google.com/signinoptions/two-step-verification
   (staat het grijs: https://admin.google.com → **Security** → **Authentication** → **2-step verification** →
   "Allow users to turn on 2-Step Verification" aanvinken).
2. Maak een app-wachtwoord: https://myaccount.google.com/apppasswords → naam `Brain` → **Create**. Je krijgt 16
   tekens. **Nooit in een chat, mail of Telegram plakken.** Alleen in Railway (stap 3d).
3. IMAP staat in Workspace standaard aan (Gmail → ⚙ → **See all settings** → **Forwarding and POP/IMAP**).

### 3d. Variabelen op Railway (de wachtwoorden staan alleen daar)

Railway: https://railway.com/dashboard → project → dienst **ai-workflow** → **Variables** → **New Variable**, deze 9:

| Naam | Waarde |
|---|---|
| `CRASH_SMTP_HOST` | `smtp.gmail.com` |
| `CRASH_SMTP_PORT` | `465` |
| `CRASH_IMAP_HOST` | `imap.gmail.com` |
| `CRASH_MB1_USER` / `CRASH_MB1_PASS` | adres en app-wachtwoord van mailbox 1 |
| `CRASH_MB2_USER` / `CRASH_MB2_PASS` | mailbox 2 |
| `CRASH_MB3_USER` / `CRASH_MB3_PASS` | mailbox 3 |

Dan **Deploy** in de balk met *staged changes*, en zet de drie `..._PASS`-variabelen op **Seal** (⋮ → Seal; uitleg:
https://docs.railway.com/variables#sealed-variables).

### 3e. Mailboxen in de Brain zetten

Dashboard → Crash Explainer → blok **Verzenden en opwarmen** → **Mailbox toevoegen**, drie keer. Je vult alleen
**namen** van variabelen in (de velden staan al op `CRASH_SMTP_HOST`, `CRASH_SMTP_PORT`, `CRASH_IMAP_HOST`), plus
`CRASH_MB1_USER` / `CRASH_MB1_PASS` enz. Laat **Eerste opwarmdag** leeg tot stap 3b.9 PASS gaf; vul dan de eerstvolgende
werkdag in (JJJJ-MM-DD). De kolom "Variabelen" moet ✅ tonen.

## Stap 4. Drie Stripe-betaallinks: 1 zaak $390, pakket van 3 $990, pakket van 5 $1.450

Sinds 15 dec verkoopt de pagina drie pakketten (jouw idee: een advocaat met meerdere zaken krijgt een lagere prijs per
zaak). Elk pakket heeft een eigen betaallink; een kaart zonder link stuurt de klant naar het bestelformulier met dat
pakket gekozen, dus je kunt ze één voor één toevoegen.

| Pakket | Prijs | Per zaak | Instelling op het dashboard |
|---|---|---|---|
| Single case | $390 | $390 | Pakket: Single case → Stripe-betaallink |
| 3-case pack | $990 | $330 | Pakket: 3-case pack → Stripe-betaallink |
| 5-case pack | $1,450 | $290 | Pakket: 5-case pack → Stripe-betaallink |

Namen, aantallen en prijzen pas je aan in dezelfde blokken (dashboard → Crash Explainer → Instellingen); de pagina en
het formulier volgen vanzelf. Verander je een prijs, maak dan ook een nieuwe betaallink met die prijs.

1. Beslis of dit via je gewone Stripe-account gaat. Let op: RoamGem gebruikt Stripe **Managed Payments** (Stripe is daar
   de verkoper); dat is bedoeld voor software en digitale producten, niet voor een dienst op maat aan advocaten.
   Waarschijnlijk is een gewone betaallink op je eigen (geverifieerde) account nodig. Ik zoek de juiste weg uit als je
   dit kiest.
2. Maak drie betaallinks op https://dashboard.stripe.com/payment-links/create, elk eenmalig (geen abonnement), in **USD**:
   - product "Illustrative crash animation (1 case)", prijs **$390**;
   - product "Illustrative crash animations, 3-case pack", prijs **$990**;
   - product "Illustrative crash animations, 5-case pack", prijs **$1,450**.
3. Zet bij elke link onder **After payment** (Na betaling) "Don't show confirmation page" en de doorverwijzing naar
   `https://crashexplainer.com/crash-explainer/thanks` (een bedankpagina op onze site).
   Plak daarna elke link (begint met `https://buy.stripe.com/`) in dashboard → Crash Explainer → **Instellingen**, in het
   blok van dat pakket bij **Stripe-betaallink** → **Bewaren**. Het bestelformulier stuurt het kantoor dan na het
   versturen meteen naar die link, met het nummer van de bestelling als `client_reference_id` (je ziet het in Stripe bij
   de betaling) en hun e-mailadres al ingevuld. Zie je de betaling in Stripe, klik dan bij die bestelling op het
   dashboard op **💳 Betaald** (met de hand; er is nog geen webhook voor Crash Explainer).
   (De oude instelling "Stripe-betaallink ($390)" is nu die van Single case; een link die er al stond, blijft staan.)
4. Een pakket gebruikt "credits": de klant stuurt 1 of meer zaken mee met de bestelling en de rest binnen 6 maanden via
   een privélink. Die link staat op de bevestigingspagina van de klant en bij de bestelling op het dashboard (**Link om
   zaken toe te voegen**): zet hem in je antwoordmail. Elke zaak heeft zijn eigen 72 uur, vanaf het moment dat jij bij
   die zaak op **Aanvaard** klikt (na de betaling, of als een latere zaak van een betaald pakket binnenkomt).
5. Controle: dashboard → **Mijn to-do** → Crash Explainer: de regel "Stripe-betaallink voor …" van elk pakket verdwijnt
   zodra de link bewaard is.
Kost: alleen Stripe's normale kost per betaling (https://stripe.com/pricing).

## Stap 5. De eerste 10 e-mails nakijken (je zei: "eerst de eerste paar zelf bekijken")

1. Dashboard → Crash Explainer → **🔎 25 leads zoeken** (gratis; kantoren uit OpenStreetMap + hun eigen site, alleen
   info@/intake@-adressen die het kantoor zelf publiceert). Na een paar minuten vernieuwen.
2. **✍️ 10 concepten schrijven** (goedkoop model, een paar cent, binnen het dagbudget).
3. Je krijgt op Telegram **één** goedkeuring met een kaart per mail (kantoor, onderwerp, volledige tekst). Ook te zien
   bij Beslissingen en op de Crash Explainer-pagina.
4. **Goedkeuren verstuurt niets**: de mails worden "goedgekeurd" en wachten tot stap 2 en 3 klaar zijn.
   Afwijzen = zeg wat er anders moet, ik pas de schrijfregels aan.

## Stap 6. Zet verzenden aan (pas na stap 2, 3 en 5)

1. Keur de eerste 10 concepten goed (stap 5). Daarna worden nieuwe concepten die elke controle doorstaan vanzelf
   goedgekeurd; een concept dat een controle mist, komt nog altijd bij jou.
2. Dashboard → Crash Explainer → **Instellingen** → vink **Verzenden aan** aan → Bewaren.
3. Het blok **Verzenden en opwarmen** toont "Waarom er niets vertrekt". Pas als die lijst leeg is, verstuurt de Brain:
   elke 5 minuten hoogstens 1 mail per mailbox, alleen maandag tot vrijdag tussen 9 en 17 uur bij de ontvanger (Texas,
   Londen, Toronto ...), met willekeurige tussenpozen, volgens de curve (grafiek "gepland tegen verstuurd").
4. Automatische pauze: meer dan 3% harde bounces, één spamklacht of 3 fouten van Google pauzeren die mailbox (en het
   domein); meer dan 5% bounces in totaal pauzeren alles. Dan krijg je **één** Telegram-bericht; al de rest staat in het
   ochtend- of avondoverzicht.
5. Eén keer per dag (of als je wil): **📥 Bounces/antwoorden verwerken**. Antwoorden van kantoren lees en beantwoord je
   zelf in Gmail; de AI-antwoordstap blijft uit.

Wat in elke mail staat: je naam, Crash Explainer, je postadres, een afmeldlink met één klik (ook als
`List-Unsubscribe`-kop) en "reply unsubscribe"; platte tekst, geen tracking. Afgemeld = nooit meer een mail.

## Stap 7. Bescherming van de dossierbestanden (vóór de eerste bestelling)

Je vroeg: "dat dat beschermd is en dat we dat mogen krijgen". Het volledige antwoord met bronnen staat in
`docs/crash-explainer/DATA-PROTECTION.md`. Kort: een Amerikaans kantoor **mag** ons de stukken geven, als wij een
schriftelijke vertrouwelijkheidsbelofte en redelijke beveiliging bieden (dat staat nu in onze documenten) en het
kantoor zelf toestemming van de cliënt vraagt waar zijn staat dat eist (dat bevestigt het kantoor in het formulier).
Wij zijn in de EU, dus de GDPR geldt voor ons als "verwerker" van het kantoor. HIPAA geldt normaal niet; we vragen
toch om **geen medische dossiers** te sturen.

Wat al gebouwd is: drie aparte vinkjes in het formulier (mag delen / medisch en onnodige gegevens verwijderd /
voorwaarden aanvaard, met versie en tijdstip), bestanden alleen versleuteld bewaard (AES-256-GCM), nooit naar een
AI-model, elke toegang gelogd, automatisch gewist 30 dagen na levering, en een knop "🗑 Bestanden nu wissen".
De drie documenten (Engels, concept):
- Voorwaarden: https://ai-workflow-production-4c95.up.railway.app/crash-explainer/terms
- Vertrouwelijkheid en gegevensverwerking: https://ai-workflow-production-4c95.up.railway.app/crash-explainer/confidentiality
- Privacy: https://ai-workflow-production-4c95.up.railway.app/crash-explainer/privacy
(online na de volgende deploy)

### 7a. De sleutel `CRASH_FILES_KEY` maken en op Railway zetten (5 min)

Zonder deze sleutel weigert de Brain elk dossierbestand te downloaden of te bewaren; de dashboardpagina zegt dat ook.
**Plak de sleutel nooit in een chat, mail of Telegram.**

1. Maak de sleutel op je eigen computer. Mac (Terminal):
   ```
   openssl rand -base64 32
   ```
   Windows (PowerShell):
   ```
   $b = New-Object byte[] 32; [Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($b); [Convert]::ToBase64String($b)
   ```
   Je krijgt één regel van 44 tekens die eindigt op `=`. Bewaar hem ook in je wachtwoordbeheerder (kwijt = de
   bewaarde bestanden zijn onleesbaar; dat is niet erg, ze zijn toch tijdelijk).
2. Open Railway: https://railway.com/dashboard → je project → de dienst **ai-workflow** → tabblad **Variables**.
3. Klik **New Variable**. Naam: `CRASH_FILES_KEY`, waarde: de regel uit stap 1. Klik **Add**.
4. Bovenaan verschijnt een balk met *staged changes*: klik **Deploy** (via "Details" zie je eerst wat er verandert).
5. Extra veilig (aangeraden): klik bij `CRASH_FILES_KEY` op het menu met de 3 puntjes → **Seal**. Daarna is de
   waarde nergens meer zichtbaar, ook niet voor jou in Railway (wel gewoon bruikbaar voor de Brain).
   Uitleg Railway: https://docs.railway.com/variables#sealed-variables
6. Controle: dashboard → Bedrijven → Crash Explainer → blok "Bestellingen en dossierbestanden" zegt
   "🔑 Sleutel CRASH_FILES_KEY: in orde".

Eén ding om na te kijken in Railway: staan **volume backups** aan voor het volume van de Brain? Dan blijft een gewist
bestand (versleuteld) in een backup tot die verloopt. Zie https://docs.railway.com/volumes/backups. Zeg me wat je
ziet; ik pas de tekst of de instelling aan.

### 7b. Bedrijfsnaam en adres invullen

Dashboard → Crash Explainer → Instellingen → **Postadres**: zet er je **bedrijfsnaam, straat, postcode, stad, land**
(en btw-nummer of IČO als je dat hebt). Dit komt onderaan de aanbodpagina, in de drie documenten (wie de
contractpartij is en welke toezichthouder: Tsjechië of België) en onderaan elke mail. Zolang het leeg is, staat er
`[BUSINESS ADDRESS - to be filled in]`.

### 7c. Geen jurist (Jarne, 15 dec)

Jarne kiest ervoor de documenten zelf te gebruiken, zonder review door een jurist. Ze staan daarom zonder
"Draft"-vermelding online. Wordt de dienst groter of komt er een geschil, dan kan dat later alsnog.

Daarnaast nog voor de eerste bestelling (doe ik zodra je groen licht geeft): nakijken of Railway een
verwerkersovereenkomst (DPA) heeft en in welke regio de data staat, en de e-mailaanbieder in de documenten invullen
zodra je die kiest (stap 3).

## Later: antwoorden door een AI (staat klaar, uit)

Afmeldingen worden altijd meteen herkend en verwerkt. Het AI-deel (antwoord indelen in geïnteresseerd / vraag / geen
interesse / afmelden en een antwoord voorstellen dat jij goedkeurt) staat uit tot jij de eerste antwoorden zelf gelezen
hebt.

---

### Kosten op een rij (prijzen van 15 dec 2026; controleer bij het afrekenen)

| Wat | Per maand | Per jaar | Bron |
|---|---|---|---|
| 2 domeinen (.com) bij Cloudflare, zonder winstmarge | ongeveer €1,60 | ongeveer €18-20 (2 × ~$10,46) | https://www.cloudflare.com/products/registrar/ |
| Google Workspace Business Starter, 3 gebruikers, jaarcontract | €20,40 (3 × €6,80) | €244,80 | https://support.google.com/a/answer/1247360 |
| of: zelfde, maandelijks opzegbaar (Flexible) | €24,30 (3 × €8,10) | €291,60 | idem |
| Postadres | €0 (eigen adres) of ongeveer $10-15 (iPostal1) | €0 of ongeveer €110-165 | https://ipostal1.com/ |
| Verzendtool (Smartlead/Instantly) | niet nodig: de Brain verstuurt zelf | €0 | |
| Conceptmails (AI) | een paar euro bij 150 per dag | | budget in de Brain |
| Stripe | alleen per betaling | | https://stripe.com/pricing |
| **Totaal (jaarcontract, eigen adres)** | **ongeveer €22** | **ongeveer €265** | |

Google geeft soms een introductiekorting (bv. 50% de eerste maanden); reken op de gewone prijs. Een proefaccount mag
500 mails per dag sturen, ruim genoeg voor ons.
