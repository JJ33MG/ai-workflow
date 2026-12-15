# Crash Explainer: wat jij moet beslissen en doen (15 dec 2026)

Fase 1 staat klaar: 2 demo's, de aanbodpagina met bestelformulier, het zoeken van kantoren en het schrijven van
conceptmails. **Er wordt niets verstuurd en niets gekocht** tot jij de punten hieronder afrondt. Alles staat ook op het
dashboard, pagina **Crash Explainer**:
https://ai-workflow-production-4c95.up.railway.app/dashboard/ (menu Bedrijven → Crash Explainer)

Aanbodpagina (Engels, voor de advocaten): https://ai-workflow-production-4c95.up.railway.app/crash-explainer
Onderzoek met alle bronnen: `docs/crash-explainer/RESEARCH.md`

---

## Stap 1. Kijk de 2 demo's en de aanbodpagina na (10 min)

- Demo 1, afslaan naar links, voorrang niet verleend (43 s) en demo 2, kop-staart aan een rood licht (35 s). Zodra ze
  op de videoserver staan, speel je ze af op de dashboardpagina en op de aanbodpagina.
- Lees op de aanbodpagina vooral deze beloftes, want jij moet ze nakomen:
  - antwoord binnen **1 werkdag** op een bestelling;
  - levering binnen **72 uur**, 1 correctieronde inbegrepen;
  - bestanden **30 dagen na levering gewist**; nooit een klantvideo als demo zonder schriftelijke toestemming;
  - **geld terug** als we de afgesproken animatie niet kunnen leveren; betalen pas nadat de klant de scope goedkeurt.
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

## Stap 3. Beslis: verzenddomein, mailbox en verzendtool (nieuw kanaal, jouw akkoord nodig)

Nooit vanaf roamgem.com of een ander hoofddomein: een apart domein, bv. `getcrashexplainer.com` of
`crashexplainer.co` (ik check vrije namen zodra je kiest).

| Onderdeel | Goedkoopste keuze | Prijs |
|---|---|---|
| Domein (.com) | Cloudflare Registrar, zonder winstmarge (https://www.cloudflare.com/products/registrar/) | ongeveer $10,46-11,17 per jaar |
| Mailbox | Google Workspace Business Starter (https://workspace.google.com/pricing) | $8,40 per maand (flexibel) of $7 per maand (jaarcontract) |
| Mailbox, nog goedkoper | Zoho Mail Lite (https://www.zoho.com/mail/zohomail-pricing.html) | ongeveer $1 per gebruiker per maand |
| Verzenden + opwarmen | **Geen tool**: de Brain verstuurt zelf max. 20 per dag via de mailbox, met 3 weken handmatig opbouwen | $0 (bouw ik na jouw keuze) |
| Of: alles-in-één tool | Smartlead Base (https://www.smartlead.ai/pricing) / Instantly Growth (https://instantly.ai/pricing) | $39 / $47 per maand (opwarmnetwerk inbegrepen) |

**Mijn advies:** Cloudflare-domein + Google Workspace + de Brain verstuurt zelf = ongeveer **$9,30 per maand**.
Pas een tool van $39-47 als we na de eerste 100 mails merken dat mails in spam belanden.

Na je keuze stuur ik **één volledige, gecontroleerde stappenlijst** voor precies die combinatie (domein kopen, mailbox
maken, SPF/DKIM/DMARC zetten, opwarmen), met directe links. Ik schrijf die niet vooraf op gok, want de schermen
verschillen per aanbieder.

Wat daarna vastligt (staat al in de code): max. 20 mails per dag (hard plafond 30), platte tekst, geen tracking,
afmelden = antwoord "unsubscribe" en dat adres krijgt nooit meer iets; 2-4 weken opwarmen voor de eerste koude mail.

## Stap 4. Stripe-betaallink van $390

1. Beslis of dit via je gewone Stripe-account gaat. Let op: RoamGem gebruikt Stripe **Managed Payments** (Stripe is daar
   de verkoper); dat is bedoeld voor software en digitale producten, niet voor een dienst op maat aan advocaten.
   Waarschijnlijk is een gewone betaallink op je eigen (geverifieerde) account nodig. Ik zoek de juiste weg uit als je
   dit kiest.
2. Maak dan een betaallink: https://dashboard.stripe.com/payment-links/create, product "Illustrative crash animation",
   prijs **$390 USD**, eenmalig.
3. Plak de link (begint met `https://buy.stripe.com/`) in dashboard → Crash Explainer → Instellingen → Stripe-betaallink.
   De knop "Order now" op de aanbodpagina gaat dan naar betalen; tot dan gaat hij naar het bestelformulier.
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

Pas als het domein opgewarmd is en jij de mails goed vindt, bouw ik de verzendstap en zet jij verzenden aan. Dat vraagt
ook `DRY_RUN` uit. Tot dan blijft alles uit, ook als iemand per ongeluk op een knop drukt.

## Later: antwoorden door een AI (staat klaar, uit)

Afmeldingen worden altijd meteen herkend en verwerkt. Het AI-deel (antwoord indelen in geïnteresseerd / vraag / geen
interesse / afmelden en een antwoord voorstellen dat jij goedkeurt) staat uit tot jij de eerste antwoorden zelf gelezen
hebt.

---

### Kosten op een rij

| Wat | Wanneer | Kosten |
|---|---|---|
| Domein | eenmalig per jaar | ongeveer $11 |
| Mailbox (Google Workspace) | per maand | $8,40 (of $1 met Zoho) |
| Verzendtool | alleen als nodig | $0, of $39-47 per maand |
| Postadres | per maand | $0 (eigen adres) of ongeveer $10-15 (iPostal1) |
| Conceptmails (AI) | per 10 mails | een paar cent |
| Stripe | per betaling | standaardtarief Stripe |
