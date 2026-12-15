# RoamGem: groeistrategie (levend document)

Versie 1, 2026-12-15 (startversie uit onze cijfers (LEARNINGS) en het eerste onderzoek; de agent werkt dit elke week bij). Geschreven door de agent `roamgem-growth` (src/agents/roamgemGrowth.ts); elke week opnieuw geëxporteerd. De agent geeft nooit zelf geld uit en post niets: betaalde tests zijn voorstellen met exact budget die Jarne goedkeurt en zelf aanzet.

## Samenvatting

Organisch eerst: RoamGem groeit nu via YouTube Shorts (95% van de views komt uit de Shorts-feed, dus de eerste seconde beslist) en Reels. De sterkste formats zijn korte vragen waar iedereen een mening over heeft ("Do you need a vignette in Norway?", Famous or hidden?). Geld voor advertenties pas na 2 weken meten van de organische basis en alleen als kleine test met exact budget; de concurrent die het best groeit (Polarsteps) groeit via het product en delen, niet via ads.

## Doelgroepen

- **Europese roadtrippers met de auto**: Grootste groep; hun vragen gaan over kosten, tol en vignetten, precies wat RoamGem uitrekent. Waar: YouTube Shorts, Instagram Reels, Pinterest-zoekopdrachten.
- **Camper- en caravanreizigers**: Lange reizen, plannen veel vooruit, zoeken slaapplekken. Waar: Facebook-groepen, fora, Pinterest.
- **EV-rijders op lange afstand**: Laadstops en kosten per land zijn een echte pijn. Waar: EV-fora, r/electricvehicles, YouTube.

## Positionering

AI stelt voor, RoamGem controleert: de echte kosten van je roadtrip per dag en gecontroleerde gems onderweg, in seconden.

## Kanaalmix

| Kanaal | Rol | Aandeel | KPI | Waarom |
|---|---|---|---|---|
| YouTube Shorts | Bereik en merk; vraag-hooks | 40% | yt_views_day | 95% van onze views komt uit de Shorts-feed; ja/nee-vragen halen 200+ views op dag 1. |
| Instagram/Facebook Reels | Zelfde video's, tweede publiek | 20% | ig_views_day | De kostenvraag (Garda) won op Instagram. |
| Pinterest | Zoekverkeer naar routepagina's | 15% | affiliate_clicks_7d | Reisplanning wordt op Pinterest gezocht; pins blijven maanden werken. |
| SEO-pagina's (routes, kosten per land) | Blijvend verkeer, ook uit AI-zoekmachines | 15% | users_new_7d | Elke kostenvraag is ook een zoekopdracht. |
| Communities en partners | Eerste gebruikers en feedback | 10% | users_new_7d | Polarsteps groeit via delen; fora en groepen alleen met toestemming van beheerders. |

## Budgetscenario's

| Per dag | Plan | Verwacht | Hoe gemeten |
|---|---|---|---|
| €0 | 2 Shorts/Reels per dag (minstens 1 vraag-hook), 3 pins per dag, 2 SEO-pagina's per week, launch-posts volgens docs/roamgem-launch. | Op basis van dec: 150-300 YouTube-views per Short op dag 1; gebruikers vooral uit eigen netwerk tot de harde lancering. | yt_views_day, ig_views_day, users_new_7d (scoreboard) |
| €5 | Pas na 2 weken organische basis: de beste Short als Meta-advertentie (Reels-plaatsing) naar de site, 14 dagen, €70 totaal. | Onzeker: benchmarks voor reis-apps lopen van ±$1 tot ±$29 per installatie; verwacht 5-40 aanmeldingen, de test zelf is het doel. | Kosten per aanmelding (Meta-rapport + users_new_7d tegen de basislijn) |
| €20 | Alleen als €5/dag een kost per aanmelding onder €2 haalt: verdelen over Meta en Google Search op kosten-zoekwoorden, 14 dagen. | Lineair naar 4x de €5-resultaten als de kost per aanmelding standhoudt; anders stoppen. | Kosten per aanmelding en per Plus-lid; stoppen bij >€3 per aanmelding |

## Creatieve invalshoeken

- **Do you need a vignette in <land>?**: Ja/nee-vraag, beste starter in dec (Noorwegen 237, Zwitserland 204 views).
- **Famous or hidden? <beroemde plek> tegen een plek 5 km verder**: 280 views op dag 1, iedereen heeft een mening.
- **What does a drive to <bestemming> really cost?**: Won op Instagram (114 views tegen 3-7).

## Testplan (2 weken)

| Dagen | Actie | Meten |
|---|---|---|
| 1-7 | Openingstest: helft van de Shorts opent op het bewegende beeld met de vraag erover, helft op de rode kaart. | yt_views_day en yt_avg_view_pct per opening |
| 1-14 | Elke dag minstens één ja/nee-vraag over kosten of regels per land. | yt_views_day |
| 3-14 | 3 pins per dag naar routepagina's met de kostenvraag in de titel. | affiliate_clicks_7d, users_new_7d |
| 8-14 | Voorstel (niet gestart): €5/dag Meta-test met de winnende Short, exact €70. | kosten per aanmelding |

## Open vragen

- Hoeveel van de nieuwe gebruikers komen uit YouTube, Instagram of zoeken? (RoamGem meet nog geen bron per aanmelding)
- Wat kost een aanmelding (niet een installatie) voor een reis-webapp in Europa in 2026?

## Bronnen

- https://superads.ai/facebook-ads-costs/cost-per-app-install/recreation-and-travel
- https://singular.net/quarterly-report-2026-q1
- https://news.polarsteps.com/news/20-million-travelers-and-counting-tech-success-story-polarsteps-celebrates-its-fast-growing-community
- https://news.polarsteps.com/news/polarsteps-in-the-news-in-2025
- https://sojern.com/blog/roadtrips-are-taking-off-tips-for-destination-marketers-to-engage-modern-adventure-seeking-travelers

## Bewijsbank (laatste)

- Meta cost per app install for Recreation & Travel apps (all countries) swung from about $29 in July 2025 to about $7 in December 2025 (vendor tool, method unclear). ($29.22 -> $7.32 CPI, Meta, 2025): https://www.superads.ai/facebook-ads-costs/cost-per-app-install/recreation-and-travel
- Across all app categories, global CPI rose 8.4% to $1.12 and CPM 4.6% to $2.88 in Q1 2026 (Singular; not travel-specific). (CPI $1.12, CPM $2.88, global, Q1 2026): https://www.singular.net/quarterly-report-2026-q1
- Polarsteps passed 20 million travelers and attributes its growth mainly to the product and word of mouth, not paid marketing; each user invites about five friends to follow a trip. (20M travelers; ~5 followers invited per user): https://news.polarsteps.com/news/20-million-travelers-and-counting-tech-success-story-polarsteps-celebrates-its-fast-growing-community
- Polarsteps reported strong 2025 growth in France (press coverage), driven by sharing trips with friends and family. (+290% French travelers year on year (reported)): https://news.polarsteps.com/news/polarsteps-in-the-news-in-2025
- The global drive-vacation market is projected to grow from $90.44 billion in 2025 to over $138 billion by 2034 (Sojern). ($90.44B (2025) -> $138B (2034)): https://www.sojern.com/blog/roadtrips-are-taking-off-tips-for-destination-marketers-to-engage-modern-adventure-seeking-travelers
