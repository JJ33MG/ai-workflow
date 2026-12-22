# Terra Run: simulations on the real Earth (Black Box channel, new theme)

"Real Earth. Real rules. Press play." A real, seeded simulation on public-domain geodata; every number said or shown
comes from the run's event log (`out/<ep>/facts.json`). On screen the whole time: SIMULATION. Never presented as real
history or as a prediction. Research behind the theme: `docs/youtube-niches-dec-2026.md`.

## Files

| File | What |
|---|---|
| `geo.py` | Data sources (download once into `data/`, gitignored), equal-area projection, rasterising, hillshade |
| `vtp_read.py` | Reads the ETOPO1 10' grid from pyvista's `.vtp` without VTK |
| `world.py` | A region as grids: land, lakes, rivers (Natural Earth scalerank + names), elevation, slope, temperature, named regions; the shaded base map (`data/base_<region>.png`) |
| `sim.py` | The settlement engine (rules in its docstring), seeded, with event log, yearly stats and frames |
| `batch.py` | Many seeds of the same rules -> `out/batch_*.json` (for "in N of M runs" lines) |
| `analyze.py` | Compare simulated cities with real ones (Natural Earth populated places) |
| `render.py` | Painter: map + glowing people + towns + droughts + labels + side panel (year, people, chart, log) |
| `kit.py` | Kokoro voice, shot timeline, parallel render to mp4, sound mix (What If mix rules), captions, contact sheets |
| `ep01_north_america.py` | Pilot episode: sim, facts, voice, long, short, thumb, sheets |

## Data (all public domain, all reached through raw.githubusercontent.com)

- Elevation: NOAA ETOPO1 Ice Surface, 10 arc-minutes (pyvista vtk-data copy). NOAA's own servers were blocked here.
- Coasts, lakes, rivers, cities, named regions (Appalachians, Great Plains, deserts...): Natural Earth.
- Temperature: NCEP/NCAR reanalysis near-surface air temperature 2013-2014 (xarray tutorial copy), annual mean,
  corrected for height. Only covers 15-75 N, 160-30 W: other regions need another free source.
- Music: Mixkit (Mixkit Stock Music Free License), `assets.mixkit.co/music/<id>/<id>.mp3`; pilot uses 188 + 184.

## Pilot (ep01): how it was made

```
cd productions/earthsim
python3 ep01_north_america.py sim      # ~1 min; also runs the 40-seed batch if missing (~14 min, 4 cores)
python3 ep01_north_america.py facts    # numbers + real-city comparison + chance baseline
python3 ep01_north_america.py voice    # Kokoro bm_george, en-gb, speed 0.95 (needs /tmp/claude-0/tts venv + models)
python3 ep01_north_america.py long     # ~15 min render, 1920x1080, mixed to -14 LUFS / <= -1.5 dBTP, + .srt
python3 ep01_north_america.py short    # 1080x1920
python3 ep01_north_america.py thumb
python3 ep01_north_america.py sheets   # contact sheets: LOOK at them before anything goes out
python3 ep01_north_america.py frame long 123.4   # one frame, for checking a moment
```

## Making the next episode

1. Pick the question (doc's 10 titles; e.g. "they get boats" = ep01 with one rule changed, promised in ep01's outro).
2. New rules = a `Params` field or a small subclass of `Run` in the episode file; write the rule change into the
   rules shown on screen and the description. Never change a rule silently mid-run.
3. New region = an entry in `world.REGIONS` (centre, extent, cell size); the NCEP temperature only covers North
   America, so another region needs another free temperature source (or a documented proxy).
4. Run `batch.py` on the same rules (40+ seeds) before writing a single claim like "every time" or "in N of M runs".
5. Copy `ep01_north_america.py`, keep the structure: `facts` derives every number; `lines_*` only formats facts;
   5 hook candidates in `hooks.json`, strongest first (rule "Hook first"); the voice reads numbers as words from the
   same values the screen shows as digits.
6. Render, then look at the contact sheets yourself (unreadable labels, empty frames, numbers that disagree with the
   voice, camera pointing at nothing) and fix before handing over. Loudness is checked by `kit.mix_and_mux`.

## Honesty rules for this channel

- Every shown or spoken number comes from the run (`facts.json`), the batch, or a cited data source.
- Comparisons with the real world name their data (Natural Earth city points, `pop_max`) and their chance baseline.
- Say plainly what the model leaves out (boats, trade, technology, the real Indigenous history of the land).
