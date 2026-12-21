"""RoamGem reels (5 Dec), in the style Jarne picked (the "Alps Roadtrip" example): a red title card with a cut-out photo,
real footage with "Day n | Place" labels, a paper map on which the red route draws itself, polaroids, and an end card
with "Coming soon · roamgem.com" (from 16 Dec: "Plan yours free · roamgem.com", END_LIVE). Footage: free Pixabay clips fetched by the Brain (/api/stock/videos). Vertical 1080x1920.
Version without music, cut on a fixed beat, so Jarne picks a trending sound in TikTok/Instagram when posting.
Run with /tmp/claude-0/tts/bin/python (PIL, numpy)."""
import math, os, subprocess, sys
from PIL import Image, ImageDraw, ImageFilter, ImageFont, ImageOps
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
from master import master  # noqa: E402  (13 Dec: final loudness master, so every render passes src/lib/videoCheck.ts)

W, H, FPS = 1080, 1920, 30
RED, CREAM, INK, GREEN, WHITE = (176, 32, 40), (243, 236, 222), (30, 30, 30), (0, 45, 44), (255, 255, 255)
BEBAS = "/usr/share/fonts/opentype/bebas-neue/BebasNeue-Bold.otf"
INTER = "/usr/share/fonts/opentype/inter/Inter-{}.otf"
_f = {}

def font(path, size):
    k = (path, size)
    if k not in _f: _f[k] = ImageFont.truetype(path, size)
    return _f[k]

def ease(x): x = max(0.0, min(1.0, x)); return x * x * (3 - 2 * x)

# ---------- footage ----------
# One look for every clip (5 Dec: "consistent"): a little more contrast, warm highlights, cool shadows, soft vignette, film grain.
# For clips filmed flat (log): bring back contrast and colour before the common look.
LOG_FIX = "eq=contrast=1.45:saturation=1.6:gamma=0.92:brightness=0.02"
GRADE = ("eq=contrast=1.08:saturation=0.9:gamma=0.97,colorbalance=rs=0.03:bs=-0.03:rh=0.05:bh=-0.04:rm=0.02:bm=-0.02,"
         "vignette=PI/5,noise=alls=7:allf=t")

def clip_frames(src, start, dur, out_dir, fix="", x=0.5):
    """Cuts dur seconds from src at start, crops to 9:16 and scales to 1080x1920 frames (jpg) in out_dir.
    x: where the crop sits across a wide clip (0 = left edge, 0.5 = centre, 1 = right edge)."""
    os.makedirs(out_dir, exist_ok=True)
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-ss", str(start), "-t", str(dur), "-i", src,
                    "-vf", f"fps={FPS},scale=-2:{H},crop={W}:{H}:(iw-{W})*{x}:0,{fix + ',' if fix else ''}{GRADE}", "-q:v", "3",
                    f"{out_dir}/%05d.jpg"], check=True)
    return sorted(os.path.join(out_dir, f) for f in os.listdir(out_dir))

def still(src, at):
    """One frame of a clip as an image (for cut-outs and polaroids)."""
    tmp = f"/tmp/claude-0/reel/still_{os.path.basename(src)}_{at}.jpg"
    if not os.path.exists(tmp):
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-ss", str(at), "-i", src, "-frames:v", "1", tmp], check=True)
    return Image.open(tmp).convert("RGB")

# ---------- overlays ----------
def label(im, text):
    """'Day 1 | Seceda' high on the frame, white with a soft shadow, like the example."""
    d = ImageDraw.Draw(im)
    f = font(INTER.format("Bold"), 72)
    sh = Image.new("RGBA", im.size, (0, 0, 0, 0)); sd = ImageDraw.Draw(sh)
    sd.text((W // 2 + 3, 420 + 3), text, font=f, fill=(0, 0, 0, 170), anchor="mm")
    im.paste(Image.alpha_composite(im.convert("RGBA"), sh.filter(ImageFilter.GaussianBlur(6))).convert("RGB"))
    ImageDraw.Draw(im).text((W // 2, 420), text, font=f, fill=WHITE, anchor="mm")
    return im

def cutout(photo, w, angle, border=18):
    """A photo with a white border, slightly turned, with a shadow: the 'cut-out' look."""
    p = ImageOps.fit(photo, (w, int(w * 0.72)))
    p = ImageOps.expand(p, border=border, fill=WHITE).convert("RGBA")
    p = p.rotate(angle, expand=True, resample=Image.BICUBIC)
    shadow = Image.new("RGBA", p.size, (0, 0, 0, 0)); shadow.paste((0, 0, 0, 120), mask=p.split()[3])
    out = Image.new("RGBA", (p.width + 40, p.height + 40), (0, 0, 0, 0))
    out.paste(shadow.filter(ImageFilter.GaussianBlur(12)), (24, 28), shadow.filter(ImageFilter.GaussianBlur(12)))
    out.paste(p, (10, 10), p)
    return out

def title_card(photo, top, bottom, t):
    """Red card: huge condensed title, a cut-out photo landing over it."""
    im = Image.new("RGB", (W, H), RED); d = ImageDraw.Draw(im)
    for y, txt in ((470, top), (1470, bottom)):
        size = 300
        while size > 120 and d.textlength(txt, font=font(BEBAS, size)) > W - 100: size -= 10  # never wider than the frame
        d.text((W // 2, y), txt, font=font(BEBAS, size), fill=WHITE, anchor="mm")
    k = ease(t / 0.5)
    c = cutout(photo, 620, -6 + 4 * (1 - k))
    x = (W - c.width) // 2; y = int(960 - c.height / 2 - 120 * (1 - k))
    im.paste(c, (x, y), c)
    return im

# ---------- the map ----------
def project(places):
    """lat/lon -> screen, keeping the route's real shape (equirectangular around its centre)."""
    lats = [p[1] for p in places]; lons = [p[2] for p in places]
    lat0 = sum(lats) / len(lats); kx = math.cos(math.radians(lat0))
    xs = [(lon - min(lons)) * kx for lon in lons]; ys = [(max(lats) - lat) for lat in lats]
    s = 760 / (max(xs) or 1)
    s = min(s, 900 / (max(ys) or 1))
    ox = (W - max(xs) * s) / 2; oy = 960 - max(ys) * s / 2
    return [(p[0], ox + x * s, oy + y * s) for p, x, y in zip(places, xs, ys)]

def paper_map(places, upto, t, grow=1.2, final=False, title="DOLOMITES", by="car"):
    """A cream paper map; the red route draws from stop upto-1 to stop upto during the shot."""
    im = Image.new("RGB", (W, H), CREAM); d = ImageDraw.Draw(im)
    for i in range(0, H, 46):  # faint contour lines
        d.arc([-300 + (i * 7) % 200, i - 400, W + 300, i + 400], 200, 340, fill=(226, 216, 196), width=2)
    for j in range(38):  # small mountain marks, like a hand-drawn map
        mx = 60 + (j * 263) % (W - 120); my = 520 + (j * 151) % 900; ms = 22 + (j * 7) % 18
        d.polygon([(mx - ms, my + ms * 0.6), (mx, my - ms), (mx + ms, my + ms * 0.6)], outline=(205, 190, 165), width=3)
    pts = project(places)
    k = ease(t / grow)
    path = [(x, y) for _, x, y in pts[:upto]]
    if upto < len(pts):
        a, b = pts[upto - 1][1:], pts[upto][1:]
        path.append((a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k))
    if len(path) >= 2: d.line(path, fill=RED, width=12, joint="curve")
    shown = upto + (1 if k >= 1 and upto < len(pts) else 0)
    for i, (name, x, y) in enumerate(pts[:max(1, shown)]):
        d.ellipse([x - 20, y - 20, x + 20, y + 20], fill=WHITE, outline=RED, width=8)
        side = places[i][3] if len(places[i]) > 3 else ("up" if i % 2 == 0 else "down")  # where the name goes
        off = {"up": (0, -50, "mb"), "down": (0, 52, "mt"), "left": (-34, 0, "rm"), "right": (34, 0, "lm")}[side]
        f = font(INTER.format("Bold"), 48)
        d.rounded_rectangle(d.textbbox((x + off[0], y + off[1]), name, font=f, anchor=off[2]), radius=8, fill=CREAM)
        d.text((x + off[0], y + off[1]), name, font=f, fill=INK, anchor=off[2])
    d.text((W // 2, 300), title, font=font(BEBAS, 150), fill=RED, anchor="mm")
    if final:
        d.text((W // 2, 1560), f"{len(places)} stops · by {by}", font=font(INTER.format("SemiBold"), 50), fill=INK, anchor="mm")
    return im

def polaroid_card(photo, caption, t):
    im = Image.new("RGB", (W, H), (236, 233, 226)); d = ImageDraw.Draw(im)
    k = ease(t / 0.45)
    p = ImageOps.fit(photo, (760, 760))
    frame = Image.new("RGB", (820, 980), WHITE); frame.paste(p, (30, 30))
    ImageDraw.Draw(frame).text((410, 900), caption, font=font("/usr/share/fonts/opentype/dancingscript/DancingScript-Bold.otf", 64), fill=INK, anchor="mm")
    fr = frame.convert("RGBA").rotate(4 - 3 * k, expand=True, resample=Image.BICUBIC)
    y = int(470 - 260 * (1 - k))
    im.paste(fr, ((W - fr.width) // 2, y), fr)
    return im

# 16 Dec: RoamGem is live from 17 Dec, so reels posted after that end on END_LIVE instead of "COMING SOON".
# Older reels call end_card without a tagline and keep their exact output.
END_LIVE = "PLAN YOURS FREE"

def end_card(t, tagline=None):
    im = Image.new("RGB", (W, H), GREEN); d = ImageDraw.Draw(im)
    a = ease(t / 0.5)
    col = lambda c: tuple(int(c[i] * a + GREEN[i] * (1 - a)) for i in range(3))
    d.text((W // 2, 760), "Plan your own", font=font(INTER.format("Medium"), 64), fill=col(CREAM), anchor="mm")
    d.text((W // 2, 880), "road trip", font=font(INTER.format("Medium"), 64), fill=col(CREAM), anchor="mm")
    d.text((W // 2, 1060), "RoamGem", font=font(INTER.format("Bold"), 150), fill=col(WHITE), anchor="mm")
    d.text((W // 2, 1230), tagline or "COMING SOON", font=font(BEBAS, 110), fill=col((140, 210, 190)), anchor="mm")
    d.text((W // 2, 1350), "roamgem.com", font=font(INTER.format("SemiBold"), 56), fill=col(CREAM), anchor="mm")
    return im

# ---------- assembly ----------
def render_frames(shots, work):
    """All frames once; the music versions only differ in sound."""
    frames = f"{work}/frames"; os.makedirs(frames, exist_ok=True)
    for f in os.listdir(frames): os.remove(os.path.join(frames, f))
    n = 0
    for si, (secs, kind, a) in enumerate(shots):
        total = int(round(secs * FPS))
        if kind == "clip":
            src = clip_frames(a["src"], a.get("start", 1.0), secs + 0.2, f"{work}/c{si}", a.get("fix", ""), a.get("x", 0.5))
        if kind == "clips":  # one long narration line over several clips, equal parts
            part = secs / len(a["list"])
            src = []
            for ci, (cs, cst) in enumerate(a["list"]):
                got = clip_frames(cs, cst, part + 0.2, f"{work}/c{si}_{ci}")
                src += got[:int(round(part * FPS))]
        for i in range(total):
            t = i / FPS
            if kind == "title": im = title_card(a["photo"], a["top"], a["bottom"], t)
            elif kind in ("clip", "clips"):
                im = Image.open(src[min(i, len(src) - 1)]).convert("RGB")
                if a.get("label"): im = label(im, a["label"])
                if a.get("hook"): im = hook_text(im, a["hook"], t, a.get("hook_y"))
            elif kind == "map": im = paper_map(a["places"], a["upto"], t, final=a.get("final", False), title=a.get("title", "DOLOMITES"), by=a.get("by", "car"))
            elif kind == "polaroid": im = polaroid_card(a["photo"], a["caption"], t)
            elif kind == "receipt": im = receipt_card(a["title"], a["rows"], a["total"], a["note"], t)
            elif kind == "vehicles": im = vehicle_card(a["title"], a["rows"], a["note"], t, a.get("money", "€{:,.0f}"))
            elif kind == "gem": im = gem_card(a["photo"], a["name"], a["rating"], a["credit"], a["n"], t, a.get("heading"))
            elif kind == "passport": im = passport_card(a["photo"], a["name"], a["line"], t)
            elif kind == "list": im = list_card(a["title"], a["rows"], a["note"], t)
            elif kind == "stay": im = stay_card(a["photo"], a["heading"], a["name"], a["line"], a["credit"], a["n"], t)
            elif kind == "layer": im = layer_frame(a, i, t, si, work)
            else: im = end_card(t, a.get("tagline"))
            im.save(f"{frames}/{n:05d}.jpg", quality=90); n += 1
    return frames, n / FPS

def encode_with_music(frames, total, music, start, out_mp4, fade_in=0.3, fade_out=1.5, loudness=-18):
    """The frames with a stretch of a track: starts at `start` seconds, fades out at the end."""
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-framerate", str(FPS), "-i", f"{frames}/%05d.jpg",
                    "-ss", str(start), "-t", f"{total:.2f}", "-i", music,
                    "-filter_complex", f"[1:a]afade=t=in:d={fade_in},afade=t=out:st={max(0, total - fade_out):.2f}:d={fade_out},loudnorm=I={loudness}:TP=-2[a]",
                    "-map", "0:v", "-map", "[a]", "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "23", "-maxrate", "9M", "-bufsize", "18M", "-preset", "medium",
                    "-c:a", "aac", "-b:a", "192k", "-shortest", out_mp4], check=True)
    return master(out_mp4)  # loudnorm alone left the AAC file near -1 dBTP: -14 LUFS, <= -1.5 dBTP, video copied

def render(shots, out_mp4, work):
    """shots: list of (seconds, kind, args). kind: 'title', 'clip', 'map', 'polaroid', 'end'."""
    frames = f"{work}/frames"; os.makedirs(frames, exist_ok=True)
    for f in os.listdir(frames): os.remove(os.path.join(frames, f))
    n = 0
    for si, (secs, kind, a) in enumerate(shots):
        total = int(round(secs * FPS))
        if kind == "clip":
            src = clip_frames(a["src"], a.get("start", 1.0), secs, f"{work}/c{si}")
        for i in range(total):
            t = i / FPS
            if kind == "title": im = title_card(a["photo"], a["top"], a["bottom"], t)
            elif kind == "clip":
                im = Image.open(src[min(i, len(src) - 1)]).convert("RGB")
                if a.get("label"): im = label(im, a["label"])
            elif kind == "map": im = paper_map(a["places"], a["upto"], t, final=a.get("final", False))
            elif kind == "polaroid": im = polaroid_card(a["photo"], a["caption"], t)
            else: im = end_card(t)
            im.save(f"{frames}/{n:05d}.jpg", quality=90); n += 1
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-framerate", str(FPS), "-i", f"{frames}/%05d.jpg",
                    "-f", "lavfi", "-i", "anullsrc=r=44100:cl=stereo", "-shortest",
                    "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "20", "-preset", "veryfast", "-c:a", "aac", out_mp4], check=True)
    return n / FPS

# ---------- explainer cards (5 Dec: every reel explains one thing the app does) ----------
def receipt_card(title, rows, total, note, t, per=0.6):
    """A receipt on the paper colour: rows appear one by one, then the total; note in small print (estimates)."""
    im = Image.new("RGB", (W, H), CREAM); d = ImageDraw.Draw(im)
    d.text((W // 2, 330), title, font=font(BEBAS, 120), fill=RED, anchor="mm")
    x0, x1 = 150, W - 150
    d.rounded_rectangle([x0 - 40, 470, x1 + 40, 1420], radius=24, fill=WHITE)
    for i, (name, value) in enumerate(rows):
        if t < 0.3 + i * per: break
        y = 580 + i * 150
        d.text((x0, y), name, font=font(INTER.format("Medium"), 56), fill=INK, anchor="lm")
        d.text((x1, y), value, font=font(INTER.format("Bold"), 60), fill=INK, anchor="rm")
        d.line([(x0, y + 60), (x1, y + 60)], fill=(225, 220, 210), width=3)
    if t > 0.3 + len(rows) * per:
        y = 580 + len(rows) * 150 + 40
        d.text((x0, y), "Total", font=font(INTER.format("Bold"), 64), fill=RED, anchor="lm")
        d.text((x1, y), total, font=font(INTER.format("ExtraBold"), 80), fill=RED, anchor="rm")
    d.text((W // 2, 1500), note, font=font(INTER.format("Medium"), 34), fill=(110, 105, 95), anchor="mm")
    return im

def vehicle_card(title, rows, note, t, money="€{:,.0f}"):
    """Bars per vehicle (label, euros); the longest fills the width. money: how the amount is written (16 Dec: "€{:.2f}")."""
    im = Image.new("RGB", (W, H), CREAM); d = ImageDraw.Draw(im)
    d.text((W // 2, 360), title, font=font(BEBAS, 120), fill=RED, anchor="mm")
    top = max(v for _, v in rows)
    for i, (name, v) in enumerate(rows):
        y = 620 + i * 230
        k = ease((t - 0.2 - i * 0.35) / 0.6)
        d.text((120, y - 60), name, font=font(INTER.format("SemiBold"), 54), fill=INK, anchor="lm")
        d.rounded_rectangle([120, y, W - 120, y + 80], radius=16, outline=(210, 200, 182), width=4)
        if k > 0:
            d.rounded_rectangle([120, y, 120 + (W - 240) * v / top * k, y + 80], radius=16, fill=RED if i == 0 else GREEN)
            d.text((W - 120, y - 60), money.format(v), font=font(INTER.format("Bold"), 56), fill=INK, anchor="rm")
    d.text((W // 2, 1460), note, font=font(INTER.format("Medium"), 34), fill=(110, 105, 95), anchor="mm")
    return im

# The voice Jarne chose (5 Dec): Kokoro "am_santa", warm and slow; music: Mixkit 135 ("track 5"), quietly under it.
VOICE = ("am_santa", 0.9, 1.0)
BED_TRACK = "/tmp/claude-0/reel/music/135.mp3"

def narrate_lines(lines, work, speed=None):
    """Each (key, text) as its own mp3; returns {key: seconds}. speed: None = VOICE's (0.9); v3 reels pass SPEED_V3."""
    sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "tts"))
    from say import say
    os.makedirs(work, exist_ok=True)
    out = {}
    for k, text in lines:
        mp3 = f"{work}/{k}.mp3"
        if not os.path.exists(mp3): say(text, VOICE[0], mp3, speed=speed or VOICE[1], pitch=VOICE[2])
        out[k] = float(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", mp3]))
    return out

def encode_narrated(frames, total, voice, out_mp4, bed=BED_TRACK, bed_start=20.0):
    """Frames + the voice lines at their times (loud and clear) + the music bed quiet underneath."""
    inputs = ["-framerate", str(FPS), "-i", f"{frames}/%05d.jpg", "-ss", str(bed_start), "-t", f"{total:.2f}", "-i", bed]
    filt = [f"[1:a]loudnorm=I=-30:TP=-6,afade=t=in:d=0.6,afade=t=out:st={total - 1.5:.2f}:d=1.5[bed]"]
    for j, (src, at) in enumerate(voice):
        inputs += ["-i", src]; ms = int(at * 1000)
        filt.append(f"[{j + 2}:a]adelay={ms}|{ms},volume=1.0[v{j}]")
    filt.append("".join(f"[v{j}]" for j in range(len(voice))) + f"amix=inputs={len(voice)}:normalize=0,loudnorm=I=-15:TP=-1.5[vo]")
    # 20 Dec: duration=longest. With duration=first the mix ended with the last spoken line (ffmpeg 6.1.1), so the music
    # stopped and the end card was silent; the bed is cut to the video length by its own -t, the atrim keeps the length.
    filt.append("[vo][bed]amix=inputs=2:normalize=0:duration=longest,apad,atrim=0:" + f"{total:.2f}" + "[a]")
    subprocess.run(["ffmpeg", "-v", "error", "-y", *inputs, "-filter_complex", ";".join(filt), "-map", "0:v", "-map", "[a]",
                    "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "23", "-maxrate", "9M", "-bufsize", "18M", "-preset", "medium",
                    "-c:a", "aac", "-b:a", "192k", out_mp4], check=True)
    # 13 Dec: the voice was set to -1.5 dBTP and the bed then added on top, so RoamGem 8-19 peaked at -0.6 to 0.0 dBTP and
    # failed the video check (<= -1 dBTP). The master brings the finished file to -14 LUFS, <= -1.5 dBTP, video copied.
    return master(out_mp4)

def gem_card(photo, name, rating, credit, n, t, heading=None):
    """A gem RoamGem found: polaroid with the real photo, its name, the Google rating, and the photo credit."""
    im = Image.new("RGB", (W, H), (236, 233, 226)); d = ImageDraw.Draw(im)
    d.text((W // 2, 250), heading or f"GEM {n} ON THE WAY", font=font(BEBAS, 96), fill=RED, anchor="mm")
    k = ease(t / 0.45)
    p = ImageOps.fit(photo, (800, 680))
    frame = Image.new("RGB", (860, 1000), WHITE); frame.paste(p, (30, 30))
    fd = ImageDraw.Draw(frame)
    size = 52
    while size > 30 and fd.textlength(name, font=font(INTER.format("Bold"), size)) > 800: size -= 2
    fd.text((430, 780), name, font=font(INTER.format("Bold"), size), fill=INK, anchor="mm")
    fd.text((430, 860), rating, font=font(INTER.format("SemiBold"), 40), fill=(170, 120, 20), anchor="mm")
    fd.text((430, 945), credit, font=font(INTER.format("Medium"), 26), fill=(120, 115, 105), anchor="mm")
    fr = frame.convert("RGBA").rotate((-3 if n % 2 else 3) * (1 - 0.6 * k), expand=True, resample=Image.BICUBIC)
    im.paste(fr, ((W - fr.width) // 2, int(400 + 160 * (1 - k))), fr)  # slides up from below, never over the heading
    d.text((W // 2, 1560), "a real place, checked on Google Maps", font=font(INTER.format("Medium"), 40), fill=INK, anchor="mm")
    return im

def stay_card(photo, heading, name, line, credit, n, t):
    """Tonight's stay as the app shows it (9 Dec): a real place from Google, its rating and the price per night (an estimate)."""
    im = Image.new("RGB", (W, H), (236, 233, 226)); d = ImageDraw.Draw(im)
    size = 110
    while size > 60 and d.textlength(heading, font=font(BEBAS, size)) > W - 120: size -= 4
    d.text((W // 2, 250), heading, font=font(BEBAS, size), fill=RED, anchor="mm")
    k = ease(t / 0.45)
    p = ImageOps.fit(photo, (800, 620))
    frame = Image.new("RGB", (860, 960), WHITE); frame.paste(p, (30, 30))
    fd = ImageDraw.Draw(frame)
    fd.rounded_rectangle([50, 50, 250, 110], radius=12, fill=GREEN)
    fd.text((150, 80), "TONIGHT", font=font(BEBAS, 52), fill=WHITE, anchor="mm")
    size = 54
    while size > 30 and fd.textlength(name, font=font(INTER.format("Bold"), size)) > 800: size -= 2
    fd.text((430, 725), name, font=font(INTER.format("Bold"), size), fill=INK, anchor="mm")
    fd.text((430, 805), line, font=font(INTER.format("SemiBold"), 40), fill=(170, 120, 20), anchor="mm")
    fd.text((430, 900), credit, font=font(INTER.format("Medium"), 26), fill=(120, 115, 105), anchor="mm")
    fr = frame.convert("RGBA").rotate((-3 if n % 2 else 3) * (1 - 0.6 * k), expand=True, resample=Image.BICUBIC)
    im.paste(fr, ((W - fr.width) // 2, int(400 + 160 * (1 - k))), fr)
    d.text((W // 2, 1650), "Prices are estimates.", font=font(INTER.format("Medium"), 38), fill=INK, anchor="mm")
    d.text((W // 2, 1710), "The booking site shows the real price.", font=font(INTER.format("Medium"), 38), fill=INK, anchor="mm")
    return im

# ---------- opening test (10 Dec): the most striking moving shot with the question big over it ----------
def hook_text(im, lines, t=1.0, y0=None):
    """The question in huge white condensed letters over moving footage, on a soft dark band so it stays readable."""
    im = im.convert("RGBA")
    n = len(lines); size = 230
    d = ImageDraw.Draw(im)
    while size > 120 and max(d.textlength(x, font=font(BEBAS, size)) for x in lines) > W - 90: size -= 10
    step = int(size * 0.92); y0 = y0 if y0 is not None else 760 - (n - 1) * step // 2
    band = Image.new("RGBA", (W, H), (0, 0, 0, 0)); bd = ImageDraw.Draw(band)
    bd.rectangle([0, y0 - step, W, y0 + (n - 1) * step + step], fill=(0, 0, 0, 95))
    im = Image.alpha_composite(im, band.filter(ImageFilter.GaussianBlur(60)))
    a = 255 if t >= 0.15 else int(255 * (0.55 + 0.45 * t / 0.15))  # readable from the very first frame
    sh = Image.new("RGBA", (W, H), (0, 0, 0, 0)); sd = ImageDraw.Draw(sh)
    for i, x in enumerate(lines): sd.text((W // 2 + 5, y0 + i * step + 6), x, font=font(BEBAS, size), fill=(0, 0, 0, int(a * 0.8)), anchor="mm")
    im = Image.alpha_composite(im, sh.filter(ImageFilter.GaussianBlur(8)))
    td = ImageDraw.Draw(im)
    for i, x in enumerate(lines): td.text((W // 2, y0 + i * step), x, font=font(BEBAS, size), fill=(255, 255, 255, a), anchor="mm")
    return im.convert("RGB")

def passport_card(photo, name, line, t):
    """The trip passport (app: "Check in when you are at the gem (within 300 m) to collect it for your trip passport"):
    a passport page with the gem's photo and a stamp landing on it. A drawing of the idea, not a screenshot."""
    im = Image.new("RGB", (W, H), GREEN); d = ImageDraw.Draw(im)
    d.text((W // 2, 260), "TRIP PASSPORT", font=font(BEBAS, 130), fill=CREAM, anchor="mm")
    page = Image.new("RGB", (860, 1080), CREAM); pd = ImageDraw.Draw(page)
    pd.rectangle([20, 20, 840, 1060], outline=(205, 190, 165), width=4)
    page.paste(ImageOps.fit(photo, (760, 500)), (50, 60))
    size = 56
    while size > 30 and pd.textlength(name, font=font(INTER.format("Bold"), size)) > 780: size -= 2
    pd.text((430, 620), name, font=font(INTER.format("Bold"), size), fill=INK, anchor="mm")
    pd.text((430, 685), line, font=font(INTER.format("SemiBold"), 38), fill=(110, 105, 95), anchor="mm")
    im.paste(page, ((W - 860) // 2, 400))
    k = ease((t - 0.6) / 0.25)
    if t > 0.6:  # the stamp drops onto the page
        st = Image.new("RGBA", (520, 300), (0, 0, 0, 0)); sd = ImageDraw.Draw(st)
        sd.rounded_rectangle([10, 10, 510, 290], radius=30, outline=RED + (235,), width=12)
        sd.text((260, 115), "COLLECTED", font=font(BEBAS, 120), fill=RED + (235,), anchor="mm")
        sd.text((260, 215), "I'M HERE · WITHIN 300 M", font=font(INTER.format("Bold"), 34), fill=RED + (235,), anchor="mm")
        sc = 1.6 - 0.6 * k
        st = st.resize((int(520 * sc), int(300 * sc))).rotate(-12, expand=True, resample=Image.BICUBIC)
        im.paste(st, ((W - st.width) // 2, 1300 - st.height // 2), st)
    d.text((W // 2, 1640), "Check in at the gem to collect it.", font=font(INTER.format("Medium"), 42), fill=CREAM, anchor="mm")
    return im

def list_card(title, rows, note, t, per=0.5):
    """A short list on the paper colour (11 Dec): each row a bold line and a small line under it, appearing one by one.
    For app features that are a list (walks per overnight stop, campervan sizes)."""
    im = Image.new("RGB", (W, H), CREAM); d = ImageDraw.Draw(im)
    size = 120
    while size > 70 and d.textlength(title, font=font(BEBAS, size)) > W - 100: size -= 4
    d.text((W // 2, 330), title, font=font(BEBAS, size), fill=RED, anchor="mm")
    d.rounded_rectangle([90, 470, W - 90, 470 + 60 + len(rows) * 220], radius=24, fill=WHITE)
    for i, (big, small) in enumerate(rows):
        if t < 0.3 + i * per: break
        y = 580 + i * 220
        bs = 58
        while bs > 36 and d.textlength(big, font=font(INTER.format("Bold"), bs)) > W - 260: bs -= 2
        d.ellipse([140, y - 14, 168, y + 14], fill=RED)
        d.text((200, y), big, font=font(INTER.format("Bold"), bs), fill=INK, anchor="lm")
        d.text((200, y + 72), small, font=font(INTER.format("Medium"), 42), fill=(110, 105, 95), anchor="lm")
    for j, line in enumerate(note.split("\n")):
        d.text((W // 2, 1560 + j * 56), line, font=font(INTER.format("Medium"), 38), fill=INK, anchor="mm")
    return im

def speak_fixed(lines, fixes, work, speed=None):
    """16 Dec (from reel26): lines with a name Kokoro says wrong are spoken from phonemes with the name fixed
    (same voice and speed). fixes: {wrong phonemes: right phonemes}. Run before narrate_lines (which keeps the mp3)."""
    sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "tts"))
    import soundfile as sf
    from kokoro_onnx.tokenizer import Tokenizer
    from say import kokoro
    os.makedirs(work, exist_ok=True)
    tok = Tokenizer()
    for k, text in lines:
        ph = tok.phonemize(text, "en-us")
        if not any(a in ph for a in fixes): continue
        mp3 = f"{work}/{k}.mp3"
        if os.path.exists(mp3): continue
        for a, b in fixes.items(): ph = ph.replace(a, b)
        samples, sr = kokoro().create(ph, voice=VOICE[0], speed=speed or VOICE[1], is_phonemes=True)
        sf.write(mp3[:-4] + ".wav", samples, sr)
        subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", mp3[:-4] + ".wav", "-b:a", "160k", mp3], check=True)

def write_srt(lines, starts, dur, path):
    """Captions: each spoken line from its start to its end."""
    def ts(s):
        ms = int(round(s * 1000)); return f"{ms // 3600000:02d}:{ms // 60000 % 60:02d}:{ms // 1000 % 60:02d},{ms % 1000:03d}"
    out = [f"{i}\n{ts(at)} --> {ts(at + dur[k])}\n{text}\n" for i, ((k, text), at) in enumerate(zip(lines, starts), 1)]
    open(path, "w").write("\n".join(out))

# ---------- v3 (21 Dec): motion from frame 0, the bill builds, the ending asks ----------
# Why (LEARNINGS.md, "## RoamGem", 21 Dec): every reel opened on the same still red card, answered its own question
# by second 4 and then showed an unrelated trip, feature card, polaroid and a 2-3 s green end card: people watched 8-25 s
# whatever the length (median 30% of the reel; What If 57%, recently 74-113% because it loops). v3 keeps the footage
# moving from frame 0, puts the question huge over it, and turns the rest into ONE growing number (the trip's bill on a
# route that draws itself), so there is always something still to come. Old reels and their shot kinds are unchanged.

# The same voice Jarne chose (am_santa), read quicker: at 0.9 the v3 pilot's hook took 4.6 s and the reel 37 s; the hook
# must land in 1-3 s (CLAUDE.md "Hook first") and a v3 reel lasts 25-32 s.
SPEED_V3 = 1.15

def _layer_src(a, si, work):
    """The footage under a layer shot: a["clips"] = [(src, start, secs), ...] played one after the other (cached)."""
    key = (work, si)
    if key not in _layer_cache:
        frames = []
        for ci, (src, start, secs) in enumerate(a["clips"]):
            got = clip_frames(src, start, secs + 0.2, f"{work}/l{si}_{ci}", a.get("fix", ""), a.get("x", 0.5))
            frames += got[:int(round(secs * FPS))]
        _layer_cache[key] = frames
    return _layer_cache[key]
_layer_cache = {}

def layer_frame(a, i, t, si, work):
    """A v3 shot: moving footage (a["clips"]) or a slowly zooming photo (a["photo"]), darkened by a["dim"] (0-1),
    with a["draw"](im, t) painting the overlays (question, route, bill, tags) for time t in the shot."""
    if a.get("photo") is not None:
        im = ken_burns(a["photo"], t, a.get("secs", 4.0), a.get("zoom", 0.12))
    else:
        src = _layer_src(a, si, work)
        im = Image.open(src[min(i, len(src) - 1)]).convert("RGB")
    if a.get("dim"):
        im = Image.blend(im, Image.new("RGB", im.size, (0, 0, 0)), a["dim"])
    return a["draw"](im, t) if a.get("draw") else im

def ken_burns(photo, t, secs, zoom=0.12):
    """A still photo that never stands still: a slow push-in over the shot (fills 1080x1920)."""
    base = ImageOps.fit(photo, (W, H), centering=(0.5, 0.5))
    k = 1 + zoom * ease(t / max(secs, 0.1))
    w, h = int(W / k), int(H / k)
    x, y = (W - w) // 2, (H - h) // 2
    return base.crop((x, y, x + w, y + h)).resize((W, H), Image.BICUBIC)

def shadow_text(im, xy, text, f, fill=WHITE, anchor="mm", blur=8, alpha=200, off=(4, 6)):
    """Text that stays readable on any footage: a soft dark shadow under it."""
    im = im.convert("RGBA")
    sh = Image.new("RGBA", im.size, (0, 0, 0, 0))
    ImageDraw.Draw(sh).text((xy[0] + off[0], xy[1] + off[1]), text, font=f, fill=(0, 0, 0, alpha), anchor=anchor)
    im = Image.alpha_composite(im, sh.filter(ImageFilter.GaussianBlur(blur)))
    ImageDraw.Draw(im).text(xy, text, font=f, fill=fill if len(fill) == 4 else fill + (255,), anchor=anchor)
    return im.convert("RGB")

def fit_size(text, path, size, max_w, min_size=60):
    d = ImageDraw.Draw(Image.new("RGB", (8, 8)))
    while size > min_size and d.textlength(text, font=font(path, size)) > max_w: size -= 6
    return size

def project_box(places, box):
    """lat/lon -> points inside box (x0, y0, x1, y1), the route's real shape kept."""
    x0, y0, x1, y1 = box
    lats = [p[1] for p in places]; lons = [p[2] for p in places]
    kx = math.cos(math.radians(sum(lats) / len(lats)))
    xs = [(lon - min(lons)) * kx for lon in lons]; ys = [(max(lats) - lat) for lat in lats]
    s = min((x1 - x0) / (max(xs) or 1), (y1 - y0) / (max(ys) or 1))
    ox = x0 + ((x1 - x0) - max(xs) * s) / 2; oy = y0 + ((y1 - y0) - max(ys) * s) / 2
    return [(ox + x * s, oy + y * s) for x, y in zip(xs, ys)]

def route_on(im, places, box, frac, names=True):
    """The red route drawing itself over footage: frac 0-1 of its whole length, white casing so it reads on any shot;
    each stop gets its dot and name once the line reaches it. places: (name, lat, lon[, side])."""
    pts = project_box(places, box)
    seg = [math.dist(pts[j], pts[j + 1]) for j in range(len(pts) - 1)]
    goal = max(0.0, min(1.0, frac)) * sum(seg)
    path, run = [pts[0]], 0.0
    for j, L in enumerate(seg):
        if run + L <= goal: path.append(pts[j + 1]); run += L; continue
        k = (goal - run) / L if L else 0
        path.append((pts[j][0] + (pts[j + 1][0] - pts[j][0]) * k, pts[j][1] + (pts[j + 1][1] - pts[j][1]) * k)); break
    im = im.convert("RGBA")
    sh = Image.new("RGBA", im.size, (0, 0, 0, 0)); sd = ImageDraw.Draw(sh)
    if len(path) >= 2: sd.line(path, fill=(0, 0, 0, 150), width=34, joint="curve")
    im = Image.alpha_composite(im, sh.filter(ImageFilter.GaussianBlur(10)))
    d = ImageDraw.Draw(im)
    if len(path) >= 2:
        d.line(path, fill=WHITE, width=26, joint="curve"); d.line(path, fill=RED, width=16, joint="curve")
    head = path[-1]
    reached = [j for j in range(len(pts)) if j == 0 or sum(seg[:j]) <= goal + 0.5]
    f = font(INTER.format("Bold"), 50)
    for j in reached:
        x, y = pts[j]
        d.ellipse([x - 22, y - 22, x + 22, y + 22], fill=WHITE, outline=RED, width=9)
        if names:
            side = places[j][3] if len(places[j]) > 3 else "right"
            off = {"up": (0, -50, "mb"), "down": (0, 52, "mt"), "left": (-38, 0, "rm"), "right": (38, 0, "lm")}[side]
            bb = d.textbbox((x + off[0], y + off[1]), places[j][0], font=f, anchor=off[2])
            d.rounded_rectangle([bb[0] - 14, bb[1] - 10, bb[2] + 14, bb[3] + 10], radius=12, fill=(255, 255, 255, 235))
            d.text((x + off[0], y + off[1]), places[j][0], font=f, fill=INK, anchor=off[2])
    if frac < 1:  # the moving head of the line
        d.ellipse([head[0] - 16, head[1] - 16, head[0] + 16, head[1] + 16], fill=RED, outline=WHITE, width=6)
    return im.convert("RGB")

def bill_panel(im, label_text, value, y=250, pulse=0.0, note=None):
    """The running total at the top: small label, then the amount huge. pulse 0-1 makes it jump when a cost is added."""
    im = im.convert("RGBA"); d = ImageDraw.Draw(im)
    d.rounded_rectangle([90, y - 110, W - 90, y + 170], radius=34, fill=(255, 255, 255, 238))
    d.text((W // 2, y - 50), label_text, font=font(INTER.format("Bold"), 44), fill=INK, anchor="mm")
    size = int(190 * (1 + 0.12 * pulse))
    d.text((W // 2, y + 70), value, font=font(BEBAS, size), fill=RED, anchor="mm")
    if note: d.text((W // 2, y + 205), note, font=font(INTER.format("SemiBold"), 34), fill=WHITE, anchor="mm")
    return im.convert("RGB")

def pop_tag(im, text, t, t0, y, fill=RED, size=64, hold=None):
    """A short line that pops in at t0 (and out after hold seconds): '+ €110 hotel night'."""
    if t < t0 or (hold is not None and t > t0 + hold): return im
    k = ease((t - t0) / 0.18)
    im = im.convert("RGBA"); d = ImageDraw.Draw(im)
    f = font(INTER.format("ExtraBold"), int(size * (0.7 + 0.3 * k)))
    bb = d.textbbox((W // 2, y), text, font=f, anchor="mm")
    d.rounded_rectangle([bb[0] - 30, bb[1] - 18, bb[2] + 30, bb[3] + 18], radius=22, fill=fill + (int(235 * k),))
    d.text((W // 2, y), text, font=f, fill=(255, 255, 255, int(255 * k)), anchor="mm")
    return im.convert("RGB")

def money(v):
    """€1,234.56 the way the reels write amounts."""
    return f"€{v:,.2f}"

def count_to(t, t0, a, b, secs=0.6):
    """A number counting from a to b between t0 and t0 + secs (eased); a before, b after."""
    return a + (b - a) * ease((t - t0) / secs) if t > t0 else a
