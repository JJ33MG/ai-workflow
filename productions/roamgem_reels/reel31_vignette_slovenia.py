"""RoamGem reel 31 = "RoamGem 29" (17 Dec): one question, one answer. "Do you need a vignette in Slovenia?"
The yes/no vignette question is the best-performing RoamGem format (Norway 237 views, Switzerland 204, Austria 194);
Slovenia is new as a question (Austria, Switzerland, Norway, Hungary, Germany were RoamGem 5, 7, 11, 25, 27; the
Lake Bled reel, RoamGem 14, only showed the Slovenian vignette on the way). Opens on the red title card (the default
from 17 Dec, SERIES.md opening-test result): VIGNETTE IN / SLOVENIA? over a still of Ljubljana's river. RoamGem is
live, so the end card says "PLAN YOURS FREE · roamgem.com" (reelkit END_LIVE).

The rule and the amounts, only from RoamGem's own data:
- roadgem backend/src/costs/tables.ts (updated 2026-11-22): vignettes.SI = { label: 'Slovenian 7-day vignette', price: 16 };
  no SI entry in tollPerKm (no per-km tolls counted), no SI entry in warnings; fuel SI petrol €1.50, diesel €1.48,
  charging €0.45 a kWh. en.json vignette.SI "Slovenian 7-day vignette".
- https://roamgem.com/api/road-costs/country/slovenia (read 17 Dec): vignette {"label": "Slovenian 7-day vignette",
  "price": 16}, "tollPerKm": 0, "warning": false, prices from 22 November 2026.
- On a trip: backend/src/costs/costs.ts buys each country's vignette once, on the first leg in that country; the trip's
  day costs list it (as in RoamGem 25, Hungary).
Nothing else is said about Slovenia's rules (no fines, no e-vignette, no other durations: the table has none).

Real RoamGem trip planned 17 Dec with POST roamgem.com/api/trips/generate: "Ljubljana, Slovenia" to "Piran, Slovenia"
by car in 3 days (12-14 May 2027, hotels, 2 travellers), trip cmxr0txh500c267xfqc5109rs (GET /api/trips/<id> read
17 Dec). Stops Ljubljana (46.0569, 14.5058), Postojna (45.7769, 14.2131), Piran (45.5283, 13.5681); 122 km.
Itinerary as the app wrote it: day 1 "Depart Ljubljana and explore the old town", Predjama Castle, Postojna Cave;
day 2 Štanjel, arrive in Piran; day 3 Tartini Square, Strunjan.
Legs: Ljubljana-Postojna fuel €4.68 + Slovenian 7-day vignette €16 = €20.68; Postojna-Piran fuel €7.22; tolls €0.
Fuel €11.90, vignette €16, 2 hotel nights at the app's average €110 = €220; whole trip €247.90 (the trip's totalCost 248).
Note: the same trip asked as "Ljubljana" to "Piran" (no country in the stop names, trip cmxr0t3no00au67xfabuzx3ln)
showed NO vignette and the default fuel price (the app could not tell the country of the stops), so it was not used.
Gem shown as the app shows it: Pekel Gorge (day 1, ★ 4.9, 114 Google reviews, Brezovica pri Borovnici, Borovnica;
photo Google Maps via RoamGem's /api/photos). Not shown: Piranski svetilnik (day 2, 4.8 / 2,888), Nature Reserve
Strunjan (day 3, 4.8 / 328).
Feature (not in a reel before): Share your trip (frontend components/trip/ShareTrip.tsx + lib/shareCard.ts; en.json
share.button "Share your trip", share.collected "{{done}} of {{total}} gems collected", share.countries,
share.plannedWith "Planned with RoamGem"): a story-size card (1080 x 1920) with the route, the gems collected, the km,
the countries (when more than one) and your invite link when you are logged in.
Footage: Pixabay (Pixabay Content License). Labelled only where the tags name the place: Ljubljana 249100 (Ljubljanica
river, tags Ljubljana, Slovenia; also the title still), 94982 (Ljubljana Castle, old town). Unlabelled: a motorway POV
1101, the sea 74888, a Slovenian river 136730 (tags slovenia), misty hills at sunrise 207782."""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from PIL import Image
from reelkit import END_LIVE, encode_narrated, narrate_lines, render_frames, speak_fixed, still, write_srt

C = "/tmp/claude-0/reel/clips"
G = "/tmp/claude-0/reel/gems31"
WORK = "/tmp/claude-0/reel/work_reel31"
STOPS = [("Ljubljana", 46.0569, 14.5058, "left"), ("Postojna", 45.7769, 14.2131, "right"), ("Piran", 45.5283, 13.5681, "down")]
EST = "Estimates · RoamGem's cost table\nprices of 22 Nov 2026"

LINES = [
    ("h", "Do you need a vignette to drive in Slovenia?"),
    ("a", "Yes. Seven days cost about sixteen euros. And no tolls per kilometre on top."),
    ("m", "A real RoamGem trip: Ljubljana to Piran, on the coast. Three days."),
    ("d1", "Day one starts in Ljubljana."),
    ("v", "And RoamGem puts the vignette right in day one's costs: sixteen euros, next to the fuel."),
    ("g", "Day one's gem: Pekel Gorge. Four point nine stars, from only one hundred and fourteen reviews."),
    ("d2", "Day two drives on to the sea."),
    ("r", "Fuel, the vignette and two hotel nights: about two hundred and forty-eight euros for the whole trip."),
    ("s", "Back home? Tap Share your trip. RoamGem makes a story card with your route, the gems you collected and the kilometres."),
    ("x", "Which country should we check next?"),
    ("e", "RoamGem. Plan yours free."),
]
# Kokoro says "PER-an"; spoken from phonemes: PEE-rahn.
FIXES = {"pˈɜːɹən": "pˈiːɹɑn"}

def shots(d):
    pad = 0.3
    return [
        (d["h"] + pad + 0.6, "title", {"photo": still(f"{C}/249100.mp4", 3), "top": "VIGNETTE IN", "bottom": "SLOVENIA?"}),
        (d["a"] + pad + 0.7, "list", {"title": "SLOVENIA", "rows": [("Yes: a vignette", "Slovenian 7-day vignette, about €16"), ("No tolls per km", "none on top in RoamGem's cost table")], "note": EST}),
        (d["m"] + pad, "map", {"places": STOPS, "upto": 2, "title": "3 DAYS", "final": True, "by": "car"}),
        (d["d1"] + pad + 0.4, "clips", {"list": [(f"{C}/249100.mp4", 6), (f"{C}/94982.mp4", 1)], "label": "Day 1 | Ljubljana"}),
        (d["v"] + pad + 0.7, "receipt", {"title": "DAY 1 COSTS", "rows": [("Fuel", "€4.68"), ("Slovenian vignette", "€16.00")], "total": "€20.68", "note": "The vignette once, on the day you enter · estimates"}),
        (d["g"] + pad + 0.6, "gem", {"photo": Image.open(f"{G}/g1.jpg").convert("RGB"), "name": "Pekel Gorge", "rating": "★ 4.9 · 114 Google reviews", "credit": "Photo: Google Maps", "n": 1, "heading": "GEM · DAY 1"}),
        (d["d2"] + pad + 0.5, "clips", {"list": [(f"{C}/1101.mp4", 1), (f"{C}/74888.mp4", 3)]}),
        (d["r"] + pad + 0.7, "receipt", {"title": "LJUBLJANA TO PIRAN", "rows": [("Fuel", "€11.90"), ("Vignette", "€16"), ("2 hotel nights", "€220")], "total": "€247.90", "note": "Estimates · hotel €110 a night, the app's average"}),
        (d["s"] + pad + 0.8, "list", {"title": "SHARE YOUR TRIP", "rows": [("A story-size card", "your route, ready for the share sheet"), ("Gems collected", "and the kilometres you drove"), ("Your invite link", "on the card when you are logged in")], "note": "A button on every trip page"}),
        (d["x"] + pad + 0.4, "clips", {"list": [(f"{C}/136730.mp4", 2), (f"{C}/207782.mp4", 4)]}),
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
    dst = "/home/user/roamgem-social/roamgem_reel31_vignette_slovenia.mp4"
    encode_narrated(frames, total, voice, dst)  # runs productions/master.py: -14 LUFS, <= -1.5 dBTP
    write_srt(LINES, starts, dur, dst[:-4] + ".srt")
    print(f"{total:.1f} s -> {dst}")
