# Datawinkel: Apify Store market study, 15 Dec 2026

Jarne (15 Dec): "Elke keer dat we uploaden, moet jij eerst uitzoeken wat de topverdieners zijn, welke soort databanken
dat zijn, waarom die goed verkopen, waarom die van mij niet goed zouden verkopen."

This is the first run of the Datawinkel agent's weekly Store study (`src/lib/datawinkel.ts`, run by hand with
`src/scripts/datawinkelStudy.ts`). From now on it runs every Monday at 04:37 Prague and its numbers are on the
dashboard's Datawinkel page.

## Method (and what is an estimate)

- Source: the public Apify Store API, `GET https://api.apify.com/v2/store?sortBy=popularity`, read only, one page of
  1,000 at a time with a 1.5 s pause. The Store lists **139,896 Actors**. We read the first **45,000** by popularity and
  stopped when a whole page had no Actor with 3+ monthly users (the dead tail). 0 rate-limit retries, about 2 minutes.
- Per Actor we have: monthly users (`totalUsers30Days`), 7- and 90-day users, total users, total runs, review rating
  and count, pricing model and price. **Apify does not publish revenue.** Revenue below is our estimate:
  `monthly users × min(100-500 billed results × price per result, $2-10) × 0.8` (Apify keeps 20%).
  Calibration: the 43,883 paid third-party Actors summed (users × list price) match Apify's stated ~$1.4M a month paid
  to developers at about 240 results per monthly user, so the band 100-500 brackets the Store average. Many users are
  on free credit and pay nothing; compute costs (which the developer pays on pay-per-event) are not subtracted.
- Clusters: every Actor is put in one data-source cluster by keywords in its title (then description), rules in code
  (`CLUSTERS`). "Good" Actor = 50+ monthly users, rated 4+ by 3+ reviewers. Flags: crowded (6+ good Actors, or 40+
  Actors with the top 3 holding 60%+), open niche (300+ monthly users and at most 2 good Actors), dying/growing from
  week-on-week snapshots (from next week) or, for now, the 30-day/90-day user ratio (steady is about 0.55).

## 1. The Store in numbers

| | |
|---|---|
| Actors in the Store | 139,896 |
| Actors with 3+ monthly users | 15,536 (the median Actor of the 45,000 read has **2** monthly users) |
| Monthly users, all Actors read | 1,381,021 (an Actor counts each user; people use several) |
| Actors with 1,000+ monthly users | 142 |
| Actors with 100+ / 50+ monthly users | 1,035 / 1,784 |
| Share of monthly users of the top 10 / 100 / 1,000 Actors | 29% / 62% / 84% |
| Apify's own Actors | 32% of all monthly users |
| Pricing model | 98% pay-per-event (rental is gone), 2% free |
| Median price, Actors with 1,000+ users | **$2.00 per 1,000 results** |
| Median price, Actors with fewer than 50 users | $2.99 per 1,000 results |
| Top 100 Actors | median 34 reviews, median rating 4.68 |

The Store is a winner-takes-most market: a few hundred Actors take almost all the users, and the winners are *cheaper*
than the losers.

## 2. The top earners

Estimated monthly payout (formula above), highest first, all from the Store API on 15 Dec:

| Actor (publisher) | Monthly users | Total users | Rating (reviews) | Price /1,000 | Est. $/month |
|---|---|---|---|---|---|
| Google Maps Scraper (compass) | 50,097 | 742,814 | 4.71 (1,821) | $4.00 | 16,000-80,000 |
| Instagram Scraper (apify) | 73,242 | 535,664 | 4.68 (608) | $2.70 | 15,800-79,100 |
| TikTok Scraper (clockworks) | 39,576 | 429,366 | 4.76 (371) | $3.70 | 11,700-58,600 |
| Instagram Profile Scraper (apify) | 49,084 | 334,862 | 4.39 (176) | $2.60 | 10,200-51,000 |
| Google Search Results Scraper (apify) | 27,063 | 256,179 | 4.67 (220) | $4.50 | 9,700-48,700 |
| Facebook Pages Scraper (apify) | 9,967 | 85,434 | 4.70 (56) | $12.00 | 9,600-47,800 |
| Web Search (apify) | 23,416 | 37,385 | 5.0 (1) | $5.00 | 9,400-46,800 |
| Facebook Posts Scraper (apify) | 19,758 | 158,550 | 4.67 (235) | $5.00 | 7,900-39,500 |
| YouTube Scraper (streamers) | 18,923 | 225,801 | 4.06 (198) | $4.00 | 6,100-30,300 |
| Web Fetch (apify) | 47,140 | 106,762 | 5.0 (4) | $1.50 | 5,700-28,300 |
| LinkedIn Profile Scraper + Email, No Cookies (harvestapi) | 16,886 | 112,247 | 4.64 (93) | $4.00 | 5,400-27,000 |
| Instagram Transcript Scraper (steadyfetch) | 4,595 | 10,526 | 5.0 (1) | $15.00 | 5,500-27,600 |

By data source (cluster), monthly users and our flags:

| Cluster | Actors | Monthly users | Good | Top 3 share | Median /1,000 | Est. $/month (cluster) | Flag |
|---|---|---|---|---|---|---|---|
| Instagram | 1,626 | 289,858 | 56 | 54% | $2.50 | 66k-332k | crowded |
| LinkedIn | 1,474 | 161,392 | 69 | 28% | $2.50 | 42k-209k | crowded |
| Facebook | 1,142 | 102,995 | 42 | 41% | $2.99 | 38k-192k | crowded |
| TikTok | 1,509 | 102,575 | 43 | 56% | $2.00 | 24k-119k | crowded |
| Web pages to text for LLMs/RAG | 452 | 80,365 | 5 | **96%** (Apify's own) | $2.50 | 10k-49k | crowded |
| Google Maps | 728 | 74,631 | 19 | 84% | $2.50 | 19k-95k | crowded |
| YouTube | 1,430 | 68,385 | 29 | 47% | $2.00 | 19k-98k | crowded |
| Jobs | 3,527 | 52,386 | 35 | 22% | $2.00 | 10k-49k | crowded |
| Google Search | 686 | 44,644 | 14 | 75% | $2.00 | 14k-73k | crowded |
| Contacts and leads | 3,685 | 44,111 | 44 | 20% | $3.50 | 18k-91k | crowded |
| Travel (Booking, flights, Tripadvisor) | 928 | 12,231 | 12 | 31% | $2.49 | 3k-17k | crowded |
| AI generation / AI search answers | 513 | 7,950 | 5 | 17% | $10.00 | 6k-32k | - |
| News and articles | 889 | 5,470 | 2 | 23% | $3.00 | 2k-8k | open niche |
| Government and open data | 1,360 | 4,372 | 3 | 11% | $4.00 | 2k-12k | - |
| **Open map data (OSM, Wikipedia, geocoding)** | **141** | **366** | **0** | 33% | $2.00 | **58-340** | open niche (small) |

69% of all monthly users are in clusters that are personal data or sites whose terms forbid scraping (Instagram,
LinkedIn, Facebook, TikTok, X, YouTube, Google Maps/Search, Amazon, contacts and leads). Those are off limits for us
(no personal data, no ban risk).

## 3. Why the top ones sell

1. **A brand name people already search for.** "Google Maps Scraper", "Instagram Scraper", "TikTok Scraper": the
   title is the source's name plus "Scraper". Buyers search the Store (and Google, and AI assistants) for the source.
   Travel shows the same: Booking (204 Actors, 4,628 users), Airbnb (249, 3,665), Google Flights (83, 2,058),
   Tripadvisor (107, 2,093). Generic or clever titles get nothing.
2. **Data that is hard to get any other way**, mostly behind logins or anti-bot walls (social networks, Google). The
   value is the scraping work, which is exactly what our rules exclude.
3. **Early, then compounding.** Leaders have 100k-750k total users and hundreds to 1,821 reviews; the Store ranks on
   usage and reviews, so they stay on top. Top 100 median: 34 reviews, 4.68 stars.
4. **Cheap per result.** Median $2 per 1,000 for Actors with 1,000+ users, against $2.99 for those under 50.
5. **Built for AI agents.** Apify's own "Web Fetch" (47k users), "RAG Web Browser" (18k) and "Web Search" (23k) are
   tools for LLM agents (MCP); 2,282 Actors mention MCP or AI agents and have 83,628 monthly users together.
6. **Trust signals in the title**: "No Cookies"/"No login" (1,573 Actors, 129,658 users), a price in the title
   ("$1/1K"), "Most Comprehensive". Verified and well-known publishers (apify, compass, clockworks, harvestapi, apidojo)
   own the top 100.

## 4. Honest assessment of our two Actors

Status on 15 Dec: both are pushed to Apify (Jarne's `apify push` succeeded) but **not public in the Store yet**, so they
have no users. The Store crawl does not list them.

### Top Sights Near Any Place, Ranked by Wikipedia Interest ($3 per 1,000)

- **Demand is tiny.** Everything with "attraction / tourist / things to do" in the title: 28 Actors, **103 monthly users
  together**. Wikipedia/Wikidata Actors: 45 Actors, 69 monthly users. OpenStreetMap/POI: 39 Actors, 83. The whole open
  map data cluster: 141 Actors, 366 monthly users, not one "good" Actor. People who want sights search
  "Tripadvisor" (maxcopell's two Actors: 1,052 + 506 monthly users at $5 per 1,000) or "Google Maps".
- **It is unique** (nobody ranks sights by real interest), but unique in a niche nobody searches for. "Ranked by
  Wikipedia Interest" is not a search term.
- **Price** $3 per 1,000 is above the cluster median ($2) and the median of successful Actors ($2).
- Expected: a handful of users a month, **$0-20 a month**. It would not sell well as it stands; it can still be a cheap
  experiment because it costs nothing to keep.

### Places Along a Route: Fuel, EV Chargers, Campsites ($1.50 per 1,000)

- **Also tiny demand.** EV charging Actors: 5 Actors, 6 monthly users. Gas station/fuel: 22 Actors, 101 users (leader:
  "Gas Prices API" by johnvc, 49 users, because it has prices). Directions/route Actors: Google Maps Directions variants
  51 + 39 + 18 users. No Actor searches along a line, so it is a real gap, but there is no proof anyone looks for it.
- **Reliability risk.** Jarne's first test run (Munich to Verona) returned 204 places but OpenStreetMap's Overpass
  servers did not answer for 300 of 410 km ("Incomplete ... places there are missing"). A buyer's first run like that
  means a refund request or a 1-star review, and Apify's daily automated tests remove Actors that keep failing. This
  must be solid before publishing (more Overpass mirrors, smaller queries with retries, and a clear "complete: false"
  flag that is never charged).
- Price $1.50 is fine (below the median).
- Expected: **$0-20 a month** at first; more only if route planners or AI trip agents discover it.

### Concrete fixes (also on the dashboard, recomputed every week)

1. **Publish only after the reliability fix** for Places Along a Route; do not charge for incomplete stretches.
2. **Titles with words people search**: put the source and "API/Scraper" first, e.g. "OpenStreetMap POI Along a
   Route API: Gas Stations, EV Chargers, Campsites" and "Tourist Attractions API: Top Sights Ranked (Wikipedia,
   OpenStreetMap)". The leaders of our cluster use "OpenStreetMap" and "POI"; add "no API key" (the Google
   alternatives' selling point). Keep titles near 60 characters.
3. **Price** Top Sights at $2 per 1,000 (cluster and Store median); keep Places Along a Route at $1.50.
4. **Categories** in Apify Console: Travel, Maps and local businesses, Places (what the leaders use).
5. **AI agents**: say in both READMEs that they work as tools for AI agents through Apify's MCP server (an AI trip
   planner asking "what is worth seeing near X" or "where can I charge on the way"); that is where Store growth is.
6. **Sample output and use cases** are already in both READMEs; keep a short JSON example at the top.
7. **Never** buy or ask for fake reviews; answer Issues fast (Apify counts it).

## 5. What this means for the next Actors

- Open data is legal and safe but has little demand on the Store: the money is in brand-name sources, and most of
  those are off limits for us. A new Actor needs a **brand-name or clearly searched question** that open data or an
  official API can answer legally.
- Candidates worth a look by the lab (all need Jarne's Yes first, nothing is built yet): AI search answer tracking
  through the official OpenAI/Perplexity APIs (ChatGPT/Perplexity search Actors: 504 + 434 + 392 monthly users at
  $10-200 per 1,000; we already run AI-visibility checks), and government/open data with a known name (fragmented:
  1,360 Actors, top 3 hold 11%, only 3 good ones).
- Every proposal from the agent now comes with the cluster's leaders and their numbers, why they sell, the gap, why
  ours could fail, price and build effort.

## Uncertain

- Revenue is estimated; Apify publishes users and runs, not money. The calibration rests on Apify's stated ~$1.4M a
  month payout (reported in 2026, see RESEARCH.md) and on list prices (discount tiers lower the real price).
- Monthly users are distinct users per Actor; one person using five Actors counts five times.
- Clustering by keywords is rough (some Actors land in "other", about 2% of users); the dashboard shows the leaders so
  a wrong cluster is visible.
- The 30/90-day ratio is only a weak growth signal; real week-on-week growth starts with the second snapshot
  (Monday 22 Dec).
