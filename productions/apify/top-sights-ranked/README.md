[![Actor status](https://apify.com/actor-badge?actor=waypoint-data/top-sights-ranked)](https://apify.com/waypoint-data/top-sights-ranked)

## What is Tourist Attractions API?

**Tourist Attractions API (Top Sights Ranked)** gives you the **top tourist attractions and things to do in any city**,
area or coordinates as clean JSON, **ranked by how many people actually look them up**: the sum of each sight's
Wikipedia pageviews over the last 60 days. Type a place such as `Lisbon`, `Kyoto` or `Grand Canyon`, click **Start**,
and get a ranked list of sights with their **type** (museum, castle or palace, religious building, monument, landmark,
park or nature, entertainment, market), **heritage status**, coordinates, distance from the centre, a 640 px image, a
short description and a three-sentence summary.

- **No API key** and no account with any data source. The data comes from the official Wikimedia APIs.
- **Any place on Earth, in any Wikipedia language** (`en`, `fr`, `de`, `es`, `it`, `ja`, `nl`, ...).
- **Real sights only**: stations, schools, hospitals, companies, districts, towns, people and history topics (former
  states, regimes, events) are left out by default.
- **Pay per result**: $2.00 per 1,000 sights. A first run with 10 sights costs about two cents.
- **Works as a tool for AI agents** through Apify's MCP server, so Claude, Cursor and other assistants can call it.

Map data usually treats a small plaque and a cathedral the same. This Actor ranks points of interest by real-world
interest, so the first results are the landmarks people actually want to see.

## What data can you get?

One dataset item per sight. `rank` 1 is the most looked-up sight of that place.

| Field | What it is |
|---|---|
| `rank` | Place in the ranking for this place (1 = most viewed) |
| `place` | The place you typed |
| `title` | Name of the sight (Wikipedia article title) |
| `description` | Short description from Wikipedia/Wikidata |
| `summary` | First three sentences of the article (if `includeSummary` is on) |
| `category` | `museum`, `religious`, `castle_palace`, `monument`, `entertainment`, `nature_park`, `shopping_market`, `landmark` (or `other`, see below) |
| `isSight` | `true` for the sight categories above |
| `heritage`, `heritageDesignations` | Whether it has a heritage designation on Wikidata (property P1435, for example UNESCO World Heritage or a national monument) and which ones |
| `demolished` | Demolished, dissolved or abolished (Wikidata P576); such items are left out unless `onlySights` is off |
| `pageviews60d`, `avgDailyViews` | Wikipedia pageviews in the last 60 days, and the daily average |
| `latitude`, `longitude`, `distanceKm` | Coordinates and distance from the centre of the place |
| `wikipediaUrl`, `pageid` | The article and its page id |
| `wikidataId`, `wikidataUrl`, `instanceOf` | The Wikidata item and its direct "instance of" (P31) values |
| `imageUrl`, `imageFile` | A 640 px thumbnail and its Wikimedia Commons file page (author and licence) |
| `language`, `license` | The Wikipedia edition used and the licence note for this item |

A `SUMMARY` record in the run's key-value store lists, per place, the centre that was used, how many articles were
considered and typed, how many sights were saved, and whether the run stopped at your maximum cost.

## How to get the top tourist attractions of a city

1. Open **Tourist Attractions API** in Apify Console (a free Apify account is enough).
2. In **Places**, type one or more cities, areas or landmarks, or coordinates as `lat,lon` (for example
   `41.3874,2.1686`). Up to 50 places per run.
3. Set **Radius (km)** (default 5 km, up to 30 km) and **Max sights per place** (default 50, up to 500).
4. Optional: pick a **Wikipedia language**, turn the summary off, or set a minimum number of pageviews.
5. Click **Start**. When the run has finished, open the **Output** tab and download the results as JSON, CSV, Excel
   or HTML, or read them through the Apify API.

The example input in Console (Lisbon, 10 sights) is a good first run: it finishes quickly and costs about $0.02.

### Input example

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

| Input | Default | Notes |
|---|---|---|
| `places` | - | Names are matched to their Wikipedia article; `lat,lon` is used as is. 1 to 50 places |
| `radiusKm` | 5 | 0.1 to 30 km around each place |
| `maxResultsPerPlace` | 50 | 1 to 500; you pay only for sights saved |
| `language` | `en` | Wikipedia edition for titles, summaries and pageviews |
| `onlySights` | `true` | Leave out non-sights (stations, schools, companies, districts, people, former states, events) |
| `includeUnclassified` | `false` | With `onlySights`, also keep articles whose type is not recognised (`category: "other"`) |
| `includeSummary` | `true` | Add the first three sentences of each article |
| `minPageviews60d` | 0 | Skip sights with fewer views in the last 60 days |

## How much does it cost?

**$2.00 per 1,000 sights** ($0.002 per sight saved), pay per result. You only pay for sights that are saved to the
dataset. Apify also charges its standard start event of $0.00005 per run (this Actor runs with 256 MB of memory by
default, so one start event per run), which covers the first seconds of compute. The **Pricing** tab always shows the
current price for your plan.

| What you ask for | Results | Cost |
|---|---|---|
| The example run: top 10 sights of Lisbon | 10 | $0.02 |
| Top 50 sights of one city | 50 | $0.10 |
| Top 25 sights of 20 cities | 500 | $1.00 |
| Top 50 sights of 50 cities (one full run) | 2,500 | $5.00 |
| Top 100 sights of 100 cities (two runs) | 10,000 | $20.00 |

### Can I try it for free?

Apify's free plan includes **$5 of prepaid usage every month**. At this price that is enough for up to about 2,500
sights a month, for example the top 50 sights of 50 cities, without paying anything.

### Can I limit what one run costs?

Yes. Set **Maximum cost per run** in the run options. The Actor checks the limit before saving each sight and stops
cleanly when it is reached; the status message and the `SUMMARY` record say so, and you keep everything saved up to
then.

## Output example

What one item looks like for `"places": ["Lisbon"]`. The values below show the format; a real run returns the
current pageview counts and the real Wikidata and Commons links.

```json
{
  "rank": 1,
  "place": "Lisbon",
  "title": "Belém Tower",
  "pageid": 1234567,
  "description": "Fortified tower in Lisbon, Portugal",
  "summary": "Belém Tower is a 16th-century fortification located in Lisbon ...",
  "category": "castle_palace",
  "isSight": true,
  "demolished": false,
  "heritage": true,
  "heritageDesignations": ["Q9259"],
  "pageviews60d": 61234,
  "avgDailyViews": 1020.6,
  "latitude": 38.6916,
  "longitude": -9.216,
  "distanceKm": 6.85,
  "wikipediaUrl": "https://en.wikipedia.org/wiki/Bel%C3%A9m_Tower",
  "wikidataId": "Q...",
  "wikidataUrl": "https://www.wikidata.org/wiki/Q...",
  "imageUrl": "https://upload.wikimedia.org/.../640px-....jpg",
  "imageFile": "https://commons.wikimedia.org/wiki/File:....jpg",
  "instanceOf": ["Q..."],
  "language": "en",
  "license": "Text: Wikipedia, CC BY-SA 4.0 (attribute and share alike). Types: Wikidata, CC0. Pageviews: Wikimedia, CC0."
}
```

In Console, the **Ranked sights** view shows the same results as a table: place, rank, sight, type, views, distance,
heritage, description, image and Wikipedia link.

## Use with AI agents (MCP)

Apify's MCP server lets AI assistants and agents (Claude Desktop, Claude Code, Cursor, VS Code and other MCP
clients) find and call this Actor as a tool. To give your assistant only this Actor, add this server to your MCP
client configuration:

```json
{
  "mcpServers": {
    "apify": {
      "url": "https://mcp.apify.com?tools=waypoint-data/top-sights-ranked"
    }
  }
}
```

On first use your browser opens to sign in to Apify and approve access; you can also send your Apify API token as an
`Authorization: Bearer <APIFY_TOKEN>` header instead. The [MCP configurator](https://mcp.apify.com/) writes the
configuration for your client, and `apify mcp install <client>` does the same from the Apify CLI.

Example prompts:

- "Find the top 20 things to do in Porto and make a one-day walking route from the closest ones."
- "Which UNESCO or other heritage sights are within 10 km of 48.8584,2.2945? Rank them by popularity."
- "Compare the 10 most viewed attractions of Seville and Valencia and tell me which city has more museums."

The agent gets typed JSON with coordinates and images, so it can plan, map or compare without scraping web pages.

## Use it from your own code

Every run can be started through the [Apify API](https://docs.apify.com/api/v2). The simplest call starts a run,
waits for it and returns the items:

```bash
curl -X POST "https://api.apify.com/v2/acts/waypoint-data~top-sights-ranked/run-sync-get-dataset-items?token=<APIFY_TOKEN>" \
  -H "Content-Type: application/json" \
  -d '{"places": ["Kyoto"], "maxResultsPerPlace": 20}'
```

In Python with the `apify-client` package:

```python
from apify_client import ApifyClient

client = ApifyClient("<APIFY_TOKEN>")
run = client.actor("waypoint-data/top-sights-ranked").call(run_input={"places": ["Kyoto"], "maxResultsPerPlace": 20})
for sight in client.dataset(run["defaultDatasetId"]).iterate_items():
    print(sight["rank"], sight["title"], sight["category"], sight["pageviews60d"])
```

Like every Apify Actor, it can also be **scheduled** (for example a monthly refresh of your city pages), connected to
**integrations** (webhooks, Make, Zapier, Google Sheets and others) and monitored from Console.

## What can you use it for?

- **AI trip planners and travel apps**: "the 20 sights worth seeing in Porto" as clean JSON with images and summaries.
- **Travel content and SEO**: data-backed "top things to do in ..." lists for thousands of cities, in many languages.
- **Tour operators and hotels**: which landmarks are near this address and how popular they are.
- **Maps and sightseeing guides**: points of interest with coordinates, type and heritage status.
- **Research**: compare cities or neighbourhoods by the attention their landmarks get.

## How is it different from Google Places, Tripadvisor and OpenTripMap?

| | Tourist Attractions API (this Actor) | Google Places API | Tripadvisor | OpenTripMap |
|---|---|---|---|---|
| Key or account for the data source | None | Google Cloud API key with billing | Content API key, or a Tripadvisor scraper | Free API key |
| Ranked by | Wikipedia pageviews (60 days) | Google's own relevance; ratings and review counts | Tripadvisor's own ranking, ratings and reviews | Its own popularity rate |
| Reviews, ratings, opening hours, prices | No | Yes | Yes | No |
| Restaurants and hotels | No, sights only | Yes | Yes | Some |
| Languages | Any Wikipedia edition | Many | Many | A few |
| Licence of the data | Open: CC BY-SA 4.0 text, CC0 types and pageviews | Google Maps Platform terms (limits on storing content) | Tripadvisor terms | Open data (OpenStreetMap, Wikidata) |

Choose this Actor when you need **a ranked list of the landmarks people care about**, with open-licence text and
images, without an API key. Choose Google Places or Tripadvisor when you need reviews, opening hours or restaurants.

## Is it legal to use this data?

Yes. The Actor only calls the **official public Wikimedia APIs** (Wikipedia's action API and the Wikidata Query
Service) with an identifying User-Agent and a low request rate (at most 4 requests at a time to Wikipedia and 2 to
Wikidata), as Wikimedia's API etiquette asks. It does not log in anywhere, does not scrape web pages and collects no
personal data: articles about people are left out when `onlySights` is on.

The data is openly licensed. You can use it in commercial products if you follow the licences:

- **Wikipedia text** (`description`, `summary`, `title`) is **CC BY-SA 4.0**: when you show it, credit Wikipedia and
  link the article (`wikipediaUrl`), and share changed text under the same licence.
- **Wikidata** (types, heritage) is **CC0**, no attribution needed.
- **Pageview data** from Wikimedia is **CC0**.
- **Images** keep their own licence, shown on their Commons page (`imageFile`); many need attribution.

Every item carries a `license` field with this note. This Actor uses no OpenStreetMap data.

## How the ranking works

1. The place name is matched to its Wikipedia article and its coordinates (or your `lat,lon` is used).
2. Wikipedia's geosearch lists articles within the radius. It returns at most 500 articles per circle, so a full
   circle is split into smaller ones automatically; radii above 10 km are covered by several 10 km circles. Up to 1,500
   nearby articles per place are considered.
3. Each article's pageviews over the last 60 days are added up, and articles are sorted by that total.
4. Starting with the most viewed, articles are typed through Wikidata: "instance of" plus its "subclass of" chain, so
   a suspension bridge counts as a bridge (`landmark`) and a former kingdom as a state. A specific sight type wins over
   a non-sight type (a palace that houses a ministry is a sight), and a non-sight type wins over a plain "building"
   (a station is never a sight). Only as many articles are typed as the top N needs.
5. The top N sights per place are saved, with a summary if you asked for one.

## FAQ

### Why is a sight missing?

The sight needs a Wikipedia article with coordinates in the language you chose. Try `en` or the local language (for
example `ja` for Japan). Very new or very small places may have no article yet.

### What does `category: "other"` mean?

The article's Wikidata type is not a known sight or non-sight type. These are often history topics rather than places
to visit, so they are left out unless you turn on **Include unclassified articles**.

### Why are pageviews a good measure of interest?

They show how many people looked a place up recently, in the language you chose. It is a signal of attention, not a
quality rating: a famous stadium can rank above a quiet museum. Use `category` to filter for what you need.

### How long does a run take?

A typical place takes a few seconds; large radii, dense city centres and many places take longer. If Wikidata's query
service is slow, the Actor falls back to simpler type queries and logs a warning instead of stalling.

### Can I get results in another language?

Yes. Set `language` to any Wikipedia edition code. Titles, descriptions, summaries and pageviews then come from that
edition, so the ranking reflects the interest of that language's readers.

### Can I search around an address or a hotel?

Use its coordinates as `lat,lon` in **Places** and a small radius, for example 1 or 2 km.

### I found a bug or need a feature

Open an issue on the **Issues** tab. For a custom version (other
filters, other fields, a fixed list of cities on a schedule), ask there too.
