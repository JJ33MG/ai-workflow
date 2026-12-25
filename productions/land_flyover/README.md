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
| `teaser_9x16.mp4` | 15 s, from the cut to the boundary shot (size, frontage, then the relief) |
| `stills/still_1..5.jpg` | 1920x1080, no text, one per shot of the film |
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

The pipeline below describes the first look (`--look v1`: one orbit, six cards). Since 25 Dec an order is made with
**film look v2**; what that changes is in the section "Film look v2" further down. Fetching, the scene build, the sheet
and the audio are the same for both.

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

## Film look v2 (`film_v2.py`, `scene_v2.html`; the default since 25 Dec)

The owner on the first film: make it look better, explain every fact properly, and it must look as if a person put it
together, not a machine. v1 was one endless orbit with six translucent cards stacked in a corner. v2 is cut like a
property film edited by hand. `--look v1` still makes the old one.

**Picture** (the findings of the photo stills, now in the film):
- The photo's own colours: no colour lift, no extra saturation. The finish of `photo_grade.py` runs in the shader with
  the same constants (saturation 0.80, greens 0.72, cool shadows and warm highlights, a soft S-curve with raised
  blacks), real distance haze, a light vignette, and fine luma grain that changes every frame, added at the encode
  (`noise=c0s=4:c0f=t`). Text is drawn after the grade, so it stays clean.
- Real relief (`vertical_exaggeration`): 1.0. Only nearly flat open land (under 2.5 m of rise per 100 m across) gets 1.3,
  and the credits then say so; built-up ground never.
- Outline: a thin warm line with a soft dark rim, no glow. The fill only shows, lightly, while the size is on screen.
- Camera (`shots`): 5 shots, one slow continuous move each (a turn of at most 14°, a small push or pull, eased in and
  out but still moving at the cut, plus a slow wander of the aim of under 1% of the frame), joined by 0.4 s dissolves.
  Lens 24° on 16:9 (v1: 38°), 30° square, 40° on 9:16, from 6 to 28 parcel radii away. A the wide opening, B the
  boundary from almost above with north up, C the relief filmed from the low side, D the other side, E the pull-back.
- Built-up ground (`built_up`: 5 or more Overture building footprints within 200 m of the outline, or a home; without
  footprints the tax roll decides): every shot at least 55° down and 300 m above the ground. Only open land gets the
  oblique relief shot (34-38°). No shot shows the horizon, and no shot comes closer than the photo is sharp (one screen
  pixel shows at least 0.85 photo pixel).

**Information** (`moments`, `schedule`):
- One fact at a time, in the same place: a short rule, a small-caps kicker, the figure in the site's serif (Instrument
  Serif), one plain sentence and a small source line (Archivo). No boxes; a soft shadow in the corner keeps it readable.
  The fonts are fetched once into `$PF_CACHE/fonts` (both OFL); without them the scene uses Liberation Serif and Inter.
- Order: title (county; "15.0 acres of land near Blanco"), size, road frontage, gentle ground, elevation, flood,
  soil for septic (a home: nearest school), county appraisal and tax, one closing line, then the sources.
- Shown on the land: the way to the nearest town as a line with its distance (opening), a light fill for the size, the
  frontage edge as a dimension line with its length, the gentle ground as a warm wash (the same slope cells the sheet
  counts, `gentle.png` from `prep.py`), the lot's part in FEMA's high-risk zone as a hatched blue tint (`mask.png`), the
  low and the high point as markers.
- Reading time: every moment is fully visible for 0.3 s per word and never under 2.5 s (kicker, figure, sentence and
  the labels on the land count; the source line is fine print; fades are not counted). A film that is too full loses
  the elevation moment first, then school or septic. It never shortens a moment.
- Nothing invented: every figure is taken from `facts.json`, and `fact_check` derives each one again in `qa.py`. A fact
  that is not in the data gets no moment (town, septic, school) or says so ("Not mapped by FEMA", "None found").
- `--public-sample` works as before (frontage "along the street", no appraisal moment, no tax line in the credits);
  the leak check now also reads the source lines and the labels drawn on the land.

**Checks**: `python3 test_film_v2.py` (12 tests). `qa.py` adds `film rule:` failures for an order whose overlay.json has
`film`: reading time, one text at a time, 3-5 shots without a hole, no horizon, the built-up rules, credits that match
the exaggeration, every figure against facts.json. The frame checks are the same report as before: the parcel inside
the safe frame in every shot, never under a text, every text and label inside the margins, no label on a text.

**Audio**: unchanged. Mixkit 184 (Mixkit Free License), two-pass loudnorm to -14 LUFS, -1.5 dBTP. No voice.

**Time** (4 cores, software WebGL, Blanco 22548, 25 Dec): 1,600 s for the whole order, of which 1,404 s is rendering the
three formats side by side (v1: about 1,700 s). One format alone takes about 12 minutes.

**Development**: `--plan-only` stops after the frame checks and keeps the scene; `--only land` renders one format
without teaser, sheet or QA.

What still looks made by a computer, and what it would take:
- The ground is a photo draped over the height model: from the oblique shot trees and houses have no height of their
  own. Real 3D (photogrammetry tiles) is not free for Texas; lidar-derived tree and roof heights could be added.
- The light is the light of the photo's day: every shot has the same shadows. A real film has moving shadow and water.
- The camera moves are smooth curves with a small wander. A real gimbal has micro-corrections; more of it would read as
  shake in a 46 s film, so it is kept small.
- No voice. A narrated version (one sentence per moment, the same words) would feel most hand-made of all.

## Licences

USGS 3DEP and The National Map: public domain. TxGIO StratMap imagery and parcels: published free, metadata
"use constraints: none" (parcels come from the county appraisal districts). NAIP: public domain (USDA). FEMA NFHL,
USDA NRCS SSURGO, Texas Comptroller rate sheets: public. Overture Maps: transportation/base/divisions ODbL (©
OpenStreetMap contributors), places CDLA-Permissive-2.0. Mixkit music: Mixkit Free License. three.js: MIT. Inter, Instrument Serif, Archivo: OFL.

The earlier single-parcel proof (v1/v2, Blanco County 22548) is documented in `notes.md`; its videos and sheet are
the `flyover_*.mp4` and `property_sheet.pdf` files in this folder.

## Belgium – Flanders (`be_order.py`, `be_flanders.py`, 25 Dec)

The same product from Flanders' own open data (the owner's "Geopunt"). No keys, three official hosts.

```
python3 be_order.py --capakey 45027B0059/00B000 --out out/be_zwalm_meadow/              # scene + dossier + sheet, no film
python3 be_order.py --lat 50.8807 --lon 3.7258 --out out/be_x/                          # the parcel under a point
python3 be_order.py --capakey <key> --out out/be_home_<town>/ --public-sample           # a home we publish
python3 be_order.py --capakey 45027B0059/00B000 --out out/be_zwalm_meadow/ --film       # the full order (videos, QA)
python3 hero_photo.py be_zwalm_meadow out/be_zwalm_meadow/hero_3200.jpg --r 7 --pitch 62 --az 205 --fill 0.06
python3 test_be_flanders.py
```

- Without `--film`: builds and keeps the scene in `$PF_CACHE/work/<out dir name>/build` (the folder `hero_photo.py`
  and `make_order.py --reuse` read; with `order.json` and `geo.json` beside it), and writes `facts.json`,
  `overlay.json` (the film's texts, already checked against `film_v2.py`'s rules), `sheet_view.jpg` and
  `property_sheet.pdf` into `--out`. A scene costs about 100 s and 0.5 GB of downloads, which are deleted after the
  build; the kept scene is 38 MB. `--rebuild` and `--refresh-facts` fetch again.
- `--film` copies no film code. It runs `make_order.main()` on the kept scene with the Texas lookups and texts
  replaced for that run: parcel, imagery plan, elevation lists, UTM zone (`fetch.utm_epsg` is NAD83), facts, the
  moments and credits of `film_v2.py` (the six cards for `--look v1`), the figure check, the privacy check, the sheet
  rows and the sheet's title. `qa.py` is started through `be_order.py --qa`, so it checks the figures against the
  Flemish facts. `test_be_flanders.py` fails when one of the replaced names is gone.
- Language and units: English, metric (m², ha, m, km), the official Dutch term beside its English gloss ("Farmland of
  landscape value" / "landschappelijk waardevolle agrarische gebieden"). A zone we have no gloss for is shown in Dutch
  only. The code has no locale switch; a Dutch film would be a second set of texts in `be_flanders.py`.
- Scene: Lambert 72 sources, warped to UTM 31N by `prep.py`. The photo is fetched pixel for pixel at 15 cm for the
  near texture (8192 px over 1.24 km = 15.1 cm a texel), 0.6 m for the middle and ~3 m for the far one. The GeoTIFFs
  carry the name ending `prep.py` globs for (`*.jp2`); GDAL reads them by content.

### Sources (checked 25 Dec 2026 with GetCapabilities)

| Host | Service · layer | Gives | Resolution |
|---|---|---|---|
| geo.api.vlaanderen.be | `capakey/v2/parcel/<key>` | parcel polygon, municipality, cadastral division, section, number, address | cadastral plan |
| geo.api.vlaanderen.be | `GRB/wfs` · ADP, GBG, Wegsegment, WLAS, Adres | parcel (and its fiscal date), buildings main/annex, road centrelines with street name and type, watercourses with name and category, address points | surveyed, cm–dm |
| geo.api.vlaanderen.be | `OMW/wms` · OMWRGB26VL (every year back to 2000; `OMWRGBMRVL` = newest) | winter orthophoto | 15 cm (2026); max 2048 px a request |
| geo.api.vlaanderen.be | `OMZ/wms` · OMZRGB24VL | summer orthophoto (leaves on) | 40 cm, not used |
| geo.api.vlaanderen.be | `DHMV/wcs` · DHMVII_DTM_1m, DHMVI_DTM_5m (also DSM 1 m, hillshade 25 cm) | lidar terrain: elevation, slope; 5 m for the far ground | 1 m / 5 m |
| geo.api.vlaanderen.be | `VMM/wms` · NatOverstrGeb, RecOvstrGeb, OvstrGebOeverZ (GetFeatureInfo only, no WFS) | naturally flood-prone, flooded since 1988, designated flood areas and bank zones | polygons, asked at ~40 points |
| geo.api.vlaanderen.be | `POI/wfs` | schools; housing-quality registers (VIVOO, repair orders) | points |
| geo.api.vlaanderen.be | `RVV/wfs` (12 themes) | Flemish rights of pre-emption | polygons |
| geo.api.vlaanderen.be | `ALV/wms` · lbstrbel | farming region | polygons |
| www.mercator.vlaanderen.be | `raadpleegdienstenmercatorpubliek/wfs` · lu_gwp_gv/ov, lu_gemrup_gv, lu_prorup_gv, lu_gewrup_gv, lu_wor_gv | gewestplan zone and overlay, RUP zones, watergevoelig openruimtegebied | plan polygons |
| www.mercator.vlaanderen.be | same · ps_ven, ps_hbtrl, ps_vglrl, ps_hpg_bsch_grsl | VEN/IVON, Natura 2000, protected permanent grassland | polygons |
| www.mercator.vlaanderen.be | same · ps_bes_*, ps_vast_be/le, am_erfgls, ps_unesco_kern | protected and listed heritage | polygons |
| www.mercator.vlaanderen.be | same · so_bodsan_info, lu_omv_vk_v2, lu_klv_kern_vlaa_2022_v3 | OVAM soil files, verkaveling files since 2018, village cores | polygons |

Licence: the services are free to use (Digitaal Vlaanderen "gebruiksrecht geografische webdiensten": anyone, no
guarantee, each dataset's own terms apply); the datasets are open data under the "Gratis open data licentie
Vlaanderen" (Mercator's capabilities name it) / "modellicentie gratis hergebruik" (the POI records name it). Both ask
that the source is named. The film's credits and the sheet say: Digitaal Vlaanderen (orthophoto, DHM Vlaanderen, GRB),
cadastral plan FPS Finance, VMM flood maps, Departement Omgeving (DSI), and on the sheet also Onroerend Erfgoed,
ANB/INBO and OVAM. The services log the caller's IP for 90 days.

### Not open, and how the sheet says it

| Fact | Why it is missing | Sheet wording |
|---|---|---|
| P-score / G-score (informatieplicht) | only in the overstromingsrapport on waterinfo.vlaanderen.be; that host and its map services are not open to this machine and are not on geo.api | own row: "Not an open web service … read both in the free overstromingsrapport on waterinfo.vlaanderen.be/informatieplicht". The VMM maps we do show are called background, never a score, in the film and on the sheet |
| Bodemattest | paid OVAM certificate per parcel | "That is not the bodemattest … aan te vragen bij OVAM" (the open OVAM file layer is shown beside it) |
| Kadastraal inkomen, cadastral nature, name on the title | FPS Finance, not public | "Aan te vragen: … FOD Financiën (kadastraal uittreksel)" |
| Permits, breaches, binding zoning extract | municipality | "stedenbouwkundig uittreksel: gemeente <name>" |
| EPC, asbestos certificate (homes) | seller's documents | "EPC and asbestos certificate: seller" |
| Soil map, erosion class | DOV (www.dov.vlaanderen.be), host not open here | "soil map: DOV" |
| Stations, bus stops, shops | not in these services | "Stations and bus stops: niet opgenomen" |
| Federal cadastre service | ccff02.minfin.fgov.be redirects to eservices.minfin.fgov.be, not open here | not needed: the GRB parcel is the same cadastral plan |
| Price or value | Belgium publishes none per parcel | no value row, no value in the film |

Nothing is guessed: a lookup that fails is "Not available" (never "none"), and the flood moment never says safe.

### The two kept samples

| Slug | What | Stills |
|---|---|---|
| `be_zwalm_meadow` | CaPaKey 45027B0059/00B000, Zwalm (East Flanders): 2.73 ha of grassland on the Zwalmbeek, no building, 395 m on two roads, 76% landschappelijk waardevol agrarisch + 23% natuurgebied, 58% naturally flood-prone, 23% VEN with a right of pre-emption, 16.5–19.8 m | `hero_photo.py be_zwalm_meadow <out> --r 7 --pitch 62 --az 205 --fill 0.06` (or `--r 9 --pitch 50 --az 25 --haze-top 0.12`) |
| `be_home_tieltwinge` | a detached house on 1,186 m² in Tielt-Winge (Flemish Brabant), woongebied met landelijk karakter, school 660 m. Public sample: the key and the address are only in its private `facts.json` and sheet | `hero_photo.py be_home_tieltwinge <out> --r 26 --pitch 68 --az 180 --fill 0.05 --line 1.2` |

One screen pixel of a 3200x1800 still (22° lens) covers 0.000216 m of ground per metre of distance, so the 15 cm photo
is shown 1:1 from 700 m: `--r` ≥ 700 / radius (5.5 for the meadow, 25 for the house lot). Both parcels are flat and
have houses within 200 m, so the camera looks 60-70° down.

Limits: the photo and the height model stop at the regional border (a parcel within ~6 km of Wallonia, Brussels or
the Netherlands gets an empty far ground); winter photos mean bare trees and long shadows; the flood shares come from
~40 sample points, not from polygons; `make_sheet.py` prints US Letter.
