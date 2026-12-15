"""RoamGem reel 27 = "RoamGem 25" (15 Dec): one question, one answer. "Do you need a vignette to drive in Hungary?"
The yes/no vignette question is the best-performing RoamGem format (Norway 237 views, Switzerland 204, Austria 192);
Hungary is a new country (Austria, Switzerland and Norway were reels 7, 9 and 13; Italy's tolls reel 17; Crit'Air reel 11).
Opening test (15 Dec): this reel opens on THE MOST STRIKING MOVING SHOT with the question big over it (the Hungarian
Parliament on the Danube, a boat passing, Pixabay 122971, VIGNETTE IN / HUNGARY? from frame 0); the other reel today
(RoamGem 24) opens on the red card.

The rule and the amounts, only from RoamGem's own data:
- roadgem backend/src/costs/tables.ts (updated 2026-11-22): vignettes.HU = { label: 'Hungarian 10-day vignette', price: 16 };
  vignettes.AT = { label: 'Austrian 10-day vignette', price: 12.8 }; Hungary has no entry in tollPerKm (no per-km tolls
  counted) and no entry in warnings. en.json vignette.HU "Hungarian 10-day vignette".
- https://roamgem.com/api/road-costs/country/hungary (read 15 Dec): vignette €16 (Hungarian 10-day vignette),
  "tollPerKm": 0, "warning": false, prices from 22 November 2026.
- How the app shows it on a trip (the feature): backend/src/costs/costs.ts buys each country's vignette once per trip, on
  the leg where the route first enters that country; frontend/src/components/trip/DayCosts.tsx lists it as a row in that
  day's costs ("What one day costs: fuel or charging, tolls, vignettes, the night...").
Nothing else is said about Hungary's rules (no fines, no e-vignette name, no validity rules: the table has none).

Real RoamGem trip planned 15 Dec with POST roamgem.com/api/trips/generate: Vienna to Budapest by car in 3 days
(12-14 May 2027, hotels, 2 travellers), trip cmxo5z3gj00oo5aoc3o76614e. Stops Vienna, Győr, Budapest; 244 km.
Legs: Vienna-Győr 123 km (AT 5 km, HU 118 km): fuel €12.42, Austrian 10-day vignette €12.80, Hungarian 10-day vignette
€16, tolls €0, day total €41.22; Győr-Budapest 121 km (HU): fuel €12.19, total €12.19. Fuel €24.61, vignettes €28.80,
driving €53.41; 2 hotel nights at the app's average €110 = €220; whole trip €273.41 (the trip's totalCost 273).
Gem shown as the app shows it: Tata, Öreg-tó (day 2, ★ 4.9, 303 Google reviews, photo Google Maps). Not shown (to keep
the reel near 50 s): Islamic Centre of Vienna (day 1), Fisherman's Bastion (day 3, ★ 4.8, 121,267 reviews).
Footage: Pixabay (Pixabay Content License). Labelled only where the tags name the place: Budapest 122971, 10276 (Hungarian
Parliament, Budapest), 173836 (Danube, Budapest); Vienna 45157 (Schönbrunn, Vienna). No footage of Győr or Tata."""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from PIL import Image
from reelkit import encode_narrated, narrate_lines, render_frames

C = "/tmp/claude-0/reel/clips"
G = "/tmp/claude-0/reel/gems27"
WORK = "/tmp/claude-0/reel/work_reel27"
STOPS = [("Vienna", 48.2082, 16.3738, "up"), ("Győr", 47.6875, 17.6504, "up"), ("Budapest", 47.4979, 19.0402, "down")]
EST = "Estimates · RoamGem's cost table, prices of 22 Nov 2026"

LINES = [
    ("h", "Do you need a vignette to drive in Hungary?"),
    ("a2", "Yes. Ten days cost about sixteen euros. And no tolls per kilometre on top."),
    ("m2", "A real RoamGem trip: Vienna to Budapest, three days."),
    ("d1b", "Day one crosses the border."),
    ("f2", "RoamGem puts each vignette on the day you cross. So day one shows two: Austria's, and Hungary's."),
    ("g1b", "Day two, a gem: the old lake in Tata. Four point nine stars, from three hundred and three reviews."),
    ("d3b", "Day three: Budapest."),
    ("c2", "Fuel, two vignettes, two hotel nights: about two hundred and seventy-three euros."),
    ("e", "RoamGem. Coming soon."),
]

def shots(d):
    pad = 0.3
    return [
        (d["h"] + pad + 0.5, "clip", {"src": f"{C}/122971.mp4", "start": 0.5, "x": 0.5, "hook": ["VIGNETTE IN", "HUNGARY?"], "hook_y": 1330}),
        (d["a2"] + pad + 0.7, "receipt", {"title": "HUNGARY", "rows": [("10-day vignette", "€16"), ("Tolls per km", "none")], "total": "€16", "note": EST}),
        (d["m2"] + pad, "map", {"places": STOPS, "upto": 2, "title": "3 DAYS", "final": True, "by": "car"}),
        (d["d1b"] + pad + 0.4, "clip", {"src": f"{C}/45157.mp4", "start": 0.5, "x": 0.5, "label": "Day 1 | Vienna"}),
        (d["f2"] + pad + 0.7, "receipt", {"title": "DAY 1 COSTS", "rows": [("Fuel", "€12.42"), ("Austrian vignette", "€12.80"), ("Hungarian vignette", "€16.00")], "total": "€41.22", "note": "Each vignette once, on the day you enter · estimates"}),
        (d["g1b"] + pad + 0.5, "gem", {"photo": Image.open(f"{G}/g1.jpg").convert("RGB"), "name": "Tata, Öreg-tó", "rating": "★ 4.9 · 303 Google reviews", "credit": "Photo: Google Maps", "n": 1, "heading": "GEM · DAY 2"}),
        (d["d3b"] + pad + 1.0, "clips", {"list": [(f"{C}/10276.mp4", 20), (f"{C}/173836.mp4", 1)], "label": "Day 3 | Budapest"}),
        (d["c2"] + pad + 0.7, "receipt", {"title": "VIENNA TO BUDAPEST", "rows": [("Fuel", "€24.61"), ("2 vignettes", "€28.80"), ("2 hotel nights", "€220")], "total": "€273.41", "note": "Estimates · hotel €110 a night, the app's average"}),
        (d["e"] + pad + 1.1, "end", {}),
    ]

if __name__ == "__main__":
    dur = narrate_lines(LINES, WORK)
    plan = shots(dur)
    frames, total = render_frames(plan, WORK)
    t, voice = 0.0, []
    for (k, _), (secs, _, _) in zip(LINES, plan):
        voice.append((f"{WORK}/{k}.mp3", t + (0.1 if k == "h" else 0.25))); t += secs
    dst = "/home/user/roamgem-social/roamgem_reel27_vignette_hungary.mp4"
    encode_narrated(frames, total, voice, dst)  # runs productions/master.py: -14 LUFS, <= -1.5 dBTP
    print(f"{total:.1f} s -> {dst}")
