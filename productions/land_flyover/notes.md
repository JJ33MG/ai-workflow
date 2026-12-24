# Land flyover proof: notes (24 Dec 2026)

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
