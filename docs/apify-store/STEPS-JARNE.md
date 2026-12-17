# Datawinkel (Apify Store): jouw stappen

Twee Actors zijn gebouwd en getest: **Top Sights Ranked** en **Places Along a Route**. Om ze te verkopen zijn er
4 stappen nodig die alleen jij kunt doen (account, uitbetaling, sleutel, publiceren). Samen ongeveer 45 minuten.
Het kost niets: het gratis Apify-plan (met $5 testtegoed per maand) is genoeg. Kies dus **geen** betaald plan.

Gecontroleerd op 15 dec 2026 in de officiële Apify-documentatie (docs.apify.com en de Apify CLI). De knopnamen staan
in het Engels, zoals in Apify.

Alles op één plek: het dashboard, pagina **Datawinkel (Apify)**:
https://ai-workflow-production-4c95.up.railway.app/dashboard/#apify
Daar staan per Actor de zip (de code), het logo en de Store-tekst om te downloaden.

---

## Stap 1. Apify-account maken (5 min)

1. Open https://console.apify.com/sign-up en maak een account (met Google of e-mail).
2. Kies het gratis plan (**Free**). Sla aanbiedingen voor betaalde plannen over.
3. Je gebruikersnaam komt in de webadressen van je Actors (apify.com/gebruikersnaam/top-sights-ranked). Neem een
   neutrale merknaam, geen privénaam.

## Stap 2. De Actors op Apify zetten (10 min, eenmalig per computer 2 min extra)

De makkelijkste en door Apify gedocumenteerde manier is de Apify CLI: één programma, drie commando's. Het maakt de
Actor met de juiste naam aan, laadt de code op en bouwt hem.

1. **CLI installeren** (eenmalig):
   - Windows: open **PowerShell** en plak: `irm https://apify.com/install-cli.ps1 | iex`
   - Mac: open **Terminal** en plak: `curl -fsSL https://apify.com/install-cli.sh | bash`
   Sluit het venster en open een nieuw.
2. **Inloggen**: typ `apify login` en kies inloggen via de browser. Er wordt geen sleutel gekopieerd; de CLI
   bewaart zelf een sleutel voor je computer.
3. **Zips downloaden** (dashboard, Datawinkel, knop **Zip (code)**), of rechtstreeks:
   - https://ai-workflow-production-4c95.up.railway.app/apify/top-sights-ranked.zip
   - https://ai-workflow-production-4c95.up.railway.app/apify/route-corridor-places.zip
   Pak elke zip uit (rechtsklik, **Alles uitpakken** / dubbelklik op Mac). Je krijgt twee mappen.
4. **Opladen**: ga in PowerShell/Terminal naar de eerste map en push:
   - `cd` gevolgd door een spatie, sleep de map `top-sights-ranked` in het venster, Enter.
   - typ `apify push` en Enter. Je ziet de bouw lopen; wacht op "Build finished" / succeeded.
   - Herhaal voor de map `route-corridor-places`.
5. Controle: open https://console.apify.com/actors (**Development > My Actors**): beide Actors staan erin.

## Stap 3. Eén testrun per Actor (5 min)

Apify publiceert een Actor pas als hij minstens één keer gelopen heeft.

1. In **My Actors**, klik **top-sights-ranked**.
2. Tab **Input**: laat het voorbeeld staan (Lisbon, 10 bezienswaardigheden) en klik **Start**.
3. Wacht tot de run **Succeeded** is en kijk bij **Output**: een lijst bezienswaardigheden met plaats 1, 2, 3 …
4. Doe hetzelfde voor **route-corridor-places** (voorbeeld: Munich naar Verona).
5. Gaat iets mis: stuur mij de foutmelding uit de **Log** (geen schermafdruk van sleutels nodig, er staan er geen in).

## Stap 4. Uitbetaling instellen (10 min)

Zonder deze gegevens kun je geen prijs zetten. Uitbetaling gebeurt maandelijks (factuur op de 11e, geld rond de
21e-25e), vanaf **$20 via PayPal of Wise** (andere methodes pas vanaf $100 en met bankkosten van $10-50).

1. **My Actors** > klik een Actor > tab **Publishing** > sectie **Monetization**: vul je **billing details** in
   (naam, adres; als particulier zonder btw-nummer, of met de gegevens van je bedrijf als je er een hebt:
   officiële bedrijfsnaam en ondernemingsnummer) en kies als betaalmethode **PayPal** of **Wise**.
2. Identiteit bevestigen (verplicht tegen witwassen): linkermenu **Development > Insights**, tab **Payouts**, knop
   **Verify identity**. Je hebt nodig: je volledige naam zoals op je identiteitskaart en een scherpe foto van je
   identiteitskaart of rijbewijs (geen screenshot of kopie).
3. Belasting: Apify houdt niets in. Wat je ontvangt, geef je zelf aan in het land waar je fiscaal woont (jij woont in
   Praag; vraag even aan je boekhouder hoe je het aangeeft, als particulier of via een zaak).

## Stap 5. Publiceren met prijs (10 min per Actor)

Eerst eenmalig (Jarne, 15 dec): staat op de tab **Publishing** "You need a public account to publish Actors", open dan
je profiel (Settings > Account > "View your public profile", of je profielpagina zelf): daar staat een knop om je
profiel **public** te maken. Zet je naam eerst op `Waypoint Data` (First/Last name), niet je eigen naam.

Begin met **top-sights-ranked**, daarna **route-corridor-places**.

1. **My Actors** > klik de Actor > tab **Publishing**.
2. **Display information**: laad het logo op (dashboard, knop **Logo voor de Store**, of
   https://ai-workflow-production-4c95.up.railway.app/apify/top-sights-ranked-logo.png en
   https://ai-workflow-production-4c95.up.railway.app/apify/route-corridor-places-logo.png).
   Titel en beschrijving staan er al uit de code. De Store-categorie kiest Apify sinds kort zelf uit de README en het
   output schema; vraagt het scherm er toch een, kies dan de reiscategorie (Travel).
3. **Monetization** > **Set up monetization**. Vijf stappen:
   1. **Pricing**: kies **flat fee for everyone** (één prijs voor iedereen; later kunnen we kortingen per niveau zetten).
   2. **Primary event**: kies **apify-default-dataset-item** (betalen per resultaat).
   3. **Default events**: zet de prijs van **apify-default-dataset-item** op
      - top-sights-ranked: **$0.002** (= $2 per 1.000 bezienswaardigheden; marktonderzoek 15 dec)
      - route-corridor-places: **$0.0015** (= $1,50 per 1.000 plekken)
      Laat **apify-actor-start** staan op de standaardprijs ($0.00005): dan betaalt Apify de eerste 5 seconden rekentijd.
   4. **Additional events**: niets toevoegen.
   5. **Summary**: controleer; laat bij **Advanced options** de rekenkosten bij ons (niet doorrekenen aan gebruikers,
      dat schaadt de ranking). Klik **Finish monetization setup**.
4. **Sample output**: als Apify erom vraagt, open je testrun van stap 3 > **Output** > exporteer als JSON en plak de
   eerste 3 items.
5. **Output schema**: staat al in de code (wordt automatisch ingevuld). **Actor permissions**: **Limited permissions**
   (standaard; zo kunnen ook AI-agents zonder account betalen).
6. Zijn alle secties groen: klik **Publish on Store**.
7. Controle: open https://apify.com/JOUW-GEBRUIKERSNAAM/top-sights-ranked in een privévenster.

## Stap 6. De Brain een leessleutel geven (5 min)

Daarmee ziet de Brain op de Datawinkel-pagina vanzelf of een Actor live staat, hoeveel gebruikers en runs hij heeft.
De Brain gebruikt de sleutel alleen om te lezen. Zet de sleutel nooit in een chat of op Telegram.

1. Open https://console.apify.com/settings/integrations (**Settings > API & Integrations**).
2. Bij **Personal API tokens**: **Create a new token**. Naam: `Brain (alleen lezen)`. **Expiration**: **365 days**.
3. Zet **Limit token permissions** aan en geef alleen leesrechten (**Read**) op je Actors; geen Build, geen Run.
   (Lukt het beperken niet meteen: een gewone sleutel werkt ook, de Brain leest er alleen mee.)
4. **Create**, kopieer de sleutel (Apify toont hem maar één keer) en klik **Done**.
5. Railway: project **jubilant-courtesy** > service **ai-workflow** > tab **Variables** > **+ New Variable**.
   Naam: `APIFY_TOKEN`, waarde: de sleutel. **Add**, en bovenaan **Deploy** (zonder Deploy gebeurt er niets).
6. Controle: dashboard, Datawinkel: bovenaan staat "Verbonden met Apify als …".
   Na 365 dagen verloopt de sleutel: herhaal dan stap 1-5 (de pagina toont dan een fout van Apify).

---

## Wat daarna gebeurt

- De Brain toont per Actor gebruikers en runs. Eerste betaalde run meestal 1-3 weken na publicatie; de eerste
  uitbetaling de maand na de eerste $20 winst.
- Vragen van gebruikers komen binnen via het tabblad **Issues** van de Actor op Apify (je krijgt er een e-mail van).
  Stuur ze door; ik los ze op en jij doet `apify push` opnieuw in die map (of ik geef je een nieuwe zip).
- Prijs verhogen kan maar één keer per maand en gaat pas na 14 dagen in (zolang er nog geen betalende gebruikers zijn:
  meteen). Verlagen kan altijd meteen.
