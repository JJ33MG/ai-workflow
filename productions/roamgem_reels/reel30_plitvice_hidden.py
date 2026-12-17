"""RoamGem reel 30 = "RoamGem 28" (17 Dec): famous or hidden? Plitvice Lakes (Croatia), the format that leads the
channel ("Famous or hidden?" 280 views, Neuschwanstein 156; see LEARNINGS.md). Opening: the red title card (the default
from 17 Dec, SERIES.md opening-test result): PLITVICE / OR HIDDEN? with a Google Maps photo of the Plitvice Lakes.
RoamGem is live from 17 Dec, so the end card says "PLAN YOURS FREE · roamgem.com" (reelkit END_LIVE); en.json
pricing.title "Free for your first trip".

A real RoamGem trip planned on 17 Dec: Zagreb to Plitvice Lakes National Park by car in 3 days (14-16 Jun 2027, hotels,
2 travellers), trip cmxr0v3za00i067xfq94rxg05 (POST roamgem.com/api/trips/generate; GET /api/trips/<id> read 17 Dec).
Stops Zagreb (45.815, 15.9819), Plitvice Lakes National Park (44.8655, 15.6219); 140 km. Itinerary as the app wrote it:
day 1 "Depart Zagreb and drive south on A1 motorway toward Plitvice", Karlovac, Rastoke, then "Arrive at Plitvice Lakes
National Park ... walk the Upper Lakes loop trail"; days 2 and 3 the Upper and Lower Lakes, Veliki Slap, Lake Kozjak.
Costs from the trip (prices of 2026-11-22): fuel €13.65, Croatian tolls €8.40, no vignettes, no warnings; 2 hotel nights
at the app's average €110 = €220; whole trip €242.05 (the trip's totalCost 242; Jarne's rule: the price includes the nights).
Gem as the app shows it: Gola Plješevica (day 3, ★ 4.9, 65 Google reviews, address QPVX+99 Mihaljevac, photo from Google
Maps via RoamGem's /api/photos: a mountain top with a stone building and a wide view), 44.7934, 15.7485: 12.8 km in a
straight line from the trip's Plitvice stop. Other gems on the same trip: Jarun - veliko jezero (Zagreb, 4.9 / 154),
Mali Prštavac (in the park, 4.9 / 124).
Feature (not in a reel before): Suggest a new gem (Plus). en.json sg.title "Suggest a new gem"; sg.plusOnly "Suggesting
new gems comes with Plus."; sg.stand "Stand at the place. The pin goes where you are now."; sg.takeHere "Take a photo
here"; sg.about "What makes it special"; sg.pinnedBody "After a quick check it shows in the feed. When 10 travellers have
posted a photo there and it has 20 likes, it turns official with your name on it." (backend community/rules.ts
OFFICIAL = { visitors: 10, likes: 20 }).
Footage: Pixabay has no clip tagged Plitvice, so the Plitvice shot is a real Google Maps photo of Plitvice Lakes National
Park (RoamGem /api/photos?query=Plitvice Lakes National Park, photos 0 and 1), slowly zoomed, with "Photo: Google Maps" on
it. Pixabay (Pixabay Content License), labelled only where the tags name the place: Zagreb 16549 (tags Zagreb, Croatia).
Unlabelled at the end: a waterfall in a forest from the air 224821 and a river in a forest 177596 (both tagged Croatia)."""
import os, subprocess, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from PIL import Image, ImageDraw, ImageFilter, ImageOps
from reelkit import (END_LIVE, FPS, H, INTER, W, WHITE, encode_narrated, font, narrate_lines, render_frames,
                     speak_fixed, write_srt)

C = "/tmp/claude-0/reel/clips"
G = "/tmp/claude-0/reel/gems30"
WORK = "/tmp/claude-0/reel/work_reel30"
STOPS = [("Zagreb", 45.815, 15.9819, "up"), ("Plitvice Lakes", 44.8655, 15.6219, "down")]

LINES = [
    ("h", "Plitvice Lakes. Or a mountain top with only sixty-five reviews?"),
    ("m", "A real RoamGem trip: Zagreb to the Plitvice Lakes, three days."),
    ("z", "Day one starts in Zagreb."),
    ("f", "And ends at the Plitvice Lakes. The waterfalls everyone has seen."),
    ("g", "But on day three, RoamGem found Gola Plješevica, thirteen kilometres away. Four point nine stars, from only sixty-five reviews."),
    ("r", "Fuel, the Croatian tolls and two hotel nights: the whole trip, about two hundred and forty-two euros."),
    ("p", "Found a hidden place yourself? With Plus, stand there and pin it with a photo. When ten travellers have posted a photo there, and it has twenty likes, it turns official. With your name on it."),
    ("x", "Famous or hidden? Which one would you pick?"),
    ("e", "RoamGem. Plan yours free."),
]
# Kokoro says "PLIT-viss" and "pee-ELL-dje-SHEV-ika"; spoken from phonemes: PLIT-vee-tseh, GO-la PLYEH-sheh-vee-tsa.
FIXES = {"plˈɪtvɪs": "plˈɪtviːtsɛ", "ɡˈoʊlə pˌiːˈɛldʒɛʃˈɛvɪkə": "ɡˈoʊlə plˈjɛʃɛviːtsə"}


def kenburns(photo_path, out_mp4, secs, credit="Photo: Google Maps", z0=1.0, z1=1.12):
    """A real photo as a slow zoom (for a famous place Pixabay has no clip of), 1080x1920, with its credit on it."""
    if os.path.exists(out_mp4): return out_mp4
    tmp = out_mp4[:-4] + "_f"; os.makedirs(tmp, exist_ok=True)
    base = ImageOps.fit(Image.open(photo_path).convert("RGB"), (W, H), centering=(0.5, 0.5))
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
    plit = kenburns(f"{G}/plit1.jpg", f"{WORK}/plitvice_kb.mp4", d["f"] + pad + 1.5)
    return [
        (d["h"] + pad + 0.6, "title", {"photo": Image.open(f"{G}/plit0.jpg").convert("RGB"), "top": "PLITVICE", "bottom": "OR HIDDEN?"}),
        (d["m"] + pad, "map", {"places": STOPS, "upto": 1, "title": "3 DAYS", "final": True, "by": "car"}),
        (d["z"] + pad + 0.5, "clip", {"src": f"{C}/16549.mp4", "start": 0.5, "x": 0.5, "label": "Day 1 | Zagreb"}),
        (d["f"] + pad + 0.4, "clip", {"src": plit, "start": 0, "x": 0.5, "label": "Day 1 | Plitvice Lakes"}),
        (d["g"] + pad + 0.6, "gem", {"photo": Image.open(f"{G}/gem2.jpg").convert("RGB"), "name": "Gola Plješevica", "rating": "★ 4.9 · 65 Google reviews", "credit": "Photo: Google Maps", "n": 1, "heading": "HIDDEN · ONLY 65 REVIEWS"}),
        (d["r"] + pad + 0.7, "receipt", {"title": "ZAGREB TO PLITVICE", "rows": [("Fuel", "€13.65"), ("Croatian tolls", "€8.40"), ("2 hotel nights", "€220")], "total": "€242.05", "note": "Estimates · hotel €110 a night, the app's average"}),
        (d["p"] + pad + 0.8, "list", {"title": "SUGGEST A NEW GEM", "rows": [("Stand at the place", "the pin goes where you are now"), ("Take a photo here", "and say what makes it special"), ("10 travellers, 20 likes", "it turns official with your name on it")], "note": "Suggesting new gems comes with Plus"}),
        (d["x"] + pad, "clips", {"list": [(f"{C}/224821.mp4", 1), (f"{C}/177596.mp4", 3)]}),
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
    dst = "/home/user/roamgem-social/roamgem_reel30_plitvice_hidden.mp4"
    encode_narrated(frames, total, voice, dst)  # runs productions/master.py: -14 LUFS, <= -1.5 dBTP
    write_srt(LINES, starts, dur, dst[:-4] + ".srt")
    print(f"{total:.1f} s -> {dst}")
