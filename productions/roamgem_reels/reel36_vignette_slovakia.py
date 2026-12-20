"""RoamGem reel 36 = "RoamGem 34" (20 Dec): one question, one answer. "Do you need a vignette in Slovakia?"
The short yes/no country question is the best-performing RoamGem format (Norway 239 views, Switzerland 207, Austria
199); since 17 Dec the reels ran 59-61 s and views collapsed (LEARNINGS.md, 20 Dec), so this one is short: 30-38 s, one
gem, the feature in one line and one screen. Slovakia is new as a question (Austria, Switzerland, Norway, Hungary,
Germany, Slovenia, Czechia were RoamGem 5, 7, 11, 25, 27, 29, 33). Opens on the red title card (the default from 17 Dec):
VIGNETTE IN / SLOVAKIA? over a still of a Slovak mountain (Pixabay 314064, tagged slovakia). End card "PLAN YOURS FREE
· roamgem.com" (reelkit END_LIVE).

The rule and the amounts, only from RoamGem's own data:
- roadgem backend/src/costs/tables.ts (updated 2026-11-22): vignettes.SK = { label: 'Slovak 10-day vignette', price: 12 };
  no SK entry in tollPerKm (no per-km tolls counted), no SK warning; fuel SK petrol €1.60, diesel €1.52, charging €0.45.
- https://roamgem.com/api/road-costs/country/slovakia (read 20 Dec): vignette {"label": "Slovak 10-day vignette",
  "price": 12}, "tollPerKm": 0, "warning": false, per100 car: fuel 10.4 + vignette 12 = 22.4; prices from 22 Nov 2026.
Nothing else is said about Slovakia's rules (no fines, no e-vignette, no other durations: the table has none).

Real RoamGem trip planned 20 Dec with POST roamgem.com/api/trips/generate: "Bratislava, Slovakia" to "Štrbské Pleso,
Slovakia" by car in 3 days (12-14 May 2027, hotels, 2 travellers), trip cmxvb4lf90060uiz2o3i43x72 (GET /api/trips/<id>
read 20 Dec). Stops Bratislava (48.1486, 17.1077), Banská Bystrica (48.7355, 19.1536), Štrbské Pleso (49.1203, 20.0608);
318 km. Itinerary as the app wrote it: day 1 "Depart Bratislava and drive east on D1 toward Banská Bystrica via Zvolen"
(notes: "toll vignette required"), Banská Štiavnica, Banská Bystrica; day 2 Liptovský Mikuláš and the Liptovská Mara
reservoir, "Arrive Štrbské Pleso, walk around the alpine lake"; day 3 at Štrbské Pleso and the hike to Popradské pleso.
Costs (costs.legs): leg 1 Bratislava-Banská Bystrica fuel €21.94 + Slovak 10-day vignette €12 = €33.94; leg 2 fuel
€11.13; tolls €0. 2 hotel nights at the app's average €110 = €220; whole trip €265.07 (the trip's totalCost 265).
Gem as the app shows it: Via Ferraty na Skalke (day 2, ★ 4.9, 1,636 Google reviews, "Skalka, Kremnica"; photo Google Maps
via RoamGem's /api/photos, the rope bridge). Not shown: Devínska Kobyla Observation Tower (day 1, 4.8 / 1,176) and
Predné Solisko (day 3, 4.9 / 1,367; its photo is a mountain hut).
Feature (not in a reel before): Keep this trip (en.json keep.*: "Keep this trip", "Email me this trip", "We only use your
address to send this link, and we do not keep it.", "Save it in a free account to find it again on any device.";
frontend components/trip/KeepTrip.tsx on every trip page). The card is a drawing of that block, not a screenshot.
Footage: Pixabay (Pixabay Content License), no place labels (the trip line names the route, not the clips): Bratislava
45387 (sunset behind the Kamzík TV tower, tags Bratislava) and Tatra Mountains ridge 340065 (tags Tatra Mountains, no
country) under "Bratislava to the High Tatras"; Slovak mountain 314064 (tags slovakia) is the title still. The thumbnail
is a frame of 314064 (tagged slovakia, so the question can sit on it) with VIGNETTE IN / SLOVAKIA?."""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from PIL import Image, ImageDraw
import reelkit
from reelkit import (CREAM, GREEN, INK, INTER, BEBAS, RED, WHITE, W, H, END_LIVE, ease, encode_narrated, font,
                     narrate_lines, render_frames, speak_fixed, still, write_srt)

C = "/tmp/claude-0/reel/clips"
G = "/tmp/claude-0/reel/gems36"
WORK = "/tmp/claude-0/reel/work_reel36"
STOPS = [("Bratislava", 48.1486, 17.1077, "down"), ("Banská Bystrica", 48.7355, 19.1536, "down"),
         ("Štrbské Pleso", 49.1203, 20.0608, "up")]
EST = "Estimates · RoamGem's cost table\nprices of 22 Nov 2026"

LINES = [
    ("h", "Do you need a vignette in Slovakia?"),
    ("a", "Yes. About twelve euros for ten days. No tolls per kilometre."),
    ("m", "A real trip: Bratislava to the High Tatras."),
    ("v", "And the vignette is right in day one's costs."),
    ("g", "Day two's gem: a via ferrata. Four point nine on Google."),
    ("r", "Fuel, vignette, two hotel nights: about two hundred and sixty-five euros."),
    ("k", "Email the trip to yourself. We don't keep your address."),
    ("e", "RoamGem. Plan yours free."),
]
FIXES = {}


def keep_card(t):
    """Keep this trip, drawn after the app's block (KeepTrip.tsx, en.json keep.*): the e-mail field and Send, then the
    privacy line and the free account. A drawing of the idea, not a screenshot."""
    im = Image.new("RGB", (W, H), CREAM); d = ImageDraw.Draw(im)
    d.text((W // 2, 300), "KEEP THIS TRIP", font=font(BEBAS, 140), fill=RED, anchor="mm")
    k = ease((t - 0.1) / 0.45)
    y = int(520 + 120 * (1 - k))
    d.rounded_rectangle([90, y, W - 90, y + 760], radius=28, fill=WHITE)
    d.text((150, y + 90), "Email me this trip", font=font(INTER.format("Bold"), 54), fill=INK, anchor="lm")
    d.rounded_rectangle([150, y + 170, W - 150, y + 290], radius=16, outline=(200, 192, 178), width=4)
    typed = "you@" if t < 1.2 else "you@mail.com"
    d.text((185, y + 230), typed if t > 0.7 else "", font=font(INTER.format("Medium"), 48), fill=(110, 105, 95), anchor="lm")
    d.rounded_rectangle([150, y + 330, W - 150, y + 450], radius=16, fill=GREEN)
    d.text((W // 2, y + 390), "Send", font=font(INTER.format("Bold"), 54), fill=WHITE, anchor="mm")
    if t > 1.6:
        d.text((W // 2, y + 540), "We only use your address to send", font=font(INTER.format("Medium"), 40), fill=INK, anchor="mm")
        d.text((W // 2, y + 595), "this link, and we do not keep it.", font=font(INTER.format("Medium"), 40), fill=INK, anchor="mm")
        d.text((W // 2, y + 680), "Or save it in a free account.", font=font(INTER.format("Bold"), 40), fill=RED, anchor="mm")
    d.text((W // 2, 1560), "On every trip in RoamGem", font=font(INTER.format("Medium"), 40), fill=INK, anchor="mm")
    return im


# reelkit's render_frames draws every unknown kind as the end card; a dict tagline marks the keep card instead.
_end = reelkit.end_card
reelkit.end_card = lambda t, tagline=None: keep_card(t) if isinstance(tagline, dict) else _end(t, tagline)


def shots(d):
    pad = 0.3
    return [
        (d["h"] + pad + 0.5, "title", {"photo": still(f"{C}/314064.mp4", 4), "top": "VIGNETTE IN", "bottom": "SLOVAKIA?"}),
        (d["a"] + pad + 0.4, "list", {"title": "SLOVAKIA", "rows": [("Yes: a vignette", "Slovak 10-day vignette, about €12"), ("No tolls per km", "none on top in RoamGem's cost table")], "note": EST}),
        (d["m"] + pad + 0.3, "clips", {"list": [(f"{C}/45387.mp4", 20), (f"{C}/340065.mp4", 3)], "label": None}),
        (d["v"] + pad + 0.9, "receipt", {"title": "DAY 1 COSTS", "rows": [("Fuel", "€21.94"), ("Slovak vignette", "€12")], "total": "€33.94", "note": "The vignette once, on the day you enter · estimates"}),
        (d["g"] + pad + 0.3, "gem", {"photo": Image.open(f"{G}/g2.jpg").convert("RGB"), "name": "Via Ferraty na Skalke", "rating": "★ 4.9 · 1,636 Google reviews", "credit": "Photo: Google Maps", "n": 1, "heading": "GEM · DAY 2"}),
        (d["r"] + pad + 0.4, "receipt", {"title": "THE WHOLE TRIP", "rows": [("Fuel", "€33.07"), ("Vignette", "€12"), ("2 hotel nights", "€220")], "total": "€265.07", "note": "Estimates · hotel €110 a night, the app's average"}),
        (d["k"] + pad + 0.4, "keep", {"tagline": {"keep": True}}),
        (d["e"] + pad + 0.9, "end", {"tagline": END_LIVE}),
    ]


# Which shot each spoken line starts on.
LINE_SHOT = {"h": 0, "a": 1, "m": 2, "v": 3, "g": 4, "r": 5, "k": 6, "e": 7}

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
    dst = "/home/user/roamgem-social/roamgem_reel36_vignette_slovakia.mp4"
    encode_narrated(frames, total, voice, dst)  # runs productions/master.py: -14 LUFS, <= -1.5 dBTP
    write_srt(LINES, starts, dur, dst[:-4] + ".srt")
    print(f"{total:.1f} s -> {dst}")
