# Own POI index for "Places Along a Route": costs, licence, options (15 Dec 2026)

Why: the first real run on Apify (Munich to Verona) was rate-limited by the public Overpass servers from the first
second (overpass-api.de 429 on Apify's shared IPs, overpass.private.coffee broken, kumi partly); km 0-60 and 91-330
came back empty. Approved plan: build our own index of the Actor's categories from official OpenStreetMap extracts,
refresh it weekly, store it as small geo tiles, let the Actor read only the tiles along the route. This file is the
cost and licence research before any spending. Nothing was built, no accounts were made.

Method note: geofabrik.de, railway.com, cloudflare.com, osmfoundation.org and openchargemap.org could not be opened
from the sandbox and the Firecrawl credits were used up, so figures come from web-search snapshots of the official
pages (listed per row) and from the Apify docs source (github.com/apify/apify-docs, read directly). Numbers marked
**est.** are my estimates and are measured exactly by the first build.

Currency: $1 = €0.90 assumed (rounded).

---

## 1. Data

### 1.1 Extracts (Geofabrik, `.osm.pbf`)

| Extract | Size | Source |
|---|---|---|
| Europe (`europe-latest.osm.pbf`) | **33.0 GB** (forum log: 34.6 GB) | download.geofabrik.de index; help.openstreetmap.org |
| France | 4.8 GB | download.geofabrik.de/europe.html |
| Germany | 4.5 GB | same |
| Other large ones (UK, Italy, Poland, Spain, Netherlands) | roughly 1-2 GB each **est.** (not visible in snapshots) | - |
| North America | **18.2 GB** (older table: 16.0 GB) | download.geofabrik.de |
| Planet (planet.openstreetmap.org) | about 80+ GB **est.** | wiki.openstreetmap.org/wiki/Planet |

- Update frequency: Geofabrik rebuilds extracts **daily** and publishes daily diffs (`*-updates/`, `.osc.gz`, one day of
  changes) (download.geofabrik.de/technical.html).
- Use policy: no published quota. Geofabrik asks to "download responsibly" (blog.geofabrik.de, 10 Sep 2025; they push
  ~400 TB a month) and rate-limits with HTTP 429; a forum reply describes a bucket of ~40 files that refills at ~1 file
  an hour (help.openstreetmap.org/questions/64487, not official). **One Europe file a week is clearly fine; 45 country
  files every week in a burst is near that reported limit.**

### 1.2 Licence (ODbL 1.0): what we must do

Definitions that matter (ODbL 1.0 text):
- **Derivative Database**: a database based on OSM, including any extraction/adaptation of a Substantial part.
  Our tiles (all fuel stations, chargers, ... of Europe) **are a Derivative Database**. The rows the Actor returns are
  data, not a picture or text, so for a route with many places they are also (an extract of) a Derivative Database,
  not a Produced Work. Treat them as such (conservative reading).
- **Produced Work**: an image, text, sound etc. made from the data (a rendered map, a PDF). Not our main output.
- **Publicly Use**: making it available to anyone outside our own organisation. Selling access through Apify is
  public use.

Obligations once we publicly use the derivative database (ODbL 4.3, 4.4, 4.6, 4.7):

| # | Obligation | What we do |
|---|---|---|
| 4.3 | Attribution notice with every public use | Already done: every item carries "© OpenStreetMap contributors, ODbL 1.0, openstreetmap.org/copyright"; also in README and in the tiles' manifest. |
| 4.4 | Share-alike: the derivative database (and the extracts users receive) must be under **ODbL**. We may not add terms that take ODbL rights away. | Charging for the service is allowed (ODbL does not forbid fees). Users who get rows may redistribute them under ODbL; our Store terms must not say otherwise. Add a line "Output data is licensed under ODbL 1.0" to README. |
| 4.6 | Offer every recipient, in machine-readable form, **either (a) the entire derivative database, or (b) a file with the alterations or "the method of making the alterations" (e.g. an algorithm)**. | Our index is OSM filtered and reshaped, with **no added data**, so (b) is easy and clean: publish the build script (osmium filter expression + tile builder) in a **public GitHub repo** and link it from README ("how this index is made"). Also say the full index is available on request (or keep it on a public URL). Both readings of 4.6 are then covered. |
| 4.7 | No technical measures (DRM) that restrict the ODbL rights unless an unrestricted copy is also offered. | Covered by the public method/index above; a paid API in front is not DRM on the data. |

Rules that keep it clean:
- **Do not mix non-OSM data into the same category** (e.g. Tankerkönig fuel stations or Open Charge Map chargers to fill
  OSM gaps). OSMF's Horizontal Layers guideline: data from another source added within the same feature type to
  complement OSM must itself be shared under ODbL; and those sources have their own terms that forbid it (see 3d).
- "Substantial" (OSMF guideline): small extracts (order of < 100 features, not repeated systematically) are not
  substantial; a weekly Europe index certainly is. That does not change anything above, it only confirms (a)/(b) apply.
- No obligation to publish our Actor code, routing code or the route geometry: only the OSM-derived data or its method.

Sources: OSMF Produced Work guideline (board-endorsed 2014-06-06), Horizontal Map Layers guideline, Collective Database
guideline, Alteration Files guideline (osmfoundation.org/wiki/Community_Guidelines, wiki.openstreetmap.org/wiki/Open_Data_License/*);
ODbL 1.0 text; legal-talk threads on 4.6 (2011-07, 2020-10). OSMF says its wiki is not legal advice; the reading above
is the common, conservative one.

---

## 2. Processing

### 2.1 Tooling

Cheapest robust path: **osmium-tool** (C++, `apt install osmium-tool`), two commands, then a small Node script.

```
osmium tags-filter europe-latest.osm.pbf \
  nwr/amenity=fuel,charging_station,toilets,drinking_water,parking,restaurant,fast_food,cafe,pharmacy,hospital,atm \
  nwr/highway=rest_area,services \
  nwr/tourism=camp_site,caravan_site,hotel,motel,guest_house,hostel,viewpoint,attraction,museum,picnic_site \
  nwr/shop=supermarket,convenience,car_repair  nwr/historic=castle,monument,ruins \
  -o pois.osm.pbf                                    # keeps referenced nodes so areas get geometry
osmium export pois.osm.pbf -f geojsonseq -o pois.ndjson   # points + polygons, all tags
node build-tiles.js pois.ndjson                       # centroid, compact fields, split into tiles, gzip, manifest
```

- `tags-filter` reads the file twice (match, then referenced nodes), keeps only ID sets in memory; **needs the PBF on
  disk** (not a pipe). Speed: planet-wide filters are reported at about 7-10 minutes on a large machine (lonvia /
  ZeLonewolf OSM diaries); Europe (~40% of planet) on 2-4 vCPU: **~15-30 min est.** RAM: **< 4 GB est.**
- `export` on the small filtered file: a few minutes, < 2 GB RAM **est.**
- pyosmium works too but is slower (one diary: 13 vs 10 min on the same task); not needed.
- Disk: Europe 33 GB + output < 2 GB, or per country max 4.8 GB (France) + output.
- Download time: 33 GB at 50-100 MB/s = **6-11 min est.**
- **Incremental updates are not worth it.** Diffs cannot be applied to a filtered file correctly (a tag change can
  move an object into or out of our categories, a moved node changes an area). You must keep the full 33 GB Europe
  file and run `osmium apply-changes`, which rewrites it anyway. Weekly full re-download is simpler and about as fast.

### 2.2 Output size (Europe)

POI counts per category, Europe. Only chargers have a recent sourced count; the rest are **est.** from taginfo orders
of magnitude:

| Category (OSM) | Europe POIs | Note |
|---|---|---|
| ev_charging (`amenity=charging_station`) | **170,953** (28 Sep 2026) | mapatlas.eu blog citing taginfo; 148,838 on 1 Jan 2026 |
| fuel | ~110,000 est. | |
| rest_area + services | ~35,000 est. | |
| truck_parking (`parking` + `hgv=yes/designated`) | ~30,000 est. | |
| toilets | ~200,000 est. | |
| drinking_water | ~250,000 est. | |
| campsite (`camp_site`, `caravan_site`) | ~75,000 est. | |
| **Core 7 total** | **~0.9 M est.** (range 0.7-1.2 M) | |
| Other built-in categories (hotel, restaurant, fast_food, cafe, supermarket, viewpoint, attraction, picnic, pharmacy, hospital, atm, car_repair) | ~4 M est. | |
| Plain `parking` (all car parks) | ~4-5 M est. | the single biggest; index it separately or leave it to the fallback |

Size at ~250 bytes per compact NDJSON row (all tags kept; gzip ~25%):

| Index | Raw NDJSON | Gzipped |
|---|---|---|
| Core 7 | ~225 MB | **~55 MB** |
| All built-in categories except `parking` | ~1.2 GB | **~300 MB** |
| Everything incl. `parking` | ~2.5 GB | ~600 MB |

Tiling (Europe bbox about 70° x 38°):

| Tile size | Tiles with data (land) | Average tile, all-but-parking, gz | Tiles touched by a 400 km route, 1 km buffer |
|---|---|---|---|
| 0.5° (~55 x 35 km at 50°N) | ~4,000 est. | ~75 KB (dense German tiles a few 100 KB) | ~12-18 |
| 1° | ~1,100 est. | ~270 KB | ~6-10 |

Recommended: **0.5° tiles, one gzipped NDJSON file per tile per category group**, plus `manifest.json` (build date,
OSM data timestamp, tile list, counts). A 400 km run downloads ~0.5-3 MB.

---

## 3. Where to run the weekly job and host the tiles

### a) Railway (Brain already runs there)

| Item | Price (railway.com/pricing, docs.railway.com/pricing) | Weekly job estimate |
|---|---|---|
| CPU | $20 / vCPU / month ($0.000463 / vCPU-min) | 2 vCPU x 60 min x 4.3 = **$0.24** |
| RAM | $10 / GB / month ($0.000231 / GB-min) | 4 GB x 60 min x 4.3 = **$0.24** |
| Volume | $0.15 / GB / month, billed all month; Hobby default 5 GB, Pro 50 GB, up to 1 TB on Pro (docs.railway.com/volumes/reference) | 40 GB (whole Europe) = **$6.00**; 10 GB (per country) = **$1.50** |
| Egress | $0.05 / GB | tile reads 1-3 MB per Actor run: ~$0.00 |
| Buckets (object storage) | $0.015 / GB-month, free egress | 0.3-0.6 GB = **$0.01** |
| Cron | standard cron service, minimum every 5 min (docs.railway.com/cron-jobs) | fits |

Total: **~$2 / month (per-country, 10 GB volume) or ~$6.5 / month (whole Europe file)** = €2-6, on top of the Brain's
bill. Ephemeral (non-volume) disk size is not documented in what I could read, so a volume is needed. Works, but it
costs money every month for a disk that is used one hour a week.

### b) Apify itself (scheduled Actor on Jarne's account)

| Item | Price (apify-docs, pricing-and-costs + usage-and-resources) | Weekly job estimate |
|---|---|---|
| Compute | $0.20 / CU (1 GB-hour), FREE/BRONZE | 4 GB x 1.5 h = 6 CU = $1.20 per run, **$5.20 / month** |
| Disk | = 2x memory (4 GB run gets 8 GB disk; Free plan max run 16 GB memory = 32 GB disk) | whole Europe (33 GB) does not fit on Free; per country only |
| Data transfer external | **$0.20 / GB, "data the run sends and receives"** | 33 GB in x 4.3 = **$28.40 / month** |
| KV store writes | $0.05 / 1,000 | 10-20k tile writes a week = **$2-4 / month** |
| KV storage | ~$1 per 1,000 GB-hours (~$0.73 / GB-month) | 0.3 GB = $0.22 |

Total: **~$36 / month (~€32)**; the free plan's $5 does not cover it. Not suitable. (Inbound transfer is the killer;
even if Apify did not bill inbound, compute alone already uses the whole $5.)

### c) GitHub Actions (free runner) + Cloudflare R2 (or Backblaze B2)

| Item | Terms | Estimate |
|---|---|---|
| GitHub Actions, **public repo** | standard runners free and unlimited; `ubuntu-latest` 4 vCPU, 16 GB RAM, 14 GB SSD documented; max 6 h per job (docs.github.com, "Supported runners"; github.blog 2024-01-17) | weekly ~60 min: **$0** |
| GitHub Actions, private repo | 2,000 free min/month on GitHub Free (2 vCPU, 7 GB) | ~260 min/month: **$0** |
| Cloudflare R2 storage | free 10 GB-month Standard (developers.cloudflare.com/r2/pricing) | 0.3-0.6 GB: **$0** |
| R2 writes (Class A) | 1 M free / month, then $4.50 / M | ~20k tiles x 4.3 = 86k: **$0** (or upload only changed tiles) |
| R2 reads (Class B) | 10 M free / month, then $0.36 / M | 20-40 reads per Actor run: free up to ~250k runs/month |
| R2 egress | **free** | $0 |
| Backblaze B2 (alternative) | $6.95 / TB-month, first 10 GB free, egress free up to 3x stored, then $0.01 / GB (backblaze.com/pricing) | $0 at our size; R2 is simpler (egress always free) |

Disk: 14 GB is documented, Europe is 33 GB. Two ways, both free:
1. **Per country** (Geofabrik: ~45 Europe files, biggest France 4.8 GB): download, filter, delete, next. Peak disk
   ~6 GB. Risk: ~45 downloads in one run is close to Geofabrik's informal bucket; pause between files or spread the
   build over the week (e.g. 7 countries a night).
2. **One Europe file** after freeing the runner's preinstalled toolchains (a common step, often 40-60 GB free after it,
   **not guaranteed** by GitHub). One polite download a week. Fall back to 1. when free disk < 40 GB.

Total: **€0 / month** at our size. Bonus: a public repo with the build script is exactly the ODbL 4.6 "method" we must
publish anyway.

### d) Ready-made sources instead of our own processing

| Source | Coverage | Licence / terms | Verdict |
|---|---|---|---|
| Geofabrik free shapefiles | per country, fixed POI classes | ODbL; no Europe-wide file; fewer tags than PBF | no gain over PBF |
| **Overture Maps Places** | 90.3 M places worldwide (Nov 2026), GeoParquet on S3/Azure, bbox query with DuckDB | **CDLA Permissive 2.0** (+ Apache 2.0 for Foursquare rows), contains no OSM data, no share-alike (docs.overturemaps.org/guides/places) | Good licence, but no toilets, drinking water, rest areas, truck parking or charger sockets in OSM's detail; a possible separate "business POI" source later, never blended into OSM categories |
| Open Charge Map | EV only, worldwide | CC BY-SA 4.0 (some exceptions); API key mandatory; calls itself non-commercial and expects a commercial arrangement when revenue is made (community.openchargemap.org; openchargemap.org/about) | Not without a written agreement |
| Tankerkönig (Germany MTS-K fuel) | Germany fuel only | label "CC BY 4.0", but the AGB forbid passing on the records (onboarding.tankerkoenig.de AGB v1.0) | Not usable for resale |
| EU AFIR / National Access Points (chargers) | per country, DATEX II etc. | varies per country | Fragmented; not one Europe source |

No ready-made source covers our categories for Europe well. OSM is the only one that does; process it ourselves.

---

## 4. How the Actor reads the tiles, and what a run costs us

- Read from R2 with the **S3 API and a read-only R2 token stored as a secret environment variable of the Actor**
  (Apify encrypts secret env vars, docs: environment_variables). No domain needed, and it avoids r2.dev public URLs,
  which Cloudflare rate-limits and does not recommend for production. (A public custom domain on Cloudflare is the
  alternative if Jarne has one there.)
- Steps per run: load `manifest.json` (cached) -> list 0.5° tiles that the buffered route touches -> fetch those tiles
  for the wanted category groups (8 in parallel) -> gunzip, parse -> existing `geo.js` distance/km filter -> sort.
- Cost per 400 km run (PPE, we pay platform usage), default memory 256 MB:

| | Now (Overpass) | With tiles |
|---|---|---|
| Time | ~5.5 min (first real run) | ~10-30 s est. |
| Compute | 0.25 GB x 0.09 h = 0.023 CU = $0.0046 | 0.25-0.5 GB x 0.006 h = 0.002-0.003 CU = $0.0004-0.0006 |
| Data transfer (in) | small | 0.5-3 MB x $0.20/GB = $0.0001-0.0006 |
| R2 reads | - | 20-40 Class B, inside free tier |
| Completeness | broke on the first run | complete, data up to 7 days old |

Run cost falls by ~5-10x and the run becomes predictable. 512 MB memory may be worth it for faster parsing of
dense tiles (still < $0.001 a run).

---

## 5. Recommendation

**Option c: GitHub Actions (weekly, public repo) + Cloudflare R2, OSM only. Expected cost €0 / month.**

### 5.1 Itemised monthly cost

| Item | Now (our size) | At 10x usage (~50k runs/month) |
|---|---|---|
| GitHub Actions weekly build (public repo) | €0 | €0 |
| R2 storage 0.3-0.6 GB | €0 (10 GB free) | €0 |
| R2 writes ~86k | €0 (1 M free) | €0 |
| R2 reads 20-40 per run | €0 (10 M free) | €0 (2 M reads) |
| R2 egress | €0 | €0 |
| Apify per run (our payout pays it) | ~€0.001 per run | ~€50 total, against ~€1.35+ revenue per run of 1,000 places |
| **Total fixed cost** | **€0** | **€0** |

If North America is added (18.2 GB, US per state on Geofabrik): same setup, +30-40 min build, still €0.
Fallback if GitHub stops being free: Railway per-country job, ~€2 / month.

### 5.2 What Jarne has to set up (once)

1. **Cloudflare account** (new platform, so his approval) and enable **R2**. Cloudflare asks for a payment method to
   enable R2 even on the free tier (likely; check on screen). Create bucket `route-places-index`.
   Create two R2 API tokens: one **Object Read & Write** for the build, one **Object Read** for the Actor.
2. **GitHub**: one public repo (e.g. `route-places-index`) with the build workflow; add the write token as repository
   secrets (`R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`).
3. **Apify Console**: on the Actor, add the read token as **secret** environment variables, then rebuild.
4. Before the step list is sent to Jarne, the exact current Cloudflare/GitHub screens must be checked (CLAUDE.md rule
   of 9 Dec).

### 5.3 Changes in the Actor

- New `src/index.js` (tile reader) used for all built-in categories; Overpass code stays.
- **Custom tags**: any `customTags` value not covered by the index goes to the existing Overpass path, **only for that
  tag**, clearly labelled: item `source: "OpenStreetMap (live Overpass)"` vs `"OpenStreetMap (weekly index)"`, and in
  SUMMARY `customTagsVia: "overpass"` with the existing `complete` / `failedParts` fields for that part only.
  Optional later: a "broad" index (all `amenity`, `tourism`, `shop`, `leisure`, `historic` objects, ~15-20 M in
  Europe, ~1.5-2.5 GB gz **est.**, still inside R2's free 10 GB) so most custom tags are served from tiles too.
- Routes outside the index area (no tiles in the manifest): fall back to Overpass, labelled the same way.
- `includeAllTags` keeps working (tiles keep all tags of each object).
- New output fields: `dataAsOf` (OSM timestamp of the index) per item and in SUMMARY.
- Optional input `liveData: true` to force Overpass (for users who need same-day edits).
- README: "data refreshed weekly", coverage (Europe, later North America), output licensed under ODbL 1.0, link to the
  public build repo ("how this index is made", ODbL 4.6).

### 5.4 Risks and uncertainties

| Risk | Impact | Mitigation |
|---|---|---|
| Geofabrik rate limit / outage | build fails one week; Actor keeps serving last week's tiles | retry next day; mirrors (download.openstreetmap.fr extracts, planet + `osmium extract`) |
| GitHub runner disk (14 GB documented) | whole-Europe mode fails | per-country mode, automatic switch |
| GitHub free minutes for public repos change | €0 becomes ~€2 | move job to Railway (option a) |
| Cloudflare R2 free tier changes | small cost (storage is < 1 GB) | B2 or Railway Buckets ($0.015/GB) |
| Data up to 7 days old | rare missed new charger | `dataAsOf` shown; `liveData` option |
| POI counts and sizes above are estimates | sizes x2 would still be free | first build prints exact counts |
| Licence reading of 4.6 | low; we publish both method and (on request) the index | keep OSM-only, no blended sources |
| Railway ephemeral disk size, R2 payment-method requirement, Apify inbound-transfer billing detail | could not be read from the sandbox | check on screen before setup |

---

## Sources

- Geofabrik: download.geofabrik.de (index, europe.html, technical.html); blog.geofabrik.de "Download responsibly" (2025-09-10); help.openstreetmap.org/questions/64487 (rate limit), /questions/50168.
- ODbL 1.0 text (opendatacommons.org/licenses/odbl/1-0/); OSMF Community Guidelines: Produced Work, Horizontal Map Layers, Collective Database, Alteration Files, Substantial (osmfoundation.org/wiki/Community_Guidelines; wiki.openstreetmap.org/wiki/Open_Data_License/*); legal-talk 2011-07 and 2020-10 threads on 4.6.
- osmium-tool manual (osmcode.org/osmium-tool/manual); OSM diaries lonvia/405152 and ZeLonewolf/400720 (planet filter timings); wiki.openstreetmap.org/wiki/Planet.osm/diffs.
- EV counts: mapatlas.eu/blog/ev-charging-density-europe (taginfo, 28 Sep 2026).
- Railway: railway.com/pricing, docs.railway.com/pricing/plans, docs.railway.com/volumes/reference, docs.railway.com/cron-jobs.
- Apify: github.com/apify/apify-docs `sources/platform/actors/monetizing/pricing-and-costs/index.mdx`, `.../running/usage-and-resources/index.md`, `.../storage/index.md`, `.../programming_interface/environment_variables.md`; apify.com/pricing; docs.apify.com/platform/limits.
- GitHub: docs.github.com/actions/reference/runners/github-hosted-runners; docs.github.com/billing (Actions); github.blog/2024-01-17-github-hosted-runners-double-the-power-for-open-source.
- Cloudflare R2: developers.cloudflare.com/r2/pricing. Backblaze: backblaze.com/cloud-storage/pricing.
- Overture: docs.overturemaps.org/guides/places, release notes 2026-11-18. Open Charge Map: community.openchargemap.org/t/reminder-api-keys-are-manadatory/218, openchargemap.org/about, zapmap.com/data-licensing. Tankerkönig: creativecommons.tankerkoenig.de, onboarding.tankerkoenig.de AGB.
