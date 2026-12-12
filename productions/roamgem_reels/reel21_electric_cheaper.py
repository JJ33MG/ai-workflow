"""RoamGem reel 21 (12 Dec): one question, one answer. "Is an electric car cheaper on a road trip?" (a short yes/no
question everyone has an opinion on). Opening test day 3: this reel opens on the red title card (ELECTRIC / CHEAPER?);
reel 20 opens on its moving shot with the question over it.
Feature series: electric with charging stops (charging at public-charger prices per country in the day's costs; the
planner puts a charging stop on long days and overnight towns with charging).

Driving costs: https://roamgem.com/api/road-costs/cologne-to-prague (700 km, prices of 2026-11-22): petrol car €91.67
(fuel €79.17 + Czech 10-day vignette €12.50), electric €85.40 (charging €72.90 + Czech vignette €12.50); no tolls;
warning Germany Umweltplakette. Charging is counted at public-charger
prices per country (backend/src/costs/tables.ts, e.g. Germany €0.60 a kWh against petrol €1.78 a litre). With 2 nights at the app's hotel average (€110):
car €311.67, electric €305.40 (Jarne's rule: a trip price always includes the nights).
A real RoamGem trip planned on 12 Dec: Cologne to Prague by electric car in 3 days (17-19 May 2027, hotels, filter
"Electric car charging"), trip cmxjvo6ml0092oomx4nw2duoc: stops Cologne, Dresden, Prague; day 1 579 km (6.3 h).
Itinerary as the app wrote it: day 1 "with a charging stop in Erfurt" (Erfurt Park+Ride or IONITY A4 hub), Dresden
"Hotel Innside or Maritim Dresden offer EV charging"; day 2 "charge at OMV Autohof Pirna". Gem as the app shows it:
Barbarine (day 2, Königstein, 4.9, 875 Google reviews; photo from Google Maps).
Footage: Pixabay (Pixabay Content License). Labelled only where the tags name the place: Dresden 8060 (tags Dresden,
Elbe), Saxon Switzerland 240743 (tags Saxon Switzerland), Prague 158259, 170725 (tags Prague). Unlabelled: Prague
79551 (end), Saxon Switzerland fog 242215 (end)."""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from PIL import Image
from reelkit import encode_narrated, narrate_lines, render_frames, still

C = "/tmp/claude-0/reel/clips"
G = "/tmp/claude-0/reel/gems21"
WORK = "/tmp/claude-0/reel/work_reel21"
STOPS = [("Cologne", 50.9333, 6.95, "up"), ("Dresden", 51.0504, 13.7373, "up"), ("Prague", 50.0755, 14.4378, "down")]

LINES = [
    ("h", "Is an electric car cheaper on a road trip?"),
    ("a", "Only a little. Cologne to Prague: about ninety-two euros with petrol, eighty-five electric. Czech vignette included."),
    ("n", "Add two hotel nights, and it's about three hundred and twelve euros, against three hundred and five."),
    ("m", "A real RoamGem trip by electric car, in three days."),
    ("c", "Day one is five hundred and seventy-nine kilometres, so RoamGem plans a charging stop, in Erfurt."),
    ("d", "Day one ends in Dresden, on the Elbe."),
    ("s", "Day two, through Saxon Switzerland."),
    ("g", "Where RoamGem found the Barbarine. Four point nine stars on Google."),
    ("p", "And then, Prague."),
    ("x", "So: electric or petrol? Which would you drive?"),
    ("e", "RoamGem. Coming soon."),
]

def shots(d):
    pad = 0.45
    return [
        (d["h"] + pad + 0.6, "title", {"photo": still(f"{C}/158259.mp4", 3), "top": "ELECTRIC", "bottom": "CHEAPER?"}),
        (d["a"] + pad + 0.4, "vehicles", {"title": "ON THE ROAD", "rows": [("Petrol car", 91.67), ("Electric", 85.40)], "note": "Estimates · fuel or charging + Czech vignette €12.50"}),
        (d["n"] + pad + 0.6, "vehicles", {"title": "WITH 2 NIGHTS", "rows": [("Petrol car + hotels", 311.67), ("Electric + hotels", 305.40)], "note": "Estimates · hotel €110 a night, the app's average"}),
        (d["m"] + pad + 0.3, "map", {"places": STOPS, "upto": 2, "title": "3 DAYS", "final": True, "by": "electric car"}),
        (d["c"] + pad + 0.6, "list", {"title": "CHARGING STOPS", "rows": [("Day 1 · 579 km", "Charging stop in Erfurt"), ("Night in Dresden", "A hotel with EV charging"), ("Day 2", "Charge at Pirna, before the border")], "note": "Charging is in every day's costs,\nat public-charger prices"}),
        (d["d"] + pad + 0.4, "clip", {"src": f"{C}/8060.mp4", "start": 0.5, "x": 0.62, "label": "Day 1 | Dresden"}),
        (d["s"] + pad + 0.8, "clip", {"src": f"{C}/240743.mp4", "start": 2, "x": 0.4, "label": "Day 2 | Saxon Switzerland"}),
        (d["g"] + pad + 0.6, "gem", {"photo": Image.open(f"{G}/g1.jpg").convert("RGB"), "name": "Barbarine", "rating": "★ 4.9 · 875 Google reviews", "credit": "Photo: Google Maps", "n": 1, "heading": "GEM · DAY 2"}),
        (d["p"] + pad + 1.4, "clips", {"list": [(f"{C}/158259.mp4", 4), (f"{C}/170725.mp4", 8)], "label": "Day 2 | Prague"}),
        (d["x"] + pad, "clips", {"list": [(f"{C}/79551.mp4", 2), (f"{C}/242215.mp4", 5)]}),
        (d["e"] + pad + 1.2, "end", {}),
    ]

if __name__ == "__main__":
    dur = narrate_lines(LINES, WORK)
    plan = shots(dur)
    frames, total = render_frames(plan, WORK)
    t, voice = 0.0, []
    for (k, _), (secs, _, _) in zip(LINES, plan):
        voice.append((f"{WORK}/{k}.mp3", t + (0.1 if k == "h" else 0.25))); t += secs
    dst = "/home/user/roamgem-social/roamgem_reel21_electric_cheaper.mp4"
    encode_narrated(frames, total, voice, dst)
    print(f"{total:.1f} s -> {dst}")
