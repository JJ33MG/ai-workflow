"""RoamGem reel 18 (11 Dec): famous or hidden? Hallstatt (the format that leads the channel: "Famous or hidden?" 280
views, see LEARNINGS.md). Opening test day 2: this reel opens on the red title card (on day 1 the famous-or-hidden reel
opened on a moving shot), reel 19 on its moving shot with the question over it.

A real RoamGem trip planned on 11 Dec: Munich to Hallstatt by car in 3 days (8-10 Jun 2027, hotels), trip
cmxig7imo002sa4agvsmeqnlz. Stops Munich, Salzburg, Hallstatt; nights Salzburg and Hallstatt (2 nights).
Costs from the trip (prices of 2026-11-22): day 1 fuel €15.58 + Austrian 10-day vignette €12.80, day 2 fuel €7.69;
no tolls. Fuel €23.27; 2 hotel nights at the app's average €110 = €220; whole trip €256.07 (the trip's totalCost 256;
Jarne's rule: a trip price always includes the nights).
Gems as the app shows them: Vorderer Gosausee (day 2, 4.9, 2,220 Google reviews, photo from Google Maps), 11.3 km in a
straight line from the trip's Hallstatt stop by the coordinates RoamGem gives.
Feature: walks near each overnight stop (en.json trip.walks "Walks and hikes near {{town}}", on every day's page under
the sleeping town; it opens hiking trails near that town on Google Maps).
Footage: Pixabay (Pixabay Content License). Labelled only where the tags name the place: Hallstatt 181377, 181518,
294129, 181376 (tags Hallstatt), Salzburg 132540 (tags Salzburg, Hohensalzburg). Unlabelled: Salzkammergut lake 21071."""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from PIL import Image
from reelkit import encode_narrated, narrate_lines, render_frames, still

C = "/tmp/claude-0/reel/clips"
G = "/tmp/claude-0/reel/gems18"
WORK = "/tmp/claude-0/reel/work_reel18"
STOPS = [("Munich", 48.1351, 11.582, "up"), ("Salzburg", 47.8095, 13.055, "up"), ("Hallstatt", 47.5622, 13.6493, "down")]

LINES = [
    ("h", "Hallstatt. Or a lake just eleven kilometres away?"),
    ("m", "A real RoamGem trip: Munich to Hallstatt, in three days."),
    ("s", "Day one, Salzburg, under the fortress."),
    ("r", "Fuel, the Austrian vignette and two hotel nights: the whole trip comes to about two hundred and fifty-six euros."),
    ("f", "Day two: Hallstatt. The village everyone has seen on a postcard."),
    ("g", "But on the same day, RoamGem found the Vorderer Gosausee. Four point nine stars, from more than two thousand Google reviews."),
    ("w", "And for every town you sleep in, RoamGem shows you the walks and hikes nearby."),
    ("x", "Famous or hidden? Which one would you pick?"),
    ("e", "RoamGem. Coming soon."),
]

def shots(d):
    pad = 0.45
    return [
        (d["h"] + pad + 0.6, "title", {"photo": still(f"{C}/181377.mp4", 6), "top": "HALLSTATT", "bottom": "OR HIDDEN?"}),
        (d["m"] + pad, "map", {"places": STOPS, "upto": 2, "title": "3 DAYS", "final": True, "by": "car"}),
        (d["s"] + pad + 0.4, "clip", {"src": f"{C}/132540.mp4", "start": 1, "x": 0.55, "label": "Day 1 | Salzburg"}),
        (d["r"] + pad + 0.6, "receipt", {"title": "MUNICH TO HALLSTATT", "rows": [("Fuel", "€23.27"), ("Vignette Austria", "€12.80"), ("2 hotel nights", "€220")], "total": "€256.07", "note": "Estimates · hotel €110 a night, the app's average"}),
        (d["f"] + pad, "clips", {"list": [(f"{C}/294129.mp4", 2), (f"{C}/181518.mp4", 4)], "label": "Day 2 | Hallstatt"}),
        (d["g"] + pad + 0.6, "gem", {"photo": Image.open(f"{G}/g1.jpg").convert("RGB"), "name": "Vorderer Gosausee", "rating": "★ 4.9 · 2,220 Google reviews", "credit": "Photo: Google Maps", "n": 1, "heading": "HIDDEN · 11 KM AWAY"}),
        (d["w"] + pad + 0.6, "list", {"title": "WALKS EVERY NIGHT", "rows": [("Day 1 · sleep in Salzburg", "Walks and hikes near Salzburg"), ("Day 2 · sleep in Hallstatt", "Walks and hikes near Hallstatt")], "note": "Opens the trails near your bed\non Google Maps"}),
        (d["x"] + pad, "clips", {"list": [(f"{C}/181377.mp4", 8), (f"{C}/21071.mp4", 6)]}),
        (d["e"] + pad + 1.2, "end", {}),
    ]

if __name__ == "__main__":
    dur = narrate_lines(LINES, WORK)
    plan = shots(dur)
    frames, total = render_frames(plan, WORK)
    t, voice = 0.0, []
    for (k, _), (secs, _, _) in zip(LINES, plan):
        voice.append((f"{WORK}/{k}.mp3", t + (0.1 if k == "h" else 0.25))); t += secs
    dst = "/home/user/roamgem-social/roamgem_reel18_hallstatt_hidden.mp4"
    encode_narrated(frames, total, voice, dst)
    print(f"{total:.1f} s -> {dst}")
