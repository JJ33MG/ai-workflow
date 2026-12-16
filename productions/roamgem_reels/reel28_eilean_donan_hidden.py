"""RoamGem reel 28 = "RoamGem 26" (16 Dec): famous or hidden? Eilean Donan Castle (the format that leads the channel:
"Famous or hidden?" 280 views, Neuschwanstein 156, Dubrovnik 91 in its first half day; see LEARNINGS.md). A new country
for the series (Scotland). Opening test, last day (16 Dec): this reel opens on the red title card (EILEAN DONAN / OR
HIDDEN?, a still of Eilean Donan Castle from Pixabay 115543); the other reel today opens on a moving shot.
RoamGem goes live on 17 Dec and this reel is posted after that, so the end card says "PLAN YOURS FREE · roamgem.com"
(reelkit END_LIVE) and the voice says "Plan yours free", not "Coming soon". The free plan is real: en.json
pricing.title "Free for your first trip", pricing.lead "Plan a whole trip for free."

A real RoamGem trip planned on 16 Dec: Inverness to Portree (Isle of Skye) by car in 3 days (15-17 Jun 2027, hotels,
2 travellers), trip cmxplg3np002uoe3vq0x1fc8z (POST roamgem.com/api/trips/generate; GET /api/trips/<id> read 16 Dec).
Stops Inverness (57.4778, -4.2247), Portree (57.4136, -6.1961); 182 km, 2.8 h. Itinerary as the app wrote it: day 1
morning "Depart Inverness and drive towards the Kyle of Lochalsh via the A82 and A87, stopping at Eilean Donan Castle";
afternoon "Cross the Skye Bridge ... on the way to Portree"; day 2 Old Man of Storr, Kilt Rock (Trotternish, Isle of Skye).
Costs from the trip (prices of 2026-11-22): fuel €20.70, no tolls, no vignettes, no warnings (RoamGem has no country
rules for the UK, so the reel names none); 2 hotel nights at the app's average €110 = €220; whole trip €240.70 (the trip's
totalCost 241).
Gem as the app shows it: Coire Lagan, Isle of Skye (day 1, ★ 5.0, 30 Google reviews, photo from Google Maps via
RoamGem's /api/photos), 57.2074, -6.2335: 23 km in a straight line from the trip's Portree stop. Other gems on the same
trip: Trotternish Ridge (5.0 / 43), Scorrybreac Trail (4.8 / 145).
Feature (not in a reel before): the Community (en.json cm.lead "Moments from travellers near real gems. Like the best,
put a gem in your trip with one tap."; add.toDay "Add to this day"; add.save "Save for my next trip"; add.saved "Saved.
We add it when you plan a trip that passes by."; add.noTrip "...we put it in the first trip you plan that passes within
15 km"; backend community/adds.ts SAVED_NEAR_KM = 15).
Footage: Pixabay (Pixabay Content License). Labelled only where the tags name the place: Scottish Highlands 175115 (a
car on a Highland road, tags Scottish Highlands), Eilean Donan Castle 115543 (tags Eilean Donan Castle), Isle of Skye
248653 (tags Isle of Skye, Quiraing). Unlabelled at the end: a Highland loch at dawn 116018, a loch 379894 (tags Scotland)."""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from PIL import Image
from reelkit import END_LIVE, encode_narrated, narrate_lines, render_frames, speak_fixed, still, write_srt

C = "/tmp/claude-0/reel/clips"
G = "/tmp/claude-0/reel/gems28"
WORK = "/tmp/claude-0/reel/work_reel28"
STOPS = [("Inverness", 57.4778, -4.2247, "up"), ("Portree", 57.4136, -6.1961, "down")]

LINES = [
    ("h", "Eilean Donan Castle. Or a mountain lake with only thirty reviews?"),
    ("m", "A real RoamGem trip: Inverness to the Isle of Skye, three days."),
    ("d1", "Day one crosses the Highlands."),
    ("f", "And stops at Eilean Donan Castle. The castle everyone has seen."),
    ("g", "But on Skye, RoamGem found Coire Lagan. Five stars, from only thirty reviews."),
    ("k", "Day two: the Isle of Skye."),
    ("r", "Fuel and two hotel nights: the whole trip, about two hundred and forty-one euros."),
    ("p", "Seen a gem in the community? Add it to a day of your trip. Or save it, and RoamGem adds it to the next trip that passes within fifteen kilometres."),
    ("x", "Famous or hidden? Which one would you pick?"),
    ("e", "RoamGem. Plan yours free."),
]
# Kokoro says "EYE-lee-an DOH-nan" and "KWAR LAG-an"; spoken from phonemes: ELL-an DON-an, KOR-a LAH-gan.
FIXES = {"ˈaɪliən dˈoʊnən": "ˈɛlən dˈɑːnən", "kwˈɑːɹ lˈæɡən": "kˈɔːɹə lˈɑːɡən"}

def shots(d):
    pad = 0.45
    return [
        (d["h"] + pad + 0.6, "title", {"photo": still(f"{C}/115543.mp4", 24), "top": "EILEAN DONAN", "bottom": "OR HIDDEN?"}),
        (d["m"] + pad, "map", {"places": STOPS, "upto": 1, "title": "3 DAYS", "final": True, "by": "car"}),
        (d["d1"] + pad + 0.4, "clip", {"src": f"{C}/175115.mp4", "start": 20, "x": 0.5, "label": "Day 1 | Scottish Highlands"}),
        (d["f"] + pad + 0.3, "clip", {"src": f"{C}/115543.mp4", "start": 22, "x": 0.5, "label": "Day 1 | Eilean Donan"}),
        (d["g"] + pad + 0.6, "gem", {"photo": Image.open(f"{G}/g1.jpg").convert("RGB"), "name": "Coire Lagan, Isle of Skye", "rating": "★ 5.0 · 30 Google reviews", "credit": "Photo: Google Maps", "n": 1, "heading": "HIDDEN · ONLY 30 REVIEWS"}),
        (d["k"] + pad + 0.5, "clip", {"src": f"{C}/248653.mp4", "start": 30, "x": 0.45, "label": "Day 2 | Isle of Skye"}),
        (d["r"] + pad + 0.6, "receipt", {"title": "INVERNESS TO SKYE", "rows": [("Fuel", "€20.70"), ("2 hotel nights", "€220")], "total": "€240.70", "note": "Estimates · hotel €110 a night, the app's average"}),
        (d["p"] + pad + 0.8, "list", {"title": "SAVE A GEM", "rows": [("Moments from travellers", "photos near real gems"), ("Add to this day", "put the gem in your trip"), ("Save for my next trip", "joins when your road passes within 15 km")], "note": "On RoamGem's Community page"}),
        (d["x"] + pad, "clips", {"list": [(f"{C}/116018.mp4", 10), (f"{C}/379894.mp4", 2)]}),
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
    dst = "/home/user/roamgem-social/roamgem_reel28_eilean_donan_hidden.mp4"
    encode_narrated(frames, total, voice, dst)  # runs productions/master.py: -14 LUFS, <= -1.5 dBTP
    write_srt(LINES, starts, dur, dst[:-4] + ".srt")
    print(f"{total:.1f} s -> {dst}")
