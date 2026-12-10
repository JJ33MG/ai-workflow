"""RoamGem reel 17 (10 Dec): one question, one answer. "Do you pay tolls in Italy?" (the short yes/no format; the
vignette questions of 9 Dec reached 188 and 203 views on YouTube within hours). Opening test (10 Dec): this reel opens
on the red title card; reel 16 opens on a moving shot with the question over it.

A real RoamGem trip planned on 10 Dec: Verona to Florence by car in 4 days (10-13 May 2027, hotels), trip
cmxh0sa6t00821j4zc9facq0r. Stops Verona, Bologna, Florence; nights Verona, Bologna, Florence (3 nights, 4 days).
Costs from the trip (prices of 2026-11-22): Verona-Bologna fuel €16.97 + tolls €8.70; Bologna-Florence fuel €14.74
+ tolls €7.56. Fuel €31.71, tolls €16.26, driving €47.97; 3 hotel nights at the app's average €110 = €330; whole trip
€377.97 (Jarne's rule: a trip price always includes the nights). Toll table: Italy €0.06 per km on average (class 1
car), campervans and caravans x1.5 (backend/src/costs/tables.ts). The trip's cheaper route: tollFree, saves €17,
extraHours 1.6, extraKm -10 (en.json cheaper.skip "Skip the toll roads and save about {{amount}}"; switching in one
tap is a Plus feature, cheaper.plusNote). Driving costs on the toll-free road shown as €47.97 - €17 = about €31.
Warning the trip shows: "Italy: old town centres are ZTL zones; driving in brings a fine."
Gems as the app shows them: Castelvecchio Bridge (day 1, 4.8, 18,605 Google reviews, photo Wikimedia Commons),
Basilica di San Miniato (day 3, 4.8, 6,869 reviews, photo Google Maps).
Footage: Pixabay (Pixabay Content License). Labelled only where the tags name the place: Verona 141354 (tags Verona,
Adige, medieval brick bridge), Bologna 51131 (tags Bologna, portico), Florence 292819 and 29731 (tags Florence).
Unlabelled: motorway bridge 76473 (tags do not name a country), Tuscany cypress road 222682."""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from PIL import Image
from reelkit import encode_narrated, narrate_lines, render_frames, still

C = "/tmp/claude-0/reel/clips"
G = "/tmp/claude-0/reel/gems17"
WORK = "/tmp/claude-0/reel/work_reel17"
STOPS = [("Verona", 45.4384, 10.9916, "right"), ("Bologna", 44.4949, 11.3426, "right"), ("Florence", 43.7696, 11.2558, "left")]

LINES = [
    ("q", "Do you pay tolls in Italy?"),
    ("a", "Yes, on most motorways. A real RoamGem trip: Verona to Florence, in four days."),
    ("v", "Day one, Verona."),
    ("g1", "RoamGem's first gem: Castelvecchio Bridge. Four point eight stars, from more than eighteen thousand Google reviews."),
    ("b", "Day two, Bologna, under the porticoes."),
    ("r", "The tolls: about sixteen euros. With fuel and three hotel nights, the whole trip comes to about three hundred and seventy-eight euros."),
    ("c", "Rather skip the tolls? RoamGem also prices the road without them: about seventeen euros less, for about an hour and a half more driving."),
    ("z", "Day three, Florence. One warning the app gives you: Italy's old town centres are ZTL zones. Drive in, and you get a fine."),
    ("g2", "And up the hill, the gem: the Basilica di San Miniato."),
    ("e", "RoamGem. Coming soon."),
]

def shots(d):
    pad = 0.45
    return [
        (d["q"] + pad + 0.8, "title", {"photo": still(f"{C}/292819.mp4", 4), "top": "TOLLS IN", "bottom": "ITALY?"}),
        (d["a"] + pad, "map", {"places": STOPS, "upto": 2, "title": "4 DAYS", "final": True, "by": "car"}),
        (d["v"] + pad + 0.4, "clip", {"src": f"{C}/141354.mp4", "start": 3, "x": 0.5, "label": "Day 1 | Verona"}),
        (d["g1"] + pad + 0.5, "gem", {"photo": Image.open(f"{G}/g1.jpg").convert("RGB"), "name": "Castelvecchio Bridge", "rating": "★ 4.8 · 18,605 Google reviews", "credit": "Photo: Wikimedia Commons", "n": 1, "heading": "GEM · DAY 1"}),
        (d["b"] + pad, "clip", {"src": f"{C}/51131.mp4", "start": 3, "x": 0.35, "label": "Day 2 | Bologna"}),
        (d["r"] + pad + 0.6, "receipt", {"title": "VERONA TO FLORENCE", "rows": [("Fuel", "€31.71"), ("Tolls", "€16.26"), ("3 hotel nights", "€330")], "total": "€377.97", "note": "Estimates · hotel €110 a night, the app's average"}),
        (d["c"] + pad + 0.4, "vehicles", {"title": "TOLLS OR NOT?", "rows": [("Fastest route", 47.97), ("Toll-free route", 30.97)], "note": "Fuel + tolls · toll-free is about 1 h 36 min longer"}),
        (d["z"] + pad, "clips", {"list": [(f"{C}/292819.mp4", 2), (f"{C}/29731.mp4", 4)], "label": "Day 3 | Florence"}),
        (d["g2"] + pad + 0.5, "gem", {"photo": Image.open(f"{G}/g3.jpg").convert("RGB"), "name": "Basilica di San Miniato", "rating": "★ 4.8 · 6,869 Google reviews", "credit": "Photo: Google Maps", "n": 2, "heading": "GEM · DAY 3"}),
        (d["e"] + pad + 1.2, "end", {}),
    ]

if __name__ == "__main__":
    dur = narrate_lines(LINES, WORK)
    plan = shots(dur)
    frames, total = render_frames(plan, WORK)
    t, voice = 0.0, []
    for (k, _), (secs, _, _) in zip(LINES, plan):
        voice.append((f"{WORK}/{k}.mp3", t + 0.25)); t += secs
    dst = "/home/user/roamgem-social/roamgem_reel17_tolls_italy.mp4"
    encode_narrated(frames, total, voice, dst)
    print(f"{total:.1f} s -> {dst}")
