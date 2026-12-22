# Crash Explainer: waarom de mails telkens stilvielen, en wat er nu verandert (22 dec 2026)

Jarne (22 dec): "de Crash Explainer-mails worden telkens gepauzeerd door een harde bounce; ik snap het als ze allemaal
fout zijn, maar ik wil dat je deftig onderzoek doet zodat het niet elke keer stilvalt en gewoon blijft doorwerken."

## Kort: wat het onderzoek zegt

1. **De rem trok op ruis, niet op een echt probleem.** De oude regel pauzeerde al bij 2 harde bounces vóór 20 mails.
   Vier pauzes in zes dagen: 2/5, 2/10, 2/5 en 2/17. Bij een eerlijk bouncepercentage van 3% heb je bij 17 mails toch
   ongeveer 1 kans op 10 op 2 of meer bounces (binomiaal). Met zo weinig mails zegt 2 bounces niets.
2. **De meeste bounces waren "adres bestaat niet", geen reputatieprobleem.** Microsoft 365 weigert met
   `550 5.4.1 Recipient address rejected: Access denied` als het adres niet in de directory van het kantoor staat
   (Directory-Based Edge Blocking, officiële uitleg van Microsoft: "the recipient's email address is invalid").
   Zo ook `5.1.10 RecipientNotFound` (Microsoft) en `5.7.1 User email address is marked as invalid`. Het info@-adres op
   de site bestaat dus gewoon niet bij dat kantoor. Opwarmen helpt daar niet tegen; betere adressen wel.
3. **Eén bounce was echt een weigering van óns:** Apple iCloud `5.7.1 [HM07] Message rejected due to local policy`.
   Apple zegt zelf dat het filtert op IP- en domeinreputatie, inhoud en feedback, en publiceert de codes niet. Zulke
   weigeringen zijn het echte reputatiesignaal: één is toeval, een reeks binnen 48 uur is een probleem met inhoud of
   reputatie.
4. **Google zelf:** Workspace mag 2.000 mails per dag (wij: 20-50). Google's afzenderregels gaan over spamklachten
   (onder 0,1% houden, nooit 0,3%), SPF/DKIM/DMARC en één-klik-afmelden; een harde grens voor bounces publiceert Google
   niet. In de praktijk van koude mail houdt men bounces onder 2-3%. Bij 20-50 mails per dag is één klacht al 2-5%,
   dus de strenge klachtregel blijft.
5. **Voorkomen kan gratis en veilig:** geen SMTP-RCPT-proeven (lijkt op een woordenboekaanval, schaadt het domein, en
   poort 25 is vanaf Railway niet betrouwbaar) en geen betaalde verificatie-API. Wel: een adres dat het kantoor zelf als
   mailto-link op zijn contactpagina zet, gaat vóór een adres dat alleen in JSON-LD of in tekst staat; en bij Microsoft
   365 is een algemeen info@ zonder link het grootste risico. Onze eigen bouncecijfers per bron sturen dat bij.

Bronnen: Microsoft Learn "Fix NDR error 550 5.4.1 in Exchange Online" en "Use Directory-Based Edge Blocking";
Apple "Postmaster information for iCloud Mail" (support.apple.com/102322); Google "Email sender guidelines" en
"Gmail sending limits in Google Workspace"; M3AAWG Sender Best Common Practices.

## De nieuwe regels (code: `src/lib/crashBounces.ts`)

**Twee soorten harde bounce**

| Soort | Voorbeelden | Wat er gebeurt |
|---|---|---|
| Adres bestaat niet | 5.1.1, 5.1.10 RecipientNotFound, 5.4.1 "Recipient address rejected: Access denied" (Microsoft), "marked as invalid", onbekende tekst | adres geblokkeerd, dat domein niet meer gemaild, telt voor de adresregel |
| Geweigerd (beleid/reputatie) | 5.7.x local policy, spam/blocklist, Apple [HMxx]/[CSxx] | adres geblokkeerd, telt apart als reputatiesignaal |

**Wanneer de mailbox pauzeert**

- spamklacht: elke klacht in 24 uur (onveranderd);
- 3 fouten van de mailprovider in 24 uur (onveranderd);
- reputatie: 3 weigeringen om beleid/spam in 48 uur;
- adres bestaat niet: minstens 4 **én** meer dan 3% in 7 dagen; of meer dan 10% zodra 20+ mails verstuurd zijn; of
  3 in 24 uur (een slechte partij leads, wordt meteen gestopt);
- alles samen: meer dan 5% bounces over alle mailboxen, met minstens 20 mails **en** 5 bounces.

Waarom deze getallen: met "minstens 4" trekt een eerlijk percentage van 3% de rem maar ongeveer 1 keer op 16 bij 50
mails, terwijl een slechte lijst (8% of meer) meestal binnen 50-75 mails stopt. De 24-uursregel vangt een slechte partij
vroeg, ook bij weinig mails. De vier pauzes van 16-22 dec zouden met deze regels niet gebeurd zijn.

**Vanzelf hervatten** (`autoResume` in `src/lib/crashSending.ts`, elke verzendronde)

Een pauze om adresbounces (ook een oude pauze zoals "harde bounces 2/17") heft zichzelf op wanneer: de inbox na de pauze
gelezen is (alle bounces van die partij zijn binnen), elk gebouncet adres geblokkeerd is, de nieuwe regel niet meer
aanslaat op de cijfers zoals ze zijn (niet op nul gezet), en de wachtrij opnieuw is nagekeken. Dat komt als "▶ vanzelf
hervat" in de geschiedenis op het dashboard en als één regel in de digest. Een pauze om een klacht, providerfouten,
reputatie of door Jarne zelf heft zichzelf nooit op; die staat op de Verbeterlijst (`crash:sending-paused`).

**Telegram**

Een losse bounce stuurt nooit een bericht. Alleen een echte pauze: één korte regel met de reden (en "hervat vanzelf"
als dat zo is).

**Voorkomen** (`sendRisk`)

- elk adres krijgt een risico 0-3: mailto-link 0, zichtbare tekst 1, JSON-LD of voettekst 2; +1 voor een algemeen
  adres (info@, contact@, office@ ...) bij Microsoft 365 zonder link; +1 als onze eigen cijfers die groep slecht tonen
  (5+ verstuurd, 20%+ bestond niet);
- de wachtrij gaat van laag naar hoog risico; risico 3 wacht tot de mailbox volledig opgewarmd is;
- de mailprovider staat per lead (`mailHost`: microsoft, google, apple, ...); het dashboard toont per provider en bron
  hoeveel er bouncen.
