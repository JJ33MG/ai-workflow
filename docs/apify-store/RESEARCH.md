# Datawinkel (Apify Store): research, 15 Dec 2026

Jarne approved the pitch "Datawinkel voor AI-bouwers" on 15 Dec: build small data robots (Actors), publish them on
Apify Store, buyers find them there and pay per result. This file holds what was checked before building, with
sources. Method note: apify.com and docs.apify.com could not be opened from the build sandbox and the Firecrawl
credits were used up, so the official documentation was read from its source repository (github.com/apify/apify-docs,
the files behind docs.apify.com) and the Store was surveyed through web search snapshots of Store pages. User counts
on Store pages were only visible for a few Actors; where a number is given below, it is the number on that page.

## 1. How earning on Apify Store works now

| Topic | What the official docs say (Dec 2026) | Source |
|---|---|---|
| Pricing models | **Pay per event (PPE)** or **pay per usage** (free beyond platform costs). Rental (monthly fee) is gone: no new rentals from 1 Apr 2026, closed 1 Oct 2026. "Pay per result" is now done as PPE with the synthetic event `apify-default-dataset-item` (charged for every item written to the default dataset). | docs.apify.com/platform/actors/publishing/monetize ; blog.apify.com/standardizing-actor-pricing |
| Our share | `profit = 0.8 × revenue − platform costs`. Apify keeps 20%. | docs.apify.com/platform/actors/publishing/monetize/pricing-and-costs |
| Who pays compute on PPE | **We do**: platform usage of paying users' runs is deducted from our payout (users can be made to pay it, but that hurts the Store quality score). Free-plan users bring no revenue and Apify covers their usage. An Actor with a loss in a month counts as $0, it never reduces other Actors' profit, and we never pay Apify for other people's runs. | same, and …/pay-per-event |
| Start event | `apify-actor-start`, default $0.00005 per run, Apify covers the first 5 s of compute. Keep it. | …/pay-per-event |
| Compute price | $0.20 per compute unit (1 GB-hour) for FREE/BRONZE users, $0.16 SILVER, $0.13 GOLD; dataset writes $0.005 per 1,000. | …/pricing-and-costs |
| Price changes | Raising a price, a new paid event or a model change takes 14 days and can be done once a month per Actor; with no paying users it is immediate. Lowering is immediate. | …/set-up-monetization |
| Payouts | Invoice on the 11th for the previous month, auto-approved on the 14th, paid on the 21st-25th. Minimum **$20 via PayPal or Wise**, $100 for other methods (bank transfer by SWIFT from the Czech Republic, $10-50 fees). Needs billing details, a payout method and identity verification (KYC: photo of ID card or driving licence). | …/monetize/monthly-payouts |
| Publishing rules | Accept the Store Publishing Terms, build and run once, README, input and output schemas; more than 10 public Actors or full permissions needs identity verification. Plan about 2 hours a week of maintenance per public Actor; Apify runs automated daily tests on every public Actor and removes ones that keep failing. | …/publishing/publish, …/publishing |
| AI agents as buyers | AI agents can pay for an Actor without an Apify account (prepaid token, "Apify AGI"/x402) if the Actor uses **limited permissions** (the default; ours do). Every Store Actor is also a tool in Apify's MCP server for Claude, Cursor and others. | …/monetize (Agentic payments), …/development/permissions |
| Store search | Since late 2026, crowded categories (news, finance, monitoring) show fewer, proven Actors; categories are assigned automatically from the README and output schema. Narrow, clearly described use cases rank better. | blog.apify.com/apify-store-search-update |
| Testing costs | Our own test runs come out of our prepaid usage. The free plan includes $5 a month, enough for building and testing these two Actors. (Optional "Creator plan": $1/month billed $6 for 6 months, one-time $500 usage bonus; not needed now.) | apify.com/pricing/creator-plan |

Money reality: Apify says its top independent creators make over $10,000 a month and that it pays about $1.4M a month
to about 3,000 developers (agentbyline.com, reinventing.ai). That is an average near $470, but heavily skewed to the
top. A May 2026 count found 25,787 Actors with 480,052 users active in 30 days in total (signalcensus.pages.dev).
Developers with several niche Actors report about $100-150 a month for seven Actors (dev.to/weeknds). Realistic for us:
first paying run 1-3 weeks after publishing, $0-50 in the first months, more only if an Actor ranks well.

## 2. What the Store looks like (survey of 15 Dec)

The striking finding: almost every public open-data source already has **5 to 20 wrapper Actors**, most published by
a few bulk publishers (parseforge, automation-lab, crawlerbros, studio-amba, …), each with very few users:

| Area | Competing Actors seen | Users where visible | Prices seen |
|---|---|---|---|
| EU tenders (TED) | 15+ (realrakhat, memo23, ivladimir, dltik, rowcraft, publicmoney, tinyrex, …) | dltik: 8 users total, 4 monthly | $2-5 per 1,000 |
| UK tenders | 12+ | not visible | $1-3.50 per 1,000 |
| EU Funding & Tenders (grants) | 8+ | not visible | parseforge from $6.23 per 1,000 |
| SEC EDGAR | 15+ | mostly 0-1 monthly users; best seen 19 in 30 days | $0.35-29 per 1,000 or $8-19/month |
| Hugging Face models | 12+ | parseforge 29 users, 5 monthly; others 1-2 | $2-6 per 1,000 |
| Public holidays | 8+ | not visible | low |
| JSON-LD / schema.org | 10+ | most 0 ratings, few users | $0.50-20 per 1,000 |
| llms.txt generators | 15+ | not visible | $0.01-0.05 per site |
| OpenStreetMap places (box/radius) | 12+ | not visible | $0.30-3 per 1,000 |
| Wikivoyage / Wikipedia pageviews | 4 Wikivoyage, 10+ pageview tools | not visible | $0.50-10 per 1,000 |
| Product recalls (FDA, CPSC, Safety Gate) | 15+, of which 6 for EU Safety Gate | not visible | from $2.40 per 1,000 |

Conclusion: a plain wrapper of an open API is not a gap any more. What is still open is **a different question on the
same open data**, where the Actor does real work (geometry, joining sources, ranking) that a buyer cannot get from the
raw API in one call. Those are also things we do well already for RoamGem.

## 3. Niches

Hard rules used: broad international English audience; sources whose terms allow automated access (official APIs,
open data); no personal data, no logins, no paywalls or captchas; no LinkedIn/Facebook/Instagram/Amazon-type targets.

### Niche 1 (built): top sights near any place, ranked by real interest

- **Gap:** searches for an Actor that combines a geo search with Wikipedia pageview ranking found none; the nearest are
  Wikivoyage article scrapers (crawlergang, crawlerbros from $3/1k, parseforge from $10/1k, ninhothedev from $0.50/1k),
  OpenStreetMap attraction lists (dataquarry, automation-lab) that cannot tell a famous sight from a small one, and
  pageview tools (parseforge, compute-edge, bgfc97, …) that need article titles as input.
- **Who pays:** builders of AI trip planners and travel apps (the RoamGem use case), travel content and SEO sites
  ("top things to do in …" for thousands of cities), tour operators, hotels, researchers. AI agents calling it as an MCP
  tool.
- **Why we can win:** one call gives a ranked, typed, filtered list with images and summaries, for any place and any
  Wikipedia language; it is exactly the "which gems are worth it" problem RoamGem solves. Cheap to run (official APIs,
  ~20 requests per place), so a low price still leaves a good margin.
- **Price:** $3.00 per 1,000 sights. Compute per place is a fraction of a cent.
- **Legal:** Wikimedia APIs allow automated access with an identifying User-Agent and a modest rate (at most 4
  requests at once, 2 to the Wikidata Query Service); text is CC BY-SA 4.0 (every item carries the licence and article
  URL), Wikidata and pageviews are CC0,
  images keep their own Commons licence (we give the file page). Sources: mediawiki.org/wiki/Wikimedia_APIs/Access_policy,
  doc.wikimedia.org analytics API access policy.

### Niche 2 (built): places along a route (corridor search on OpenStreetMap)

- **Gap:** no Store Actor takes a route, polyline or GPX; OpenStreetMap Actors search a city, box or circle, and an EV
  charger Actor (ninhothedev, from $0.50/1k) tells users to chain radius searches by hand for a corridor.
- **Demand proof:** Google sells "Search Along Route" in its Places API and NextBillion.ai sells the same; the
  OpenStreetMap forum has repeated "POIs along a route" questions with no ready tool (community.openstreetmap.org,
  help.openstreetmap.org).
- **Who pays:** EV route planners, fleet and truck logistics (fuel with HGV access, truck parking, rest areas), travel
  and road-trip apps, cycling/hiking apps with GPX, AI agents planning trips.
- **Why we can win:** real geometry (corridor query on the route line, km along the route, distance from the road,
  route order), four route formats, any OSM tag; RoamGem plans exactly these routes.
- **Price:** $1.50 per 1,000 places (OSM box Actors charge $0.30-3).
- **Legal:** OpenStreetMap data is ODbL (attribution on every item). The public Overpass server asks for under ~10,000
  queries a day and the OSM wiki asks heavy commercial users to use their own or a paid server, so the Actor queries
  politely (one query at a time, pause between) and takes an `overpassUrl` for heavy users; OSRM demo and Nominatim are
  for light use (1 request per second), and users can pass their own route instead. Sources:
  wiki.openstreetmap.org/wiki/Overpass_API, operations.osmfoundation.org/policies/nominatim.

### Niche 3 (not built yet): "check my products against recalls"

- Six EU Safety Gate Actors and several FDA/CPSC/Canada Actors already exist (darknezz, automation-lab, studio-amba,
  parseforge, plainkitbin, owlabee, thescrapelab, …). The open spot would be a matcher: a seller uploads brands/EANs
  and gets the recalls that hit them across EU, UK, US and Canada.
- Who pays: marketplace sellers and compliance teams (they have budgets). Risk: the Safety Gate JSON API is not
  documented for outside use (EC content is CC BY 4.0, weekly XML exists). Verdict: good third Actor if the first two
  get users.

### Niche 4 (rejected): tenders and grants (TED, UK, EU Funding & Tenders)

- 35+ Actors between them, users in single digits where visible. Only worth it with a real twist (an AI score of how
  well a tender fits a company), and then the buyer is a small B2B audience. Not now.

### Niche 5 (rejected): more plain open-data wrappers

- SEC EDGAR, Hugging Face, holidays, JSON-LD, llms.txt and similar are saturated by bulk publishers with near-zero
  users each. Publishing another copy would not be found in search.

## 4. Decisions

1. Build niches 1 and 2 now, both with PPE on `apify-default-dataset-item`, limited permissions, 256-1,024 MB.
2. Publish Top Sights first (more unique), then Places Along a Route.
3. After 4 weeks live: look at users and runs on the Datawinkel page; build "siblings" of whatever gets used (for
   example sights per route, from both Actors together), or niche 3.

## Sources

- Apify docs (source of docs.apify.com): github.com/apify/apify-docs, files `sources/platform/actors/monetizing/*`,
  `sources/platform/actors/publishing/*`, `sources/platform/actors/development/deployment/*`,
  `sources/platform/account/settings/api-tokens/index.md` (read 15 Dec 2026)
- https://blog.apify.com/standardizing-actor-pricing/ ; https://blog.apify.com/apify-store-search-update/
- https://apify.com/pricing/creator-plan
- https://agentbyline.com/articles/apify-actor-passive-income-what-really-earns-in-2026-67lcfr ;
  https://www.reinventing.ai/blog/apify-actor-passive-income ;
  https://dev.to/weeknds/how-i-built-7-apify-actors-and-started-earning-passive-income-from-web-scraping-5b9e
- https://signalcensus.pages.dev/articles/apify-store-may-2026-25787-actors-480k-mau
- Store pages (snapshots via search): apify.com/dltik/ted-europa-scraper, apify.com/rowcraft/ted-tenders-scraper,
  apify.com/parseforge/hugging-face-model-scraper, apify.com/crawlerbros/wikivoyage-travel-scraper,
  apify.com/parseforge/wikivoyage-articles-scraper, apify.com/ninhothedev/wikivoyage-scraper,
  apify.com/grit-77/osm-places, apify.com/datafeedlab/osm-places, apify.com/bepolabs/osm-pois,
  apify.com/logiover/openstreetmap-business-poi-scraper, apify.com/parseforge/overpass-osm-poi-scraper,
  apify.com/ninhothedev/ev-charging-scraper, apify.com/parseforge/openchargemap-scraper,
  apify.com/darknezz/safety-gate-scraper, apify.com/automation-lab/eu-safety-gate-product-recalls-scraper,
  apify.com/parseforge/eu-funding-tenders-scraper, apify.com/gio21/sec-edgar-scraper
- https://developers.google.com/maps/architecture/search-along-route-places-and-routes-api ;
  https://docs.nextbillion.ai/places/search/search-along-route-api ;
  https://community.openstreetmap.org/t/query-nodes-with-special-tags-along-a-route-between-two-locations/70551
- https://wiki.openstreetmap.org/wiki/Overpass_API ; https://www.mediawiki.org/wiki/Wikimedia_APIs/Access_policy
