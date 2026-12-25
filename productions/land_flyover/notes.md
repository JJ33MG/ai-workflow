# Land flyover / PlotFlight: notes

## v3 (25 Dec 2026): automatic per-order pipeline (`make_order.py`)
- One command per order (see README.md). No hand work: parcel lookup, data discovery and download, scene build,
  facts, card choice, automatic framing with frame checks, three renders, listing kit, sheet, QA, contact sheet.
- Speed (4 CPU cores, software WebGL, no GPU): about 30 minutes per full order, about 2 minutes for a preview
  still. Changes that cut render time:
  - mesh from 1.76 M to about 0.4–0.7 M vertices, in 144 frustum-culled chunks;
  - no MSAA (the outline is anti-aliased in the shader);
  - anisotropy 2;
  - the outline loop only runs near the parcel;
  - each JPEG2000 tile is decoded once per decimation level, threaded;
  - encoding starts while the other formats still render.

  Per-frame cost went from ~2.5–3.8 s to ~1.1–1.3 s with three formats in parallel. Measured per order
  (`timing.json`): see the report. On a GPU machine the render step would drop from ~18 min to ~2 min.
- Frame checks (`checks_*.json`): 93 samples per format. From 9 s on, the projected outline must stay inside the safe
  frame and never touch a visible card or the closing line, and all text must stay inside the margins. A failure
  re-frames automatically (16:9 shifts right, 9:16 and square shift up, else zoom out; up to 8 tries), then the order
  stops with an error.
- Honesty rules in code:
  - FEMA "not mapped" (no panel or no zone polygon) is never shown as "no risk".
  - A partly mapped lot says which share is mapped.
  - Tax is "estimate, before exemptions", given as county + school-district range; city/ESD/MUD are not included,
    and the sheet says so.
  - A missing fact says missing.
  - Owner and mailing fields are never read; QA fails if they appear.
  - "No improvements on the tax roll" instead of "vacant" (a Gillespie legal description mentions a mobile home on a
    $0-improvement lot).
- Known limits:
  - Wildfire: the USFS image services host (`imagery.geoplatform.gov`) is blocked here, so wildfire is "not
    included" on the sheet and never on a card. Allow that host to add it (the card rule already swaps it in when
    the class is high).
  - School district boundaries: TEA/TIGER hosts are blocked, so the tax is a range over all ISDs in the county.
  - Overture POIs are noisy: grocery and hospital are only shown when found.
  - Road frontage comes from open road data: private roads or easements may be missing, and the card then says
    "None found · check access".
  - Imagery is 2020–2024 depending on the collection (NAIP 2022 statewide).
  - Donley County has no TxGIO parcel file.

## v1/v2 proof (24 Dec 2026)

## v2 (24 Dec, evening): more parcel facts + property sheet
- Video now 46 s, 6 cards: size (GIS 15.0 vs 16.71 deeded), gentle ground (~2.5 ac under 15% slope), road frontage
  (~830 ft), flood zone (no FEMA digital map here), septic (USDA: very limited, bedrock 11–15 in), market value
  $465,650 + est. tax ~$6,300/yr before exemptions. Town and schools moved into the opening title. Opening brightened
  (shader `lift`, strongest when the camera is far). Credits list all sources.
- `property_sheet.pdf` (US Letter, one page, built by `make_sheet.py` from `meta.json`): 3D still, aerial, slope map
  and 16 facts, each with its source, plus disclaimers.
- New facts and where they came from:
  | Fact | Value | Source / host | Licence / reliability |
  |---|---|---|---|
  | Flood zone | No effective NFHL at this point (Blanco County has no digital FIRM in NFHL; the nearest panel 48259C0225F is Kendall County) | FEMA NFHL MapServer layers 0/3/28, `hazards.fema.gov` | Public domain. Reliable that NFHL has nothing; "no map" is not "no risk" |
  | Soils | Eckrant–Rock outcrop 1–10% (~36%), Brackett–Real 10–30% (~64%); bedrock 28–38 cm | USDA NRCS SSURGO via Soil Data Access, `sdmdataaccess.sc.egov.usda.gov` | Public domain. Survey scale 1:24k, good for a screening |
  | Septic | "Very limited" for conventional absorption fields (all major components) | same, interpretation ENG - Septic Tank Absorption Fields | Screening only; Texas needs a site evaluation |
  | Wildfire | Hazard potential Very Low–Low; burn probability ~0.21%/yr (1 in 480); risk to homes 40–70th pct (59%) / 70–90th (41%); county 80th pct nationally | USFS Wildfire Risk to Communities v2 image services on `imagery.geoplatform.gov`, read through the Firecrawl/Alexandria provider (wildfirerisk.org itself sits behind a Cloudflare bot check, 403) | Public domain; web-service pixels are for visualisation per USFS |
  | Tax | 1.349–1.352% → ≈ $6,280–6,300/yr before exemptions | Texas Comptroller 2025 county, ISD and special-district rate sheets (`comptroller.texas.gov/taxes/property-tax/docs/2025-*-rates-levies.xlsx`) | Public. The ISD (Blanco vs Johnson City) and ESD (South vs North) are not known without district maps; both totals are within $15. Ag/wildlife valuation would change it a lot |
  | Slope, gentle ground | median 34%; <15%: 2.45 ac; 15–30%: 3.75 ac; ≥30%: 8.8 ac; largest gentle patch 1.9 ac along the road | computed from the 1 m lidar | Good; bare-earth DEM, 1.5 m smoothing |
  | Road frontage | ≈ 251 m / 825 ft | TNM roads + GIS outline (boundary within 25 m of the road) | Approximate |
  | Schools, clinic, water | Blanco schools 4.1–4.6 mi; clinic Johnson City ~7 mi; Miller Creek 0.54 mi; pond 0.44 mi | Overture Maps 2026-12-16 (places, base water), read by HTTP range requests from `overturemaps-us-west-2.s3.amazonaws.com` | ODbL (water, from OSM) / CDLA-Permissive-2.0 (places). POIs are noisy: no supermarket or real hospital found nearby, so they are not shown |
  | Zoning, HOA, minerals | Texas counties have no general zoning; subdivision restrictions/POA likely; minerals unknown | not in free data | Must be checked with the county clerk / title |
- Render v2: both formats side by side, about 45–50 min (SwiftShader, no GPU).


## Parcel
- Texas, Blanco County (FIPS 48031), Texas Hill Country, about 4.6 mi north of the town of Blanco.
- Property ID (Blanco CAD) 22548, GEO_ID 881002708731, legal description "Ranches of Brushy Top, Lot 31-A, acres 16.71".
- GIS area 15.04 acres (the video shows 15.0, the GIS figure; the deed says 16.71, so the GIS outline is an approximation).
- Improvement value $0 in the 2026 roll (vacant), mostly wooded hillside, frontage on Brushy Ridge Trail.
- Centre 30.16680° N, 98.41362° W. Elevation in the lot from the 1 m lidar DEM: 463–533 m = about 1,520–1,750 ft.
- The owner name is in the source data; it is not used in the video.

## Data sources (all reached from this sandbox, all free)
| What | URL | Licence |
|---|---|---|
| Parcel outline + attributes | https://tnris-data-warehouse.s3.amazonaws.com/LCD/collection/stratmap-2026-land-parcels/items/fgdb/stratmap-2026-land-parcels_48031_fgdb.zip | TxGIO StratMap, free public data (from Blanco CAD) |
| Orthoimagery, 12 in (30 cm), Jan 2021, 72 JPEG2000 tiles | https://tnris-data-warehouse.s3.amazonaws.com/LCD/collection/stratmap-2021-nccir-6in-12in-caparea-brazos-kerr/ | TxGIO; metadata: access and use constraints "NONE" |
| 1 m lidar DEM | https://prd-tnm.s3.amazonaws.com/StagedProducts/Elevation/1m/Projects/TX_Hurricane_2018_D18_SUPPLEMENTAL_DRRA/TIFF/USGS_1M_14_x55y334_TX_Hurricane_2018_D18_SUPPLEMENTAL_DRRA.tif | USGS 3DEP, public domain |
| 1/3 arc-second DEM (outer area, read as COG) | https://prd-tnm.s3.amazonaws.com/StagedProducts/Elevation/13/TIFF/current/n31w099/USGS_13_n31w099.tif | USGS 3DEP, public domain |
| Roads (access road, driving distance) | https://prd-tnm.s3.amazonaws.com/StagedProducts/Tran/Shape/TRAN_Texas_State_Shape.zip | USGS The National Map, public domain |
| Music | https://assets.mixkit.co/music/184/184.mp3 | Mixkit Free License |

Not used / blocked:
- USDA NAIP on AWS (`naip-analytic`, `naip-visualization`, `naip-source`): requester-pays, so not used. For Texas,
  the TxGIO 30 cm imagery is sharper than NAIP (60 cm) anyway. TxGIO also serves NAIP 2022 (60 cm JP2 tiles) and NAIP 2024
  (county MrSID) publicly in the same bucket.
- Blocked by the proxy: `hazards.fema.gov` (FEMA NFHL flood zones), `tnmaccess.nationalmap.gov` (TNM API),
  `earth-search.aws.element84.com`, `us-west-2.opendata.source.coop`, `naipeuwest.blob.core.windows.net`.
  So there is **no flood-zone label**. To add it: allow `hazards.fema.gov` (NFHL ArcGIS REST, layer 28) or
  `msc.fema.gov` (county NFHL downloads).

## Automatic vs manual
- Automatic (scripts): download lists from the tile indexes, reprojection, mosaics, colour grade, height grid, acreage,
  elevation range, access road (road within 40 m of the outline), labels from `meta.json`, rendering, encoding.
- Manual this time: picking the parcel (a filter for vacant, 10–30 acres, compact shape, inside the 30 cm imagery, sorted
  by relief with the 10 m DEM; I took the top one), finding which 1 m DEM project covers the tile, the driving distance
  (shortest path on the TNM road graph gave 5.9 mi; rounded to "approx. 6 mi"), the town choice, the music, the
  camera keyframes and the label texts.

## Render time
- Data prep: ~5.5 min (mostly decoding 72 JP2 tiles). Rendering: 1200 frames per format with software WebGL (SwiftShader,
  no GPU), both formats at the same time: 16:9 49 min, 9:16 43 min (~2–4 s per frame). Encoding + audio ~3 min.
  On a machine with a real GPU the render would take 1–2 minutes per format.

## Output checks
- Both files: H.264, 30 fps, 40.0 s, 1920x1080 and 1080x1920, AAC audio. Loudness -14.0 LUFS integrated, true peak
  -1.5 dBTP (ffmpeg ebur128). No silence (silencedetect), music from the first frame, fade at the end.
- Frames checked by eye at 1, 6, 10, 15, 22, 31, 35, 39 s in both formats (contact sheets in this folder): no missing
  tiles, no seams between imagery levels or between the 1 m and 10 m terrain, text inside safe margins in 9:16
  (cards 2x2 above the bottom 330 px, title below the top 230 px).

## Per order, automatically: what would have to change
1. Input = APN + county (or an address). Parcel lookup: Texas is easy (one statewide parcel file per county from TxGIO);
   other states need each county's GIS or a parcel data vendor (Regrid etc. cost money).
2. Imagery: NAIP for the whole US needs a reachable free host: the AWS NAIP buckets are requester-pays (a few cents
   per order, but needs an AWS account), or Microsoft Planetary Computer (`planetarycomputer.microsoft.com`,
   `naipeuwest.blob.core.windows.net`, free, would need to be allowed). State imagery like TxGIO is a bonus where it exists.
3. DEM: use the TNM API (`tnmaccess.nationalmap.gov`) or the 3DEP index to find the right 1 m tile instead of searching
   the bucket; fall back to 1/3 arc-second where there is no lidar.
4. Labels: town and driving time from a routing service (OSRM/Valhalla on OSM data, self-hosted, or the TNM road graph
   as here); FEMA flood zone via `hazards.fema.gov`; road frontage from the road layer.
5. Camera: derive distances from the parcel size (here tuned for ~15 acres; a 2-acre or 160-acre lot needs other numbers),
   pick the orbit start so the road side is seen first.
6. Rendering on a GPU machine (or headless Chrome with a GPU): minutes instead of an hour. Everything else already runs
   unattended.

## Honest quality verdict
Good enough to show to land investors as a sample: it reads as a clean Google-Earth-style flyover, the imagery is sharp
(individual trees, driveways, a pool next door), the relief of the hill is clearly visible and the outline is clean.
It is not a drone video and should not be sold as one.

Weak points:
- Flat trees and houses: the DEM is bare earth, so trees are painted on the ground; at the lowest angles this looks like
  a photo draped over hills (as in Google Earth without 3D buildings).
- Imagery is from January 2021 (winter, brown grass) and four years old. Buyers may want recent imagery; NAIP 2024 is
  newer but only 60 cm.
- The outline is the appraisal-district GIS outline (15.0 GIS acres vs 16.71 deeded); on steep ravine edges the line
  thins for a moment where the slope changes. A disclaimer is in the credit line.
- No flood-zone label (host blocked). Driving distance is approximate.
- The opening is the weakest part: from high up the Hill Country looks a bit muddy; a softer, shorter opening or a map-
  style intro would help.
- 9:16 shows less of the surroundings; the cards cover part of the lower ground.
