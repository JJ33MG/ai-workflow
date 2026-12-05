"""RoamGem reel 5 (5 Dec): the ready-made Christmas markets road trip, Cologne to Strasbourg. Narrated (am_santa) over music 5.
Every fact comes from RoamGem's own trip page: https://roamgem.com/api/road-trips/christmas-markets-cologne-strasbourg
(6 days, 6 stops, 595 km, fuel €69, tolls €8.05, 6 nights at the app's hotel average of €110 = €660, whole trip €737.05;
the stops' tips, the sticker warnings for Germany and France, "never more than two hours between two stops", and the
closing dates "23 or 24 December").
Footage: Pixabay (Pixabay Content License). Labelled only where the clip's tags name the place: Cologne 15413,
Heidelberg 242061, Strasbourg Petite France 176981. Unlabelled market moods: 20133, 143324, 143319, 100314.
Driving: winter roads through forest, unlabelled (8562, 325502)."""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from reelkit import encode_narrated, narrate_lines, render_frames, still

C = "/tmp/claude-0/reel/clips"
WORK = "/tmp/claude-0/reel/work_reel05"
NOTE = "Estimates · hotel at RoamGem's average of €110 a night"
STOPS = [("Cologne", 50.938, 6.960, "right"), ("Rüdesheim", 49.979, 7.924, "right"), ("Heidelberg", 49.410, 8.694, "left"),
         ("Gengenbach", 48.404, 8.016, "right"), ("Colmar", 48.079, 7.358, "left"), ("Strasbourg", 48.583, 7.746, "left")]

LINES = [
    ("l1", "Six Christmas markets. One road trip."),
    ("l2", "From Cologne, along the Rhine, all the way to Strasbourg. Never more than two hours of driving between two stops."),
    ("l3", "Day one, Cologne: the big market under the cathedral."),
    ("l4", "Then Rüdesheim, on the Rhine, with stalls from a dozen countries."),
    ("l5", "Heidelberg: little markets on every square, and the castle lit up above them."),
    ("l6", "In Gengenbach, the town hall is an Advent calendar. Every evening at six, one more window opens."),
    ("l7", "Then Colmar, and Strasbourg: the oldest Christmas market in France, held since fifteen seventy."),
    ("l8", "And RoamGem warns you: German cities want an emission sticker, and French ones a Crit'Air."),
    ("l9", "So, what does it cost? Fuel, about sixty-nine euros. Tolls, eight. And six nights in a hotel, around six hundred and sixty."),
    ("l10", "About seven hundred and forty euros, for the whole trip, by car."),
    ("l11", "Most markets close on the twenty-third or twenty-fourth of December. So don't wait too long."),
    ("l12", "RoamGem. Coming soon."),
]

def shots(d):
    pad = 0.45
    return [
        (d["l1"] + pad + 0.6, "title", {"photo": still(f"{C}/20133.mp4", 20), "top": "CHRISTMAS", "bottom": "MARKETS"}),
        (d["l2"] + pad, "map", {"places": STOPS, "upto": 5, "title": "595 KM", "final": True}),
        (d["l3"] + pad, "clip", {"src": f"{C}/15413.mp4", "start": 11.5, "x": 0.7, "label": "Day 1 | Cologne"}),
        (d["l4"] + pad, "clip", {"src": f"{C}/143324.mp4", "start": 1}),
        (d["l5"] + pad, "clip", {"src": f"{C}/242061.mp4", "start": 8, "label": "Day 3 | Heidelberg"}),
        (d["l6"] + pad, "clip", {"src": f"{C}/143319.mp4", "start": 2}),
        (d["l7"] + pad, "clip", {"src": f"{C}/176981.mp4", "start": 0.5, "label": "Strasbourg"}),
        (d["l8"] + pad, "clip", {"src": f"{C}/20133.mp4", "start": 30, "label": "Sticker check"}),
        (d["l9"] + pad + 0.6, "receipt", {"title": "6 DAYS BY CAR", "rows": [("Fuel", "€69"), ("Tolls", "€8"), ("6 nights hotel", "€660")], "total": "€737", "note": NOTE}),
        (d["l10"] + pad, "clips", {"list": [(f"{C}/8562.mp4", 2), (f"{C}/325502.mp4", 3)]}),
        (d["l11"] + pad, "clip", {"src": f"{C}/100314.mp4", "start": 2}),
        (d["l12"] + pad + 1.2, "end", {}),
    ]

if __name__ == "__main__":
    dur = narrate_lines(LINES, WORK)
    plan = shots(dur)
    frames, total = render_frames(plan, WORK)
    t, voice = 0.0, []
    for (k, _), (secs, _, _) in zip(LINES, plan):
        voice.append((f"{WORK}/{k}.mp3", t + 0.25)); t += secs
    dst = "/home/user/roamgem-social/roamgem_reel05_christmas_markets.mp4"
    encode_narrated(frames, total, voice, dst)
    print(f"{total:.1f} s -> {dst}")
