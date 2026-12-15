# Places Along a Route: fuel, EV chargers, rest areas, campsites (OpenStreetMap)

Give this Actor a route and it returns every place of the kinds you choose **along that route, in driving order**:
fuel stations, EV charging stations, rest areas and motorway services, truck parking, toilets, drinking water,
campsites, hotels, restaurants, supermarkets, viewpoints, attractions, or **any OpenStreetMap tag**. Each place comes
with its **km from the start of the route** and its **distance from the road**, so you can answer "where is the next
charger after km 140, no more than 500 m off the motorway?" in one call.

Other OpenStreetMap actors search a city, a box or a circle. This one searches **a corridor around a line**: the only
shape that matters for road trips, logistics, EV route planning and travel apps.

## What you can use it for

- **EV route planning**: chargers along a trip with socket types and power (`chargingSockets`).
- **Fleet and truck logistics**: fuel stations with `hgv=yes`, truck parking, rest areas along a delivery route.
- **Travel and road-trip apps, AI trip planners**: campsites, viewpoints, attractions and food stops in route order.
- **Cycling and hiking routes (GPX)**: drinking water, toilets, bike repair stations (`customTags`) along a track.
- **Data for AI agents**: clean JSON, one row per place, ready for an LLM or an MCP tool.

## Input

Describe the route in **one** way:

| Field | Example |
|---|---|
| `waypoints` | `["Munich, Germany", "Innsbruck", "Verona, Italy"]` or `["48.137,11.575", "45.438,10.992"]` |
| `encodedPolyline` | the `overview_polyline` from Google Directions, or an OSRM/Mapbox/Valhalla polyline (`polylinePrecision` 5 or 6) |
| `geoJson` | a GeoJSON `LineString`, `MultiLineString`, `Feature` or `FeatureCollection` |
| `gpx` | the text of a GPX file (track points, else route points) |

Waypoints are connected by a driving route (`routing: "driving"`, OSRM) or by straight lines (`"straight"`). Place
names are looked up with OpenStreetMap Nominatim.

Then choose:

- `categories`: one or more of `fuel`, `ev_charging`, `rest_area`, `truck_parking`, `parking`, `toilets`,
  `drinking_water`, `campsite`, `hotel`, `restaurant`, `fast_food`, `cafe`, `supermarket`, `viewpoint`, `attraction`,
  `picnic_site`, `pharmacy`, `hospital`, `atm`, `car_repair`.
- `customTags`: any other OpenStreetMap tag, e.g. `amenity=bicycle_repair_station`, `shop=bicycle`, `tourism`.
- `maxDistanceFromRouteM`: how far from the road (25 to 5,000 m, default 1,000).
- `maxResults`: stop after this many places (default 1,000).
- `includeAllTags`: add every raw OpenStreetMap tag.
- `liveData`: skip the weekly index and ask the live Overpass API for everything (for same-day map edits; slower).

Example input:

```json
{
  "waypoints": ["Munich, Germany", "Verona, Italy"],
  "categories": ["ev_charging", "rest_area"],
  "maxDistanceFromRouteM": 500
}
```

## Output

One dataset item per place, sorted by `kmFromStart`:

```json
{
  "name": "Example charging hub",
  "category": "ev_charging",
  "kmFromStart": 148.3,
  "distanceFromRouteM": 120,
  "latitude": 47.0089,
  "longitude": 11.5052,
  "brand": null,
  "operator": "Ionity",
  "openingHours": "24/7",
  "website": null,
  "phone": null,
  "address": null,
  "fuelTypes": [],
  "chargingSockets": [{ "type": "type2_combo", "count": 6, "output": "350 kW" }],
  "hgv": null,
  "fee": "yes",
  "wheelchair": null,
  "osmType": "node",
  "osmId": 123456789,
  "osmUrl": "https://www.openstreetmap.org/node/123456789",
  "source": "OpenStreetMap (weekly index)",
  "dataAsOf": "2026-12-13T21:21:02Z",
  "attribution": "© OpenStreetMap contributors, ODbL 1.0 (https://www.openstreetmap.org/copyright)"
}
```

(Values above are an illustration of the format.) `source` says where a place came from: `OpenStreetMap (weekly
index)` or `OpenStreetMap (live Overpass)`; `dataAsOf` is the time of the OpenStreetMap data behind it. The run also
saves a `SUMMARY` record in the key-value store: route length, places found per category, whether `maxResults` or
your budget stopped the run, and `index` (`used`, `tiles` read, `dataAsOf`). If an OpenStreetMap
server could not answer for a stretch of the route, the run still saves everything it found elsewhere and the
summary says so: `complete: false`, `failedParts` (from/to km and the reason) and a `warning`. The run only fails when
no part of the route could be searched, and then nothing is charged.

## Pricing

**Pay per result: $1.50 per 1,000 places** ($0.0015 per place). You pay only for places saved to the dataset, plus
Apify's small start fee per run. No subscription. Set a "maximum cost per run" and the Actor stops cleanly when it is
reached.

## Limits and good to know

- Up to 3,000 km and 25 waypoints per run. Split longer trips into legs.
- Distances from the route are straight-line distances to the nearest point of the route line, not driving detours.
- Data comes from OpenStreetMap: excellent for fuel, chargers, toilets and campsites in Europe and North America, more
  variable elsewhere. Opening hours and contact details are only there when mappers added them.
- **Where the data comes from.** For Europe the built-in categories come from our own OpenStreetMap index, rebuilt
  every week from the official OpenStreetMap extracts and stored as small map tiles: the Actor downloads only the
  tiles along your route, so a 400 km route takes seconds and never depends on a busy public server. The data is up
  to about a week old (`dataAsOf`). Custom tags the index does not hold, routes outside the index area, and runs with
  `liveData` use the live Overpass API instead, and their places say so in `source`.
- For the live part, the Actor cuts the route into parts of 12 to 30 km and asks the public Overpass API for small boxes along each part
  (at most two queries at a time, one when a server says it is busy), then keeps only places within your distance
  from the full route. A part that is too heavy for the server is split in two and retried; a busy server is skipped
  for the next one (overpass-api.de, overpass.kumi.systems, overpass.private.coffee). A typical 400 km route with the
  default categories takes about a minute. For very large or frequent jobs, put your own or a commercial Overpass
  endpoint in `overpassUrl` (it is tried first, the public servers after it), and your own OSRM server in `osrmUrl`
  (the default is the public OSRM demo server, meant for light use) or pass a polyline from your own routing provider.
- No login, no personal profiles, no e-mail addresses: only public map features.

## Data license

Map data © OpenStreetMap contributors, available under the Open Database License (ODbL 1.0). If you publish the data
or a map made from it, credit "© OpenStreetMap contributors" and see https://www.openstreetmap.org/copyright.
Every item carries this attribution.

The output of this Actor is OpenStreetMap data and is licensed under the **ODbL 1.0**: you may use, share and adapt
it under the terms of that licence. How the weekly index is made (filter, tiling, schedule) is public and
reproducible: https://github.com/JJ33MG/osm-poi-index.

## Questions or a missing category?

Open an issue on the Actor's **Issues** tab: new categories and fields are added quickly.
