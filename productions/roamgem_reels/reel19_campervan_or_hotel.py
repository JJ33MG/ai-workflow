"""RoamGem reel 19 (11 Dec): one question, one answer. "Is a campervan cheaper than a hotel?" (a short yes/no question
everyone has an opinion on; the vignette questions reached 190 and 203 views on YouTube). Opening test day 2: this reel
opens on its most striking moving shot (a lavender field) with the question big over it; reel 18 opens on the red card.
Feature series: campervan (campsites every night, higher toll class) and the rental campervan choice (live since 10 Dec).

Driving costs: https://roamgem.com/api/road-costs/frankfurt-to-provence (Frankfurt to Avignon, 900 km, prices of
2026-11-22): car €148.34 (fuel €104.94, tolls €43.40), campervan €232.17 (diesel €167.07, tolls €65.10); no vignettes;
warnings Germany Umweltplakette, France Crit'Air. Campervans pay 1.5 times the car toll (backend/src/costs/tables.ts
tollFactor). Nights at the app's averages (tables.ts overnight: hotel 110, campsite 35), 3 nights: car + 3 hotel nights
€148.34 + €330 = €478.34; campervan + 3 campsite nights €232.17 + €105 = €337.17 (own campervan; a rental is priced
only on the rental site). Jarne's rule: a trip price always includes the nights.
A real RoamGem trip planned on 11 Dec: Frankfurt to Avignon by campervan in 4 days (5-8 Jul 2027, campsites), trip
cmxig8a710063a4ag4ohc4i3y: stops Frankfurt, Colmar, Lyon, Avignon; tip "Park campervan at Colmar's Camping de l'Ill,
10 min walk to centre." Gems as the app shows them: Vieille ville de Colmar (day 2, 4.8, 2,792 Google reviews),
Alpilles Natural Regional Park (day 4, 4.6, 8,726 reviews); photos from Google Maps.
Rental campervan (en.json rental.*, lib/rental.ts camperSizes): Camper van sleeps 2, Family camper van sleeps 4,
Motorhome sleeps 5 to 6; "Price on the rental site for your dates".
Footage: Pixabay (Pixabay Content License). Labelled only where the tags name the place: Colmar / Alsace 380391 (tags
colmar, alsace), Avignon 40550 (tags Rhône, Avignon). Unlabelled: lavender 80417, 80422; camper vans 7272, 199611;
Grignan castle 41345 (Provence, not a trip stop)."""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from PIL import Image
from reelkit import encode_narrated, narrate_lines, render_frames

C = "/tmp/claude-0/reel/clips"
G = "/tmp/claude-0/reel/gems19"
WORK = "/tmp/claude-0/reel/work_reel19"
STOPS = [("Frankfurt", 50.1109, 8.6821, "right"), ("Colmar", 48.0794, 7.3585, "left"), ("Lyon", 45.764, 4.8357, "left"), ("Avignon", 43.9493, 4.8055, "right")]

LINES = [
    ("h", "Is a campervan cheaper than a hotel?"),
    ("a", "On the road, no. Frankfurt to Avignon: about a hundred and forty-eight euros by car, two hundred and thirty-two by campervan."),
    ("n", "But add three nights. Car and hotels: about four hundred and seventy-eight. Campervan and campsites: about three hundred and thirty-seven."),
    ("m", "A real RoamGem trip by campervan, in four days, with a campsite every night."),
    ("c", "Day one, Alsace."),
    ("g1", "Then Colmar's old town. Four point eight stars on Google."),
    ("r", "No campervan of your own? RoamGem shows rental campervans for your dates. The price is on the rental site."),
    ("v", "Day three, Avignon, on the Rhône."),
    ("g2", "And on day four, the Alpilles. Four point six stars."),
    ("x", "So: campervan or hotel? Which would you pick?"),
    ("e", "RoamGem. Coming soon."),
]

def shots(d):
    pad = 0.45
    return [
        (d["h"] + pad + 0.9, "clip", {"src": f"{C}/80417.mp4", "start": 2, "x": 0.5, "hook": ["CAMPERVAN", "OR HOTEL?"], "hook_y": 1250}),
        (d["a"] + pad + 0.4, "vehicles", {"title": "ON THE ROAD", "rows": [("Car", 148.34), ("Campervan", 232.17)], "note": "Estimates · fuel + tolls · campervans pay a higher toll class"}),
        (d["n"] + pad + 0.6, "vehicles", {"title": "WITH 3 NIGHTS", "rows": [("Car + hotels", 478.34), ("Campervan + campsites", 337.17)], "note": "Estimates · nights at the app's averages · own campervan"}),
        (d["m"] + pad + 0.3, "map", {"places": STOPS, "upto": 3, "title": "4 DAYS", "final": True, "by": "campervan"}),
        (d["c"] + pad + 1.6, "clip", {"src": f"{C}/380391.mp4", "start": 1, "x": 0.5, "label": "Day 1 | Alsace"}),
        (d["g1"] + pad + 0.5, "gem", {"photo": Image.open(f"{G}/g1.jpg").convert("RGB"), "name": "Vieille ville de Colmar", "rating": "★ 4.8 · 2,792 Google reviews", "credit": "Photo: Google Maps", "n": 1, "heading": "GEM · DAY 2"}),
        (d["r"] + pad + 0.6, "list", {"title": "RENT A CAMPERVAN", "rows": [("Camper van", "Sleeps 2"), ("Family camper van", "Sleeps 4"), ("Motorhome", "Sleeps 5 to 6")], "note": "Price on the rental site for your dates"}),
        (d["v"] + pad + 0.4, "clip", {"src": f"{C}/40550.mp4", "start": 3, "x": 0.5, "label": "Day 3 | Avignon"}),
        (d["g2"] + pad + 0.5, "gem", {"photo": Image.open(f"{G}/g3.jpg").convert("RGB"), "name": "Alpilles Natural Regional Park", "rating": "★ 4.6 · 8,726 Google reviews", "credit": "Photo: Google Maps", "n": 2, "heading": "GEM · DAY 4"}),
        (d["x"] + pad, "clips", {"list": [(f"{C}/41345.mp4", 3), (f"{C}/80422.mp4", 3)]}),
        (d["e"] + pad + 1.2, "end", {}),
    ]

if __name__ == "__main__":
    dur = narrate_lines(LINES, WORK)
    plan = shots(dur)
    frames, total = render_frames(plan, WORK)
    t, voice = 0.0, []
    for (k, _), (secs, _, _) in zip(LINES, plan):
        voice.append((f"{WORK}/{k}.mp3", t + (0.1 if k == "h" else 0.25))); t += secs
    dst = "/home/user/roamgem-social/roamgem_reel19_campervan_or_hotel.mp4"
    encode_narrated(frames, total, voice, dst)
    print(f"{total:.1f} s -> {dst}")
