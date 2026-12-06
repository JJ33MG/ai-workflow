"""RoamGem reel 8 (6 Dec): the ready-made trip "Tuscany with kids: Florence to the hot springs of Saturnia", with the
app's stays explained. Every fact from https://roamgem.com/api/road-trips/tuscany-with-kids (6 days, 350 km, fuel €40.95,
tolls €21, 6 nights at the app's hotel average of €110 = €660, whole trip €721.95, "no leg longer than two hours", the
stops' tips, the ZTL warning) and the app's averages per night (costs/tables.ts: hotel 110, holiday home 95, campsite 35).
Footage: Pixabay; labelled where the tags name the place: Florence 29731, Siena 325047. Unlabelled: Tuscan hills 22477,
a Tuscan village 53833, fields 23872, Siena aerial 325045."""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from reelkit import encode_narrated, narrate_lines, render_frames, still

C = "/tmp/claude-0/reel/clips"
WORK = "/tmp/claude-0/reel/work_reel08"
STOPS = [("Florence", 43.770, 11.250, "right"), ("Vinci", 43.786, 10.924, "up"), ("Collodi", 43.898, 10.655, "up"),
         ("Lucca", 43.843, 10.503, "left"), ("San Gimignano", 43.468, 11.043, "left"), ("Siena", 43.318, 11.331, "right"),
         ("Saturnia", 42.648, 11.505, "right")]

LINES = [
    ("t", "A week in Tuscany, with kids."),
    ("l2", "From Florence, to the hot springs of Saturnia. Six days, and no drive longer than two hours."),
    ("l3", "Day one, Florence. Behind the Pitti Palace, the Boboli Gardens: room to run, and grottoes to find."),
    ("l4", "Then Vinci, with Leonardo's machines that children may touch. And Lucca, where you cycle on top of the city walls."),
    ("l5", "In Siena, children roll down the slope of the Piazza del Campo."),
    ("l6", "And at the end, in Saturnia: free hot springs, open day and night."),
    ("l7", "Every evening, RoamGem shows where you can sleep tonight. Hotels, holiday homes, campsites, each with a price for the night."),
    ("l8", "So, the whole week? Fuel, about forty-one euros. Tolls, twenty-one. And six nights in a hotel, around six hundred and sixty."),
    ("l9", "And RoamGem warns you: Italian old towns are ZTL zones. Drive in, and you get a fine."),
    ("e", "RoamGem. Coming soon."),
]

def shots(d):
    pad = 0.45
    return [
        (d["t"] + pad + 0.8, "title", {"photo": still(f"{C}/29731.mp4", 9), "top": "TUSCANY", "bottom": "WITH KIDS"}),
        (d["l2"] + pad, "map", {"places": STOPS, "upto": 6, "title": "350 KM", "final": True}),
        (d["l3"] + pad, "clip", {"src": f"{C}/29731.mp4", "start": 2, "x": 0.62, "label": "Day 1 | Florence"}),
        (d["l4"] + pad, "clips", {"list": [(f"{C}/22477.mp4", 5), (f"{C}/53833.mp4", 4)]}),
        (d["l5"] + pad, "clip", {"src": f"{C}/325047.mp4", "start": 3, "label": "Siena"}),
        (d["l6"] + pad, "clip", {"src": f"{C}/23872.mp4", "start": 10}),
        (d["l7"] + pad + 0.5, "vehicles", {"title": "ONE NIGHT", "rows": [("Hotel", 110), ("Holiday home", 95), ("Campsite", 35)], "note": "RoamGem's average per night · estimates"}),
        (d["l8"] + pad + 0.6, "receipt", {"title": "6 DAYS BY CAR", "rows": [("Fuel", "€41"), ("Tolls", "€21"), ("6 nights hotel", "€660")], "total": "€722", "note": "Estimates · hotel at RoamGem's average of €110 a night"}),
        (d["l9"] + pad, "clip", {"src": f"{C}/325045.mp4", "start": 3, "label": "ZTL check"}),
        (d["e"] + pad + 1.2, "end", {}),
    ]

if __name__ == "__main__":
    dur = narrate_lines(LINES, WORK)
    plan = shots(dur)
    frames, total = render_frames(plan, WORK)
    t, voice = 0.0, []
    for (k, _), (secs, _, _) in zip(LINES, plan):
        voice.append((f"{WORK}/{k}.mp3", t + 0.25)); t += secs
    dst = "/home/user/roamgem-social/roamgem_reel08_tuscany_kids.mp4"
    encode_narrated(frames, total, voice, dst)
    print(f"{total:.1f} s -> {dst}")
