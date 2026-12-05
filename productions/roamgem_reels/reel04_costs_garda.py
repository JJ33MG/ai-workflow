"""RoamGem reel 4 (5 Dec): the real cost of a drive, Amsterdam to Lake Garda. Narrated by the voice Jarne chose ("santa"),
music 5 quietly under it. Every number comes from RoamGem's own cost page:
https://roamgem.com/api/road-costs/amsterdam-to-lake-garda (car €158.57: fuel €134.37, tolls €11.40, Austrian 10-day
vignette €12.80; electric €145.61; campervan €241.74; 1,150 km). The app calls these estimates from public prices.
Footage: Pixabay (Pixabay Content License): Amsterdam 180712, 168138; driving 386843, 387326; aerial road 57993;
Lake Garda / Sirmione 143153, 148500 (named in their tags)."""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from reelkit import encode_narrated, narrate_lines, render_frames, still

C = "/tmp/claude-0/reel/clips"
WORK = "/tmp/claude-0/reel/work_reel04"
NOTE = "Estimates from public prices · fuel prices change"
STOPS = [("Amsterdam", 52.370, 4.900, "right"), ("Innsbruck", 47.269, 11.404, "right"), ("Lake Garda", 45.885, 10.840, "left")]

LINES = [
    ("l1", "Amsterdam to Lake Garda."),
    ("l2", "Eleven hundred and fifty kilometres. So, what does a drive like that really cost?"),
    ("l3", "Across the Netherlands, Germany and Austria, down into Italy."),
    ("l4", "With an ordinary car: fuel, about a hundred and thirty-four euros. Tolls, around eleven. And the Austrian vignette, almost thirteen."),
    ("l5", "About a hundred and fifty-nine euros, all in."),
    ("l6", "Electric costs a little less. A campervan, closer to two hundred and forty."),
    ("l7", "RoamGem works this out for every day of your trip. And if you'd rather skip the toll roads, it shows you the cheaper way."),
    ("l8", "Then all that's left, is the view."),
    ("l9", "RoamGem. Coming soon."),
]

def shots(d):
    pad = 0.45
    return [
        (d["l1"] + pad + 0.6, "title", {"photo": still(f"{C}/143153.mp4", 4), "top": "AMSTERDAM", "bottom": "LAKE GARDA"}),
        (d["l2"] + pad, "clip", {"src": f"{C}/180712.mp4", "start": 1, "label": "Start | Amsterdam"}),
        (d["l3"] + pad, "map", {"places": STOPS, "upto": 2, "title": "1,150 KM"}),
        (d["l4"] + pad + 0.4, "receipt", {"title": "BY CAR", "rows": [("Fuel", "€134"), ("Tolls", "€11"), ("Vignette Austria", "€13")], "total": "€159", "note": NOTE}),
        (d["l5"] + pad, "clip", {"src": f"{C}/386843.mp4", "start": 0.5}),
        (d["l6"] + pad + 0.3, "vehicles", {"title": "BY VEHICLE", "rows": [("Car", 158.57), ("Electric", 145.61), ("Campervan", 241.74)], "note": NOTE}),
        (d["l7"] + pad, "clips", {"list": [(f"{C}/57993.mp4", 1), (f"{C}/387326.mp4", 3), (f"{C}/148500.mp4", 5)]}),
        (d["l8"] + pad + 0.8, "clip", {"src": f"{C}/143153.mp4", "start": 2, "label": "Lake Garda | Sirmione"}),
        (d["l9"] + pad + 1.2, "end", {}),
    ]

if __name__ == "__main__":
    dur = narrate_lines(LINES, WORK)
    plan = shots(dur)
    frames, total = render_frames(plan, WORK)
    t, voice = 0.0, []
    for (k, _), (secs, _, _) in zip(LINES, plan):
        voice.append((f"{WORK}/{k}.mp3", t + 0.25)); t += secs
    dst = "/home/user/roamgem-social/roamgem_reel04_costs_garda.mp4"
    encode_narrated(frames, total, voice, dst)
    print(f"{total:.1f} s -> {dst}")
