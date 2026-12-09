"""What If 5 (9 Dec): "What if the Earth stopped spinning for one second?" Only the solid Earth stops, for exactly one
second, then spins again; people, air and oceans keep their old speed, so for that second they move east over the
stopped ground. Ground speed at the equator 465 m/s = 1,674 km/h (2*pi*R_eq / sidereal day and omega*R_eq agree), by
latitude v*cos(lat) (checked on the WGS84 ellipsoid); wind faster than sound below 42.4 deg (sound 343 m/s at 20 C, two
formulas); spin energy 2.1e29 J = 9.3 minutes of the Sun's whole output (I from NASA and from PREM agree); afterwards
the Earth is 1 s behind atomic time = one leap second (27 added since 1972, IERS). All in physics_spin.py.
Ground view with you and football pitches to scale, then the globe with the speed per latitude, the supersonic wind band,
the Sun's nine minutes, and a clock showing 23:59:60."""
import math, os, re, subprocess, sys
from multiprocessing import Pool
from PIL import Image, ImageDraw, ImageFont
sys.path.insert(0, "/tmp/claude-0/tts")
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from say import say
from physics_spin import v_eq, v_lat, c_sound, supersonic_lat, energy, L_SUN, TORNADO
D = "/tmp/claude-0/whatif5"; W, H, FPS = 1080, 1920, 30
F = "/usr/share/fonts/opentype/inter/Inter-{}.otf"
def font(w, s): return ImageFont.truetype(F.format(w), s)
SKY1, SKY2, SPACE, GROUND, INK, BALL = (110, 170, 255), (200, 228, 255), (14, 18, 40), (96, 170, 90), (20, 24, 40), (255, 90, 60)
LIGHT, OCEAN, SUN = (235, 240, 250), (60, 125, 205), (255, 205, 70)
VOICE = ("am_michael", 1.15)
VE = v_eq(); KMH = VE * 3.6; CS = c_sound(); LAT_SS = supersonic_lat(); E = energy(); SUN_MIN = E / L_SUN / 60
GROUND_Y = 1250
CITIES = [("Equator", 0.0), ("New York", 40.71), ("Oslo", 59.91), ("North Pole", 90.0)]
def k_(v): return f"{v * 3.6:,.0f}"
def sci(x):
    e = int(math.floor(math.log10(x))); sup = str.maketrans("0123456789-", "⁰¹²³⁴⁵⁶⁷⁸⁹⁻")
    return f"{x / 10 ** e:.1f} × 10{str(e).translate(sup)}"

# big label, sub line, narration, (value, label) x2, comparison
STAGES = [
    (f"{KMH:,.0f} km/h", "the ground at the equator", "Right now, the ground at the equator is moving at one thousand six hundred and seventy-four kilometres an hour. Faster than sound.",
     ((f"{VE:.0f} m/s", "ground speed"), (f"{CS * 3.6:,.0f} km/h", "speed of sound")), "faster than sound, right now"),
    (f"{VE:.0f} m", "in that one second", "Then the Earth stops. You don't. Everything loose keeps flying east: four hundred and sixty-five metres in that one second.",
     ((f"{VE:.0f} m", "in 1 second"), (f"{VE / 105:.1f}", "football pitches")), "the ground stops, you don't"),
    (f"{KMH:,.0f} → 0", "from the equator to the pole", "Further north, it's gentler. New York, twelve hundred and seventy. Oslo, eight hundred and forty. The North Pole, zero.",
     ((f"{k_(v_lat(40.71))} km/h", "New York"), (f"{k_(v_lat(59.91))} km/h", "Oslo")), "at the pole: 0, you just stop turning"),
    (f"Mach {VE / CS:.2f}", "a one-second wind", "The air and the oceans keep going too. For one second, a wind three and a half times faster than the strongest tornado ever measured. Supersonic, below forty-two degrees.",
     ((f"{VE / TORNADO:.1f}×", "fastest tornado"), (f"< {LAT_SS:.0f}°", "supersonic")), "air and oceans keep going east"),
    (f"{sci(E)} J", "the Earth's spin energy", "Stopping the planet means taking away its spin energy: as much as the Sun shines out in nine minutes. Then giving it all back.",
     ((f"{SUN_MIN:.1f} min", "of ALL the Sun's light"), ("2×", "stop + restart")), "no known force could do this"),
    ("+1 second", "a leap second", "And the strangest part? Afterwards, the Earth runs exactly one second late. One leap second. We've added twenty-seven since 1972.",
     (("27", "leap seconds since 1972"), ("1 s", "Earth runs late")), "the whole planet: one second late"),
]
HOOK = "What if the Earth stopped spinning for one second?"
OUTRO = "Assumptions: only the solid Earth stops, for exactly one second. Which what if next?"
ASSUME = "only the solid Earth stops · air, oceans and you keep moving · 1 second"

def smooth(x): x = min(1, max(0, x)); return x * x * (3 - 2 * x)
def lerp_log(a, b, u): return math.exp(math.log(a) * (1 - u) + math.log(b) * u)

def sky(d, dark=0.0):
    for y in range(0, H, 4):
        b = y / H; c = [SKY1[i] * (1 - b) + SKY2[i] * b for i in range(3)]
        d.rectangle([0, y, W, y + 4], fill=tuple(int(SPACE[i] * dark + c[i] * (1 - dark)) for i in range(3)))

def person(d, x, y, h, col=INK):
    hd = h * 0.13; w = max(3, h * 0.05)
    d.line([(x, y), (x - h * 0.12, y - h * 0.0)], fill=col, width=int(w))
    d.line([(x - h * 0.12, y), (x, y - h * 0.45), (x + h * 0.12, y)], fill=col, width=int(w))
    d.line([(x, y - h * 0.45), (x, y - h * 0.8)], fill=col, width=int(w))
    d.line([(x - h * 0.15, y - h * 0.62), (x, y - h * 0.72), (x + h * 0.15, y - h * 0.62)], fill=col, width=int(w))
    d.ellipse([x - hd, y - h * 0.8 - 2 * hd, x + hd, y - h * 0.8], fill=col)

def arrow(d, x1, y, x2, col, w=8):
    if x2 - x1 < 4: return
    d.line([(x1, y), (x2 - 14, y)], fill=col, width=w)
    d.polygon([(x2, y), (x2 - 22, y - 14), (x2 - 22, y + 14)], fill=col)

def ground_view(d, span, fly_u, k):
    """You at the equator, side view; span = metres across the screen. fly_u: 0..1 of the 465 m flight."""
    s = W / span; x0 = 150
    d.rectangle([0, GROUND_Y, W, H], fill=GROUND)
    if span > 60:  # football pitches, 105 m each, flat on the ground
        for j in range(6):
            a, b = x0 + j * 105 * s, x0 + (j + 1) * 105 * s
            if a > W: break
            d.polygon([(a, GROUND_Y + 20), (b, GROUND_Y + 20), (b - 30, GROUND_Y + 110), (a - 30, GROUND_Y + 110)], fill=(80, 155, 75), outline=(245, 245, 245))
        d.text((x0 - 20, GROUND_Y + 150), "football pitches, 105 m each", font=font("Bold", 32), fill=INK, anchor="lm")
    h = 1.75 * s
    if h > 6: person(d, x0, GROUND_Y, h)
    bx = x0 + VE * s * fly_u; r = max(16, min(40, 0.3 * s))
    if fly_u > 0:
        d.line([(x0, GROUND_Y - 30), (bx, GROUND_Y - 30)], fill=(255, 255, 255), width=5)
        d.ellipse([bx - r, GROUND_Y - 30 - r, bx + r, GROUND_Y - 30 + r], fill=BALL, outline=INK, width=3)
        if fly_u >= 1:
            d.text((x0 + VE * s / 2, GROUND_Y - 80), f"{VE:.0f} m in 1 second", font=font("Bold", 40), fill=INK, anchor="mm")
    else:
        arrow(d, x0 + 40, GROUND_Y - 0.5 * h, x0 + 40 + 0.5 * h + 60, BALL)
        d.text((x0 + 40, GROUND_Y + 50), "you, at the equator", font=font("Bold", 36), fill=INK, anchor="lm")

def speed_bars(d, u):
    for j, (lab, v, col) in enumerate((("airliner", 900, (120, 130, 150)), ("sound", CS * 3.6, (90, 100, 130)), ("the ground under you", KMH, BALL))):
        y = 560 + j * 150; L = 880 * v / KMH * smooth(u * 1.4 - j * 0.15)
        d.text((100, y - 34), f"{lab}: {v:,.0f} km/h", font=font("Bold", 38), fill=INK, anchor="lm")
        if L > 2: d.rounded_rectangle([100, y, 100 + L, y + 44], radius=14, fill=col)

def globe(im, d, rp, k, el):
    cx, cy = 400, 1010
    if rp > 3000: d.rectangle([0, 0, W, H], fill=OCEAN)  # (only during the zoom, when the globe fills the screen)
    else: d.ellipse([cx - rp, cy - rp, cx + rp, cy + rp], fill=OCEAN)
    for lat in (-60, -30, 0, 30, 60):  # latitude lines
        y = cy - rp * math.sin(math.radians(lat)); hw = rp * math.cos(math.radians(lat))
        if rp < 3000: d.line([(cx - hw, y), (cx + hw, y)], fill=(120, 170, 225), width=2)
    if rp < 3000: d.line([(cx, cy - rp - 30), (cx, cy + rp + 30)], fill=INK, width=4)
    if k == 3:  # the supersonic band
        ov = Image.new("RGBA", (W, H), (0, 0, 0, 0)); od = ImageDraw.Draw(ov)
        h = rp * math.sin(math.radians(LAT_SS)); hw = math.sqrt(rp * rp - h * h)
        pts = [(cx + rp * math.cos(a), cy - rp * math.sin(a)) for a in [math.radians(x) for x in range(-int(LAT_SS), int(LAT_SS) + 1)]]
        pts += [(cx - rp * math.cos(a), cy - rp * math.sin(a)) for a in [math.radians(x) for x in range(int(LAT_SS), -int(LAT_SS) - 1, -1)]]
        od.polygon(pts, fill=(255, 90, 60, 110)); im.paste(Image.alpha_composite(im.convert("RGBA"), ov).convert("RGB"))
        d = ImageDraw.Draw(im)
        for j in range(26):  # wind streaks blowing east
            yy = cy - h + (2 * h) * ((j * 0.37) % 1)
            hw_ = math.sqrt(max(0, rp * rp - (yy - cy) ** 2)) - 10
            xx = cx - hw_ + ((j * 97 + el * 520) % max(1, 2 * hw_ - 70))
            d.line([(xx, yy), (min(xx + 70, cx + hw_), yy)], fill=(255, 255, 255), width=4)
        d.text((cx - rp * 0.5, cy + h + 40), "supersonic wind", font=font("ExtraBold", 38), fill=LIGHT, anchor="mm", stroke_width=4, stroke_fill=OCEAN)
        d.text((cx + rp + 20, cy - h), f"{LAT_SS:.0f}° N", font=font("Bold", 34), fill=INK, anchor="lm")
        d.text((cx + rp + 20, cy + h), f"{LAT_SS:.0f}° S", font=font("Bold", 34), fill=INK, anchor="lm")
    if rp < 3000 and k == 2:
        for j, (name, lat) in enumerate(CITIES):
            if el < 0.9 + j * 0.5: continue
            y = cy - rp * math.sin(math.radians(lat)); L = 300 * math.cos(math.radians(lat))
            d.ellipse([cx - 9, y - 9, cx + 9, y + 9], fill=BALL)
            arrow(d, cx, y, cx + L, BALL, 7)
            d.text((cx + max(L, 0) + 16, y), f"{name} {k_(v_lat(lat))}", font=font("Bold", 36), fill=INK if L > rp * 0.0 and cx + L + 16 > cx + rp * math.cos(math.radians(lat)) else LIGHT, anchor="lm",
                   stroke_width=3, stroke_fill=LIGHT if cx + L + 16 > cx + rp * math.cos(math.radians(lat)) else OCEAN)

def sun_clock(d, u):
    sx, sy, sr = 300, 960, 190
    for j in range(12):
        a = j * math.pi / 6; d.line([(sx + (sr + 20) * math.cos(a), sy + (sr + 20) * math.sin(a)), (sx + (sr + 60) * math.cos(a), sy + (sr + 60) * math.sin(a))], fill=SUN, width=10)
    d.ellipse([sx - sr, sy - sr, sx + sr, sy + sr], fill=SUN)
    d.text((sx, sy), "the Sun", font=font("ExtraBold", 44), fill=INK, anchor="mm")
    cx, cy, cr = 770, 960, 190
    d.ellipse([cx - cr, cy - cr, cx + cr, cy + cr], fill=(255, 255, 255), outline=INK, width=6)
    ang = 360 * SUN_MIN / 60 * smooth(u)
    if ang > 0.5: d.pieslice([cx - cr + 10, cy - cr + 10, cx + cr - 10, cy + cr - 10], -90, -90 + ang, fill=BALL)
    for j in range(12):
        a = math.radians(j * 30 - 90); d.line([(cx + (cr - 22) * math.cos(a), cy + (cr - 22) * math.sin(a)), (cx + (cr - 6) * math.cos(a), cy + (cr - 6) * math.sin(a))], fill=INK, width=4)
    d.text((cx, cy + cr + 50), f"{SUN_MIN:.1f} minutes of sunshine", font=font("Bold", 38), fill=LIGHT, anchor="mm")
    d.text((sx, sy + cr + 110), "all of it, in every direction", font=font("Bold", 34), fill=LIGHT, anchor="mm")

def leap_clock(d, el):
    seq = ["23:59:58", "23:59:59", "23:59:60", "00:00:00"]
    j = min(3, int(max(0, el - 0.3) / 0.9)); txt = seq[j]
    d.rounded_rectangle([110, 780, W - 110, 1080], radius=40, fill=INK)
    d.text((W / 2, 930), txt, font=font("ExtraBold", 150), fill=BALL if txt.endswith(":60") else LIGHT, anchor="mm")
    d.text((W / 2, 1150), "a real UTC clock, on a leap-second night", font=font("Bold", 36), fill=INK, anchor="mm")
    d.text((W / 2, 1210), "(the last one: 31 Dec 2016)", font=font("SemiBold", 32), fill=(60, 70, 100), anchor="mm")

def chips(d, k, dark):
    """The earlier steps, small, in a row near the bottom of the scene."""
    labs = [STAGES[j][0] for j in range(k)]
    if not labs: return
    f = font("Bold", 26); x = W / 2 - sum(d.textlength(l, font=f) + 44 for l in labs) / 2; y = 1462
    for l in labs:
        w = d.textlength(l, font=f) + 30
        d.rounded_rectangle([x, y - 20, x + w, y + 20], radius=20, fill=(255, 255, 255) if not dark else (40, 48, 80))
        d.text((x + w / 2, y), l, font=f, fill=INK if not dark else LIGHT, anchor="mm"); x += w + 14

def card(d, k):
    (v1, l1), (v2, l2) = STAGES[k][3]
    d.rounded_rectangle([90, 1515, W - 90, 1760], radius=40, fill=(255, 255, 255))
    for x, val, lab in ((W / 2 - 215, v1, l1), (W / 2 + 215, v2, l2)):
        d.text((x, 1572), val, font=font("ExtraBold", 60), fill=BALL, anchor="mm")
        d.text((x, 1628), lab, font=font("SemiBold", 30), fill=(90, 95, 110), anchor="mm")
    d.text((W / 2, 1705), STAGES[k][4], font=font("SemiBold", 42), fill=INK, anchor="mm")

def frame(args):
    i, plan = args
    t = i / FPS
    im = Image.new("RGB", (W, H)); d = ImageDraw.Draw(im)
    seg = next(p for p in plan if p[0] <= t < p[1]) if t < plan[-1][1] else plan[-1]
    kind, k = seg[2], seg[3]; el = t - seg[0]
    dark = kind == "stage" and k == 4 or kind == "outro"
    sky(d, 1.0 if dark else 0.0); ink = LIGHT if dark else INK
    if kind == "hook":
        ground_view(d, 12, 0, 0)
        for j, part in enumerate(["the Earth stopped", "spinning", "for one second?"]):
            d.text((W / 2, 330 + j * 130), part, font=font("ExtraBold", 96), fill=INK if j != 2 else BALL, anchor="mm")
    elif kind == "stage":
        if k == 0:
            ground_view(d, 12, 0, 0); speed_bars(d, el / 2.5)
        elif k == 1:
            ground_view(d, lerp_log(12, 620, smooth(el / 1.2)), smooth((el - 1.0) / 2.6), 1)
        elif k in (2, 3):
            rp = lerp_log(40000, 400, smooth(el / 1.0)) if k == 2 else 400
            globe(im, d, rp, k, el); d = ImageDraw.Draw(im)
        elif k == 4:
            sun_clock(d, (el - 0.4) / 2.5)
        else:
            leap_clock(d, el)
        lab, sub = STAGES[k][0], STAGES[k][1]
        d.text((W / 2, 235), lab, font=font("ExtraBold", 112 if len(lab) < 12 else 96), fill=ink, anchor="mm")
        d.text((W / 2, 335), sub, font=font("SemiBold", 46), fill=ink, anchor="mm")
        chips(d, k, dark)
        if el > 1.3: card(d, k)
    else:
        for j, part in enumerate(["The whole planet:", "1 second late", "Which what if next?"]):
            d.text((W / 2, 520 + j * 150), part, font=font("ExtraBold", 80 if j != 1 else 116), fill=BALL if j == 1 else LIGHT, anchor="mm")
    d.text((W / 2, 110), "WHAT IF…", font=font("ExtraBold", 54), fill=ink, anchor="mm")
    d.rectangle([0, 1800, W, H], fill=GROUND)
    d.text((W / 2, 1855), ASSUME, font=font("Medium", 28), fill=(20, 40, 20), anchor="mm")
    im.save(f"{D}/f/{i:05d}.jpg", quality=90)

def dur(p): return float(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", p]))

def srt(lines_at, path):
    def ts(x):
        ms = int(round(x * 1000)); return f"{ms // 3600000:02d}:{ms // 60000 % 60:02d}:{ms // 1000 % 60:02d},{ms % 1000:03d}"
    open(path, "w").write("\n".join(f"{i + 1}\n{ts(a)} --> {ts(b)}\n{txt}\n" for i, (a, b, txt) in enumerate(lines_at)))

if __name__ == "__main__":
    os.makedirs(f"{D}/f", exist_ok=True); [os.remove(f"{D}/f/{f}") for f in os.listdir(f"{D}/f")]
    lines = [("hook", HOOK)] + [(f"s{i}", st[2]) for i, st in enumerate(STAGES)] + [("outro", OUTRO)]
    t = 0.0; plan = []; voice = []; subs = []
    for key, text in lines:
        p = f"{D}/{key}.mp3"
        if not os.path.exists(p): say(text, VOICE[0], p, speed=VOICE[1])
        L = dur(p); start = t
        lead = 0.15 if key == "hook" else 0.5
        voice.append((p, t + lead))
        parts = [x for x in re.split(r"(?<=[.?:])\s+", text) if x]
        c0 = t + lead; n_ch = sum(len(x) for x in parts)
        for x in parts: subs.append((c0, c0 + L * len(x) / n_ch, x)); c0 += L * len(x) / n_ch
        t += L + lead + 0.35
        kind = "hook" if key == "hook" else "outro" if key == "outro" else "stage"
        plan.append((start, t, kind, int(key[1:]) if kind == "stage" else 0))
    total = t + 0.5
    if "--frames" in sys.argv: [frame((int(x * FPS), plan)) for x in map(float, sys.argv[sys.argv.index("--frames") + 1].split(","))]; print(plan); sys.exit()
    with Pool(4) as pool: list(pool.imap_unordered(frame, [(i, plan) for i in range(int(total * FPS))], chunksize=40))
    ins, flt = [], []
    for j, (p, at) in enumerate(voice):
        ins += ["-i", p]; flt.append(f"[{j}:a]adelay={int(at*1000)}|{int(at*1000)}[v{j}]")
    n = len(voice); ws = []
    SFX = "/home/user/ai-workflow/productions/blackbox/sfx/sfx_{}.mp3"
    EXTRA = {0: [("wind", 0.3, 0.25, 2.0)], 1: [("hit", 0.9, 0.45, 0.9), ("wind", 1.0, 0.35, 2.4)], 2: [("chime", 0.9, 0.2, 1.0)],
             3: [("wind", 0.2, 0.5, 3.0)], 4: [("drone", 0.3, 0.35, 3.0)], 5: [("chime", 2.1, 0.35, 1.2)]}
    for (s_, e, kind, k) in plan:
        if kind != "stage": continue
        for name, at, vol, ln in EXTRA[k] + [("chime", 1.3, 0.3, 1.4)]:
            ins += ["-i", SFX.format(name)]; at += s_
            flt.append(f"[{n + len(ws)}:a]atrim=0:{ln},afade=t=out:st={ln - 0.3}:d=0.3,volume={vol},adelay={int(at*1000)}|{int(at*1000)}[w{len(ws)}]"); ws.append(1)
    ins += ["-i", f"{D}/music.mp3"]; mi = n + len(ws)
    flt.append(f"[{mi}:a]aloop=loop=-1:size=2e9,atrim=0:{total:.2f},volume=0.12,afade=t=out:st={total-1.5:.2f}:d=1.5[m]")
    flt.append("".join(f"[v{j}]" for j in range(n)) + "".join(f"[w{j}]" for j in range(len(ws))) + f"[m]amix=inputs={n + len(ws) + 1}:normalize=0,atrim=0:{total:.2f},loudnorm=I=-14:TP=-1.5[a]")
    subprocess.run(["ffmpeg", "-y", "-v", "error", *ins, "-filter_complex", ";".join(flt), "-map", "[a]", f"{D}/audio.wav"], check=True)
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-framerate", str(FPS), "-i", f"{D}/f/%05d.jpg", "-i", f"{D}/audio.wav", "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "21", "-preset", "veryfast", "-c:a", "aac", "-b:a", "160k", "-shortest", f"{D}/whatif_spin.mp4"], check=True)
    srt(subs, f"{D}/whatif_spin.srt")
    print("total", round(total, 1))
