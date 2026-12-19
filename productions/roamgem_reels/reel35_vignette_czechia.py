"""RoamGem reel 35 = "RoamGem 33" (19 Dec): one question, one answer. "Do you need a vignette in Czechia?"
The short yes/no country question is the best-performing RoamGem format (Norway 237 views, Switzerland 204, Austria
194); Czechia is new as a question (Austria, Switzerland, Norway, Hungary, Germany, Slovenia were RoamGem 5, 7, 11, 25,
27, 29; the electric reel, RoamGem 19, only counted the Czech vignette in its Cologne to Prague total). Opens on the
red title card (the default from 17 Dec, SERIES.md opening-test result): VIGNETTE IN / CZECHIA? over a still of
Prague. RoamGem is live, so the end card says "PLAN YOURS FREE · roamgem.com" (reelkit END_LIVE).

The rule and the amounts, only from RoamGem's own data:
- roadgem backend/src/costs/tables.ts (updated 2026-11-22): vignettes.CZ = { label: 'Czech 10-day vignette', price: 12.5 };
  no CZ entry in tollPerKm (no per-km tolls counted), no CZ warning; fuel CZ petrol €1.50, diesel €1.45, charging
  €0.45 a kWh.
- https://roamgem.com/api/road-costs/country/czechia (read 19 Dec): vignette {"label": "Czech 10-day vignette",
  "price": 12.5}, "tollPerKm": 0, "warning": false, per100 car: fuel 9.75 + vignette 12.5 = 22.25; prices from
  22 November 2026.
Nothing else is said about Czechia's rules (no fines, no e-vignette, no other durations: the table has none).

Real RoamGem trip planned 19 Dec with POST roamgem.com/api/trips/generate: "Prague, Czechia" to "Český Krumlov,
Czechia" by car in 3 days (12-14 May 2027, hotels, 2 travellers), trip cmxtvo2e8002612sffao5r8h7 (GET /api/trips/<id>
read 19 Dec). Stops Prague (50.0755, 14.4378), Český Krumlov (48.8127, 14.3175); 172 km. Itinerary as the app wrote
it: day 1 "Depart Prague and drive south on D1/E55 toward Tábor" (notes: "toll vignette required"), Hluboká, arrive in
Český Krumlov; day 2 the castle tour, Blanský Les; day 3 in Český Krumlov.
One leg: Prague-Český Krumlov fuel €16.77 + Czech 10-day vignette €12.50 = €29.27; tolls €0.
2 hotel nights at the app's average €110 = €220; whole trip €249.27 (the trip's totalCost 249).
Gems as the app shows them: Naučná stezka Olšina (day 2, ★ 4.7, 1,915 Google reviews, Polná na Šumavě-Horní Planá;
photo Google Maps via RoamGem's /api/photos) and State Castle & Chateau Český Krumlov (day 3, ★ 4.8, 29,210; photo
Google Maps, also the Krumlov shot: Pixabay has no Český Krumlov clip). Not shown: Řehenický Dvorek (day 1, 5.0 / 47):
its photo is a garden with a sauna and yurts, so calling it a sight would mislead.
Feature (not in a reel before): the activity book for the kids (en.json kidsBook.*: "A printable book of about
{{pages}} pages made from this route: car bingo with what you really pass, colouring pages of the stops, a map to tick
off, a quiz about the trip and a certificate. For children aged 4 to 10." kidsBook.freePlus "Free with RoamGem Plus.");
GET /api/trips/<id>/kids-book read 19 Dec: pages 16; the three pages shown are this trip's real preview pages from
POST /api/trips/<id>/kids-book/preview (cover "Prague → Český Krumlov", car bingo with a "Vignette sticker" square,
"Colour Český Krumlov"), marked PREVIEW by the app. The price (€3.99) is not said: en.json kidsBook.soon says payments
open soon.
Footage: Pixabay (Pixabay Content License). Labelled only where the tags name the place: Prague 158259 (Charles Bridge,
tags Prague; also the title still), 8406 (Prague Castle and Charles Bridge, tags Prague). Unlabelled: motorway POV
1101, a Czech town and fields from the air 324865 (tags czech), a Czech forest river 172220 (tags czech republic)."""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from PIL import Image, ImageDraw, ImageOps
import reelkit
from reelkit import (CREAM, INK, INTER, BEBAS, RED, W, H, END_LIVE, ease, encode_narrated, font, narrate_lines,
                     render_frames, speak_fixed, still, write_srt)

C = "/tmp/claude-0/reel/clips"
G = "/tmp/claude-0/reel/gems35"
B = "/tmp/claude-0/reel/cz35"
WORK = "/tmp/claude-0/reel/work_reel35"
STOPS = [("Prague", 50.0755, 14.4378, "up"), ("Český Krumlov", 48.8127, 14.3175, "down")]
EST = "Estimates · RoamGem's cost table\nprices of 22 Nov 2026"

LINES = [
    ("h", "Do you need a vignette to drive in Czechia?"),
    ("a", "Yes. Ten days cost about twelve euros fifty. And no tolls per kilometre on top."),
    ("m", "A real RoamGem trip: Prague to Český Krumlov. Three days."),
    ("d1", "Day one starts in Prague."),
    ("v", "And RoamGem puts the vignette right in day one's costs: twelve fifty, next to the fuel."),
    ("g", "Day two's gem: the Olšina nature trail. Four point seven stars on Google."),
    ("k", "And day three: the castle of Český Krumlov."),
    ("r", "Fuel, the vignette and two hotel nights: about two hundred and forty-nine euros for the whole trip."),
    ("b", "Kids in the back? RoamGem makes an activity book from your route: car bingo, colouring pages of your stops, a quiz. Free with Plus."),
    ("x", "Which country should we check next?"),
    ("e", "RoamGem. Plan yours free."),
]
# Kokoro says "KRUM-luv" and "AHL-shi-nuh"; spoken from phonemes: KROOM-lof, OL-shi-na.
FIXES = {"kɹˈʌmlʌv": "kɹˈuːmlɔf", "ˈɑːlʃɪnə": "ˈɔlʃɪnɑ"}


def book_card(t):
    """The activity book: this trip's three real preview pages (as the app makes them), fanned out on the paper colour."""
    im = Image.new("RGB", (W, H), CREAM); d = ImageDraw.Draw(im)
    d.text((W // 2, 250), "ACTIVITY BOOK", font=font(BEBAS, 130), fill=RED, anchor="mm")
    d.text((W // 2, 345), "for the kids, made from your route", font=font(INTER.format("Medium"), 44), fill=INK, anchor="mm")
    spots = [(-9, 250, 900), (0, 540, 860), (9, 830, 900)]  # angle, centre x, centre y
    for i, (ang, cx, cy) in enumerate(spots):
        k = ease((t - 0.15 - i * 0.35) / 0.4)
        if k <= 0: continue
        page = Image.open(f"{B}/kb{i}.png").convert("RGB")
        page = ImageOps.contain(page, (470, 665))
        fr = Image.new("RGB", (page.width + 16, page.height + 16), (200, 192, 178)); fr.paste(page, (8, 8))
        fr = fr.convert("RGBA").rotate(ang * k, expand=True, resample=Image.BICUBIC)
        im.paste(fr, (cx - fr.width // 2, int(cy - fr.height // 2 + 140 * (1 - k))), fr)
    d.text((W // 2, 1400), "Car bingo · colouring pages · a quiz", font=font(INTER.format("Bold"), 50), fill=INK, anchor="mm")
    d.text((W // 2, 1480), "About 16 pages to print · ages 4 to 10", font=font(INTER.format("Medium"), 42), fill=INK, anchor="mm")
    d.text((W // 2, 1580), "Free with RoamGem Plus", font=font(INTER.format("Bold"), 50), fill=RED, anchor="mm")
    d.text((W // 2, 1680), "Real preview pages of this trip's book", font=font(INTER.format("Medium"), 34), fill=(110, 105, 95), anchor="mm")
    return im


# reelkit's render_frames draws every unknown kind as the end card; a dict tagline marks the book card instead.
_end = reelkit.end_card
reelkit.end_card = lambda t, tagline=None: book_card(t) if isinstance(tagline, dict) else _end(t, tagline)


def shots(d):
    pad = 0.3
    krumlov = Image.open(f"{G}/krumlov.jpg").convert("RGB")
    return [
        (d["h"] + pad + 0.6, "title", {"photo": still(f"{C}/158259.mp4", 3), "top": "VIGNETTE IN", "bottom": "CZECHIA?"}),
        (d["a"] + pad + 0.7, "list", {"title": "CZECHIA", "rows": [("Yes: a vignette", "Czech 10-day vignette, about €12.50"), ("No tolls per km", "none on top in RoamGem's cost table")], "note": EST}),
        (d["m"] + pad, "map", {"places": STOPS, "upto": 1, "title": "3 DAYS", "final": True, "by": "car"}),
        (d["d1"] + pad + 0.4, "clips", {"list": [(f"{C}/158259.mp4", 2), (f"{C}/8406.mp4", 3)], "label": "Day 1 | Prague"}),
        (d["v"] + pad + 0.7, "receipt", {"title": "DAY 1 COSTS", "rows": [("Fuel", "€16.77"), ("Czech vignette", "€12.50")], "total": "€29.27", "note": "The vignette once, on the day you enter · estimates"}),
        (d["g"] + pad + 0.6, "gem", {"photo": Image.open(f"{G}/g2.jpg").convert("RGB"), "name": "Naučná stezka Olšina", "rating": "★ 4.7 · 1,915 Google reviews", "credit": "Photo: Google Maps", "n": 1, "heading": "GEM · DAY 2"}),
        (d["k"] + pad + 0.6, "gem", {"photo": krumlov, "name": "Český Krumlov Castle", "rating": "★ 4.8 · 29,210 Google reviews", "credit": "Photo: Google Maps", "n": 2, "heading": "DAY 3"}),
        (d["r"] + pad + 0.7, "receipt", {"title": "PRAGUE TO KRUMLOV", "rows": [("Fuel", "€16.77"), ("Vignette", "€12.50"), ("2 hotel nights", "€220")], "total": "€249.27", "note": "Estimates · hotel €110 a night, the app's average"}),
        (d["b"] + pad + 0.8, "book", {"tagline": {"book": True}}),
        (d["x"] + pad + 0.4, "clips", {"list": [(f"{C}/1101.mp4", 1), (f"{C}/324865.mp4", 4), (f"{C}/172220.mp4", 3)]}),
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
    dst = "/home/user/roamgem-social/roamgem_reel35_vignette_czechia.mp4"
    encode_narrated(frames, total, voice, dst)  # runs productions/master.py: -14 LUFS, <= -1.5 dBTP
    write_srt(LINES, starts, dur, dst[:-4] + ".srt")
    print(f"{total:.1f} s -> {dst}")
