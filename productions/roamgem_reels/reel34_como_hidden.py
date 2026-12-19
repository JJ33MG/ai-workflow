"""RoamGem reel 34 = "RoamGem 32" (19 Dec): famous or hidden? Lake Como (Italy), the format that leads the channel
("Famous or hidden?" 280 views, Neuschwanstein 156; see LEARNINGS.md). Opening: the red title card (the default from
17 Dec, SERIES.md): LAKE COMO / OR HIDDEN? over a still of Pixabay 67198 (tagged Lake Como). RoamGem is live, so the end
card says "PLAN YOURS FREE · roamgem.com" (reelkit END_LIVE).

A real RoamGem trip planned on 19 Dec: Milan, Italy to Bellagio, Italy by car in 3 days (19-21 May 2027, hotels,
2 travellers), trip cmxtvoile002n12sfn0x9ahfy (POST roamgem.com/api/trips/generate; GET /api/trips/<id> read 19 Dec).
Stops Milan (45.4654, 9.1859), Como (45.808, 9.0852), Bellagio (45.9867, 9.2619); 84 km, Italy only. Itinerary as the
app wrote it: day 1 Milan (Brera) to Como via Cernobbio; day 2 "Depart Como and drive along Lake Como's western shore via
SS340", stops at Argegno and Lenno, evening Bellagio; day 3 Bellagio, Villa Melzi gardens, a ferry hop.
Costs from the trip (prices of 2026-11-22): day 1 fuel €5.73 + tolls €2.94 = €8.67 with the warning "Italy: old town
centres are ZTL zones; driving in brings a fine."; day 2 fuel €4.10 + tolls €2.10 = €6.20 with the warning "This day takes
a ferry. Ferry fares are not included in this estimate; book ahead in summer."; fuel €9.83, tolls €5.04, no vignettes;
2 hotel nights at the app's average €110 = €220; whole trip €234.87 (the trip's totalCost 235; Jarne's rule: the price
includes the nights), ferry fares not included.
Gem as the app shows it (day 2): Passo Agueglio, Esino Lario, viewpoint, ★ 4.8, 259 Google reviews, 46.0051, 9.3210:
5.0 km in a straight line from the Bellagio stop, across the lake (photos from Google Maps via RoamGem's /api/photos:
Lake Como seen from the pass). Other gems on the trip: Alfa Romeo Museum (day 1, 4.8 / 13,344), Villa Fogazzaro Roi
(day 3, 4.8 / 1,382); 8 more locked for the free plan.
Feature (not in a reel before as its own subject): the warnings under each day's costs, en.json costs.warnings IT
("Italy: old town centres are ZTL zones; driving in brings a fine.") and FERRY ("This day takes a ferry. Ferry fares are
not included in this estimate; book ahead in summer.").
Footage (Pixabay Content License, all by mariancroitoru): 67198 (tagged Bellagio, Lake Como; it shows Varenna, so it is
labelled only "Lake Como"), 67201 (tagged Lake Como, Varenna), 67199 (tagged Lake Como), 67200 (lake village, no label)."""
import os, subprocess, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from PIL import Image, ImageDraw, ImageFilter, ImageOps
from reelkit import (END_LIVE, FPS, H, INTER, W, WHITE, encode_narrated, font, narrate_lines, render_frames,
                     speak_fixed, still, write_srt)

C = "/tmp/claude-0/reel/clips"
G = "/tmp/claude-0/reel/gems34"
WORK = "/tmp/claude-0/reel/work_reel34"
STOPS = [("Milan", 45.4654, 9.1859, "down"), ("Como", 45.808, 9.0852, "left"), ("Bellagio", 45.9867, 9.2619, "right")]

LINES = [
    ("h", "Lake Como. Or a mountain pass with only two hundred and fifty-nine reviews?"),
    ("m", "A real RoamGem trip: Milan to Bellagio, three days."),
    ("f", "Day two: along Lake Como. The lake everyone has seen."),
    ("g", "But on day two, RoamGem found Passo Agueglio. Four point eight stars, from only two hundred and fifty-nine reviews."),
    ("k", "The same lake, from high above. Five kilometres from Bellagio, across the water."),
    ("v", "Every day's costs come with warnings. Italy's old towns are Z T L zones: drive in, and you get a fine. And day two takes a ferry. Its fare is not included."),
    ("r", "Fuel, tolls and two hotel nights: the whole trip, about two hundred and thirty-five euros."),
    ("x", "Famous or hidden? Which one would you pick?"),
    ("e", "RoamGem. Plan yours free."),
]
# Kokoro says "kuh-MOH", "bel-AH-jee-oh", "PASS-oh AYG-lee-oh"; fixed phonemes: KOH-moh, bel-AH-joh, PAH-soh ah-GWEL-yoh.
FIXES = {"kəmˈoʊ": "kˈoʊmoʊ", "bɛlˈɑːdʒɪˌoʊ": "bɛlˈɑːdʒoʊ", "pˈæsoʊ ˈeɪɡɡlɪˌoʊ": "pˈɑːsoʊ ɑːɡwˈɛljoʊ"}


def kenburns(photo_path, out_mp4, secs, credit="Photo: Google Maps", z0=1.0, z1=1.12, centering=(0.5, 0.5)):
    """A real photo as a slow zoom (the gem has no clip), 1080x1920, with its credit on it."""
    if os.path.exists(out_mp4): return out_mp4
    tmp = out_mp4[:-4] + "_f"; os.makedirs(tmp, exist_ok=True)
    base = ImageOps.fit(Image.open(photo_path).convert("RGB"), (W, H), centering=centering)
    n = int(secs * FPS)
    for i in range(n):
        z = z0 + (z1 - z0) * i / max(1, n - 1)
        cw, ch = W / z, H / z
        x0, y0 = (W - cw) / 2, (H - ch) / 2
        im = base.resize((W, H), Image.BICUBIC, box=(x0, y0, x0 + cw, y0 + ch))
        sh = Image.new("RGBA", (W, H), (0, 0, 0, 0)); sd = ImageDraw.Draw(sh)
        f = font(INTER.format("SemiBold"), 34)
        sd.text((W // 2 + 2, 1745 + 2), credit, font=f, fill=(0, 0, 0, 200), anchor="mm")
        im = Image.alpha_composite(im.convert("RGBA"), sh.filter(ImageFilter.GaussianBlur(4)))
        ImageDraw.Draw(im).text((W // 2, 1745), credit, font=f, fill=WHITE, anchor="mm")
        im.convert("RGB").save(f"{tmp}/{i:05d}.jpg", quality=92)
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-framerate", str(FPS), "-i", f"{tmp}/%05d.jpg", "-c:v", "libx264",
                    "-pix_fmt", "yuv420p", "-crf", "16", out_mp4], check=True)
    return out_mp4


def shots(d):
    pad = 0.45
    os.makedirs(WORK, exist_ok=True)
    view = kenburns(f"{G}/aga1.jpg", f"{WORK}/agueglio_kb.mp4", d["k"] + pad + 1.5, centering=(0.36, 0.5))
    return [
        (d["h"] + pad + 0.6, "title", {"photo": still(f"{C}/67198.mp4", 9.0), "top": "LAKE COMO", "bottom": "OR HIDDEN?"}),
        (d["m"] + pad, "map", {"places": STOPS, "upto": 2, "title": "3 DAYS", "final": True, "by": "car"}),
        (d["f"] + pad + 0.4, "clip", {"src": f"{C}/67201.mp4", "start": 1.0, "x": 0.3, "label": "Day 2 | Lake Como"}),
        (d["g"] + pad + 0.6, "gem", {"photo": Image.open(f"{G}/aga1.jpg").convert("RGB"), "name": "Passo Agueglio", "rating": "★ 4.8 · 259 Google reviews", "credit": "Photo: Google Maps", "n": 1, "heading": "HIDDEN · ONLY 259 REVIEWS"}),
        (d["k"] + pad + 0.4, "clip", {"src": view, "start": 0, "x": 0.5, "label": "Day 2 | Passo Agueglio"}),
        (d["v"] + pad + 0.7, "list", {"title": "WARNINGS PER DAY", "rows": [("Day 1 · Italy", "old towns are ZTL zones: a fine"), ("Day 2 · Ferry", "fare not included, book ahead")], "note": "As RoamGem shows them\nunder each day's costs"}),
        (d["r"] + pad + 0.7, "receipt", {"title": "LAKE COMO TRIP", "rows": [("Fuel", "€9.83"), ("Tolls", "€5.04"), ("2 hotel nights", "€220")], "total": "€234.87", "note": "Estimates · ferry not included\nhotel €110 a night, the app's average"}),
        (d["x"] + pad, "clips", {"list": [(f"{C}/67199.mp4", 0.5), (f"{C}/67200.mp4", 2.0)]}),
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
    dst = "/home/user/roamgem-social/roamgem_reel34_como_hidden.mp4"
    encode_narrated(frames, total, voice, dst)  # runs productions/master.py: -14 LUFS, <= -1.5 dBTP
    write_srt(LINES, starts, dur, dst[:-4] + ".srt")
    print(f"{total:.1f} s -> {dst}")
