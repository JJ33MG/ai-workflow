"""RoamGem reel 38 = "RoamGem 36" (21 Dec): one question, one answer. "Do you pay tolls in Spain?"
The short yes/no country question is the best-performing RoamGem format (Norway 239 views, Switzerland 207, Austria
199, Tolls in Italy 176); since 17 Dec the 59-61 s reels lost their views (LEARNINGS.md, 20 Dec), so this one is short:
30-38 s, one gem, the feature in one line and one screen. Spain is new as a question (tolls: Italy RoamGem 15, France
RoamGem 31; vignettes: Austria, Switzerland, Norway, Hungary, Germany, Slovenia, Czechia, Slovakia). Opens on the red
title card (the default from 17 Dec): TOLLS IN / SPAIN? over a still of Barcelona's coast (Pixabay 58398, tagged
barcelona, spain). End card "PLAN YOURS FREE · roamgem.com" (reelkit END_LIVE).

The rule and the amounts, only from RoamGem's own data:
- roadgem backend/src/costs/tables.ts (updated 2026-11-22): tollPerKm ES 0.02 ("Average motorway toll per km driven in
  the country (part of the km is toll-free; class 1 car)"); tollFactor campervan and caravan 1.5; no ES vignette, no ES
  warning; fuel ES petrol €1.55, diesel €1.48, charging €0.45.
- https://roamgem.com/api/road-costs/country/spain (read 21 Dec): "vignette": null, "tollPerKm": 0.02, "warning": false;
  per100 car: fuel 10.08 + tolls 2 = 12.08; campervan and caravan tolls 3; text "Motorway tolls: about €2.00 per 100 km
  by car, €3.00 by campervan or with a caravan. Estimates, prices from 22 November 2026."
Nothing else is said about Spain's tolls (no road names, no toll-free stretches by name, no payment: the tables have none;
the trip's AI-written tips name AP-7 tolls of €25-30, which is not RoamGem's cost table, so it is not used).

Real RoamGem trip planned 21 Dec with POST roamgem.com/api/trips/generate: "Barcelona, Spain" to "Valencia, Spain" by car
in 3 days (12-14 May 2027, hotels, 2 travellers), trip cmxwqlph60094a3uvdo98uafb (GET /api/trips/<id> read 21 Dec).
Stops Barcelona (41.3851, 2.1734), Tarragona (41.1189, 1.2445), Valencia (39.4699, -0.3763); 356 km; nights Tarragona
and Valencia. Costs (costs.legs): leg 1 Barcelona-Tarragona fuel €9.87 + tolls €1.96 = €11.83; leg 2 Tarragona-Valencia
fuel €25.99 + tolls €5.16 = €31.15. Fuel €35.86, tolls €7.12; 2 hotel nights at the app's average €110 = €220; whole
trip €262.98 (the trip's totalCost 263).
Gem as the app shows it: La Foradada del Montsià (day 2, viewpoint, ★ 4.8, 337 Google reviews, "Freginals, 43540,
Tarragona, Spain"; photo Google Maps via RoamGem's /api/photos, maxwidth 1600: the view from under the rock over the
coast). Not shown: Museu del Cau Ferrat (day 1, 4.7 / 1,735, a museum; Commons photo of a square) and Parròquia de Sant
Nicolau (day 3, 4.7 / 14,953: famous, not hidden).
Feature (not in a reel before): the planner's filters (en.json planner.allFilters "All filters", filterGroup.* and
filter.*; frontend lib/tripPlan.ts FILTER_GROUPS: 24 filters in 5 groups, e.g. "With a dog", "Beaches and lakes",
"Step-free"; components/planner/FiltersSheet.tsx, no Plus gate). The card is a drawing of the sheet, not a screenshot.
Footage: Pixabay (Pixabay Content License). Labelled only where the tags name the place: Barcelona 58398 (coast from the
air, tags barcelona, spain; also the title still and the thumbnail), Valencia 198062 (City of Arts and Sciences, tags
Valencia, Spain). Unlabelled: a mountain motorway in Spain 207698 (tags Spain, no place)."""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from PIL import Image, ImageDraw
import reelkit
from reelkit import (CREAM, GREEN, INK, INTER, BEBAS, RED, WHITE, W, H, END_LIVE, ease, encode_narrated, font,
                     narrate_lines, render_frames, speak_fixed, still, write_srt)

C = "/tmp/claude-0/reel/clips"
G = "/tmp/claude-0/reel/gems38"
WORK = "/tmp/claude-0/reel/work_reel38"
EST = "Estimates · RoamGem's cost table\nprices of 22 Nov 2026"

LINES = [
    ("h", "Do you pay tolls in Spain?"),
    ("a", "Yes, on some motorways: about two euros per hundred kilometres."),
    ("m", "A real trip: Barcelona to Valencia."),
    ("f", "Tell RoamGem how you travel: with a dog, beaches, step-free."),
    ("g", "Day two's gem: a viewpoint high above the coast. Four point eight on Google."),
    ("r", "Fuel, tolls, two hotel nights: about two hundred and sixty-three euros."),
    ("e", "RoamGem. Plan yours free."),
]
FIXES = {}

# The planner's "All filters" sheet (lib/tripPlan.ts FILTER_GROUPS, en.json filter.*): three of its five groups.
GROUPS = [
    ("Who is going", ["Family", "Friends", "Couple", "On my own", "With a dog"]),
    ("Interests", ["Old towns", "Nature", "Food and markets", "Castles", "Beaches and lakes", "Viewpoints", "Things for kids"]),
    ("Access", ["Step-free", "Short walks only", "Away from crowds"]),
]
PICKED = [("With a dog", 0.9), ("Beaches and lakes", 1.5), ("Step-free", 2.1)]


def filters_card(t):
    """All filters, drawn after the planner's sheet: the chips of three groups, three turned on one by one as they are
    said. A drawing of the idea, not a screenshot."""
    im = Image.new("RGB", (W, H), CREAM); d = ImageDraw.Draw(im)
    d.text((W // 2, 280), "ALL FILTERS", font=font(BEBAS, 140), fill=RED, anchor="mm")
    k = ease((t - 0.05) / 0.45)
    y0 = int(430 + 120 * (1 - k))
    d.rounded_rectangle([60, y0, W - 60, y0 + 1010], radius=28, fill=WHITE)
    on = {name for name, at in PICKED if t >= at}
    f = font(INTER.format("Medium"), 38)
    y = y0 + 70
    for head, chips in GROUPS:
        d.text((110, y), head, font=font(INTER.format("Bold"), 46), fill=INK, anchor="lm")
        y += 70; x = 110
        for c in chips:
            w = int(d.textlength(c, font=f)) + 56
            if x + w > W - 110: x = 110; y += 84
            sel = c in on
            d.rounded_rectangle([x, y - 33, x + w, y + 33], radius=33, fill=GREEN if sel else WHITE,
                                outline=GREEN if sel else (200, 192, 178), width=3)
            d.text((x + w // 2, y), c, font=f, fill=WHITE if sel else INK, anchor="mm")
            x += w + 18
        y += 120
    d.text((W // 2, 1560), "24 filters in the planner", font=font(INTER.format("Bold"), 46), fill=INK, anchor="mm")
    d.text((W // 2, 1625), "before RoamGem plans your trip", font=font(INTER.format("Medium"), 40), fill=INK, anchor="mm")
    return im


# reelkit's render_frames draws every unknown kind as the end card; a dict tagline marks the filters card instead.
_end = reelkit.end_card
reelkit.end_card = lambda t, tagline=None: filters_card(t) if isinstance(tagline, dict) else _end(t, tagline)


def shots(d):
    pad = 0.3
    m = d["m"] + pad + 0.3
    return [
        (d["h"] + pad + 0.5, "title", {"photo": still(f"{C}/58398.mp4", 3), "top": "TOLLS IN", "bottom": "SPAIN?"}),
        (d["a"] + pad + 0.4, "list", {"title": "SPAIN", "rows": [("Yes: tolls on some motorways", "about €2 per 100 km by car"), ("No vignette", "none in RoamGem's cost table")], "note": EST}),
        (m * 0.36, "clip", {"src": f"{C}/58398.mp4", "start": 3, "label": "Day 1 | Barcelona"}),
        (m * 0.28, "clip", {"src": f"{C}/207698.mp4", "start": 1}),
        (m * 0.36, "clip", {"src": f"{C}/198062.mp4", "start": 6, "label": "Day 3 | Valencia", "x": 0.42}),
        (d["f"] + pad + 0.5, "filters", {"tagline": {"filters": True}}),
        (d["g"] + pad + 0.3, "gem", {"photo": Image.open(f"{G}/g2.jpg").convert("RGB"), "name": "La Foradada del Montsià", "rating": "★ 4.8 · 337 Google reviews", "credit": "Photo: Google Maps", "n": 1, "heading": "GEM · DAY 2"}),
        (d["r"] + pad + 0.4, "receipt", {"title": "THE WHOLE TRIP", "rows": [("Fuel", "€35.86"), ("Tolls", "€7.12"), ("2 hotel nights", "€220")], "total": "€262.98", "note": "Estimates · hotel €110 a night, the app's average"}),
        (d["e"] + pad + 0.9, "end", {"tagline": END_LIVE}),
    ]


# Which shot each spoken line starts on (the trip line runs over the three clips, shots 2-4).
LINE_SHOT = {"h": 0, "a": 1, "m": 2, "f": 5, "g": 6, "r": 7, "e": 8}

if __name__ == "__main__":
    speak_fixed(LINES, FIXES, WORK)
    dur = narrate_lines(LINES, WORK)
    plan = shots(dur)
    frames, total = render_frames(plan, WORK)
    starts_of_shot, t = [], 0.0
    for secs, _, _ in plan: starts_of_shot.append(t); t += secs
    voice, starts = [], []
    for k, _ in LINES:
        at = starts_of_shot[LINE_SHOT[k]] + (0.1 if k == "h" else 0.25)
        voice.append((f"{WORK}/{k}.mp3", at)); starts.append(at)
    dst = "/home/user/roamgem-social/roamgem_reel38_tolls_spain.mp4"
    encode_narrated(frames, total, voice, dst)  # runs productions/master.py: -14 LUFS, <= -1.5 dBTP
    write_srt(LINES, starts, dur, dst[:-4] + ".srt")
    print(f"{total:.1f} s -> {dst}")
