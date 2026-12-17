# Datawinkel: how to actually get users (research, 17 Dec 2026)

Jarne (17 Dec): "Voor de datawinkel geen idee of er een manier is waardoor dat we alles kunnen verbeteren. Allee, dat
we wel gebruikers zouden krijgen."

Short answer: **yes, and the first reason is not the product. Top Sights is hidden.** It does not show up in Apify
Store search or in the search that AI agents use, almost certainly because the `waypoint-data` account has not passed
identity verification (KYC). After that come the Store title, logo, README and outside promotion. Even with all of it
done, this niche is small (about 100 monthly users for every "attractions" Actor in the Store put together). So expect
a handful of users, not hundreds.

Research only: nothing was changed, published or spent. All numbers below come from the public Apify API
(`api.apify.com`) and Apify's own documentation (source repository `github.com/apify/apify-docs`, commit of
17 Dec 2026). The public Store pages were read through Firecrawl, because this sandbox cannot open apify.com,
docs.apify.com or blog.apify.com directly.

---

## 1. Finding: Top Sights is not in Store search (hidden as "unrunnable")

| Check (17 Dec 2026) | Result |
|---|---|
| `GET /v2/acts/waypoint-data~top-sights-ranked` | `isPublic: true`, `isListed: true` (listed 15 Dec 21:20 UTC), limited permissions, 0 users in 30 days, 2 runs (ours), 0 bookmarks |
| `GET /v2/store?search=sights` (the default, which is what the Store and AI agents see) | 11 Actors. **Ours is not among them**, although its title contains "Sights" |
| Same search with `&includeUnrunnableActors=true` | 13 Actors. **Ours is number 4** |
| `search=tourist attractions`, default / with the flag | not in the top 100 / number 93 |
| `GET /v2/store?username=waypoint-data`, default / with the flag | 0 Actors / 1 Actor |

What the API documentation says about that flag (`apify-api/openapi/paths/store/store.yaml`):

> "By default, search results exclude Actors that are not safe to run automatically (e.g. Actors from developers who
> haven't passed KYC, or full-permission Actors without a large user base)."

Our Actor has limited permissions, so the only reason left on that list is **KYC (identity verification)**. That
step is already in `STEPS-JARNE.md` stap 4.2 (Development > Insights > Payouts > Verify identity). It is needed for
payouts in any case (`platform/actors/monetizing/monthly-payouts.mdx`), but it now turns out to be needed **to be
found at all**.

The Apify MCP server's `search-actors` tool (what Claude, Cursor and other agents use to find Actors) ranks with the
same Store search (`platform/actors/publishing/quality_score.mdx`), so the "works as a tool for AI agents" selling
point in our README does nothing while the Actor is hidden.

Uncertain: Apify does not show KYC status in the public API, so "KYC" is an inference from the documentation plus
the flag test. If Jarne already verified, the next suspect is the listing check (Console > My Actors > Publishing
column: "Listed" vs "Listing pending"). Either way, the test below shows when it is fixed.

**Test after the fix** (no key needed): `https://api.apify.com/v2/store?search=sights` must list
`waypoint-data/top-sights-ranked`. The Datawinkel agent should run this check every day (action 8).

## 2. How users find Actors on the Apify Store (official sources)

| Factor | What Apify says | Source (apify-docs file) |
|---|---|---|
| Being in search at all | Listing checks (README that is not a template, input and output schema, not the default name, not deprecated), and the API's "safe to run" filter (KYC, permissions) | `platform/actors/publishing/publish/listing.mdx`; `apify-api/.../store.yaml` |
| Search ranking | "Search ranking evaluates parameters similar to those in the quality score", on both Store search and the MCP `search-actors` tool. Console search is personalised | `platform/actors/publishing/quality_score.mdx`; `academy/.../how_store_works.md` |
| Quality score (0-100) | 8 parts: reliability (run success, daily tests), popularity (users, saves, returning users), feedback (reviews), ease of use (clear title, description, input descriptions, README), pricing transparency (PPE, **discounts for Bronze/Silver/Gold**), trustworthiness (limited permissions), history of success (the developer's other Actors), congruency (title, description, README and schemas agree). Visible in Console > Insights > Actor quality | `quality_score.mdx` |
| Daily automated test | Runs the `prefill` input; must succeed with a non-empty dataset within 5 minutes. Failing more than half of the runs in 3 days gives "Under maintenance", then "Deprecated" | `platform/actors/publishing/testing.mdx` |
| Title | "The most important field for SEO. Match it to the most likely search query." 40-50 characters. Do: "Google Places API"; don't: "API for Google places" | `platform/actors/promoting/seo.mdx`; `academy/.../name_your_actor.md` |
| URL / technical name | Important for SEO; **never change it** after publishing (breaks links). Ours: `top-sights-ranked`, keep it | `name_your_actor.md`, `importance_of_actor_url.md` |
| Descriptions | Store description up to 300 characters ("warm" visitor). Separate **SEO name and SEO description** (145-155 characters) for Google ("cold" visitor), under Publishing > Display information | `academy/.../actor_description_seo_description.md` |
| README | At least 300 words; sections: what it does, numbered tutorial, **"How much does it cost?"** with concrete examples (how many results on the free plan), input and output examples, FAQ (legality, comparison with alternatives), links to similar Actors and your other Actors. Repeat the Actor's name and search-term variants | `platform/actors/publishing/publish/actor-readme.mdx`; `seo.mdx` |
| Categories | Assigned automatically from README and output schema (Apify blog "Store search update", see RESEARCH.md) | RESEARCH.md |
| Trust on the page | Monthly users, rating, success rate, Issues response time, last modified, a logo; "a well-maintained Issues tab ... suggests an active and dependable Actor" | `how_store_works.md` |
| Outside promotion | "Publishing your Actor and getting it listed in Apify Store is not enough to bring users." Checklist: dev.to / Medium / Hashnode tutorials, a GitHub repo with examples, answering real questions on Stack Overflow, Quora and Reddit "without being salesy", a demo video, tag @apify | `platform/actors/promoting/index.mdx`; `academy/.../promoting-your-actor/checklist.md`, `social_media.md` |
| Reddit warning | "Be very mindful of subreddit rules to avoid spamming ... If a tool is already finished and perfected, it will be treated as promotional content." | `academy/.../social_media.md` |
| Free trial | Every Apify account gets $5 free credit a month; a README may say "free" only when a trial fits in that | `actor_description_seo_description.md` |

## 3. Top Sights against the leaders of its niche

Store API, 17 Dec 2026. Prices are per 1,000 results on the FREE tier; arrows show the discounts for paying plans.

| Actor | Title | Users 30 d / total | Rating | Price per 1,000 | README | Logo |
|---|---|---|---|---|---|---|
| compass/crawler-google-places | Google Maps Scraper | 50,891 / 745,959 | 4.71 (1,825) | $4 → $1.50 Gold, plus add-on events | long | yes |
| kaix/google-maps-places-scraper | Google Maps Scraper - Most Comprehensive | 2,909 / 5,629 (since Mar 2026) | 4.14 (5) | **$0.08** | long | yes |
| maxcopell/tripadvisor | Tripadvisor Scraper | 503 / 16,210 | 4.93 (25) | $5 → $2 Gold | ~5,000 words page, 24 headings | yes |
| delicious_zebu/tripadvisor-hotel-details-scraper | TripAdvisor Scraper — Hotels, Restaurants & Attractions | 25 / 239 | 5.0 (22) | $1.50 → $1.40 | long | yes |
| automation-lab/openstreetmap-poi-extractor | OpenStreetMap POI Extractor - OSM Places & Business Leads | 25 / 143 | none | $0.72 → $0.58, + $0.005 start | ~4,800 words page, 21 headings | yes |
| **waypoint-data/top-sights-ranked** | **Top Sights Near Any Place, Ranked by Wikipedia Interest** | **0 / 1** | none | **$2, no tiers** | ~900 words, 9 headings | **no (default picture)** |

What they do that we don't:

1. **They can be found.** All five pass the default Store search; we don't (section 1).
2. **The title is the search term.** "Google Maps Scraper", "Tripadvisor Scraper", "OpenStreetMap POI Extractor".
   Our Store title is still the old one, "Top Sights Near Any Place, Ranked by Wikipedia Interest" (56 characters),
   not the actor.json title "Top Sights API: Ranked Attractions from Wikipedia, No API Key" (the open to-do
   `apify-title-top-sights-ranked`). Nobody searches "Wikipedia interest". The words buyers use are "tourist
   attractions" and "things to do": those searches bring up Tripadvisor Actors first.
3. **SEO name and description are set.** maxcopell: page title "🌴 Scrape Tripadvisor hotels, restaurants, and
   things to do", meta description "No-code Tripadvisor API. Fast Tripadvisor Scraper to extract data on hotels,
   vacation rentals, attractions, restaurants, tours, trips, things to do." automation-lab: "... No API key needed."
   Ours: none set, so Google gets our 300-character Store description, cut off at "heritage st...".
4. **Long READMEs in Apify's structure.** Both readable leaders have 20+ headings: "What can X do?", "What data
   can I scrape?", "How do I use X?" (numbered steps), "How much does it cost?", "Best first run", sample output
   per category, "Is it legal?", "Use with AI agents via MCP" with setup for Claude Code/Desktop/Cursor and example
   prompts, integrations, API usage, FAQ, related tools. Ours has the content in short form and no cost examples,
   tutorial, FAQ, legality or comparison.
5. **Discount tiers.** Every leader charges less on Bronze/Silver/Gold; Apify names this in the quality score
   (pricing transparency). We have one flat price.
6. **A logo and a filled-in profile.** Ours shows Apify's default picture for both the Actor and the developer.
7. **Reviews, bookmarks, an answered Issues tab.** These come from users; we can only make the first run good and
   answer Issues fast.

Where we stand out (keep this in every text): ranked by real interest (Google Places can sort by popularity only
inside its paid API; Stack Overflow 75177960 is someone struggling with exactly that), no API key, any place on Earth
in any Wikipedia language, clean typed JSON with images and licences, cheap to run.

Demand reality (from MARKET-STUDY-2026-12-15.md): the 28 Actors with "attraction / tourist / things to do" in the
title have 103 monthly users together; Tripadvisor Actors take most of the travel traffic. Realistic target after
the fixes: 5-30 monthly users and $0-20 a month in the first months, more only if Google or AI agents start sending
traffic. Outside the Store, people do ask for exactly this: "POI database of tourist attractions with popularity
index" (gis.stackexchange.com/questions/108811), "free API for spots of tourist interest" (reddit r/webdev,
1g4shxv), "Google Places API: most popular tourist attraction" (stackoverflow.com/questions/75177960).

## 4. What to do, in order

Effort: **J** = Jarne clicks (minutes), **C** = Claude prepares in the repo (Jarne then runs `apify push` or saves
in Console), **A** = needs Jarne's approval first under the CLAUDE.md rules (new platform or account).

| # | What exactly | Why (source) | Expected effect | Effort | Jarne? |
|---|---|---|---|---|---|
| 1 | **Verify identity (KYC)**: console.apify.com > Development > Insights > **Payouts** > **Verify identity** (ID card or driving licence photo). Then check `api.apify.com/v2/store?search=sights` lists our Actor | Hidden from default search and from AI agents without it (section 1); needed for payouts anyway | From invisible to findable. Nothing else on this list matters before this | J, 10 min | **Yes** |
| 2 | **Store title + SEO fields** in Console > Actors > top-sights-ranked > **Publication > Display information**. Title: `Tourist Attractions API: Top Sights Ranked` (42 characters). SEO name: `Tourist Attractions API - Things to Do in Any City`. SEO description (about 150 characters): `Get the top tourist attractions and things to do in any city as JSON, ranked by real popularity. Images, types, coordinates. No API key needed.` Keep the URL `top-sights-ranked` | Title is the most important SEO field and should match the search query; 40-50 characters; separate SEO name and description for Google (`seo.mdx`, `name_your_actor.md`, `actor_description_seo_description.md`) | Shows up for "tourist attractions", "things to do", "attractions API" in Store, Google and agent search | J, 5 min (C updates actor.json and the to-do so they agree; congruency counts) | **Yes** |
| 3 | **Upload the logo** (already made: `productions/apify/dist/top-sights-ranked-logo.png`) and give the public profile a picture and a one-line bio ("Open-data travel and map APIs: no API keys, no personal data") | Every leader has one; default pictures look abandoned; the bio is an Apify academy lesson (`your_store_bio.md`) | More clicks from search lists | J, 5 min | **Yes** |
| 4 | **Rewrite the README to Apify's structure, 1,500-2,500 words**: H2 "What is Tourist Attractions API?", "What data can you get?" (table of fields), "How to get the top sights of a city" (5 numbered steps), "How much does it cost?" (top 50 sights of a city = 50 results = $0.10; Apify's free $5 a month = about 2,500 sights, so "try it free" is honest), sample output for 3 cities, "Use with AI agents (MCP)" with setup and 3 example prompts, "How is it different from Google Places, Tripadvisor and OpenTripMap?" (comparison table), "Is it legal?" (official Wikimedia APIs, CC BY-SA/CC0), FAQ, link to Places Along a Route once it is live, the status badge (`https://apify.com/actor-badge?actor=waypoint-data/top-sights-ranked`). Use the words "tourist attractions", "things to do", "points of interest", "sightseeing", "landmarks", "POI" naturally | README structure, 300+ words, cost section, FAQ, interlinking, keyword variants (`actor-readme.mdx`, `seo.mdx`); categories follow the README, so it should push "Travel" above "Collect & distribute content" | Better quality score (ease of use, congruency), better Google ranking, better conversion of visitors | C, 1-2 h; then Jarne runs `apify push` | Push only |
| 5 | **Small fixes in the same build**: set the input `prefill` to one city and `maxResultsPerPlace` prefill 10 (the daily test then finishes fast and stays green); in Console > Settings check that the default memory is 256 MB (the API shows `defaultRunOptions.memoryMbytes: 4096` while actor.json says 256 and max 1024; 4 GB would charge users 4 start events and cost us more compute on PPE) | Daily test within 5 minutes (`testing.mdx`); start event per GB (`pay_per_event.mdx`) | No "Under maintenance" risk; cheaper runs | C + J, 5 min | Push + one check |
| 6 | **Discount tiers**: keep $2.00 per 1,000 on FREE, add Bronze $1.80, Silver $1.60, Gold $1.40 (Console > Publication > Monetization). Lowering is immediate | Quality score "pricing transparency" names tier discounts; all five leaders use them | Small ranking plus; paying-plan users compare per tier | J, 5 min | **Yes** |
| 7 | **Free, ban-safe outside promotion, one at a time** (all need Jarne's yes, because they are new platforms or accounts): (a) a public GitHub repo `tourist-attractions-api-examples` with a README, a Python and a JavaScript example calling the Actor, and sample JSON for 5 cities (repos rank well, Apify checklist); (b) one dev.to tutorial "How to get the top tourist attractions of any city as JSON (no API key)"; (c) honest answers to existing questions where it really solves the problem, saying we built it: GIS StackExchange 108811, Stack Overflow 75177960, the r/webdev thread only if the subreddit rules allow it. No mass posting, no new-account link drops, no asking anyone for reviews | `promoting/index.mdx`, `checklist.md`, `social_media.md` (Reddit warning) | Backlinks and long-tail Google and AI-answer traffic; slow (weeks), but it keeps working | C writes, Jarne approves each; 1-2 h each | **Yes (A)** |
| 8 | **Datawinkel agent: findability check.** Every day, search our own Actors in the Store API with and without `includeUnrunnableActors` for their main keywords, and flag "hidden" or "not in the top 20 for <keyword>" on the dashboard and in the digest. Also record the Console quality score once Jarne puts `APIFY_TOKEN` on Railway | This problem was invisible on the dashboard for 2 days; "every agent learns" rule | Catches the next hidden or under-maintenance listing on day 1 | C, 1 h | No |
| 9 | **Use it ourselves for real**: let RoamGem's gem finder or SEO pages call the Actor where it fits (paid from our own Apify credit) | Real runs keep the success rate and history; RoamGem is the original use case | Real-world testing; does not count as outside users | C, later | No (within existing rules) |
| 10 | **Places Along a Route**: publish only after the OSM index and the reliability fix, with the same title/SEO/README pattern from day one (title like `POI Along a Route API: Fuel, EV Chargers, Camps`), and link the two Actors to each other | A failing first run means a bad review and failed daily tests (MARKET-STUDY section 4) | A second Actor adds "history of success" and interlinks | already planned | Already on his list |

What not to do: fake users or reviews, asking friends to make accounts, buying links, posting the same link in many
subreddits or Discords. All of these risk the Apify account, and Reddit or StackExchange accounts get banned for them.

## 5. How we will know it works

- Day 1 after KYC: `api.apify.com/v2/store?search=sights` and `?search=tourist%20attractions` list our Actor.
- Week 1-2 after the title, SEO and README: we appear in the top 20 for "tourist attractions" and "things to do" in
  the Store API; Console > Insights shows Store page views and the quality score.
- Week 4: monthly users > 0 from outside. If still 0 with views > 0, the problem is conversion (price, README, first
  run). If there are no views either, the niche is too small, and the next Actor should follow MARKET-STUDY section 5.

## Evidence links

- Our Actor: https://api.apify.com/v2/acts/waypoint-data~top-sights-ranked (public page:
  https://apify.com/waypoint-data/top-sights-ranked)
- Hidden vs visible: https://api.apify.com/v2/store?search=sights and
  https://api.apify.com/v2/store?search=sights&includeUnrunnableActors=true
- Store API docs (the KYC filter): https://github.com/apify/apify-docs/blob/master/apify-api/openapi/paths/store/store.yaml
- Quality score: https://docs.apify.com/platform/actors/publishing/quality-score
- Listing requirements: https://docs.apify.com/platform/actors/publishing/listing
- Automated testing: https://docs.apify.com/platform/actors/publishing/test
- SEO for Actors: https://docs.apify.com/platform/actors/promote/seo
- README guide: https://docs.apify.com/platform/actors/publishing/actor-readme
- Naming and descriptions: https://docs.apify.com/academy/build-and-publish/apify-store/name-your-actor and
  https://docs.apify.com/academy/build-and-publish/apify-store/actor-description
- Marketing checklist: https://docs.apify.com/academy/build-and-publish/promote-your-actor/checklist
- Identity verification: https://docs.apify.com/platform/actors/monetize/monthly-payouts
- Competitors: https://apify.com/maxcopell/tripadvisor, https://apify.com/automation-lab/openstreetmap-poi-extractor,
  https://apify.com/compass/crawler-google-places
- Real questions: https://gis.stackexchange.com/questions/108811 ,
  https://stackoverflow.com/questions/75177960 ,
  https://www.reddit.com/r/webdev/comments/1g4shxv/
