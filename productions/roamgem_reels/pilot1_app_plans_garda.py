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

DAILY USE (mix v4, 21 Dec): every topic-specific value (route typed, gems, cost day, clips, music, the 5 hooks, spoken
lines and their times, captions) lives in a JSON spec; specs/pilot1_app_plans_garda.json is this pilot. New topic:
  1. copy the spec, set plan/work/slug, run  node pilot1_capture.js <spec>  (plans the trip on the live planner, as any
     visitor) and  node pilot1_boxes.js <spec>  (day screenshots + where everything sits on the page);
  2. read <work>/cap/trip_text.txt and GET /api/trips/<id> for the facts; fill gems (photos via the trip's /api/photos),
     lines, captions; leave "override" out (the positions then come from boxes.json);
  3. /tmp/claude-0/tts/bin/python pilot1_app_plans_garda.py a b --spec <spec>   (add --out <dir> to try it elsewhere).
"""
import glob, json, os, shutil, subprocess, sys
from PIL import Image, ImageDraw, ImageFilter, ImageOps
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import reelkit as rk  # noqa: E402
from reelkit import W, H, FPS, font, ease, BEBAS, INTER, WHITE  # noqa: E402

Image.MAX_IMAGE_PIXELS = None
HERE = os.path.dirname(os.path.abspath(__file__))
def arg(name, default=None):
    a = sys.argv
    return a[a.index(name) + 1] if name in a and a.index(name) + 1 < len(a) else default

SPEC = json.load(open(arg("--spec", os.path.join(HERE, "specs", "pilot1_app_plans_garda.json"))))
P = SPEC["work"]
CAP = f"{P}/cap"
def at_work(f): return f if os.path.isabs(f) else os.path.join(P, f)
OUT = arg("--out", "/home/user/roamgem-social")
MUSIC = at_work(SPEC["music"])
SLUG = SPEC["slug"]
PREFIX = SPEC.get("out_prefix", "pilot1")
DARK, GOLD, CREAM = (0, 45, 44), (255, 200, 61), (250, 247, 240)
TOTAL = float(SPEC["total"])
SEG = SPEC["seg"]  # when each part ends: hook, type, button, planning, bill, toll, gem1, gem2, costs (then the end card)
OV = SPEC.get("override", {})

assert len(SPEC["hooks"]) == 5, "write 5 hook candidates and pick the strongest"
assert len(SPEC["gems"]) == 2, "two gems: the first one pans in, the second one is shown as it is"
LINES = [tuple(x) for x in SPEC["lines"]]
AT = SPEC["at"]  # when each spoken line starts

# captions: (t0, t1, text) — a: short, under the voice; b: carry the whole story without sound
CAP_A = [tuple(c) for c in SPEC["cap_a"]]
CAP_B = [tuple(c) for c in SPEC["cap_b"]]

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
    return rk.clip_frames(at_work(src), start, secs + 0.2, f"{P}/work/{tag}")

def hook_frame(fr, t):
    im = fr
    k1, k2 = ease(0.4 + t / 0.4), ease((t - 1.75) / 0.25)   # words on screen from frame 0
    if k1 > 0:
        for j, (txt, size) in enumerate(SPEC["hook_text"]):
            im = rk.shadow_text(im, (W // 2, 560 + 130 * j - int(30 * (1 - k1))), txt, font(BEBAS, rk.fit_size(txt, BEBAS, size, W - 80, 60)))
    if k2 > 0:
        im = rk.shadow_text(im, (W // 2, 560 + 130 * len(SPEC["hook_text"]) + 40), SPEC["hook_text_2"], font(BEBAS, 96), fill=GOLD)
    d = ImageDraw.Draw(im)
    d.text((W - 40, 1880), SPEC["footage_credit"], font=font(INTER.format("Regular"), 30), fill=(235, 235, 235), anchor="rs")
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
    S = SEG
    if S["type"] + 0.3 <= t < S["planning"]: return 1790                 # under the planner's step label
    if S["planning"] <= t < S["bill"]: return 1855                        # under the toll banner while the map shows
    if S["bill"] <= t < S["toll"]: return 250                             # over the map, the toll banner is lower
    if S["toll"] + 1.8 <= t < S["gem1"] or S["gem1"] + 1.5 <= t < S["gem2"]: return 260   # over the photos, the name sits low
    return 1640 if t < S["toll"] else 1700

def frames_in(tags):
    fs = sorted(glob.glob(f"{CAP}/0*.png"))
    return [os.path.basename(f) for f in fs if any(f.endswith(f"_{t}.png") for t in tags)]

def layout():
    """Where things sit on the trip page (CSS px), from the capture's boxes.json; the spec's override pins exact values."""
    bx = json.load(open(f"{CAP}/boxes.json"))
    d1 = bx["1"]
    L = {"whole": OV.get("whole") or [round(v) for v in d1["whole"]]}
    chip = d1.get("chip") or [16, d1["banner"][1] - 13, 358, 165]
    L["chip"] = OV.get("chip") or [round(v) for v in chip]
    L["bill_cy"] = OV.get("bill_cy", L["whole"][1])
    L["toll_cy"] = OV.get("toll_cy", L["chip"][1] + 110)
    for n, g in (("gem1", SPEC["gems"][0]), ("gem2", SPEC["gems"][1])):
        b = bx[str(g["day"])]; x, y, w, h = b["gemimg"]; ny, nh = b["gemname"][1], b["gemname"][3]
        o = OV.get(n, {})
        L[n] = {"cam_y": o.get("cam_y", y + 160), "ring": o.get("ring", [x - 12, y - 12, w + 24, ny + nh - y + 26]),
                "img": o.get("img", [x, y, x + w, y + h])}
    rows = OV.get("cost_rows") or [round(r[1] + r[3] / 2) for r in bx[str(SPEC["cost_day"])]["costrows"]]
    L["cost_rows"] = rows
    L["cost_cy"] = OV.get("cost_cy", [rows[0] - 42, rows[min(2, len(rows) - 1)]])
    return L

def build(version, work):
    out = f"{work}/frames_{version}"; shutil.rmtree(out, ignore_errors=True); os.makedirs(out)
    caps = CAP_B if version == "b" else CAP_A
    S, L = SEG, layout()
    hook_src = clip(SPEC["clips"]["hook"]["file"], SPEC["clips"]["hook"]["start"], S["hook"] + 0.1, "hook")
    end_src = clip(SPEC["clips"]["end"]["file"], SPEC["clips"]["end"]["start"], TOTAL - S["costs"] + 0.2, "end")
    typing = frames_in(["focus1", "type1", "ac1", "picked1", "type2", "ac2", "picked2", "filled"])
    planning = frames_in(["planning"])[1:]
    button = frames_in(["button"])[0]
    g1, g3 = (Image.open(at_work(g["photo"])).convert("RGB") for g in SPEC["gems"])
    G1, G3 = SPEC["gems"]
    d1, d3, dc = f"d{G1['day']}.png", f"d{G3['day']}.png", f"d{SPEC['cost_day']}.png"
    whole, chip = L["whole"], L["chip"]
    n = int(round(TOTAL * FPS))
    for i in range(n):
        t = i / FPS
        if t < S["hook"]:                             # hook over moving footage of the place
            im = hook_frame(Image.open(hook_src[min(i, len(hook_src) - 1)]).convert("RGB"), t)
            if t > S["hook"] - 0.3:                    # the phone screen slides up over it
                k = ease((t - S["hook"] + 0.3) / 0.3); scr, _ = cam(shot(typing[0]), 195, 430, 390)
                im.paste(scr, (0, int(H * (1 - k))))
        elif t < S["type"]:                           # typing, sped up
            k = (t - S["hook"]) / (S["type"] - S["hook"])
            name = typing[min(int(k * len(typing)), len(typing) - 1)]
            im, view = cam(shot(name), 195, lerp(420, 400, k), lerp(390, 350, ease(k)))
            if k < 0.15: im = tap(im, view, 195, 340, k / 0.15)
        elif t < S["button"]:                         # tap "Plan my trip"
            k = (t - S["type"]) / (S["button"] - S["type"])
            im, view = cam(shot(button), 195, 400, 390)
            im = tap(im, view, 195, 470, k)
        elif t < S["planning"]:                       # the planner works (half a minute in about a second)
            k = (t - S["button"]) / (S["planning"] - S["button"])
            im, view = cam(shot(planning[min(int(k * len(planning)), len(planning) - 1)]), 195, 430, 390)
            d = ImageDraw.Draw(im); sec = int(round(SPEC.get("planning_secs", 30) * k))
            d.rounded_rectangle((W - 300, 1210, W - 50, 1330), radius=30, fill=DARK)
            d.text((W - 175, 1270), f"{sec // 60}:{sec % 60:02d}", font=font(INTER.format("Bold"), 72), fill=(255, 255, 255), anchor="mm")
        elif t < S["bill"]:                           # result: route map, then the whole-trip bill
            ln = S["bill"] - S["planning"]; k = (t - S["planning"]) / ln
            if k < 0.35: cy, w = 330, 390
            else:
                m = ease((k - 0.35) / 0.4); cy, w = lerp(330, L["bill_cy"], m), lerp(390, 340, m)
            im, view = cam(shot(d1), 195, cy, w)
            if k > 0.75: im = ring(im, view, tuple(whole), t - S["planning"] - 0.75 * ln)
        elif t < S["toll"]:                           # the toll-free tip
            k = ease((t - S["bill"]) / 0.6)
            im, view = cam(shot(d1), 195, lerp(L["bill_cy"], L["toll_cy"], k), lerp(340, 370, k))
            if t > S["bill"] + 0.5: im = ring(im, view, tuple(chip), t - S["bill"] - 0.5)
        elif t < S["gem1"]:                           # first gem: on the page, then the photo full screen
            g = L["gem1"]; t0 = S["toll"]
            if t < t0 + 1.4:
                k = ease((t - t0) / 0.5)
                im, view = cam(shot(d1), 195, lerp(g["cam_y"] - 180, g["cam_y"], k), 390)
                if t > t0 + 0.5: im = ring(im, view, tuple(g["ring"]), t - t0 - 0.5)
            else:
                bg, view = cam(shot(d1), 195, g["cam_y"], 390)
                a = to_screen(view, *g["img"][:2]); b = to_screen(view, *g["img"][2:])
                if t < t0 + 1.8: im = expand(bg, (*a, *b), g1, (t - t0 - 1.4) / 0.4)
                else:
                    im = rk.ken_burns(g1, t - t0 - 1.8, S["gem1"] - t0 - 1.8, 0.10)
                    im = place_tag(im, G1["name"], G1["line"], G1["credit"], t - t0 - 1.8)
        elif t < S["gem2"]:                           # second gem
            g = L["gem2"]; t0 = S["gem1"]
            if t < t0 + 1.1:
                im, view = cam(shot(d3), 195, g["cam_y"], 390)
                if t > t0 + 0.3: im = ring(im, view, tuple(g["ring"]), t - t0 - 0.3)
            else:
                bg, view = cam(shot(d3), 195, g["cam_y"], 390)
                a = to_screen(view, *g["img"][:2]); b = to_screen(view, *g["img"][2:])
                if t < t0 + 1.5: im = expand(bg, (*a, *b), g3, (t - t0 - 1.1) / 0.4)
                else:
                    im = rk.ken_burns(g3, t - t0 - 1.5, S["gem2"] - t0 - 1.5, 0.08)
                    im = place_tag(im, G3["name"], G3["line"], G3["credit"], t - t0 - 1.5)
        elif t < S["costs"]:                          # one day's costs, line by line
            ln = S["costs"] - S["gem2"]; k = (t - S["gem2"]) / ln
            m = ease(k / 0.25)
            im, view = cam(shot(dc), 195, lerp(*L["cost_cy"], m), lerp(390, 330, m))
            rows = L["cost_rows"]; step = 0.8 / len(rows)
            j = min(int(max(k - 0.2, 0) / step), len(rows) - 1)
            if k > 0.2: im = ring(im, view, (36, rows[j] - 21, 318, 42), (t - S["gem2"] - 0.2 * ln) % (step * ln) + 0.4)
        else:                                         # end card, short
            k = t - S["costs"]
            im = end_frame(Image.open(end_src[min(int(k * FPS), len(end_src) - 1)]).convert("RGB"), k)
        for t0, t1, text in caps:                     # captions where they cover nothing the shot is about
            if t0 <= t < t1: im = caption(im, text, t - t0, big=version == "b", y=cap_y(t))
        im.save(f"{out}/{i:05d}.jpg", quality=92)
    return out

def thumb(path):
    T = SPEC["thumb"]
    im = rk.ken_burns(Image.open(at_work(T["photo"])).convert("RGB"), 0, 1, 0)
    im = Image.blend(im, Image.new("RGB", im.size, (0, 0, 0)), 0.25)
    for j, (txt, size) in enumerate(T["top"]):
        im = rk.shadow_text(im, (W // 2, 330 + 140 * j), txt, font(BEBAS, rk.fit_size(txt, BEBAS, size, W - 80, 60)))
    im = rk.shadow_text(im, (W // 2, 1650), T["bottom"], font(BEBAS, rk.fit_size(T["bottom"], BEBAS, 120, W - 80, 60)), fill=GOLD)
    im.save(path, quality=90)

def main():
    work = f"{P}/work"; os.makedirs(work, exist_ok=True); os.makedirs(OUT, exist_ok=True)
    # voice: trimmed lines (Kokoro pads each with silence)
    sys.path.insert(0, "/tmp/claude-0/tts"); from say import say
    voice = []
    for k, text in LINES:
        mp3, wav = f"{P}/vo/{k}.mp3", f"{P}/vo/{k}_t.wav"
        os.makedirs(f"{P}/vo", exist_ok=True)
        said = mp3[:-4] + ".txt"  # a line whose text changed is spoken again
        if not os.path.exists(mp3) or (os.path.exists(said) and open(said).read() != text):
            say(text, "am_michael", mp3, speed=1.12); open(said, "w").write(text)
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", mp3, "-af", "silenceremove=start_periods=1:start_threshold=-45dB,areverse,"
                        "silenceremove=start_periods=1:start_threshold=-45dB,areverse", wav], check=True)
        voice.append((wav, AT[k]))
    vs = [a for i, a in enumerate(sys.argv[1:], 1) if a in ("a", "b") and sys.argv[i - 1] not in ("--spec", "--out")]
    for v in vs or ["a", "b"]:
        fr = build(v, work)
        name = "traveller_voice" if v == "a" else "captions_music"
        mp4 = f"{OUT}/{PREFIX}_{v}_{SLUG}.mp4"
        if v == "a": rk.encode_narrated(fr, TOTAL, voice, mp4, bed=MUSIC, bed_start=SPEC.get("music_start", 6.0))
        else: rk.encode_with_music(fr, TOTAL, MUSIC, SPEC.get("music_start", 6.0), mp4, loudness=-14)
        thumb(f"{OUT}/{PREFIX}_{v}_{SLUG}_thumb.jpg")
        print(v, name, mp4)

if __name__ == "__main__":
    main()
