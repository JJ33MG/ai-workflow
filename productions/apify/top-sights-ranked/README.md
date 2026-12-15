# Top Sights API: Ranked Attractions from Wikipedia, No API Key

Give a city, an area or coordinates and get its **sights ranked by how many people actually look them up**: the sum of
their Wikipedia pageviews over the last 60 days. Each sight comes with its **type** (museum, castle or palace,
religious building, monument, landmark, park or nature, entertainment, market), **heritage status**, coordinates,
distance from the centre, a 640 px image, a short description and a 3-sentence summary.

Lists of "attractions" from map data treat a bench-sized monument and a cathedral the same. This Actor ranks them by
real-world interest, leaves out stations, schools, companies and districts, and works for **any place on Earth in any
Wikipedia language**.

## Use it as a tool for AI agents

This Actor works with Apify's MCP server, so AI assistants and agents (Claude, ChatGPT, Cursor and others) can call it
directly: "find the top 20 things to do in Porto" returns ranked, typed JSON. No API key or account setup for the
data sources is needed.

## What you can use it for

- **AI trip planners and travel apps**: "the 20 sights worth seeing in Porto" as clean JSON, with images and summaries.
- **Travel content and SEO**: data-backed "top things to do in …" lists for thousands of cities.
- **Tour operators and hotels**: what is near this address and how popular is it.
- **Research**: compare cities by the attention their landmarks get.

## Input

```json
{
  "places": ["Lisbon", "Kyoto", "41.3874,2.1686"],
  "radiusKm": 5,
  "maxResultsPerPlace": 25,
  "language": "en",
  "onlySights": true,
  "includeUnclassified": false,
  "includeSummary": true,
  "minPageviews60d": 0
}
```

- `places`: names (matched to their Wikipedia article: "Lisbon", "Grand Canyon", "Montmartre") or `lat,lon`. Up to 50.
- `radiusKm`: 0.1 to 30 km around each place.
- `maxResultsPerPlace`: the top N per place (1 to 500).
- `language`: Wikipedia edition for titles, summaries and pageviews (`en`, `fr`, `de`, `es`, `it`, `ja`, `nl`, …).
- `onlySights`: leave out stations, schools, hospitals, companies, districts and towns, and history topics such as
  former states, regimes and events (on by default).
- `includeUnclassified`: with `onlySights`, also keep articles whose type is not recognised (`category: "other"`). Off
  by default.
- `includeSummary`: the first 3 sentences of each article.
- `minPageviews60d`: skip sights below this many views.

## Output

One item per sight, `rank` 1 = most looked-up:

```json
{
  "rank": 1,
  "place": "Lisbon",
  "title": "Belém Tower",
  "description": "Fortified tower in Lisbon, Portugal",
  "summary": "Belém Tower is a 16th-century fortification located in Lisbon …",
  "category": "castle_palace",
  "isSight": true,
  "heritage": true,
  "heritageDesignations": ["Q9259"],
  "pageviews60d": 61234,
  "avgDailyViews": 1020.6,
  "latitude": 38.6916,
  "longitude": -9.216,
  "distanceKm": 6.21,
  "wikipediaUrl": "https://en.wikipedia.org/wiki/Bel%C3%A9m_Tower",
  "wikidataId": "Q…",
  "wikidataUrl": "https://www.wikidata.org/wiki/Q…",
  "imageUrl": "https://upload.wikimedia.org/…/640px-….jpg",
  "imageFile": "https://commons.wikimedia.org/wiki/File:….jpg",
  "instanceOf": ["Q…"],
  "language": "en",
  "license": "Text: Wikipedia, CC BY-SA 4.0 (attribute and share alike). Types: Wikidata, CC0. Pageviews: Wikimedia, CC0."
}
```

(Values above illustrate the format.) A `SUMMARY` record in the key-value store lists, per place, the centre used and
how many articles were considered.

## Pricing

**Pay per result: $2.00 per 1,000 sights** ($0.002 per sight). You pay only for sights saved, plus Apify's small start
fee per run. Set a "maximum cost per run" and the Actor stops cleanly when it is reached.

## Limits and good to know

- Ranking uses Wikipedia pageviews of the chosen language edition (last 60 days, human traffic). A sight without an
  article in that language is not found; try `en` or the local language.
- Types come from Wikidata: "instance of" plus its "subclass of" chain, so a suspension bridge counts as a bridge
  (`landmark`) and a former kingdom as a state. A specific sight type wins over a non-sight type (a palace that houses a
  ministry is a sight), and a non-sight type wins over a plain "building" (a station is never a sight). Articles with
  no recognised type are `other` and are left out unless you set `includeUnclassified`.
- `category` values: sights `museum`, `religious`, `castle_palace`, `monument`, `entertainment`, `nature_park`,
  `shopping_market`, `landmark`; unclassified `other`; not sights (only with `onlySights` off) `infrastructure`,
  `business`, `settlement`, `state_organisation` (states, regimes, periods, events, organisations), `person_event`.
- In very dense city centres, Wikipedia returns at most 500 articles per search circle; the Actor then splits the
  circle into smaller ones automatically.
- Requests go to the official Wikimedia APIs with an identifying User-Agent, at most 4 at a time (2 to the Wikidata
  Query Service), and only the most viewed articles are typed. A typical place takes a few seconds.
- No login, no personal data: people articles are left out with `onlySights`.

## Data license

Summaries and descriptions are Wikipedia text under **CC BY-SA 4.0**: when you show them, credit Wikipedia and link
the article (`wikipediaUrl`). Wikidata and pageview data are CC0. Images have their own license on their Commons page
(`imageFile`). Every item carries a `license` field.

## Questions or ideas?

Open an issue on the Actor's **Issues** tab.
