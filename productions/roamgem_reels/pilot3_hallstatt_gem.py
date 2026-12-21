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

  /tmp/claude-0/tts/bin/python productions/roamgem_reels/pilot3_hallstatt_gem.py [a|b|thumb|all] [--spec <file.json>]
Screens: node productions/roamgem_reels/pilot3_capture.cjs <work>/cap <spec.json> (run first).

DAILY USE (mix v4, 21 Dec): every topic-specific value (trip, gem, day, clips, music, the 5 hooks, the spoken lines, all
on-screen text) lives in a JSON spec; specs/pilot3_hallstatt_gem.json is this pilot. For a new topic copy it, fill it from
RoamGem and Pixabay, put the gem photo, clips and music under its "work" folder, then run the capture and this script with
--spec. Files go to /home/user/roamgem-social/<out_prefix>_<a|b>_<slug>.mp4 and .jpg."""
import json, math, os, subprocess, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from PIL import Image, ImageDraw, ImageFilter, ImageOps
from reelkit import (BEBAS, INTER, FPS, H, W, WHITE, END_LIVE, clip_frames, ease, encode_narrated, end_card, fit_size,
                     font, shadow_text)
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
from master import master  # noqa: E402

HERE = os.path.dirname(os.path.abspath(__file__))

def arg(name, default=None):
    a = sys.argv
    return a[a.index(name) + 1] if name in a and a.index(name) + 1 < len(a) else default

SPEC = json.load(open(arg("--spec", os.path.join(HERE, "specs", "pilot3_hallstatt_gem.json"))))
P = SPEC["work"]
CAP = f"{P}/cap"
def at_work(f): return f if os.path.isabs(f) else os.path.join(P, f)
GEM = at_work(SPEC["gem_photo"])
MUSIC = at_work(SPEC["music"])
MUSIC_RISE = float(SPEC["music_rise"])
OUT = arg("--out", "/home/user/roamgem-social")
NAME = f"{SPEC.get('out_prefix', 'pilot3')}_{{v}}_{SPEC['slug']}"
TEAL, GOLD, DARK = (0, 110, 105), (255, 196, 64), (12, 18, 18)
VOICE, SPEED = "am_michael", 1.12
TX = SPEC["text"]
COLOR = {"white": (255, 255, 255), "gold": GOLD}
def colored(rows): return [(txt, COLOR[c]) for txt, c in rows]

# "Hook first": exactly 5 candidates, the pick is the first spoken line(s) and the first text on screen.
assert len(SPEC["hooks"]) == 5, "write 5 hook candidates and pick the strongest"
LINES = [tuple(x) for x in SPEC["lines"]]
assert [k for k, _ in LINES] == ["h1", "h2", "g", "p", "d", "c", "x"], "lines: h1, h2 (the hook), g, p, d, c, x"
# Version b (no voice): fixed seconds per shot.
SECS_B = SPEC["secs_b"]
END_SECS = 1.8

_cache = {}
def img(path):
    if path not in _cache: _cache[path] = Image.open(path).convert("RGB")
    return _cache[path]

def gem_photo():
    return img(GEM)

def bg_blur():
    if "bg" not in _cache:
        b = ImageOps.fit(gem_photo(), (W, H), centering=(SPEC.get("gem_photo_center_x", 0.47), 0.5)).filter(ImageFilter.GaussianBlur(40))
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
    c = SPEC["clips"]["hook"]
    fr = footage("drone", at_work(c["file"]), c["start"], secs, c["x"])
    im = Image.open(fr[min(i, len(fr) - 1)]).convert("RGB")
    im = big_lines(im, colored(TX["hook"]), 330, t, size=150, gap=0.95)
    return im

def shot_tease(i, t, secs):
    c = SPEC["clips"]["tease"]
    fr = footage("church", at_work(c["file"]), c["start"], secs, c["x"])
    im = Image.open(fr[min(i, len(fr) - 1)]).convert("RGB")
    left = secs - t
    if left < 0.3:  # a punch-in into the reveal
        k = 1 + 0.35 * ease(1 - left / 0.3); w, h = int(W / k), int(H / k)
        im = im.crop(((W - w) // 2, (H - h) // 2, (W + w) // 2, (H + h) // 2)).resize((W, H))
    im = big_lines(im, colored(TX["tease"]), 330, t, size=170, gap=0.95, t0=0.01)
    return im

def gem_frame(t, secs, zoom=0.14, cx=None, drift=0.0):
    cx = SPEC.get("gem_photo_center_x", 0.47) if cx is None else cx
    base = ImageOps.fit(gem_photo(), (int(W * 1.2), int(H * 1.2)), centering=(cx, 0.5))
    k = 1.0 + zoom * ease(t / secs) if secs else 1.0
    w, h = int(base.width / 1.2 / k), int(base.height / 1.2 / k)
    x = (base.width - w) // 2 + int(drift * ease(t / secs) * 60); y = (base.height - h) // 2 - int(40 * ease(t / secs))
    return base.crop((x, y, x + w, y + h)).resize((W, H), Image.BICUBIC)

def shot_reveal(i, t, secs):
    im = gem_frame(t, secs)
    if t < 0.18:  # white flash out of the punch-in
        im = Image.blend(im, Image.new("RGB", (W, H), WHITE), 1 - t / 0.18)
    im = big_lines(im, colored(TX["gem"]), 1240, t, size=170, gap=0.9, t0=0.35)
    if t > 1.1:
        k = ease((t - 1.1) / 0.2)
        im = im.convert("RGBA"); d = ImageDraw.Draw(im)
        f = font(INTER.format("ExtraBold"), 60)
        txt = TX["rating"]
        bb = d.textbbox((W // 2, 1560), txt, font=f, anchor="mm")
        d.rounded_rectangle([bb[0] - 34, bb[1] - 22, bb[2] + 34, bb[3] + 22], radius=26, fill=(0, 0, 0, int(160 * k)))
        d.text((W // 2, 1560), txt, font=f, fill=GOLD + (int(255 * k),), anchor="mm")
        im = im.convert("RGB")
    if t > 1.6:
        im = small(im, (W // 2, 1680), TX["distance"], size=38, fill=WHITE)
    im = small(im, (W - 40, H - 60), TX["photo_credit"], size=26, anchor="rm")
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
    return caption_bar(im, TX["plan_top"], TX["plan_sub"], t)

def shot_day2(i, t, secs, box):
    d1, d2 = img(f"{CAP}/day1_full.png"), img(f"{CAP}/day{SPEC['gem_day']}_full.png")
    dt = box.get("daytab") or box["day2tab"]  # the tab of the gem's day (pilot captures called it day2tab)
    tab = ((dt["x"] + dt["w"] / 2) * 3, (dt["y"] + dt["h"] / 2) * 3)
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
    return caption_bar(im, TX["day_top"], TX["day_sub"], t)

def shot_card(i, t, secs, box):
    d2 = img(f"{CAP}/day{SPEC['gem_day']}_full.png")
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
    return caption_bar(im, TX["card_top"], TX["card_sub"], t)

def shot_save(i, t, secs):
    im = gem_frame(t, secs, zoom=0.06, cx=0.5, drift=1.0)
    im = Image.blend(im, Image.new("RGB", (W, H), (0, 0, 0)), 0.15)
    im = big_lines(im, colored(TX["save"]), 760, t, size=140, gap=1.0, t0=0.01)
    return small(im, (W - 40, H - 60), TX["photo_credit"], size=26, anchor="rm")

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
        said = mp3[:-4] + ".txt"  # a line whose text changed is spoken again
        if not os.path.exists(mp3) or (os.path.exists(said) and open(said).read() != text):
            say(text, VOICE, mp3, speed=SPEED); open(said, "w").write(text)
        d[k] = float(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", mp3]))
    return d

def build_a():
    work = f"{P}/work_a"; d = voice_secs(work)
    secs = {k: d[k] + (0.08 if k in ("h1", "h2") else 0.25) for k, _ in LINES}
    frames, total, starts = render(secs, work)
    voice = [(f"{work}/{k}.mp3", starts[k] + 0.04) for k, _ in LINES]
    dst = f"{OUT}/{NAME.format(v='a')}.mp4"
    encode_narrated(frames, total, voice, dst, bed=MUSIC, bed_start=max(0.0, MUSIC_RISE - starts["g"]))
    return dst, total

def build_b():
    work = f"{P}/work_b"
    frames, total, starts = render(SECS_B, work)
    dst = f"{OUT}/{NAME.format(v='b')}.mp4"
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
        im = gem_frame(0.0, 1.0)
        im = big_lines(im, colored(TX["thumb_top"]), 300, 1.0, size=150, gap=0.95)
        im = big_lines(im, colored(TX["thumb_bottom"]), 1400, 1.0, size=170, gap=0.95)
        im = small(im, (W - 40, H - 60), TX["photo_credit"], size=26, anchor="rm")
        im.save(f"{OUT}/{NAME.format(v=v)}.jpg", quality=92)

if __name__ == "__main__":
    pos = [a for i, a in enumerate(sys.argv[1:], 1) if not a.startswith("--") and sys.argv[i - 1] not in ("--spec", "--out")]
    what = pos[0] if pos else "all"
    os.makedirs(OUT, exist_ok=True)
    if what in ("a", "all"): print("a", build_a())
    if what in ("b", "all"): print("b", build_b())
    if what in ("thumb", "all"): thumbs()
