"""RoamGem reel 12 (8 Dec): the ready-made trip "Norway's fjords by campervan: Bergen to Ålesund", with a question as the hook
(the cost question did best on Instagram: Garda 114 views). Facts from RoamGem itself:
https://roamgem.com/api/road-trips/norway-fjords-campervan (7 days, 7 stops, 700 km, legs at most 205 km, fuel €129.35,
7 nights at a campsite at the app's average of €35 = €245, whole trip €374.35; Norway's tolls and fjord ferries shown as
"not included" since 8 Dec). Gems from a real RoamGem trip planned on 8 Dec, Bergen to Ålesund by campervan (trip
cmxe5u90k004n14051cf62yvl): Huldefossen waterfall lower viewpoint (4.8, 38 reviews), Ljøen viewpoint (4.8, 590),
Egilbu (5.0, 41); photos from Google Maps as the app shows them.
Footage: Pixabay (Pixabay Content License). Labelled only where the tags name the place: Bergen 89372. Unlabelled: fjord
112237 (tags: Norway), waterfall 304761 (tags: Bergen, Norway)."""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from PIL import Image
from reelkit import encode_narrated, narrate_lines, render_frames, still

C = "/tmp/claude-0/reel/clips"
G = "/tmp/claude-0/reel/gems_no"
WORK = "/tmp/claude-0/reel/work_reel12"
NOTE = "Estimates · campsite €35 a night"
STOPS = [("Bergen", 60.391, 5.322, "left"), ("Voss", 60.628, 6.416, "right"), ("Flåm", 60.862, 7.114, "right"),
         ("Borgund", 61.047, 7.812, "right"), ("Lom", 61.838, 8.568, "right"), ("Geiranger", 62.101, 7.206, "left"),
         ("Ålesund", 62.472, 6.150, "left")]

LINES = [
    ("l1", "A week of Norway's fjords, by campervan. What does it really cost?"),
    ("l2", "Bergen to Ålesund. Seven hundred kilometres, never more than about two hundred a day."),
    ("l3", "Day one, Bergen."),
    ("l4", "Then fjords, waterfalls and mountain roads, all the way north."),
    ("g1", "Plan it in RoamGem, and it finds the quiet spots too. A waterfall near Førde: four point eight stars, only thirty-eight reviews."),
    ("g2", "A viewpoint over the Geiranger fjord."),
    ("g3", "And Egilbu, a hike above the Norangsfjord. Five stars."),
    ("c1", "Fuel for the campervan: about a hundred and thirty euros. Seven nights at a campsite: two hundred and forty-five."),
    ("c2", "About three hundred and seventy-five euros. Plus Norway's road tolls and fjord ferries: RoamGem tells you they're not included."),
    ("e1", "RoamGem. Coming soon."),
]

def gem(i): return Image.open(f"{G}/g{i}.jpg").convert("RGB")

def shots(d):
    pad = 0.45
    return [
        (d["l1"] + pad + 0.6, "title", {"photo": gem(3), "top": "NORWAY", "bottom": "7 DAYS"}),
        (d["l2"] + pad, "map", {"places": STOPS, "upto": 6, "title": "700 KM", "final": True, "by": "campervan"}),
        (d["l3"] + pad, "clip", {"src": f"{C}/89372.mp4", "start": 4, "label": "Day 1 | Bergen"}),
        (d["l4"] + pad, "clips", {"list": [(f"{C}/112237.mp4", 2), (f"{C}/304761.mp4", 2)]}),
        (d["g1"] + pad + 0.6, "gem", {"photo": gem(1), "name": "Huldefossen waterfall", "rating": "★ 4.8 · 38 Google reviews", "credit": "Photo: Google Maps", "n": 1}),
        (d["g2"] + pad + 0.6, "gem", {"photo": gem(3), "name": "Ljøen viewpoint, Geiranger fjord", "rating": "★ 4.8 · 590 Google reviews", "credit": "Photo: Google Maps", "n": 2}),
        (d["g3"] + pad + 0.6, "gem", {"photo": gem(4), "name": "Egilbu, above the Norangsfjord", "rating": "★ 5.0 · 41 Google reviews", "credit": "Photo: Google Maps", "n": 3}),
        (d["c1"] + pad + 0.6, "receipt", {"title": "7 DAYS BY CAMPERVAN", "rows": [("Fuel", "€129"), ("7 nights campsite", "€245"), ("Tolls & ferries", "not incl.")], "total": "€374", "note": NOTE}),
        (d["c2"] + pad, "clip", {"src": f"{C}/112237.mp4", "start": 10}),
        (d["e1"] + pad + 1.2, "end", {}),
    ]

if __name__ == "__main__":
    dur = narrate_lines(LINES, WORK)
    plan = shots(dur)
    frames, total = render_frames(plan, WORK)
    t, voice = 0.0, []
    for (k, _), (secs, _, _) in zip(LINES, plan):
        voice.append((f"{WORK}/{k}.mp3", t + 0.25)); t += secs
    dst = "/home/user/roamgem-social/roamgem_reel12_norway_fjords.mp4"
    encode_narrated(frames, total, voice, dst)
    print(f"{total:.1f} s -> {dst}")
