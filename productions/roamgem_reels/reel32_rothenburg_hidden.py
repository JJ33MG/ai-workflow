"""RoamGem reel 32 = "RoamGem 30" (18 Dec): famous or hidden? Rothenburg ob der Tauber (Germany), the format that leads
the channel ("Famous or hidden?" 280 views, Neuschwanstein 156; see LEARNINGS.md). Opening: the red title card (the
default from 17 Dec, SERIES.md): ROTHENBURG / OR HIDDEN? over a Google Maps photo of the Plönlein. RoamGem is live, so
the end card says "PLAN YOURS FREE · roamgem.com" (reelkit END_LIVE).

A real RoamGem trip planned on 18 Dec: Rothenburg ob der Tauber, Germany to Bad Mergentheim, Germany by car in 3 days
(19-21 May 2027, hotels, 2 travellers), trip cmxsgblo100ara8fluza50gwk (POST roamgem.com/api/trips/generate; GET
/api/trips/<id> read 18 Dec). Stops Rothenburg (49.3775, 10.1796), Bad Mergentheim (49.4931, 9.7745); 42 km, 0.8 h,
Germany only. Itinerary as the app wrote it: day 1 "Depart Rothenburg ob der Tauber and explore the medieval old town
briefly before leaving", afternoon "Scenic road stops along the Romantic Road (Creglingen, Weikersheim, roadside vineyard
views)", evening Bad Mergentheim. (A Würzburg to Rothenburg trip, cmxsg97yn001sa8flvml3av5g, only gave gems inside
Rothenburg and Würzburg, so it is not used.)
Costs from the trip (prices of 2026-11-22): fuel €4.86, tolls 0, no vignettes, the warning "Germany: cities have
low-emission zones; you need an Umweltplakette sticker."; 2 hotel nights at the app's average €110 = €220; whole trip
€224.86 (the trip's totalCost 225; Jarne's rule: the price includes the nights). Germany as RoamGem shows it
(roamgem.com/api/road-costs/country/germany, read 18 Dec): "vignette": null, "tollPerKm": 0, "warning": true.
Gem as the app shows it: St. Wendel zum Stein, Jagstblick 5, Dörzbach (day 2, ★ 4.8, 254 Google reviews; photos from
Google Maps via RoamGem's /api/photos: a white chapel against a rock wall), 49.3666, 9.7179: 14.6 km in a straight line
from the trip's Bad Mergentheim stop (33 km from Rothenburg). Other gems on the trip: Spital Gate (Rothenburg, 4.8 / 864),
Bad Mergentheim Wild Park (4.7 / 10,738).
Feature (not in a reel before): what the free plan gives, now that RoamGem is live. en.json pricing.title "Free for your
first trip"; pricing.free1 "A full trip: days, stays and the route"; free2 "Real costs per day: fuel, tolls and
vignettes"; free3 "The best checked gem of every day"; paywall.limitMessage "RoamGem Plus keeps every trip and shows
every gem." (backend utils/gems.ts gemsFor: free = the best gem per day, the rest counted as lockedGems).
Footage: Pixabay has no clip tagged Rothenburg, Bad Mergentheim or Dörzbach, so the Rothenburg and gem shots are real
Google Maps photos (credited "Photo: Google Maps"), slowly zoomed. Unlabelled Pixabay (Pixabay Content License) clips:
a valley with a village 317339, a castle ruin on a wooded hill 103736 (all
tagged Bavaria / Franconia; not named as places on the route)."""
import os, subprocess, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from PIL import Image, ImageDraw, ImageFilter, ImageOps
from reelkit import (END_LIVE, FPS, H, INTER, W, WHITE, encode_narrated, font, narrate_lines, render_frames,
                     speak_fixed, write_srt)

C = "/tmp/claude-0/reel/clips"
G = "/tmp/claude-0/reel/gems32"
WORK = "/tmp/claude-0/reel/work_reel32"
STOPS = [("Rothenburg", 49.3775, 10.1796, "down"), ("Bad Mergentheim", 49.4931, 9.7745, "right")]

LINES = [
    ("h", "Rothenburg ob der Tauber. Or a cliff chapel with only two hundred and fifty-four reviews?"),
    ("m", "A real RoamGem trip: Rothenburg to Bad Mergentheim, three days."),
    ("f", "Day one: Rothenburg. The town everyone has seen."),
    ("g", "But on day two, RoamGem found Saint Wendel zum Stein. Four point eight stars, from only two hundred and fifty-four reviews."),
    ("k", "A little white chapel, right against the rock."),
    ("v", "Germany: no vignette, no tolls. But in its cities you need an Umweltplakette sticker."),
    ("r", "Fuel and two hotel nights: the whole trip, about two hundred and twenty-five euros."),
    ("p", "Free for your first trip: the route, the costs per day, and the best gem of every day."),
    ("x", "Famous or hidden? Which one would you pick?"),
    ("e", "RoamGem. Plan yours free."),
]
# Kokoro says "RAH-then-burg ob der TAW-ber", "MER-jen-thime", "WEN-del zum STINE", "UM-wilt-pla-KET"; fixed phonemes:
# ROH-ten-burk op dair TOW-ber, MAIR-gent-hime, VEN-del tsoom SHTINE, OOM-velt-plah-ket-eh.
FIXES = {"ɹˈɑːðənbˌɜːɡ": "ɹˈoʊtənbʊɹk", "ˈɑːb dˈɛɹ tˈɔːbɚ": "ˈɔp dɛɹ tˈaʊbɚ", "mˈɜːdʒənθˌaɪm": "mˈɛɹɡəntˌhaɪm",
         "wˈɛndəl zˈʌm stˈaɪn": "vˈɛndəl tsˈʊm ʃtˈaɪn", "ˌʌmwɪltplɐkˈɛt": "ˈʊmvɛltplɑːkˌɛtə"}


def kenburns(photo_path, out_mp4, secs, credit="Photo: Google Maps", z0=1.0, z1=1.12, centering=(0.5, 0.5)):
    """A real photo as a slow zoom (for a famous place Pixabay has no clip of), 1080x1920, with its credit on it."""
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
    rot = kenburns(f"{G}/rot0.jpg", f"{WORK}/rothenburg_kb.mp4", d["f"] + pad + 1.5)
    inside = kenburns(f"{G}/wen0.jpg", f"{WORK}/wendel_kb.mp4", d["k"] + pad + 1.5, z0=1.12, z1=1.0, centering=(0.44, 0.5))
    return [
        (d["h"] + pad + 0.6, "title", {"photo": Image.open(f"{G}/plo0.jpg").convert("RGB"), "top": "ROTHENBURG", "bottom": "OR HIDDEN?"}),
        (d["m"] + pad, "map", {"places": STOPS, "upto": 1, "title": "3 DAYS", "final": True, "by": "car"}),
        (d["f"] + pad + 0.4, "clip", {"src": rot, "start": 0, "x": 0.5, "label": "Day 1 | Rothenburg"}),
        (d["g"] + pad + 0.6, "gem", {"photo": Image.open(f"{G}/wen0.jpg").convert("RGB"), "name": "St. Wendel zum Stein", "rating": "★ 4.8 · 254 Google reviews", "credit": "Photo: Google Maps", "n": 1, "heading": "HIDDEN · ONLY 254 REVIEWS"}),
        (d["k"] + pad + 0.4, "clip", {"src": inside, "start": 0, "x": 0.5, "label": "Day 2 | St. Wendel zum Stein"}),
        (d["v"] + pad + 0.7, "list", {"title": "GERMANY", "rows": [("No vignette", "none in RoamGem's cost table"), ("No tolls", "0 on this trip"), ("Umweltplakette", "cities have low-emission zones")], "note": "Estimates · RoamGem's cost table\nprices of 22 Nov 2026"}),
        (d["r"] + pad + 0.7, "receipt", {"title": "ROTHENBURG TRIP", "rows": [("Fuel", "€4.86"), ("Tolls + vignettes", "€0"), ("2 hotel nights", "€220")], "total": "€224.86", "note": "Estimates · hotel €110 a night, the app's average"}),
        (d["p"] + pad + 0.8, "list", {"title": "FREE FOR YOUR FIRST TRIP", "rows": [("A full trip", "days, stays and the route"), ("Real costs per day", "fuel, tolls and vignettes"), ("The best checked gem", "of every day")], "note": "Plus shows every gem"}),
        (d["x"] + pad, "clips", {"list": [(f"{C}/317339.mp4", 4), (f"{C}/103736.mp4", 3)]}),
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
    dst = "/home/user/roamgem-social/roamgem_reel32_rothenburg_hidden.mp4"
    encode_narrated(frames, total, voice, dst)  # runs productions/master.py: -14 LUFS, <= -1.5 dBTP
    write_srt(LINES, starts, dur, dst[:-4] + ".srt")
    print(f"{total:.1f} s -> {dst}")
