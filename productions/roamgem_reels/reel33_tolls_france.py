"""RoamGem reel 33 = "RoamGem 31" (18 Dec): one question, one answer. "Do you pay tolls in France?"
The short yes/no country question is the best-performing RoamGem format (Norway 237 views, Switzerland 204, Austria
194); France is new as a question (Italy's tolls were RoamGem 15). Opens on the red title card (the default from
17 Dec, SERIES.md opening-test result): TOLLS IN / FRANCE? over a still of Nice's blue chairs. RoamGem is live, so the
end card says "PLAN YOURS FREE · roamgem.com" (reelkit END_LIVE).

The rule and the amounts, only from RoamGem's own data:
- roadgem backend/src/costs/tables.ts (updated 2026-11-22): tollPerKm FR 0.07 (class 1 car); tollFactor campervan and
  caravan 1.5; no FR vignette; fuel FR petrol €1.80, diesel €1.70, charging €0.50 a kWh; car 6.5 l per 100 km;
  warnings FR "France: many cities need a Crit’Air sticker." (en.json costWarning.FR, the same text).
- https://roamgem.com/api/road-costs/country/france (read 18 Dec): "vignette": null, "tollPerKm": 0.07, "warning":
  true; per100 car fuel 11.7 + tolls 7 = 18.7; campervan tolls 10.5; prices from 22 November 2026.
Nothing else is said about France's rules (no Crit'Air price, no zone list, no fines: the tables have none).

Real RoamGem trip planned 18 Dec with POST roamgem.com/api/trips/generate: "Lyon, France" to "Nice, France" by car
in 4 days (12-15 May 2027, hotels, 2 travellers), trip cmxsgafvf003ga8flweb14fdl (GET /api/trips/<id> read 18 Dec).
Stops Lyon (45.764, 4.8357), Montélimar (44.5567, 4.7522), Aix-en-Provence (43.5297, 5.4474), Cannes (43.5528,
7.0174), Nice (43.7102, 7.262); 495 km; nights Montélimar, Aix-en-Provence, Cannes (3 nights).
Legs: Lyon-Montélimar fuel €17.78 + tolls €10.64 (with the Crit'Air warning); Montélimar-Aix €17.78 + €10.64;
Aix-Cannes €17.67 + €10.57; Cannes-Nice €4.68 + €2.80. Fuel €57.91, tolls €34.65, driving €92.56; 3 hotel nights at
the app's average €110 = €330; whole trip €422.56 (the trip's totalCost 423).
Cheaper route on this trip: tollFree, saves €33, extraHours 3.6, extraKm 11 (en.json cheaper.skip "Skip the toll
roads and save about {{amount}}", cheaper.longerKm, cheaper.plusNote "Plus finds the cheapest route and switches your
trip to it in one tap."). Driving costs on the toll-free route shown as €92.56 - €33 = about €60.
Gem shown as the app shows it: Base nature du Grenouillet (day 2, ★ 4.8, 161 Google reviews, Rue Alphonse Jauffret,
Cavaillon; photo Google Maps via RoamGem's /api/photos, maxwidth 1600). Not shown: Les Cèdres - Bertrand Frères (day 1,
4.9 / 1,113: a restaurant the app files as a viewpoint, its photo is a kitchen), Le Suquet (day 3; its Commons photo is
a handprint), Panoramic view of Monaco (day 4, in Monaco, not France).
A first try, 3 days (trip cmxsg9b81002ga8fl8amgev6j, 2 nights, €311), was not used: its only French gem was Les Cèdres.
Feature: the cheapest route (pricing.cheapest "The cheapest route, without toll roads"; switching is Plus).
Footage: Pixabay (Pixabay Content License). Labelled only where the tags name the place: Nice 210863 (blue chairs on the
promenade, tags Nice, France; also the title still) and 33280 (old town alley, tags Nice, France), Cannes 279893 (sea,
tags Cannes, French Riviera). Unlabelled: motorway POV 1101, a car on a country road 47901, a lavender field 80422."""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from PIL import Image
from reelkit import END_LIVE, encode_narrated, narrate_lines, render_frames, speak_fixed, still, write_srt

C = "/tmp/claude-0/reel/clips"
G = "/tmp/claude-0/reel/gems33"
WORK = "/tmp/claude-0/reel/work_reel33"
STOPS = [("Lyon", 45.764, 4.8357, "right"), ("Montélimar", 44.5567, 4.7522, "right"), ("Aix-en-Provence", 43.5297, 5.4474, "down"),
         ("Cannes", 43.5528, 7.0174, "down"), ("Nice", 43.7102, 7.262, "right")]
EST = "Estimates · RoamGem's cost table\nprices of 22 Nov 2026"

LINES = [
    ("h", "Do you pay tolls in France?"),
    ("a", "Yes, on most motorways: about seven euros per hundred kilometres by car. And no vignette."),
    ("m", "A real RoamGem trip: Lyon to Nice, in four days."),
    ("d1", "Day one drives south from Lyon."),
    ("w", "And on day one, RoamGem warns you: many French cities need a Crit Air sticker."),
    ("g", "Day two's gem: Base nature du Grenouillet. Four point eight stars, a hundred and sixty-one reviews."),
    ("d3", "Day three reaches the sea at Cannes."),
    ("r", "Tolls for the whole way: about thirty-five euros. With fuel and three hotel nights: about four hundred and twenty-three."),
    ("c", "Rather skip them? RoamGem prices the toll-free route too: thirty-three euros less, three and a half hours longer."),
    ("n", "Day four ends in Nice."),
    ("x", "Which country should we check next?"),
    ("e", "RoamGem. Plan yours free."),
]
# Kokoro reads these as English words; spoken from phonemes instead.
FIXES = {"ɡɹˈɛnuːˌɪlɪt": "ɡɹənuːjˈeɪ", "kˈænz": "kˈæn", "nˈaɪs": "nˈiːs", "lˈaɪɑːn": "liːˈɔn", "kɹˈɪt ˈɛɹ": "kɹˈiːt ˈɛɹ"}

def shots(d):
    pad = 0.3
    return [
        (d["h"] + pad + 0.6, "title", {"photo": still(f"{C}/210863.mp4", 3), "top": "TOLLS IN", "bottom": "FRANCE?"}),
        (d["a"] + pad + 0.8, "list", {"title": "FRANCE", "rows": [("Yes: motorway tolls", "about €7 per 100 km by car"), ("Campervan or caravan", "x1.5: about €10.50 per 100 km"), ("No vignette", "fuel about €11.70 per 100 km on top")], "note": EST}),
        (d["m"] + pad, "map", {"places": STOPS, "upto": 4, "title": "4 DAYS", "final": True, "by": "car"}),
        (d["d1"] + pad + 0.5, "clips", {"list": [(f"{C}/1101.mp4", 1), (f"{C}/47901.mp4", 2)]}),
        (d["w"] + pad + 0.8, "list", {"title": "DAY 1 · A WARNING", "rows": [("Crit’Air sticker", "many French cities need one")], "note": "As the trip shows it: \"France: many cities\nneed a Crit’Air sticker.\""}),
        (d["g"] + pad + 0.6, "gem", {"photo": Image.open(f"{G}/g2big.jpg").convert("RGB"), "name": "Base nature du Grenouillet", "rating": "★ 4.8 · 161 Google reviews", "credit": "Photo: Google Maps", "n": 1, "heading": "GEM · DAY 2"}),
        (d["d3"] + pad + 0.4, "clip", {"src": f"{C}/279893.mp4", "start": 2, "x": 0.5, "label": "Day 3 | Cannes"}),
        (d["r"] + pad + 0.8, "receipt", {"title": "LYON TO NICE", "rows": [("Fuel", "€57.91"), ("Tolls", "€34.65"), ("3 hotel nights", "€330")], "total": "€422.56", "note": "Estimates · hotel €110 a night, the app's average"}),
        (d["c"] + pad + 0.6, "vehicles", {"title": "TOLLS OR NOT?", "rows": [("Fastest route", 92.56), ("Toll-free route", 59.56)], "note": "Fuel + tolls · toll-free about 3 h 36 min longer\nWith Plus: switch your trip to it in one tap"}),
        (d["n"] + pad + 0.6, "clips", {"list": [(f"{C}/210863.mp4", 1), (f"{C}/33280.mp4", 4)], "label": "Day 4 | Nice"}),
        (d["x"] + pad + 0.5, "clip", {"src": f"{C}/80422.mp4", "start": 3, "x": 0.5}),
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
    dst = "/home/user/roamgem-social/roamgem_reel33_tolls_france.mp4"
    encode_narrated(frames, total, voice, dst)  # runs productions/master.py: -14 LUFS, <= -1.5 dBTP
    write_srt(LINES, starts, dur, dst[:-4] + ".srt")
    print(f"{total:.1f} s -> {dst}")
