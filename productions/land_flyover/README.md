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
- **Frontage on a house lot** uses a shorter reach from the road centreline (`frontage_reach`); side lines are kept out by `us_frontage.py`.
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
- **A home's sample names no place nearby** (26 Dec, all regions): the municipality plus the names of the school and the
  stream find the house within minutes. The film says "Primary school, 660 m away" and "A 2nd-category watercourse", the
  labels "School, 660 m" and "Watercourse, 190 m". `public_sample.name_leaks()` fails a film that still shows the name of a
  school, watercourse, protected area or monument from facts.json, whole or without its generic words ("Vrije Basisschool
  Dorp" also as "dorp"). Open land may name its brook. The Gregg County home was filmed before this rule and names its school.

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
  Since 26 Dec also Hale `--r 7 --pitch 33 --az 320 --fill 0.06 --haze-top 0.14 --line 1.2` and a second Gillespie
  (`hero_3200_b.jpg`, the hill reads better) `--r 6.4 --pitch 34 --az 212 --tx 45 --ty -212 --fill 0.06 --haze-top 0.15 --line 1.2` (no farm building near the camera).
- Flat woods between houses (Bastrop, tried again 26 Dec from four sides) have no relief to carry a picture: from any angle it stays a map. Not a hero.

## The broker's own listing in a cold mail (`mail_still.py`, 29 Dec)

```
python3 nc_order.py --county Bertie --parno 6838608632 --photo state --scene-only --out out/own_x/   # scene only, no dossier
python3 us_order.py ... --scene-only                                                                 # several parcels: id1+id2+id3
python3 mail_still.py own_x out/own_x/ --r 5.4 --pitch 50 --az 100                                   # full.jpg + mail.jpg (960 px, <= 150 KB)
```

- Only a parcel proven by the listing page (tax id, map or coordinates) with official acres within 3% of the listed ones;
  the wrong parcel is worse than no picture. Upload: `POST /api/plotflight/outreach/mails/:id/still` (admin) with
  `{ jpegBase64, place, listedAcres, officialAcres, parcelIds, proof, placed }`; `DELETE` takes it off again. The mail goes
  back to unread, so somebody looks at the picture before it leaves.
- Lay the outline over the listing's own map. Near Shawmut (Wheatland County, Montana) the state parcel layer lies about
  65 m west of the fence, road and canal on the aerial photo: `--shift=68,-3` and `placed: "listing_map"` (the caption says so).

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
  boundary from almost above with north up (really so since 26 Dec), C the relief filmed from the low side, D the other side, E the pull-back.
- Built-up ground (`built_up`: 5 or more Overture building footprints within 200 m of the outline, or a home; without
  footprints the tax roll decides): every shot at least 55° down and 300 m above the ground. Only open land gets the
  oblique relief shot (34-38°). No shot shows the horizon or, on a big ranch, the edge of the scene in a corner (`corner_reach`), and no shot comes closer than the photo is sharp (one screen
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

- Fine print a phone can read (25 Dec, second pass): the source line and the credits were 16-17 px on 16:9, which is
  7 px on a phone held sideways. The sizes now live in `film_v2.TYPE` (16:9: source 22, credits 21, label on the land
  27 px) and `type_issues()` fails a film whose fine print would be under 9 px, or a label under 11 px, on a phone
  (844 px wide sideways, 390 upright). Every label on the land (the town, the frontage length) also lies on a soft dark
  patch, so it holds on busy ground without a box, and the frontage edge is amber, not white like the outline; its
  figure stands beside the longest straight stretch, never on the corner of an L-shaped frontage.
- Town: `near.town.inside` (the lot against the town's outline) decides "in" or "near"; `near.town.central` is False when fewer
  than 20 mapped places stand within 400 m of the town's point: then it is never called a center. Not confirmed that a lot lies
  in the town, or no real center? Set `near.town.spot` (a named place, e.g. "... City Hall") with its own `xy` and `drive_mi`:
  the film and the sheet then name that place and say neither "in" nor "near".
- Length: 46 s. `film_v2.pick_total()` decides it and a region may replace it (Flanders: as long as its moments need,
  46-66 s); the overlay carries `film.total`, and `render.cjs` (`&T=`), the music, `qa.py` and the bitrate of the copy
  to send (`make_order.send_kbps`: still under 30 MB) follow it. `film_v2.extra_show()` is the second hook: what a
  region draws on the land for its own moments.

**Checks**: `python3 test_film_v2.py` (14 tests). `qa.py` adds `film rule:` failures for an order whose overlay.json has
`film`: reading time, one text at a time, 3-5 shots without a hole, no horizon, the built-up rules, credits that match
the exaggeration, every figure against facts.json. The frame checks are the same report as before: the parcel inside
the safe frame in every shot, never under a text, every text and label inside the margins, no label on a text.

**Audio**: unchanged. Mixkit 184 (Mixkit Free License), two-pass loudnorm to -14 LUFS, -1.5 dBTP. No voice.

**Time** (4 cores, software WebGL, Blanco 22548, 25 Dec): 1,600 s for the whole order, of which 1,404 s is rendering the
three formats side by side (v1: about 1,700 s). One format alone takes about 12 minutes.

**Development**: `--plan-only` stops after the frame checks and keeps the scene; `--only land` renders one format
without teaser, sheet or QA.

**Road frontage in US orders** (`us_frontage.py`, tests `test_us_frontage.py`; corrected 26 Dec). Until then every metre of
boundary within 25 m of a centreline counted, so the first metres of the side lines too. One shared rule for Texas and
North Carolina, checked metre by metre against the road centrelines and the neighbouring parcels:
- Along a road: the boundary runs the road's way (within 50 degrees), within reach (25 m; 15 m on a house lot; 30-50 m on
  the bigger highway classes), and nobody else's parcel lies in between. A corner lot counts both roads. A right of way
  that is a parcel of its own does not block. An outline drawn to the middle of the road (up to 9 m past it) still counts.
- At the end of a road (closed lane, turning circle): only the edge that faces the road's last point, within 22 m. It is
  said as "at the end of <road>", shown from 2 m (a road's own width is the fact), ringed on the land when it is a speck,
  and left out of the closing line under 10 m.
- In doubt it does not count: motorways, tracks, unnamed driveways, roads of unknown kind. Only a driveway there: "None
  found. Only a driveway or private lane is mapped here." Road data that does not answer stops the order.
- Rounded to 10 ft, under 200 ft to 5 ft.

**Customer wording** (26 Dec, `customer_text.py`, `test_customer_wording.py`): a sheet never says why a lookup failed on our
side (the sample sheets named "the render host"); the wildfire row says "Not included in this sheet; see wildfirerisk.org"
and `make_sheet.py` refuses internal words. A wording change needs no film: `python3 remake_sheet.py <slug> ...` makes a
sheet again from facts.json and the kept scene (Texas, and a Flemish or Dutch order whose film was made). Bastrop keeps the old sheet until it is made again.

**Dutch and Flemish sheets are in English** (26 Dec, `sheet_english.py`, `test_sheet_english.py`): they said "Op te vragen",
"niet opgenomen" and "aan te vragen bij". Now a Dutch word only stands between brackets, as the official term behind its
English name ("soil certificate (bodemattest)", "garlic (Knoflook)"); a register value we have no English for keeps its own words
between brackets after what kind of thing it is, nothing is guessed. `dutch_left()` checks every row, source line and disclaimer
in the test; `make_sheet.py` refuses the old phrases. A sheet that is just too long gets the smaller type. The films
follow the same rule since the second render of 26 Dec (they are on plotflight.com for visitors from abroad): `moments()` in `be_flanders.py`
and `nl_pdok.py` is plain English, a kicker is in one language, a Dutch term stands between brackets only where a buyer
can look the thing up with it, and `fact_check()` fails a film (so also `qa.py`) with Dutch outside brackets
(`film_dutch()`), in any text, label, source line or credit. An unknown zone or crop reads "another zone (<the plan's words>)".

**In Dutch** (29 Dec, `dutch.py`, `test_dutch.py`): `--lang nl` on `be_order.py` and `nl_order.py` writes every word of the film and the
sheet in Dutch (default `en`, which stays as it was). `dutch.use('BE'|'NL')` puts the Dutch moments, credits, sheet rows, title and
disclaimer in the place of the English ones for that process; Flanders keeps its own terms (gewestplan, RUP, kadasterplan, bodemattest),
the Netherlands its own (bestemmingsplan, kadastrale kaart, NAP). `overlay.json` and `sheet.json` say `"lang": "nl"`, so `qa.py` and
`remake_sheet.py` know it by themselves. `qa.py` then also fails on an English word or number notation on the film or in the PDF, on a row
that is not printed as the facts give it, and on any figure that differs from the English texts of the same `facts.json`. A Dutch film
has a thicker golden outline (`&olg=1`, clear beside a pale road) with the road frontage in orange. The flood card still says it is not the
P-score or G-score, and the sheet that it does not fulfil the seller's information duty. The free still: `free_still.py --lang nl` (Dutch watermark, golden outline).
`--only land,port` with `--film` makes the wide and tall film, the sheet and the check without the square film and the teaser.

```
python3 be_order.py --capakey 45027B0059/00B000 --out out/be_zwalm_meadow_nl --film --lang nl --only land,port
```

Blanco, Llano, Brewster, Gregg, Gillespie and Hale were filmed again with it on 26 Dec (QA PASS). Bastrop still carries
the old figure in its film and sheet until it is made again.

| Order | Was | Is |
|---|---|---|
| blanco | 820 ft | 730 ft along Brushy Ridge Trail |
| llano_10931 | 110 ft | 15 ft at the end of Thunderbird Lane (the rest was a side line and a neighbour's lot) |
| brewster_26394, gillespie_32988 | none found | none found |
| gregg_1572532 | 100 ft | 55 ft |
| hale_13816 | 1,420 ft | 1,290 ft along County Road 60 |
| bastrop_72819 | 1,130 ft | 1,050 ft along Timber Court (with its turning circle) and Woodlands Drive |
| nc_watauga_mountain | 630 ft | 640 ft along Meat Camp Road (the bend was cut short; film kept, 2% off) |

Two corrections of 26 Dec, found on the Gillespie hill:
- "No buildings on the tax roll" is only said when nothing speaks against it: no building footprint on the lot
  (`buildings_on_lot`) and no left-out note in the county's description, which is often a mobile home taxed apart.
- The outline's width is measured per screen pixel and is now capped at 4x the pixel seen square on: a crest seen
  edge-on sparkled with loose specks of outline (`vPx` in `scene_v2.html`). Films made earlier are unchanged.

What still looks made by a computer, and what it would take:
- The ground is a photo draped over the height model: from the oblique shot trees and houses have no height of their
  own. Real 3D (photogrammetry tiles) is not free for Texas; lidar-derived tree and roof heights could be added.
- The light is the light of the photo's day: every shot has the same shadows. A real film has moving shadow and water.
- The camera moves are smooth curves with a small wander. A real gimbal has micro-corrections; more of it would read as
  shake in a 46 s film, so it is kept small.
- No voice. A narrated version (one sentence per moment, the same words) would feel most hand-made of all.

## Measured building heights (`relief3d.py`; `--buildings`, off by default)

The question was whether houses and trees, flat in every film, can stand up. Buildings: yes. Trees: tried, rejected.
Without `--buildings` nothing changes (`scene_v2.html` gives the same pixels, compared file by file). With it
(`be_order.py`, `nl_order.py`; for homes and parcels in a village), since 26 Dec:

- `relief3d.py` runs once on the kept scene (about 70 s), the scene is rendered with `&h3d=1&aa=1` (stills too).
- The credits name the source and the flight years (`relief3d.CREDIT`): DHM Vlaanderen II 2013-2015, AHN4 2020-2022.
  `film_issues()` fails a film where the buildings and that credit disagree.
- Shots A, C and D look 58-57 degrees down so the walls show, and C and D stand 1.3 times as far off as the photo needs
  (425 m on 16:9 for a 15 cm photo): at 345 m the plain walls look like a model.
- Labels are drawn over the picture, so no building can cover one. For the outline the frame check looks in the rendered
  picture itself, every 2 s in every format (`hiddenOutline` in `scene_v2.html`); one hidden point stops the order.

```
python3 relief3d.py <work>/<slug> --region be|nl      # writes build/relief3d.bin, .json, _ao.png next to the scene; fetches ~45-95 s, 75-110 s in all
node render.cjs stills 1920 1080 22 <dir> <work>/<slug>/build "&v=2&h3d=1&aa=1"          # aa=1: roof edges need it
     ... "&pose=700,45,340,100,150"   a fixed camera (distance, degrees down, azimuth, x, y)
     ... "&clean=1&one=D&T=11"        one whole shot over 11 s, for a comparison clip
     ... "&trees=1"                   the rejected trees
python3 test_relief3d.py
```

- **Heights are measured**: surface model minus terrain model. Flanders `DHMVII_DSM_1m` - `DHMVII_DTM_1m` (laser flights
  2013-2015), footprints GRB `GBG`; the Netherlands `dsm_05m` - `dtm_05m` (AHN), footprints BAG `pand`. Out to 1.5 km.
- **Buildings**: the footprint extruded with vertical walls. The roof is a robust fit (flat, one slope, or a gable with
  its ridge); when none fits within 0.45 m it follows the smoothed laser surface. The photo lies on the roof; walls are
  one muted tone from the photo around the house. No sun shadows are added (the photo has them), only a soft darkening
  of the ground at the wall feet; north walls are darker because these photos are taken around noon.
- **Left flat rather than guessed**: no height in the laser (built since), a footprint registered after the flight whose
  outline the laser does not show, and roofs under trees. Zwalm: 2,341 of 3,117 footprints raised, 440 without a height,
  225 newer, 111 under trees. So a few flat houses stand between raised ones.
- **Outline, tints, labels** stay on the ground: a raised pixel looks up the ground point behind it on the line of sight.
- **Trees, four ways, all worse than the flat photo**: a draped crown surface (smeared haystacks), a smoothed wood with
  a sloped edge (mossy table mountains), crowns as thin horizontal slices (combed hair; 45 degrees worst), and the same
  for woods only. The flat photo of a wood already reads as a wood. In Flanders the laser is also 11-13 years older than
  the 2026 photo: felled woods would stand up again, young ones stay low.
- **Verdict**: at the film's own angles and distance (57-74 degrees, about 1 km) a small gain, mostly in the two slanted
  shots; nothing at 74 degrees. At 57 degrees from 500 m a clear gain. At 45 degrees it holds from about 700 m; at 420 m
  the windowless walls and some wavy roof edges look like a model. The 55-degree rule for built-up ground stays.
- **Cost**: 0.60 s a frame instead of 0.40 (11 s clip: 197 s against 133 s). Trees would make it about 2 s.
- Still to look at by eye in every order: wavy roofs, and a wrong height where a house was rebuilt since the flight.

**Places without a surface model (Texas), not built.** An honest estimate would use, per footprint, in this order: a
height in open data (Overture / OpenStreetMap `height`, or `num_floors` x 3 m), a surface made from the public lidar
point cloud where USGS has one (that is a measurement again, and the better road), else the median height of the
neighbours of similar footprint size. Always a plain flat or low gable roof, never details, only at 57 degrees or
steeper, and the credits then say "building heights approximated". Without at least a few measured neighbours: flat.

## The house in 3D, inside too (`house3d/`, `scene_house.html`, 29 Dec; an example, not on sale yet)

One film: the plot from above with its outline and facts, then the zoom into the house in 3D, roof off, the floors with
names and areas, room after room (the model turns into the room's own photo), roof on, back up over the plot.

```
python3 make_order.py ...                                     # first: the flyover of that address (keeps the aerial build)
python3 house3d/trace_plan.py trace.json house3d/houses/x.json    # plan picture -> rooms, doors, windows; LOOK at the _trace_ picture
# trace.json: one point per room plus its written sizes; doors drawn with a line across the wall may come out as windows: check
python3 house3d/room_colours.py house3d/houses/x.json <photos> --write   # colours from the customer's colour photos
python3 house3d/match_photo.py house3d/houses/x.json living <photos>     # tries to find the camera by itself (see below)
python3 house3d/make_house.py house3d/houses/x.json <aerial build> <photos> <build> <out>      # everything: both formats, with and without our name
python3 house3d/make_house.py ... --steps film,check          # seconds: after a change of text or timing
python3 house3d/make_house.py ... --shot open --labels --sizes 1080x1920,1920x1080     # one shot for an ad: open | inside | roof_closing | rise | 46:42 (backwards); --clean = no words, --labels = room names only, --dur = seconds long
python3 -m pytest test_house3d.py
```

- `house3d.py`: walls, doors, windows, gable and hip roofs, plain furniture per kind of room when none is given, and the light
  (path traced once for: closed, roof off, upper floor off). `site_ground.py`: the land from the flyover, sharper aerial near the
  house; a tile with broken colours from the image service is found and mended.
- `photo_room.py`: puts every pixel of a photo at its depth from 8 to 13 points clicked on corners of the room (`matches` in the
  json: point in the plan, pixel). `match_photo.py` tries to do that alone, but on all three photos of the example it landed
  1 to 2 ft off or on the wrong window: it says so (exit 1) and then the points are clicked by hand, a few minutes per photo.
- `film.py`: camera, texts and cuts on the beat; the camera goes from room to room through the doors of the plan.
- `make_house.py` writes `checks.json` (every half second: text off the picture, texts on each other, outline cut off; loudness)
  and `times.json`. `*_unbranded.mp4` carries no name or mark of ours, since many MLS databases refuse branded media; the
  sources and "example, not a listing" stay in it.
- Music: Mixkit track 184 (<https://assets.mixkit.co/music/184/184.mp3>), Mixkit Free License, 118.0 beats a minute, first beat at
  0.488 s. The whooshes are made from noise in `make_house.py`.

A text changed after the render: `--steps film,check,render,sound,teaser --patch 9:13` renders only those seconds again (about 4 min for
both formats instead of 50) and copies the rest.

Time, measured on the example (4 cores shared with other renders): light 6.5 to 10 min (draft 1 min), ground 15 s, photos 20 to 30 s
each, film plan and checks 15 s, one frame of film about 1 s, so roughly an hour and a half of rendering for both formats, all in the
background. A fresh start from the plan picture alone (7 rooms, 1 floor, hip roof, default furniture): tracing 1 s, draft in 3D 75 s;
one warning (a room without a size grew too far) was put right by hand. Work by hand for a next house is an ESTIMATE, not measured on a second house yet: plan points 5 to 10 min, points in the
photos 3 to 5 min each, furniture that shows in a photo 5 min a room, texts 5 min, looking at stills and film 15 min.

What we ask the customer for:

| | |
|---|---|
| required | the address; photos of each room; photos of the outside of the house |
| optional, better | a floor plan with sizes (a clear phone picture of it will do) |

Rooms: stand in the doorway or a corner, camera level at chest height, at least two walls plus a strip of floor and ceiling in
the picture, lights on, no wide-angle distortion, nobody in it. Outside: all four sides and the front straight on.

- **Route A, with a plan**: everything above, with areas.
- **Route B, without one** (`"rooms": []` in the json): the outside in 3D, then room after room from its photo, with a soft passage
  between them. The house stays shut, no area or size is shown and nothing suggests how the rooms connect.

Example: Roberts Ranch, Main House, Immokalee, Florida (1926), a county museum: HABS FL-612-A, Library of Congress
(<https://www.loc.gov/item/fl0938/>, "no known restrictions on images made by the U.S. Government"); measured drawings Bender &
Associates 2020, photos Robert Lawson 2020 (black and white, tinted; only three rooms were photographed); aerial NAIP 2023. Areas computed from the written sizes; 1,850 sq ft is our own sum of
the drawn outline, both floors, porches not counted. Colours are ours (the photos are black and white), the furniture and the
garden are simplified. Say "example film of a museum house, not a listing" wherever it is shown.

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
python3 be_order.py --capakey <key> --out out/be_home_<town>/ --public-sample --buildings --film    # a home, its street raised from laser heights
python3 hero_photo.py be_zwalm_meadow out/be_zwalm_meadow/hero_3200.jpg --r 7 --pitch 62 --az 205 --fill 0.1 --line 2.5 --rim 0.6 --line-gold 1   # 29 Dec, Jarne: clearer line
python3 test_be_flanders.py
```

- Without `--film`: builds and keeps the scene in `$PF_CACHE/work/<out dir name>/build` (the folder `hero_photo.py`
  and `make_order.py --reuse` read; with `order.json` and `geo.json` beside it), and writes `facts.json`,
  `overlay.json` (the film's texts, already checked against `film_v2.py`'s rules), `sheet_view.jpg` and
  `property_sheet.pdf` into `--out`. A scene costs about 100 s and 0.5 GB of downloads, which are deleted after the
  build; the kept scene is 38 MB. `--rebuild` and `--refresh-facts` fetch again.
- `--film` copies no film code. It runs `make_order.main()` on the kept scene with the Texas lookups and texts
  replaced for that run: parcel, imagery plan, elevation lists, UTM zone (`fetch.utm_epsg` is NAD83), facts, the
  moments, credits, length and drawings of `film_v2.py` (the six cards for `--look v1`), the masks, the figure check,
  the privacy check, the sheet rows and the sheet's title. `qa.py` is started through `be_order.py --qa`, so it checks
  the figures against the Flemish facts and a public sample against the Flemish privacy rule (street, house number,
  postcode, parcel key, price). `test_be_flanders.py` fails when one of the replaced names is gone.
- Language and units: English, metric (m², ha, m, km), the official Dutch term beside its English gloss ("Farmland of
  landscape value" / "landschappelijk waardevolle agrarische gebieden"). A zone we have no gloss for is shown in Dutch
  only. For a film and a sheet in Dutch: `--lang nl` (see "In Dutch" below).
- Scene: Lambert 72 sources, warped to UTM 31N by `prep.py`. The photo is fetched pixel for pixel at 15 cm for the
  near texture (8192 px over 1.24 km = 15.1 cm a texel), 0.6 m for the middle and ~3 m for the far one. The GeoTIFFs
  carry the name ending `prep.py` globs for (`*.jp2`); GDAL reads them by content.

### The Flemish film (rendered 25 Dec; `be_flanders.moments`, `show_for`, `be_order.film_geo`)

What Flanders uniquely has, one idea at a time, in plain English (an official Dutch term only between brackets):

| Shot | Moment | On screen (the Zwalm meadow) | Drawn on the land |
|---|---|---|---|
| A | title | Zwalm · East Flanders, Belgium / 2.73 ha of land in Zwalm | the outline |
| B | size | 2.73 ha / 27,342 m² on the cadastral plan. No building on it. | a light fill |
| B | road frontage | ≈ 315 m / Along Gavelink and Zijpgrachtstraat. | the frontage edge in amber with its length |
| C | terrain | Level ground / 17–20 m above sea level, nearly flat. (a rise of 6 m or more gets the slope and an own elevation moment with low and high point) | – |
| C | flood map | 61% flood-prone / In blue: ground that floods by nature. Not the official flood scores (P-score, G-score). | the flood-prone part in hatched blue |
| C | water | Zwalmbeek / A 1st-category watercourse, 7 m from the boundary. | the watercourse as a pale blue line with its name (further than 40 m: an arrow with name and distance) |
| D | zoning | Farmland of landscape value / Zoning plan (gewestplan): 76% farmland of landscape value, 23% nature area. (one zone: "In the zoning plan (gewestplan): zoned for housing and for farms.", `ZONES_PLAIN`) | a split lot: both zones in the gewestplan's own colours (yellow, green, red…), each with "76% farmland" |
| D | protected nature | 23% of the lot / Lies in the Flemish Ecological Network (VEN): nature comes first there. | that part in hatched green |
| D | right of first refusal (voorkooprecht) | The Flemish Region may buy first / On 23% of the lot, at the same price and conditions. (vlaanderen.be; the theme is on the sheet) | that part in a violet hatch |
| D | nearest school (a home) | 660 m away / <school>, in a straight line. (public sample: "Primary school") | an arrow toward it with "School, 660 m" |
| E | still to request | Not in open data / Flood report (overstromingsrapport) · Soil certificate (bodemattest) · Planning extract (stedenbouwkundig uittreksel) · a home: Energy (EPC) and asbestos certificates; the small line names the offices in the same order | – |
| E | closing, then the sources | 2.73 ha in Zwalm, with 315 m of road frontage. | – |

- Length: as long as the moments need at 0.3 s a word, 46-66 s (`pick_total`; the meadow 64 s). Past
  66 s moments drop in `V2_DROP` order (elevation, school, water, pre-emption, nature); a moment is never shortened.
- Shapes: `gather()` keeps what it already downloads (frontage edge, zone polygons, the nature layer, the pre-emption
  area, the watercourse, the nearest school) and `dossier()` stores it as WGS84 GeoJSON in `work/geo.json`.
  `film_geo()` turns it into the scene's metres and paints `mask.png` (red gentle ground, green flood-prone, blue
  nature) and `mask2.png` (red and green the two largest zones, blue pre-emption). No shape, no drawing: the texts stay.
- Flood tint: the VMM maps can only be asked point by point, so the flood-prone part is the grid cells of the points
  that are flood-prone (40 points on a house lot, up to 110 on a field: one every ~16 m on 3 ha), drawn with a soft
  rounded edge, never as stair steps that would look measured. The source line says "sampled at points".
- Frontage (corrected 25 Dec: the meadow said 395 m, it is 315 m): only boundary that runs along a public road counts
  (`front_pieces`: within reach of the centreline, within 50° of the road's direction, and nothing but public domain
  in between, checked against the neighbouring cadastral parcels). Before, the first 25 m of every side line and the
  boundary behind a neighbour's plot on the road were counted.
- A house lot between houses (radius under 60 m): the ground further than 2-5 lot radii away is 16% darker
  (`V2_SPOT`), and the outline a little heavier, so the eye finds the lot. The camera stays at the distance where one
  screen pixel is one photo pixel (about 330 m for 15 cm), so a 1,200 m² lot fills about a third of the frame height.
- Metric only: `fact_check` fails any text with feet, acres or miles.
- A public sample's contact sheet carries no PDF (`contact.py`): the sheet is private (address, parcel key).
- Time (4 cores, software WebGL, 25 Dec): the meadow's whole order (66 s film, three formats, teaser, stills, sheet,
  QA) 1,686 s; the house (60 s) 1,236 s. Both QA PASS.
- Still weak: the opening has no place label (Flanders gives us the municipality, not a town point to draw the way
  to); a house lot stays small in the frame because the 15 cm photo is shown 1:1; the winter photo has long shadows
  and bare trees; the flood edge is only as exact as a ~16 m grid of points.

### Sources (checked 25 Dec 2026 with GetCapabilities)

| Host | Service · layer | Gives | Resolution |
|---|---|---|---|
| geo.api.vlaanderen.be | `capakey/v2/parcel/<key>` | parcel polygon, municipality, cadastral division, section, number, address | cadastral plan |
| geo.api.vlaanderen.be | `GRB/wfs` · ADP, GBG, Wegsegment, WLAS, Adres | parcel (and its fiscal date), buildings main/annex, road centrelines with street name and type, watercourses with name and category, address points | surveyed, cm–dm |
| geo.api.vlaanderen.be | `OMW/wms` · OMWRGB26VL (every year back to 2000; `OMWRGBMRVL` = newest) | winter orthophoto | 15 cm (2026); max 2048 px a request |
| geo.api.vlaanderen.be | `OMZ/wms` · OMZRGB24VL | summer orthophoto (leaves on) | 40 cm, not used |
| geo.api.vlaanderen.be | `DHMV/wcs` · DHMVII_DTM_1m, DHMVI_DTM_5m (also DSM 1 m, hillshade 25 cm) | lidar terrain: elevation, slope; 5 m for the far ground | 1 m / 5 m |
| geo.api.vlaanderen.be | `VMM/wms` · NatOverstrGeb, RecOvstrGeb, OvstrGebOeverZ (GetFeatureInfo only, no WFS) | naturally flood-prone, flooded since 1988, designated flood areas and bank zones | polygons, asked at 40-110 points |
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
| P-score / G-score (informatieplicht) | only in the overstromingsrapport on waterinfo.vlaanderen.be; that host and its map services are not open to this machine and are not on geo.api | own row: "Not an open web service … read both in the free flood report (overstromingsrapport) on waterinfo.vlaanderen.be/informatieplicht". The VMM maps we do show are called background, never a score, in the film and on the sheet |
| Bodemattest | paid OVAM certificate per parcel | "That is not the soil certificate (bodemattest) … request it from OVAM" (the open OVAM file layer is shown beside it) |
| Kadastraal inkomen, cadastral nature, name on the title | FPS Finance, not public | "To request: … FPS Finance (kadastraal uittreksel)" |
| Permits, breaches, binding zoning extract | municipality | "planning extract (stedenbouwkundig uittreksel): municipality of <name>" |
| EPC, asbestos certificate (homes) | seller's documents | "EPC and asbestos certificate: seller" |
| Soil map, erosion class | DOV (www.dov.vlaanderen.be), host not open here | "soil map: DOV" |
| Stations, bus stops, shops | not in these services | "Stations and bus stops are not on this sheet" |
| Federal cadastre service | ccff02.minfin.fgov.be redirects to eservices.minfin.fgov.be, not open here | not needed: the GRB parcel is the same cadastral plan |
| Price or value | Belgium publishes none per parcel | no value row, no value in the film |

Nothing is guessed: a lookup that fails is "Not available" (never "none"), and the flood moment never says safe.

### The two kept samples

| Slug | What | Stills |
|---|---|---|
| `be_zwalm_meadow` | CaPaKey 45027B0059/00B000, Zwalm (East Flanders): 2.73 ha of grassland on the Zwalmbeek, no building, 315 m on two roads, 76% landschappelijk waardevol agrarisch + 23% natuurgebied, 61% naturally flood-prone, 23% VEN with a right of pre-emption, 16.5–19.8 m | `hero_photo.py be_zwalm_meadow <out> --r 7 --pitch 62 --az 205 --fill 0.06` (or `--r 9 --pitch 50 --az 25 --haze-top 0.12`) |
| `be_home_tieltwinge` | a detached house on 1,186 m² in Tielt-Winge (Flemish Brabant), woongebied met landelijk karakter, 25 m on the street, school 660 m. Public sample: the key and the address are only in its private `facts.json` and sheet | `hero_photo.py be_home_tieltwinge <out> --r 26 --pitch 68 --az 180 --fill 0.05 --line 1.2` |

One screen pixel of a 3200x1800 still (22° lens) covers 0.000216 m of ground per metre of distance, so the 15 cm photo
is shown 1:1 from 700 m: `--r` ≥ 700 / radius (5.5 for the meadow, 25 for the house lot). Both parcels are flat and
have houses within 200 m, so the camera looks 60-70° down.

Limits: the photo and the height model stop at the regional border (a parcel within ~6 km of Wallonia, Brussels or
the Netherlands gets an empty far ground); winter photos mean bare trees and long shadows; the flood shares come from
40-110 sample points, not from polygons. The Flemish sheet prints on A4 and is metric only (`make_sheet.py`: `page` and
`hero_caption` in sheet.json; a Texas sheet stays US Letter and its caption now names the film's real relief).

## North Carolina (`nc_order.py`, `nc_onemap.py`, 26 Dec)

The state's own open data (NC OneMap) on one host without a key, plus the US national sources of the Texas pipeline.

```
python3 nc_order.py --county Watauga --parno 2905-43-4868-000 --photo naip --out out/nc_watauga_mountain/     # scene + dossier + sheet
python3 nc_order.py --lat 36.3411 --lon -81.6992 --out out/nc_x/                                               # the parcel under a point
python3 nc_order.py --county Watauga --parno 2905-43-4868-000 --out out/nc_watauga_mountain/ --film            # the full order
python3 hero_photo.py nc_watauga_mountain out/nc_watauga_mountain/hero_3200.jpg --r 11 --pitch 30 --az 80 --fill 0.06 --haze-far 3 --haze-top 0.14 --sat 0.74
python3 test_nc_onemap.py
```

- **People's names**: the parcel layer also carries who holds the land and their mailing address. `PARCEL_FIELDS` is the
  only list ever requested (never `*`), `keep_fields()` drops the rest, `legal_ref()` keeps only lot, tract and plat of a
  legal description (counties write names in it), `public_facts()` refuses a facts file with such a field. Tested.
- **Two photos**. `--photo state` (default): the state's 6-inch photo, flown in early spring without leaves; the newest
  is March 2026 in the north-west mountains. `--photo naip`: USGS/USDA, 60 cm; in the mountains flown in October 2022,
  the woods in autumn colour. From the film's distance (1.7 km or more) 60 cm is enough. `tone()` takes back the extra
  saturation prep.py adds, else the woods turn a painted yellow and white text does not read.
- **Facts by county**: zoning, building height, tax rates and reappraisal are in `COUNTIES`, only what was read, with source
  and date. So far Watauga. Any other county says "not looked up"; nothing is taken over from a neighbour.
- US units. Real relief (1.0). A lot with under a tenth of gentle ground says how steep it is instead of "≈ 0.2 acres".
- The film is `film_v2.py`'s own with the state's differences (streams, county rules, what is still to check), 66 s; past that
  the school, the building height and the septic moment drop in that order (they stay on the sheet).

| Host | Service · layer | Gives | Terms |
|---|---|---|---|
| services.nconemap.gov | `NC1Map_Parcels/MapServer/1` | outline, parcel number, acres, land/building/total tax value, use code, legal text; all 100 counties | nconemap.gov/pages/terms: "free and unrestricted use", no written release needed, no warranty |
| | `Imagery/Orthoimagery_Latest/ImageServer` | 6-inch photo, 3 bands, 4-year cycle; flight date from `NC1Map_Ortho_Acquisition_Related` 13-17 | same |
| | `NC1Map_Transportation/MapServer/0` | road centerlines (NG911) | same |
| | `AddressNC/NC1Map_Addresses/MapServer/0` | address points: only counted, no address is stored | same |
| | `NC1Map_Hydrography/MapServer/4` | mapped streams, western counties only | same |
| | `NC1Map_Education/MapServer/3` | public schools | same |
| | `Elevation/DEM03/ImageServer` | height model at 3.125 ft; not used, 3DEP lidar covers the lot at 1 m | same |
| imagery.nationalmap.gov | `USGSNAIPImagery/ImageServer` | NAIP, 60 cm | public domain (USGS/USDA) |
| prd-tnm.s3.amazonaws.com | 3DEP 1 m `NC_Phase5_2018_A18`, 1/3 arc-second | terrain | public domain |
| hazards.fema.gov, sdmdataaccess.sc.egov.usda.gov, Overture | as in Texas | flood, soils and septic, town and road distance, buildings | as in Texas |

Read by hand on 25 Dec for Watauga (not asked by the code): the county's Planning and Development Ordinance (chapters 10, 12, 13,
18, 20, 21) and Tax Rates 2026 on wataugacounty.org; G.S. 113A-205 to 214 on ncleg.gov; the years of the last and next
reappraisal (2022, 2027) come from NCDOR's rate table through a search result, not from the table itself.

**Not in this data, and said so**: title, easements, covenants, mineral rights; a septic site evaluation; the landslide maps of
the N.C. Geological Survey (landslidesncgs.org); whether the top lies on a protected ridge (map at the register of deeds); the
water-supply watershed map; wildfire risk; who maintains the road.

**The kept sample** `nc_watauga_mountain`: 20.2 acres of vacant woods on the east side of a ridge above Meat Camp Road, Watauga
County, 4,200-4,750 ft, typical slope 41%, two mapped streams, 630 ft on the road, Boone 14 miles by road, tax value $113,200.

Weak: a straight edge in the opening shot, half a mile east of the lot, where two NAIP flight days meet (matching the overall colour
was tried and changed nothing: it is a difference in leaves and shade); the shaded west face of the ridge is nearly black in the
photo; trees have no height of their own.

## Florida and Montana (`us_order.py`, `us_open.py`, 27 Dec)

The national sources (NAIP photo, 3DEP terrain, FEMA, USDA soils, Overture) work for any US state; a state adds one entry in
`us_open.STATES` (parcel service, the fields we may ask for, its office, what its data does not have) and its branch in `record()`.
The driver is `nc_order.py`'s own, with another state module in place.

```
python3 us_order.py --state MT --parcel 06121126401010000 --out out/mt_bridger_foothills/ --view "--r 6 --pitch 34 --az 270 --fill 0.06"             # scene + dossier + sheet
python3 us_order.py --state FL --parcel 30-12-28-0000-0120-0000 --out out/fl_crescent_lake/ --view "--r 7.5 --pitch 58 --az 330 --tx 20 --ty -60 --fill 0.1 --black 0.05"
python3 us_order.py --state MT --lat 45.9790 --lon -111.0615 --out out/mt_x/                        # the parcel under a point
python3 us_order.py --state MT --parcel 06121126401010000 --out out/mt_bridger_foothills/ --film    # the full order (add --film to the same command)
python3 hero_photo.py mt_bridger_foothills out/mt_bridger_foothills/hero_3200.jpg --r 8.5 --pitch 23 --az 272 --fill 0.08 --haze-far 3 --haze-top 0.14
python3 hero_photo.py fl_crescent_lake out/fl_crescent_lake/hero_3200.jpg --r 7.5 --pitch 58 --az 330 --tx 20 --ty -60 --black 0.05 --fill 0.1 --haze-top 0.12
python3 test_us_open.py
```

- **People's names**: both parcel layers carry them. Only `STATES[..]['fields']` is requested (never `*`), `keep_fields()` drops the
  rest, a legal description is cut to section, township, range and survey number. Tested.
- **Road frontage**: always `us_frontage.py`. Montana's parcels meet in the middle of the county road (no strip cut out), so there a
  centreline within 5 m of the outline IS the boundary (`centre=5.0`); everywhere else the strict rule stays. A main road without a
  name on the open map gets its number (`route_name`: US Highway 17).
- **Waterfront**: the shore of the mapped lake or river along the lot (`shoreline`), not the lot line. **Streams** and public land:
  Montana's own maps. **Zone D** on FEMA's map is said as "not studied", never as outside the flood zone. A lot without one septic
  rating on 60% of it gets both ratings.
- **Value**: Florida's just value is the appraiser's estimate of market value on January 1. Montana appraises farm, grazing and forest
  land by what it can produce ($25,432 for 233 acres), so film and sheet say it is no market price. Sale prices are not public in
  Montana. **No tax figure** in either state: the data has no rate or bill.
- **Dark lakes**: NAIP shows deep water purple, in strips; `WATER_TONE` takes the colour out of dark blue only (Florida). `nc_onemap.fill_seams`
  fills the long black lines NAIP has where two flight strips do not quite meet.

| Host | Service · layer | Gives | Terms |
|---|---|---|---|
| services9.arcgis.com | `Florida_Statewide_Cadastral/FeatureServer/0` (org `Gh9awoU677aKree0`) | outline, parcel number, use code, just and land value, acres, buildings, last sale; 67 counties, roll of 2026 | copyright text: "Florida's county property appraisers, Florida Department of Revenue Property Tax Oversight"; the service states no licence or limit; records confidential by law are left out by the counties |
| gisservice.mt.gov | `msdi_cadastral_map_v1/MapServer/1` | outline, parcel number, acres, land classes, state appraisal | "for informational purposes", "do not constitute a legal survey", no warranty; state law MCA 2-6-1017 forbids using it as a mailing list. Credit: Montana State Library, Department of Revenue |
| | same, layer 2 | public lands (the agency's name is not asked) | same |
| | `msdi_transportation_map_v1/MapServer/0` | road centerlines | informational, no warranty; Montana State Library |
| | `msdi_hydrography_map_v1/MapServer/3` | National Hydrography Dataset with flow codes | same; USGS |
| imagery.nationalmap.gov, prd-tnm.s3.amazonaws.com | NAIP 60 cm; 3DEP 1 m | photo, terrain | public domain (USGS/USDA) |
| hazards.fema.gov, sdmdataaccess.sc.egov.usda.gov, Overture | as in Texas | flood, soils and septic, town and road distance, buildings, water | as in Texas |

Not reachable from here on 27 Dec, so not read: www.arcgis.com (item pages), geodata.floridagio.gov, floridarevenue.com, msl.mt.gov.
The terms above are what the services say about themselves. gis.colorado.gov is refused as well.

**Florida, commercial use** (27 Dec, from search results, the opinion itself not opened): Microdecisions, Inc. v. Skinner (Florida 2nd
District Court of Appeal, 2004, 2D03-3346) held that a county property appraiser cannot claim copyright on its GIS parcel maps or
demand a licence for commercial use: they are public records, and a commercial purpose changes nothing; the Florida Supreme Court
declined review. Still unread: the Department of Revenue's own "GIS Data Download Disclaimer" (PDF on floridarevenue.com, host not
allowed here) and whether later law changed this. So: paid Florida orders may go ahead with the source credited; read that PDF once.

**Kept samples** (facts in `samples/`, scenes in `$PF_CACHE/work/`):

| Sample | What | Facts |
|---|---|---|
| `mt_bridger_foothills` | vacant ranch land under the Bridger Range, Gallatin County | 233.4 acres, 5,550-6,660 ft, typical slope 38%, 2,470 ft on Flathead Pass Road, three part-year streams (6,730 ft), 4,620 ft against public land, FEMA zone D, Belgrade 18 miles by road |
| `fl_crescent_lake` | vacant commercial land on Crescent Lake, Putnam County | 15.8 acres by the outline (14.6 on the roll), 830 ft of shore, 970 ft on US Highway 17 and South Prospect Street, 6% in zone AE, just value $1,275,000, Crescent City 0.6 miles by road |

Weak: NAIP is 60 cm, so a 3200 px still of the Florida lot shows the photo at about twice its size; there are houses north of that lot, so
every shot looks 55 degrees or more down; the straight colour edges west of the Montana lot are fences, not seams; its shaded slopes are dark
because the photo was taken with a low sun. The Florida services answer slowly: ask for small boxes, and try again after an empty reply.

## Netherlands (`nl_order.py`, `nl_pdok.py`, 25 Dec)

The same product from the Dutch national open data platform PDOK. No keys, two official hosts.

```
python3 nl_order.py --kad "BSR00 I 258" --out out/nl_beemster_polder/                  # scene + dossier + A4 sheet, no film
python3 nl_order.py --kad "Beemster I 258" --out out/nl_x/                              # kadastrale gemeente by name
python3 nl_order.py --lat 52.5623 --lon 4.9341 --out out/nl_x/                          # the parcel under a point
python3 nl_order.py --kad "<code> <sectie> <nr>" --out out/nl_home_<gemeente>/ --public-sample   # a home we publish
python3 nl_order.py --kad "BSR00 I 258" --out out/nl_beemster_polder/ --film --turn D=45    # the full order (videos, QA)
python3 nl_order.py --kad "<code> <sectie> <nr>" --out out/nl_home_vijfheerenlanden/ --public-sample --film
python3 hero_photo.py nl_beemster_polder out/nl_beemster_polder/hero_3200.jpg --r 8.5 --pitch 50 --az 215 --fill 0.06 --haze-top 0.10
python3 test_nl_pdok.py
```

- A parcel is asked for by its kadastrale aanduiding: kadastrale gemeente (its 5-character code like `BSR00`, or its
  name), sectie, perceelnummer. The kadastrale gemeente is not the municipality (Beemster lies in Purmerend).
- Without `--film`: as in Flanders. The kept scene is `$PF_CACHE/work/<out dir name>/build` (33-38 MB, with
  `order.json` and `geo.json` beside it); `facts.json`, `overlay.json` (the film's texts, already checked against
  `film_v2.py`'s rules without rendering), `sheet_view.jpg` and `property_sheet.pdf` go into `--out`. A scene takes
  about 3 minutes and ~0.4 GB of downloads, deleted after the build.
- `--film` copies no film code. Like `be_order.film()` it runs `make_order.main()` on the kept scene with the Texas
  lookups and texts replaced (parcel, imagery plan, elevation lists, UTM zone 31 or 32, facts, moments, credits,
  length, drawings, privacy check, sheet rows and title); `qa.py` is started through `nl_order.py --qa`. The masks and
  the local geometry are `be_order.py`'s own functions (`local_geo`, `flemish_masks`, `film_geo`), and the shared text
  and geometry helpers are `be_flanders.py`'s (`nl_pdok.BE_NAMES`). `test_nl_pdok.py` fails when one of those names, or
  one of the names `be_order.py` replaces in `make_order.py`, `fetch.py` or `film_v2.py`, is gone.
- Language and units: English, metric, the official Dutch term beside its gloss ("Zoning · bestemming", "sloot",
  "beschermingszone A"). Heights are NAP; "below sea level" is only said when the whole lot (98th percentile) is.
- Scene: RD New sources, warped to UTM by `prep.py`. The photo is fetched pixel for pixel at 8 cm (49 WMS requests of
  2,500 px for a normal lot) and averaged by `prep.py` into the near texture, which is 8192 px over 1.24 km = 15 cm a
  texel. So the film and the stills show 15 cm, not 8 cm: showing the full 8 cm needs a finer near texture in
  `prep.py` (a 660 m near level, or 16384 px), which was not changed here.

### The Dutch moments (`nl_pdok.moments`, `show_for`)

| Shot | Moment | On screen (Beemster polder / the dike house) | Drawn on the land |
|---|---|---|---|
| A | title | Purmerend · Noord-Holland, Netherlands / 4.25 ha of land in Purmerend | the outline |
| B | size | 4.25 ha / 42,460 m² in the cadastre. No building on it. | a light fill |
| B | the house (a home) | Built in 1975 / 182 m² of floor area. About 8 m high. | – |
| B | road frontage | ≈ 235 m / Along Hobrederweg. | the frontage edge |
| C | elevation | 4.0 m below sea level / −4.1 to −3.8 m NAP. NAP is the Dutch sea-level datum. | – |
| C | water | ≈ 830 m of ditch / Boundary that runs along a ditch. Water board: … | the ditch edge as a pale blue line, its label never on the road side |
| C | dikes | Kept dry by dikes and pumps / A polder: the water board manages the water level. Not a flood-risk rating. — home: In the protection zone of a dike / The lot lies in protection zone A (beschermingszone) of a primary dike. Building or digging needs a permit from Waterschap Rivierenland. Not a flood-risk rating. | the protection zone as a hatch |
| D | zoning | Agricultural / In the zoning plan (bestemmingsplan): for farming, not housing. — home: Residential / Zoning plan (bestemmingsplan): 77% residential, 22% garden. Building height up to 10 m, eaves up to 6 m. | a split lot in two colours with "77% housing", "22% garden" |
| D | nature | share on the lot, or the nearest area within 1 km ("matters for a permit (nitrogen)") | the part on the lot |
| D | heritage | UNESCO World Heritage / The Beemster Polder (Droogmakerij De Beemster). | – |
| D | use (land) | Arable land / Registered crop in 2025: garlic. | – |
| E | still to request | Not in this film / Title, mortgages, easements (Kadaster land registry) · Flood depth maps (LIWO) · Planning changes since 2024 (Omgevingsloket) · Soil reports (bodemloket.nl) · a home: tax value and energy label (owner) | – |

Past 66 s moments drop in `V2_DROP` order (terrain, crop, water, nature, heritage, building); the polder film is 63 s
with all of them, the house plans at 66 s without its ditch and Natura 2000 moments.

Rendered 26 Dec. What the first render showed, and what changed:
- The spring photo came out as a dark, cold blue green (prep.py's stretch is set by the white roofs): `nl_pdok.tone()`
  lifts and warms every tile with one mild curve (`TONE`). A scene built before 26 Dec needs `--rebuild` for it.
- Shots B and E said "north up" but were south up (next section); now they match the map on the sheet.
- White text lay on a farmyard and on a pale field: `--turn "D=45"` films a shot from another side (flat land: any side
  is as good). It counts for the run it is given to, so give it with `--film`.
- A thin black line ran across the fields 650 m from the lot: the coarse photo was painted black under the near one and the
  resampling mixed that black in. `photo_tiles.cut_out()` now leaves the ground out instead, in all regions (the first
  Flemish film showed the line too; a Flemish scene built before 26 Dec needs `--rebuild`).
- `--rebuild` threw away geo.json (the shapes) but kept facts.json, so nothing was drawn on the land: facts are now
  asked again when the shapes are gone.

### The side a shot is filmed from (26 Dec)

`film_v2.shots()` thinks in compass sides (0 = the camera stands north of the lot, 90 = east); `scene_v2.html` counts from
the south and the other way round. `film_v2.scene_az()` is the only place where the two meet. Films made before 26 Dec
(all but the two samples `nl_beemster_polder` and `nc_watauga_mountain`) mixed them up: shots B and E had south up, the way
to town ran out of the bottom of the opening, and the relief was not filmed from its low side. Nothing those films say
or draw was false: every arrow, edge and tint is projected from its real coordinates, and no text names a direction.
Now, in every region: B and E have north up like the map on the sheet, the town lies nearly straight ahead in the opening
(a long name stands centred past the tip of the arrow on 9:16), and on a mountain side (relief of a fifth of the lot's
radius or more) shot D stands 30-42 degrees beside shot C, 6 degrees steeper, never behind the crest. `film_v2.TURN`
(`nl_order.py --turn "D=45"`) films a shot from another side. `hero_photo.py --az` counts from the south too.

### Sources (checked 25 Dec 2026 with GetCapabilities / the OGC API pages)

| Host | Service · layer or collection | Gives | Resolution · licence |
|---|---|---|---|
| service.pdok.nl | `hwh/luchtfotorgb/wms/v1_0` · `Actueel_orthoHR` (also `2021…2026_orthoHR`, `Actueel_ortho25`, `2016…2025_ortho25`, `2026_quickortho25`; the same layers as WMTS) | spring aerial photo; `photo_year()` finds the flight year by comparing with the year layers (2026 for both samples) | 8 cm (HR) / 25 cm; JPEG only, max 2,500 px a request; capabilities: no fees, no constraints. CC BY 4.0 by the regions doc, not re-read here (www.pdok.nl is not open) |
| service.pdok.nl | `rws/ahn/wcs/v1_0` · `dtm_05m`, `dsm_05m` (WMS with the same layers; `scalesize` gives coarser grids) | terrain and surface height against NAP; no value under water and buildings (`fill_gaps`); building height = DSM − DTM (`height_from`) | 0.5 m · CC0 |
| service.pdok.nl | `kadaster/ruimtelijke-plannen/wms/v1_0` · enkelbestemming, dubbelbestemming, bouwvlak, maatvoering, bestemmingsplangebied (GetFeatureInfo answers with the polygons) | zoning, double zonings, building envelope, maximum building and eaves height, plan name, date and status | plan polygons · CC0 |
| service.pdok.nl | `rws/overstromingen-risicogebied/wms/v1_0` · NZ.RiskZone | EU flood-risk area (ROR) and its type | national outline · CC0 |
| service.pdok.nl | `bzk/bro-bodemkaart/wms/v1_0` · soilarea | soil map unit | 1:50,000 · CC0 |
| api.pdok.nl | `kadaster/brk-kadastrale-kaart/ogc/v1` · perceel (filters `akr_kadastrale_gemeente_code_waarde`, `kadastrale_gemeente_waarde`, `sectie`, `perceelnummer`, or bbox) | parcel polygon, kadastrale gemeente, sectie, nummer, registered size (kadastrale grootte) | cadastral map · CC0 [M: licence read from the regions doc] |
| api.pdok.nl | `kadaster/bag/ogc/v2` · pand, verblijfsobject, adres | footprint, bouwjaar, status, use, floor area, address | surveyed |
| api.pdok.nl | `lv/bgt/ogc/v1` · waterdeel, wegdeel, ondersteunendwegdeel, ondersteunendwaterdeel | ditches on the boundary; road and verge surfaces (so the road's own parcel does not block the frontage) | surveyed, dm |
| api.pdok.nl | `rws/nationaal-wegenbestand-wegen/ogc/v1` · wegvakken | road centrelines with street name and kind | CC0 |
| api.pdok.nl | `brt/top10nl/ogc/v1` · waterdeel_vlak, waterdeel_lijn | named water (the Lek) | 1:10,000 |
| api.pdok.nl | `kadaster/brk-bestuurlijke-gebieden/ogc/v1` · gemeentegebied | municipality and province | – |
| api.pdok.nl | `hwh/waterschappen-keringen-imwa`, `-zoneringen-imwa`, `-waterbeheergebieden-imwa` (`ogc/v1`) · waterkering, beschermingszone, waterstaatswerkwaterkering, peilgebied | nearest dike with its category, the dike's protection zone on the lot, water board and water-level area | CC BY-SA 4.0 |
| api.pdok.nl | `rvo/natura2000/ogc/v1`, `rce/beschermde-gebieden-cultuurhistorie/ogc/v1`, `kadaster/brk-publiekrechtelijke-beperkingen-wkpb/ogc/v1` | Natura 2000 (on the lot and the nearest), rijksmonument / protected townscape / UNESCO, registered public-law restrictions | public domain / CC BY 4.0 |
| api.pdok.nl | `rvo/gewaspercelen/ogc/v1` · brpgewas; `rvo/indicatieve-aandachtsgebieden-funderingsproblematiek/ogc/v1` | registered crop of the last year; foundation-risk indication per postcode area (homes) | CC BY 4.0 |

Also on PDOK and not used yet: the locatieserver (`api.pdok.nl/bzk/locatieserver/search/v3_1`, address to
coordinates), 3D Basisvoorziening (download links only, on `download.pdok.nl`), CBS wijken en buurten, nationale
parken, wetlands. `api.pdok.nl/index.json` lists every API.

### Not on PDOK, and how the sheet says it

| Fact | Where it is | Sheet / film wording |
|---|---|---|
| Flood depth and chance per scenario | LIWO (basisinformatie-overstromingen.nl), risicokaart.nl, klimaateffectatlas.nl: hosts not open here | "Flood depths and chances per scenario: LIWO …, not a PDOK service. This is not a flood-risk rating." The dike and ROR facts are never called a rating and never say safe |
| Rules changed since 1 Jan 2024 (omgevingsplan) | Omgevingsloket / DSO (omgevingswet.overheid.nl, ruimte.omgevingswet.overheid.nl; needs a key) | "later changes are only in the Omgevingsloket …, not on PDOK" |
| Title, mortgages, easements, purchase price | Kadaster (paid extract) | "To request: … Kadaster (paid extract) or notary" |
| WOZ value | wozwaardeloket.nl | sheet of a home: "property-tax value (WOZ): wozwaardeloket.nl or the owner"; never in a film |
| Energielabel | ep-online.nl | "energy label (energielabel): ep-online.nl or the seller" |
| Soil contamination | bodemloket.nl | "Soil contamination reports: bodemloket.nl, not on PDOK" |
| Natuurnetwerk Nederland | the provinces | "National nature network (Natuurnetwerk Nederland): ask the province, not on PDOK" |
| Building models (roof shapes) | 3DBAG (data.3dbag.nl, api.3dbag.nl) | not needed for the height: AHN DSM − DTM gives it |
| Schools, shops, stations | not in these services | not on the sheet |

### The two kept samples

| Slug | What | Still |
|---|---|---|
| `nl_beemster_polder` | BSR00 I 258, Purmerend (Noord-Holland): 4.25 ha of arable land in the Beemster polder, 4.0 m below sea level (−4.1 to −3.8 m NAP), 830 m of boundary along ditches, 235 m on a tree-lined road, Agrarisch, UNESCO World Heritage (Droogmakerij De Beemster), crop 2025 garlic, no building | `hero_photo.py nl_beemster_polder <out> --r 8.5 --pitch 50 --az 215 --fill 0.06 --haze-top 0.10` |
| `nl_home_vijfheerenlanden` | a detached house of 1975 on 2,253 m² at the foot of the Lek dike in Vijfheerenlanden (Utrecht): 182 m² floor area, about 8 m high, whole lot in beschermingszone A of a primary dike, 77% Wonen + 22% Tuin, building height up to 10 m, Natura 2000 at 255 m, no public road on its boundary in the NWB (the film says: check the right of way). Public sample: the aanduiding, the address and the village are only in its private `facts.json` and sheet (marked PRIVATE) | `hero_photo.py nl_home_vijfheerenlanden <out> --r 16 --pitch 64 --az 170 --fill 0.05 --line 1.2` |

Privacy of a published home (`nl_pdok.sample_leaks`): only the municipality. No river, protected area or monument by name, no street, house number, postcode,
village (woonplaats or kadastrale gemeente), kadastrale aanduiding, WOZ or price in any text of the film.

Limits: the photo and AHN stop at the national border (a parcel within ~7 km of Belgium or Germany gets an empty far
ground); spring photos mean bare trees and long shadows; the zoning is read at 9-16 points (the polygons come with the
answers, so shares are exact, but a zone that no point hits is missed); the elevation is the 2nd to 98th percentile of
the measured ground on the lot.
