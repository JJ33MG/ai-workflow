"""RoamGem reel 10 (7 Dec): "Car, electric or campervan?" The same road trip, Brussels to Nice, with three vehicles.
Narrated by Kokoro "am_santa", music 5 quietly under it (the style of reel04).

What the app has (checked in roadgem): the vehicle choice car / electric car / campervan / caravan (i18n "vehicle");
costs per vehicle: petrol, "Charging" at public-charger prices per kWh, diesel; campervans and caravans pay a higher
toll class (costs/tables.ts tollFactor 1.5); the planner's vehicle rules (utils/claude.ts): electric = "overnight towns
with public charging; mention a charging stop on long days", campervan = "prefer campsites and aires, avoid narrow old
centres and low bridges".

Driving costs: https://roamgem.com/api/road-costs/brussels-to-nice (prices of 2026-11-22, 1,170 km):
car €207.93 (fuel €135.83, tolls €72.10), electric €178.39 (charging €106.29, tolls €72.10),
campervan €327.18 (diesel €219.03, tolls €108.15); no vignettes.
Nights (Jarne's rule: a trip price always includes the nights), example of 4 nights at the app's averages
(backend/src/costs/tables.ts overnight: hotel 110, campsite 35): car and electric 4 x €110 = €440, campervan
4 x €35 = €140. Whole trip: car €647.93, electric €618.39, campervan €467.18 (own campervan; no rental).
Real trip: POST /api/trips/generate, Brussels to Nice, 5 days (10-14 May 2027), vehicle "ev", hotels, filter
ev_charging: trip cmxcqf0d400fuj6n5iecp429c (7 Dec). Stops Brussels, Reims, Beaune, Aix-en-Provence, Nice; tip
"On Day 3 (Beaune->Aix) stop at Lyon Venissieux Ionity for a mid-route charge" (the charging stop in the reel).
The trip also had 5 gems; none are shown (to keep the reel under 75 s).
Footage: Pixabay (Pixabay Content License): Brussels / Atomium 230426 (named in its tags); motorway 1101;
drone road 136462; VW camper van 7272; Provence (Luberon) 132981; Cote d'Azur sunset 82730 (named in its tags).
No electric-car charging clip exists in the stock results, so none is shown."""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from reelkit import encode_narrated, narrate_lines, render_frames, still

C = "/tmp/claude-0/reel/clips"
WORK = "/tmp/claude-0/reel/work_reel10"
NOTE = "Estimates · 1,170 km · nights at the app's average"
STOPS = [("Brussels", 50.850, 4.352, "right"), ("Reims", 49.258, 4.032, "left"), ("Beaune", 47.025, 4.839, "right"),
         ("Aix", 43.530, 5.447, "left"), ("Nice", 43.710, 7.262, "up")]

LINES = [
    ("t", "Car, electric, or campervan?"),
    ("l2", "The same road trip, Brussels to Nice. Five days, four nights."),
    ("v3", "In RoamGem, you choose your vehicle first. And the plan changes with it."),
    ("v4", "By car: fuel and tolls, about two hundred and eight euros. Plus four hotel nights: around six hundred and fifty."),
    ("v5", "Electric? RoamGem plans a charging stop on the long day. Here: Lyon, between Beaune and Aix."),
    ("v6", "Charging is cheaper. Around six hundred and twenty."),
    ("v7", "A campervan pays more, for diesel and for tolls. But RoamGem sends it to campsites."),
    ("v8", "Four campsite nights: just a hundred and forty euros."),
    ("l9", "So the campervan costs the most to drive, and the least for the whole trip. If it's your own, that is."),
    ("l10", "Then all that's left, is the sea."),
    ("e", "RoamGem. Coming soon."),
]

def shots(d):
    pad = 0.45
    return [
        (d["t"] + pad + 0.8, "title", {"photo": still(f"{C}/7272.mp4", 6), "top": "CAR, ELECTRIC", "bottom": "OR CAMPERVAN?"}),
        (d["l2"] + pad, "map", {"places": STOPS, "upto": 4, "title": "5 DAYS"}),
        (d["v3"] + pad, "clips", {"list": [(f"{C}/230426.mp4", 1), (f"{C}/136462.mp4", 4)]}),
        (d["v4"] + pad + 0.5, "receipt", {"title": "BY CAR", "rows": [("Fuel", "€136"), ("Tolls", "€72"), ("4 nights hotel", "€440")], "total": "€648", "note": NOTE}),
        (d["v5"] + pad, "clips", {"list": [(f"{C}/1101.mp4", 0.5), (f"{C}/132981.mp4", 8)]}),
        (d["v6"] + pad + 0.5, "receipt", {"title": "ELECTRIC", "rows": [("Charging", "€106"), ("Tolls", "€72"), ("4 nights hotel", "€440")], "total": "€618", "note": NOTE}),
        (d["v7"] + pad, "clip", {"src": f"{C}/7272.mp4", "start": 0.3, "x": 0.95}),
        (d["v8"] + pad + 0.6, "receipt", {"title": "CAMPERVAN", "rows": [("Diesel", "€219"), ("Tolls", "€108"), ("4 nights campsite", "€140")], "total": "€467", "note": NOTE}),
        (d["l9"] + pad + 0.5, "vehicles", {"title": "WHOLE TRIP", "rows": [("Car", 647.93), ("Electric", 618.39), ("Campervan (your own)", 467.18)], "note": "Estimates · driving + 4 nights (hotel €110, campsite €35)"}),
        (d["l10"] + pad + 0.8, "clip", {"src": f"{C}/82730.mp4", "start": 2, "label": "Côte d'Azur"}),
        (d["e"] + pad + 1.2, "end", {}),
    ]

if __name__ == "__main__":
    dur = narrate_lines(LINES, WORK)
    plan = shots(dur)
    print({k: round(v, 1) for k, v in dur.items()}, round(sum(s[0] for s in plan), 1))
    if "--dry" in sys.argv: sys.exit()
    frames, total = render_frames(plan, WORK)
    t, voice = 0.0, []
    for (k, _), (secs, _, _) in zip(LINES, plan):
        voice.append((f"{WORK}/{k}.mp3", t + 0.25)); t += secs
    dst = "/home/user/roamgem-social/roamgem_reel10_vehicles.mp4"
    encode_narrated(frames, total, voice, dst)
    print(f"{total:.1f} s -> {dst}")
