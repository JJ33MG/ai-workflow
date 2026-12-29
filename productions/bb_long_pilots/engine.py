"""Documentary look for the long-form proofs: real photos with a slow camera, paper maps with sharp labels, short
on-screen facts. 1920x1080, 30 fps. A shot = (start, function(t, u) -> RGB image); t = seconds into the shot, u = 0..1."""
import json, math, os, subprocess, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont, ImageEnhance, ImageOps
HERE = os.path.dirname(os.path.abspath(__file__)); PROD = os.path.dirname(HERE); sys.path.insert(0, os.path.join(PROD, "whatif"))
B = "/tmp/claude-0/bb_long/"; W, H, FPS, XF = 1920, 1080, 30, .3
FR = os.path.join(PROD, "bb_pilots/fonts/Fraunces-600.ttf"); FI = os.path.join(PROD, "bb_pilots/fonts/Fraunces-Italic600.ttf"); IN = "/usr/share/fonts/opentype/inter/Inter-{}.otf"
CREAM, GOLD, RED, INK = (246, 238, 220), (240, 186, 84), (204, 72, 54), (28, 26, 22)
_f = {}
def font(p, s):
    p = {"serif": FR, "ital": FI}.get(p) or (IN.format(p) if "/" not in p else p)
    return _f.setdefault((p, s), ImageFont.truetype(p, s))
def ease(x): x = max(0., min(1., x)); return x * x * (3 - 2 * x)
def lerp(a, b, u): return a + (b - a) * u
_ph = {}
def crop(im, cx, cy, w):
    """W x H view of im: centre (cx, cy) and width w in source pixels, sub-pixel exact, kept inside the image."""
    h = w * H / W; cx = min(max(cx, w / 2), im.width - w / 2); cy = min(max(cy, h / 2), im.height - h / 2)
    return im.transform((W, H), Image.AFFINE, (w / W, 0, cx - w / 2, 0, h / H, cy - h / 2), Image.BICUBIC)
def load(name, mode=None):
    k = (name, mode)
    if k not in _ph:
        p = next(B + "img/" + f for f in os.listdir(B + "img") if f.rsplit(".", 1)[0] == name); im = Image.open(p).convert("RGB")
        if mode == "bw": im = ImageOps.colorize(ImageOps.autocontrast(im.convert("L"), .5), (18, 16, 14), (240, 232, 214))
        else: im = ImageEnhance.Color(im).enhance(.88)
        r = max(1, 2300 / im.width); im = im.resize((round(im.width * r), round(im.height * r)), Image.LANCZOS) if r > 1 else im
        _ph[k] = im
    return _ph[k]
_vig = None
def vignette(fr, k=.42):
    global _vig
    if _vig is None:
        y, x = np.mgrid[0:H, 0:W]; r = np.sqrt(((x - W / 2) / (W / 2)) ** 2 + ((y - H / 2) / (H / 2)) ** 2); _vig = np.clip((r - .55) / .9, 0, 1) ** 1.6
        _vig = Image.fromarray((_vig * 255 * k).astype("uint8"))
    fr.paste((0, 0, 0), (0, 0), _vig); return fr
def photo(name, a, b, mode=None, credit=None):
    """a, b = (cx, cy, width) as fractions of the photo, start and end of the move."""
    def f(t, u):
        im = load(name, mode); e = lerp(u, ease(u), .5); p = [lerp(a[i], b[i], e) for i in range(3)]
        fr = vignette(crop(im, p[0] * im.width, p[1] * im.height, p[2] * im.width)); return note(fr, credit) if credit else fr
    return f
def portrait(name, mode, side, frac, credit=None, focus=.35, bg=None, z=.05):
    """An upright portrait shown whole at one side, over its own darkened blur: never a head cut off."""
    def f(t, u):
        im = load(name, mode); key = (name, mode, "bg")
        if key not in _ph:
            q = load(bg, "bw") if bg else im; s = W / q.width; q = q.resize((W, round(q.height * s))); y = int((q.height - H) * focus); q = q.crop((0, max(0, y), W, max(0, y) + H))
            q = ImageEnhance.Brightness(q.filter(ImageFilter.GaussianBlur(28 if not bg else 7))).enhance(.34); _ph[key] = q
        fr = _ph[key].copy(); hh = 960 * (1 + z * u); ww = hh * im.width / im.height
        k2 = (name, mode, "big")
        if k2 not in _ph: _ph[k2] = im.resize((round(1040 * im.width / im.height), 1040), Image.LANCZOS)
        g = _ph[k2]; x, y = W * frac - ww / 2, H / 2 - hh / 2; s = g.height / hh
        lay = g.transform((W, H), Image.AFFINE, (s, 0, -x * s, 0, s, -y * s), Image.BICUBIC); m = Image.new("L", (W * 2, H * 2)); ImageDraw.Draw(m).rectangle([x * 2 + 2, y * 2 + 2, (x + ww) * 2 - 2, (y + hh) * 2 - 2], fill=255); m = m.resize((W, H), Image.BILINEAR)
        fr.paste(lay, (0, 0), m); return note(fr, credit) if credit else fr
    return f
def note(fr, s):
    """Small line at the bottom left: what the picture is. Same place in every shot."""
    ov = Image.new("RGBA", fr.size); d = ImageDraw.Draw(ov); f = font("Medium", 25); w = d.textlength(s, font=f)
    d.rounded_rectangle([56, 998, 56 + w + 32, 1042], 5, fill=(12, 12, 12, 165)); d.text((72, 1020), s, font=f, fill=CREAM + (235,), anchor="lm")
    return Image.alpha_composite(fr.convert("RGBA"), ov).convert("RGB")
def words(fr, s, xy, size, col=CREAM, f="serif", anchor="lm", age=9, shadow=True, track=0):
    """Text that settles in: fades and rises a few pixels in 0.35 s."""
    a = ease(age / .35)
    if a <= 0: return fr
    ov = Image.new("RGBA", fr.size); d = ImageDraw.Draw(ov); y = xy[1] + (1 - a) * 14; ft = font(f, size)
    if shadow:
        sh = Image.new("RGBA", fr.size); ImageDraw.Draw(sh).multiline_text((xy[0], y + 3), s, font=ft, fill=(0, 0, 0, 230), anchor=anchor); 
        bb = [int(v) for v in d.multiline_textbbox((xy[0], y), s, font=ft, anchor=anchor)]; bx = (max(0, bb[0] - 60), max(0, bb[1] - 60), min(W, bb[2] + 60), min(H, bb[3] + 60))
        c = sh.crop(bx).filter(ImageFilter.GaussianBlur(9)); c = Image.alpha_composite(c, c); ov.paste(c, bx[:2])
        t2 = Image.new("RGBA", fr.size); ImageDraw.Draw(t2).multiline_text((xy[0], y), s, font=ft, fill=col + (255,), anchor=anchor); ov = Image.alpha_composite(ov, t2)
    else: d.multiline_text((xy[0], y), s, font=ft, fill=col + (255,), anchor=anchor)
    if a < 1: ov.putalpha(ov.split()[3].point(lambda v: int(v * a)))
    return Image.alpha_composite(fr.convert("RGBA"), ov).convert("RGB")
_mp = {}
class PaperMap:
    def __init__(s, key): s.g = json.load(open(B + f"maps/{key}.json")); s.key = key
    def img(s, n): return _mp.setdefault(n, Image.open(B + f"maps/{n}.png").convert("RGB"))
    def px(s, lon, lat):
        m = lambda la: math.degrees(math.log(math.tan(math.pi / 4 + math.radians(la) / 2)))
        return (lon - s.g["lon0"]) * s.g["k"], (m(s.g["lat1"]) - m(lat)) * s.g["k"]
    def view(s, a, b, u):
        """a, b = (lon, lat, width in degrees); returns the frame maker and the lon/lat -> screen function."""
        e = ease(u) * .6 + u * .4; w = math.exp(lerp(math.log(a[2]), math.log(b[2]), e)) * s.g["k"]; (ax, ay), (bx, by) = s.px(*a[:2]), s.px(*b[:2]); cx, cy = lerp(ax, bx, e), lerp(ay, by, e)
        h = w * H / W; cx = min(max(cx, w / 2), s.g["w"] - w / 2); cy = min(max(cy, h / 2), s.g["h"] - h / 2)
        return (lambda n: crop(s.img(n), cx, cy, w)), (lambda lon, lat: ((s.px(lon, lat)[0] - cx) * W / w + W / 2, (s.px(lon, lat)[1] - cy) * W / w + H / 2))
def label(fr, s, xy, size=44, col=INK, f="serif", anchor="mm", age=9, halo=(236, 226, 204)):
    """Map label; fades out before it touches the frame edge, so it is never cut off."""
    a = ease(age / .35); q = ImageDraw.Draw(fr).multiline_textbbox(xy, s, font=font(f, size), anchor=anchor); a *= ease((min(q[0], q[1], W - q[2], H - q[3]) - 12) / 40)
    if a <= 0: return fr
    ov = Image.new("RGBA", fr.size); d = ImageDraw.Draw(ov); d.multiline_text(xy, s, font=font(f, size), fill=col + (int(255 * a),), anchor=anchor, stroke_width=4 if halo else 0, stroke_fill=(halo + (int(150 * a),)) if halo else None, align="center")
    return Image.alpha_composite(fr.convert("RGBA"), ov).convert("RGB")
def dot(fr, xy, age, col=RED, r=11):
    a = ease(age / .3)
    if a <= 0: return fr
    S = 3; n = 80; ov = Image.new("RGBA", (n * S, n * S)); d = ImageDraw.Draw(ov); c = n * S / 2; ring = (age % 1.6) / 1.6
    rr = (r + 26 * ring) * S; d.ellipse([c - rr, c - rr, c + rr, c + rr], outline=col + (int(200 * (1 - ring) * a),), width=3 * S)
    rr = r * S * a; d.ellipse([c - rr, c - rr, c + rr, c + rr], fill=col + (255,), outline=(255, 250, 238, 255), width=3 * S)
    ov = ov.resize((n, n), Image.LANCZOS); fr = fr.convert("RGBA"); fr.alpha_composite(ov, (max(0, int(xy[0] - n / 2)), max(0, int(xy[1] - n / 2)))); return fr.convert("RGB")
def frame(shots, total, t):
    i = max(k for k, s in enumerate(shots) if s[0] <= t + 1e-6); end = lambda k: shots[k + 1][0] if k + 1 < len(shots) else total
    def one(k): s = shots[k]; tt = t - s[0]; return s[1](tt, min(1, tt / (end(k) - s[0] + XF)))
    fr = one(i); d = t - shots[i][0]
    if i and d < XF and not (len(shots[i]) > 2 and shots[i][2] == "cut"): fr = Image.blend(one(i - 1), fr, ease(d / XF))
    if total - t < .35: fr = Image.blend(Image.new("RGB", (W, H)), fr, max(0, (total - t) / .35))
    return fr
def _part(a):
    mod, n0, n1, out = a; m = __import__(mod); L = m.LINES; total = m.TOTAL
    p = subprocess.Popen(["ffmpeg", "-y", "-v", "error", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-", "-c:v", "libx264", "-preset", "medium", "-crf", "22", "-maxrate", "5M", "-bufsize", "10M", "-threads", "1", "-pix_fmt", "yuv420p", out], stdin=subprocess.PIPE)
    for i in range(n0, n1): p.stdin.write(frame(m.SHOTS, total, i / FPS).tobytes())
    p.stdin.close(); assert p.wait() == 0; print("part", n0, n1, flush=True)
def render(mod, name, out, music, fx):
    import mix as M
    from multiprocessing import Pool
    m = __import__(mod); D = B + name; n = round(m.TOTAL * FPS); k = 6; cuts = [round(n * i / k) for i in range(k + 1)]
    parts = [(mod, cuts[i], cuts[i + 1], f"{D}/p{i}.mp4") for i in range(k)]
    if "--audio" not in sys.argv:
        with Pool(2) as p: p.map(_part, parts, 1)
    open(f"{D}/list.txt", "w").write("".join(f"file '{x[3]}'\n" for x in parts)); wav = f"{D}/audio.wav"
    r = M.mix([(l["file"], l["start"]) for l in m.LINES], fx, music, m.TOTAL, wav, f"{D}/mix"); subprocess.run(["rm", "-rf", f"{D}/mix"])
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-f", "concat", "-safe", "0", "-i", f"{D}/list.txt", "-i", wav, "-c:v", "copy", *M.AAC, "-t", f"{m.TOTAL:.3f}", "-movflags", "+faststart", out], check=True)
    r["file"] = M.loudness(out); print(json.dumps(r), os.path.getsize(out) / 1e6, "MB")
def still(mod, ts, out, cols=4, w=480):
    m = __import__(mod); ims = [frame(m.SHOTS, m.TOTAL, t).resize((w, w * 9 // 16), Image.LANCZOS) for t in ts]; h = w * 9 // 16
    S = Image.new("RGB", (cols * w, h * math.ceil(len(ims) / cols)))
    for i, im in enumerate(ims):
        ImageDraw.Draw(im).text((8, 6), f"{ts[i]:.1f}", font=font("Bold", 20), fill=(255, 255, 0), stroke_width=2, stroke_fill=(0, 0, 0)); S.paste(im, (i % cols * w, i // cols * h))
    S.save(out, quality=88)
