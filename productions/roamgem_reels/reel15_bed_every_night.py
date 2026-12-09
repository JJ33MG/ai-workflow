"""RoamGem reel 15 (9 Dec): the feature "a bed every night", with a question as the hook (questions lead: "Famous or
hidden?" 280 views on YouTube, the Lake Garda cost question did best on Instagram). A real RoamGem trip planned on 9 Dec,
Würzburg to Füssen by car in 4 days, hotels (trip cmxflath200bi1405lwpgdi8l): stops Würzburg, Rothenburg ob der Tauber,
Augsburg, Füssen ("gateway to royal castles"; highlight "Neuschwanstein Castle perched above alpine forests"), legs 65,
186 and 105 km (0.8, 2.0 and 1.4 hours), 356 km. Tonight's stays as the app shows them (GET /api/accommodations for each
night, the best-rated first, "About €110 a night", prices estimated from the place's price level): Gasthof Zum Green Tree,
Rothenburg (4.8); Leonardo Hotel Augsburg (4.7); Hotel Sommer, Füssen (4.8). Photos from Google Maps as the app shows
them. Costs from the trip itself (costs.legs and costs.overnight, tripTotal in frontend lib/costs.ts: a night after
every day but the last): fuel €41.19, tolls €0, 3 nights at €110 = €330, whole trip €371.19. Gems of that trip: Court
Garden, Würzburg (4.8, 3,147 reviews), Highline179, Reutte (4.8, 21,440). The app's own words: "Choose for tonight",
"Move tonight's stop", "Prices are estimates ... The booking site shows the real price for your dates."
Footage: Pixabay. Labelled only where the tags name the place: Neuschwanstein 120404. Unlabelled: country road 1686,
hotel room 135169, Forggensee 102820 (tags: lake forggensee, allgäu)."""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from PIL import Image
from reelkit import encode_narrated, narrate_lines, render_frames, still

C = "/tmp/claude-0/reel/clips"
G = "/tmp/claude-0/reel/gems14"
WORK = "/tmp/claude-0/reel/work_reel15"
NOTE = "Estimates · hotel €110 a night"
STOPS = [("Würzburg", 49.791, 9.953, "right"), ("Rothenburg", 49.377, 10.180, "right"), ("Augsburg", 48.371, 10.898, "right"),
         ("Füssen", 47.571, 10.702, "right")]

LINES = [
    ("h", "Four days, from Würzburg to the castles of Füssen. Where do you sleep each night?"),
    ("m", "Three hundred and fifty-six kilometres, never more than two hours a day."),
    ("d", "And RoamGem plans a bed for every night."),
    ("n1", "Night one, Rothenburg: rated four point eight on Google."),
    ("n2", "Night two, Augsburg: four point seven."),
    ("n3", "Night three, Füssen, by the lake: four point eight again."),
    ("f", "Tap one to choose it for tonight. Or move tonight's stop to another town."),
    ("g1", "Gems on the way: the court garden in Würzburg."),
    ("g2", "And Highline one seven nine, just over the border."),
    ("k", "And at the end, the castles of Füssen."),
    ("c", "The whole trip, three hotel nights included: about three hundred and seventy-one euros."),
    ("e", "RoamGem. Coming soon."),
]

def img(name): return Image.open(f"{G}/{name}.jpg").convert("RGB")

def shots(d):
    pad = 0.45
    return [
        (d["h"] + pad + 0.6, "title", {"photo": still(f"{C}/120404.mp4", 13), "top": "WHERE DO YOU", "bottom": "SLEEP?"}),
        (d["m"] + pad, "map", {"places": STOPS, "upto": 3, "title": "356 KM", "final": True, "by": "car"}),
        (d["d"] + pad, "clip", {"src": f"{C}/1686.mp4", "start": 3}),
        (d["n1"] + pad + 0.6, "stay", {"photo": img("stay_Rothenburg"), "heading": "NIGHT 1 · ROTHENBURG", "name": "Gasthof Zum Green Tree", "line": "★ 4.8 on Google · about €110 a night", "credit": "Photo: Google Maps", "n": 1}),
        (d["n2"] + pad + 0.6, "stay", {"photo": img("stay_Augsburg"), "heading": "NIGHT 2 · AUGSBURG", "name": "Leonardo Hotel Augsburg", "line": "★ 4.7 on Google · about €110 a night", "credit": "Photo: Google Maps", "n": 2}),
        (d["n3"] + pad + 0.6, "stay", {"photo": img("stay_Füssen"), "heading": "NIGHT 3 · FÜSSEN", "name": "Hotel Sommer", "line": "★ 4.8 on Google · about €110 a night", "credit": "Photo: Google Maps", "n": 3}),
        (d["f"] + pad, "clips", {"list": [(f"{C}/135169.mp4", 4), (f"{C}/102820.mp4", 3)]}),
        (d["g1"] + pad + 0.6, "gem", {"photo": img("CourtGarden"), "name": "Court Garden, Würzburg", "rating": "★ 4.8 · 3,147 Google reviews", "credit": "Photo: Google Maps", "n": 1}),
        (d["g2"] + pad + 0.6, "gem", {"photo": img("Highline179"), "name": "Highline179, Reutte", "rating": "★ 4.8 · 21,440 Google reviews", "credit": "Photo: Google Maps", "n": 2}),
        (d["k"] + pad + 0.6, "clip", {"src": f"{C}/120404.mp4", "start": 11, "x": 0.5, "label": "Neuschwanstein"}),
        (d["c"] + pad + 0.6, "receipt", {"title": "4 DAYS BY CAR", "rows": [("Fuel", "€41"), ("Tolls", "€0"), ("3 nights hotel", "€330")], "total": "€371", "note": NOTE}),
        (d["e"] + pad + 1.2, "end", {}),
    ]

if __name__ == "__main__":
    dur = narrate_lines(LINES, WORK)
    plan = shots(dur)
    frames, total = render_frames(plan, WORK)
    t, voice = 0.0, []
    for (k, _), (secs, _, _) in zip(LINES, plan):
        voice.append((f"{WORK}/{k}.mp3", t + 0.25)); t += secs
    dst = "/home/user/roamgem-social/roamgem_reel15_bed_every_night.mp4"
    encode_narrated(frames, total, voice, dst)
    print(f"{total:.1f} s -> {dst}")
