"""What If 74 (2 Jan 2027): "What if you fell into Jupiter?"   World: inside the clouds of Jupiter, from cream to black.
Numbers and sources: physics_jupiter_fall.py. Colours below the top clouds, cloud shapes and the speed of the picture are a drawing.
Commands: see episode.py and NIEUWE_STIJL.md."""
import sys
from episode import *
import physics_jupiter_fall as P
from ep45_cliff_v2 import man, tumble, streaks
NAME = "jupiter"
N = dict(v="47 km/s", two="2 minutes", hot="2×", kmh="800 km/h", kg=f"{P.KG:.0f} kg", room="20 °C", atm=f"{P.ATM:.0f}×", min=f"{P.MINUTES} min", part="1/500")
assert N["kg"] == "165 kg" and N["atm"] == "6×" and 115 < P.TRIP < 120 and 790 < P.KMH < 850 and 500 < P.PART < 560 and P.SEA > 50 and P.KM > 60
LINES = [("hook", "What if you fell into Jupiter?", .1),
         ("s1a", "It pulls you in at forty-seven kilometres per second.", 0),
         ("s1b", "That's London to New York in two minutes.", .1),
         ("s2", "NASA's Galileo probe did it. The gas around it got twice as hot as the surface of the Sun.", .1),
         ("s3", "Say your suit survives. Now you drop through clouds of ammonia ice, at eight hundred kilometres per hour.", .1),
         ("s4", "And you weigh more than double.", .15),
         ("s5a", "Then it gets weird. Sixty kilometres down, it's twenty degrees. T-shirt weather.", .1),
         ("s5b", "But the gas squeezes you like fifty metres of sea. And there's no oxygen.", .1),
         ("s6", "The probe lasted fifty-eight minutes. Then, at over a hundred and fifty degrees, it went silent.", .15),
         ("s7", "And you? You never land. There is no ground. The gas just gets thicker, and thicker.", .1),
         ("s8", "The probe fell a hundred and thirty kilometres. That's only one five-hundredth of the way to the centre.", .4),
         ("outro", "Which what if next? Subscribe for tomorrow's what if.", .35)]
SPOKEN = {"s2": "Nassa's Galileo probe did it. The gas around it got twice as hot as the surface of the Sun."}
BLOOM = .5; WARM = (255, 214, 160)
#        sky top, sky low (towards the deep), cloud light, cloud shade
LAY = {"top": ((250, 226, 184), (214, 140, 88), (255, 246, 226), (226, 176, 130)), "mid": ((176, 196, 206), (222, 160, 110), (250, 240, 232), (176, 150, 150)),
       "low": ((120, 60, 44), (60, 20, 26), (214, 128, 82), (110, 46, 40)), "deep": ((44, 14, 24), (8, 3, 12), (130, 54, 44), (44, 16, 26))}
def jup_tex(n=1500, seed=11, light=(-.45, -.5, .74)):
    x, y, z, a = disc(n); L = np.array(light) / np.linalg.norm(light); lat = np.arcsin(np.clip(y * .97 + z * .10, -1, 1)); lon = np.arctan2(x, z); f = noise(n, 2.0, seed, ax=.3, ay=1.8) - .5; g = noise(n, 1.7, seed + 1, ax=.5, ay=1.4) - .5
    sx, sy = (lon - .34) / .30, (lat - .36) / .15; d = np.sqrt(sx * sx + sy * sy); v = lat + f * .10 + g * .05 + .05 * np.exp(-d * d * .6) * np.sign(sy)
    b = .5 + .26 * np.sin(v * 11.5 + .6) + .14 * np.sin(v * 23 + 2) + .07 * np.sin(v * 51) + g * .34; col = ramp(np.clip(b, 0, 1), ((0, (134, 70, 44)), (.28, (196, 122, 78)), (.52, (232, 190, 142)), (.78, (250, 234, 206)), (1, (255, 250, 236))))
    sw = .5 + .5 * np.sin(d * 13 + np.arctan2(sy, sx) * 2); k = np.clip((1.05 - d) * 7, 0, 1)[..., None]; spot = ramp(np.clip(sw * .5 + .25 + g * .3, 0, 1), ((0, (176, 60, 38)), (1, (238, 138, 92)))); ring = np.exp(-((d - 1.14) / .11) ** 2)[..., None] * .8; col = col * (1 - ring) + np.array([1, .95, .86]) * ring; col = col * (1 - k) + spot * k
    s = np.clip(x * L[0] + y * L[1] + z * L[2], 0, 1) ** .8 * 1.08 + .05; return image(np.dstack([col * s[..., None], a]))
def ASSETS():
    A["stars"] = Stars(300, 4); A["jup"] = jup_tex(); A["sl"] = jup_tex(700)
    for k, (_, _, hi, lo) in LAY.items(): A[k] = [puff_img(i + 1, 420, hi, lo) for i in range(3)] + [cloud_img(i + 3, col=hi, low=lo) for i in range(2)]
def halo(c, x, y, r, col=(255, 190, 130), a=.55): c.drawCircle(x, y, r * 1.2, shade(rad((x, y), r * 1.2, [rgb(col, 0), rgb(col, 0), rgb(col, 255 * a), rgb(col, 60 * a), rgb(col, 0)], [0, .80, .832, .90, 1]), BlendMode=skia.BlendMode.kScreen))
def jupiter(c, x, y, r, rot=-8, a=.5): halo(c, x, y, r, a=a); c.save(); c.translate(x, y); c.rotate(rot); c.drawImageRect(A["jup"], skia.Rect.MakeXYWH(-r, -r, 2 * r, 2 * r), MIP, skia.Paint()); c.restore()
def pit(c, t, lay="top", speed=.35, cx=540, cy=980, n=64, seed=3, glowc=None, hole=.16):
    """Looking down a shaft between cloud towers: they come up at you and fly past the edge of the screen."""
    up, low, hi, lo = LAY[lay]; c.drawPaint(shade(rad((cx, cy), 1250, [rgb(low), rgb(mix(low, up, .45)), rgb(up)], [0, .45, 1])))
    if glowc: glow(c, cx, cy, 620, glowc, .8)
    r = random.Random(seed); q = sorted([((i / n + r.uniform(0, .01) + t * speed) % 1, r.uniform(0, 6.283), r.uniform(.8, 1.25), i % 5, r.uniform(-25, 25)) for i in range(n)])
    for z, a, s, k, rt in q:
        e = z ** 2.4; d = lerp(120, 1420, e) * s; w = lerp(160, 1500, e) * s; im = A[lay][k]; al = clamp(z * 5) * clamp((1 - z) * 7); x, y = cx + math.cos(a + t * .05) * d, cy + math.sin(a + t * .05) * d * 1.25; h = w * im.height() / im.width()
        c.save(); c.translate(x, y); c.rotate(rt); c.drawImageRect(im, skia.Rect.MakeXYWH(-w / 2, -h / 2, w, h), MIP, skia.Paint(Alphaf=al * .95)); c.restore()
def side(c, t, lay="top", v=900, seed=5, mid=.0, n=17, dens=1.0):
    """Falling, seen from the side: cloud towers left and right rush up, far ones slowly."""
    up, low, hi, lo = LAY[lay]; c.drawPaint(shade(lin((0, -80), (0, H), [rgb(up), rgb(mix(up, low, .55)), rgb(low)], [0, .5, 1]))); r = random.Random(seed)
    for i in range(int(n * dens)):
        z = i / n; s = lerp(.45, 1.5, z); x = r.choice((-1, 1)) * lerp(160, 620, z) * r.uniform(.75, 1.2) * (1 - mid * r.random()); y = (r.uniform(0, 3200) - t * v * lerp(.25, 1.3, z)) % 3200 - 640; im = A[lay][(i * 2) % 5]; w = 760 * s; h = w * im.height() / im.width()
        c.drawImageRect(im, skia.Rect.MakeXYWH(540 + x - w / 2, y - h / 2, w, h), MIP, skia.Paint(Alphaf=lerp(.45, .97, z)))
def probe(c, t, k=1.0, lamp=1.0):
    """Galileo's probe: a blunt cone, nose down, middle on (0, 0), about 300 wide."""
    c.save(); c.scale(k, k); solid(c, curve([(-150, -40), (-128, 30), (-60, 104), (0, 122), (60, 104), (128, 30), (150, -40)], True), (176, 128, 92), hi=.35); solid(c, poly([(-150, -40), (150, -40), (112, -92), (-112, -92)]), (226, 214, 196)); solid(c, rrect(-64, -136, 64, -88, 16), (206, 200, 200)); [c.drawLine(x * .55, 90 - abs(x) * .1, x, -34, pen(4, (120, 82, 62), 150)) for x in (-96, -34, 34, 96)]
    c.drawCircle(0, -112, 15, fill((110, 250, 160) if lamp > .5 else (90, 70, 70)));
    if lamp > .5: glow(c, 0, -112, 90, (110, 255, 160), .8)
    c.restore()
def shock(c, t, x, y, r, a=1.0):
    """The glowing cap of gas in front of something that comes in too fast (nose down), with its tail above."""
    f = .5 + .5 * math.sin(t * 47) * math.sin(t * 31); glow(c, x, y + r * .25, r * 3.4, (255, 150, 70), .9 * a)
    for w, col, al in ((1.35, (255, 120, 50), 120), (1.05, (255, 196, 110), 160), (.72, (255, 246, 226), 210)):
        L = r * (5.2 + .5 * f) * w; p = curve([(x - r * w, y - r * .1), (x - r * w * .8, y + r * .62 * w), (x, y + r * .95 * w), (x + r * w * .8, y + r * .62 * w), (x + r * w, y - r * .1), (x + r * w * .55 + 12 * math.sin(t * 23), y - L * .5), (x + 16 * math.sin(t * 19), y - L), (x - r * w * .55 + 12 * math.sin(t * 29), y - L * .5)], True)
        c.drawPath(p, shade(lin((0, y + r), (0, y - L), [rgb(col, al * a), rgb(col, al * .55 * a), rgb(col, 0)], [0, .35, 1]), BlendMode=skia.BlendMode.kScreen))
    q = random.Random(5)
    for i in range(26): u = (q.random() + t * q.uniform(1.6, 2.8)) % 1; sx = x + q.uniform(-1, 1) * r * (1 + u); sy = y - u * r * 6; c.drawLine(sx, sy, sx, sy - 60 * (1 - u), pen(5 * (1 - u) + 1, (255, 226, 170), 255 * (1 - u) * a))
# ---------------------------------------------------------------- shots
def hook(c, t, T):
    """Above the Red Spot, head over heels, the planet wider than the screen."""
    u = t / T; cam2(c, t, 5, -6 + 7 * u, 1.0 + .05 * u); c.drawPaint(fill((4, 4, 14))); A["stars"].draw(c, t, dy=-t * 200); r = 1010 * (1 + .30 * u * u + .10 * u); jupiter(c, 360 - 60 * u, 1400 + 60 * u, r, -10 + 4 * u, .6); streaks(c, t, 4200, 14, 120); p = tumble("jh", T, 11, 1.08)
    man(c, p(t), t, 610 + 20 * math.sin(t * 2), 900 + 50 * u, 1.55 - .25 * u, -30 + 40 * t, rim=WARM); c.restore(); solid_text(c, "NO WAY BACK", 540, 340, 160, CREAM, fit=900, sy=1 + .1 * jolt(t + .02))
def pull(c, t, T):
    u = t / T; cam2(c, t, 8, 5 - 7 * u, 1.02 + .05 * u, f=19); c.drawPaint(fill((4, 4, 14))); A["stars"].draw(c, t, dy=-t * 900); r = 1500 + 1100 * u * u; jupiter(c, 330, 1700 + .55 * (r - 1500), r, 6 * u, .6); p = tumble("jp", T, 21, .8); x, y = 560, 1010; shock(c, t, x, y + 30, 150, clamp(u * 1.2 - .2)); man(c, p(t), t, x, y, 1.35, 176 + 6 * math.sin(t * 3), rim=(255, 200, 130)); streaks(c, t, 7000, 22, 160, 4); c.restore(); num(c, N["v"], "into the clouds", t - .9, 380, CREAM, 210)
def atlantic(c, t, T):
    u = t / T; cam2(c, t, 1.5, -3 + 4 * u, 1.0 + .06 * u, cy=1150); c.drawPaint(fill((4, 6, 20))); A["stars"].draw(c, t); im = A.setdefault("earth", earth_tex(1500, 46, -38, light=(-.3, -.5, .8))); R = 760; cx, cy = 540, 1240; globe(c, im, cx, cy, R, (110, 180, 255), .6)
    def at(la, lo, h=1.0):
        a, l, a0 = math.radians(la), math.radians(lo + 38), math.radians(46); return cx + R * h * math.cos(a) * math.sin(l), cy - R * h * (math.sin(a) * math.cos(a0) - math.cos(a) * math.cos(l) * math.sin(a0))
    L, Y = at(51.5, -.1), at(40.7, -74); k = ease((t - .25) / (T * .62)); f = lambda q: (lerp(L[0], Y[0], q), lerp(L[1], Y[1], q) - 210 * math.sin(math.pi * q)); pts = [f(k * i / 40) for i in range(41)]; c.drawPath(curve(pts), pen(16, CORAL)); c.drawPath(curve(pts), pen(6, CREAM)); [(ball(c, *q, 20, SUNNY), small(c, n, q[0] + dx, q[1] + 84, 54, w="ExtraBold")) for q, n, dx in ((L, "London", -20), (Y, "New York", 40))]
    x, y = f(k); a = math.degrees(math.atan2(f(min(1, k + .02))[1] - y, f(min(1, k + .02))[0] - x)) if k < .98 else 160; glow(c, x, y, 130, (255, 190, 110), .8); c.save(); c.translate(x, y); c.scale(.34, .34); c.rotate(a + 90); c.translate(0, 200); explorer(c, pose("at", [], T, dict(Rx=40, Ry=-250, Lx=-90, Ly=-40, mouth=.8, open=.4))(t), t, rim=WARM); c.restore(); c.restore(); num(c, N["two"], "London to New York, at that speed", t - .9, 330, SUNNY, 170)
def heat(c, t, T):
    u = t / T; c.save(); cam2(c, t, 9 - 4 * u, 3 - 5 * u, 1.02 + .07 * u + .34 * ease((t - 2.1) / .35), cy=1230, f=23); c.drawPaint(shade(lin((0, 0), (0, H), [rgb((16, 10, 26)), rgb((96, 44, 40)), rgb((232, 150, 92))]))); A["stars"].draw(c, t, dy=-t * 700, a=.7); r = 2600; halo(c, 540, 4100, r, a=.5); x, y = 540 + 10 * math.sin(t * 9), 1120 + 14 * math.sin(t * 7); shock(c, t, x, y + 20, 250); c.save(); c.translate(x, y); probe(c, t, 1.45); c.restore(); shock(c, t, x, y + 120, 170, .55)
    c.restore(); c.restore()
    if t < 2.1: num(c, "GALILEO", "a real NASA probe, 1995", t - .2, 340, CREAM, 180)
    else: num(c, N["hot"], "as hot as the Sun's surface", t - 2.6, 400, SUNNY, 260)
def clouds(c, t, T):
    u = t / T; cam2(c, t, 4, -4 + 6 * u, 1.02 + .05 * u)
    if t < 1.55:
        pit(c, t + 1, "top", .42); p = tumble("c1", T, 7); man(c, p(t), t, 540, 1020, 1.5 - .25 * t, 20 + 60 * t, rim=(255, 250, 235), amb=(1, .97, .94))
    else:
        side(c, t, "top", 2100); p = tumble("c2", T, 31); man(c, p(t), t, 540 + 24 * math.sin(t * 2), 1060, 1.55, 160 + 30 * math.sin(t), rim=(255, 250, 235)); r = random.Random(8)
        for i in range(34): x, y = r.uniform(-20, 1100), (r.uniform(0, 2200) - t * r.uniform(1700, 2900)) % 2200 - 140; c.save(); c.translate(x, y); c.rotate(t * 200 + i * 30); s = r.uniform(5, 14); c.drawPath(poly([(-s, 0), (0, -s * 1.5), (s, 0), (0, s * 1.5)]), fill((255, 255, 250), 230)); c.restore()
    c.restore(); num(c, N["kmh"], "almost as fast as an airliner", t - (T - 1.7), 390, CREAM, 190)
def heavy(c, t, T):
    u = t / T; cam2(c, t, 2, 2 - 3 * u, 1.0 + .06 * u); side(c, t, "top", 420, 9); sq = .30 * ease(t / .4) + .05 * jolt(t - .3); x, y = 540, 1420; solid(c, rrect(x - 220, y, x + 220, y + 120, 30), (232, 238, 246)); c.drawPath(rrect(x - 130, y + 24, x + 130, y + 98, 14), fill((20, 30, 60))); small(c, f"{lerp(70, P.KG, ease(t / .8)):.0f} kg", x, y + 82, 62, (255, 214, 110), w="Black")
    p = pose("hv", [(.2, dict(Lx=-96, Ly=14, Rx=96, Ry=14, open=.5, brow=1)), (1.0, dict(head=9, ly=.9)), (1.7, dict(head=-5))], T, dict(Lx=-110, Ly=-110, Rx=110, Ry=-110, brow=.5)); q = {**p(t), "sq": sq}; c.save(); c.translate(x, y + 2); c.scale(1.55 * (1 + .10 * ease(t / .4)), 1.55 * (1 - .08 * ease(t / .4))); explorer(c, q, t, rim=(255, 250, 235)); c.restore(); c.restore(); num(c, N["kg"], "if you weigh 70 on Earth", t - .7, 380, CREAM, 210)
def shades(c, k=1.0):
    """Sunglasses over the glass of the helmet, in the Explorer's units."""
    c.save(); c.translate(0, -318); [solid(c, rrect(s * 34 - 30, -18, s * 34 + 30, 22, 14), (24, 24, 40), hi=.5) for s in (-1, 1)]; c.drawLine(-10, -6, 10, -6, pen(8, (24, 24, 40))); c.restore()
def warm(c, t, T):
    u = t / T; cam2(c, t, 1.5, -2 + 3 * u, 1.0 + .07 * u); side(c, t, "mid", 300, 14, n=19); glow(c, 860, 420, 620, (255, 236, 190), .55); k = ease((t - 1.1) / .5)
    p = pose("wa", [(.6, dict(ly=.8, brow=.9, open=.4)), (1.5, dict(Lx=-70, Ly=-236, Rx=74, Ry=-236, open=0, mouth=1, brow=.2, fLx=-10, fRx=46, fRy=-46)), (3.2, dict(Rx=128, Ry=-210, eR=1)), (4.2, dict(Rx=74, Ry=-236))], T, dict(Lx=-120, Ly=-170, Rx=120, Ry=-170, brow=.8, open=.6)); man(c, p(t), t, 540, 1150 + 16 * math.sin(t * 1.5), 1.6, lerp(-20, -66, k) + 5 * math.sin(t * 1.1), rim=(255, 246, 224)); c.restore(); num(c, N["room"], "60 km down", t - 2.9, 400, SUNNY, 240)
def squeeze(c, t, T):
    u = t / T; cam2(c, t, 2.5, 2 - 3 * u, 1.0 + .07 * u); side(c, t + 9, "mid", 260, 14, n=19); c.drawPaint(fill((60, 26, 40), 120 * ease(u * 1.6))); k = ease((t - .3) / .7); w = 1 - .20 * k + .03 * math.sin(t * 11) * k; x, y = 540, 1120
    for i in range(8):
        a = i * math.pi / 4 + .39; d = lerp(560, 385, k) + 20 * math.sin(t * 6 + i); ax, ay = x + math.cos(a) * d, y + math.sin(a) * d * 1.15; c.save(); c.translate(ax, ay); c.rotate(math.degrees(a) + 180); solid(c, poly([(64, 0), (-8, -58), (-8, -24), (-78, -24), (-78, 24), (-8, 24), (-8, 58)]), CORAL); c.restore()
    p = pose("sq", [(.4, dict(Lx=-70, Ly=-96, Rx=70, Ry=-96, brow=1, open=.2, mouth=-.8)), (T * .6, dict(Lx=-46, Ly=-210, Rx=46, Ry=-210, open=.9, eye=1.15, ly=.2))], T, dict(Lx=-110, Ly=-150, Rx=110, Ry=-150)); c.save(); c.translate(x, y); c.scale(w, w * 1.04); man(c, p(t), t, 0, 0, 1.5, 3 * math.sin(t * 9), rim=(255, 236, 214)); c.restore(); c.restore()
    if t < T * .60: num(c, N["atm"], "the air pressure on Earth", t - .5, 400, CREAM, 240)
    else: num(c, "NO OXYGEN", "hydrogen and helium", t - T * .60, 400, CORAL, 170)
def silent(c, t, T):
    u = t / T; off = T * .74; L = 1 if t < off else 0; cam2(c, t, 2.5, 3 - 5 * u, 1.0 + .07 * u); side(c, t, "low", 620, 23, n=18); c.drawPaint(fill((10, 2, 10), 150 * ease(u) + 60 * (1 - L))); sw = 6 * math.sin(t * 1.6); c.save(); c.translate(540, 870); c.rotate(sw); n = 6
    for i in range(7): x = -300 + 100 * i; c.drawLine(x, 0, 0, 400, pen(4, (240, 226, 206), 190))
    for i in range(n): a, b = -310 + 620 * i / n, -310 + 620 * (i + 1) / n; f = lambda q: -250 * math.sqrt(max(0, 1 - (q / 312) ** 2)) ; c.drawPath(curve([(a, 8), (a * .96, f(a)), ((a + b) / 2, f((a + b) / 2) - 12), (b * .96, f(b)), (b, 8), ((a + b) / 2, 34)], True), fill(mix(((246, 226, 196), (226, 120, 84))[i % 2], (40, 10, 20), .25 + .2 * (1 - L))))
    c.translate(0, 520); probe(c, t, 1.05, L if t < off - .9 else L * (1 if math.sin(t * 34) > 0 else 0))
    if L: [c.drawCircle(0, -118, 70 + 300 * q, pen(8, (130, 255, 170), 200 * (1 - q))) for q in [(t * .7 + j / 3) % 1 for j in range(3)]]
    c.restore(); c.restore()
    if t < off: num(c, f"{min(58, 58 * ease(t / 1.5)):.0f} min", "of data from inside Jupiter", t + .2, 390, CREAM, 200)
    else: num(c, "SILENCE", "156 °C, 22 bar", t - off, 390, CORAL, 190)
def abyss(c, t, T):
    u = t / T; cam2(c, t, 2, -5 + 10 * u, 1.02 + .08 * u); pit(c, t + 4, "deep", .26, 540, 1120, glowc=(255, 110, 60), n=70, seed=12); k = lerp(1.5, .55, ease(u)); p = tumble("ab", T, 17); man(c, p(t), t, 540 + 40 * math.sin(t), 1100, k, 30 * t, amb=(.95, .74, .68), rim=(255, 150, 90)); c.restore(); num(c, "NO GROUND", "just gas, thicker and thicker", t - 1.55, 390, CREAM, 170)
def core(c, t, T):
    """Jupiter cut open, true to scale: the yellow mark is 133 km, and it takes a magnifying glass."""
    u = t / T; cam2(c, t, 1.2, -2 + 3 * u, 1.0 + .06 * u, cy=1250); c.drawPaint(fill((5, 4, 16))); A["stars"].draw(c, t); x, y, r = 540, 1270, 500; jupiter(c, x, y, r, 0, .5); z = skia.Path(); z.moveTo(x, y); z.arcTo(skia.Rect.MakeLTRB(x - r, y - r, x + r, y + r), -90, 90, False); z.close(); c.save(); c.clipPath(z, True)
    c.drawCircle(x, y, r, shade(rad((x, y), r, [rgb((255, 240, 200)), rgb((255, 196, 110)), rgb((226, 120, 66)), rgb((150, 70, 60)), rgb((196, 124, 88)), rgb((236, 196, 150))], [0, .16, .30, .52, .80, 1]))); [c.drawCircle(x, y, r * q + 4 * math.sin(t * 2 + i), pen(3, (255, 236, 206), 60)) for i, q in enumerate((.2, .45, .62, .8, .92))]; c.restore(); c.drawPath(poly([(x, y - r), (x, y), (x + r, y)], False), pen(6, (255, 226, 180)))
    k = ease((t - 2.0) / 1.5); c.drawLine(x, y - r, x, lerp(y - r, y, k), pen(13, CREAM)); glow(c, x, y, 120, (255, 240, 200), .9); small(c, "centre", x - 130, y + 20, 54, w="ExtraBold", a=k); small(c, "71,000 km", x + 190, y - 210, 52, w="ExtraBold", a=k)
    e = spring(t - .25, 2.2, .5); gx, gy, gr = 812, 760, 168 * e                                      # the lens, 24 times enlarged
    if e > .05:
        c.drawLine(x + 6, y - r, gx - gr * .9, gy + 30, pen(5, CREAM, 200)); lens = skia.Path(); lens.addCircle(gx, gy, gr); c.save(); c.clipPath(lens, True); c.drawRect(skia.Rect.MakeLTRB(gx - 200, gy - 200, gx + 200, gy - 66), fill((10, 8, 26))); c.drawRect(skia.Rect.MakeLTRB(gx - 200, gy - 66, gx + 200, gy + 200), shade(lin((0, gy - 66), (0, gy + 180), [rgb((250, 226, 184)), rgb((206, 136, 92)), rgb((120, 58, 50))]))); d = 24 * r * P.DEEP / (P.RE / 1e3); q = ease((t - .7) / .8); c.drawLine(gx, gy - 66, gx, gy - 66 + d * q, pen(14, CORAL)); c.save(); c.translate(gx, gy - 66 + d * q); c.scale(.22, .22); probe(c, t); c.restore(); small(c, "130 km", gx, gy + 62, 58, w="ExtraBold", a=q); c.restore(); c.drawCircle(gx, gy, gr, pen(14, (230, 236, 246)))
    c.restore(); num(c, N["part"], "of the way to the centre", t - 3.1, 360, SUNNY, 210)
def outro(c, t, T):
    u = t / T; cam2(c, t, 2, -3 + 4 * u, 1.0 + .05 * u); side(c, t, "low", 420, 5, n=18); glow(c, 540, 1900, 900, (255, 130, 70), .5); p = pose("jo", [(.2, dict(Rx=112, Ry=-250, eR=1)), (.55, dict(Rx=136, Ry=-236)), (.9, dict(Rx=106, Ry=-254)), (1.3, dict(Rx=136, Ry=-236, head=-6)), (1.8, dict(Rx=108, Ry=-250, head=5))], T, dict(brow=.6, mouth=1, open=.2, Lx=-116, Ly=-170, fLx=-50, fRx=56, fRy=-40)); man(c, p(t), t, 540 + 18 * math.sin(t), 1210 + 30 * u, 1.6, 8 * math.sin(t * 1.3), rim=(255, 190, 130)); streaks(c, t, 2600, 10, 70); c.restore(); ending(c, t)
def shots(at, total):
    s = {k: x[0] for k, x in at.items()}
    return [(0, hook), (s["s1a"], pull), (s["s1b"], atlantic), (s["s2"], heat), (s["s3"], clouds), (s["s4"], heavy), (s["s5a"], warm), (s["s5b"], squeeze), (s["s6"], silent), (s["s7"], abyss), (s["s8"], core), (s["outro"], outro)]
FX = [("wind", "hook", 0, .8, 2.4), ("hit", "hook", 0, .7, 1.8), ("wind", "pull", 0, .9, 2.8), ("hit", "pull", .9, .5, 1.2), ("hit", "atlantic", .9, .4, 1.2), ("wind", "heat", 0, .9, 3.0), ("hit", "heat", 2.6, .8, 1.8), ("wind", "clouds", 0, .8, 3.0), ("hit", "heavy", .3, .8, 1.5), ("hit", "warm", 2.9, .4, 1.2), ("hit", "squeeze", .5, .7, 1.5), ("wind", "silent", 0, .5, 3.0), ("hit", "silent", .0, .3, 1.0), ("wind", "abyss", 0, .6, 3.0), ("hit", "abyss", 1.55, .7, 2.0), ("hit", "core", 3.1, .6, 1.6), ("wind", "outro", 0, .3, 1.6)]
if __name__ == "__main__": main(sys.modules[__name__])
