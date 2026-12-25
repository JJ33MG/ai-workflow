# PlotFlight: drone-free 3D parcel videos (Texas)

One command turns a Texas parcel into the full order: three videos, phone copies, a listing kit and a sourced
one-page property sheet, built only from free public data. No API keys, no paid services.

```
python3 make_order.py --prop-id 22548 --county Blanco --out out/22548/          # by appraisal-district property id
python3 make_order.py --prop-id 881002708731 --county 48031 --out out/x/        # GEO_ID and FIPS work too
python3 make_order.py --lat 30.1668 --lon -98.4136 --out out/y/                 # the parcel under a point
python3 make_order.py --prop-id 22548 --county Blanco --out out/p/ --still-only # free preview: 1 watermarked still
```

Outputs in `--out`:

| File | What |
|---|---|
| `flyover_16x9.mp4`, `flyover_9x16.mp4`, `flyover_square.mp4` | 46 s, 30 fps, H.264, music at -14 LUFS |
| `flyover_16x9_send.mp4`, `flyover_9x16_send.mp4` | ~24 MB copies for mail and phones |
| `teaser_9x16.mp4` | 15 s, starts on the close orbit with the outline |
| `stills/still_1..5.jpg` | 1920x1080, no cards, five orbit angles |
| `property_sheet.pdf` | one page, every fact with its source, disclaimers |
| `facts.json`, `overlay.json`, `checks_{land,port,sq}.json`, `qa.json`, `timing.json`, `contact_sheet.jpg` | data, frame checks, QA, minutes, review sheet |
| `hero/hero_t*.jpg`, `hero/hero_wide_t*.jpg` | 2560x1440, no cards, nine orbit angles; the wide set (only when the photo is coarser than the screen from the video's distance) is filmed from further away so it is sharp at 100%. `--hero-only` makes just these, `--hero-zoom` sets the wide distance |
| `preview_still.jpg` (only with `--still-only`) | 1920x1080 watermarked "PlotFlight preview" |

The exit code is non-zero when any QA rule fails.

## Pipeline

1. **`fetch.py`** finds the parcel and downloads the data, caching what can be reused under `$PF_CACHE` (default
   `/tmp/pf_cache`): county parcel files, bucket listings, tile indexes and rate sheets.
   - **Parcel**: TxGIO StratMap 2026 land parcels (2025 as fallback), one file geodatabase per county
     (`tnris-data-warehouse.s3.amazonaws.com/LCD/collection/stratmap-2026-land-parcels/items/fgdb/stratmap-2026-land-parcels_<FIPS>_fgdb.zip`).
     253 of 254 counties are covered; Donley County (48129) has no file in 2025 or 2026. Lookup is by PROP_ID or
     GEO_ID. For a lat/lon, the county comes from the small county index `tx_counties.gpkg` (the StratMap parcel
     index, simplified). Owner and mailing fields are never read.
   - **Imagery**: the finest TxGIO collection whose tile index fully covers the near area, tried in this order:
     ETCOG 2024 6 in, CAPCOG 2022 12 in, StratMap 2021 and 2020 CapArea. NAIP 2022 (60 cm, statewide JP2 quarter quads
     in the same bucket) is the fallback, and also fills the far area when the fine collection does not reach it.
   - **Elevation**: 3DEP 1 m lidar without the (blocked) TNM API. The tile name is derived from the UTM coordinates
     (`USGS_1M_<zone>_x<E/10000>y<ceil(N/10000)>`, or the older `USGS_one_meter_x..y..`). Every Texas project folder is
     then listed for that name, and the newest project wins. The tiles are COGs, so only the needed window is read
     over HTTP. If there is no lidar, or it does not cover the parcel, the 10 m DEM (1/3 arc-second, also COG) is used.
     The sheet, the card and the credits say which one was used.
   - **Facts**:
     - FEMA NFHL web service: panels and zones, with the share of the lot in each zone. With no panel or zone
       polygon, the parcel is reported as "not mapped", never as "no risk".
     - USDA Soil Data Access: map units, the septic absorption-field rating, depth to bedrock.
     - Texas Comptroller 2025 county and ISD rate sheets.
     - Overture Maps (S3, HTTP range reads with row-group bbox statistics): roads (frontage and access road name),
       towns (road distance on the Overture road graph), schools, grocery, water.
2. **`prep.py`** builds the scene in UTM around the parcel centroid:
   - Three imagery levels. Holes in a finer level are filled from the coarser one, and black tile collars are
     treated as no data.
   - A height grid of about 0.4–0.7 M vertices. Its spacing scales with the parcel radius; the 1 m lidar is
     blended into the 10 m DEM.
   - Slope statistics from the best DEM, plus the aerial and slope maps for the sheet.
   - All extents scale with the parcel's radius, so a 5-acre lot and a 300-acre ranch both fit.
3. **`scene.html`** (three.js 0.170):
   - The terrain is split into 144 frustum-culled chunks with 1.3× vertical exaggeration.
   - The parcel outline is an exact per-pixel signed distance (glow, core, fill, drawn on along the perimeter).
     Only fragments near the parcel run the outline loop.
   - Layouts for 16:9, 9:16 and square.
   - Camera distances scale with the parcel radius (`S = radius / 260 m`).
   - `checkAt(t)` projects the densified outline and the visible card and text boxes for the frame checks.
4. **`render.cjs`** (Playwright Chromium, SwiftShader WebGL) has three modes, all with a fixed timestep:
   - `check`: 93 samples, 0.5 s apart.
   - `video`: 1380 frames piped to ffmpeg.
   - `stills`.
5. **`make_order.py`** runs everything:
   - **Frame checks with automatic re-framing.** The parcel must stay inside the safe frame from 9 s on, never touch
     a visible card or the closing line, and all text must sit inside the margins. On a failure the script shifts
     the view (16:9 right, 9:16 and square up) or zooms out, up to 8 tries, then fails loudly.
   - **Rendering**: the three formats in parallel, plus the five clean stills.
   - **Audio**: Mixkit 184, two-pass loudnorm to -14 LUFS and -1.5 dBTP.
   - **Copies**: send copies (two-pass 4.1 Mb/s), the teaser and the square version.
   - **Cards** follow a fixed rule: always size, gentle ground and frontage, then flood, septic and value/tax.
     Wildfire replaces septic or value only when its class is high.
   - **The sheet** is built by `make_sheet.py`. It must fit on one page or the order fails.
   - **QA** (`qa.py`) checks: size, fps and duration; loudness -14 ±1 LUFS; true peak ≤ -1 dBTP; no black frames
     outside the fades; frame checks; one-page PDF; five stills; GIS vs deeded area (warn above 10 %, fail above
     35 %); no owner or mailing fields.
   - **Contact sheet**: `contact.py`.
   - Raw tiles and frames are deleted at the end.

Needs: Python with rasterio, geopandas, pyogrio, scipy, Pillow, pyarrow, fsspec, aiohttp, networkx, openpyxl; Node with
Playwright (global) and three@0.170.0 (installed into the cache on first run); ffmpeg, pdftoppm.

## Homes, and other additions of 25 Dec

- **Home wording** (`is_home`: improvements on the tax roll, at most 2 acres, state land-use code A or B): cards "Lot size"
  (acres + sq ft + year built), "Lot terrain", "Street frontage", flood, "Nearest school", value; the title says "Home on
  0.24 acres in <city of the address>"; the septic rating moves to the sheet as "Septic (if no sewer)". Tests:
  `test_home_cards.py`.
- **6 in imagery** (ETCOG 2024, East Texas): its tiles declare a "(ftUS)" CRS with metre units; `crs_fix.py` repairs it
  (`test_crs_fix.py`). For a small lot the near texture is 8192 px, so a house is not shown from a texture twice as
  coarse as the photo. Tiles are warped as uint8 into their own window only (memory).
- **Frontage on a house lot** uses a shorter reach from the road centreline (`frontage_reach`), so side lines are not counted.
- **Town** in the title is always a US place (`fetch.pick_town`, `test_town.py`): a border parcel no longer names a Mexican town.

## Public samples (`--public-sample`, 25 Dec)

A flyover we publish ourselves as a marketing example (the home on plotflight.com) is somebody's address:

```
python3 make_order.py --prop-id <id> --county <county> --out out/<dir>/ --public-sample
```

- The frontage card keeps its length but names no road ("≈ 100 ft · of street frontage · open road data").
- The market value / tax card is replaced by the elevation ("350–380 ft · above sea level · from 1 m lidar"), so the
  layout keeps its six cards; the credits lose "& value", the Comptroller rates and the tax note.
- Title, pin, the other cards, the stills and the sheet are unchanged. The sheet still carries the address and the
  value: it stays private and is never put on the site.
- Every full order now leaves `overlay.json` (the texts the video draws) in `--out`. For a public sample it says
  `"public_sample": true`, and `qa.py` fails the run when any card, the title or the credits still contain the road
  name (as in the data, spelled out, or the bare name) or a "$" (`public_sample.py`, `test_public_sample.py`).
- Without the flag a customer's order is exactly as before.

## Photo stills for the site (`hero_photo.py`, `photo_grade.py`, 25 Dec)

The film's orbit frames looked like a game map when used as a still (low slanted camera over houses, colours lifted,
glowing outline). A still for the site is made apart from the film:

```
python3 make_order.py --prop-id 22548 --county Blanco --out out/blanco/ --scene-only    # builds and keeps the scene, renders nothing
python3 hero_photo.py blanco out/blanco/hero_3200.jpg --r 5 --pitch 40 --az 225          # 3200x1800, card-free, graded
python3 test_photo_grade.py
```

- **Camera** (`scene.html?hero=1`): fixed, far away with a long lens (22° instead of the film's 38°), real relief
  (no vertical exaggeration), no colour lift, real distance haze. Rule: built-up ground only from 60-75° down (roofs
  then look like any aerial photo); open relief may be oblique (25-40°) as long as no building is near the camera.
  Keep one screen pixel at or above one photo pixel (`--r` large enough), and never show the horizon: the scene ends
  at 6.4 km.
- **Outline**: thin warm line with a soft dark rim, almost no glow, a very light fill.
- **Finish** (`photo_grade.py`, also usable alone on any PNG/JPG): sub-pixel lens softness, saturation down (greens and
  water most), soft S-curve with raised blacks, cool shadows / warm highlights, optional haze toward the top, vignette,
  fine grain. Nothing is added to the picture and nothing is sharpened.
- Settings of the four masters in `out/<slug>/hero_3200.jpg`: Brewster `--r 6.2 --pitch 33 --az 315 --haze-far 3
  --haze-top 0.14 --fill 0.06 --line 1.6`; Blanco `--r 5 --pitch 40 --az 225 --fill 0.06`; Llano `--r 11.5 --pitch 66
  --az 270 --tx -60 --fill 0.06 --line 1.2`; Gillespie `--r 7.5 --pitch 32 --az 245 --fill 0.06 --haze-top 0.15`.
- Flat woods between houses (Bastrop) have no relief to carry a picture: from any angle it stays a map. Not a hero.

## Licences

USGS 3DEP and The National Map: public domain. TxGIO StratMap imagery and parcels: published free, metadata
"use constraints: none" (parcels come from the county appraisal districts). NAIP: public domain (USDA). FEMA NFHL,
USDA NRCS SSURGO, Texas Comptroller rate sheets: public. Overture Maps: transportation/base/divisions ODbL (©
OpenStreetMap contributors), places CDLA-Permissive-2.0. Mixkit music: Mixkit Free License. three.js: MIT. Inter: OFL.

The earlier single-parcel proof (v1/v2, Blanco County 22548) is documented in `notes.md`; its videos and sheet are
the `flyover_*.mp4` and `property_sheet.pdf` files in this folder.
