# Land flyover proof (drone-free parcel video)

A 40-second, Google-Earth-style 3D flyover of one real vacant parcel, made only from free public data.
Proof of concept for a possible service for US land investors. Details, sources and the verdict are in `notes.md`.

## Pipeline

1. **Data** (downloaded to a temp folder, deleted afterwards):
   - Parcel outline and attributes: TxGIO StratMap 2026 land parcels, Blanco County file geodatabase
     (`tnris-data-warehouse.s3.amazonaws.com/LCD/collection/stratmap-2026-land-parcels/items/fgdb/stratmap-2026-land-parcels_48031_fgdb.zip`).
   - Imagery: TxGIO StratMap 2021 12-inch (30 cm) orthoimagery, JPEG2000 tiles
     (`.../stratmap-2021-nccir-6in-12in-caparea-brazos-kerr/items/nccir/*.jp2`, tile index in `assets/index`).
   - Terrain: USGS 3DEP 1 m lidar DEM tile `USGS_1M_14_x55y334_TX_Hurricane_2018_D18_SUPPLEMENTAL_DRRA.tif` (inner 2 km) and
     the 1/3 arc-second DEM `USGS_13_n31w099.tif` read remotely as a COG (outer area), both from `prd-tnm.s3.amazonaws.com`.
   - Roads: USGS The National Map transportation, `StagedProducts/Tran/Shape/TRAN_Texas_State_Shape.zip` (access road
     name, driving distance by shortest path on the road graph).
2. **`prep.py`** (Python: rasterio, geopandas, scipy, Pillow): reprojects everything to UTM 14N around the parcel centroid,
   builds three imagery levels (12.8 km at 3.1 m/px, 3 km at 0.73 m/px, 1.24 km at 0.30 m/px, 4096 px each, gentle colour
   grade), a non-uniform height grid (2.5 m near the parcel, 8 m, then 25 m; 1 m lidar blended into the 10 m DEM over a
   250 m band, no seams) and `meta.json` (outline, acreage, elevation range, access road).
3. **`scene.html`** (three.js 0.170): terrain mesh with 1.3x vertical exaggeration, imagery levels blended in the shader,
   the parcel boundary computed per pixel as an exact signed distance (gold glow + light core of constant pixel width,
   drawn on along the perimeter, translucent fill), soft relief shading, aerial haze and sky. Camera path: monotone-cubic
   keyframes for distance and pitch, smoothly ramped orbit speed. Labels are HTML/CSS (Inter) over the canvas, with a
   separate layout for 9:16.
4. **`render.cjs`** (Node + Playwright Chromium, SwiftShader WebGL): serves the scene, steps time frame by frame (30 fps,
   fixed timestep, fully deterministic), screenshots each frame and pipes it to ffmpeg (libx264, CRF 17, yuv420p).
5. **Audio**: Mixkit track 184 (`assets.mixkit.co/music/184/184.mp3`), first 40 s, fades, two-pass loudnorm to
   -14 LUFS / -1.5 dBTP, muxed as AAC.

```
python3 prep.py /path/raw /path/build
node render.cjs 1920 1080 out16x9.mp4 /path/build /path/node_modules/three
node render.cjs 1080 1920 out9x16.mp4 /path/build /path/node_modules/three
node render.cjs 1920 1080 "stills:4,12,26@/some/dir"   # check frames
```
(`npm i three@0.170.0`; Playwright from the global install via `NODE_PATH=$(npm root -g)`.)

## Licences

- USGS 3DEP DEM and The National Map transportation: US public domain.
- TxGIO StratMap orthoimagery and land parcels: Texas Geographic Information Office, published free; the metadata states
  access and use constraints "NONE". Parcels are compiled from county appraisal-district data (here Blanco CAD).
- Mixkit music: Mixkit Free License (free for commercial use, no attribution required).
- three.js: MIT. Inter font: SIL Open Font License.
