"""RoamGem pilot 1 (21 Dec 2026): "I let an app plan my road trip" — the real roamgem.com is the star.

Why: Jarne on the v3 pilot (tolls Croatia): the voice did not explain HOW, it should be more about the page, and it did not
make him think "this is interesting". Here the viewer watches the live planner do the work: two places typed, the route
being planned, the bill with the nights, the toll-free tip, two gems with their real photos, one day's costs line by line.

Everything on screen is the live site, captured with pilot1_capture.js (Playwright, 390x844 at 3x) on 21 Dec:
  trip https://roamgem.com/trips/cmxxnn15i00f99fm7tfxspsy1 (Amsterdam -> Limone sul Garda, car, 4 days from 12 June 2027,
  2 travellers, default settings). Facts used (GET /api/trips/<id> and the page):
  - whole trip €322 "Estimate", 1,260 km, nights counted at €35 (campsite), 3 nights (days 1-3 end at a campsite)
  - banner "Skip the toll roads and save about €58 — about 2 h 50 min longer, 8 km more" (costs.cheaper: saves 58, 2.9 h)
  - day 1 Amsterdam -> Cologne, gem Steinmännchen (Kleve, DE), rated 4.8 by 355 Google reviewers, photo from the app
  - day 3 Freiburg -> Limone sul Garda, gem "Grand Tour of Switzerland - Foto Spot Furka" (Obergoms, CH), 4.9 by 541
  - day 3 costs: petrol €66, tolls €26, Swiss yearly vignette €43, campsite tonight €35, day total €170 (estimate)
  - planning time: 30 s and 34 s in two plain runs on 21 Dec ("half a minute"); the capture run was slower (screenshots)
Footage: Pixabay 264800 and 142203 (both tagged Limone sul Garda), Pixabay Content License.

HOOK (CLAUDE.md "Hook first"), 5 candidates:
  1. "I typed two places into an app. It planned four days to Lake Garda."
  2. "Amsterdam to Lake Garda, three nights included: €322."
  3. "I let an app plan my trip to Lake Garda. Look what it found."   <- PICK: a person doing it, curiosity that
     is paid off twice (stone-tower forest, Furka frame), the place everyone dreams of, over moving footage of Limone.
  4. "Stop planning road trips in twelve browser tabs."
  5. "An app found a forest of stone towers on my way to Lake Garda."

Two versions: a = voice (Kokoro am_michael 1.12, like a traveller to a friend) + short captions + quiet music;
b = no voice, big captions + music. Run: /tmp/claude-0/tts/bin/python productions/roamgem_reels/pilot1_app_plans_garda.py
"""
import glob, json, os, shutil, subprocess, sys
from PIL import Image, ImageDraw, ImageFilter, ImageOps
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import reelkit as rk  # noqa: E402
from reelkit import W, H, FPS, font, ease, BEBAS, INTER, WHITE  # noqa: E402

Image.MAX_IMAGE_PIXELS = None
P = "/tmp/claude-0/pilot1"
CAP, CLIPS, PH = f"{P}/cap", f"{P}/clips", f"{P}/photos"
OUT = "/home/user/roamgem-social"
MUSIC = "/tmp/claude-0/reel/music/135.mp3"
SLUG = "app_plans_garda"
DARK, GOLD, CREAM = (0, 45, 44), (255, 200, 61), (250, 247, 240)
TOTAL = 27.9

LINES = [("hook", "I let an app plan my trip to Lake Garda. Look what it found."),
         ("type", "I typed Amsterdam, Lake Garda, four days. Half a minute later:"),
         ("bill", "the whole trip, three nights included. About three hundred and twenty two euros."),
         ("toll", "It even says skipping the tolls saves about fifty eight."),
         ("gem1", "Day one: a forest full of stone towers. I'd never have found this."),
         ("gem3", "Day three: a photo frame on a Swiss mountain pass."),
         ("day", "And every day shows the fuel, the tolls, the vignette and the campsite."),
         ("end", "Try your own route. It's free.")]
AT = {"hook": 0.05, "type": 3.55, "bill": 7.45, "toll": 12.1, "gem1": 15.0, "gem3": 19.1, "day": 22.2, "end": 26.0}

# captions: (t0, t1, text) — a: short, under the voice; b: carry the whole story without sound
CAP_A = [(3.5, 6.3, "Amsterdam → Lake Garda, 4 days"), (6.3, 7.6, "planning… (30 s, sped up)"),
         (7.6, 12.0, "3 nights included: €322"), (12.0, 14.9, "Skip the tolls: about €58 less"),
         (14.9, 19.0, "Day 1: a forest of stone towers"), (19.0, 22.1, "Day 3: a frame on a Swiss pass"),
         (22.1, 25.9, "Day 3, line by line")]
CAP_B = [(3.5, 6.3, "I typed: Amsterdam → Lake Garda, 4 days"), (6.3, 7.6, "Planning… (30 s, sped up)"),
         (7.6, 12.0, "3 nights included: €322"), (12.0, 14.9, "Skip the toll roads: save about €58"),
         (14.9, 19.0, "Day 1: a forest full of stone towers"), (19.0, 22.1, "Day 3: a photo frame on a Swiss pass"),
         (22.1, 25.9, "Every day: fuel, tolls, vignette, campsite")]

# ---------- the app on screen ----------
_img = {}
def shot(name):
    if name not in _img: _img[name] = Image.open(f"{CAP}/{name}").convert("RGB")
    return _img[name]

def cam(img, cx, cy, w):
    """The phone screen through a 9:16 camera: centre (cx, cy) and width w in CSS px (screenshots are 3x)."""
    h = w * H / W
    x0 = min(max(cx - w / 2, 0), 390 - w) if w <= 390 else cx - w / 2
    y0 = max(cy - h / 2, 0)
    box = tuple(int(round(v * 3)) for v in (x0, y0, x0 + w, y0 + h))
    return img.crop(box).resize((W, H), Image.LANCZOS), (x0, y0, w)

def to_screen(view, x, y):
    x0, y0, w = view; k = W / w
    return (x - x0) * k, (y - y0) * k

def lerp(a, b, k): return a + (b - a) * k

def tap(im, view, x, y, k):
    """A tap dot (finger) that presses and fades: k 0..1."""
    sx, sy = to_screen(view, x, y)
    ov = Image.new("RGBA", im.size, (0, 0, 0, 0)); d = ImageDraw.Draw(ov)
    r = 46 + 40 * k; a = int(170 * (1 - k))
    d.ellipse((sx - r, sy - r, sx + r, sy + r), fill=(255, 255, 255, a // 2), outline=(0, 0, 0, a), width=6)
    d.ellipse((sx - 30, sy - 30, sx + 30, sy + 30), fill=(30, 30, 30, int(120 * (1 - k))))
    return Image.alpha_composite(im.convert("RGBA"), ov).convert("RGB")

def ring(im, view, box, t):
    """A gold outline round a part of the page (box in CSS px), drawn on with a soft pulse."""
    x, y, w, h = box
    a = to_screen(view, x - 6, y - 6); b = to_screen(view, x + w + 6, y + h + 6)
    ov = Image.new("RGBA", im.size, (0, 0, 0, 0)); d = ImageDraw.Draw(ov)
    k = ease(t / 0.35); wd = int(10 + 4 * abs(((t * 2) % 2) - 1))
    if k > 0: d.rounded_rectangle((*a, *b), radius=36, outline=GOLD + (int(255 * k),), width=wd)
    return Image.alpha_composite(im.convert("RGBA"), ov).convert("RGB")

def caption(im, text, t, big=False, y=None):
    """Dark pill, white bold text, readable on a phone; slides up a little as it lands."""
    f = font(INTER.format("Bold"), 64 if big else 54)
    d0 = ImageDraw.Draw(im)
    words, lines, cur = text.split(), [], ""
    for wd in words:
        test = (cur + " " + wd).strip()
        if d0.textlength(test, font=f) > W - 170: lines.append(cur); cur = wd
        else: cur = test
    lines.append(cur)
    lh = int(f.size * 1.25); bh = lh * len(lines) + 54
    wmax = max(d0.textlength(l, font=f) for l in lines) + 90
    k = ease(t / 0.22)
    yc = (y or 1560) + int(30 * (1 - k))
    ov = Image.new("RGBA", im.size, (0, 0, 0, 0)); d = ImageDraw.Draw(ov)
    d.rounded_rectangle((W / 2 - wmax / 2, yc - bh / 2, W / 2 + wmax / 2, yc + bh / 2), radius=34, fill=DARK + (int(235 * k),))
    for i, l in enumerate(lines):
        d.text((W / 2, yc - bh / 2 + 27 + lh * i + lh / 2), l, font=f, fill=(255, 255, 255, int(255 * k)), anchor="mm")
    return Image.alpha_composite(im.convert("RGBA"), ov).convert("RGB")

def place_tag(im, name, line, credit, t):
    """Name of the gem, where and its Google score, and the photo credit, over the photo."""
    im = im.convert("RGBA")
    grad = Image.new("L", (1, 700)); grad.putdata([int(220 * (i / 699) ** 1.4) for i in range(700)])
    sh = Image.new("RGBA", (W, 700), (0, 0, 0, 255)); sh.putalpha(grad.resize((W, 700)))
    im.alpha_composite(sh, (0, H - 700))
    im = im.convert("RGB")
    k = ease(t / 0.3); off = int(40 * (1 - k))
    f = rk.fit_size(name, BEBAS, 150, W - 120, 80)
    im = rk.shadow_text(im, (70, 1400 + off), name, font(BEBAS, f), anchor="ls")
    for j, l in enumerate(line.split("\n")):
        im = rk.shadow_text(im, (72, 1490 + 70 * j + off), l, font(INTER.format("Bold"), 54), anchor="ls",
                            fill=WHITE if j == 0 else GOLD, alpha=255, blur=6)
    d = ImageDraw.Draw(im)
    d.text((72, 1880), credit, font=font(INTER.format("Regular"), 30), fill=(220, 220, 220), anchor="ls")
    return im

def expand(bg, rect, photo, k):
    """The gem photo grows from its place on the page (rect, screen px) to full screen."""
    k = ease(k)
    x0, y0, x1, y1 = [lerp(a, b, k) for a, b in zip(rect, (0, 0, W, H))]
    w, h = int(x1 - x0), int(y1 - y0)
    im = bg.copy(); im.paste(ImageOps.fit(photo, (max(w, 2), max(h, 2))), (int(x0), int(y0)))
    return im

# ---------- footage ----------
def clip(src, start, secs, tag):
    return rk.clip_frames(f"{CLIPS}/{src}", start, secs + 0.2, f"{P}/work/{tag}")

def hook_frame(fr, t):
    im = fr
    k1, k2 = ease(0.4 + t / 0.4), ease((t - 1.75) / 0.25)   # words on screen from frame 0
    if k1 > 0:
        im = rk.shadow_text(im, (W // 2, 560 - int(30 * (1 - k1))), "I LET AN APP PLAN", font(BEBAS, 130))
        im = rk.shadow_text(im, (W // 2, 690 - int(30 * (1 - k1))), "MY TRIP TO LAKE GARDA", font(BEBAS, 118))
    if k2 > 0:
        im = rk.shadow_text(im, (W // 2, 860), "LOOK WHAT IT FOUND", font(BEBAS, 96), fill=GOLD)
    d = ImageDraw.Draw(im)
    d.text((W - 40, 1880), "Limone sul Garda · Pixabay", font=font(INTER.format("Regular"), 30), fill=(235, 235, 235), anchor="rs")
    return im

def end_frame(fr, t):
    im = Image.blend(fr, Image.new("RGB", fr.size, DARK), 0.55)
    k = ease(t / 0.25)
    im = rk.shadow_text(im, (W // 2, 860 - int(30 * (1 - k))), "roamgem.com", font(INTER.format("Bold"), 120))
    d = ImageDraw.Draw(im); f = font(INTER.format("Bold"), 60); tw = d.textlength("Plan yours free", font=f)
    d.rounded_rectangle((W / 2 - tw / 2 - 50, 960, W / 2 + tw / 2 + 50, 1080), radius=60, fill=GOLD)
    d.text((W / 2, 1020), "Plan yours free", font=f, fill=DARK, anchor="mm")
    return im

# ---------- the timeline ----------
def cap_y(t):
    if 6.3 <= t < 7.6: return 1790                    # under the planner's step label
    if 7.6 <= t < 12.0: return 1855                   # under the toll banner while the map shows
    if 12.0 <= t < 14.9: return 250                   # over the map, the toll banner is lower
    if 16.7 <= t < 19.0 or 20.5 <= t < 22.1: return 260   # over the photos, the name sits low
    return 1640 if t < 14.9 else 1700

def frames_in(tags):
    fs = sorted(glob.glob(f"{CAP}/0*.png"))
    return [os.path.basename(f) for f in fs if any(f.endswith(f"_{t}.png") for t in tags)]

def build(version, work):
    out = f"{work}/frames_{version}"; shutil.rmtree(out, ignore_errors=True); os.makedirs(out)
    caps = CAP_B if version == "b" else CAP_A
    hook_src = clip("px264800.mp4", 2.0, 3.6, "hook")
    end_src = clip("px142203.mp4", 3.0, 2.2, "end")
    typing = frames_in(["focus1", "type1", "ac1", "picked1", "type2", "ac2", "picked2", "filled"])
    planning = frames_in(["planning"])[1:]
    g1, g3 = Image.open(f"{PH}/gem1.jpg").convert("RGB"), Image.open(f"{PH}/gem3.jpg").convert("RGB")
    d1, d3 = "d1.png", "d3.png"
    n = int(round(TOTAL * FPS))
    for i in range(n):
        t = i / FPS
        if t < 3.5:                                   # hook over moving footage of Limone
            im = hook_frame(Image.open(hook_src[min(i, len(hook_src) - 1)]).convert("RGB"), t)
            if t > 3.2:                                # the phone screen slides up over it
                k = ease((t - 3.2) / 0.3); scr, _ = cam(shot(typing[0]), 195, 430, 390)
                im.paste(scr, (0, int(H * (1 - k))))
        elif t < 6.0:                                 # typing, sped up
            k = (t - 3.5) / 2.5
            name = typing[min(int(k * len(typing)), len(typing) - 1)]
            im, view = cam(shot(name), 195, lerp(420, 400, k), lerp(390, 350, ease(k)))
            if k < 0.15: im = tap(im, view, 195, 340, k / 0.15)
        elif t < 6.4:                                 # tap "Plan my trip"
            k = (t - 6.0) / 0.4
            im, view = cam(shot("0026_button.png"), 195, 400, 390)
            im = tap(im, view, 195, 470, k)
        elif t < 7.6:                                 # the planner works (30 s in 1.2 s)
            k = (t - 6.4) / 1.2
            im, view = cam(shot(planning[min(int(k * len(planning)), len(planning) - 1)]), 195, 430, 390)
            d = ImageDraw.Draw(im); s = int(round(30 * k))
            d.rounded_rectangle((W - 300, 1210, W - 50, 1330), radius=30, fill=DARK)
            d.text((W - 175, 1270), f"0:{s:02d}", font=font(INTER.format("Bold"), 72), fill=(255, 255, 255), anchor="mm")
        elif t < 12.0:                                # result: route map, then the whole-trip bill
            k = (t - 7.6) / 4.4
            if k < 0.35: cy, w = 330, 390
            else:
                m = ease((k - 0.35) / 0.4); cy, w = lerp(330, 800, m), lerp(390, 340, m)
            im, view = cam(shot(d1), 195, cy, w)
            if k > 0.75: im = ring(im, view, (16, 802, 358, 109), t - 7.6 - 0.75 * 4.4)
        elif t < 14.9:                                # the toll-free tip
            k = ease((t - 12.0) / 0.6)
            im, view = cam(shot(d1), 195, lerp(800, 600, k), lerp(340, 370, k))
            if t > 12.5: im = ring(im, view, (16, 490, 358, 165), t - 12.5)
        elif t < 19.0:                                # day 1 gem: on the page, then the photo full screen
            if t < 16.3:
                k = ease((t - 14.9) / 0.5)
                im, view = cam(shot(d1), 195, lerp(3150, 3330, k), 390)
                if t > 15.4: im = ring(im, view, (40, 3176, 312, 300), t - 15.4)
            else:
                bg, view = cam(shot(d1), 195, 3330, 390)
                a = to_screen(view, 52, 3188); b = to_screen(view, 340, 3368)
                if t < 16.7: im = expand(bg, (*a, *b), g1, (t - 16.3) / 0.4)
                else:
                    im = rk.ken_burns(g1, t - 16.7, 2.3, 0.10)
                    im = place_tag(im, "STEINMÄNNCHEN", "Kleve, Germany\n4.8 on Google · 355 reviews",
                                   "Photo via Google Maps, as shown in the RoamGem trip", t - 16.7)
        elif t < 22.1:                                # day 3 gem
            if t < 20.1:
                im, view = cam(shot(d3), 195, 3560, 390)
                if t > 19.3: im = ring(im, view, (40, 3370, 312, 360), t - 19.3)
            else:
                bg, view = cam(shot(d3), 195, 3560, 390)
                a = to_screen(view, 52, 3382); b = to_screen(view, 340, 3562)
                if t < 20.5: im = expand(bg, (*a, *b), g3, (t - 20.1) / 0.4)
                else:
                    im = rk.ken_burns(g3, t - 20.5, 1.6, 0.08)
                    im = place_tag(im, "FOTO SPOT FURKA", "Obergoms, Switzerland\n4.9 on Google · 541 reviews",
                                   "Photo via Google Maps, as shown in the RoamGem trip", t - 20.5)
        elif t < 25.9:                                # day 3 costs, line by line
            k = (t - 22.1) / 3.8
            m = ease(k / 0.25)
            im, view = cam(shot(d3), 195, lerp(2560, 2690, m), lerp(390, 330, m))
            rows = [2602, 2646, 2690, 2734, 2781]
            j = min(int(max(k - 0.2, 0) / 0.16), 4)
            if k > 0.2: im = ring(im, view, (36, rows[j] - 21, 318, 42), (t - 22.1 - 0.2 * 3.8) % (0.16 * 3.8) + 0.4)
        else:                                         # end card, short
            k = t - 25.9
            im = end_frame(Image.open(end_src[min(int(k * FPS), len(end_src) - 1)]).convert("RGB"), k)
        for t0, t1, text in caps:                     # captions where they cover nothing the shot is about
            if t0 <= t < t1: im = caption(im, text, t - t0, big=version == "b", y=cap_y(t))
        im.save(f"{out}/{i:05d}.jpg", quality=92)
    return out

def thumb(path):
    im = rk.ken_burns(Image.open(f"{PH}/gem3.jpg").convert("RGB"), 0, 1, 0)
    im = Image.blend(im, Image.new("RGB", im.size, (0, 0, 0)), 0.25)
    im = rk.shadow_text(im, (W // 2, 330), "I LET AN APP PLAN", font(BEBAS, 140))
    im = rk.shadow_text(im, (W // 2, 470), "MY TRIP TO LAKE GARDA", font(BEBAS, 122))
    im = rk.shadow_text(im, (W // 2, 1650), "LOOK WHAT IT FOUND", font(BEBAS, 120), fill=GOLD)
    im.save(path, quality=90)

def main():
    work = f"{P}/work"; os.makedirs(work, exist_ok=True); os.makedirs(OUT, exist_ok=True)
    # voice: trimmed lines (Kokoro pads each with silence)
    sys.path.insert(0, "/tmp/claude-0/tts"); from say import say
    voice = []
    for k, text in LINES:
        mp3, wav = f"{P}/vo/{k}.mp3", f"{P}/vo/{k}_t.wav"
        if not os.path.exists(mp3): say(text, "am_michael", mp3, speed=1.12)
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", mp3, "-af", "silenceremove=start_periods=1:start_threshold=-45dB,areverse,"
                        "silenceremove=start_periods=1:start_threshold=-45dB,areverse", wav], check=True)
        voice.append((wav, AT[k]))
    for v in sys.argv[1:] or ["a", "b"]:
        fr = build(v, work)
        name = "traveller_voice" if v == "a" else "captions_music"
        mp4 = f"{OUT}/pilot1_{v}_{SLUG}.mp4"
        if v == "a": rk.encode_narrated(fr, TOTAL, voice, mp4, bed=MUSIC, bed_start=6.0)
        else: rk.encode_with_music(fr, TOTAL, MUSIC, 6.0, mp4, loudness=-14)
        thumb(f"{OUT}/pilot1_{v}_{SLUG}_thumb.jpg")
        print(v, name, mp4)

if __name__ == "__main__":
    main()
