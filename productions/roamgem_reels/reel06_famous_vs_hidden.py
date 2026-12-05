"""RoamGem reel 6 (5 Dec): famous or hidden? Two pairs from one real RoamGem trip, Amsterdam to Riva del Garda in 4 days
(trip cmxan093v0002pnyc646lv8qp). The famous side is the trip's own highlight ("Cologne Cathedral: one of Europe's greatest
Gothic landmarks"); the hidden side is a gem RoamGem found on that trip, with its Google rating and review count and its
Wikimedia Commons photo, as the app shows it: Flora und Botanischer Garten Köln (4.7, 9,851 reviews), Historische Altstadt
Staufen im Breisgau (4.8, 394 reviews). Footage: Pixabay: Cologne 15413 (named in its tags), driving 386843, 57993."""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from PIL import Image
from reelkit import encode_narrated, narrate_lines, render_frames, still

C = "/tmp/claude-0/reel/clips"
G = "/tmp/claude-0/reel/gems"
WORK = "/tmp/claude-0/reel/work_reel06"

LINES = [
    ("t1", "Famous, or hidden?"),
    ("f1", "In Cologne, everybody goes to the cathedral. And they're right: it's one of Europe's greatest Gothic landmarks."),
    ("h1", "But on the same day, RoamGem found this. The botanical garden, in the north of the city. Four point seven stars, from almost ten thousand Google reviews."),
    ("f2", "Then most people drive straight on, towards the Alps."),
    ("h2", "But just off the road, in the Black Forest, there's Staufen. A tiny old town. Only three hundred and ninety-four reviews, and four point eight stars."),
    ("e1", "RoamGem finds the hidden ones on your route. And it checks every one: a real place, on Google Maps."),
    ("e2", "RoamGem. Coming soon."),
]

def shots(d):
    pad = 0.45
    return [
        (d["t1"] + pad + 0.8, "title", {"photo": still(f"{C}/15413.mp4", 14), "top": "FAMOUS", "bottom": "OR HIDDEN?"}),
        (d["f1"] + pad, "clip", {"src": f"{C}/15413.mp4", "start": 10, "x": 0.7, "label": "Famous"}),
        (d["h1"] + pad + 0.6, "gem", {"photo": Image.open(f"{G}/FloraundBotanischerG.jpg").convert("RGB"), "name": "Flora und Botanischer Garten Köln", "rating": "★ 4.7 · 9,851 Google reviews", "credit": "Photo: Wikimedia Commons", "n": 1}),
        (d["f2"] + pad, "clip", {"src": f"{C}/386843.mp4", "start": 0.5}),
        (d["h2"] + pad + 0.6, "gem", {"photo": Image.open(f"{G}/HistorischeAltstadtS.jpg").convert("RGB"), "name": "Historische Altstadt Staufen im Breisgau", "rating": "★ 4.8 · 394 Google reviews", "credit": "Photo: Wikimedia Commons", "n": 2}),
        (d["e1"] + pad, "clip", {"src": f"{C}/57993.mp4", "start": 1}),
        (d["e2"] + pad + 1.2, "end", {}),
    ]

if __name__ == "__main__":
    dur = narrate_lines(LINES, WORK)
    plan = shots(dur)
    frames, total = render_frames(plan, WORK)
    t, voice = 0.0, []
    for (k, _), (secs, _, _) in zip(LINES, plan):
        voice.append((f"{WORK}/{k}.mp3", t + 0.25)); t += secs
    dst = "/home/user/roamgem-social/roamgem_reel06_famous_vs_hidden.mp4"
    encode_narrated(frames, total, voice, dst)
    print(f"{total:.1f} s -> {dst}")
