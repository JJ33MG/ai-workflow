# Waarom de Meta-reclame van RoamGem niets oplevert (31 dec 2026, 02:00)

Bron van de cijfers: `/api/roamgem/ads` (Meta, 00:32 UTC) en `/api/stats` van RoamGem.

| Wat | Cijfer |
| --- | --- |
| Uitgegeven / goedgekeurd | €55,52 van €168 |
| Bezoeken, geplande reizen, verkopen | 1.279, 4, 0 |
| Kosten per geplande reis | €13,88 |
| Betaalde bezoekers die 10 s blijven (7 dagen) | 61 van 531 (11%) |

1. **Verkeerd doel.** De campagne vraagt Meta om paginabezoeken (`LANDING_PAGE_VIEWS`), dus zoekt Meta mensen die tikken,
   geen mensen die plannen. Jon Loomer zegt hetzelfde: zulke bezoekers kopen zelden. Een gecontroleerde test met een klein
   budget is niet gevonden: dit is ervaring van adverteerders, geen bewijs.
2. **Veel tikken zonder interesse.** story-grindelwald: 804 bezoeken, €22,96, 0 reizen (CTR 13,6%).
   story-dolomites: 151 bezoeken, €9,27, 3 reizen. Waarschijnlijk veel tikken per ongeluk; niet bewezen.
3. **Landing.** Drie van de vier reizen kwamen toen de advertentie de planner opende (23 en 24 dec), één sinds de
   kant-en-klare reis. Aanwijzing, te weinig aantallen voor zekerheid.
4. **De rekensom.** Een bezoek van de nieuwe advertentie kost ongeveer €0,17. Met een Trip pass van €4,99 moet dan 3,4% van
   alle bezoekers kopen om quitte te spelen, nog zonder kosten en btw. Bij €0,04 is dat 0,9%. Nu koopt 0%.

Niet als bewijs gebruiken: Facebook tegenover Instagram in de trechter. `paywall_seen` telt sinds 24 dec en `trip_view`
sinds 25 dec, en gratis en betaald verkeer staan daar door elkaar.

## Voorstel (binnen de goedgekeurde €168, €8 per dag)
- Oude campagne uit. Nieuwe campagne met als doel een geplande reis, of een vaker voorkomend teken van echte interesse als
  Meta te weinig geplande reizen ziet (richtlijn: ongeveer 50 per week per advertentieset).
- Maatstaf: kosten per geplande reis. Einddatum: 7 dagen na de start. Stop eerder bij €25 zonder 3 geplande reizen.
- Zakt een geplande reis niet onder €3, dan stopt Meta en gaat de rest van het geld er niet heen.

Overleg-vraag aan mkt-roadgem en roamgem-growth: `cmyaumyb200me14ce1fgrfkn3`.

Bronnen: jonloomer.com/meta-campaign-objectives-best-practices, foxa-digital.com/blog/meta-ads-low-conversion-volume,
wittelsbach.ai/blog/meta-ads-performance-goal-selection.

## Aanvulling 07:35: de nieuwe campagne kan bijna niets leren
Voor het eerst uit Meta zelf gelezen (pixel, laatste 7 dagen): 20 paginabezoeken en 0 geplande reizen, uit de browser; van onze
server niets. RoamGem telde in die week 531 betaalde bezoekers en 4 reizen via reclame. Meta krijgt alleen iets door van wie ja
zegt op marketingcookies, en dat hoort zo. De nieuwe campagne stuurt op geplande reizen, dus op een signaal dat nu niet
binnenkomt; ook met ieders toestemming zijn 4 reizen per week ver van de richtlijn van ongeveer 50.
Rekensom: ook bij het doel van €3 per reis moet ongeveer 6 op de 10 planners de Trip pass (€4,99) kopen om quitte te spelen.
Advies aan Jarne: niet starten; terugkijken zodra er zonder reclame echte kopers zijn.
