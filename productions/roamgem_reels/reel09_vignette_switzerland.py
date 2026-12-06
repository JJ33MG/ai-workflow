"""RoamGem reel 9 (6 Dec): one question, one answer. "Do I need a vignette in Switzerland?" From RoamGem's own cost
tables (roadgem backend/src/costs/tables.ts): "Swiss yearly vignette" €43 (the only one: there is no short vignette);
"Switzerland: vehicles over 3.5 t pay a heavy-vehicle charge instead of the vignette." Footage: Pixabay, all tagged
Switzerland: Lake Lucerne 229465, Wengen 375846 (named in its tags), a lake road 183631."""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from reelkit import encode_narrated, narrate_lines, render_frames, still

C = "/tmp/claude-0/reel/clips"
WORK = "/tmp/claude-0/reel/work_reel09"

LINES = [
    ("q", "Do you need a vignette in Switzerland?"),
    ("a1", "Yes, for the motorways. And there's no short one: only the yearly vignette, about forty-three euros."),
    ("a2", "In a campervan over three and a half tonnes? Then you pay the heavy-vehicle charge instead."),
    ("a3", "RoamGem adds it to your trip costs, automatically."),
    ("e", "RoamGem. Coming soon."),
]

def shots(d):
    pad = 0.45
    return [
        (d["q"] + pad + 0.8, "title", {"photo": still(f"{C}/229465.mp4", 6), "top": "VIGNETTE", "bottom": "SWITZERLAND?"}),
        (d["a1"] + pad + 0.6, "receipt", {"title": "SWITZERLAND", "rows": [("Car, 1 year", "€43"), ("Camper ≤ 3.5 t", "€43"), ("Over 3.5 t", "Charge")], "total": "€43", "note": "Price in RoamGem's cost table · check before you go"}),
        (d["a2"] + pad, "clip", {"src": f"{C}/375846.mp4", "start": 2, "label": "Wengen"}),
        (d["a3"] + pad, "clip", {"src": f"{C}/183631.mp4", "start": 1}),
        (d["e"] + pad + 1.2, "end", {}),
    ]

if __name__ == "__main__":
    dur = narrate_lines(LINES, WORK)
    plan = shots(dur)
    frames, total = render_frames(plan, WORK)
    t, voice = 0.0, []
    for (k, _), (secs, _, _) in zip(LINES, plan):
        voice.append((f"{WORK}/{k}.mp3", t + 0.25)); t += secs
    dst = "/home/user/roamgem-social/roamgem_reel09_vignette_switzerland.mp4"
    encode_narrated(frames, total, voice, dst)
    print(f"{total:.1f} s -> {dst}")
