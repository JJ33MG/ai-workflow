# Rustige belegger: slimme punten (22 dec 2026)

Jarne, 22 dec: "dat mijn rustige belegger echt een super slimme belegger wordt; die kleine dingen die mogen, zoals goud
kopen in Europa is btw-vrijgesteld, implementeren om zo groot mogelijke marge te krijgen; dat hij mij meer informatie
geeft en zichzelf constant slimmer maakt."

**Geen belasting- of beleggingsadvies.** Jarnes fiscale woonplaats (België of Tsjechië) is nog niet bevestigd: elk punt
zegt voor wie het geldt. Elk belastingpunt is "laten nakijken door een adviseur". Alles op papier of in de Trading 212-demo.

## Wat er gebouwd is

| Onderdeel | Waar |
|---|---|
| Hefbomenlijst met bronnen, voorwaarden, status en formules | `src/lib/roboLevers.ts` (puur, `LEVER_SEED`) |
| Wat de robo zelf toepast | `src/lib/robo.ts` (`pickLots`, `exemptFrom`, `cashFlowTrades`), `src/agents/robo.ts` (belastingboekje `taxLedger` bij elke verkoop) |
| Wekelijks onderzoek + scorebord (leerlus) | `src/agents/roboLearning.ts`, taak `robo_levers_weekly` (zaterdag 07:23) |
| Weekverslag | taak `robo_weekly_report` (zondag 18:41), één regel in het avondoverzicht van 21:05 |
| "Wat koop je concreet" | `src/lib/roboBuyPlan.ts`, GET `/api/robo/buy-plan?amount=&profile=` |
| Dashboard | Beleggen → Rustige belegger: blokken "Wat koop je concreet" en "Slimme punten" (`src/dashboard/js/robo.js`) |
| API | GET `/api/robo/levers`, POST `/api/robo/levers/settings` { residence: "cz" \| "be" \| null, metalBuyPerYearEur, savingsBufferEur, dipContribCzk } |
| Tests | `test/robo-levers.test.ts`, `test/robo-learning-db.test.ts`, `test/robo-agent-db.test.ts` (belastingregel bij verkoop) |

## De lijst (bronnen nagekeken op 22 dec 2026)

Euro-effect per jaar is een **formule** uit de portefeuille (zie `leverEffect`); hieronder voor €10.000 (Gebalanceerd,
85/15), €1.000 fysiek goud per jaar, DIP-inleg CZK 48.000, 25 CZK per euro. Aannames (benoemd, op het dashboard
zichtbaar): verwacht rendement 6%/jaar, 20% van een verkoop is winst, dividend wereld 1,8%, VS 62% van wereld met 1,3%
dividend, obligatierente 2,8%, geldmarkt 2%, 5% drift van de Basis per jaar.

| Punt | Voor | Status | Robo zelf? | €/jaar CZ | €/jaar BE | Bronnen |
|---|---|---|---|---|---|---|
| Fysiek goud btw-vrij, zilver 21% | beide | toegepast | ja (geen zilver in de Basis, hint alleen in goud) | 210 | 210 | [Richtlijn 2006/112 art. 346](https://www.legislation.gov.uk/eudr/2006/112/article/346/data.html), [Česká mincovna §92](https://ceskamincovna.cz/en/vat-law-amendment-1582), [Pohoda](https://portal.pohoda.cz/dane-ucetnictvi-mzdy/dph/zvlastni-rezim-pro-investicni-zlato) |
| Ierse aandelen-ETF: 15% i.p.v. 30% VS-bronbelasting | beide | toegepast | ja (test faalt anders) | 7 | 7 | [ETF Stream](https://www.etfstream.com/en/education/regulation/ireland-vs-luxembourg-domiciling-etfs-in-europe), [Morningstar](https://morningstar.co.uk/uk/news/171111/how-tax-can-impact-etf-returns.aspx) |
| Herbeleggende ETF's | beide | toegepast | ja | 16 | 32 | [Arrows 2026](https://arws.cz/en/news-at-arrows/czech-taxation-of-shares-and-etfs-in-2026), [Keytrade](https://www.keytradebank.be/en/our-blog/what-to-tell-tax-man-about-money-and-investments) |
| CZ: winst vrij na > 3 jaar per aankoop (geen 40 mln-plafond meer sinds 2026) | cz | toegepast | ja (oudste lots eerst, kalenderdatum + 1 dag) | 90 | – | [Arrows](https://arws.cz/en/news-at-arrows/czech-full-tax-2026-exemption-on-share-sales-after-czk-40m-cap-ends), [PwC](https://taxsummaries.pwc.com/czech-republic/individual/income-determination) |
| CZ: tot CZK 100.000 bruto verkoopopbrengst per jaar vrij | cz | toegepast | ja (belastingboekje per jaar, regel in elke verkoopreden) | 45 | – | [Arrows](https://arws.cz/en/news-at-arrows/czech-taxation-of-shares-and-etfs-in-2026), [PwC](https://taxsummaries.pwc.com/czech-republic/individual/income-determination) |
| CZ: DIP, tot CZK 48.000 aftrek (10 jaar én tot 60) | cz | laten nakijken | nee (Jarnes stap; Trading 212 is geen DIP-aanbieder) | 288 | – | [MF ČR](https://www.mfcr.cz/assets/attachments/2024-01-31_DIP.pdf), [Seznam Zprávy](https://www.seznamzpravy.cz/clanek/ekonomika-finance-osobni-nejlepsi-dip-investice-poplatky-297845), [BusinessInfo](https://www.businessinfo.cz/clanky/dlouhodoby-investicni-produkt-osvc-mohou-investovat-na-stari-a-kazdy-rok-usetrit-na-danich/) |
| Laagste TER (VWCE 0,14% al goedkoopst; obligaties XGLE (LU0290355717) 0,15% in de backtest, justETF zegt 0,07% → VGEA 0,07%) | beide | voorstel | nee (wisselen = verkopen; voor nieuw/echt geld) | 2 | 2 | [Vanguard](https://www.nl.vanguard/professional/insights/were-lowering-fees-on-one-of-our-most-popular-etfs), [justETF VGEA](https://www.justetf.com/en-at/etf-profile.html?isin=IE00BH04GL39) |
| Euro-rekening, euro-noteringen: geen 0,15% wisselkost | beide | voorstel | deels (alleen .DE-noteringen) | 15 | 15 | [quantroutine](https://quantroutine.com/studies/true-cost-currency-conversion-eu/), [financialexpertclass](https://financialexpertclass.com/?p=7278) |
| Herbalanceren met nieuw geld | beide | toegepast | ja (`cashFlowTrades`) | 15 | 10 | [Bogleheads](https://www.bogleheads.org/wiki/Rebalancing), [Vanguard](https://investor.vanguard.com/investor-resources-education/portfolio-management/rebalancing-your-portfolio) |
| Trading 212 €0 commissie (IBKR ~0,05%, min €1,25) | beide | toegepast | ja | 15 | 15 | [quantroutine](https://quantroutine.com/studies/cost-to-invest-10k-europe/), [financialexpertclass](https://financialexpertclass.com/?p=13370) |
| CZ: fysiek goud vrij na 3 jaar | cz | laten nakijken (één bron) | nee | 0 (geen metaal ingevuld) | – | [Rulecalc](https://rulecalc.com/cs/dan/investicni-zlato-dan) |
| CZ: buffer in geldmarkt-ETF i.p.v. spaarrekening | cz | laten nakijken | nee | 0 (geen buffer ingevuld) | – | [Arrows](https://arws.cz/en/news-at-arrows/taxation-of-investment-income-2026), [Money.cz](https://money.cz/novinky-a-tipy/dane/jak-na-daneni-investic-v-roce-2023-co-s-dividendami-a-prodanymi-akciemi/) |
| BE: TOB 0,12% / 0,35% / 1,32% | be | laten nakijken | nee | – | 36 | [Test-Aankoop](https://www.test-aankoop.be/invest/beleggen/fiscaliteit-and-rechten/dossiers/beurstaks-tob/beurstaks-etf-tob-belgie), [Curvo](https://curvo.eu/nl/artikel/hoe-je-de-beurstaks-van-een-etf-berekent) |
| BE: 10% meerwaardebelasting, €10.000 vrij per jaar | be | laten nakijken | nee | – | 60 | [KPMG](https://kpmg.com/be/en/insights/my-tax-compass/corporate-tax-insights/belgian-capital-gains-tax-approved-by-parliament.html), [BNP Paribas Fortis](https://www.bnpparibasfortis.be/en/public/article/capital-gains-tax-on-securities-ten-key-questions) |
| BE: Reynderstaks 30% op obligatie-/geldmarktfondsen | be | laten nakijken | nee | – | 27 | [Curvo](https://curvo.eu/article/reynders-tax), [Test-Aankoop](https://www.test-aankoop.be/invest/fiscaliteit-en-wetgeving/belastingheffing/news/2019/02/obligatiefondsen-complex-distributie-kapitalisatie-meerwaarde-wet-reynders-beurstaks-uitkering) |
| BE: buitenlandse rekening melden (NBB + aangifte) | be | laten nakijken | nee | – | 0 (boete vermijden) | [NBB](https://www.nbb.be/en/central-credit-registers/central-point-contact-accounts-and-financial-contracts-cpc/submission-0), [FOD Financiën](https://fin.belgium.be/en/private-individuals/international/foreign-income-accounts/accounts) |

Totaal bij €10.000: als CZ-inwoner ≈ **€398/jaar toegepast**, ≈ €305/jaar nog open (vooral de DIP); als BE-inwoner
≈ €274 toegepast, ≈ €141 open. Bij €50.000: CZ ≈ €984 toegepast / €375 open; BE ≈ €469 / €703. Het grootste deel
komt van btw-vrij goud (alleen als je echt fysiek metaal koopt) en, als Tsjechisch inwoner, de 3-jaarstest.

Niet bevestigd en daarom niet in de lijst als feit: de exacte overdracht van de Belgische vrijstelling (bronnen
verschillen: €1.000/jaar tot €5.000 of €15.000), het wetsvoorstel om de TOB op Belgisch geregistreerde herbeleggende
ETF's te verlagen (juli 2026, niet gestemd gevonden), de TER van SPYI en de bewaarkost van Xetra-Gold.

## Leerlus

- **Zaterdag 07:23** (`robo_levers_weekly`): één zoekbeurt (goedkoop model, max 5 zoekopdrachten, binnen de daglimiet van
  de leerlus) over de hele lijst; bevindingen alleen met een URL die het zoeken echt teruggaf. Een wijziging, een
  verlopen punt of een nieuw punt telt pas met **twee verschillende sites** (deze week of tot 90 dagen in de wachtrij);
  dan wordt het punt "laten nakijken" met de bewering en de bronnen. Eén site = wachtrij. Een bevestiging ververst de
  datum van de bron. Daarna de gewone onderzoekslens van de leerlus (bewijsbank, Overleg) en het scorebord: punten die
  de robo zelf toepast, toegepast effect in €/jaar, open nakijkpunten, punten met een bron ouder dan 120 dagen.
- Harde lessen: nooit handelen of een geldinstelling veranderen; twee bronnen; elk belastingpunt "laten nakijken".
- Geen Telegram-vraag: alleen de digestregel van het weekverslag.

## Wat er ook veranderd is (22 dec)

- De 3-jaarstest was `3 × 365,25 dagen`: dat kon een lot een dag te vroeg vrij noemen. Nu `exemptFrom`: Praagse
  aankoopdatum + 3 jaar + 1 dag (de wet vraagt méér dan 3 jaar). Laten nakijken hoe de Finanční správa de dag telt.
- Elke wijziging van de robo-instellingen (profiel, goud, modus, startbedrag) staat nu in het logboek met de bron
  (dashboard of API). Waarom het live profiel op "groei" staat, is uit de code niet te zien: de enige weg is POST
  `/api/robo/settings` (de profielknop op het dashboard, of iemand met de admin-sleutel); geen script of test zet het.
