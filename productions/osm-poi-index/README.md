# osm-poi-index

A weekly index of road-trip places from **OpenStreetMap**: fuel stations, EV charging stations, rest areas and
motorway services, truck parking, toilets, drinking water, campsites, car parks, hotels, food, shops, pharmacies,
hospitals, ATMs, car repair, viewpoints, attractions and picnic sites. It is built every Sunday from the official
Geofabrik extracts of OpenStreetMap and stored as small map tiles, so a program can download only the tiles along a
route instead of querying a live OpenStreetMap server.

It powers the Apify Actor **Places Along a Route** (`route-corridor-places`). This repository is also our public
statement of **how the index is made**, as the ODbL asks (section 4.6): everything below, plus the code in this
repository, is enough to rebuild the same index from OpenStreetMap yourself.

## Licence and attribution

- **The data** (every tile and `manifest.json`) is a Derivative Database of OpenStreetMap and is licensed under the
  **Open Database License (ODbL) 1.0**: https://opendatacommons.org/licenses/odbl/1-0/.
  Attribution: **© OpenStreetMap contributors**, https://www.openstreetmap.org/copyright.
  The index contains OpenStreetMap data only: nothing from other sources is added, and nothing is changed except the
  selection, the point for ways and relations and the file layout described here.
- **The code** in this repository is licensed under the MIT licence (`LICENSE`).
- The complete current index can be downloaded by anyone from the public bucket (the URL is in the Actor's README and
  can also be requested by opening an issue here).

## What is in the index

Objects (nodes, ways and relations) with at least one of these tags, as defined in [`categories.json`](categories.json)
(identical to the Actor's categories):

| Category | OpenStreetMap tags | Group |
|---|---|---|
| fuel | `amenity=fuel` | core |
| ev_charging | `amenity=charging_station` | core |
| rest_area | `highway=rest_area`, `highway=services` | core |
| truck_parking | `amenity=parking` + `hgv=yes/designated` | core |
| toilets | `amenity=toilets` | core |
| drinking_water | `amenity=drinking_water` | core |
| campsite | `tourism=camp_site`, `tourism=caravan_site` | core |
| parking | `amenity=parking` | parking |
| hotel | `tourism=hotel/motel/guest_house/hostel` | services |
| restaurant, fast_food, cafe | `amenity=restaurant` / `fast_food` / `cafe` | services |
| supermarket | `shop=supermarket/convenience` | services |
| pharmacy, hospital, atm | `amenity=pharmacy` / `hospital` / `atm` | services |
| car_repair | `shop=car_repair` | services |
| viewpoint | `tourism=viewpoint` | sights |
| attraction | `tourism=attraction/museum`, `historic=castle/monument/ruins` | sights |
| picnic_site | `tourism=picnic_site` | sights |

A **group** is one set of tile files. Car parks are by far the largest category, so they have their own group: a
request for fuel stations never downloads car parks. An object that matches categories of two groups (a truck park is
both `truck_parking` and `parking`) is stored in both.

Every object keeps **all of its OpenStreetMap tags**. Coverage: the extracts listed in [`regions/`](regions)
(Europe by default; `regions/north-america.txt` is ready but not built by default).

## How it is built (method)

The workflow [`.github/workflows/build.yml`](.github/workflows/build.yml) runs every Sunday at 02:17 UTC on
GitHub's standard runners, in three jobs:

1. **plan**: runs the tests, reads the live `manifest.json` from the bucket and stops if the live index is less than
   6 days old (Geofabrik asks for responsible downloading: we download each extract at most once a week).
2. **extract** (4 runners in parallel, each takes every 4th line of the region list): for each extract, one at a time
   ([`scripts/extract.sh`](scripts/extract.sh)):
   1. download `https://download.geofabrik.de/<region>-latest.osm.pbf` with an identifying User-Agent, a 30 s pause
      between downloads, and retries that honour HTTP 429 / `Retry-After`;
   2. `osmium tags-filter <pbf> <expressions>` with the expressions printed by `node src/cli.js filter-args`
      (one `nwr/<key>=<values>` per key; nodes referenced by matching ways and relations are kept for geometry);
   3. `osmium export --output-format geojsonseq --add-unique-id=type_id` piped into
      `node src/cli.js reduce`, which keeps objects that match a category exactly (including the `hgv` condition),
      computes one point per object and writes compact rows (gzipped NDJSON);
   4. delete the PBF files, so only one extract is on disk at a time (the largest, France, is about 5 GB).
3. **publish**: `node src/cli.js tiles` merges all rows, removes objects that appear in two overlapping extracts
   (same OSM type and id: the first, larger extract wins), cuts them into tiles, writes `manifest.json`, and refuses
   to continue if a group has more than 10% fewer objects than the live build or a region came back empty. Then
   [`scripts/upload.sh`](scripts/upload.sh) uploads to Cloudflare R2 (S3 API, `aws` CLI).

**Point for each object.** Nodes: their position. Areas (closed ways and multipolygon relations): the area centroid
(holes subtracted). Open ways: the point halfway along the line. When osmium writes a closed way both as a line and as
an area, the area is used. Relations that are not areas (e.g. `type=site`) are not in the index.

**Never a partial index.** Every step runs with `set -euo pipefail`; any failed download, osmium error, empty region
or suspicious drop stops the workflow before the upload. Tiles are content-addressed (a key never changes content),
new tiles are uploaded first and `manifest.json` is written last, so readers switch from the old build to the new one
in one step. Tiles that neither the new nor the previous manifest uses are deleted afterwards.

**Keep-alive.** GitHub switches off scheduled workflows in a public repository after 60 days without activity. When
the last commit is older than 40 days, the publish job commits `LAST-BUILD.md` (the counts of the build it just
published), which keeps the schedule running.

## Files and formats

```
manifest.json
tiles/<group>/<cell>.<sha12>.ndjson.gz
```

- **Cell**: the 0.5° x 0.5° square whose south-west corner is `(floor(lat*2)/2, floor(lon*2)/2)`, written
  `<lat>_<lon>` with one decimal: `47.5_11.0`, `-33.5_-70.5`. A tile holds the objects with
  `lat0 <= lat < lat0 + 0.5` and `lon0 <= lon < lon0 + 0.5`. (About 55 x 35 km in central Europe.)
- **`<sha12>`**: the first 12 hex digits of the SHA-256 of the gzipped file. An unchanged tile keeps its key from
  week to week and is not uploaded again.
- **Tile content**: gzip of NDJSON, one object per line, sorted by type and id:
  `{"type":"node","id":123,"lat":50.8705,"lon":4.471,"tags":{"amenity":"fuel","name":"…"}}`.
  Coordinates have 7 decimals (about 1 cm).
- **`manifest.json`**: `schema` (1), `dataAsOf` (the OpenStreetMap timestamp of the oldest extract in this build,
  from the PBF header `osmosis_replication_timestamp`), `builtAt`, `tileSizeDeg`, `attribution`, `license`,
  `categories` (the content of `categories.json`), `groups` (categories, tile and object counts, bytes), `regions`
  (per extract: data timestamp, bounding box, object count), `totals`, and `tiles`:
  `{ "<group>": { "<cell>": { "key", "count", "bytes", "sha256" } } }`.

A reader should fetch `manifest.json`, work out the cells it needs, and fetch `tiles[group][cell].key` for each
(a missing entry means "no such places in that cell"). A cell that has no tile in any group is outside the index.

## Reproduce it yourself

Requirements: Node.js 20+, `osmium-tool` (`apt install osmium-tool`), `curl`.

```sh
npm test                                         # unit tests + an osmium end-to-end test on a tiny fixture
printf 'europe/luxembourg\n' > my-regions.txt    # any Geofabrik path(s)
scripts/extract.sh 0 1 rows my-regions.txt       # download, filter, reduce
node src/cli.js tiles --rows-dir rows --out out  # out/manifest.json + out/tiles/...
```

To publish to your own Cloudflare R2 bucket, set `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY` and
`R2_BUCKET` and run `scripts/upload.sh out previous-manifest.json` (an empty file for the first upload).

## Running the workflow (repository owner)

- **Secrets** (Settings > Secrets and variables > Actions > Secrets): `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`,
  `R2_SECRET_ACCESS_KEY` (an R2 API token with Object Read & Write on this bucket only), `R2_BUCKET`.
- **Variable** (optional, same page, tab Variables): `INDEX_PUBLIC_URL`, the bucket's public URL; after each upload
  the workflow then checks that the public URL serves the new build.
- **Manual run**: Actions > Build index > Run workflow. Inputs: `regions` (e.g. `europe north-america`), `force`
  (build although the index is less than 6 days old; only after a failed build), `allow_shrink` (accept a build with
  more than 10% fewer objects, when the drop is real).

**Reading the bucket.** The tiles are meant to be public. Two ways to make a Cloudflare R2 bucket readable:
the `r2.dev` public development URL (one switch, no domain needed; Cloudflare rate-limits it and calls it
not for production, which is fine for a few thousand reads a day), or a custom domain on a zone in the same
Cloudflare account (cached by Cloudflare's CDN, recommended once traffic grows). Readers need no key either way.

## Costs

GitHub Actions is free for public repositories; R2 storage (< 1 GB), writes and reads stay inside R2's free tier,
and R2 has no egress fees. Expected cost: €0 a month.
