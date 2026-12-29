# Plan, vastgelegd voor het bekijken van vooruit-resultaten
Geschreven: 2026-12-29T16:01:19Z. Op dit moment is alleen de ranglijst bekeken (aantallen, volumeverdeling, opname-regel) en de vorm van 3 portfolio-antwoorden. De steekproef wordt nog opgehaald; er is nog geen enkel rendement berekend.

## Steekproef
- Ranglijst 29-12-2026: 48.888 accounts. Opname-regel, afgelezen uit de data: totaal volume >= $10 mln OF vandaag >= $100.000 op de rekening. De tweede deur is vooruitkijken (alleen wie nu rijk is) en valt af. Kader: 41.805 accounts met volume >= $10 mln, inclusief 24.058 waar nu < $100 op staat (veel leeg of opgeblazen).
- Willekeurig 3.000 daaruit (seed 20261229; minimaal 1.500 als de tijd op is, in dezelfde willekeurige volgorde).
- Restfout: de $10 mln kan pas NA de keuzedatum gehaald zijn; dat geldt voor gekozen en willekeurige traders gelijk. Kleine traders (< $10 mln) ontbreken.

## Data
portfolio allTime/perpAllTime: samen hooguit ~100 punten per account, stappen van 7-14 dagen (soms langer). Dus geen dagcijfers.
Rendement per stap = winst / (saldo begin + max(netto storting, 0)); netto storting = verandering saldo - winst. Stappen aan elkaar gerekend. Saldo < $100 en geen storting: 0%.

## Keuzedatums
T(k) = 2026-12-29 00:00 UTC - 30k dagen. Hoofdtest k = 6..1. Controle vooraf afgesproken: k = 12..7.
Keuze gebruikt alleen punten <= T; p0 = laatste punt <= T. Vooruit = p0 tot p0 + 30 dagen (laatste stap lineair afgekapt). BTC over dezelfde vensters.

## Wie mag meedoen op T (alles toen bekend)
saldo p0 >= $5.000; p0 hooguit 16 dagen voor T; >= 90 dagen geschiedenis; winst veranderde in >= 75% van de stappen van de laatste 90 dagen; som |totaal - perp| van de winststappen <= 20% van som |totaal| (anders is het geen perp-trader die we kunnen volgen).

## Regels (telkens de beste 6)
Terugblik L = 180 dagen (minstens 90 beschikbaar). idx = aaneengerekend rendement; dd = grootste daling van idx.
- R1 rustige stijger: hoogste rendement / (dd + 5%), rendement > 0.
- R2 constant: hoogste deel winstgevende stappen; beste stap <= 40% van de som van de winststappen in $ ; gelijk = R1-score.
- R3 meetbaar goed: hoogste t-waarde (gemiddelde/spreiding x wortel n) van de staprendementen over max 365 dagen, >= 8 stappen, beste stap <= 40%.
- R4 echt volgbaar: loop de R1-lijst af (max 25) en neem de eerste 6 die op fills in de 60 dagen voor T voldoen: >= 20 afgesloten posities, <= 10 nieuwe posities per dag, mediane duur >= 30 min, grootste winst <= 30% van alle winsten samen, grootste positie <= 5x saldo. Fills niet meer op te halen (grens 10.000): overslaan en tellen.
- R5 groot en gestaag: saldo >= $100.000 en winst in elk van de laatste drie blokken van 30 dagen; dan R1-score.

## Vergelijking
(a) 10.000 keer willekeurig 6 uit dezelfde toegelaten groep per datum; (b) 6 met hoogste rendement laatste 30 dagen; (c) BTC vasthouden.
Hoofdmaat: gemiddelde van de 6, per account begrensd op +100% (tegen een uitschieter); onbegrensd en mediaan ernaast.

## Een regel "houdt" alleen als alles klopt
1. gemiddelde over de 6 hoofddatums hoger dan willekeurig, p < 0,01 (0,05 gedeeld door 5 regels);
2. positief op >= 4 van 6 datums;
3. ook beter dan willekeurig gemiddeld op k = 12..7;
4. kopieer-simulatie na kosten positief en beter dan die van willekeurige traders.
Anders: "houdt niet" en geen adreslijst.

## Kopieer-simulatie
Voor R4 (altijd) en de beste van R1/R2/R3/R5 op de hoofdmaat, plus 6 willekeurige toegelaten traders per datum (seed 7). Venster T tot T+30.
- Nieuwe positie (van nul of omgedraaid) = instap, bijkopen negeren, afbouwen naar rato, sluiten = uit. Posities die op T al open stonden niet. Nog open op T+30: waarderen tegen uurkoers.
- Inleg 10% van vast startkapitaal per positie, max 10 tegelijk, geen hefboom, geen herbelegging. Rest overslaan en tellen.
- Kosten per kant: taker 0,045% + slippage 0,05% (BTC, ETH, SOL) of 0,10% (rest); funding uit fundingHistory voor posities >= 8 uur.
- Vertraging: 1-minuutkoersen bestaan maar ~3,5 dag terug. Daarom twee grenzen: gunstig = hun prijs + slippage; ongunstig = opening van de volgende uurkaars. Hoofdcijfer = ongunstig en gunstig allebei tonen; "positief" eist beide.
- Te snel = gesloten binnen 60 s (niet gevolgd, geteld). Te klein = hun positie < $10.

## Onzekerheid en controle
Bootstrap (5.000x): datums trekken en binnen elke datum de 6 traders. Hoofdcijfers nog eens berekend met los geschreven code. Alles na de eerste vooruit-uitkomst heet "verkennend".

---
# Wijziging op verzoek van Jarne: iedereen tegen iedereen
Geschreven: 2026-12-29T16:06:43Z. Gezien tot nu: 173 van de 3.000 portfolio's zijn binnen; alleen aantallen toegelaten en gekozen accounts bekeken (op 43 accounts), geen enkel vooruit-rendement. De eerste versie staat in plan_v1.md (sha256 in plan.sha256).
De regels R1 t/m R5 vervallen en worden niet berekend. Steekproef, rendementsformule, toelatingseisen, kosten en kopieer-simulatie blijven.

## Maandcijfers
Blokken van 30 dagen, teruggeteld vanaf de peildatum T, hooguit 36. Alleen punten <= T; het laatste blok telt vanaf 15 bekende dagen. Een maand is actief als de winst veranderde en er in dat blok ooit >= $1.000 stond. Maandrendement begrensd op -100%..+100%.

## Duel
Elk paar precies 1 keer, alleen over maanden waarin beiden actief waren, minstens 6 samen. Maat = gemiddeld maandrendement / wortel(spreiding^2 + 3%^2). De 3% voorkomt dat een bijna stilstaande rekening wint. Hoogste wint, gelijk = half.
## Score
Gewicht van een duel w = min(samen,12)/12. Score = (som w x winst + 0,5 C) / (som w + C), C = 25% van het aantal spelers. Weinig duels of korte overlap trekt dus naar 50%.
Spelers = iedereen uit de steekproef met >= 6 actieve maanden op T, ook wie intussen leeg is. Gekozen wordt de hoogste die ook aan de toelatingseisen voldoet (nu nog actief, >= $5.000, perp-trader).

## Versies (3 toetsen)
- LB: hele geschiedenis (max 36 maanden). HOOFDVERSIE.
- L12: alleen de laatste 12 maanden.
- LBV: LB, maar van boven af (max 25) alleen wie op fills in de 60 dagen voor T volgbaar is (de eisen van de oude R4). Alleen k = 6..1.

## Vooruit-test
Peildatums k = 12..1 (T = 29-12-2026 min 30k dagen), top 6, elk apart en samen, 30 dagen erna; ook 90 dagen erna (k = 12..3, overlappende vensters, bijkomend). Per gekozen trader ook de plaats (percentiel) van zijn vooruit-rendement onder alle toegelaten traders; 50 = toeval.
Tegen: 10.000 willekeurige zestallen, top 6 van vorige maand, BTC.
Een versie houdt alleen als: (1) p < 0,0167 tegen willekeurig; (2) positief op >= 2/3 van de datums; (3) gemiddeld percentiel > 50 in zowel k 12..7 als 6..1 (LBV: 6..4 en 3..1); (4) kopie na kosten positief in beide vertragingsgrenzen en beter dan de kopie van willekeurige traders (k = 6..1).
Alleen dan volgt een lijst van 6 adressen. Dan geldt voor 30 dagen papier: geslaagd = na kosten positief EN beter dan het mediane resultaat van 6 willekeurige traders, met >= 30 trades.

## Stabiliteit
Spearman tussen twee losse ranglijsten: maanden 12-7 tegen 6-1 (min 4 samen) en maanden 24-13 tegen 12-1 (min 6), voor wie in beide staat. Let op: wie tussendoor verdween valt weg, dat maakt het eerder te mooi.
