"""Bumble & the Gem Team, pilot v2 (about 70 s, 16:9 1920x1080, 24 fps): "The Mountain in the Water", now with AI art.

v1 (pilot.py, our own PIL drawings) was "iets te amateuristisch" (Jarne, 23 Dec). v2 keeps the cast, the story and the real trip
(https://roamgem.com/trips/cmxig7imo002sa4agvsmeqnlz: Munich -> Salzburg -> Hallstatt, day-2 hidden gem Vorderer Gosausee),
but every picture is a Grok Imagine still or short video shot (imagine.py), made from ONE character model sheet as the
reference so the characters stay the same. Stills move with slow camera moves; all text is ours (Fredoka, OFL), never AI text.
Sound: a Mixkit kids jingle for the 15 s title intro only (with the team call chanted over it), then NO music bed: dialogue
(Kokoro voices) and a few soft, non-tonal effects (whoosh, camera click, sparkle shimmer, pop).

Work folder KIDS_V2_DIR (default /tmp/claude-0/kids_v2) must hold img/, vid/ (from imagine.py) and m897.mp3.
Run with the Kokoro venv:  /tmp/claude-0/tts/bin/python productions/roamgem_kids/pilot_v2.py [--still t1,t2]
Output: productions/roamgem_kids/out/gemteam_v2_pilot.mp4 (+ .srt, contact sheet).
"""
import json, math, os, random, subprocess, sys
from multiprocessing import Pool
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from gemkit import decode_polyline  # noqa: E402
from sheet_v2 import font  # noqa: E402

D = os.environ.get("KIDS_V2_DIR", "/tmp/claude-0/kids_v2")
OUT_DIR = os.path.join(HERE, "out")
W, H, FPS = 1920, 1080, 24
INK, SOFT, ACCENT, CREAM, GOLD = (64, 42, 62), (130, 96, 120), (150, 60, 220), (255, 250, 238), (255, 206, 72)
MUSIC = f"{D}/m897.mp3"        # Mixkit "children" track 897 (Mixkit Stock Music Free License), via /api/stock/music
INTRO_MUSIC_END = 14.6         # the jingle's first phrase ends here; after the intro there is no music at all
TRIP = "/tmp/claude-0/kids_pilot/trip.json"

VOICES = {"N": ("bf_emma", 0.95, 1.0), "MILA": ("af_heart", 1.0, 1.12), "BO": ("am_puck", 1.05, 1.28),
          "KIKI": ("af_bella", 1.0, 1.16), "PIM": ("af_sky", 0.95, 1.3), "BUMBLE": ("am_santa", 1.0, 1.0)}

# Visual segments: ("vid", name, from_s) plays the AI shot from that second; ("still", image, (z0, z1, cx0, cy0, cx1, cy1))
# is a slow camera move (zoom z, centre cx/cy as a share of the picture). A shot's segments run one after the other, each
# for its "len" seconds; the last one fills the rest of the shot.
SHOTS = [
    dict(id="title", min=4.3, pre=1.4, post=0.0, cut="hard",
         seg=[("vid", "v_intro", 0.0, 4.3)],
         lines=[("i1", "N", "Bumble... and the Gem Team!")], fx=[("sparkle", 0.7, 0.8)], hud=["logo"]),
    *[dict(id=f"name_{k}", min=1.25, pre=0.12, post=0.05, cut="hard",
           seg=[("still", "s_intro_1", (2.3, 2.45, cx, cy, cx, cy - 0.01))],
           lines=[(f"n_{k}", k.upper(), f"I'm {k.capitalize()}!")], fx=[("pop", 0.02, 0.9)], hud=[f"tag_{k}"])
      for k, cx, cy in (("mila", 0.17, 0.42), ("bo", 0.32, 0.40), ("kiki", 0.46, 0.42), ("pim", 0.58, 0.50))],
    dict(id="bumble", min=1.5, pre=0.1, post=0.1, cut="hard",
         seg=[("still", "s_intro_1", (1.9, 2.0, 0.76, 0.50, 0.76, 0.50))],
         lines=[("n_bumble", "BUMBLE", "And I'm Bumble! Toot-toot!")], fx=[("pop", 0.02, 0.9)], hud=["tag_bumble"]),
    dict(id="call", min=3.6, pre=0.25, post=0.4, cut="hard",
         seg=[("still", "s_cheer_0", (1.0, 1.1, 0.5, 0.5, 0.5, 0.46))],
         lines=[("call", "ALL", "Map out, eyes open... let's find a gem!")], fx=[("sparkle", 2.6, 1.0)], hud=["logo_ep"]),
    # ---- the episode: from here on, no music
    dict(id="mission", pre=0.3, post=0.4, cut="dissolve",
         seg=[("still", "s_mission_0", (1.0, 1.1, 0.5, 0.5, 0.45, 0.55), 6.2), ("still", "s_mission_0", (1.55, 1.65, 0.58, 0.42, 0.55, 0.42))],
         lines=[("m1", "MILA", "Today's mission: drive to Hallstatt, in Austria, and find a hidden gem!"),
                ("m2", "PIM", "What's a hidden gem?"),
                ("m3", "KIKI", "A super special place, that few people know!"),
                ("m4", "BO", "Come with us! Gem Team, let's go!")], fx=[], hud=["mission"]),
    dict(id="road", pre=0.3, post=0.3, cut="hard",
         seg=[("vid", "v_road", 0.0, 6.0), ("still", "s_road_0", (1.0, 1.08, 0.5, 0.5, 0.5, 0.52))],
         lines=[("r1", "N", "Bumble drives past Salzburg, into the mountains."),
                ("r2", "BUMBLE", "Up the hills I go! Toot-toot!")], fx=[("whoosh", 0.0, 0.9)], hud=["routemap"]),
    dict(id="inside", pre=0.3, post=0.4, cut="dissolve",
         seg=[("vid", "v_inside", 0.0, 3.0), ("still", "s_inside_1", (1.04, 1.12, 0.5, 0.5, 0.42, 0.5))],
         lines=[("r3", "PIM", "Are we there yet?"),
                ("r4", "MILA", "Almost! Our gem is a lake, close to Hallstatt.")], fx=[], hud=[]),
    dict(id="arrive", pre=0.3, post=0.3, cut="hard",
         seg=[("vid", "v_arrive", 0.0, 3.8), ("still", "s_arrive_1", (1.0, 1.08, 0.5, 0.45, 0.5, 0.42))],
         lines=[("a1", "KIKI", "Wow! Look at that!"),
                ("a2", "MILA", "This is our hidden gem: the lake called Gosausee.", "This is our hidden gem: the lake called Go-zow-zay."),
                ("a3", "BO", "And that snowy mountain is the Dachstein!")],
         fx=[("whoosh", 0.0, 0.9)], hud=["place"]),
    dict(id="task", pre=0.2, post=0.2, cut="dissolve", pauses={"t2": 3.8},
         seg=[("vid", "v_mirror", 0.0, 3.4), ("still", "s_mirror_0", (1.0, 1.25, 0.5, 0.5, 0.45, 0.66))],
         lines=[("t1", "N", "Here's our gem task! The water is as still as a mirror."),
                ("t2", "MILA", "Can you find the mountain... in the water?")], fx=[], hud=["timer"]),
    dict(id="found_it", pre=0.15, post=0.2, cut="hard",
         seg=[("vid", "v_point", 0.0, 1.9), ("still", "s_point_0", (1.0, 1.06, 0.5, 0.5, 0.45, 0.5))],
         lines=[("t3", "PIM", "There it is! It's upside down!")], fx=[], hud=[]),
    dict(id="reveal", min=2.6, pre=0.2, post=0.3, cut="hard",
         seg=[("still", "s_mirror_0", (1.0, 1.06, 0.5, 0.5, 0.5, 0.53))],
         lines=[("t4", "BO", "You found it! Well done!")], fx=[("sparkle", 0.1, 1.0)], hud=["ring"]),
    dict(id="photo", pre=0.2, post=0.5, cut="hard",
         seg=[("still", "s_photo_0", (1.0, 1.1, 0.5, 0.5, 0.4, 0.45))],
         lines=[("t5", "KIKI", "Smile... click!")], fx=[("click", -0.25, 1.0)], hud=["flash"]),
    dict(id="cheer", pre=0.15, post=0.4, cut="hard",
         seg=[("vid", "v_cheer", 0.0, 5.0)],
         lines=[("g1", "ALL", "Gem found!"), ("g2", "BUMBLE", "Toot-toot! Mission accomplished!")],
         fx=[("sparkle", 0.1, 1.0)], hud=["found"]),
    dict(id="end", pre=0.3, post=2.8, cut="dissolve",
         seg=[("still", "s_bye_0", (1.0, 1.08, 0.5, 0.5, 0.5, 0.44))],
         lines=[("e1", "N", "Thank you for helping, gem seeker! See you on our next road trip!")], fx=[], hud=["end"]),
]


def dur(p): return float(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", p]))


def voice_file(key, who, spoken):
    path = f"{D}/v/{key}.mp3"
    if os.path.exists(path): return path
    sys.path.insert(0, "/tmp/claude-0/tts")
    from say import say
    if who == "ALL":   # the four kids together, a few ms apart so it sounds like a group
        parts = []
        for j, k in enumerate(("MILA", "BO", "KIKI", "PIM")):
            v, sp, pitch = VOICES[k]; pp = f"{D}/v/{key}_{k}.mp3"
            say(spoken, v, pp, speed=sp, pitch=pitch); parts.append((pp, [0, 40, 70, 25][j]))
        ins = sum((["-i", p] for p, _ in parts), [])
        flt = ";".join(f"[{j}:a]adelay={ms}|{ms}[a{j}]" for j, (_, ms) in enumerate(parts))
        flt += ";" + "".join(f"[a{j}]" for j in range(4)) + "amix=inputs=4:normalize=0,volume=0.5[o]"
        subprocess.run(["ffmpeg", "-y", "-v", "error", *ins, "-filter_complex", flt, "-map", "[o]", "-b:a", "160k", path], check=True)
    else:
        v, sp, pitch = VOICES[who]
        say(spoken, v, path, speed=sp, pitch=pitch)
    return path


def timeline():
    t = 0.0; shots = []; voice = []; subs = []; fx = []
    for sh in SHOTS:
        start = t; t += sh["pre"]; at = {}
        for ln in sh["lines"]:
            key, who, cap = ln[:3]; spoken = ln[3] if len(ln) > 3 else cap
            p = voice_file(key, who, spoken); L = dur(p)
            voice.append((p, t)); subs.append((t, t + L + 0.1, cap)); at[key] = (t, t + L)
            t += L + 0.2 + sh.get("pauses", {}).get(key, 0)
        t += sh["post"]
        t = max(t, start + sh.get("min", 0))
        for name, off, vol in sh["fx"]: fx.append((name, max(0.0, start + off), vol))
        shots.append(dict(sh, start=start, end=t, at=at))
    return shots, voice, subs, fx, t


# ------------------------------------------------------------------------------------------------------------ pictures
_STILL, _VID = {}, {}


def still(name):
    if name not in _STILL:
        im = Image.open(f"{D}/img/{name}.jpg").convert("RGB").resize((W * 3 // 2, H * 3 // 2), Image.LANCZOS)
        _STILL[name] = im.filter(ImageFilter.UnsharpMask(radius=2, percent=60, threshold=2))
    return _STILL[name]


def vid_frames(name):
    d = f"{D}/vf/{name}"
    if not os.path.isdir(d):
        os.makedirs(d)
        subprocess.run(["ffmpeg", "-v", "error", "-i", f"{D}/vid/{name}.mp4", "-vf",
                        "scale=1920:1080:flags=lanczos,unsharp=5:5:0.5:5:5:0.0", "-q:v", "2", f"{d}/%04d.jpg"], check=True)
    return sorted(os.listdir(d))


def ease(x):
    x = max(0.0, min(1.0, x)); return x * x * (3 - 2 * x)


def kb(name, p, z0, z1, cx0, cy0, cx1, cy1):
    """Camera move over a still: zoom and centre eased from start to end, subpixel-smooth (EXTENT transform)."""
    src = still(name); e = ease(p)
    z = z0 + (z1 - z0) * e; cx = (cx0 + (cx1 - cx0) * e) * src.width; cy = (cy0 + (cy1 - cy0) * e) * src.height
    w, h = src.width / z, src.height / z
    x0 = min(max(0, cx - w / 2), src.width - w); y0 = min(max(0, cy - h / 2), src.height - h)
    return src.transform((W, H), Image.EXTENT, (x0, y0, x0 + w, y0 + h), Image.BICUBIC)


def shot_picture(sh, lt):
    segs = sh["seg"]; t0 = 0.0; total = sh["end"] - sh["start"]
    for i, s in enumerate(segs):
        last = i == len(segs) - 1
        ln = total - t0 if last else s[3]
        if lt < t0 + ln or last:
            u = lt - t0
            if s[0] == "vid":
                files = vid_frames(s[1]); k = min(len(files) - 1, int((s[2] + u) * FPS))
                return Image.open(f"{D}/vf/{s[1]}/{files[k]}").convert("RGB")
            return kb(s[1], u / max(0.01, ln), *s[2])
        t0 += ln


# ---------------------------------------------------------------------------------------------------------------- HUD
def pill(d, x0, y0, x1, y1, fill=CREAM, outline=INK, w=5):
    d.rounded_rectangle((x0, y0, x1, y1), radius=(y1 - y0) / 2, fill=fill, outline=outline, width=w)


def gem(d, cx, cy, r, fill=(175, 80, 255)):
    pts = [(cx - r, cy - r * 0.35), (cx - r * 0.55, cy - r * 0.85), (cx + r * 0.55, cy - r * 0.85), (cx + r, cy - r * 0.35), (cx, cy + r)]
    d.polygon(pts, fill=fill, outline=INK, width=max(2, int(r / 6)))
    d.line([(cx - r, cy - r * 0.35), (cx + r, cy - r * 0.35)], fill=(225, 190, 255), width=max(2, int(r / 8)))


def star(d, cx, cy, r, col=(255, 246, 190)):
    k = r * 0.22
    d.polygon([(cx, cy - r), (cx + k, cy - k), (cx + r, cy), (cx + k, cy + k), (cx, cy + r), (cx - k, cy + k), (cx - r, cy), (cx - k, cy - k)], fill=col)


def shadowed(im, draw_fn):
    """Draw a HUD element with a soft drop shadow so it sits on any picture."""
    lay = Image.new("RGBA", im.size, (0, 0, 0, 0)); draw_fn(ImageDraw.Draw(lay))
    sh = Image.new("RGBA", im.size, (0, 0, 0, 0)); sh.paste((40, 20, 50, 110), (0, 0), lay.split()[3])
    sh = sh.filter(ImageFilter.GaussianBlur(10))
    base = im.convert("RGBA"); base.alpha_composite(sh, (0, 8)); base.alpha_composite(lay)
    return base.convert("RGB")


def logo(d, cx, cy, s, sub=None):
    f = font(700, int(78 * s)); tw = d.textlength("Bumble & the Gem Team", font=f)
    w = tw + 170 * s; h = 130 * s
    pill(d, cx - w / 2, cy - h / 2, cx + w / 2, cy + h / 2, w=int(7 * s) or 1)
    gem(d, cx - w / 2 + 72 * s, cy + 2 * s, 34 * s)
    d.text((cx + 40 * s, cy), "Bumble & the Gem Team", font=f, fill=INK, anchor="mm")
    if sub:
        fs = font(600, int(36 * s)); sw = d.textlength(sub, font=fs) + 70 * s
        pill(d, cx - sw / 2, cy + h / 2 + 14 * s, cx + sw / 2, cy + h / 2 + 76 * s, fill=(255, 226, 120), w=int(5 * s) or 1)
        d.text((cx, cy + h / 2 + 45 * s), sub, font=fs, fill=INK, anchor="mm")


TAGS = {"mila": ("Mila", "reads the map", 0.30), "bo": ("Bo", "explores everything", 0.30), "kiki": ("Kiki", "takes the pictures", 0.30),
        "pim": ("Pim", "the youngest, with Snuf", 0.30), "bumble": ("Bumble", "the talking camper van", 0.30)}

_ROUTE = None


def route_pts():
    global _ROUTE
    if _ROUTE is None: _ROUTE = decode_polyline(json.load(open(TRIP))["planner"]["route"])
    return _ROUTE


def route_card(im, box, prog):
    x0, y0, x1, y1 = box
    def draw(d):
        d.rounded_rectangle(box, radius=34, fill=(250, 241, 222), outline=INK, width=5)
        lo0, la0, lo1, la1 = 11.35, 47.45, 13.85, 48.22
        k = math.cos(math.radians(47.8)); pad = 50
        s = min((x1 - x0 - 2 * pad) / ((lo1 - lo0) * k), (y1 - y0 - 2 * pad - 40) / (la1 - la0))
        P = lambda la, lo: (x0 + pad + (lo - lo0) * k * s, y0 + pad + 40 + (la1 - la) * s)
        pts = [P(*p) for p in route_pts()[::6]]
        d.line(pts, fill=(205, 190, 210), width=12, joint="curve")
        n = max(2, int(len(pts) * prog)); d.line(pts[:n], fill=(175, 80, 255), width=12, joint="curve")
        f = font(600, 32)
        for name, la, lo, dx, dy, anc in (("Munich", 48.137, 11.575, 0, -34, "mm"), ("Salzburg", 47.809, 13.055, 0, -36, "mm"), ("Hallstatt", 47.562, 13.649, -10, 40, "rm")):
            x, y = P(la, lo); d.ellipse((x - 11, y - 11, x + 11, y + 11), fill=CREAM, outline=INK, width=4)
            d.text((x + dx, y + dy), name, font=f, fill=INK, anchor=anc)
        gx, gy = P(47.533, 13.497); gem(d, gx - 6, gy + 4, 18)
        vx, vy = pts[n - 1]; d.ellipse((vx - 16, vy - 16, vx + 16, vy + 16), fill=(120, 210, 180), outline=INK, width=4)
        d.text(((x0 + x1) / 2, y0 + 44), "TODAY'S ROUTE", font=font(700, 32), fill=ACCENT, anchor="mm")
    return shadowed(im, draw)


def draw_hud(im, sh, lt, g):
    at = sh["at"]; T = lambda k: at[k][0] - sh["start"]; E = lambda k: at[k][1] - sh["start"]
    for h in sh["hud"]:
        if h in ("logo", "logo_ep"):
            a0 = 0.6 if h == "logo" else 0.2
            if lt > a0:
                p = ease((lt - a0) / 0.45); s = 0.6 + 0.4 * p + 0.04 * math.sin(min(1, (lt - a0) / 0.45) * math.pi)
                y = 170 if h == "logo" else 150
                im = shadowed(im, lambda d: logo(d, W / 2, y, s, "Episode 1: The Mountain in the Water" if h == "logo_ep" else None))
        elif h.startswith("tag_"):
            name, sub, _ = TAGS[h[4:]]; p = ease(lt / 0.3)
            def draw(d, name=name, sub=sub, p=p):
                f1, f2 = font(700, 76), font(500, 34)
                w = max(d.textlength(name, font=f1), d.textlength(sub, font=f2)) + 110
                x0 = 70 - (1 - p) * (w + 80); y0 = 800
                d.rounded_rectangle((x0, y0, x0 + w, y0 + 170), radius=40, fill=CREAM, outline=INK, width=6)
                d.text((x0 + 55, y0 + 62), name, font=f1, fill=INK, anchor="lm")
                d.text((x0 + 57, y0 + 128), sub, font=f2, fill=SOFT, anchor="lm")
            im = shadowed(im, draw)
        elif h == "mission" and lt > 0.4:
            p = ease((lt - 0.4) / 0.4)
            def draw(d, p=p):
                f = font(700, 46); txt = "MISSION:  Munich to Hallstatt"; w = d.textlength(txt, font=f) + 120
                y = 60 - (1 - p) * 200
                pill(d, W / 2 - w / 2, y, W / 2 + w / 2, y + 104, fill=(255, 226, 120), w=6)
                d.text((W / 2, y + 52), txt, font=f, fill=INK, anchor="mm")
            im = shadowed(im, draw)
        elif h == "routemap" and lt > 0.6:
            p = ease((lt - 0.6) / 0.4)
            prog = min(1.0, max(0.02, (lt - 0.8) / (sh["end"] - sh["start"] - 1.4)))
            x = 1920 - 60 - 620 * p if p < 1 else 1240
            im = route_card(im, (x, 50, x + 620, 440), prog)
        elif h == "place" and lt > T("a2"):
            p = ease((lt - T("a2")) / 0.45)
            def draw(d, p=p):
                y = 50 - (1 - p) * 260
                d.rounded_rectangle((60, y, 760, y + 170), radius=40, fill=CREAM, outline=INK, width=6)
                gem(d, 140, y + 88, 34)
                d.text((205, y + 64), "Vorderer Gosausee", font=font(700, 54), fill=INK, anchor="lm")
                d.text((207, y + 124), "Gosau, Austria  ·  the Dachstein behind it", font=font(500, 30), fill=SOFT, anchor="lm")
            im = shadowed(im, draw)
        elif h == "timer" and lt > E("t2"):
            dur_p = sh["end"] - sh["start"] - E("t2"); q = (lt - E("t2")) / max(0.1, dur_p); p = ease((lt - E("t2")) / 0.35)
            def draw(d, q=q, p=p):
                f = font(700, 54); txt = "Can you find the mountain in the water?"; w = d.textlength(txt, font=f) + 120
                y = 70 - (1 - p) * 250
                d.rounded_rectangle((W / 2 - w / 2, y, W / 2 + w / 2, y + 190), radius=50, fill=CREAM, outline=INK, width=6)
                d.text((W / 2, y + 64), txt, font=f, fill=INK, anchor="mm")
                for j in range(4):
                    on = q > (j + 1) / 4.6
                    gem(d, W / 2 - 150 + j * 100, y + 140, 26, (175, 80, 255) if on else (226, 214, 236))
            im = shadowed(im, draw)
        elif h == "ring":
            p = ease(lt / 0.5); pulse = 1 + 0.05 * math.sin(lt * 6)
            def draw(d, p=p, pulse=pulse):
                cx, cy, rx, ry = 0.385 * W, 0.70 * H, 0.235 * W * pulse, 0.19 * H * pulse
                for j, a in enumerate((255, 160, 90)):
                    e = j * 10
                    d.ellipse((cx - rx * p - e, cy - ry * p - e, cx + rx * p + e, cy + ry * p + e), outline=GOLD + (a,), width=10 - j * 3)
                for j in range(7):
                    ang = lt * 1.4 + j * 0.9
                    star(d, cx + math.cos(ang) * (rx + 40) * p, cy + math.sin(ang) * (ry + 30) * p, 20 + 10 * math.sin(lt * 5 + j))
            lay = Image.new("RGBA", im.size, (0, 0, 0, 0)); draw(ImageDraw.Draw(lay))
            glow = lay.filter(ImageFilter.GaussianBlur(8)); base = im.convert("RGBA")
            base.alpha_composite(glow); base.alpha_composite(lay); im = base.convert("RGB")
        elif h == "flash":
            tf = E("t5") - 0.25; a = 0.0
            if lt >= tf: a = max(0.0, 1 - (lt - tf) / 0.5)
            if a > 0: im = Image.blend(im, Image.new("RGB", im.size, (255, 255, 255)), 0.75 * a)
        elif h == "found":
            p = ease(lt / 0.35); s = 0.5 + 0.5 * p + 0.06 * math.sin(min(1, lt / 0.35) * math.pi)
            def draw(d, s=s):
                f = font(700, int(110 * s)); txt = "GEM FOUND!"; w = d.textlength(txt, font=f) + 230 * s; h_ = 190 * s
                pill(d, W / 2 - w / 2, 60, W / 2 + w / 2, 60 + h_, fill=(255, 226, 120), w=int(8 * s))
                gem(d, W / 2 - w / 2 + 100 * s, 60 + h_ / 2 + 4, 48 * s)
                d.text((W / 2 + 50 * s, 60 + h_ / 2), txt, font=f, fill=(110, 40, 170), anchor="mm")
                for j in range(8):
                    ang = g * 1.8 + j * 0.785
                    star(d, W / 2 + math.cos(ang) * (w / 2 + 50), 60 + h_ / 2 + math.sin(ang) * (h_ / 2 + 40), 22)
            im = shadowed(im, draw)
        elif h == "end" and lt > 0.5:
            p = ease((lt - 0.5) / 0.5)
            im = shadowed(im, lambda d: logo(d, W / 2, 150, 0.85 * (0.7 + 0.3 * p)))
            if lt > E("e1") - 0.2:
                q = ease((lt - E("e1") + 0.2) / 0.5)
                def draw(d, q=q):
                    y = 952 + (1 - q) * 160
                    d.rounded_rectangle((W / 2 - 520, y, W / 2 + 520, y + 92), radius=30, fill=CREAM, outline=INK, width=4)
                    d.text((W / 2, y + 30), "For parents: this episode's real trip, Munich · Salzburg · Hallstatt", font=font(500, 25), fill=SOFT, anchor="mm")
                    d.text((W / 2, y + 64), "Drive this route yourself: roamgem.com", font=font(600, 31), fill=ACCENT, anchor="mm")
                im = shadowed(im, draw)
    return im


def frame(g, shots):
    i = next((k for k, s in enumerate(shots) if s["start"] <= g < s["end"]), len(shots) - 1)
    sh = shots[i]; lt = g - sh["start"]
    im = draw_hud(shot_picture(sh, lt), sh, lt, g)
    if sh["cut"] == "dissolve" and i > 0 and lt < 0.4:
        pv = shots[i - 1]; plt = g - pv["start"]
        prev = draw_hud(shot_picture(pv, plt), pv, plt, g)
        im = Image.blend(prev, im, ease(lt / 0.4))
    if g < 0.35: im = Image.blend(Image.new("RGB", im.size, (0, 0, 0)), im, ease(g / 0.35))
    total = shots[-1]["end"]
    if g > total - 0.6: im = Image.blend(im, Image.new("RGB", im.size, (0, 0, 0)), ease((g - total + 0.6) / 0.6))
    return im


# ---------------------------------------------------------------------------------------------------------------- sound
def make_sfx():
    """Soft, non-tonal effects made from noise (no beeps, no sine): pop, camera click, sparkle shimmer. Whoosh = Black Box wind."""
    sr = 48000; rng = np.random.default_rng(7); out = {}
    def save(name, a):
        a = a / (np.abs(a).max() + 1e-9) * 0.7
        p = f"{D}/sfx_{name}.wav"
        import wave
        with wave.open(p, "w") as w:
            w.setnchannels(1); w.setsampwidth(2); w.setframerate(sr); w.writeframes((a * 32767).astype(np.int16).tobytes())
        out[name] = p
    def bandnoise(n, lo, hi):
        x = rng.standard_normal(n); X = np.fft.rfft(x); f = np.fft.rfftfreq(n, 1 / sr)
        X[(f < lo) | (f > hi)] = 0; return np.fft.irfft(X, n)
    n = int(0.18 * sr); t = np.arange(n) / sr          # pop: a short, low, soft puff
    save("pop", bandnoise(n, 120, 900) * np.exp(-t * 38) * (1 - np.exp(-t * 900)))
    n = int(0.32 * sr); t = np.arange(n) / sr          # click: shutter = two quick filtered noise ticks
    a = bandnoise(n, 1500, 7000) * (np.exp(-t * 260) + 0.7 * np.exp(-np.clip(t - 0.085, 0, None) * 300) * (t > 0.085))
    save("click", a)
    n = int(1.3 * sr); t = np.arange(n) / sr           # sparkle: airy high noise with random glints, fading
    glints = np.zeros(n)
    for _ in range(26):
        k = rng.integers(0, int(n * 0.8)); L = int(0.03 * sr); glints[k:k + L] += np.exp(-np.arange(L) / sr * 120)[: n - k]
    save("sparkle", bandnoise(n, 4000, 12000) * (0.25 + glints) * np.exp(-t * 2.2) * (1 - np.exp(-t * 40)))
    out["whoosh"] = "/home/user/ai-workflow/productions/blackbox/sfx/sfx_wind.mp3"
    return out


def loud(p):
    err = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-i", p, "-af", "loudnorm=print_format=json", "-f", "null", "-"],
                         capture_output=True, text=True).stderr
    j = json.loads(err[err.rindex("{"):err.rindex("}") + 1]); return float(j["input_i"]), float(j["input_tp"])


def mix(voice, fx, total, out_wav):
    w = f"{D}/mixwork"; os.makedirs(w, exist_ok=True); T = f"{total:.3f}"; ff = lambda *a: subprocess.run(["ffmpeg", "-y", "-v", "error", *a], check=True)
    ins, flt = [], []
    for j, (p, at) in enumerate(voice):
        ins += ["-i", p]; flt.append(f"[{j}:a]aresample=48000,aformat=channel_layouts=stereo,adelay={int(at * 1000)}:all=1[v{j}]")
    flt.append("".join(f"[v{j}]" for j in range(len(voice))) + f"amix=inputs={len(voice)}:normalize=0,"
               "acompressor=threshold=0.125:ratio=3:attack=5:release=120:knee=3,apad,atrim=0:" + T + "[a]")
    ff(*ins, "-filter_complex", ";".join(flt), "-map", "[a]", f"{w}/voice.wav")
    S = make_sfx(); ins, flt = [], []
    for j, (name, at, vol) in enumerate(fx):
        ins += ["-i", S[name]]
        ln = {"whoosh": 1.4}.get(name, 2.0)
        flt.append(f"[{j}:a]aresample=48000,aformat=channel_layouts=stereo,atrim=0:{ln},afade=t=out:st={max(0, ln - 0.4)}:d=0.4,"
                   f"volume={vol},adelay={int(at * 1000)}:all=1[w{j}]")
    flt.append("".join(f"[w{j}]" for j in range(len(fx))) + f"amix=inputs={len(fx)}:normalize=0,apad,atrim=0:{T}[a]")
    ff(*ins, "-filter_complex", ";".join(flt), "-map", "[a]", f"{w}/fx.wav")
    # the jingle: only under the title intro, then gone (Jarne: "daarna geen muziek meer")
    ff("-i", MUSIC, "-af", f"aresample=48000,aformat=channel_layouts=stereo,atrim=0:{INTRO_MUSIC_END},afade=t=in:d=0.3,"
       f"afade=t=out:st={INTRO_MUSIC_END - 1.4}:d=1.4,apad,atrim=0:{T}", f"{w}/music.wav")
    gv = -16 - loud(f"{w}/voice.wav")[0]; gf = -30 - loud(f"{w}/fx.wav")[0]
    gm = -19 - loud(f"{w}/music.wav")[0] - 10 * math.log10(total / INTRO_MUSIC_END)   # -19 LUFS while it plays: present but under the voices
    ff("-i", f"{w}/voice.wav", "-i", f"{w}/music.wav", "-i", f"{w}/fx.wav", "-filter_complex",
       f"[0:a]volume={gv:.2f}dB,asplit[vo][vk];[1:a]volume={gm:.2f}dB[m];[m][vk]sidechaincompress=threshold=0.05:ratio=2.5:attack=20:release=400[md];"
       f"[2:a]volume={gf:.2f}dB[fo];[vo][md][fo]amix=inputs=3:normalize=0[a]", "-map", "[a]", f"{w}/bus.wav")
    g = -14 - loud(f"{w}/bus.wav")[0]
    for _ in range(5):
        ff("-i", f"{w}/bus.wav", "-af", f"volume={g:.2f}dB,aresample=192000,alimiter=limit=0.79:attack=2:release=60:level=0,aresample=48000",
           "-c:a", "pcm_s16le", out_wav)
        i, tp = loud(out_wav)
        if abs(i + 14) <= 0.2 and tp <= -1.5: break
        g += -14 - i
    return {"lufs": round(i, 1), "tp": round(tp, 1)}


# ----------------------------------------------------------------------------------------------------------------- main
_P = None


def _render(i):
    frame(i / FPS, _P).save(f"{D}/f/{i:05d}.jpg", quality=92)


def main():
    global _P
    os.makedirs(f"{D}/v", exist_ok=True); os.makedirs(f"{D}/f", exist_ok=True); os.makedirs(OUT_DIR, exist_ok=True)
    shots, voice, subs, fx, total = timeline()
    print(f"total {total:.1f} s;", ", ".join(f"{s['id']} {s['start']:.1f}" for s in shots))
    for s in shots:
        for seg in s["seg"]:
            if seg[0] == "vid": vid_frames(seg[1])
    if "--still" in sys.argv:
        for g in map(float, sys.argv[sys.argv.index("--still") + 1].split(",")):
            frame(g, shots).save(f"{D}/still_{g:05.1f}.jpg")
        return
    for f in os.listdir(f"{D}/f"): os.remove(f"{D}/f/{f}")
    _P = shots
    with Pool(4) as pool: list(pool.imap_unordered(_render, range(int(total * FPS)), chunksize=12))
    m = mix(voice, fx, total, f"{D}/audio.wav")
    out = f"{OUT_DIR}/gemteam_v2_pilot.mp4"
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-framerate", str(FPS), "-i", f"{D}/f/%05d.jpg", "-i", f"{D}/audio.wav", "-c:v", "libx264",
                    "-pix_fmt", "yuv420p", "-crf", "18", "-preset", "medium", "-c:a", "aac", "-b:a", "192k", "-aac_pns", "0", "-aac_tns", "0",
                    "-ar", "48000", "-shortest", "-movflags", "+faststart", out], check=True)
    def ts(x):
        ms = int(round(x * 1000)); return f"{ms // 3600000:02d}:{ms // 60000 % 60:02d}:{ms // 1000 % 60:02d},{ms % 1000:03d}"
    open(out.replace(".mp4", ".srt"), "w").write("\n".join(f"{i + 1}\n{ts(a)} --> {ts(b)}\n{c}\n" for i, (a, b, c) in enumerate(subs)))
    print(json.dumps(m), out)


if __name__ == "__main__":
    main()
