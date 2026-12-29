"""What If 11, remade in the new picture (kit2.py, 29 Dec 2026): "What if you stood at the bottom of the Mariana Trench?"
The numbers are the old episode's own: they are imported from physics_trench.py and ep11's formulas, nothing is typed twice.
One change in the words: the old line put Everest "upside down" and then spoke of water "above its peak"; the peak then points
down and the water is under it. Here the mountain simply stands on the floor, so the sentence and the picture are both true.

Run (skia + Kokoro, see the notes in kit2.py):
  python ep11_trench_v2.py say                     voice lines -> D/v
  python ep11_trench_v2.py stills 0.5,1.2,...      single frames -> D/st
  python ep11_trench_v2.py render out.mp4          the whole Short (one process, straight into ffmpeg, no frames on disk)
"""
import math, os, re, subprocess, sys
import numpy as np
from kit2 import *
from physics_trench import DEPTH, EVEREST, TRIESTE, FISH_FILMED, AMPHIPOD, pressure1, kg_per_cm2, P_ATM
D = os.environ.get("WN", "/tmp/claude-0/wn"); VOICE = ("am_michael", 1.15)
P_ABS = pressure1()[0] + P_ATM; KG = kg_per_cm2(P_ABS); ELEPHANTS = round(KG * 80 / 6000); T_MIN = TRIESTE[1] / 60
N = dict(depth=f"{DEPTH:,.0f} m", time=f"{int(T_MIN // 60)} h {int(T_MIN % 60)} min", sink=f"{TRIESTE[0] / TRIESTE[1] * 3.6:.1f} km/h", bar=f"{P_ABS:,.0f} bar",
         atm=f"{P_ABS / P_ATM:,.0f}×", kg=f"{KG:,.0f} kg", fish=f"{FISH_FILMED:,.0f} m", amph=f"{AMPHIPOD:,.0f} m")
LINES = [("hook", "What if you stood at the bottom of the Mariana Trench?", 0),
         ("s0", "Ten thousand, nine hundred and thirty-five metres down. Put Mount Everest down there, and there'd still be two kilometres of water above its peak.", 0),
         ("s1", "Just getting there takes hours. In 1960, the Trieste sank for four hours and forty-seven minutes. Slower than walking.", 0),
         ("s2", "Sunlight gives up after about one kilometre. The other ten kilometres are pitch black.", 0),
         ("s3", "At the bottom the water is two and a half degrees. Colder than your fridge.", 0),
         ("s4a", "And the pressure: eleven hundred times the air up here. That's the weight of all the water above you.", 0),
         ("s4b", "On your little fingernail, the weight of a small car.", 0), ("s4c", "On your hand, fifteen elephants.", .75),
         ("s5a", "And yet, it's alive. Snailfish swim down to eight point three kilometres.", 0),
         ("s5b", "And right at the bottom, under all that weight, shrimp-like amphipods crawl over the mud.", 0),
         ("outro", "Crushing, freezing, pitch black. And alive. Which what if next? Subscribe for tomorrow's what if.", .15)]
LEAD, GAP = .10, .20
def dur(p): return float(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", p]))
def plan():
    t = 0; at = {}
    for k, _, hold in LINES:
        L = dur(f"{D}/v/{k}.wav"); at[k] = (t, t + LEAD, L); t += LEAD + L + GAP + hold
    return at, round(t * FPS) / FPS

# ---------------------------------------------------------------- things made once
A = {}
def assets():
    if A: return
    A["mud"] = mud_tex(); A["L"] = cliff_tex(seed=5); A["R"] = cliff_tex(seed=11, side=-1); A["flat"] = cliff_tex(seed=8, rough=.10, edge=.2)
    p = f"{D}/everest.png"
    if not os.path.exists(p): mountain_tex(seed=21).save(p)
    A["ev"] = skia.Image.open(p).withDefaultMipmaps(); A["el"] = picture(230, 175, elephant)
    A["snow"], A["snow2"] = Motes(), Motes(120, vy=-10, seed=9)
def sky(c, top, bot, y1=H): c.drawPaint(shade(lin((0, 0), (0, y1), [rgb(top), rgb(bot)])))
def depth_light(z):
    """Colour of open water at depth z in metres: sunlight fades with the old episode's own curve (e-fold 450 m)."""
    a = math.exp(-z / 450.0); return tuple(lerp(lo, hi, a) for lo, hi in zip((5, 14, 40), (34, 150, 196)))

def abyss(c, cam, t, amb=(92, 134, 198), pools=(), far=(26, 82, 142), walls=True, near=True, puff=(), scroll=0, front=True):
    """The trench floor: rock on both sides, mud under the boots, black water above."""
    sky(c, (3, 9, 30), far, cam.hor + 60)
    if walls: wall(c, cam, A["L"], -330, 2300, 1900, shift=scroll); wall(c, cam, A["R"], 380, 2900, 2200, -1, shift=300 + scroll)
    c.drawRect(skia.Rect.MakeLTRB(-60, cam.hor - 260, W + 60, cam.hor + 120), shade(lin((0, cam.hor - 260), (0, cam.hor + 60), [rgb(far, 0), rgb(far, 190)])))
    floor(c, cam, A["mud"])
    if near and walls: wall(c, cam, A["L"], -250, 380, 800, shift=500 + scroll); wall(c, cam, A["R"], 330, 700, 900, -1, shift=100 + scroll)
    amb = tuple(v * 1.18 for v in amb); L = Light(amb, (0, H * .9, tuple(v * .6 for v in amb)))
    for q in pools: L.pool(*q)
    L.apply(c)
    for q in puff: q.draw(c, cam, t)
    if front: A["snow"].draw(c, cam, t)
ABYSS = (.80, .86, 1.0)                    # what the deep blue does to the suit

# the trench cut open: depths to scale, widths not (as in the old episode)
SY, SC = 330.0, 0.107
PEAK = (59, 896.0)                        # in the mountain image: rows above the peak, rows from peak to foot
def Y(z): return SY + z * SC
EDGE = [(-80, 3000), (0, 5000), (66, 6500), (112, 8600), (150, 10100), (232, DEPTH), (850, DEPTH), (926, 10200), (962, 8400), (1010, 6700), (1080, 5300), (1160, 3200)]
def section(c, t, boat=True):
    c.drawRect(skia.Rect.MakeLTRB(-200, -400, W + 200, SY), shade(lin((0, -100), (0, SY), [rgb((78, 160, 236)), rgb((214, 240, 252))])))
    zs = [0, 150, 400, 800, 1500, 3000, 11000]; c.drawRect(skia.Rect.MakeLTRB(-200, SY, W + 200, H + 200), shade(lin((0, SY), (0, Y(11000)), [rgb(depth_light(z)) for z in zs], [z / 11000 for z in zs])))
    c.save(); c.clipRect(skia.Rect.MakeLTRB(-200, SY, W + 200, H + 200)); rays(c, t, 540, SY - 30, 330, 11, .5); c.restore()
def section_rock(c, t):
    p = poly([(x, Y(z)) for x, z in EDGE] + [(1200, H + 300), (-120, H + 300)]); c.save(); c.clipPath(p, True)
    c.drawPaint(skia.Paint(Shader=A["mud"].makeShader(TILE, TILE, MIP, skia.Matrix.Scale(.62, .62)))); c.drawPaint(skia.Paint(Color=rgb((92, 104, 142)), BlendMode=skia.BlendMode.kMultiply))
    c.restore(); c.drawPath(curve([(x, Y(z)) for x, z in EDGE]), pen(9, (150, 170, 206), 150, MaskFilter=blur(3)))
def sea_line(c, t, amp=5, x0=-200, x1=W + 200, y=SY, a=235):
    pts = [(x, y + amp * math.sin(x * .013 + t * 2.4) + amp * .5 * math.sin(x * .031 - t * 3.1)) for x in range(x0, x1 + 1, 20)]; c.drawPath(curve(pts), pen(5, (232, 252, 255), a))
def boat(c, x, y, t, k=1.0):
    c.save(); c.translate(x, y + 3 * math.sin(t * 2.2)); c.rotate(3 * math.sin(t * 1.7)); c.scale(k, k); solid(c, poly([(-46, -14), (46, -14), (34, 12), (-34, 12)]), CORAL); solid(c, rrect(-20, -40, 12, -14, 5), CREAM); c.drawRect(skia.Rect.MakeLTRB(-13, -34, 5, -24), fill((70, 130, 180))); c.drawPath(curve([(22, -14), (22, -52)]), pen(3, CREAM)); c.restore()

def trieste(c, t, light=True):
    """The bathyscaphe Trieste: a float of petrol with a small steel ball for two people under it. About 560 wide, middle at (0, 0)."""
    for x in (-150, 130): solid(c, poly([(x, 40), (x + 40, 40), (x + 32, 98), (x + 8, 98)]), (214, 166, 50))
    solid(c, rrect(-44, -122, 40, -40, 12), CREAM); solid(c, rrect(-58, -128, 54, -112, 6), NAVY)
    b = skia.Path(); b.moveTo(-280, -4); b.cubicTo(-270, -74, -190, -82, -120, -82); b.lineTo(140, -82); b.cubicTo(230, -82, 278, -50, 284, -4); b.cubicTo(278, 46, 220, 62, 140, 62); b.lineTo(-140, 62); b.cubicTo(-220, 62, -272, 50, -280, -4); b.close(); solid(c, b, SUNNY, light=(-.15, -1), hi=.45)
    c.save(); c.clipPath(b, True); c.drawRect(skia.Rect.MakeLTRB(-300, 14, 300, 26), fill(CREAM, 230))
    for x in range(-240, 260, 60): c.drawPath(curve([(x, -90), (x + 5, 0), (x, 70)]), pen(2.4, dark(SUNNY, .35), 130))
    c.restore(); p, _ = glyphs("TRIESTE", 46, "Black", .06); c.save(); c.translate(0, -16); c.drawPath(p, fill(NAVY)); c.restore()
    solid(c, poly([(-262, -40), (-318, -84), (-322, 66), (-262, 30)]), dark(SUNNY, .18)); solid(c, rrect(-34, 56, 34, 80, 6), NAVY)
    ball(c, 0, 118, 54, (206, 214, 226)); c.drawCircle(18, 120, 20, fill(NAVY)); c.drawCircle(18, 120, 14, fill((255, 236, 170)))
    if light: glow(c, 18, 120, 90, (255, 226, 150), .9)

# ---------------------------------------------------------------- the shots. t = seconds in the shot, T = its length
_p = {}
def pose(name, ks, T, start=None):
    if name not in _p: _p[name] = Pose(ks, T + .5, start)
    return _p[name]

def title(c, t, k=1.0):
    solid_text(c, "What if", 540, 300, 150, CREAM, fit=900); solid_text(c, "you stood at the", 540, 415, 92, CREAM, fit=900, depth=.09)
    solid_text(c, "BOTTOM", 540, 588, 190, CORAL, fit=900)
def hook_a(c, t, T):
    cam = Cam(y=250, z=-760 - 60 * ease(t / T), hor=1010, x=0, roll=-1.5 + 1.5 * t / T)
    p = pose("hook", [(0, dict(ly=-.4, brow=.8, open=.35, head=-3)), (.35, dict(Rx=112, Ry=-262, eR=1, head=6, ly=-1, lx=.4, open=.55)), (1.0, dict(head=-5, lx=-.5))], T, dict(brow=.8, open=.35, Rx=112, Ry=-240, eR=1, ly=-.6))
    cam.begin(c); k0 = cam.at(0, 0, 0); abyss(c, cam, t + 3, pools=[(540, k0[1] - 60, 900, (255, 232, 196), 1.0, .62), (760, 330, 700, (150, 200, 255), .45)])
    o = stand(c, cam, 0, 0, 0, p(t), t, amb=ABYSS); lx, ly = o["lamp"]; beam(c, lx, ly, -72 + 14 * math.sin(t * 1.5), 1150, 13, a=.6)
    title(c, t); small(c, "of the Mariana Trench?", 540, 676, 66, w="ExtraBold", fit=880); c.restore()
def hook_b(c, t, T):
    u = ease(t / T) ** .9; cam = Cam(y=lerp(330, 1500, u), z=lerp(-1500, -5200, u), hor=lerp(1080, 900, u), roll=lerp(1.5, -1, u))
    cam.begin(c); f = cam.at(0, 0, 0); abyss(c, cam, t + 5, amb=(66, 104, 164), far=(18, 58, 112), pools=[(f[0], f[1] - 100 * f[2], lerp(800, 520, u), (255, 232, 196), 1.0, .6), (540, -100, 1100, (90, 170, 230), .5)], near=False)
    p = pose("hookb", [(0, dict(Ly=-262, Lx=-112, eL=-1, ly=-1, open=.5))], T, dict(Rx=112, Ry=-262, eR=1)); o = stand(c, cam, 0, 0, 0, p(t), t, amb=ABYSS); beam(c, *o["lamp"], -84, 1400, 9, a=.6)
    a = ease((t - .25) / .35); solid_text(c, N["depth"], 540, 380, 200, CORAL, fit=880, alpha=a, sy=.8 + .2 * spring(t - .25)); small(c, "below the waves", 540, 465, 60, a=a); c.restore()

def dive(c, t, T):
    land = 3.18; u = clamp(t / land); prog = u ** 1.7 if u < .5 else None
    e = clamp(t / land); prog = e * e * (3 - 2 * e) * .55 + e * .45; z = DEPTH * prog; h = 8200 * (1 - prog); v = (8200 * (1 - prog) - 8200 * (1 - min(1, prog + .01)))
    after = t - land; y = max(0, h) if after < 0 else 0; cam = Cam(x=0, y=y + 215, z=-1000, hor=1010, shake=shake(after, 26), roll=3 * math.sin(t * 1.6) * (1 - prog))
    a = math.exp(-z / 1300); wcol = tuple(max(p, q) for p, q in zip(depth_light(z * .45), (9, 32, 74))); cam.begin(c); sky(c, tuple(min(255, v * 1.35) for v in depth_light(max(0, z - 300) * .6)), tuple(v * .75 for v in wcol))
    if z < 2600: rays(c, t, 540, -200 - z * .25, 1700, 9, .6 * math.exp(-z / 900))
    for j in range(4):                                                      # shutter: the rock smears while we fall fast
        c.saveLayerAlpha(None, int(255 / (j + 1))); d = j * (22 if after < 0 else 0); wall(c, cam, A["L"], -230, 1100, 1300, shift=d); wall(c, cam, A["R"], 260, 1500, 1500, -1, shift=300 + d); c.restore()
    if y < 1500: floor(c, cam, A["mud"])
    k = cam.at(0, y, 0); amb = tuple(lerp(lo, hi, a) for lo, hi in zip((112, 150, 214), (255, 255, 255)))
    Light(amb).pool(k[0], k[1] - 250, 900, (255, 232, 200), .9 * (1 - a)).apply(c)
    PUFF = A.setdefault("pf", Puff(land, 0, n=30, power=1.5)); PUFF.draw(c, cam, t, .42)
    if after < 0:
        for i in range(26):                                                 # water rushing past
            r = random.Random(i * 7); x = r.uniform(0, W); yy = (r.uniform(0, 2300) - t * r.uniform(2100, 3300)) % 2300 - 200; ln = r.uniform(60, 240); c.drawPath(curve([(x, yy), (x, yy + ln)]), pen(r.uniform(2, 5), (220, 245, 255), 95 * clamp(t * 3)))
    A["snow"].draw(c, cam, t)
    p = pose("dive", [(0, {}), (land - .35, dict(Lx=-120, Ly=-150, Rx=120, Ry=-150)), (land, dict(sq=.42, bob=52, Lx=-122, Ly=-60, Rx=122, Ry=-60, lid=.9, lean=0, open=.5)), (land + .22, dict(sq=0, bob=0, lid=0, brow=.6, lx=0, ly=0))], T, dict(Lx=-96, Ly=-240, Rx=98, Ry=-245, eL=-1, eR=1, fLx=-66, fRx=60, fLy=-20, fRy=6, open=.8, brow=1, ly=.8))
    wob = (1 - prog) * 7 * math.sin(t * 5)
    Bub = A.setdefault("bd", Bubbles(0, 2.6, lambda b: (0, 8200 * (1 - ((lambda e: e * e * (3 - 2 * e) * .55 + e * .45)(clamp(b / land)))) + 330), 46, up=200))
    if after < .4: Bub.draw(c, cam, t)
    yy = lambda b: b
    solid_text(c, f"{z:,.0f} m", 540 + 6 * math.sin(t * 3), 440 + 10 * shake(after, 1)[1], 205, CORAL if after >= 0 else CREAM, fit=900, sy=1 + .14 * jolt(after)); small(c, "straight down", 540, 528, 62)
    o = stand(c, cam, 0, y, 0, p(t), t, rot=wob, amb=tuple(lerp(x, 1, a) for x in ABYSS)); beam(c, *o["lamp"], 78 if after < 0 else -80, 900, 14, a=.55 * (1 - a)) if after < 0 else None
    if t < .22: c.drawPaint(fill((235, 252, 255), 255 * (1 - t / .22)))
    c.restore()

def everest_a(c, t, T):
    hit = .62; e = clamp(t / hit) ** 2; s = shake(t - hit, 30); zoom = lerp(1.06, 1.0, ease(t / T)); c.save(); c.translate(540 + s[0], 960 + s[1]); c.scale(zoom, zoom); c.translate(-540, -960)
    section(c, t); im = A["ev"]; k = EVEREST * SC / PEAK[1]; w, h = im.width() * k * .86, im.height() * k; top = Y(DEPTH - EVEREST) - PEAK[0] * k + (1 - e) * -1500 + 7 * jolt(t - hit)
    c.save(); r = skia.Rect.MakeXYWH(541 - w / 2, top, w, h); f = skia.ColorFilters.Matrix([.80, 0, 0, 0, 0, 0, .92, 0, 0, .01, 0, 0, 1.08, 0, .05, 0, 0, 0, 1, 0]); c.drawImageRect(im, r, MIP, skia.Paint(ColorFilter=f))
    c.saveLayer(); c.drawImageRect(im, r, MIP); c.drawRect(skia.Rect.MakeXYWH(-200, SY, 1600, 1600), shade(lin((0, Y(1500)), (0, Y(DEPTH)), [rgb((6, 18, 54), 0), rgb((6, 18, 54), 205)]), BlendMode=skia.BlendMode.kSrcATop)); c.restore(); c.restore(); section_rock(c, t); sea_line(c, t, 5 + 30 * max(0, jolt(t - .30, 1.6, .16)))
    if t > .28:                                                             # the splash where it went in
        for i in range(34):
            r_ = random.Random(i); u = t - .28; vx, vy = r_.uniform(-360, 360), r_.uniform(-900, -350); x, y = 540 + (r_.choice((-1, 1)) * r_.uniform(20, 180)) + vx * u, SY + vy * u + 1300 * u * u
            if y < SY + 4: c.drawCircle(x, y, r_.uniform(4, 13), fill((236, 252, 255), 220))
    for i in range(26):                                                     # mud thrown up at the foot
        u = t - hit
        if u > 0: r_ = random.Random(i + 50); g = 1 - math.exp(-2.4 * u); x = 540 + r_.choice((-1, 1)) * (200 + 260 * r_.random() * g); y = Y(DEPTH) - r_.uniform(0, 130) * g; rr = r_.uniform(30, 80) * (.4 + g); al = 150 * math.exp(-.7 * u); c.drawCircle(x, y, rr, shade(rad((x, y), rr, [rgb((190, 196, 206), al), rgb((190, 196, 206), 0)])))
    boat(c, 850, SY - 6, t, 1.15); ruler(c, 1.0)
    a = ease((t - hit) / .2); solid_text(c, "Everest", 540, 1180, 150, CREAM, alpha=a, sx=1 + .2 * (1 - spring(t - hit)), sy=1 + .2 * (1 - spring(t - hit))); small(c, f"{EVEREST:,.0f} m high", 540, 1262, 62, a=a, w="ExtraBold"); c.restore()
def ruler(c, a=1.0):
    for km in range(0, 11, 2):
        y = Y(km * 1000); c.drawPath(curve([(0, y), (28, y)]), pen(5, (255, 255, 255), 190 * a))
        if km: small(c, f"{km} km", 82, y + 11, 32, a=.9 * a)
def everest_b(c, t, T):
    z = lerp(1.9, 2.45, ease(t / T)); fx, fy = 540, lerp(500, 446, ease(t / T)); c.save(); c.translate(540, 800); c.scale(z, z); c.translate(-fx, -fy)
    section(c, t); im = A["ev"]; k = EVEREST * SC / PEAK[1]; w, h = im.width() * k * .86, im.height() * k; peak = Y(DEPTH - EVEREST); c.drawImageRect(im, skia.Rect.MakeXYWH(541 - w / 2, peak - PEAK[0] * k, w, h), MIP, skia.Paint(ColorFilter=skia.ColorFilters.Matrix([.86, 0, 0, 0, 0, 0, .98, 0, 0, .01, 0, 0, 1.1, 0, .05, 0, 0, 0, 1, 0])))
    section_rock(c, t); sea_line(c, t); boat(c, 590, SY - 5, t, .8)
    p = pose("peak", [(.2, dict(Rx=104, Ry=-250, eR=1, open=.5, ly=-1)), (.6, dict(Rx=60)), (.85, dict(Rx=112)), (1.1, dict(Rx=60)), (1.35, dict(Rx=112)), (1.6, dict(Rx=60)), (1.85, dict(Rx=112)), (2.1, dict(Rx=60)), (2.4, dict(Rx=112))], T); c.save(); c.translate(541, peak + 5); c.scale(.21, .21); explorer(c, p(t), t, amb=(.9, .97, 1)); c.restore()
    g = outq((t - .15) / .5); y0 = SY + 7; y1 = lerp(y0, peak, g); x = 640
    if g > 0:
        for yy in (y0, y1): c.drawPath(curve([(x - 14, yy), (x + 14, yy)]), pen(4.5, SUNNY))
        c.drawPath(curve([(x, y0), (x, y1)]), pen(4.5, SUNNY))
    c.restore(); a = ease((t - .3) / .25); n = 2 * outq((t - .25) / .6)
    solid_text(c, "2 km", 262, 800, 178, SUNNY, alpha=a, sy=.85 + .15 * spring(t - .3)); small(c, "of water", 262, 890, 72, a=a, w="ExtraBold"); small(c, "above the peak", 262, 958, 50, a=a)

def sink_a(c, t, T):
    e = t / T; cam = Cam(z=-1500); y = lerp(590, 890, ease(e * .9 + .05)); surf = 335 - 275 * ease(e * 1.1)
    sky(c, (44, 168, 208), (6, 40, 92)); c.save(); c.translate(540, 960); c.rotate(-1.5 + 2.5 * e); c.scale(1.05, 1.05); c.translate(-540, -960)
    c.drawRect(skia.Rect.MakeLTRB(-80, -200, W + 80, surf), shade(lin((0, surf - 500), (0, surf), [rgb((92, 176, 240)), rgb((230, 246, 252))]))); rays(c, t, 540, surf - 20, 1500, 10, .62); sea_line(c, t, 11, y=surf)
    fishes(c, t, 760 - 180 * e, 1290 - 260 * e); A["bs"] = A.get("bs") or Bubbles(-1, 3.4, (0, 0), 40, spread=240, up=330, seed=8); Bc = Cam(x=0, y=0, z=-1400, hor=y - 90); A["bs"].draw(c, Bc, t)
    c.save(); c.translate(540, y); c.rotate(3 * math.sin(t * 1.3)); c.scale(1.42, 1.42); trieste(c, t); c.restore()
    m = 0.0; solid_text(c, "1960", 540, 1400 - 20 * e, 200, CREAM, alpha=ease((t - 1.35) / .25), sy=.8 + .2 * spring(t - 1.35)); clock(c, T_MIN * .02 * t, 540, 375, ease((t - 1.0) / .3)); c.restore()
def clock(c, mins, x, y, a=1.0, size=168, col=SUNNY):
    solid_text(c, f"{int(mins // 60)} h {int(mins % 60):02d} min", x, y, size, col, fit=900, alpha=a)
def fishes(c, t, x, y, n=16):
    for i in range(n):
        r = random.Random(i + 3); fx, fy = x + r.gauss(0, 150) + 12 * math.sin(t * 3 + i), y + r.gauss(0, 62); s = r.uniform(.7, 1.2); c.save(); c.translate(fx, fy); c.scale(s, s)
        c.drawPath(curve([(22, 0), (4, -9), (-16, 0), (4, 9)], True), fill((16, 62, 104), 215)); w = 7 * math.sin(t * 14 + i); c.drawPath(poly([(-14, 0), (-28, -9 + w), (-28, 9 + w)]), fill((16, 62, 104), 215)); c.restore()
def sink_b(c, t, T):
    """Two hours in, still sinking: the window of the crew ball, with a bored passenger."""
    end = 6.54 - 3.25; u = clamp(t / end); mins = lerp(18, T_MIN, u ** 1.25); z = DEPTH * mins / T_MIN; wc = depth_light(z * .5); sky(c, tuple(v * 1.3 for v in wc), tuple(v * .7 for v in wc)); zoom = lerp(1.0, 1.12, ease(t / T))
    c.save(); c.translate(540, 1010); c.scale(zoom, zoom); c.rotate(1.6 * math.sin(t * 1.2)); c.translate(-540, -1010); st = Cam(y=-t * 420, z=-900, hor=960); A["snow2"].draw(c, st, t, a=.8, z0=-300)
    ball(c, 540, 1010, 560, (176, 188, 208), (-.35, -.5), hi=.5, lo=.62); c.drawCircle(540, 1010, 560, shade(rad((540, 1010), 560, [rgb((4, 14, 44), 0), rgb((4, 14, 44), 30), rgb((4, 14, 44), 190 * u)], [0, .6, 1])))
    for i in range(20): a = i / 20 * 6.283; ball(c, 540 + 412 * math.cos(a), 1010 + 412 * math.sin(a), 17, (150, 160, 182))
    c.drawCircle(540, 1010, 362, shade(rad((440, 820), 700, [rgb((236, 240, 248)), rgb((120, 132, 160)), rgb((66, 76, 108))]))); inner = oval(540, 1010, 314); c.save(); c.clipPath(inner, True); c.drawPaint(shade(rad((540, 900), 520, [rgb((255, 220, 146)), rgb((214, 134, 74)), rgb((96, 52, 58))])))
    for x in (250, 700): solid(c, rrect(x, 720, x + 120, 1000, 14), (120, 92, 92)); [c.drawCircle(x + 34 + 48 * (j % 2), 770 + 60 * (j // 2), 13, fill(((98, 226, 170), CORAL, SUNNY)[(j + int(t * 3)) % 3])) for j in range(6)]
    p = pose("bored", [(0, dict(lid=.35, mouth=-.2, Rx=70, Ry=-196)), (.7, dict(lid=.55, head=7, lx=-1)), (1.5, dict(lid=.75, head=-8, lx=0, open=.0)), (2.1, dict(open=1, lid=1, brow=1, head=-3)), (2.8, dict(open=0, lid=.6, brow=0, head=9))], T, dict(lid=.2)); c.save(); c.translate(540, 1560 + 6 * math.sin(t * 2)); c.scale(1.72, 1.72); explorer(c, p(t), t, rim=(255, 220, 150)); c.restore(); c.restore()
    c.drawCircle(540, 1010, 314, pen(14, (60, 68, 100))); c.drawPath(curve([(330, 900), (372, 818), (440, 764)]), pen(20, (255, 255, 255), 120, MaskFilter=blur(4))); glow(c, 540, 1010, 560, (255, 206, 120), .25); c.restore()
    k = jolt(t - end); clock(c, mins, 540, 380 - 12 * k, size=176 * (1 + .06 * k), col=CORAL if u >= 1 else SUNNY); small(c, "to sink to the bottom", 540, 470, 62)
def walk(c, t, T):
    """A person strolling straight down the cliff overtakes the sinking Trieste: 5 km/h against 2.3."""
    v1 = 560.0; v2 = v1 * (TRIESTE[0] / TRIESTE[1] * 3.6) / 5.0; d = v1 * t; sky(c, (10, 62, 118), (4, 18, 56)); cam = Cam(z=-1400, y=-d, hor=960); rays(c, t, 640, -300, 1700, 7, .22)
    wall(c, cam, A["R"], 380, 1500, 1300, -1); Light((168, 196, 236)).apply(c); wall(c, cam, A["flat"], -137, 0, 760); Light((150, 178, 224)).pool(330, 1000, 760, (255, 236, 206), 1).apply(c); A["snow2"].draw(c, cam, t)
    ty = 1030 + (v2 - v1) * t + 140; c.save(); c.translate(822, ty); c.rotate(2 * math.sin(t * 2)); c.scale(.62, .62); trieste(c, t); c.restore(); beam(c, 833, ty + 74, 88, 600, 12, a=.4)
    ph = t * 2 * math.pi * 1.45; st = 62; f = lambda q: (st * math.cos(q), -30 * max(0, math.sin(q))); a, b = f(ph), f(ph + math.pi); p = {**REST, "fLx": a[0], "fLy": a[1], "fRx": b[0], "fRy": b[1], "turn": .9, "bob": -5 * abs(math.sin(ph)), "Lx": 70 * math.cos(ph + math.pi), "Ly": -52, "Rx": 70 * math.cos(ph), "Ry": -52, "eL": 1, "eR": 1, "kL": -1, "kR": -1, "lean": 5, "mouth": .9, "lx": .6}
    c.save(); c.translate(244, 1010); c.rotate(90); c.scale(.98, .98); o = explorer(c, p, t, amb=(.92, .96, 1)); c.restore(); beam(c, *o["lamp"], 82, 800, 14, a=.5)
    al = ease(t / .2); small(c, "walking", 520, 470, 62, a=al, w="ExtraBold"); solid_text(c, "5 km/h", 520, 400, 170, CORAL, alpha=al, sy=.85 + .15 * spring(t)); a2 = ease((t - .2) / .2)
    small(c, "sinking", 822, ty - 100, 50, a=a2, w="ExtraBold"); solid_text(c, N["sink"], 822, ty - 160, 92, SUNNY, alpha=a2)

def sun_end(c, t, T):
    e = clamp(t / (T * .66)); z = lerp(150, 1060, e ** .8); a = math.exp(-max(0, z - 200) / 420) * clamp((1075 - z) / 160); top = tuple(lerp(lo, hi, a) for lo, hi in zip((8, 26, 66), (120, 222, 240))); bot = tuple(lerp(lo, hi, a) for lo, hi in zip((3, 9, 30), (18, 112, 176)))
    cam = Cam(y=-z * 2.4 + 200, z=-1000, hor=1000, roll=2 * math.sin(t)); cam.begin(c); sky(c, top, bot); rays(c, t, 540, -160 - 160 * e, 1900, 10, .85 * a + .03, wide=.8)
    wall(c, cam, A["L"], -560, 1300, 1300); wall(c, cam, A["R"], 560, 1700, 1500, -1); Light(tuple(lerp(lo, hi, a) for lo, hi in zip((40, 66, 112), (255, 255, 255)))).apply(c); A["snow"].draw(c, cam, t)
    y1 = 1000 + (1000 - z) * 2.4 * 1.4                                     # the line where the last light ends rises to meet us
    c.drawRect(skia.Rect.MakeLTRB(-80, y1, W + 80, y1 + 2600), shade(lin((0, y1), (0, y1 + 500), [rgb((2, 5, 20), 60), rgb((2, 5, 20), 235)]))); c.drawPath(curve([(-40, y1), (W + 40, y1)]), pen(7, SUNNY, 230)); glow(c, 540, y1, 420, SUNNY, .20)
    p = pose("drift", [(.0, dict(Lx=-130, Ly=-170, Rx=130, Ry=-180, ly=-1, brow=.5)), (1.0, dict(Lx=-118, Ly=-215, Rx=124, Ry=-130)), (1.7, dict(bad=.8, open=.4, mouth=-.4, ly=1, Lx=-125, Ly=-150, Rx=120, Ry=-190))], T, dict(fLy=-14, fRy=8)); q = p(t); q["fLx"] = -52 + 14 * math.sin(t * 3); q["fRx"] = 52 + 14 * math.sin(t * 3 + 2); c.save(); c.translate(540, 1230); c.scale(1.35, 1.35); c.rotate(5 * math.sin(t * 1.4)); explorer(c, q, t, amb=tuple(lerp(x, 1, a) for x in (.55, .66, .9)), rim_a=.3 + .6 * a, rim=(190, 240, 255)); c.restore()
    solid_text(c, f"{min(z, 1000):,.0f} m" if z < 995 else "1,000 m", 540, 400, 215, SUNNY, fit=900); small(c, "the last sunlight", 540, 492, 68, w="ExtraBold", a=ease((t - .9) / .3)); c.restore()
def black(c, t, T):
    on = .22; cam = Cam(y=250, z=-900, hor=1060, x=40 * math.sin(t * .6)); cam.begin(c); sky(c, (2, 4, 16), (4, 12, 36)); wall(c, cam, A["L"], -520, 1300, 1300, shift=t * 160); wall(c, cam, A["R"], 540, 1700, 1500, -1, shift=t * 160)
    solid_text(c, "10 km", 540, 560, 290, CREAM, fit=880); solid_text(c, "PITCH BLACK", 540, 712, 118, CREAM, fit=880)
    s = keys(t, (on, -128), (.95, -62), (1.5, -92)); wide = ease((t - 1.2) / .5); L = Light((12, 20, 44) if t > on else (5, 8, 20)); lx, ly = 560, 1010
    if t > on:
        for r, rr in ((420, 330), (640, 430)): L.pool(lx + r * math.cos(math.radians(s)), ly + r * math.sin(math.radians(s)), rr * (1 + .9 * wide), (255, 242, 214), 1)
        L.pool(560, 1230, 420, (255, 230, 190), .7)
    L.apply(c); A["snow"].draw(c, cam, t, a=.25 if t < on else .6)
    p = pose("lamp", [(0, dict(lamp=0, bad=1, mouth=-.7, Rx=100, Ry=-250, eR=1, eye=1.12)), (on, dict(lamp=1, head=-14)), (.95, dict(head=12, lx=1, ly=-1)), (1.5, dict(head=0, lx=0, open=.45, Rx=110, Ry=-130))], T, dict(lamp=0, bad=1, Rx=60, Ry=-220, eR=1)); q = p(t); q["fLx"] = -50 + 10 * math.sin(t * 3); q["fRx"] = 50 + 10 * math.sin(t * 3 + 2)
    c.save(); c.translate(560, 1500 + 8 * math.sin(t * 2)); c.scale(1.2, 1.2); o = explorer(c, q, t, amb=(.26, .32, .5) if t < on else (.62, .66, .82), rim_a=.12 if t < on else .4); c.restore()
    if t > on: beam(c, *o["lamp"], s, 1150, 17 + 16 * wide, a=.62 * (1 if (t - on) > .16 else (int(t * 60) % 2)))
    c.restore()

def cold(c, t, T):
    cam = Cam(x=lerp(-30, 30, t / T), y=250, z=-820 + 60 * t / T, hor=1040, roll=-1); cam.begin(c); f = cam.at(0, 0, 0); abyss(c, cam, t + 9, amb=(84, 132, 196), far=(24, 82, 140), pools=[(540, f[1] - 80, 800, (226, 240, 255), 1, .6), (540, 520, 620, (150, 214, 255), .55)])
    for i in range(9): x = 150 + i * 96 + 20 * math.sin(i * 5); l = (40 + 44 * abs(math.sin(i * 2.7))) * outq((t - .2) / .9); c.drawPath(poly([(x - 11, 588), (x + 11, 588), (x, 588 + l)]), shade(lin((0, 588), (0, 588 + l + 1), [rgb((236, 252, 255), 235), rgb((140, 214, 255), 170)])))
    k = spring(t - .05, 2.4, .4); solid_text(c, "2.5 °C", 540, 590, 280, (172, 232, 255), fit=900, sy=.7 + .3 * k)
    j = 5 * math.sin(t * 46); p = pose("cold", [(0, dict(bad=1, mouth=-.6, Lx=26, Ly=-86, Rx=-22, Ry=-72, eL=-1, eR=1)), (.9, dict(lid=.5)), (1.5, dict(lid=0, lx=1))], T, dict(bad=1, Lx=26, Ly=-86, Rx=-22, Ry=-72, eL=-1, eR=1)); q = p(t, lean=j * .5, head=-j * .7); o = stand(c, cam, 0 + j * .5, 0, 0, q, t, amb=(.74, .88, 1.05), rim=(190, 240, 255), rim_a=.9); breath(c, o, t); c.restore()
def breath(c, o, t):
    x, y = o["face"]; u = (t * 1.1) % 1; c.drawCircle(x + 34, y + 44, 30 + 34 * u, skia.Paint(AntiAlias=True, Color=rgb((240, 252, 255), 110 * (1 - u)), MaskFilter=blur(14)))
def fridge(c, t, op):
    """A house fridge, 230 wide and 430 high, foot at (0, 0); op 0..1 opens the door to the right."""
    solid(c, rrect(-118, -436, 118, 0, 26), (232, 238, 246), hi=.4, lo=.3); 
    if op > .02:
        c.drawPath(rrect(-100, -420, 100, -18, 16), shade(rad((0, -330), 420, [rgb((255, 252, 226)), rgb((255, 226, 160)), rgb((226, 170, 110))])))
        for y in (-300, -190, -90): c.drawRect(skia.Rect.MakeLTRB(-98, y, 98, y + 7), fill((255, 255, 255), 230))
        solid(c, rrect(-78, -372, -40, -300, 7), (250, 252, 255)); c.drawRect(skia.Rect.MakeLTRB(-78, -346, -40, -326), fill((70, 150, 230))); ball(c, 8, -322, 21, (232, 72, 62)); ball(c, 50, -322, 21, (124, 200, 84)); solid(c, rrect(-70, -246, 4, -190, 8), (255, 206, 92)); solid(c, rrect(28, -262, 74, -190, 10), (240, 120, 92)); solid(c, rrect(-60, -132, 52, -90, 12), (110, 196, 130))
    w = 236 * math.cos(op * 1.9) if op < .82 else -236 * .28; x1 = 118; x0 = x1 - w                                     # the door swings on its right side
    if op < .02 or w > 0: solid(c, rrect(min(x0, x1), -436, max(x0, x1), 0, min(26, abs(w) / 3 + 1)), (240, 245, 250), hi=.4, lo=.25); c.drawPath(rrect(x0 + 14 * abs(w) / 236, -280, x0 + 26 * abs(w) / 236 + 2, -160, 5), fill((130, 144, 170)))
    else: solid(c, poly([(118, -436), (118 - w, -470), (118 - w, 34), (118, 0)]), (222, 230, 240), hi=.35, lo=.35)
def fridge_shot(c, t, T):
    cam = Cam(x=20, y=235, z=-lerp(900, 800, ease(t / T)), hor=1020, roll=1.2); op = ease((t - .28) / .45); cam.begin(c); abyss(c, cam, t + 12, amb=(74, 112, 176), far=(20, 70, 126), pools=[(330, 1180, 640, (226, 240, 255), .85, .7), (760, 1050, 900 * op + 1, (255, 220, 150), 1)])
    x, y, k = cam.at(122, 0, 60); drop = (1 - ease(t / .16)) * -500; c.save(); c.translate(x, y + drop); c.scale(k * 1.05, k * 1.05 * (1 - .1 * jolt(t - .14))); fridge(c, t, op); c.restore(); glow(c, x, y - 330, 760, (255, 214, 140), .55 * op)
    j = 3 * math.sin(t * 40) * (1 - op); p = pose("warm", [(0, dict(bad=1, turn=.8, lx=1)), (.45, dict(Lx=70, Ly=-92, Rx=126, Ry=-104, bad=0, open=.0, mouth=1, brow=.8, lid=.35, lean=6))], T, dict(bad=1, turn=.7, Lx=30, Ly=-86, Rx=40, Ry=-72)); stand(c, cam, -178 + j, 0, 0, p(t), t, amb=(.9, .92, .98), rim=(255, 220, 150), rim_a=.3 + .7 * op)
    solid_text(c, "4 °C", 745, 480, 190, SUNNY, alpha=ease((t - .35) / .25), sy=.8 + .2 * spring(t - .35)); small(c, "your fridge", 745, 562, 58, a=ease((t - .35) / .25), w="ExtraBold"); solid_text(c, "2.5 °C", 285, 480, 132, (172, 232, 255), alpha=ease(t / .2)); small(c, "down here", 285, 562, 50, a=ease(t / .2)); c.restore()

def bar_drop(c, t, T):
    """The number itself falls on the Explorer's helmet and has to be carried."""
    hit = .92; e = clamp((t - .45) / (hit - .45)); cam = Cam(y=170, z=-840, hor=1130, shake=shake(t - hit, 30), roll=1); cam.begin(c); f = cam.at(0, 0, 0); abyss(c, cam, t + 15, pools=[(540, f[1] - 130, 950, (255, 232, 200), 1, .75)], amb=(76, 112, 172), puff=[A.setdefault("pb", Puff(hit, 0, n=20, power=.8))])
    tr = 2.4 * math.sin(t * 38) * ease((t - hit) / .3); p = pose("bar", [(0, dict(ly=-1, brow=1, open=.5)), (hit - .1, dict(Lx=-76, Ly=-258, Rx=76, Ry=-258, eL=-1, eR=1, lid=.9)), (hit, dict(bob=56, sq=.3, fLx=-78, fRx=78, bad=1, mouth=-1, open=0)), (hit + .3, dict(lid=.15, sq=.1, bob=44))], T, dict(Lx=-90, Rx=90)); q = p(t); q["lean"] = tr * .5
    o = stand(c, cam, tr, 0, 0, q, t, amb=ABYSS); top = o["lamp"][1] + 6; y = lerp(-250, top, e * e) if t < hit else top; solid_text(c, N["bar"], 540 + tr, y, 236, CORAL, fit=930, sy=1 - .12 * jolt(t - hit), shadow=t > hit)
    a = ease((t - 1.35) / .25); small(c, f"{N['atm']} the air up here", 540, 392, 74, w="ExtraBold", a=a, fit=900); c.restore()
def column(c, t, T):
    """Why: all the water above you rests on you. From the waves straight down to the helmet."""
    u = ease((t - .15) / 1.55); fy = lerp(470, 1420, u); z = lerp(2.3, 2.5, u); c.save(); c.translate(540, 1000); c.scale(z, z); c.translate(-540, -fy); section(c, t); section_rock(c, t); sea_line(c, t); boat(c, 690, SY - 6, t, .7)
    g = 46; c.drawRect(skia.Rect.MakeLTRB(540 - g, SY + 4, 540 + g, Y(DEPTH) - 74), shade(lin((0, SY), (0, Y(DEPTH)), [rgb((150, 236, 255), 150), rgb((70, 170, 236), 165), rgb((60, 150, 240), 205)])))
    for s_ in (-1, 1): c.drawPath(curve([(540 + s_ * g, SY + 4), (540 + s_ * g, Y(DEPTH) - 74)]), pen(2.6, (210, 248, 255), 230))
    c.save(); c.clipRect(skia.Rect.MakeLTRB(540 - g, SY + 6, 540 + g, Y(DEPTH) - 74))
    for i in range(18): y = SY + (i * 74 + t * 330) % (18 * 74) ; c.drawPath(curve([(516, y), (540, y + 17), (564, y)]), pen(8, (255, 255, 255), 215))
    c.restore(); tr = 1.2 * math.sin(t * 40); c.save(); c.translate(540 + tr * .4, Y(DEPTH) + 4); c.scale(.20, .20); explorer(c, {**REST, "Lx": -76, "Ly": -258, "Rx": 76, "Ry": -258, "eL": -1, "eR": 1, "bob": 44, "fLx": -78, "fRx": 78, "bad": 1, "mouth": -1, "lid": .15}, t, amb=(.9, .95, 1)); c.restore(); glow(c, 540, Y(DEPTH) - 40, 130, (255, 226, 170), .35); c.restore()
    zz = clamp(((fy - 30) - SY) / SC, 0, DEPTH) if u < .999 else DEPTH; solid_text(c, f"{(zz if u < .985 else DEPTH):,.0f} m", 222, 640, 112, CREAM, fit=330); small(c, "of water", 222, 712, 56, w="ExtraBold"); small(c, "on top of you", 222, 774, 46)

def finger_shot(c, t, T):
    hit = 1.52; cam = Cam(y=250, z=-900, hor=1180, shake=shake(t - hit, 22)); cam.begin(c); abyss(c, cam, t + 20, amb=(76, 114, 176), pools=[(560, 1080, 900, (255, 236, 210), 1, .8), (540, 480, 500, (255, 236, 210), .5)], near=False)
    dip = 46 * (spring(t - hit, 1.8, .3) if t > hit else 0); z = lerp(1.0, 1.10, ease(t / T)); c.save(); c.translate(560, 1060); c.scale(z, z); c.translate(-560, -1060); c.save(); c.translate(0, dip); c.rotate(lerp(-2, 3.4, clamp(dip / 46)), -200, 1200)
    f = skia.Path(); f.moveTo(-320, 960); f.cubicTo(-60, 940, 60, 978, 190, 976); f.cubicTo(330, 966, 470, 968, 620, 982); f.cubicTo(760, 996, 838, 1056, 836, 1122); f.cubicTo(832, 1200, 740, 1240, 610, 1240); f.cubicTo(470, 1244, 330, 1232, 200, 1240); f.cubicTo(40, 1250, -160, 1280, -320, 1300); f.close(); solid(c, f, SKIN, light=(-.1, -1), hi=.3, lo=.38)
    c.save(); c.clipPath(f, True)
    for x in (188, 206, 224): c.drawPath(curve([(x, 970), (x - 16, 1010), (x - 6, 1050)]), pen(5, (206, 138, 112), 170))
    c.drawPath(oval(560, 1230, 420, 60), skia.Paint(AntiAlias=True, Color=rgb((190, 110, 100), 120), MaskFilter=blur(30))); c.restore()
    n = skia.Path(); n.moveTo(520, 978); n.cubicTo(560, 958, 760, 972, 846, 1046); n.cubicTo(852, 1060, 838, 1068, 822, 1062); n.cubicTo(740, 1030, 620, 1024, 540, 1018); n.cubicTo(516, 1010, 508, 990, 520, 978); n.close(); solid(c, n, (255, 214, 204), light=(-.1, -1), hi=.7, lo=.12); c.drawPath(curve([(560, 984), (660, 984), (760, 1014)]), pen(7, (255, 255, 255), 190, MaskFilter=blur(2)))
    e = clamp((t - (hit - .42)) / .42); y = lerp(-420, 990, e * e); r = 11 + 3 * jolt(t - hit); c.save(); c.translate(680, y); c.rotate(r if e >= 1 else -7 + 18 * e); sq = 1 - .16 * jolt(t - hit); c.scale(1.62 / sq ** .5, 1.62 * sq); car(c) if t > hit - .42 else None; c.restore()
    p = pose("onfinger", [(0, dict(turn=.6, lx=1, open=.2)), (hit - .35, dict(ly=-1, brow=1, open=.7)), (hit, dict(Lx=-110, Ly=-210, Rx=112, Ry=-214, eL=-1, eR=1, bob=30)), (hit + .3, dict(bob=0, open=1))], T, dict(turn=.6)); hop = max(0, 90 * jolt(t - hit, 1.6, .3)); c.save(); c.translate(150, 974 - hop); c.scale(.62, .62); explorer(c, p(t), t, amb=(.92, .94, 1)); c.restore(); c.restore(); c.restore()
    a = ease((t - hit) / .15); solid_text(c, N["kg"], 540, 440, 220, CORAL, fit=900, alpha=a, sx=1 + .25 * (1 - spring(t - hit)) * (t > hit), sy=1 + .25 * (1 - spring(t - hit)) * (t > hit)); small(c, "on your little fingernail", 540, 548, 64, w="ExtraBold", fit=880); c.restore()
ROWS = [5, 4, 3, 2, 1]
def tower(c, t, T):
    """Fifteen elephants, one after another, on one hand."""
    first, step = .16, .098; land = [first + i * step for i in range(ELEPHANTS)]; n = sum(t >= x for x in land); wob = sum(jolt(t - x, 2.6, .25) for x in land); z = lerp(1.06, .97, ease(t / 1.8))
    cam = Cam(y=200, z=-1250, hor=1180, shake=shake(t - land[-1], 16) if n else (0, 0)); cam.begin(c); c.save(); c.translate(540, 1300); c.scale(z, z); c.translate(-540, -1300); abyss(c, cam, t + 25, amb=(86, 122, 186), pools=[(540, 1330, 700, (255, 236, 206), 1, .6), (540, 760, 820, (255, 236, 214), .85)])
    k = n / ELEPHANTS; tr = (1 + 3 * k) * math.sin(t * 36) if n else 0; bob = 8 + 44 * k + 5 * wob; p = {**REST, "bob": bob, "sq": .10 * k + .04 * wob, "Rx": 92, "Ry": -330 + 8 * k, "eR": 1, "reach": 1.75, "Lx": -96, "Ly": -196 * k - 60, "eL": 1 if k < .5 else -1, "fLx": -56 - 30 * k, "fRx": 56 + 30 * k, "bad": min(1, k * 1.5), "mouth": .4 - 1.4 * k, "open": .35 if .1 < k < .95 else 0, "ly": -1, "lid": .35 * k, "lean": tr * .5}
    fx, fy = 470, 1480; c.drawPath(oval(fx, fy + 4, 180, 26), skia.Paint(AntiAlias=True, Color=rgb((4, 8, 24), 160), MaskFilter=blur(12))); c.save(); c.translate(fx, fy); c.scale(1.02, 1.02); o = explorer(c, p, t, amb=(.9, .94, 1)); m = c.getTotalMatrix(); c.restore(); hx, hy = m.mapXY(*o["R"]); inv = skia.Matrix(); c.getTotalMatrix().invert(inv); hx, hy = inv.mapXY(hx, hy); hy -= 26
    solid(c, rrect(hx - 60, hy - 4, hx + 60, hy + 20, 12), NAVY, hi=.35); c.save(); c.translate(hx, hy); c.rotate(tr * .35 + 1.2 * wob); w, rh = 172, 122; idx = 0
    for r, cnt in enumerate(ROWS):
        for j in range(cnt):
            if t >= land[idx] - .22: u = clamp((t - land[idx] + .22) / .22); y = -r * rh - (1 - u * u) * 1300; sq = 1 - .14 * jolt(t - land[idx], 3.4, .25); c.save(); c.translate((j - (cnt - 1) / 2) * w * .98, y); c.scale((1 if (r + j) % 2 == 0 else -1) / sq ** .5, sq); c.drawImageRect(A["el"], skia.Rect.MakeXYWH(-101, -154, 202, 154), MIP); c.restore()
            idx += 1
    c.restore(); c.restore(); solid_text(c, f"{max(1, n)}", 196, 420, 236, CORAL, sy=1 + .1 * jolt(t - land[max(0, n - 1)])); small(c, "elephants", 196, 502, 58, w="ExtraBold"); small(c, "6 tonnes each", 196, 566, 44); small(c, "on one hand", 850, 420, 54, w="ExtraBold", a=ease((t - 1.4) / .3)); c.restore()

def alive(c, t, T):
    cam = Cam(y=235, z=-900, hor=1030, roll=-1.5); cam.begin(c); abyss(c, cam, t + 30, amb=(60, 92, 150), pools=[(700, 1130, 620, (255, 232, 200), .95, .7), (300, 800, 600, (255, 206, 210), .7 * ease(t / .5))])
    p = pose("fish", [(0, dict(turn=-.8, lx=-1)), (.3, dict(brow=1, eye=1.25, open=.8, Lx=-90, Ly=-190, Rx=96, Ry=-196, eL=-1, eR=1, lean=8)), (.95, dict(open=.3, mouth=1))], T, dict(turn=-.5)); stand(c, cam, 205, 0, 60, p(t), t, amb=ABYSS, rim=(255, 190, 200)); u = outq(t / T); c.save(); c.translate(lerp(-250, 395, u), 990 + 24 * math.sin(t * 3)); c.rotate(-5); c.scale(2.7, 2.7); glow(c, 0, 0, 190, (255, 170, 184), .35); snailfish(c, t); c.restore()
    solid_text(c, "ALIVE", 540, 470, 260, CORAL, fit=880, alpha=ease((t - .42) / .15), sy=.7 + .3 * spring(t - .42)); c.restore()
def fish_shot(c, t, T):
    cam = Cam(x=t * 330, y=250, z=-1000, hor=980, roll=1.5 * math.sin(t)); cam.begin(c); sky(c, (4, 14, 46), (14, 56, 108)); wall(c, cam, A["L"], -300 + 0, 2600, 2200); x0 = 1100; wall(c, cam, A["R"], 900 + t * 200, 2400, 2000, -1, shift=200); Light((90, 128, 190)).pool(430, 1010, 900, (255, 224, 220), .95).pool(850, 900, 700, (190, 220, 255), .5).apply(c); A["snow"].draw(c, cam, t)
    for x, y, s, ph, col in ((300, 730, .95, 1.7, (240, 176, 206)), (800, 1370, 1.15, .6, (255, 206, 196))): c.save(); c.translate(x + 40 * math.sin(t * 1.1 + ph), y + 26 * math.sin(t * 1.9 + ph)); c.scale(s, s); snailfish(c, t + ph, col); c.restore()
    q = {**REST, "Lx": -110 + 46 * math.sin(t * 5), "Ly": -190 - 40 * math.cos(t * 5), "Rx": 110 - 46 * math.sin(t * 5), "Ry": -190 - 40 * math.cos(t * 5), "eL": -1, "eR": 1, "fLx": -44 + 20 * math.sin(t * 9), "fRx": 44 - 20 * math.sin(t * 9), "mouth": 1, "open": .35, "turn": .6, "lx": 1, "ly": .3}; c.save(); c.translate(330, 1235 + 16 * math.sin(t * 2)); c.rotate(52); c.translate(0, 190); c.scale(1.05, 1.05); o = explorer(c, q, t, amb=(.9, .94, 1), rim=(255, 190, 200)); c.restore(); beam(c, *o["lamp"], 4, 800, 16, a=.45)
    c.save(); c.translate(690 + 26 * math.sin(t * 1.3), 930 + 24 * math.sin(t * 2.2)); c.rotate(3 * math.sin(t * 2.2 + 1)); c.scale(1.85, 1.85); snailfish(c, t); c.restore()
    solid_text(c, N["fish"], 540, 430, 218, (255, 196, 200), fit=900, alpha=ease((t - .25) / .2), sy=.8 + .2 * spring(t - .25)); small(c, "deepest fish ever filmed", 540, 522, 62, w="ExtraBold", fit=880, a=ease((t - .35) / .2)); c.restore()
def crawl(c, t, T):
    """Down on the mud, at the level of the animals, a giant boot behind them."""
    cam = Cam(x=lerp(-20, 30, t / T), y=62, z=-520, hor=1060); cam.begin(c); abyss(c, cam, t + 40, amb=(80, 112, 168), far=(20, 60, 110), pools=[(560, 1240, 900, (255, 234, 200), 1, .55), (640, 700, 760, (255, 226, 190), .6)], near=False)
    p = pose("boot", [(0, dict(lean=4)), (.9, dict(ly=1, lx=-.6, head=-6, brow=.8, open=.4))], T, dict(ly=1)); stand(c, cam, 70, 0, 640, p(t), t, amb=ABYSS)
    for x, z, v, ph, s in ((-250, 120, 42, 0, .8), (150, 60, -30, 2.0, .75), (-120, -60, 66, 4.0, .9), (90, -190, -44, 1.0, .62)):
        wx = x + v * t * 1.6; px, py, k = cam.at(wx, 0, z); c.drawPath(oval(px, py + 3, 74 * k * s, 11 * k * s), skia.Paint(AntiAlias=True, Color=rgb((6, 8, 22), 150), MaskFilter=blur(9))); c.save(); c.translate(px, py); c.scale(k * s * (1 if v > 0 else -1), k * s); amphipod(c, t, phase=ph); c.restore()
    solid_text(c, N["amph"], 540, 430, 205, (255, 226, 176), fit=900, alpha=ease((t - .15) / .2), sy=.8 + .2 * spring(t - .15)); small(c, "at the very bottom", 540, 520, 62, w="ExtraBold", a=ease((t - .25) / .2)); c.restore()
def helmet_shot(c, t, T):
    """One of them walks over the glass."""
    cam = Cam(y=300, z=-460, hor=900, roll=1.5 * math.sin(t * .9)); cam.begin(c); abyss(c, cam, t + 44, amb=(66, 98, 156), pools=[(540, 1000, 900, (255, 232, 200), .9)], near=False); p = pose("glass", [(0, dict(ly=-1, brow=1, open=.4, lx=-.8)), (.9, dict(lx=0)), (1.7, dict(lx=.8, open=0, mouth=1)), (2.1, dict(lid=.2))], T, dict(ly=-1, lx=-.8, brow=1))
    c.save(); c.translate(540, 1990); c.scale(2.9, 2.9); explorer(c, p(t), t, amb=ABYSS); hy = -118 + -132 - 74; R = 101
    a = math.radians(lerp(-150, -112, clamp(t / T))); c.save(); c.translate(R * math.cos(a), hy + R * math.sin(a)); c.rotate(math.degrees(a) + 90); c.scale(.56, .56); amphipod(c, t, phase=1); c.restore()
    a = math.radians(lerp(-38, -62, clamp(t / T))); c.save(); c.translate(R * math.cos(a), hy + R * math.sin(a)); c.rotate(math.degrees(a) + 90); c.scale(-.44, .44); amphipod(c, t, phase=3); c.restore(); c.restore()
    small(c, "amphipods", 540, 420, 96, w="Black", col=(255, 226, 176)); small(c, "about 5 cm long", 540, 500, 58); c.restore()
def recap(c, t, T):
    cam = Cam(y=lerp(300, 380, ease(t / T)), z=-lerp(860, 1130, ease(t / T)), hor=1040, roll=lerp(-1.5, 0, t / T)); cam.begin(c); f = cam.at(0, 0, 0); al = ease((t - 1.78) / .3); abyss(c, cam, t + 50, amb=tuple(lerp(a, b, al) for a, b in zip((44, 70, 122), (84, 122, 182))), pools=[(540, f[1] - 60, 820, (255, 232, 196), .9 + .1 * al, .65)])
    x, y = 540 + 330 * math.cos(1.1 * t + 2.6), 800 + 60 * math.sin(2 * t); p = pose("recap", [(0, dict(bad=1, mouth=-.6)), (.52, dict(Lx=26, Ly=-86, Rx=-22, Ry=-72, eL=-1, eR=1)), (1.05, dict(ly=-1)), (1.72, dict(bad=0, mouth=1, open=.7, brow=.8, Lx=-112, Ly=-250, Rx=112, Ry=-250, eL=-1, eR=1, bob=-10, ly=0)), (2.2, dict(bob=0, open=.3))], T, dict(bob=40, sq=.2, bad=1, Lx=-76, Ly=-250, Rx=76, Ry=-250, eL=-1, eR=1)); stand(c, cam, 0, 0, 0, p(t), t, amb=ABYSS)
    if al > 0:
        for dx, dy, s, ph, fl in ((-290, -60, 1.0, 0, 1), (300, -190, .8, 2, -1)): c.save(); c.translate(540 + dx + fl * 40 * (t - 1.78), 830 + dy + 16 * math.sin(t * 3 + ph)); c.scale(s * fl, s); c.saveLayerAlpha(None, int(255 * al)); snailfish(c, t + ph); c.restore(); c.restore()
        for wx, ph, fl in ((-190, 1, 1), (190, 3, -1)): px, py, k = cam.at(wx + fl * 16 * t, 0, -80); c.save(); c.translate(px, py); c.scale(.6 * k * fl, .6 * k * al); amphipod(c, t, phase=ph); c.restore()
    for w, a, b, col in (("CRUSHING", 0, .62, CREAM), ("FREEZING", .62, 1.12, (172, 232, 255)), ("PITCH BLACK", 1.12, 1.84, (150, 170, 226)), ("AND ALIVE.", 1.84, 9, CORAL)):
        if a <= t < b: solid_text(c, w, 540, 470, 230, col, fit=890, sx=1 + .22 * (1 - spring(t - a + .04)), sy=1 + .22 * (1 - spring(t - a + .04)))
    c.restore()
def outro(c, t, T):
    cam = Cam(y=lerp(285, 250, ease(t / T)), z=-lerp(1000, 760, ease(t / T)), hor=1010, roll=lerp(1, -1.5, ease(t / T))); cam.begin(c); k0 = cam.at(0, 0, 0); abyss(c, cam, t + 53.0 - T + 3 - 53, pools=[(540, k0[1] - 60, 900, (255, 232, 196), 1.0, .62), (760, 330, 700, (150, 200, 255), .45)])
    p = pose("outro", [(0, dict(mouth=1, open=.5, brow=.6, Lx=-84, Ly=-150, Rx=92, Ry=-160, eL=-1, eR=1)), (.5, dict(head=8, open=0)), (1.15, dict(open=.4, head=0, Rx=100, Ry=-250, Lx=-104, Ly=-112, eL=1)), (1.45, dict(Rx=66)), (1.7, dict(Rx=112)), (1.95, dict(Rx=66)), (T - .45, dict(Rx=112, Ry=-240, ly=-.6, open=.35, brow=.8, mouth=.3))], T); o = stand(c, cam, 0, 0, 0, p(t), t, amb=ABYSS); beam(c, *o["lamp"], -72 + 10 * math.sin((t - T) * 1.5), 1150, 13, a=.6 * ease((t - .8) / .6))
    solid_text(c, "Which", 540, 290, 150, CREAM, fit=900); solid_text(c, "what if next?", 540, 440, 160, CORAL, fit=900, sy=1 + .1 * jolt(t - .3))
    pill(c, "SUBSCRIBE for tomorrow's what if", 540, 565, 46, s=spring(t - 1.12, 2.4, .5) if t > 1.12 else .001); c.restore()

def shots(at, total):
    """[(start s, function)]: a new picture or a new camera move every 1.4 to 3.4 seconds."""
    v = {k: x[1] for k, x in at.items()}; s = {k: x[0] for k, x in at.items()}
    return [(0, hook_a), (1.62, hook_b), (s["s0"], dive), (v["s0"] + 3.72, everest_a), (v["s0"] + 5.45, everest_b), (s["s1"], sink_a), (v["s1"] + 3.25, sink_b), (v["s1"] + 6.80, walk),
            (s["s2"], sun_end), (v["s2"] + 2.62, black), (s["s3"], cold), (v["s3"] + 2.68, fridge_shot), (s["s4a"], bar_drop), (v["s4a"] + 3.15, column), (s["s4b"], finger_shot), (s["s4c"], tower),
            (s["s5a"], alive), (v["s5a"] + 1.22, fish_shot), (s["s5b"], crawl), (v["s5b"] + 2.45, helmet_shot), (s["outro"], recap), (v["outro"] + 2.58, outro)]
def draw(surf, i, sh, total):
    t = i / FPS; j = max(k for k, x in enumerate(sh) if x[0] <= t + 1e-6); a = sh[j][0]; b = sh[j + 1][0] if j + 1 < len(sh) else total
    c = surf.getCanvas(); c.resetMatrix(); c.clear(rgb((4, 10, 30))); c.save(); sh[j][1](c, t - a, b - a); c.restore()
    if sh[j][1] in (everest_a, column): small(c, "depths to scale, widths not", 540 if sh[j][1] is everest_a else 230, 1490, 34 if sh[j][1] is everest_a else 26, a=.85)
    finish(surf, i, bloom=.34 if sh[j][1] in (everest_a, everest_b, sink_a) else .5)

def srt(at, path):
    def ts(x): ms = int(round(x * 1000)); return f"{ms // 3600000:02d}:{ms // 60000 % 60:02d}:{ms // 1000 % 60:02d},{ms % 1000:03d}"
    out = []
    for k, text, _ in LINES:
        parts = [x for x in re.split(r"(?<=[.?:])\s+", text) if x]; n = sum(map(len, parts)); c0 = at[k][1]
        for x in parts: L = at[k][2] * len(x) / n; out.append((c0, c0 + L, x)); c0 += L
    open(path, "w").write("\n".join(f"{i + 1}\n{ts(a)} --> {ts(b)}\n{x}\n" for i, (a, b, x) in enumerate(out)))

if __name__ == "__main__":
    cmd = sys.argv[1]
    if cmd == "say":
        from say import say
        os.makedirs(f"{D}/v", exist_ok=True); [say(x, VOICE[0], f"{D}/v/{k}.mp3", speed=VOICE[1]) for k, x, _ in LINES]; sys.exit()
    at, total = plan(); sh = shots(at, total); surf = skia.Surface(W, H); assets()
    if cmd == "plan": print(N, ELEPHANTS, total); print("\n".join(f"{a:6.2f} {f.__name__}" for a, f in sh))
    if cmd == "stills":
        os.makedirs(f"{D}/st", exist_ok=True)
        for x in sys.argv[2].split(","): i = int(round(float(x) * FPS)); draw(surf, i, sh, total); surf.makeImageSnapshot().save(f"{D}/st/{i:05d}.jpg", skia.kJPEG, 88)
    if cmd == "render":
        out = sys.argv[2]; n = int(round(total * FPS))
        ff = subprocess.Popen(["ffmpeg", "-y", "-v", "error", "-f", "rawvideo", "-pix_fmt", "rgba", "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-", "-c:v", "libx264", "-preset", "medium", "-crf", "20", "-maxrate", "5400k", "-bufsize", "9000k", "-pix_fmt", "yuv420p", "-threads", "2", f"{D}/pic.mp4"], stdin=subprocess.PIPE)
        for i in range(n):
            draw(surf, i, sh, total); ff.stdin.write(surf.makeImageSnapshot().toarray(colorType=skia.kRGBA_8888_ColorType).tobytes())
            if i % 150 == 0: print(i, n, flush=True)
        ff.stdin.close(); assert ff.wait() == 0
    if cmd in ("render", "sound"):
        from mix import mix, AAC, loudness
        out = sys.argv[2]; st = {f.__name__: a for a, f in sh}; fx = [("wind", max(0, a - .05), .3, 1.1) for a, f in sh if f.__name__ in ("hook_b", "dive", "everest_b", "sink_a", "walk", "sun_end", "cold", "column", "fish_shot", "outro")]
        fx += [("hit", st["dive"] + 3.18, .5, 1.6), ("hit", st["everest_a"] + .62, .6, 1.8), ("hit", st["bar_drop"] + .92, .55, 1.6), ("hit", st["finger_shot"] + 1.52, .5, 1.4), ("hit", st["tower"] + .16, .3, .8), ("hit", st["tower"] + .16 + 14 * .098, .5, 1.6)]
        m = mix([(f"{D}/v/{k}.wav", at[k][1]) for k, _, _ in LINES], fx, f"{D}/music.mp3", total, f"{D}/audio.wav", f"{D}/mixwork"); subprocess.run(["rm", "-rf", f"{D}/mixwork"])
        subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", f"{D}/pic.mp4", "-i", f"{D}/audio.wav", "-map", "0:v:0", "-map", "1:a:0", "-c:v", "copy", *AAC, "-t", f"{total:.3f}", "-movflags", "+faststart", out], check=True)
        srt(at, out[:-4] + ".srt"); print(m, "file", loudness(out), "length", total)
