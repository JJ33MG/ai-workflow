"""RoamGem reel 23 = "RoamGem 21" (13 Dec): photo challenges. Hook: a short question everyone has an opinion on, about
the photo you would take: Ronda's bridge, from the top or from below? Opening test day 4: this reel opens on its most
striking moving shot (Ronda's Puente Nuevo from the air) with the question big over it; the other reel today (RoamGem
20, reel22) opens on the red title card.

A real RoamGem trip planned on 13 Dec: Seville to Granada by car in 3 days (11-13 May 2027, hotels), trip
cmxlb5cm100dcaotm9tkapuh0. Stops Seville, Ronda, Antequera, Granada; nights Ronda and Antequera (2 nights).
Costs from the trip (prices of 2026-11-22): fuel €12.80 + €8.46 + €10.48 = €31.74, Spanish tolls €2.54 + €1.68 +
€2.08 = €6.30; no vignettes; 2 hotel nights at the app's average €110 = €220; whole trip €258.04 (the trip's
totalCost 258; Jarne's rule: a trip price always includes the nights).
Gems as the app shows them: El Tajo de Ronda (day 1, 4.8, 4,618 Google reviews, photo from Google Maps) and El Torcal
de Antequera (day 2, 4.8, 11,682 Google reviews, photo from Google Maps).
Feature: photo challenges, as the app really does it (checked 13 Dec in roadgem frontend + backend, and in the live
bundle on roamgem.com): every gem on a trip has "Post a photo here" (TripResultsPage) -> the gem's page shows "Photo
challenge, 50 points" with one challenge sentence for that gem (written once and kept, routes/play.ts /challenge) and
"A normal photo here is 10 points. The challenge counts only when you are at the gem." (en.json pm.*); "Take the
photo", tick "This photo does the challenge", send; the location is checked: a challenge counts only within 300 m of
the gem (community/rules.ts SPOT_METRES, service.ts); every photo gets a quick automatic check, and when the challenge
is not plainly done the photo still counts as a normal photo (review 'approve_photo', 10 points); points put you on
the explorers board, "The best explorer of each month wins a year of RoamGem Plus." (en.json ex.prize).
No challenge sentence is shown on screen: we did not read a real one for these gems, so none is invented.
Footage: Pixabay (Pixabay Content License). Labelled only where the tags name the place: Ronda 119186 (tags Ronda,
Puente Nuevo), 366086 (tags ronda), Seville 272166 (tags Seville, Giralda), Granada / Alhambra 126865, 126867 (tags
Alhambra, Granada). Unlabelled: Andalusian olive grove 37647, Granada panorama 126868."""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from PIL import Image, ImageDraw, ImageOps
import reelkit
from reelkit import (CREAM, GREEN, INK, INTER, BEBAS, RED, W, H, WHITE, ease, encode_narrated, font, narrate_lines,
                     render_frames)

C = "/tmp/claude-0/reel/clips"
G = "/tmp/claude-0/reel/gems23"
WORK = "/tmp/claude-0/reel/work_reel23"
STOPS = [("Seville", 37.3891, -5.9845, "up"), ("Ronda", 36.7461, -5.1611, "down"), ("Antequera", 37.0203, -4.5613, "up"),
         ("Granada", 37.1773, -3.5986, "up")]

def challenge_card(photo, name, t):
    """The gem's page as the app builds it: the gem, the panel "Photo challenge, 50 points", the app's note, then the
    tick "This photo does the challenge" and +50. A drawing of the idea, not a screenshot; no challenge sentence invented."""
    im = Image.new("RGB", (W, H), GREEN); d = ImageDraw.Draw(im)
    d.text((W // 2, 250), "PHOTO CHALLENGE", font=font(BEBAS, 140), fill=CREAM, anchor="mm")
    page = Image.new("RGB", (880, 1120), CREAM); pd = ImageDraw.Draw(page)
    page.paste(ImageOps.fit(photo, (800, 440)), (40, 40))
    pd.text((440, 545), name, font=font(INTER.format("Bold"), 56), fill=INK, anchor="mm")
    pd.rounded_rectangle([40, 610, 840, 840], radius=22, fill=WHITE, outline=(205, 190, 165), width=3)
    pd.text((80, 670), "Photo challenge, 50 points", font=font(INTER.format("SemiBold"), 46), fill=INK, anchor="lm")
    pd.text((80, 745), "A normal photo here is 10 points.", font=font(INTER.format("Medium"), 34), fill=(110, 105, 95), anchor="lm")
    pd.text((80, 795), "The challenge counts only at the gem.", font=font(INTER.format("Medium"), 34), fill=(110, 105, 95), anchor="lm")
    if t > 0.9:  # the tick
        pd.rounded_rectangle([80, 900, 140, 960], radius=10, outline=INK, width=5)
        k = ease((t - 0.9) / 0.25)
        if k > 0: pd.line([(92, 930), (108, 948), (92 + 40 * k, 948 - 40 * k)], fill=RED, width=9, joint="curve")
        pd.text((170, 930), "This photo does the challenge", font=font(INTER.format("Medium"), 40), fill=INK, anchor="lm")
    im.paste(page, ((W - 880) // 2, 380))
    if t > 1.6:  # +50 lands
        k = ease((t - 1.6) / 0.3)
        st = Image.new("RGBA", (360, 220), (0, 0, 0, 0)); sd = ImageDraw.Draw(st)
        sd.rounded_rectangle([8, 8, 352, 212], radius=30, outline=RED + (240,), width=12)
        sd.text((180, 115), "+50", font=font(BEBAS, 170), fill=RED + (240,), anchor="mm")
        sc = 1.5 - 0.5 * k
        st = st.resize((int(360 * sc), int(220 * sc))).rotate(-10, expand=True, resample=Image.BICUBIC)
        im.paste(st, (W - 120 - st.width // 2 - 140, 1470 - st.height // 2), st)
    d.text((W // 2, 1700), "Under every gem: Post a photo here.", font=font(INTER.format("Medium"), 42), fill=CREAM, anchor="mm")
    return im

# render_frames knows the kit's cards; this reel adds its own one through the "passport" slot's place in the chain.
_orig_passport = reelkit.passport_card
def _card(photo, name, line, t):
    return challenge_card(photo, name, t) if line == "challenge" else _orig_passport(photo, name, line, t)
reelkit.passport_card = _card

LINES = [
    ("h", "Ronda's bridge. Your photo: from the top, or from below?"),
    ("m", "A real RoamGem trip: Seville to Granada, three days."),
    ("s", "Day one starts in Seville."),
    ("r", "Then up into the mountains, to Ronda."),
    ("g", "Where RoamGem found El Tajo de Ronda. Four point eight stars on Google."),
    ("c", "And every gem has its own photo challenge. Fifty points."),
    ("p", "A normal photo is ten. The challenge counts only at the gem itself."),
    ("t", "Day two: El Torcal. Four point eight stars, too."),
    ("a", "Day three: Granada, and the Alhambra."),
    ("x", "So: from the top, or from below? Where's your photo?"),
    ("e", "RoamGem. Coming soon."),
]

def shots(d):
    pad = 0.45
    tajo = Image.open(f"{G}/g1.jpg").convert("RGB")
    return [
        (d["h"] + pad + 0.5, "clip", {"src": f"{C}/119186.mp4", "start": 1, "x": 0.38, "hook": ["YOUR PHOTO:", "TOP OR BELOW?"], "hook_y": 1240}),
        (d["m"] + pad, "map", {"places": STOPS, "upto": 3, "title": "3 DAYS", "final": True, "by": "car"}),
        (d["s"] + pad + 0.6, "clip", {"src": f"{C}/272166.mp4", "start": 6, "x": 0.55, "label": "Day 1 | Seville"}),
        (d["r"] + pad + 0.4, "clip", {"src": f"{C}/366086.mp4", "start": 2, "x": 0.5, "label": "Day 1 | Ronda"}),
        (d["g"] + pad + 0.6, "gem", {"photo": tajo, "name": "El Tajo de Ronda", "rating": "★ 4.8 · 4,618 Google reviews", "credit": "Photo: Google Maps", "n": 1, "heading": "GEM · DAY 1"}),
        (d["c"] + pad + 0.6, "passport", {"photo": tajo, "name": "El Tajo de Ronda", "line": "challenge"}),
        (d["p"] + pad + 0.6, "list", {"title": "HOW IT COUNTS", "rows": [("Normal photo", "10 points"), ("At the gem itself", "Within 300 m, location checked"), ("A quick automatic check", "Not done? Still 10 points")], "note": "Best explorer of the month:\na year of RoamGem Plus"}),
        (d["t"] + pad + 0.6, "gem", {"photo": Image.open(f"{G}/g2.jpg").convert("RGB"), "name": "El Torcal de Antequera", "rating": "★ 4.8 · 11,682 Google reviews", "credit": "Photo: Google Maps", "n": 2, "heading": "GEM · DAY 2"}),
        (d["a"] + pad + 0.6, "clips", {"list": [(f"{C}/126865.mp4", 3), (f"{C}/126867.mp4", 4)], "label": "Day 3 | Granada"}),
        (d["x"] + pad, "clips", {"list": [(f"{C}/119186.mp4", 20), (f"{C}/366087.mp4", 6)]}),
        (d["e"] + pad + 1.2, "end", {}),
    ]

if __name__ == "__main__":
    dur = narrate_lines(LINES, WORK)
    plan = shots(dur)
    frames, total = render_frames(plan, WORK)
    t, voice = 0.0, []
    for (k, _), (secs, _, _) in zip(LINES, plan):
        voice.append((f"{WORK}/{k}.mp3", t + (0.1 if k == "h" else 0.25))); t += secs
    dst = "/home/user/roamgem-social/roamgem_reel23_photo_challenges.mp4"
    encode_narrated(frames, total, voice, dst + ".tmp.mp4")
    # The voice/bed mix peaks near -0.5 dBTP; the video check wants a true peak at or under -1 dBTP: limit at -2 dBFS.
    import subprocess
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", dst + ".tmp.mp4", "-c:v", "copy", "-af", "alimiter=limit=0.79:level=false",
                    "-c:a", "aac", "-b:a", "192k", "-aac_pns", "0", "-aac_tns", "0", dst], check=True)
    os.remove(dst + ".tmp.mp4")
    print(f"{total:.1f} s -> {dst}")
