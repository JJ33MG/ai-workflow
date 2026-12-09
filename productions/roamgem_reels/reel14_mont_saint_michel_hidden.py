"""RoamGem reel 14 (9 Dec): famous or hidden? (the format of reel06, which leads the channel: "Famous or hidden?" 280 views
in its first day on YouTube, more than any other RoamGem video). A real RoamGem trip planned on 9 Dec, Brussels to
Saint-Malo by car in 4 days (trip cmxflbe4g00ci1405207ds79e): stops Brussels, Lille, Rouen, Mont Saint-Michel
("UNESCO World Heritage tidal island with a stunning medieval abbey"), Saint-Malo. Gems as the app shows them:
Pointe du Grouin du Sud, Vains (day 3, 4.9, 217 Google reviews, photo Google Maps), 5.2 km from Mont Saint-Michel by
the coordinates RoamGem gives; Pointe du Grouin, Cancale (day 4, 4.9, 1,256 reviews, photo Wikimedia Commons).
The checks from the app's own landing page (en.json check1-3): on Google Maps, rated by travellers, within about 20 km
of the route. Footage: Pixabay. Labelled only where the tags name the place: Brussels 172458, Mont Saint-Michel 255420
and 259879. Unlabelled: country road 390045, Brittany coast 288507 (tags: brittany, france)."""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from PIL import Image
from reelkit import encode_narrated, narrate_lines, render_frames, still

C = "/tmp/claude-0/reel/clips"
G = "/tmp/claude-0/reel/gems15"
WORK = "/tmp/claude-0/reel/work_reel14"
STOPS = [("Brussels", 50.850, 4.352, "up"), ("Lille", 50.629, 3.057, "down"), ("Rouen", 49.443, 1.100, "up"),
         ("Mont-St-Michel", 48.636, -1.512, "down"), ("Saint-Malo", 48.649, -2.026, "up")]

LINES = [
    ("h", "Mont-Saint-Michel. Or a spot five kilometres away, with only two hundred reviews?"),
    ("m", "A real RoamGem trip: Brussels to Saint-Malo, in four days."),
    ("b", "Day one, Brussels."),
    ("f1", "On day three, everybody comes for this: the abbey on its tidal island."),
    ("h1", "But five kilometres away, RoamGem found Pointe du Grouin du Sud. Four point nine stars, from only two hundred and seventeen Google reviews."),
    ("f2", "Then most people drive straight on, to Saint-Malo."),
    ("h2", "But on day four, near Cancale, there's Pointe du Grouin. Four point nine stars again."),
    ("x", "Every gem passes three checks: it's a real place on Google Maps, travellers rated it, and it's within about twenty kilometres of your road."),
    ("e", "RoamGem. Coming soon."),
]

def shots(d):
    pad = 0.45
    return [
        (d["h"] + pad + 0.6, "title", {"photo": still(f"{C}/255420.mp4", 6), "top": "FAMOUS", "bottom": "OR HIDDEN?"}),
        (d["m"] + pad, "map", {"places": STOPS, "upto": 4, "title": "4 DAYS", "final": True, "by": "car"}),
        (d["b"] + pad + 0.4, "clip", {"src": f"{C}/172458.mp4", "start": 8, "x": 0.45, "label": "Day 1 | Brussels"}),
        (d["f1"] + pad, "clip", {"src": f"{C}/255420.mp4", "start": 3, "x": 0.48, "label": "Day 3 | Mont-Saint-Michel"}),
        (d["h1"] + pad + 0.6, "gem", {"photo": Image.open(f"{G}/g2.jpg").convert("RGB"), "name": "Pointe du Grouin du Sud", "rating": "★ 4.9 · 217 Google reviews", "credit": "Photo: Google Maps", "n": 1, "heading": "HIDDEN · 5 KM AWAY"}),
        (d["f2"] + pad, "clip", {"src": f"{C}/390045.mp4", "start": 1}),
        (d["h2"] + pad + 0.6, "gem", {"photo": Image.open(f"{G}/g3.jpg").convert("RGB"), "name": "Pointe du Grouin, Cancale", "rating": "★ 4.9 · 1,256 Google reviews", "credit": "Photo: Wikimedia Commons", "n": 2, "heading": "HIDDEN · DAY 4"}),
        (d["x"] + pad, "clips", {"list": [(f"{C}/288507.mp4", 2), (f"{C}/259879.mp4", 4)]}),
        (d["e"] + pad + 1.2, "end", {}),
    ]

if __name__ == "__main__":
    dur = narrate_lines(LINES, WORK)
    plan = shots(dur)
    frames, total = render_frames(plan, WORK)
    t, voice = 0.0, []
    for (k, _), (secs, _, _) in zip(LINES, plan):
        voice.append((f"{WORK}/{k}.mp3", t + 0.25)); t += secs
    dst = "/home/user/roamgem-social/roamgem_reel14_mont_saint_michel_hidden.mp4"
    encode_narrated(frames, total, voice, dst)
    print(f"{total:.1f} s -> {dst}")
