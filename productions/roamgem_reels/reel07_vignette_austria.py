"""RoamGem reel 7 (5 Dec): one question, one answer (about 20 s). "Do I need a vignette in Austria?"
The answer comes from RoamGem's own cost tables (roadgem backend/src/costs/tables.ts): Austrian 10-day vignette €12.80;
"Austria: vehicles over 3.5 t pay by kilometre with a GO-Box instead of the vignette." The app adds it to a trip's costs
when the route crosses Austria (as on amsterdam-to-lake-garda). Footage: Pixabay, Hallstatt 181518 and Ladis, Tyrol 262519
(named in their tags), driving 387326."""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from reelkit import encode_narrated, narrate_lines, render_frames, still

C = "/tmp/claude-0/reel/clips"
WORK = "/tmp/claude-0/reel/work_reel07"

LINES = [
    ("q", "Do you need a vignette in Austria?"),
    ("a1", "Yes, for the motorways. The shortest one, ten days, costs about thirteen euros."),
    ("a2", "In a campervan over three and a half tonnes? Then you pay per kilometre, with a GO-Box."),
    ("a3", "RoamGem adds it to your trip costs, automatically."),
    ("e", "RoamGem. Coming soon."),
]

def shots(d):
    pad = 0.45
    return [
        (d["q"] + pad + 0.8, "title", {"photo": still(f"{C}/181518.mp4", 3), "top": "VIGNETTE", "bottom": "IN AUSTRIA?"}),
        (d["a1"] + pad + 0.6, "receipt", {"title": "AUSTRIA", "rows": [("Car, 10 days", "€12.80"), ("Camper ≤ 3.5 t", "€12.80"), ("Over 3.5 t", "GO-Box")], "total": "€12.80", "note": "Price in RoamGem's cost table · check before you go"}),
        (d["a2"] + pad, "clip", {"src": f"{C}/262519.mp4", "start": 1, "label": "Over 3.5 t: GO-Box"}),
        (d["a3"] + pad, "clip", {"src": f"{C}/387326.mp4", "start": 3}),
        (d["e"] + pad + 1.2, "end", {}),
    ]

if __name__ == "__main__":
    dur = narrate_lines(LINES, WORK)
    plan = shots(dur)
    frames, total = render_frames(plan, WORK)
    t, voice = 0.0, []
    for (k, _), (secs, _, _) in zip(LINES, plan):
        voice.append((f"{WORK}/{k}.mp3", t + 0.25)); t += secs
    dst = "/home/user/roamgem-social/roamgem_reel07_vignette_austria.mp4"
    encode_narrated(frames, total, voice, dst)
    print(f"{total:.1f} s -> {dst}")
