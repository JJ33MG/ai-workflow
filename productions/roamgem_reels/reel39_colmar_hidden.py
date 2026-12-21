"""RoamGem reel 39 = "RoamGem 37" (21 Dec): famous or hidden? Colmar (Alsace, France), the format that leads the
channel ("Famous or hidden?" 280 views). Short on purpose (20 Dec numbers: the 59-61 s reels since 17 Dec collapsed to
2-27 views; the best are 25-34 s), so 30-38 s, one gem, one short feature line. Opening: the red title card (the
default from 17 Dec, SERIES.md): COLMAR / OR HIDDEN? over a still of Pixabay 380391 (tagged colmar: the canal with the
half-timbered houses), and the first spoken words are the same question. End card "PLAN YOURS FREE · roamgem.com".
Why Colmar: the first choice, the Gorges du Verdon, and the second, Annecy, have no Pixabay clip that names them
(searched 21 Dec: verdon, gorges du verdon, Lac de Sainte-Croix, Moustiers, annecy, lac d'annecy, annecy lake).

A real RoamGem trip planned on 21 Dec: "Nancy, France" to "Colmar, France" by car in 3 days (8-11 June 2027, hotels,
2 travellers, 100 km a day, 3 gems a day), trip cmxwqln780090a3uvfbplfu0l (POST roamgem.com/api/trips/generate; GET
/api/trips/<id> read 21 Dec). Stops Nancy (48.6921, 6.1844), Saverne (48.7404, 7.3618), Colmar (48.0794, 7.3585);
198 km (112 + 86), France only. Itinerary as the app wrote it: day 1 Place Stanislas, Sarrebourg, Phalsbourg,
Lutzelbourg, evening Saverne; day 2 Château du Haut-Barr, Obernai, Mont Sainte-Odile, "Arrive and stroll Colmar's
Little Venice quarter"; day 3 Eguisheim, Haut-Koenigsbourg, Colmar.
Costs from the trip (prices of 2026-11-22): leg 1 Nancy-Saverne fuel €13.10 + tolls €7.84 = €20.94 (warning "France:
many cities need a Crit'Air sticker."); leg 2 Saverne-Colmar fuel €10.06 + tolls €6.02 = €16.08. Fuel €23.16, tolls
€13.86, 2 hotel nights at the app's average €110 = €220; whole trip €257.02 (the trip's totalCost 257; Jarne's rule:
the price includes the nights). The toll-free route would save €14 (costs.cheaper; not in the reel). France in
tables.ts / https://roamgem.com/api/road-costs/country/france: tolls per km, no vignette.
Gem as the app shows it (day 2): Château de Saint-Ulrich, Ribeauvillé, historic, ★ 4.7, 1,768 Google reviews ("Rated 4.7
by 1,768 Google reviewers."), 48.2028, 7.3051: 14.3 km in a straight line from the Colmar stop (said as "14 km away").
Photo: Google Maps via RoamGem's /api/photos (the castle on its hill), no credit name known (/api/photos/credit: "No
credit known"), so "Photo: Google Maps". Other gems on the trip: Grotte de la Belle Roche (day 1, 4.8 / 48, 60 km from
Colmar), Memorial Museum of the Maginot Line of the Rhine (day 3, 4.5 / 676); 6 more locked for the free plan.
Feature (not in a reel before): your pace in the planner (en.json planner.kmADay "Kilometres a day", planner.gemsADayLabel
"Gems a day", planner.justRoute "Just the route and the stays."; tripPlan.ts KM_PER_DAY 100-800, GEMS_PER_DAY 1-6;
PlannerPanel.tsx "Adjust"). This trip was planned at 100 km a day and 3 gems a day.
Footage (Pixabay Content License): 380391 (tags colmar, alsace, canal: the canal; title still, "Day 2 | Colmar", the
thumbnail roamgem_reel39_colmar_hidden_thumb.jpg), 380394 (tags eguisheim: the EGUISHEIM town sign and flowers, day 3 of
the trip; no label, the sign names it)."""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from PIL import Image
from reelkit import END_LIVE, encode_narrated, narrate_lines, render_frames, speak_fixed, still, write_srt

C = "/tmp/claude-0/reel/clips"
G = "/tmp/claude-0/reel/gems39"
WORK = "/tmp/claude-0/reel/work_reel39"
STOPS = [("Nancy", 48.6921, 6.1844, "down"), ("Saverne", 48.7404, 7.3618, "up"), ("Colmar", 48.0794, 7.3585, "down")]

LINES = [
    ("h", "Colmar. Or a castle fourteen kilometres away?"),
    ("m", "A real RoamGem trip: Nancy to Colmar."),
    ("f", "The canals everyone has seen."),
    ("g", "But RoamGem found the Château de Saint-Ulrich. Four point seven stars."),
    ("p", "You pick the pace: kilometres a day, and gems a day."),
    ("r", "Fuel, French tolls and two hotel nights: about two hundred and fifty-seven euros."),
    ("x", "Famous or hidden?"),
    ("e", "RoamGem. Plan yours free."),
]
# Kokoro says Château as "shay-tow", Saint-Ulrich the English way and Colmar as "COL-mer": spoken from fixed phonemes.
FIXES = {"ʃˈeɪɾaʊ": "ʃætˈoʊ", "sˈeɪntˈʌlɹɪtʃ": "sˈæn ˈʊlɹɪk", "kˈɑːlmɚ": "kˌɔlmˈɑːɹ"}


def shots(d):
    pad = 0.25
    return [
        (d["h"] + pad + 0.4, "title", {"photo": still(f"{C}/380391.mp4", 6.0), "top": "COLMAR", "bottom": "OR HIDDEN?"}),
        (d["m"] + pad, "map", {"places": STOPS, "upto": 2, "title": "3 DAYS", "final": True, "by": "car"}),
        (d["f"] + pad + 0.4, "clip", {"src": f"{C}/380391.mp4", "start": 3.0, "label": "Day 2 | Colmar"}),
        (d["g"] + pad + 0.6, "gem", {"photo": Image.open(f"{G}/g1.jpg").convert("RGB"), "name": "Château de Saint-Ulrich", "rating": "★ 4.7 · 1,768 Google reviews", "credit": "Photo: Google Maps", "n": 1, "heading": "HIDDEN · 14 KM FROM COLMAR"}),
        (d["p"] + pad + 0.8, "list", {"title": "YOUR PACE", "rows": [("Kilometres a day", "from 100 to 800 km"), ("Gems a day", "1 to 6, or just the route")], "note": "This trip: 100 km a day, 3 gems a day"}),
        (d["r"] + pad + 0.7, "receipt", {"title": "NANCY TO COLMAR", "rows": [("Fuel", "€23.16"), ("French tolls", "€13.86"), ("2 hotel nights", "€220")], "total": "€257.02", "note": "Estimates · hotel €110 a night, the app's average"}),
        (d["x"] + pad + 0.5, "clips", {"list": [(f"{C}/380394.mp4", 0.3)]}),
        (d["e"] + pad + 1.1, "end", {"tagline": END_LIVE}),
    ]


if __name__ == "__main__":
    speak_fixed(LINES, FIXES, WORK)
    dur = narrate_lines(LINES, WORK)
    plan = shots(dur)
    frames, total = render_frames(plan, WORK)
    t, voice, starts = 0.0, [], []
    for (k, _), (secs, _, _) in zip(LINES, plan):
        at = t + (0.1 if k == "h" else 0.25)
        voice.append((f"{WORK}/{k}.mp3", at)); starts.append(at); t += secs
    dst = "/home/user/roamgem-social/roamgem_reel39_colmar_hidden.mp4"
    encode_narrated(frames, total, voice, dst)  # reelkit (20 Dec: duration=longest) + productions/master.py: -14 LUFS, <= -1.5 dBTP
    write_srt(LINES, starts, dur, dst[:-4] + ".srt")
    print(f"{total:.1f} s -> {dst}")
