"""RoamGem reel 16 (10 Dec): famous or hidden? Lake Bled (the format that leads the channel, see LEARNINGS.md).
Opening test (10 Dec): this reel opens on its most striking moving shot (Lake Bled from the air) with the question big
over it; reel 17 opens on the red title card.

A real RoamGem trip planned on 10 Dec: Salzburg to Lake Bled by car in 3 days (14-16 Jun 2027, hotels), trip
cmxh0s1kx00451j4zfir21gau. Stops Salzburg, Villach, Lake Bled ("Stunning glacial lake with island church and clifftop
castle in the Julian Alps"). Gems as the app shows them: Slap Peričnik, Mojstrana (day 3, 4.9, 7,496 Google reviews,
photo from Google Maps), 18.7 km from the trip's Lake Bled stop by the coordinates RoamGem gives (straight line).
Costs from the trip (prices of 2026-11-22): day 1 Austrian 10-day vignette €12.80, day 2 Slovenian 7-day vignette
€16; no tolls. Feature: the trip passport (en.json road.howTo: "Check in when you are at the gem (within 300 m) to
collect it for your trip passport"; button "I'm here"; "Collected").
Footage: Pixabay (Pixabay Content License). Labelled only where the tags name the place: Lake Bled 306683, 306682,
123961 (tags bled / Lake Bled), Salzburg 132540 (tags Salzburg, Hohensalzburg). Unlabelled: Soča river, Triglav
national park 386375 (not Peričnik itself), Bled Castle paddleboard 123963."""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from PIL import Image
from reelkit import encode_narrated, narrate_lines, render_frames

C = "/tmp/claude-0/reel/clips"
G = "/tmp/claude-0/reel/gems16"
WORK = "/tmp/claude-0/reel/work_reel16"
STOPS = [("Salzburg", 47.8095, 13.055, "up"), ("Villach", 46.6111, 13.8558, "left"), ("Lake Bled", 46.3683, 14.1146, "down")]

LINES = [
    ("h", "Lake Bled. Or a waterfall less than twenty kilometres away?"),
    ("m", "A real RoamGem trip: Salzburg to Lake Bled, in three days."),
    ("s", "Day one, Salzburg."),
    ("v", "Then over the border. RoamGem adds the vignettes for you: about thirteen euros for Austria, sixteen for Slovenia."),
    ("f", "Day two: the lake everyone comes for, with its island church."),
    ("g", "But on day three, RoamGem found Slap Peričnik. Four point nine stars, from seven and a half thousand Google reviews."),
    ("p", "When you get there, tap I'm here. Within three hundred metres, the gem goes into your trip passport."),
    ("x", "Famous or hidden? Which one would you pick?"),
    ("e", "RoamGem. Coming soon."),
]

def shots(d):
    pad = 0.45
    gem = Image.open(f"{G}/g3.jpg").convert("RGB")
    return [
        (d["h"] + pad + 0.5, "clip", {"src": f"{C}/306683.mp4", "start": 4, "hook": ["LAKE BLED", "OR HIDDEN?"], "hook_y": 1250}),
        (d["m"] + pad, "map", {"places": STOPS, "upto": 2, "title": "3 DAYS", "final": True, "by": "car"}),
        (d["s"] + pad + 0.4, "clip", {"src": f"{C}/132540.mp4", "start": 1, "x": 0.55, "label": "Day 1 | Salzburg"}),
        (d["v"] + pad + 0.4, "receipt", {"title": "VIGNETTES", "rows": [("Austria, 10 days", "€12.80"), ("Slovenia, 7 days", "€16")], "total": "€28.80", "note": "Estimates · RoamGem's cost table, prices of 22 Nov 2026"}),
        (d["f"] + pad, "clip", {"src": f"{C}/123961.mp4", "start": 10, "label": "Day 2 | Lake Bled"}),
        (d["g"] + pad + 0.6, "gem", {"photo": gem, "name": "Slap Peričnik", "rating": "★ 4.9 · 7,496 Google reviews", "credit": "Photo: Google Maps", "n": 1, "heading": "HIDDEN · 19 KM AWAY"}),
        (d["p"] + pad + 0.4, "passport", {"photo": gem, "name": "Slap Peričnik", "line": "Day 3 · Mojstrana, Slovenia"}),
        (d["x"] + pad, "clips", {"list": [(f"{C}/306682.mp4", 14), (f"{C}/386375.mp4", 2)]}),
        (d["e"] + pad + 1.2, "end", {}),
    ]

if __name__ == "__main__":
    dur = narrate_lines(LINES, WORK)
    plan = shots(dur)
    frames, total = render_frames(plan, WORK)
    t, voice = 0.0, []
    for (k, _), (secs, _, _) in zip(LINES, plan):
        voice.append((f"{WORK}/{k}.mp3", t + (0.1 if k == "h" else 0.25))); t += secs
    dst = "/home/user/roamgem-social/roamgem_reel16_bled_hidden.mp4"
    encode_narrated(frames, total, voice, dst)
    print(f"{total:.1f} s -> {dst}")
