# Onderzoek: kunnen we verkopen op Amazon automatiseren?

**Datum:** 22 december 2026 · **Voor:** Jarne · **Gemaakt door:** Claude (onderzoek; niets gekocht, geen account aangemaakt, niemand gecontacteerd)

**Vraag:** "Kunnen we verkopen op Amazon automatiseren? Hoe werkt het, welke producten, hoe makkelijk is het te automatiseren en winstgevend te zijn?"

---

## In het kort

- **Amazon is in 2026 een markt voor grote, goed gefinancierde verkopers.** Nieuwe verkopers op Amazon.com: 165.000 in 2025, het laagste aantal in 10 jaar (−44% t.o.v. 2024). Minder dan 8.000 verkopers halen de helft van alle omzet van externe verkopers in de VS ([Marketplace Pulse](https://www.marketplacepulse.com/articles/amazon-seller-registrations-hit-decade-low-in-2025), [Marketplace Pulse](https://www.marketplacepulse.com/articles/amazons-least-competitive-marketplace-is-now-everywhere)).
- **Marges zijn dun.** Bij kleine verkopers heeft ongeveer 61% meer dan 10% winstmarge, maar slechts een derde haalt meer dan 20% ([Jungle Scout, State of the Amazon Seller 2025](https://www.junglescout.com/resources/reports/amazon-seller-report-2025/)). Stijgende kosten zijn de grootste klacht.
- **Wat de Brain goed kan (teksten, beelden, onderzoek), is niet het moeilijke deel.** Het moeilijke deel is geld vastzetten in voorraad, inkopen, leveranciers, EU-regels (EPR, GPSR, btw) en accountrisico. Dat moet bij jou liggen, en Claude koopt nooit iets.
- **We hebben dit al twee keer gezien:** Etsy (€65,67 kosten, €0 omzet) en de KDP-kleurboeken (€18,29 kosten, 0 verkopen) zijn gestopt/geparkeerd (pitch "Opruimen", 14-15 dec). Amazon-varianten zonder voorraad (KDP, Merch) zijn hetzelfde soort spel: veel uploads, weinig verkoop, laag bedrag per verkoop.
- **Tegen je idee-lat haalt geen enkel Amazon-verkoopmodel het**: de koper is een consument van €10-30, geen professionele koper van $300-1.500.
- **Het interessante zit aan de andere kant:** Amazon-merken betalen bureaus **$300-1.500 per product** voor A+-content, productfoto's en -video's ([Shaazford](https://shaazford.com/learn/amazon-a-plus-content-cost/), [Navigas](https://navigas.co/amazon-agency-pricing/)). Dat past wél bij de idee-lat en bij wat wij al maken (video, animatie).
- **Advies: niet zelf op Amazon gaan verkopen.** Wel: "productvideo's voor Amazon-merken" als idee door de idee-lab-criticus laten gaan, en pas na jouw akkoord een kleine test (zie §6).

---

## 1. De zes manieren om geld te verdienen via Amazon

### 1.1 Private label met FBA (eigen merk, Amazon verstuurt)

**Hoe het werkt:** je laat een product maken (meestal in China) met je eigen merk, stuurt het naar een Amazon-magazijn, Amazon verkoopt en verstuurt. Je betaalt advertenties (PPC) om gevonden te worden.

| Wat | Cijfer | Bron |
|---|---|---|
| Abonnement | €39/maand excl. btw (EU), $39,99 (VS) | [Amazon IE pricing](https://sellercentral.amazon.ie/welcome/pricing), [Amazon US fee schedule](https://sellercentral.amazon.com/help/hub/reference/external/G200336920?locale=en-US) |
| Verkoopcommissie | meestal 8-15% per verkoop | [Amazon IE pricing](https://sellercentral.amazon.ie/welcome/pricing) |
| Kortingen 2026 (EU) | Kleding ≤€15: 8% → 5%; Huis ≤€20: 15% → 8%; goedkope FBA-tarieven nu tot €20 | [About Amazon EU, 2026-tarieven](https://www.aboutamazon.eu/news/empowering-small-business/update-to-european-referral-and-fulfilment-by-amazon-fees-for-2026) |
| Verhogingen | opslag, retour- en liquidatiekosten omhoog; brandstoftoeslag FBA 1,5% → 2% vanaf 2 nov 2026 | idem + [Amazon IE pricing](https://sellercentral.amazon.ie/welcome/pricing) |
| VS 2027 | FBA-kosten gemiddeld +$0,19 per stuk vanaf 15 jan 2027; opslag voortaan volgens leeftijd van de voorraad | [Amazon, 5 nov 2026](https://sellingpartners.aboutamazon.com/update-to-us-referral-and-fulfillment-by-amazon-fees-for-2027) |
| Merkregistratie (Brand Registry) | EU-merk bij EUIPO €850 (1 klasse), of nationaal (Benelux €244) | [Abrande](https://abrande.com/blog/do-you-need-a-trademark-to-join-amazon-brand-registry) |
| Startkapitaal | historisch: 58% startte met < $5.000 (2021-cijfer, oud) | [Jungle Scout 2021](https://www.junglescout.com/wp-content/uploads/2021/02/State-of-the-Amazon-Seller-2021-Jungle-Scout.pdf) |
| Marge | ~61% van kleine verkopers > 10%; ~1/3 > 20% | [Jungle Scout 2025](https://www.junglescout.com/resources/reports/amazon-seller-report-2025/) (cijfers uit het rapport-PDF) |

**Rekenvoorbeeld (schatting, niet geverifieerd per product):** product van €25. Commissie 15% = €3,75. FBA-verzending ~€3-4 (schatting). Inkoop + vracht naar EU ~€6-8. PPC voor een nieuw product vaak 15-25% van de omzet (de meest gekozen ACoS-doelstelling, [Jungle Scout 2025](https://www.junglescout.com/resources/reports/amazon-seller-report-2025/)) = ~€5. Blijft over: ~€4-7 per stuk vóór opslag, retouren en btw. Voor €10.000 winst per maand moet je dus **±1.500-2.500 stuks per maand** verkopen.

**Wat de Brain kan automatiseren:** productonderzoek (data), listingteksten, beelden, A+-content, PPC-voorstellen, prijs- en voorraadbewaking via de officiële SP-API. **Wat niet:** inkopen en betalen (Claude koopt nooit), leveranciers controleren, stalen keuren, douane, EU-papierwerk, en de beslissing om €5.000-20.000 in voorraad te steken.

**Automatiseringsgraad:** ~40%. Het geld en het risico zitten in de andere 60%.

### 1.2 Wholesale, online- en retail-arbitrage

**Hoe het werkt:** merkproducten goedkoper inkopen (groothandel, of in de uitverkoop online/in winkels) en duurder op Amazon verkopen.

- **Marge:** een online-arbitrageverkoper meldt 15,5% bruto, 9-10% netto ([Reddit r/FulfillmentByAmazon](https://www.reddit.com/r/FulfillmentByAmazon/comments/tpbnr5/pretty_pumped_with_this_month_all_online/)); gidsen tonen rekenvoorbeelden tot 41%, maar "onder deze aannames" ([Ecomcircles](https://ecomcircles.com/blog/online-arbitrage-amazon/)).
- **Grootste risico:** merken dienen IP- of "niet authentiek"-klachten in. Zonder facturen van een erkende leverancier kan Amazon je account schorsen; voor veel merken krijg je geen toegang ("ungating") meer zonder fabrikant- of distributeursfactuur ([Seller Central forum](https://sellercentral.amazon.com/seller-forums/discussions/t/4716f4e5-8325-4f1e-bd1c-a6f54c09c79e), [Reddit](https://www.reddit.com/r/FulfillmentByAmazon/comments/9303w7/ra_how_do_you_avoid_ip_complaints_with_online/)).
- **Automatiseerbaar:** deals zoeken en doorrekenen (veel tools doen dit al). **Niet:** het kopen zelf, en dat is precies wat Claude nooit doet.
- **Oordeel:** past niet. Kernactiviteit is kopen; hoog verbanrisico.

### 1.3 Dropshipping op Amazon

Amazon staat dit alleen toe als **jij** op pakbon, factuur en verpakking als verkoper staat. "Producten kopen bij een andere online winkel en die rechtstreeks laten verzenden" is "strictly prohibited without exception" ([Amazon Drop Shipping Policy](https://sellercentral.amazon.co.za/gp/help/external/G201808410)). Verkopers melden deactivering wegens deze regel ([Seller Central forum](https://sellercentral.amazon.com/seller-forums/discussions/t/b85d0c3c-acfe-49ba-a573-e5e649bf52fc)).

**Oordeel:** past niet. Hoog verbanrisico, en dropshipping staat bij ons al op "gestopt" (15 dec: "vraagt voorraad, retouren en klantendienst die wij niet kunnen doen").

### 1.4 Print-on-demand via Merch on Demand (Merch by Amazon)

**Hoe het werkt:** je uploadt een ontwerp; Amazon drukt, verstuurt en betaalt je een royalty. Geen voorraad, geen kapitaal.

- **Tiers:** je begint met weinig ontwerpslots (bv. Tier 10 = 10 ontwerpen) en stijgt pas na verkopen ([Merch on Demand FAQ](https://merch.amazon.com/resource/E7XTY8UJ74CNDTW)). Je moet eerst worden toegelaten.
- **Royalty sinds 1 juni 2026 (volgens Merch Titans):** wie alleen via Amazon-zoeken verkoopt, krijgt **$2,44 per T-shirt van $19,99** (−50%). $4,88 pas met ≥15% externe verkeer én ≥10 verkopen per maand ([Merch Titans](https://merchtitans.com/blog/amazon-merch-royalty-changes-june-2026); bevestigd als discussieonderwerp op [Reddit r/MerchPrintOnDemand](https://www.reddit.com/r/MerchPrintOnDemand/comments/1t0e6he/anyone_have_a_spreadsheet_of_amazon_merch_royalty/); de officiële Amazon-pagina heb ik niet kunnen lezen, dus **niet 100% zeker**).
- **Rekensom:** €10.000 per maand = ±4.400 shirts per maand bij $2,44. Onrealistisch.
- **Automatiseerbaar:** ontwerpen en teksten (~80%). Uploads hebben geen officiële API; uploaden met een bot is riskant (Amazon verbiedt bots en scrapen van accountgegevens, zie [SP-API discussie](https://github.com/amzn/selling-partner-api-models/issues/2704)).
- **Oordeel:** dit is ons Etsy-POD-verhaal opnieuw (€0 omzet), met een lagere royalty.

### 1.5 KDP-boeken (Kindle Direct Publishing)

**Hoe het werkt:** boek uploaden; Amazon drukt op bestelling. Royalty paperback = 50 of 60% van de prijs min drukkosten; voorbeeld van Amazon: (0,60 × $15) − $5 = $4 ([KDP Paperback Royalty](https://kdp.amazon.com/en_US/help/topic/G201834330)).

- **AI-regels:** je **moet** AI-gegenereerde tekst, beelden (ook omslag en kleurplaten) en vertalingen melden, ook als je ze sterk bewerkt. "AI-assisted" (alleen redigeren) hoeft niet ([KDP Content Guidelines](https://kdp.amazon.com/en_US/help/topic/G200672390)). Amazon weigert ook inhoud die "typically disappointing to customers" is (idem).
- **Uploadlimiet:** sinds sept. 2023 maximaal 3 nieuwe titels per dag per account, als reactie op de AI-vloed ([Gigazine](https://gigazine.net/gsc_news/en/20230922-amazon-kindle-direct-publishing-limit/), [ALLi](https://selfpublishingadvice.org/kdp-limits-titles/)).
- **Onze eigen cijfers:** de kleurboeken kostten €18,29 en verkochten **0 boeken**; KDP heeft geen verkoop-API, Jarne moest elk boek zelf uploaden ([src/businesses.ts](../src/businesses.ts), pitch "Opruimen" 14 dec). Geparkeerd op 15 dec; de tekenstraat is hergebruikt voor het Onderweg-boekje van RoamGem.
- **Waarom het niet verkocht (mijn analyse, niet gemeten):** kinderkleurboeken zijn de meest overspoelde AI-niche; zonder reviews en zonder advertenties zie je ze niet.
- **Automatiseerbaar:** ~85% (wij hebben de pijplijn al). Maar verkoop is het probleem, niet maken.
- **Oordeel:** alleen zinvol voor een boek met een eigen publiek (bv. een What If-boek dat we via YouTube promoten). Dan is het een marketingmiddel, geen motor van €10.000 per maand.

### 1.6 Overig: Handmade, Associates (affiliate), Influencer

- **Amazon Handmade:** alleen voor producten die je zelf (of je gezin) met de hand maakt; geen massaproductie, geen doorverkoop, geen digitale producten ([Facebook-samenvatting van Handmade-regels](https://www.facebook.com/fb-answers/amazon-seller-policies-for-handmade/)). **Past niet** bij een AI-bedrijf.
- **Associates (affiliatelinks):** op amazon.de 0-6% commissie (kleding 6%, huis/boeken 5%, elektronica 2,5%, games 1%), uitbetaling vanaf €25 ([Wyrld, citeert PartnerNet, gelezen dec 2026](https://wyrld.de/en/guides/amazon-associates-commission-rates)). Voor €10.000 per maand bij ~4% moet je **€250.000 omzet per maand** naar Amazon sturen.
- **Influencer-programma:** video's op productpagina's leveren "onsite"-commissie op ([Amazon Associates](https://affiliate-program.amazon.com/help/node/topic/GV7VUCCSS8MQFSQT)); beginners melden bedragen als $6 ([Facebook-groep](https://www.facebook.com/groups/2030235207805948/posts/2252672885562178/)).
- **Oordeel:** goedkoop en laag risico, maar klein. Hooguit als **extra** linkje in RoamGem of de YouTube-beschrijvingen, geen apart bedrijf.

---

## 2. EU-regels voor jou als verkoper (België/Tsjechië)

Dit geldt zodra je fysieke producten verkoopt (1.1, 1.2, 1.3). Niet voor KDP, Merch of affiliate.

| Regel | Wat het betekent | Bron |
|---|---|---|
| **Btw-nummer** | Amazon valideert je EPR-nummer met je btw-nummer | [Amazon EPR Duitsland](https://sellercentral-europe.amazon.com/help/hub/reference/external/G6SQMSCSKWJQEPJQ) |
| **OSS (één-loket btw)** | Voor verkoop aan consumenten in andere EU-landen. Geldt **niet** voor voorraad die in een ander land ligt | [amavat](https://amavat.eu/impact-of-the-vat-oss-procedure-on-foreign-sales-in-the-e-commerce-industry/), [Flex Logistique](https://flexlogistique.fr/when-oss-stops-working-revenue-fulfillment-triggers-break-simplicity/) |
| **Pan-EU FBA** | Amazon verdeelt je voorraad over landen → btw-registratie in elk land met opslag | [Flex Logistique](https://flexlogistique.fr/when-oss-stops-working-revenue-fulfillment-triggers-break-simplicity/) |
| **EPR verpakking Duitsland** | LUCID-nummer verplicht; zonder wordt je aanbod inactief | [Amazon EPR Duitsland](https://sellercentral-europe.amazon.com/help/hub/reference/external/G6SQMSCSKWJQEPJQ) |
| **EPR Frankrijk** | Uniek ADEME-nummer per categorie | [Managora](https://managora.net/en/guias/vender-en-amazon-europa-epr-y-lucid) |
| **EPR batterijen** | Sinds 18 aug 2025 in 8 landen (DE, FR, ES, IT, NL, PL, BE, SE) voor alles met een batterij | [EcoComply](https://ecocomply.ai/blog/epr-registration-for-amazon-sellers) |
| **Nieuwe EU-verpakkingsverordening (PPWR)** | Van toepassing sinds 12 aug 2026 | [EcoComply](https://ecocomply.ai/blog/epr-registration-for-amazon-sellers), [Amazon PPWR](https://sellercentral-europe.amazon.com/help/hub/reference/external/G22AA5MS5P7TLNYM) |
| **GPSR (productveiligheid)** | Sinds 13 dec 2024: EU-verantwoordelijke en veiligheidsinfo per product, anders deactiveert Amazon de listing | [Seller Central forum](https://sellercentral.amazon.com.mx/seller-forums/discussions/t/f895dc26-06c8-4c4c-a0b5-280eea8d2f45?mons_sel_locale=it_IT), [Authorised Rep Compliance](https://www.authorisedrepcompliance.com/ensure-gpsr-compliance-by-december-13-2024-protect-your-amazon-sales-with-an-authorised-representative-in-the-eu/) |

**Let op:** je woont in Praag en werkt voltijds. Waar je belastingplichtig bent (CZ of BE) en of je werkgever een bijberoep toestaat, moet een boekhouder bevestigen. Dit document is geen fiscaal of juridisch advies.

---

## 3. Verban- en schorsingsrisico's

| Risico | Uitleg | Bron |
|---|---|---|
| Identiteitscontrole | Nieuwe verkopers kunnen een videogesprek met Amazon moeten doen; accounts worden soms na die check gedeactiveerd | [Amazon Global Selling](https://globalselling.amazon.com/en/news/news-brand-250402) |
| Meerdere accounts | Gekoppelde accounts (zelfde persoon, apparaat, bank) kunnen samen geschorst worden | [Seller Central forum](https://sellercentral.amazon.com/seller-forums/discussions/t/ac93323b-cc1c-4eeb-82b9-290bf80e5f72) |
| Bots en scrapen | Seller Central met bots uitlezen mag niet; alleen de officiële SP-API | [GitHub amzn/selling-partner-api-models #2704](https://github.com/amzn/selling-partner-api-models/issues/2704), [SP-API beleid](https://developer.amazonservices.com/policy-update-for-sp-api) |
| IP-klachten | Merken klagen; meerdere klachten schaden je accountgezondheid | [Reddit](https://www.reddit.com/r/FulfillmentByAmazon/comments/9303w7/ra_how_do_you_avoid_ip_complaints_with_online/) |
| Dropshipping | Zonder jou als verkoper op het pakket: verboden | [Amazon Drop Shipping Policy](https://sellercentral.amazon.co.za/gp/help/external/G201808410) |
| KDP-kwaliteit | Teleurstellende of misleidende boeken worden geweigerd; AI moet gemeld worden | [KDP Content Guidelines](https://kdp.amazon.com/en_US/help/topic/G200672390) |

Jouw regel (CLAUDE.md): "nooit iets met verbanrisico". Een geschorst verkopersaccount is moeilijk terug te krijgen, en een nieuw account openen terwijl het oude geschorst is, valt onder de regel over meerdere accounts.

---

## 4. Verdient iemand hier nu nog geld aan? En hoeveel mislukken?

- **Ja, maar steeds minder nieuwkomers.** 165.000 nieuwe verkopers in 2025 op Amazon.com (−44%); actieve verkopers van 2,4 miljoen (2021) naar 1,65 miljoen (eind 2025). Marketplace Pulse: "the middle ground of moderate-scale, profitable operation has become substantially more difficult" ([Marketplace Pulse](https://www.marketplacepulse.com/articles/amazon-seller-registrations-hit-decade-low-in-2025)).
- **Toppers blijven toppers:** ~2/3 van de topverkopers stond een jaar eerder ook al in de top ([Marketplace Pulse](https://www.marketplacepulse.com/articles/veteran-amazon-sellers-still-at-the-top)).
- **Amazon zelf:** in 2025 haalden 75.000+ verkopers meer dan $1 miljoen omzet (VS) ([Amazon, 5 nov 2026](https://sellingpartners.aboutamazon.com/update-to-us-referral-and-fulfillment-by-amazon-fees-for-2027)).
- **Mislukkingspercentage:** ik vond **geen betrouwbaar, recent cijfer**. Het oudste bruikbare: in 2021 was 14% van de (ervaren!) verkopers nog niet winstgevend, en 54% zei dat hun eerste product niet lukte ([Jungle Scout 2021](https://www.junglescout.com/wp-content/uploads/2021/02/State-of-the-Amazon-Seller-2021-Jungle-Scout.pdf)). Dat rapport telt alleen wie nog actief is; wie stopte zit er niet in, dus het echte cijfer ligt hoger. Cijfers als "90% faalt" op YouTube heb ik niet kunnen terugvinden.

---

## 5. Rangschikking

Score 1-5 (5 = best voor ons). Bij "risico" en "kapitaal" betekent 5 = laag risico / weinig geld nodig.

| Model | (a) Kans op winst | (b) Brain automatiseert | (c) Risico | (d) Kapitaal nodig | Totaal | Past bij onze regels? |
|---|---|---|---|---|---|---|
| **Productvideo's/A+ voor Amazon-merken (B2B, wij verkopen aan verkopers)** | 3 | 4 | 5 | 5 | **17** | ✅ ja (cold mail zoals Crash Explainer) |
| Affiliate/Influencer (extra links) | 2 | 5 | 5 | 5 | 17 | ✅ maar klein |
| KDP (met eigen publiek, bv. What If-boek) | 2 | 4 | 4 | 5 | 15 | ✅ (AI melden) |
| Merch on Demand | 1 | 4 | 4 | 5 | 14 | ⚠️ uploads handmatig |
| Private label FBA | 3 | 2 | 2 | 1 | 8 | ❌ voorraad kopen = Jarne, groot geldrisico |
| Wholesale/arbitrage | 2 | 2 | 1 | 2 | 7 | ❌ Claude koopt nooit; IP-risico |
| Dropshipping op Amazon | 1 | 3 | 1 | 4 | 9 | ❌ beleid + al gestopt |
| Handmade | – | – | – | – | – | ❌ niet toegelaten |

### Top 3 met cijfers

1. **Productvideo's en A+-content voor Amazon-merken (verkopen AAN Amazon-verkopers).** Bureaus vragen $300-1.500 per product voor A+ ([Shaazford](https://shaazford.com/learn/amazon-a-plus-content-cost/)), $300-700 basis tot $1.500-4.000 premium met video ([Cueball Creatives](https://www.cueballcreatives.com/blog/amazon-a-plus-content-design-cost)), foto's $200-800 per product ([Navigas](https://navigas.co/amazon-agency-pricing/)). 10 klanten × $500 per maand ≈ €4.500-5.000. Geen voorraad, geen Amazon-account, geen verbanrisico. Concurrentie: veel bureaus; freelancers doen het voor $20-200 ([Shaazford](https://shaazford.com/learn/amazon-a-plus-content-cost/)). Wij moeten winnen op snelheid en video.
2. **Affiliate (Associates) als extra.** 1-6% op amazon.de ([Wyrld](https://wyrld.de/en/guides/amazon-associates-commission-rates)). Realistisch: tientallen euro's per maand naast RoamGem of YouTube. Geen bedrijf, wel een gratis extraatje.
3. **KDP met eigen publiek.** $2-4 per paperback ([KDP](https://kdp.amazon.com/en_US/help/topic/G201834330)). 500 boeken per maand ≈ €1.500. Alleen haalbaar als een kanaal (What If) het boek verkoopt; zonder publiek: ons eigen resultaat was 0 verkopen.

---

## 6. Tegen jouw idee-lat ("Idea bar", 17 dec)

| Criterium | Zelf verkopen op Amazon | Video/A+ voor Amazon-merken |
|---|---|---|
| Professionele koper met geld | ❌ consument | ✅ merken met omzet en advertentiebudget |
| Terugkerend, duur probleem | ❌ | ✅ elk nieuw product heeft beelden en video nodig; conversie = geld |
| $300-1.500 per klus | ❌ €2-7 per stuk | ✅ $300-1.500 per product (bronnen hierboven) |
| Snel gemaakt door onze productie | ⚠️ alleen het tekstdeel | ✅ animatie, video, AI-beelden: wat we al doen |
| Niet basic / niet lokaal | ❌ overvol | ⚠️ veel concurrenten (rubric: "incumbents die meer vragen zijn bewijs, geen 'basic'"); internationaal ✅ |
| Geen verbanrisico | ❌ account, IP, EPR | ✅ geen Amazon-account nodig |
| Vergelijking met Crash Explainer | veel zwakker | zelfde model: dure klus, cold mail uit openbare data, wij maken het |

---

## 7. Advies

**Niet doen:** zelf producten op Amazon verkopen (private label, arbitrage, dropshipping). Te veel kapitaal, te veel handwerk en verbanrisico, en het past niet bij "Claude koopt nooit". Merch en KDP zonder eigen publiek ook niet: dat is Etsy opnieuw.

**Wel, als kleine test (alleen na jouw akkoord):** "Amazon-productvideo's voor merken".

1. **Week 0 (gratis):** het idee door de idee-lab-criticus halen (`CRITIC_RUBRIC`) en 3 voorbeeldvideo's maken voor bestaande Amazon-producten (alleen intern, niet publiceren, geen merknamen gebruiken naar buiten).
2. **Week 1-4 (±€0-15):** één pagina op een bestaand domein (bv. een subpagina zoals bij de Failure Exhibit Boards) en dagelijks 5 cold mails naar merkeigenaren (bedrijfsgegevens staan openbaar op hun verkopersprofiel), met dezelfde adrescontrole en Claude die elke mail leest. Nieuwe outreach = jouw akkoord eerst (de eerste 10 mails als één goedkeuring, zoals bij Crash Explainer). **Let op de mailcapaciteit:** je besliste op 22 dec "laten we wachten": één Google-mailbox, oplopend tot 50 per dag, gedeeld door Crash Explainer en de Failure Exhibit Boards. Elke Amazon-mail gaat dus van die twee af. Daarom: deze test pas starten na het beslispunt van **15 jan 2027**, of eerder alleen als jij zegt dat 5 van die 50 hiervoor mogen.
3. **Doorgaan als:** na **6 weken** ≥ 5 positieve antwoorden én ≥ 1 betaalde opdracht van ≥ $300. **Stoppen als:** na 6 weken 0 betaalde opdrachten, of meer dan 3% bounces.

Wat dit niet doet: geen Amazon-account, geen voorraad, geen uitgaven boven de limiet, geen nieuw platform.

**Kleine extra zonder risico:** Amazon-affiliatelinks toevoegen waar het al logisch is (RoamGem-paklijst, YouTube-beschrijvingen). Dat is een klein dashboard-item, geen bedrijf; ook dat pas na jouw ja (nieuw account bij Amazon Associates).

---

## 8. Wat niet geverifieerd is

- De Merch-royaltyverlaging van juni 2026 komt van een tool-verkoper (Merch Titans) en een Reddit-discussie; de officiële Amazon-pagina heb ik niet kunnen lezen.
- De exacte FBA-kosten per product in Duitsland (mijn rekenvoorbeeld gebruikt ~€3-4, een schatting).
- De Jungle Scout 2025-margecijfers komen uit een kopie van het rapport-PDF (Scribd), niet van de website zelf.
- Een betrouwbaar mislukkingspercentage voor nieuwe Amazon-verkopers bestaat niet in openbare bronnen.
- Of Amazon-merken op cold mail van ons antwoorden: onbewezen; dat is precies wat de test meet.
- Belasting (CZ of BE), bijberoep naast je job: laten bevestigen door een boekhouder.

---

## Bronnen

1. Marketplace Pulse, "Amazon New Seller Numbers Hit Decade Low in 2025" (bijgewerkt 24 apr 2026): https://www.marketplacepulse.com/articles/amazon-seller-registrations-hit-decade-low-in-2025
2. Marketplace Pulse, "Amazon's Least Competitive Marketplace Is Now Everywhere": https://www.marketplacepulse.com/articles/amazons-least-competitive-marketplace-is-now-everywhere
3. Marketplace Pulse, "Veteran Amazon Sellers Still at the Top": https://www.marketplacepulse.com/articles/veteran-amazon-sellers-still-at-the-top
4. Jungle Scout, State of the Amazon Seller 2025 (feb 2025): https://www.junglescout.com/resources/reports/amazon-seller-report-2025/ (rapport-PDF via https://www.scribd.com/document/945518668/Jungle-Scout-State-of-the-Amazon-Seller-2025)
5. Jungle Scout, State of the Amazon Seller 2021: https://www.junglescout.com/wp-content/uploads/2021/02/State-of-the-Amazon-Seller-2021-Jungle-Scout.pdf
6. Amazon EU, tarieven 2026: https://www.aboutamazon.eu/news/empowering-small-business/update-to-european-referral-and-fulfilment-by-amazon-fees-for-2026
7. Amazon Seller Central IE, prijzen (€39/maand, commissies, brandstoftoeslag 2 nov 2026): https://sellercentral.amazon.ie/welcome/pricing
8. Amazon US fee schedule ($39,99): https://sellercentral.amazon.com/help/hub/reference/external/G200336920?locale=en-US
9. Amazon, VS-tarieven 2027 (5 nov 2026): https://sellingpartners.aboutamazon.com/update-to-us-referral-and-fulfillment-by-amazon-fees-for-2027
10. Amazon Drop Shipping Policy: https://sellercentral.amazon.co.za/gp/help/external/G201808410
11. KDP Content Guidelines (AI-melding): https://kdp.amazon.com/en_US/help/topic/G200672390
12. KDP Paperback Royalty: https://kdp.amazon.com/en_US/help/topic/G201834330
13. Gigazine, KDP-limiet 3 titels per dag (22 sep 2023): https://gigazine.net/gsc_news/en/20230922-amazon-kindle-direct-publishing-limit/
14. ALLi, "KDP Limits Titles": https://selfpublishingadvice.org/kdp-limits-titles/
15. Merch on Demand, tier FAQ: https://merch.amazon.com/resource/E7XTY8UJ74CNDTW
16. Merch Titans, royaltywijziging juni 2026: https://merchtitans.com/blog/amazon-merch-royalty-changes-june-2026
17. Reddit r/MerchPrintOnDemand over royaltytiers: https://www.reddit.com/r/MerchPrintOnDemand/comments/1t0e6he/anyone_have_a_spreadsheet_of_amazon_merch_royalty/
18. Amazon EPR verpakking Duitsland (LUCID): https://sellercentral-europe.amazon.com/help/hub/reference/external/G6SQMSCSKWJQEPJQ
19. Amazon EPR, nieuwe EU-verpakkingsverordening: https://sellercentral-europe.amazon.com/help/hub/reference/external/G22AA5MS5P7TLNYM
20. Managora, EPR en LUCID (DE/FR): https://managora.net/en/guias/vender-en-amazon-europa-epr-y-lucid
21. EcoComply, EPR voor Amazon-verkopers (batterijen 18 aug 2025, PPWR): https://ecocomply.ai/blog/epr-registration-for-amazon-sellers
22. amavat, OSS-gids 2026: https://amavat.eu/impact-of-the-vat-oss-procedure-on-foreign-sales-in-the-e-commerce-industry/
23. Flex Logistique, wanneer OSS niet meer volstaat: https://flexlogistique.fr/when-oss-stops-working-revenue-fulfillment-triggers-break-simplicity/
24. GPSR-deactiveringen (Seller Central forum): https://sellercentral.amazon.com.mx/seller-forums/discussions/t/f895dc26-06c8-4c4c-a0b5-280eea8d2f45?mons_sel_locale=it_IT
25. Authorised Rep Compliance, GPSR 13 dec 2024: https://www.authorisedrepcompliance.com/ensure-gpsr-compliance-by-december-13-2024-protect-your-amazon-sales-with-an-authorised-representative-in-the-eu/
26. Abrande, merkregistratie voor Brand Registry: https://abrande.com/blog/do-you-need-a-trademark-to-join-amazon-brand-registry
27. Amazon Global Selling, verificatie nieuwe verkopers 2025: https://globalselling.amazon.com/en/news/news-brand-250402
28. Seller Central forum, meerdere accounts: https://sellercentral.amazon.com/seller-forums/discussions/t/ac93323b-cc1c-4eeb-82b9-290bf80e5f72
29. GitHub amzn/selling-partner-api-models #2704 (scrapen niet toegestaan): https://github.com/amzn/selling-partner-api-models/issues/2704
30. Amazon SP-API beleidsupdate: https://developer.amazonservices.com/policy-update-for-sp-api
31. Seller Central forum, ungating/facturen: https://sellercentral.amazon.com/seller-forums/discussions/t/4716f4e5-8325-4f1e-bd1c-a6f54c09c79e
32. Reddit r/FulfillmentByAmazon, IP-klachten bij arbitrage: https://www.reddit.com/r/FulfillmentByAmazon/comments/9303w7/ra_how_do_you_avoid_ip_complaints_with_online/
33. Reddit r/FulfillmentByAmazon, online-arbitragemarge: https://www.reddit.com/r/FulfillmentByAmazon/comments/tpbnr5/pretty_pumped_with_this_month_all_online/
34. Ecomcircles, online-arbitrage 2026: https://ecomcircles.com/blog/online-arbitrage-amazon/
35. Wyrld, Associates-commissies amazon.de (gelezen dec 2026): https://wyrld.de/en/guides/amazon-associates-commission-rates
36. Amazon Associates, onsite-commissies: https://affiliate-program.amazon.com/help/node/topic/GV7VUCCSS8MQFSQT
37. Shaazford, kosten A+-content 2026: https://shaazford.com/learn/amazon-a-plus-content-cost/
38. Cueball Creatives, A+-prijzen 2026: https://www.cueballcreatives.com/blog/amazon-a-plus-content-design-cost
39. Navigas, Amazon-bureauprijzen 2026: https://navigas.co/amazon-agency-pricing/
40. Facebook, samenvatting Handmade-regels: https://www.facebook.com/fb-answers/amazon-seller-policies-for-handmade/
41. Eigen cijfers: pitch "Opruimen" (docs/pitches-2026-12-14.json) en src/businesses.ts (Etsy gestopt, KDP geparkeerd, 15 dec 2026).
