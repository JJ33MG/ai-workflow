"""RoamGem reel 29 = "RoamGem 27" (16 Dec): one question, one answer. "Do you need a vignette to drive in Germany?"
The yes/no vignette question is the best-performing RoamGem format (Norway 237 views, Switzerland 204, Austria 194);
Germany is new (Austria, Switzerland, Norway, Hungary were RoamGem 5, 7, 11, 25; tolls in Italy 15; Crit'Air 9, which
also showed the Umweltplakette warning once). Opening test, last day (16 Dec): this reel opens on THE MOST STRIKING
MOVING SHOT with the question big over it (a full German Autobahn, Pixabay 11018, tags autobahn, VIGNETTE IN / GERMANY?
from frame 0); the other reel today (RoamGem 26) opens on the red card. Posted after RoamGem's launch on 17 Dec, so the
end card says "PLAN YOURS FREE · roamgem.com" (reelkit END_LIVE).

The rule and the amounts, only from RoamGem's own data:
- roadgem backend/src/costs/tables.ts (updated 2026-11-22): no DE entry in vignettes, no DE entry in tollPerKm;
  warnings.DE 'Germany: cities have low-emission zones; you need an Umweltplakette sticker.' (en.json costWarning.DE).
- https://roamgem.com/api/road-costs/country/germany (read 16 Dec): "vignette": null, "tollPerKm": 0, "warning": true;
  fuel petrol €1.78, diesel €1.66, charging €0.60 a kWh; per 100 km: car €11.57, electric €10.80, campervan €18.26
  (tolls 0 for every vehicle). Prices from 22 November 2026.
- The feature (from the "Next" list in SERIES.md, not in a reel before): the cost page per country,
  roamgem.com/costs/country/germany (frontend pages/roads/CostCountryPage.tsx: vignette, motorway tolls, fuel prices,
  "Before you go", and en.json cp.country.per100 "What 100 km {{inCountry}} costs", per100Note "Fuel or charging and
  tolls for 100 km of motorway, and the vignette once.").
Nothing else is said about Germany's rules (no sticker price, no fines, no zone list: the tables have none).

Real RoamGem trip planned 16 Dec with POST roamgem.com/api/trips/generate: Cologne to Rüdesheim am Rhein by car in
3 days (12-14 May 2027, hotels, 2 travellers), trip cmxplg6j2005roe3vvw186r6i. Stops Cologne (50.9333, 6.95), Koblenz
(50.3569, 7.589), Rüdesheim (49.9797, 7.9228); 175 km, all in Germany. Day 1 morning "Depart Cologne and visit Cologne
Cathedral"; day 2 Koblenz to Rüdesheim along the Rhine (Bingen, Mäuseturm). Legs: Cologne-Koblenz 106 km fuel €12.26
(with the Umweltplakette warning), Koblenz-Rüdesheim 69 km fuel €7.98; tolls €0, vignettes none; fuel €20.24;
2 hotel nights at the app's average €110 = €220; whole trip €240.24 (the trip's totalCost 240).
Gem shown as the app shows it: Alpaka & Lama Eventhof (day 2, ★ 4.8, 561 Google reviews, Untere Kisselmühle 1,
Eltville am Rhein; photo Google Maps). Not shown: Ruppertsklamm (day 1, 4.8 / 1,541; its photo is a trail map),
Niederwald Monument (day 3, 4.7 / 18,486).
Footage: Pixabay (Pixabay Content License). Labelled only where the tags name the place: Cologne 15413 (tags Cologne,
Cologne Cathedral), the Rhine 42175 (Marksburg, tags Rhine, Germany; between Koblenz and Rüdesheim). Unlabelled: the
Autobahn 11018 and 10497 (tags autobahn), Drachenfels on the Rhine 123368 at the end."""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from PIL import Image
from reelkit import END_LIVE, encode_narrated, narrate_lines, render_frames, speak_fixed, write_srt

C = "/tmp/claude-0/reel/clips"
G = "/tmp/claude-0/reel/gems29"
WORK = "/tmp/claude-0/reel/work_reel29"
STOPS = [("Cologne", 50.9333, 6.95, "right"), ("Koblenz", 50.3569, 7.589, "right"), ("Rüdesheim", 49.9797, 7.9228, "down")]

LINES = [
    ("h", "Do you need a vignette to drive in Germany?"),
    ("a", "No. No vignette, and no tolls per kilometre. But cities have low-emission zones: there you need an Umweltplakette sticker."),
    ("c", "RoamGem has a cost page for every country. A hundred kilometres in Germany: about eleven euros sixty by car. Less by electric."),
    ("m", "A real RoamGem trip: Cologne to Rüdesheim on the Rhine, three days."),
    ("d1", "Day one starts at Cologne Cathedral."),
    ("d2", "Day two follows the Rhine."),
    ("g", "And day two's gem? Alpacas. Four point eight stars, from five hundred and sixty-one reviews."),
    ("r", "No vignette, no tolls. Fuel and two hotel nights: about two hundred and forty euros for the whole trip."),
    ("x", "Which country should we check next?"),
    ("e", "RoamGem. Plan yours free."),
]
# Kokoro says "UM-wilt-pla-KET" and "ROO-dish-heim"; spoken from phonemes: OOM-velt-plah-ket-uh, ROO-des-heim.
FIXES = {"ˌʌmwɪltplɐkˈɛt": "ˈʊmvɛltplɑːkˌɛtə", "ɹˈuːdɪʃˌaɪm": "ɹˈuːdəsˌhaɪm"}

def shots(d):
    pad = 0.3
    return [
        (d["h"] + pad + 0.5, "clip", {"src": f"{C}/11018.mp4", "start": 10, "x": 0.5, "hook": ["VIGNETTE IN", "GERMANY?"]}),
        (d["a"] + pad + 0.7, "list", {"title": "GERMANY", "rows": [("No vignette", "none in RoamGem's cost table"), ("No tolls per km", "for cars, campervans and caravans"), ("Umweltplakette", "cities have low-emission zones")], "note": "Estimates · RoamGem's cost table\nprices of 22 Nov 2026"}),
        (d["c"] + pad + 0.7, "vehicles", {"title": "100 KM IN GERMANY", "rows": [("Car", 11.57), ("Electric car", 10.80), ("Campervan", 18.26)], "note": "Fuel or charging, no tolls · roamgem.com/costs · estimates", "money": "€{:.2f}"}),
        (d["m"] + pad, "map", {"places": STOPS, "upto": 2, "title": "3 DAYS", "final": True, "by": "car"}),
        (d["d1"] + pad + 0.4, "clip", {"src": f"{C}/15413.mp4", "start": 9, "x": 0.82, "label": "Day 1 | Cologne"}),
        (d["d2"] + pad + 0.5, "clip", {"src": f"{C}/42175.mp4", "start": 3, "x": 0.2, "label": "Day 2 | The Rhine"}),
        (d["g"] + pad + 0.6, "gem", {"photo": Image.open(f"{G}/g2.jpg").convert("RGB"), "name": "Alpaka & Lama Eventhof", "rating": "★ 4.8 · 561 Google reviews", "credit": "Photo: Google Maps", "n": 2, "heading": "GEM · DAY 2"}),
        (d["r"] + pad + 0.7, "receipt", {"title": "COLOGNE TO RÜDESHEIM", "rows": [("Fuel", "€20.24"), ("Tolls + vignettes", "€0"), ("2 hotel nights", "€220")], "total": "€240.24", "note": "Estimates · hotel €110 a night, the app's average"}),
        (d["x"] + pad + 0.4, "clips", {"list": [(f"{C}/123368.mp4", 4), (f"{C}/10497.mp4", 1)]}),
        (d["e"] + pad + 1.4, "end", {"tagline": END_LIVE}),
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
    dst = "/home/user/roamgem-social/roamgem_reel29_vignette_germany.mp4"
    encode_narrated(frames, total, voice, dst)  # runs productions/master.py: -14 LUFS, <= -1.5 dBTP
    write_srt(LINES, starts, dur, dst[:-4] + ".srt")
    print(f"{total:.1f} s -> {dst}")
