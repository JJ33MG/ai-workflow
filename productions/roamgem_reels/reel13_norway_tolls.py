"""RoamGem reel 13 (8 Dec): one question, one answer. "Do you need a vignette in Norway?" From RoamGem's own cost tables
(roadgem backend/src/costs/tables.ts): Norway has no vignette in the table; since 8 Dec its tolls are listed as not
included: "Norway: road tolls (AutoPASS, charged to your number plate) and fjord ferries are not included in this
estimate." Footage: Pixabay, tagged Norway: fjord 112237, Bergen 89372 (named in its tags), waterfall 304761."""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from reelkit import encode_narrated, narrate_lines, render_frames, still

C = "/tmp/claude-0/reel/clips"
WORK = "/tmp/claude-0/reel/work_reel13"

LINES = [
    ("q", "Do you need a vignette to drive in Norway?"),
    ("a1", "No sticker to buy. In RoamGem's cost tables, Norway has no vignette."),
    ("a2", "Instead, road tolls are charged to your number plate, automatically. It's called AutoPASS. And the fjord ferries are paid on top."),
    ("a3", "No reliable average exists for those, so RoamGem doesn't guess. It tells you, on every day in Norway: not included."),
    ("e", "RoamGem. Coming soon."),
]

def shots(d):
    pad = 0.45
    return [
        (d["q"] + pad + 0.8, "title", {"photo": still(f"{C}/112237.mp4", 6), "top": "VIGNETTE", "bottom": "NORWAY?"}),
        (d["a1"] + pad + 0.6, "receipt", {"title": "NORWAY", "rows": [("Vignette", "none"), ("Tolls (AutoPASS)", "by plate"), ("Fjord ferries", "on top")], "total": "not incl.", "note": "As RoamGem shows it · check before you go"}),
        (d["a2"] + pad, "clip", {"src": f"{C}/89372.mp4", "start": 12, "label": "Bergen"}),
        (d["a3"] + pad, "clip", {"src": f"{C}/304761.mp4", "start": 3}),
        (d["e"] + pad + 1.2, "end", {}),
    ]

if __name__ == "__main__":
    dur = narrate_lines(LINES, WORK)
    plan = shots(dur)
    frames, total = render_frames(plan, WORK)
    t, voice = 0.0, []
    for (k, _), (secs, _, _) in zip(LINES, plan):
        voice.append((f"{WORK}/{k}.mp3", t + 0.25)); t += secs
    dst = "/home/user/roamgem-social/roamgem_reel13_norway_tolls.mp4"
    encode_narrated(frames, total, voice, dst)
    print(f"{total:.1f} s -> {dst}")
