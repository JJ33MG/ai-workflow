# PlotFlight: eigen mailbox hello@plotflight.com (Google Workspace)

Nagekeken op 25 dec 2026 in de officiële hulp van Google (bronnen onderaan). Wat ik niet zelf op het scherm kon zien,
staat er als **niet geverifieerd** bij. Wijkt een scherm af van wat hier staat: stuur een schermafbeelding in de chat
en klik niet verder.

**Kort:** jij doet 6 dingen bij Google en 1 in Railway (samen ongeveer 40 minuten, verspreid over 2 tot 4 dagen omdat
Google ons laat wachten). Alle DNS-records zetten wij zelf in Cloudflare. Jij komt nooit in de DNS.

**Wat je ons in de chat stuurt:** twee codes die Google je toont (de bevestigingscode van het domein en de
DKIM-sleutel). Die zijn niet geheim.
**Wat je nooit in de chat zet:** het wachtwoord van de mailbox en het app-wachtwoord. Het wachtwoord hou je zelf, het
app-wachtwoord gaat alleen in Railway (stap 7).

---

**Stand 28 dec, 16:52:** stap 1 is gedaan en Google zette zelf alles in Cloudflare (bevestigingscode, MX, SPF en de
DKIM-sleutel); wij voegden DMARC toe. Stap 2 vervalt. Nog te doen: nakijken of Gmail aanstaat (stap 3, punt 2) en of
DKIM gestart is (stap 5, punt 7), daarna stap 6 en 7.

## A. Wat jij doet

### Stap 1. Aanmelden bij Google Workspace Business Starter (10 min)

1. Open **eerst een incognitovenster** (Ctrl + Shift + N in Chrome). Open daarin
   https://workspace.google.com/business/signup/welcome?sku=businessstarter
   Ben je ingelogd met je eigen Gmail, dan toont Google "Upgrade uw Google-account" (gezien op 28 dec). Klik daar niet
   op de blauwe knop: dat zet je persoonlijke Gmail om, en maakt geen nieuw account hello@plotflight.com.
2. Scherm **Let's get started**: vul bij **Business name** `PlotFlight` in en kies bij **Region** `Czechia`.
   (Dit scherm is nagekeken.)
3. De schermen daarna vragen, volgens Google's eigen hulp, het volgende. De precieze knopteksten van deze schermen zijn
   **niet geverifieerd**:
   - je naam en een **e-mailadres dat niet op plotflight.com eindigt** (Google gebruikt het alleen als je niet meer
     kunt inloggen; neem het adres dat je ook voor de andere bedrijfsaccounts gebruikt);
   - of je al een domein hebt: kies dat je een **bestaand domein** gebruikt en vul `plotflight.com` in. Koop geen
     nieuw domein;
   - je **gebruikersnaam**: `hello` (dat wordt hello@plotflight.com) en een wachtwoord dat je zelf kiest en bewaart;
   - je **betaalkaart**. Google vraagt die meteen, maar rekent niets aan tijdens de eerste 14 dagen.
4. Kies bij het betaalplan **Flexible Plan** (per maand opzegbaar), niet Annual. Zie "Kosten" onderaan.

Zeg in de chat: "stap 1 klaar".

### Stap 2. De bevestigingscode van het domein ophalen (3 min)

1. Open https://admin.google.com/ac/domains/manage (inloggen als hello@plotflight.com).
2. Klik bij plotflight.com op **Verify domain**, dan **Get started**.
3. Google vraagt waar je domein staat. Kies **My domain uses a different host** en klik **Continue**. (Kies niet
   Cloudflare: dan kan Google vragen om zelf in te loggen bij Cloudflare, en de DNS doen wij.)
4. Bij "TXT record" staat een **Value** die begint met `google-site-verification=`. Kopieer die hele regel en stuur
   hem in de chat. Laat het tabblad open.

Wij zetten de code in Cloudflare en zeggen "staat erin".

### Stap 3. Bevestigen en Gmail aanzetten (5 min)

1. Ga terug naar het tabblad van stap 2, vink **Come back here and confirm...** aan en klik **Confirm**.
   Zegt Google dat het domein nog niet bevestigd is: wacht 10 minuten en probeer opnieuw (Google zegt zelf dat het tot
   72 uur kan duren; bij Cloudflare gaat het meestal binnen enkele minuten).
2. Klik daarna op **Activate Gmail** en volg het scherm. Het MX-record waar Google om vraagt, hebben wij op dat moment
   al gezet. Staat de knop er niet meer: open https://admin.google.com/ac/domains/manage en klik daar
   **Activate Gmail** naast plotflight.com. (De schermen binnen deze wizard zijn **niet geverifieerd**.)

Zeg in de chat: "Gmail staat aan" en het uur. Vanaf nu komen antwoorden op hello@plotflight.com binnen op
https://mail.google.com.

### Stap 4. Wachten: 24 tot 72 uur

Google laat de DKIM-sleutel pas maken 24 tot 72 uur nadat Gmail is aangezet. Probeer je het vroeger, dan krijg je een
foutmelding. Wij zetten een herinnering en zeggen wanneer je stap 5 kunt doen.

### Stap 5. De DKIM-sleutel maken en doorsturen (5 min)

1. Open https://admin.google.com/ac/appsettings/740348119625 (dat is Admin console → **Apps** → **Google Workspace** →
   **Gmail**).
2. Klik **Authenticate email**.
3. Kies bij **Selected domain** `plotflight.com`.
4. Klik **Generate New Record**. Laat de sleutellengte op **2048** en de prefix op **google** staan. Klik **Generate**.
5. Kopieer de twee waarden die je ziet, **DNS Host name (TXT record name)** en **TXT record value**, en stuur ze in de
   chat.
6. Klik nog **niet** op **Start authentication**.

Wij zetten de sleutel in Cloudflare en zeggen "staat erin". Daarna:

7. Terug op dezelfde pagina: klik **Start authentication**. Bovenaan moet komen te staan:
   **Authenticating email with DKIM**. (De pagina kan tot 48 uur de melding "You must update the DNS records for this
   domain" blijven tonen; dat mag je negeren.)

### Stap 6. Tweestapsverificatie aanzetten en een app-wachtwoord maken (10 min)

De Brain logt in op de mailbox met een app-wachtwoord (geen OAuth). Zo'n wachtwoord bestaat alleen als
tweestapsverificatie aanstaat.

1. Open https://myaccount.google.com/signinoptions/two-step-verification (ingelogd als hello@plotflight.com) en zet
   tweestapsverificatie aan met je telefoon.
2. Open https://myaccount.google.com/apppasswords, geef als naam `Brain` en klik **Create**. Je krijgt een code van 16
   letters. Kopieer hem; je ziet hem maar één keer.
3. Controleer dat andere programma's de mailbox mogen lezen: open https://admin.google.com/ac/apps/gmail/enduseraccess,
   scrol naar **POP and IMAP access**: **Enable IMAP access for all users** moet aangevinkt zijn met
   **Allow any mail client**. Zo niet: aanvinken en **Save**. (Of dit bij een nieuw account standaard aanstaat, is
   **niet geverifieerd**.)

Als de pagina van punt 1 of 2 zegt dat de instelling niet beschikbaar is: open https://admin.google.com/ac/security/2sv
(Admin console → **Security** → **Authentication** → **2-step verification**), vink
**Allow users to turn on 2-Step Verification** aan, **Save**, en probeer opnieuw. (Standaardwaarde bij een nieuw
account: **niet geverifieerd**.)

### Stap 7. Het app-wachtwoord in Railway zetten (2 min)

1. Open Railway → project van de Brain → service **ai-workflow** → **Variables** → **New Variable**.
2. Naam: `PLOTFLIGHT_MB1_PASS`. Waarde: de 16 letters uit stap 6, zonder spaties.
3. Klik **Add** en daarna **Deploy**.

Zeg in de chat: "wachtwoord staat in Railway". Stuur de code zelf nooit in de chat.

---

## B. Wat wij doen (jij hoeft hier niets voor te doen)

| Wanneer | Wat wij in Cloudflare of de Brain zetten |
| --- | --- |
| Vóór stap 1 | Nakijken welke records plotflight.com al heeft (Resend: `resend._domainkey`, en MX + TXT op `send`), zodat er niets dubbel komt. |
| Na stap 2 | TXT op `@`: de `google-site-verification=...` die je stuurde. |
| Meteen daarna, vóór jouw stap 3 | MX op `@`: `smtp.google.com`, prioriteit 1 (het enige MX-record op het hoofddomein; dat van Resend op `send` blijft staan). |
| Zelfde moment | SPF, TXT op `@`: `v=spf1 include:_spf.google.com ~all`. Resend heeft zijn eigen SPF op `send.plotflight.com` en blijft dus gewoon werken. Staat er toch al een SPF op `@`, dan voegen wij beide samen tot één regel (twee SPF-regels maken beide ongeldig). |
| Zelfde moment | DMARC, TXT op `_dmarc`: `v=DMARC1; p=none; rua=mailto:hello@plotflight.com` (alleen meekijken, niets blokkeren). Staat er al een van Resend, dan blijft die. Strenger (`quarantine`) pas na een paar weken goede cijfers. |
| Na stap 5 | TXT op `google._domainkey`: de DKIM-sleutel die je stuurde. |
| Na stap 7 | In Railway de gewone (niet-geheime) variabelen: `PLOTFLIGHT_SMTP_HOST=smtp.gmail.com`, `PLOTFLIGHT_SMTP_PORT=465`, `PLOTFLIGHT_IMAP_HOST=imap.gmail.com`, `PLOTFLIGHT_MB1_USER=hello@plotflight.com`. Dan een testmail naar een Gmail-adres en de kop nalezen: SPF, DKIM en DMARC moeten alle drie "pass" zeggen. |

Alle records staan op "DNS only" (grijze wolk).

---

## C. Eerlijke tijdlijn

| Dag | Wat er dan kan |
| --- | --- |
| Dag 0 | Stap 1 tot 3. Vanaf dan komt post voor hello@plotflight.com echt aan. Nu heeft het domein geen postbus: wie op een klantmail van PlotFlight antwoordt, krijgt zijn mail terug. Dat is hiermee opgelost. |
| Dag 1 tot 3 | Wachten op Google, dan stap 5 (DKIM), 6 en 7. |
| Dag 2 tot 4 | De mailbox is technisch klaar om te versturen: testmail met SPF, DKIM en DMARC op "pass". |
| Daarna | De eerste koude mail. Het verzendprogramma is gebouwd en staat uit (Brain → Proeven → PlotFlight → Mails toont wat er nog ontbreekt). Er mag niets weg zonder een echt postadres onder elke mail (Amerikaanse wet): dat wacht op het virtueel kantoor. |

**Opwarmen, eerste twee weken (werkdagen, onze eigen voorzichtige keuze, geen cijfer van Google):**

| Werkdag | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Koude mails | 5 | 5 | 8 | 8 | 10 | 12 | 14 | 16 | 18 | 20 |

Samen 116 mails in twee weken. Daarna elke week ongeveer 5 per dag erbij, tot hoogstens 50 per dag. Het domein is pas
enkele dagen oud; daarom starten we lager dan bij Crash Explainer. Dezelfde regels gelden: elk adres wordt eerst
gecontroleerd, elk concept wordt gelezen, en bij bounces of een klacht pauzeert de mailbox vanzelf.

Google's eigen grens ligt veel hoger en raakt ons niet: 500 ontvangers per dag tijdens de proefperiode, 2.000 mails per
dag voor een betaald account. Die hogere grens komt er pas nadat het domein samen $100 betaald heeft (en dan nog tot 75
dagen later); met één mailbox blijft het dus lang 500 per dag, ruim boven onze 50.

---

## D. Kosten

| Plan | Per maand | Vast? |
| --- | --- | --- |
| **Flexible Plan** (advies) | €8,10 per gebruiker (in kronen: 197,40 Kč) | Nee, elke maand opzegbaar. |
| Annual Plan | €6,80 per gebruiker (164,50 Kč) | Ja, 1 jaar: €81,60, ook als je vroeger stopt. |

- Eén gebruiker (hello@plotflight.com) is genoeg.
- De eerste 14 dagen zijn gratis; de kaart wordt pas daarna belast.
- Het is dus €8,10 en niet "ongeveer €7" als je per maand opzegbaar wilt blijven. Advies: Flexible. PlotFlight moet
  zich nog bewijzen, en het verschil is €1,30 per maand.
- **Niet geverifieerd:** of Google je in euro of in kronen laat betalen, of er 21% Tsjechische btw bovenop komt, en of
  de actie "tot 50% korting de eerste 3 maanden" (stond op de prijspagina) ook in Tsjechië geldt. De eindprijs staat
  op het laatste scherm vóór je bevestigt: kijk daar.

---

## E. Goed om te weten

- **Eén naam voor alles.** De klantmails (bevestiging, levering, via Resend) en de koude mails vertrekken dan allebei
  van plotflight.com. Krijgen de koude mails veel bounces of spamklachten, dan lijden de klantmails mee. Bij Crash
  Explainer kozen we daarom aparte verzenddomeinen. Het alternatief is een tweede domein (bv. getplotflight.com,
  ongeveer $10 per jaar) alleen voor koude mails. Met het trage opwarmschema hierboven is het risico klein; zeg het als
  je toch het aparte domein wilt, dan passen wij stap 1 aan vóór je begint.
- **Google's regels.** Google Workspace verbiedt ongevraagde bulkmail. Onze mails zijn persoonlijk, laag in aantal,
  met een afmeldlink en een postadres, en gaan alleen naar zakelijke adressen van makelaars en grondverkopers. Dat is
  dezelfde lijn als bij Crash Explainer.

---

## Bronnen (geraadpleegd 25 dec 2026)

- Aanmelden, wat Google vraagt: https://knowledge.workspace.google.com/admin/getting-started/sign-up-for-google-workspace
- Eerste aanmeldscherm (Business name, Region): https://workspace.google.com/business/signup/welcome?sku=businessstarter
- Proefperiode van 14 dagen, betaalgegevens vooraf: https://knowledge.workspace.google.com/admin/getting-started/about-your-google-workspace-free-trial
- Domein bevestigen met een TXT-record: https://knowledge.workspace.google.com/admin/domains/verify-your-domain-with-a-txt-record
- MX-record en "Activate Gmail": https://knowledge.workspace.google.com/admin/domains/set-up-mx-records-for-google-workspace
- SPF: https://knowledge.workspace.google.com/admin/security/set-up-spf
- DKIM (24 tot 72 uur wachten, knoppen): https://knowledge.workspace.google.com/admin/security/set-up-dkim
- Verzendgrenzen, ook voor proefaccounts: https://knowledge.workspace.google.com/admin/gmail/gmail-sending-limits-in-google-workspace
- App-wachtwoorden (alleen met tweestapsverificatie): https://support.google.com/accounts/answer/185833
- IMAP aan of uit in de Admin console: https://knowledge.workspace.google.com/admin/sync/turn-pop-and-imap-on-or-off-for-users
- Prijzen Flexible en Annual per munt: https://knowledge.workspace.google.com/admin/billing/compare-flexible-and-annual-fixed-term-payment-plans
