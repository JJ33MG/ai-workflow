"""RoamGem reel 20 (12 Dec): famous or hidden? Dubrovnik (the format that leads the channel: "Famous or hidden?" 280
views, see LEARNINGS.md). Opening test day 3: this reel opens on its most striking moving shot (Dubrovnik's old port
from the air) with the question big over it; reel 21 opens on the red title card.

A real RoamGem trip planned on 12 Dec: Split to Dubrovnik by car in 3 days (14-16 Jun 2027, hotels), trip
cmxjvnr9k006noomxy6jwisqh. Stops Split, Makarska, Dubrovnik; nights Makarska and Dubrovnik (2 nights).
Costs from the trip (prices of 2026-11-22): day 1 fuel €8.39 + tolls €5.16, day 2 fuel €18.23 + tolls €11.22; no
vignettes. Fuel €26.62, Croatian tolls €16.38; 2 hotel nights at the app's average €110 = €220; whole trip €263.00
(the trip's totalCost 263; Jarne's rule: a trip price always includes the nights).
Gem as the app shows it: Lookout Elaphites (day 3, 4.9, 157 Google reviews, Žrnjak 12, Dubravica; photo from Google
Maps), 17.6 km in a straight line from the trip's Dubrovnik stop by the coordinates RoamGem gives.
Feature: navigation (TripResultsPage: "Start this day" opens the day's drive in Google Maps with the day's gems as
stops; "Waze" goes to tonight's town on driving days; every gem has "Open in Google Maps"; en.json pricing free5
"The route in Google Maps in one tap").
Footage: Pixabay (Pixabay Content License). Labelled only where the tags name the place: Split 178862 (tags Split),
Makarska 255617 (tags makarska, biokovo), Dubrovnik 94167, 12866, 133555, 304577 (tags Dubrovnik)."""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from PIL import Image
from reelkit import encode_narrated, narrate_lines, render_frames

C = "/tmp/claude-0/reel/clips"
G = "/tmp/claude-0/reel/gems20"
WORK = "/tmp/claude-0/reel/work_reel20"
STOPS = [("Split", 43.5081, 16.4402, "up"), ("Makarska", 43.2956, 17.0183, "right"), ("Dubrovnik", 42.6507, 18.0944, "down")]

LINES = [
    ("h", "Dubrovnik. Or a lookout eighteen kilometres away?"),
    ("m", "A real RoamGem trip: Split to Dubrovnik, in three days, along the coast."),
    ("s", "Day one, Split."),
    ("k", "Then down the coast to Makarska, under the mountains."),
    ("r", "Fuel, the Croatian tolls and two hotel nights: the whole trip comes to about two hundred and sixty-three euros."),
    ("f", "Day two: Dubrovnik. The walled old town everyone has seen in photos."),
    ("g", "But on day three, RoamGem found Lookout Elaphites. Four point nine stars, from only a hundred and fifty-seven Google reviews."),
    ("n", "And one tap on Start this day opens the drive in Google Maps, with the day's gems as stops."),
    ("x", "Famous or hidden? Which one would you pick?"),
    ("e", "RoamGem. Coming soon."),
]

def shots(d):
    pad = 0.45
    return [
        (d["h"] + pad + 0.9, "clip", {"src": f"{C}/94167.mp4", "start": 1, "x": 0.62, "hook": ["DUBROVNIK", "OR HIDDEN?"]}),
        (d["m"] + pad, "map", {"places": STOPS, "upto": 2, "title": "3 DAYS", "final": True, "by": "car"}),
        (d["s"] + pad + 1.2, "clip", {"src": f"{C}/178862.mp4", "start": 30, "x": 0.5, "label": "Day 1 | Split"}),
        (d["k"] + pad + 0.3, "clip", {"src": f"{C}/255617.mp4", "start": 4, "x": 0.5, "label": "Day 1 | Makarska"}),
        (d["r"] + pad + 0.6, "receipt", {"title": "SPLIT TO DUBROVNIK", "rows": [("Fuel", "€26.62"), ("Tolls Croatia", "€16.38"), ("2 hotel nights", "€220")], "total": "€263.00", "note": "Estimates · hotel €110 a night, the app's average"}),
        (d["f"] + pad, "clips", {"list": [(f"{C}/94167.mp4", 9), (f"{C}/12866.mp4", 1)], "label": "Day 2 | Dubrovnik"}),
        (d["g"] + pad + 0.6, "gem", {"photo": Image.open(f"{G}/g2.jpg").convert("RGB"), "name": "Lookout Elaphites", "rating": "★ 4.9 · 157 Google reviews", "credit": "Photo: Google Maps", "n": 1, "heading": "HIDDEN · 18 KM AWAY"}),
        (d["n"] + pad + 0.6, "list", {"title": "ONE TAP TO DRIVE", "rows": [("Start this day", "Google Maps, the day's gems as stops"), ("Waze", "Straight to tonight's town"), ("Open in Google Maps", "Every gem on its own")], "note": "The route in Google Maps,\nalso on the free plan"}),
        (d["x"] + pad, "clips", {"list": [(f"{C}/133555.mp4", 2), (f"{C}/304577.mp4", 10)]}),
        (d["e"] + pad + 1.2, "end", {}),
    ]

if __name__ == "__main__":
    dur = narrate_lines(LINES, WORK)
    plan = shots(dur)
    frames, total = render_frames(plan, WORK)
    t, voice = 0.0, []
    for (k, _), (secs, _, _) in zip(LINES, plan):
        voice.append((f"{WORK}/{k}.mp3", t + (0.1 if k == "h" else 0.25))); t += secs
    dst = "/home/user/roamgem-social/roamgem_reel20_dubrovnik_hidden.mp4"
    encode_narrated(frames, total, voice, dst)
    print(f"{total:.1f} s -> {dst}")
