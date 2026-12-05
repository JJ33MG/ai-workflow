"""RoamGem reels (5 Dec), in the style Jarne picked (the "Alps Roadtrip" example): a red title card with a cut-out photo,
real footage with "Day n | Place" labels, a paper map on which the red route draws itself, polaroids, and an end card
with "Coming soon · roamgem.com". Footage: free Pixabay clips fetched by the Brain (/api/stock/videos). Vertical 1080x1920.
Version without music, cut on a fixed beat, so Jarne picks a trending sound in TikTok/Instagram when posting.
Run with /tmp/claude-0/tts/bin/python (PIL, numpy)."""
import math, os, subprocess
from PIL import Image, ImageDraw, ImageFilter, ImageFont, ImageOps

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

def clip_frames(src, start, dur, out_dir, fix=""):
    """Cuts dur seconds from src at start, crops to 9:16 and scales to 1080x1920 frames (jpg) in out_dir."""
    os.makedirs(out_dir, exist_ok=True)
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-ss", str(start), "-t", str(dur), "-i", src,
                    "-vf", f"fps={FPS},scale=-2:{H},crop={W}:{H},{fix + ',' if fix else ''}{GRADE}", "-q:v", "3",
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
    f = font(BEBAS, 300)
    d.text((W // 2, 470), top, font=f, fill=WHITE, anchor="mm")
    d.text((W // 2, 1470), bottom, font=f, fill=WHITE, anchor="mm")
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

def paper_map(places, upto, t, grow=1.2, final=False, title="DOLOMITES"):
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
        d.text((W // 2, 1560), f"{len(places)} stops · by car", font=font(INTER.format("SemiBold"), 50), fill=INK, anchor="mm")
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

def end_card(t):
    im = Image.new("RGB", (W, H), GREEN); d = ImageDraw.Draw(im)
    a = ease(t / 0.5)
    col = lambda c: tuple(int(c[i] * a + GREEN[i] * (1 - a)) for i in range(3))
    d.text((W // 2, 760), "Plan your own", font=font(INTER.format("Medium"), 64), fill=col(CREAM), anchor="mm")
    d.text((W // 2, 880), "road trip", font=font(INTER.format("Medium"), 64), fill=col(CREAM), anchor="mm")
    d.text((W // 2, 1060), "RoamGem", font=font(INTER.format("Bold"), 150), fill=col(WHITE), anchor="mm")
    d.text((W // 2, 1230), "COMING SOON", font=font(BEBAS, 110), fill=col((140, 210, 190)), anchor="mm")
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
            src = clip_frames(a["src"], a.get("start", 1.0), secs + 0.2, f"{work}/c{si}", a.get("fix", ""))
        for i in range(total):
            t = i / FPS
            if kind == "title": im = title_card(a["photo"], a["top"], a["bottom"], t)
            elif kind == "clip":
                im = Image.open(src[min(i, len(src) - 1)]).convert("RGB")
                if a.get("label"): im = label(im, a["label"])
            elif kind == "map": im = paper_map(a["places"], a["upto"], t, final=a.get("final", False), title=a.get("title", "DOLOMITES"))
            elif kind == "polaroid": im = polaroid_card(a["photo"], a["caption"], t)
            else: im = end_card(t)
            im.save(f"{frames}/{n:05d}.jpg", quality=90); n += 1
    return frames, n / FPS

def encode_with_music(frames, total, music, start, out_mp4, fade_in=0.3, fade_out=1.5):
    """The frames with a stretch of a track: starts at `start` seconds, fades out at the end."""
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-framerate", str(FPS), "-i", f"{frames}/%05d.jpg",
                    "-ss", str(start), "-t", f"{total:.2f}", "-i", music,
                    "-filter_complex", f"[1:a]afade=t=in:d={fade_in},afade=t=out:st={max(0, total - fade_out):.2f}:d={fade_out},loudnorm=I=-14:TP=-1.5[a]",
                    "-map", "0:v", "-map", "[a]", "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "23", "-maxrate", "9M", "-bufsize", "18M", "-preset", "medium",
                    "-c:a", "aac", "-b:a", "192k", "-shortest", out_mp4], check=True)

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
