"""RoamGem pilot 3 (21 Dec): "Everyone goes to Hallstatt. 11 km away is this." A new format for Jarne to judge (brief:
/tmp/claude-0/s/653606993107/scratchpad/roamgem_pilots_brief.txt; Jarne after the v3 pilot: show HOW, show the page,
make it interesting). Tension on moving footage of the famous place, the reveal of a real gem RoamGem names, then the
proof on the live roamgem.com: how you get it (type the route) and where it sits in the trip (day 2, on the drive).

HOOKS (5 candidates; the pick is the first thing heard and read, over the moving drone shot from frame 0):
  1. "Everyone goes to Hallstatt. Eleven kilometres away is this."   <- PICK: famous name + concrete number + an open
     "this" that only the reveal at ~4 s answers.
  2. "You've seen Hallstatt. You haven't seen this."
  3. "Skip the Hallstatt crowds: this lake is 11 km away."
  4. "Hallstatt is the postcard. This is the secret."
  5. "Don't stop in Hallstatt. Drive 11 km further."

FACTS (all from RoamGem itself):
- Trip cmxig7imo002sa4agvsmeqnlz, planned on roamgem.com on 11 Dec, GET roamgem.com/api/trips/<id> read 21 Dec, the page
  roamgem.com/trips/<id> as any visitor sees it: "Munich to Hallstatt", car, 3 days; day 2 "Salzburg to Hallstatt" with
  "Gem: Vorderer Gosausee, Viewpoint, Rated 4.9 on Google"; the gem card "Real place, rated 4.9 by 2,220 Google
  reviewers", "Open in Google Maps". 13 checked gems, 3 open to a visitor, "10 more gems are waiting on this route".
- 11 km: straight line from the trip's Hallstatt stop (47.5622, 13.6493) to the gem (47.5283, 13.5071) = 11.3 km.
- Gem photo: the app's own /api/photos/image/... (Google Maps place photo, maxwidth=1600), credited "Photo: Google Maps".
- The plan form (roamgem.com/plan): From / To / Days, typed only (never submitted).
FOOTAGE: Pixabay (Pixabay Content License), labelled Hallstatt only because the tags say so: 294129 (drone, tags
Hallstatt), 181518 (church, tags Hallstatt). MUSIC: Mixkit 614 (Mixkit Stock Music Free License), cut so its rise at
69.8 s lands on the reveal. VOICE (version a): Kokoro am_michael at 1.12.

  /tmp/claude-0/tts/bin/python productions/roamgem_reels/pilot3_hallstatt_gem.py [a|b|thumb|all]
Screens: node productions/roamgem_reels/pilot3_capture.cjs /tmp/claude-0/pilot3/cap (run first)."""
import json, math, os, subprocess, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from PIL import Image, ImageDraw, ImageFilter, ImageOps
from reelkit import (BEBAS, INTER, FPS, H, W, WHITE, END_LIVE, clip_frames, ease, encode_narrated, end_card, fit_size,
                     font, shadow_text)
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
from master import master  # noqa: E402

P = "/tmp/claude-0/pilot3"
CAP = f"{P}/cap"
CLIPS = f"{P}/clips"
GEM = f"{P}/gem/gosau1600.jpg"
MUSIC = f"{P}/music/614.mp3"
MUSIC_RISE = 69.8
OUT = "/home/user/roamgem-social"
TEAL, GOLD, DARK = (0, 110, 105), (255, 196, 64), (12, 18, 18)
VOICE, SPEED = "am_michael", 1.12

LINES = [
    ("h1", "Everyone goes to Hallstatt."),
    ("h2", "But eleven kilometres away, there's this."),
    ("g", "The Vorderer Gosausee. Rated four point nine, by over two thousand Google reviewers."),
    ("p", "And you don't need to know it exists. You type Munich to Hallstatt into RoamGem,"),
    ("d", "and on day two, between Salzburg and Hallstatt, there it is, right on your drive."),
    ("c", "A real place, checked on Google. One tap opens it in Maps."),
    ("x", "Save this for your Austria trip."),
]
# Version b (no voice): fixed seconds per shot.
SECS_B = {"h1": 2.0, "h2": 1.9, "g": 4.4, "p": 3.6, "d": 4.6, "c": 4.0, "x": 2.2}
END_SECS = 1.8

_cache = {}
def img(path):
    if path not in _cache: _cache[path] = Image.open(path).convert("RGB")
    return _cache[path]

def gem_photo():
    return img(GEM)

def bg_blur():
    if "bg" not in _cache:
        b = ImageOps.fit(gem_photo(), (W, H), centering=(0.47, 0.5)).filter(ImageFilter.GaussianBlur(40))
        _cache["bg"] = Image.blend(b, Image.new("RGB", (W, H), DARK), 0.55)
    return _cache["bg"]

# ---------- text ----------
def big_lines(im, lines, y, t, size=150, color=WHITE, t0=0.0, gap=1.0):
    """Big Bebas lines with a shadow; each line pops in (scale) from t0, the next 0.12 s later."""
    for j, (txt, col) in enumerate(lines):
        k = ease((t - t0 - 0.12 * j) / 0.16) if t0 > 0 or j else 1.0
        if k <= 0: continue
        s = fit_size(txt, BEBAS, size, W - 120, 60)
        s = int(s * (0.85 + 0.15 * k))
        im = shadow_text(im, (W // 2, int(y + j * size * gap)), txt, font(BEBAS, s), fill=col or color, blur=10, alpha=220)
    return im

def small(im, xy, txt, size=34, fill=(235, 235, 235), anchor="mm"):
    return shadow_text(im, xy, txt, font(INTER.format("SemiBold"), size), fill=fill, anchor=anchor, blur=5, alpha=200, off=(2, 3))

def caption_bar(im, top, sub, t):
    """The caption over the screen shots: one big line (and a smaller one) in the dark band above the phone."""
    k = ease(t / 0.2)
    im = big_lines(im, [(top, GOLD)], 170, t, size=110)
    if sub and k > 0:
        im = small(im, (W // 2, 285), sub, size=44, fill=WHITE)
    return im

# ---------- the real page in a phone frame ----------
PX0, PY0, PW, PH = 75, 360, 930, 1500
def page_view(page, cy, z=1.0, cx=540):
    """The live page (a 1080 px wide screenshot) as seen through the phone panel: centred on (cx, cy), zoom z."""
    sw, sh = 1080 / z, 1080 / z * PH / PW
    x0 = max(0, min(1080 - sw, cx - sw / 2)); y0 = max(0, min(page.height - sh, cy - sh / 2))
    crop = page.crop((int(x0), int(y0), int(x0 + sw), int(y0 + sh))).resize((PW, PH), Image.LANCZOS)
    return crop, (x0, y0, sw, sh)

def to_screen(view, px, py):
    x0, y0, sw, sh = view
    return PX0 + (px - x0) * PW / sw, PY0 + (py - y0) * PH / sh

def phone(base, crop):
    im = base.copy().convert("RGBA")
    sh = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    ImageDraw.Draw(sh).rounded_rectangle([PX0 - 6, PY0 + 10, PX0 + PW + 6, PY0 + PH + 24], radius=60, fill=(0, 0, 0, 170))
    im = Image.alpha_composite(im, sh.filter(ImageFilter.GaussianBlur(24)))
    mask = Image.new("L", (PW, PH), 0); ImageDraw.Draw(mask).rounded_rectangle([0, 0, PW, PH], radius=54, fill=255)
    im.paste(crop, (PX0, PY0), mask)
    ImageDraw.Draw(im).rounded_rectangle([PX0, PY0, PX0 + PW, PY0 + PH], radius=54, outline=(255, 255, 255, 90), width=4)
    return im.convert("RGB")

def tap(im, xy, t, t0):
    """A finger tap: a white dot that presses, then a ring that spreads (drawn on top, not part of the page)."""
    if t < t0 - 0.25 or t > t0 + 0.7: return im
    im = im.convert("RGBA"); o = Image.new("RGBA", im.size, (0, 0, 0, 0)); d = ImageDraw.Draw(o)
    x, y = xy
    if t < t0 + 0.25:
        r = 34 if t >= t0 else 34 + 10 * (t0 - t) / 0.25
        d.ellipse([x - r, y - r, x + r, y + r], fill=(255, 255, 255, 200), outline=(0, 0, 0, 120), width=3)
    if t >= t0:
        k = (t - t0) / 0.7; r = 34 + 70 * k
        d.ellipse([x - r, y - r, x + r, y + r], outline=(255, 255, 255, int(230 * (1 - k))), width=8)
    return Image.alpha_composite(im, o).convert("RGB")

def ring(im, box, t, t0, color=GOLD):
    """A rounded highlight drawn around a part of the page (box in screen px), growing in at t0."""
    if t < t0: return im
    k = ease((t - t0) / 0.25)
    x0, y0, x1, y1 = box; g = 30 * (1 - k)
    im = im.convert("RGBA"); d = ImageDraw.Draw(im)
    d.rounded_rectangle([x0 - g, y0 - g, x1 + g, y1 + g], radius=26, outline=color + (int(255 * k),), width=10)
    return im.convert("RGB")

# ---------- shots ----------
def footage(name, src, start, secs, x):
    key = f"clip_{name}"
    if key not in _cache: _cache[key] = clip_frames(src, start, secs + 0.3, f"{P}/work/{name}", x=x)
    return _cache[key]

def shot_hook(i, t, secs):
    fr = footage("drone", f"{CLIPS}/294129.mp4", 4.0, secs, 0.12)
    im = Image.open(fr[min(i, len(fr) - 1)]).convert("RGB")
    im = big_lines(im, [("EVERYONE GOES TO", WHITE), ("HALLSTATT", GOLD)], 330, t, size=150, gap=0.95)
    return im

def shot_tease(i, t, secs):
    fr = footage("church", f"{CLIPS}/181518.mp4", 3.0, secs, 0.22)
    im = Image.open(fr[min(i, len(fr) - 1)]).convert("RGB")
    left = secs - t
    if left < 0.3:  # a punch-in into the reveal
        k = 1 + 0.35 * ease(1 - left / 0.3); w, h = int(W / k), int(H / k)
        im = im.crop(((W - w) // 2, (H - h) // 2, (W + w) // 2, (H + h) // 2)).resize((W, H))
    im = big_lines(im, [("11 KM AWAY", GOLD), ("IS THIS", WHITE)], 330, t, size=170, gap=0.95, t0=0.01)
    return im

def gem_frame(t, secs, zoom=0.14, cx=0.47, drift=0.0):
    base = ImageOps.fit(gem_photo(), (int(W * 1.2), int(H * 1.2)), centering=(cx, 0.5))
    k = 1.0 + zoom * ease(t / secs) if secs else 1.0
    w, h = int(base.width / 1.2 / k), int(base.height / 1.2 / k)
    x = (base.width - w) // 2 + int(drift * ease(t / secs) * 60); y = (base.height - h) // 2 - int(40 * ease(t / secs))
    return base.crop((x, y, x + w, y + h)).resize((W, H), Image.BICUBIC)

def shot_reveal(i, t, secs):
    im = gem_frame(t, secs)
    if t < 0.18:  # white flash out of the punch-in
        im = Image.blend(im, Image.new("RGB", (W, H), WHITE), 1 - t / 0.18)
    im = big_lines(im, [("VORDERER", WHITE), ("GOSAUSEE", WHITE)], 1240, t, size=170, gap=0.9, t0=0.35)
    if t > 1.1:
        k = ease((t - 1.1) / 0.2)
        im = im.convert("RGBA"); d = ImageDraw.Draw(im)
        f = font(INTER.format("ExtraBold"), 60)
        txt = "★ 4.9 · 2,220 Google reviews"
        bb = d.textbbox((W // 2, 1560), txt, font=f, anchor="mm")
        d.rounded_rectangle([bb[0] - 34, bb[1] - 22, bb[2] + 34, bb[3] + 22], radius=26, fill=(0, 0, 0, int(160 * k)))
        d.text((W // 2, 1560), txt, font=f, fill=GOLD + (int(255 * k),), anchor="mm")
        im = im.convert("RGB")
    if t > 1.6:
        im = small(im, (W // 2, 1680), "11 km from Hallstatt, as the crow flies", size=38, fill=WHITE)
    im = small(im, (W - 40, H - 60), "Photo: Google Maps", size=26, anchor="rm")
    return im

def shot_plan(i, t, secs):
    meta = json.load(open(f"{CAP}/typing/meta.json"))
    n = len(meta); hold = 0.5  # the last frame (3 days) stays a little
    j = min(n - 1, int(t / max(0.01, secs - hold) * n))
    page = img(f"{CAP}/typing/t{meta[j]['f']:03d}.png")
    crop, view = page_view(page, cy=PH / PW * 1080 / 2 + 60, z=1.0)
    im = phone(bg_blur(), crop)
    for m in meta:
        if m["tap"]:
            t0 = m["f"] / n * (secs - hold)
            im = tap(im, to_screen(view, m["tap"][0] * 3, m["tap"][1] * 3), t, t0)
    return caption_bar(im, "HOW? TYPE YOUR ROUTE", "roamgem.com/plan", t)

def shot_day2(i, t, secs, box):
    d1, d2 = img(f"{CAP}/day1_full.png"), img(f"{CAP}/day2_full.png")
    tab = ((box["day2tab"]["x"] + box["day2tab"]["w"] / 2) * 3, (box["day2tab"]["y"] + box["day2tab"]["h"] / 2) * 3)
    gem_y = (box["tlGem"]["y"] + 10) * 3
    title_y = box["title"]["y"] * 3 + 250
    t_tap = secs * 0.36
    if t < t_tap + 0.1:
        cy = title_y + (tab[1] + 350 - title_y) * ease(t / (t_tap - 0.1)); z = 1.0; page = d1
    else:
        k = ease((t - t_tap - 0.1) / (secs * 0.35)); page = d2
        cy = tab[1] + 350 + (gem_y - (tab[1] + 350)) * k; z = 1.0 + 0.2 * k
    crop, view = page_view(page, cy, z)
    im = phone(bg_blur(), crop)
    im = tap(im, to_screen(view, *tab), t, t_tap)
    if t > t_tap + 0.1 + secs * 0.35:
        a = to_screen(view, 20 * 3, (box["tlGem"]["y"] - 14) * 3)
        b = to_screen(view, 345 * 3, (box["tlGem"]["y"] + 88) * 3)
        im = ring(im, (max(PX0 + 14, a[0]), a[1], min(PX0 + PW - 14, b[0]), b[1]), t, t_tap + 0.1 + secs * 0.35)
    return caption_bar(im, "DAY 2: ON YOUR DRIVE", "Munich to Hallstatt, a real RoamGem trip", t)

def shot_card(i, t, secs, box):
    d2 = img(f"{CAP}/day2_full.png")
    gem_y = (box["tlGem"]["y"] + 10) * 3
    card_y = (box["cardGem"]["y"] - 40) * 3
    k = ease(t / (secs * 0.4))
    cy = gem_y + (card_y - gem_y) * k; z = 1.2 - 0.05 * k
    crop, view = page_view(d2, cy, z)
    im = phone(bg_blur(), crop)
    t_r = secs * 0.42
    a = to_screen(view, 20 * 3, (box["cardRated"]["y"] - 4) * 3); b = to_screen(view, 330 * 3, (box["cardRated"]["y"] + 52) * 3)
    im = ring(im, (max(PX0 + 14, a[0]), a[1], min(PX0 + PW - 14, b[0]), b[1]), t, t_r)
    mp = to_screen(view, (box["maps"]["x"] + 70) * 3, (box["maps"]["y"] + 13) * 3)
    im = tap(im, mp, t, secs * 0.78)
    return caption_bar(im, "REAL · CHECKED ON GOOGLE", "One tap: Open in Google Maps", t)

def shot_save(i, t, secs):
    im = gem_frame(t, secs, zoom=0.06, cx=0.5, drift=1.0)
    im = Image.blend(im, Image.new("RGB", (W, H), (0, 0, 0)), 0.15)
    im = big_lines(im, [("SAVE THIS", GOLD), ("FOR YOUR AUSTRIA TRIP", WHITE)], 760, t, size=140, gap=1.0, t0=0.01)
    return small(im, (W - 40, H - 60), "Photo: Google Maps", size=26, anchor="rm")

def plan(secs):
    box = json.load(open(f"{CAP}/boxes.json"))
    return [("h1", secs["h1"], shot_hook), ("h2", secs["h2"], shot_tease), ("g", secs["g"], shot_reveal),
            ("p", secs["p"], shot_plan), ("d", secs["d"], lambda i, t, s: shot_day2(i, t, s, box)),
            ("c", secs["c"], lambda i, t, s: shot_card(i, t, s, box)), ("x", secs["x"], shot_save),
            ("e", END_SECS, lambda i, t, s: end_card(t, END_LIVE))]

def render(secs, work):
    frames = f"{work}/frames"; os.makedirs(frames, exist_ok=True)
    for f in os.listdir(frames): os.remove(os.path.join(frames, f))
    n, starts, t_all = 0, {}, 0.0
    for key, s, fn in plan(secs):
        starts[key] = t_all
        for i in range(int(round(s * FPS))):
            fn(i, i / FPS, s).save(f"{frames}/{n:05d}.jpg", quality=92); n += 1
        t_all = n / FPS
    return frames, n / FPS, starts

def voice_secs(work):
    sys.path.insert(0, "/tmp/claude-0/tts"); from say import say
    os.makedirs(work, exist_ok=True); d = {}
    for k, text in LINES:
        mp3 = f"{work}/{k}.mp3"
        if not os.path.exists(mp3): say(text, VOICE, mp3, speed=SPEED)
        d[k] = float(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", mp3]))
    return d

def build_a():
    work = f"{P}/work_a"; d = voice_secs(work)
    secs = {k: d[k] + (0.08 if k in ("h1", "h2") else 0.25) for k, _ in LINES}
    frames, total, starts = render(secs, work)
    voice = [(f"{work}/{k}.mp3", starts[k] + 0.04) for k, _ in LINES]
    dst = f"{OUT}/pilot3_a_hallstatt_gem.mp4"
    encode_narrated(frames, total, voice, dst, bed=MUSIC, bed_start=max(0.0, MUSIC_RISE - starts["g"]))
    return dst, total

def build_b():
    work = f"{P}/work_b"
    frames, total, starts = render(SECS_B, work)
    dst = f"{OUT}/pilot3_b_hallstatt_gem.mp4"
    st = MUSIC_RISE - starts["g"]
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-framerate", str(FPS), "-i", f"{frames}/%05d.jpg", "-ss", f"{st:.2f}",
                    "-t", f"{total:.2f}", "-i", MUSIC, "-filter_complex",
                    f"[1:a]afade=t=in:d=0.05,afade=t=out:st={total - 1.2:.2f}:d=1.2[a]", "-map", "0:v", "-map", "[a]",
                    "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "22", "-maxrate", "9M", "-bufsize", "18M",
                    "-preset", "medium", "-c:a", "aac", "-b:a", "192k", "-shortest", dst], check=True)
    master(dst)
    return dst, total

def thumbs():
    for v in ("a", "b"):
        im = gem_frame(0.0, 1.0, cx=0.47)
        im = big_lines(im, [("EVERYONE GOES TO", WHITE), ("HALLSTATT.", GOLD)], 300, 1.0, size=150, gap=0.95)
        im = big_lines(im, [("11 KM AWAY", GOLD), ("IS THIS", WHITE)], 1400, 1.0, size=170, gap=0.95)
        im = small(im, (W - 40, H - 60), "Photo: Google Maps", size=26, anchor="rm")
        im.save(f"{OUT}/pilot3_{v}_hallstatt_gem.jpg", quality=92)

if __name__ == "__main__":
    what = sys.argv[1] if len(sys.argv) > 1 else "all"
    os.makedirs(OUT, exist_ok=True)
    if what in ("a", "all"): print("a", build_a())
    if what in ("b", "all"): print("b", build_b())
    if what in ("thumb", "all"): thumbs()
