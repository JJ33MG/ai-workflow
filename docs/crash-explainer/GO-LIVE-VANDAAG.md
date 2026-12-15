# Crash Explainer vandaag live: alles in één lijst (15 dec 2026)

De website staat al live op https://crashexplainer.com. Wat nog nodig is om te kunnen mailen en betaald te worden,
in deze volgorde. Totaal ongeveer 1 uur. **Plak nooit een wachtwoord of sleutel in de chat**: die gaan alleen naar
Railway.

Dashboard: https://ai-workflow-production-4c95.up.railway.app/ → pagina **Crash Explainer**.
Railway: https://railway.com/project/d5f822b2-7c70-4d4d-b4e2-266f0b43fcca → service **ai-workflow** → **Variables**.

---

## 1. Postadres en bestandssleutel (5 min)

**Postadres** (wettelijk verplicht onder elke mail in de VS):
1. Dashboard → **Crash Explainer** → blok **Instellingen** → veld **Postadres in elke mail**.
2. Vul een adres in (je eigen adres mag) → **Bewaren**.

**Bestandssleutel `CRASH_FILES_KEY`** (zonder die sleutel weigert de site dossierbestanden van advocaten):
1. Open **PowerShell** en plak:
   ```
   $b = New-Object byte[] 32; [Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($b); [Convert]::ToBase64String($b)
   ```
2. Kopieer de regel die verschijnt (44 tekens, eindigt op `=`) en bewaar hem ook in je wachtwoordbeheerder.
3. Railway → **ai-workflow** → **Variables** → **New Variable** → naam `CRASH_FILES_KEY`, waarde = die regel → **Add**.
4. Klik bovenaan **Deploy**. Daarna bij de variabele ⋮ → **Seal**.

## 2. Mailbox op crashexplainer.com (30 min)

Om vandaag nog te kunnen starten: **Google Workspace Business Starter** (werkt meteen met wat gebouwd is; de eerste
14 dagen zijn gratis, daarna ongeveer €6,80/maand bij jaarbetaling of €8,10 maandelijks). Overstappen naar Microsoft
(€3,50/maand) kan later; daarvoor bouw ik dan een Microsoft-koppeling.

**2a. Account maken**
1. Open https://workspace.google.com/pricing → **Business Starter** → **Get started** (start de proefperiode).
2. Kies dat je al een domein hebt en vul `crashexplainer.com` in.
3. Maak je gebruiker, bijvoorbeeld `jarne@crashexplainer.com` (of `hello@crashexplainer.com`).

**2b. Domein bevestigen en mail laten aankomen**
Alles in Cloudflare: https://dash.cloudflare.com → **crashexplainer.com** → **DNS** → **Records** → **Add record**.
Zet bij elk record hieronder de **Proxy status** op **DNS only** (grijs wolkje) als die keuze er staat.
1. **Bevestigen:** Google toont een TXT-waarde (`google-site-verification=...`). In Cloudflare: Type `TXT`, Name `@`,
   Content = die waarde → **Save**. Terug in Google: **Verify**. (Biedt Google aan om zelf in te loggen bij Cloudflare,
   dan mag dat ook.)
2. **Mail ontvangen:** Type `MX`, Name `@`, Mail server `smtp.google.com`, Priority `1` → **Save**. Toont Google iets
   anders, neem exact wat Google toont.
3. **SPF:** Type `TXT`, Name `@`, Content `v=spf1 include:_spf.google.com ~all` → **Save**.
4. **DKIM:** open https://admin.google.com → **Apps** → **Google Workspace** → **Gmail** → **Authenticate email** →
   **Generate new record** (2048 bit) → kopieer de lange waarde. In Cloudflare: Type `TXT`, Name `google._domainkey`,
   Content = die waarde → **Save**. Terug in Google: **Start authentication** (kan tot 48 uur duren, meestal minuten).
5. **DMARC:** Type `TXT`, Name `_dmarc`, Content `v=DMARC1; p=none; rua=mailto:jarne@crashexplainer.com` → **Save**
   (vervang het adres door je eigen nieuwe adres).
6. **Controle:** stuur vanuit de nieuwe mailbox een mail naar je gewone Gmail → open hem → ⋮ → **Show original**.
   **SPF, DKIM en DMARC moeten alle drie PASS zijn.** Stuur me daar een screenshot van.

**2c. App-wachtwoord voor de Brain**
1. Log in met de nieuwe mailbox. Zet tweestapsverificatie aan:
   https://myaccount.google.com/signinoptions/two-step-verification
   (Grijs? https://admin.google.com → **Security** → **Authentication** → **2-step verification** → "Allow users to turn
   on 2-Step Verification" aanvinken.)
2. Maak een app-wachtwoord: https://myaccount.google.com/apppasswords → naam `Brain` → **Create** → 16 tekens.
3. Railway → **ai-workflow** → **Variables** → voeg toe (5 variabelen):

| Naam | Waarde |
|---|---|
| `CRASH_SMTP_HOST` | `smtp.gmail.com` |
| `CRASH_SMTP_PORT` | `465` |
| `CRASH_IMAP_HOST` | `imap.gmail.com` |
| `CRASH_MB1_USER` | je nieuwe adres, bv. `jarne@crashexplainer.com` |
| `CRASH_MB1_PASS` | het app-wachtwoord (16 tekens, zonder spaties) |

4. **Deploy**, en daarna `CRASH_MB1_PASS` → ⋮ → **Seal**.

**2d. Mailbox in de Brain zetten**
Dashboard → **Crash Explainer** → blok **Verzenden en opwarmen** → **Mailbox toevoegen of wijzigen**: **Adres** = je
nieuwe adres, **Afzendernaam** bv. `Jarne · Crash Explainer`, **Naam variabele gebruiker** = `CRASH_MB1_USER`,
**Naam variabele app-wachtwoord** = `CRASH_MB1_PASS` (SMTP-host, -poort en IMAP-host staan al goed; de IMAP-velden voor
gebruiker en wachtwoord mag je leeg laten of dezelfde namen geven). **Eerste opwarmdag**: de eerstvolgende werkdag nadat 2b.6 drie keer PASS gaf. De kolom "Variabelen" moet ✅
tonen.

## 3. Betalen via Stripe (20 min)

**Welk Stripe-account?** RoamGem gebruikt Stripe Managed Payments (Stripe is daar de verkoper van software). Crash
Explainer is een dienst op maat aan advocaten: maak er daarom een **apart Stripe-account** voor onder je bestaande
login, met een eigen bedrijfsomschrijving. Dat is gratis en houdt RoamGem en Crash Explainer gescheiden.
1. https://dashboard.stripe.com → linksboven op je accountnaam → **+ New account** (of **Create account**) → naam
   `Crash Explainer`.
2. Activeer het: **Settings** → **Business** → vul in: land, bedrijfstype (eenmanszaak/particulier of je bedrijf),
   website `https://crashexplainer.com`, omschrijving bv. *"Illustrative 2D/3D animations of traffic collisions for
   personal-injury law firms, delivered as MP4 files."*, je bankrekening voor uitbetalingen en je identiteit.
   Stripe vraagt soms een paar dagen voor de controle; betaallinks maken kan al meteen.
3. Maak drie betaallinks op https://dashboard.stripe.com/payment-links/create (eenmalig, **USD**, geen abonnement):
   - **Illustrative crash animation (1 case)** — **$390**
   - **Illustrative crash animations, 3-case pack** — **$990**
   - **Illustrative crash animations, 5-case pack** — **$1,450**
   Bij elke link, tab **After payment**: kies **Don't show confirmation page** → redirect naar
   `https://crashexplainer.com/crash-explainer/thanks` → **Create link**.
4. Plak elke link (begint met `https://buy.stripe.com/`) in dashboard → **Crash Explainer** → **Instellingen** → het
   blok van dat pakket → **Stripe-betaallink** → **Bewaren**.
5. Een betaling zie je in Stripe (met het bestelnummer als `client_reference_id`). Klik dan bij die bestelling op het
   dashboard op **💳 Betaald**.

## 4. Eerste mails (10 min, na stap 2)

1. Dashboard → **Crash Explainer** → blok **Leads en e-mails** → **🔎 25 leads zoeken** (Amerikaanse letselschadekantoren, alleen hun algemene adres).
2. **✍️ 10 concepten schrijven** → je krijgt ze op Telegram en op het dashboard. Lees ze, keur goed of pas aan.
3. Zet **Verzenden** aan (blok **Verzenden en opwarmen**). De Brain stuurt dan op werkdagen tussen 9 en 17 uur (tijd van de
   ontvanger), beginnend met 10 per dag, en bouwt in ongeveer 5 weken op. Bij te veel bounces of een spammelding
   pauzeert hij vanzelf en krijg je één bericht.

## Klaar?

Dashboard → **Mijn to-do** → groep Crash Explainer moet leeg zijn. Stuur me bij twijfel een screenshot; wijkt een scherm
af van deze lijst, dan zoek ik het uit en geef ik je de hele verbeterde lijst in één keer.
