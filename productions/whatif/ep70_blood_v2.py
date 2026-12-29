"""What If 70 (29 Dec 2026): "What if you were shrunk, and surfed your own blood?"   World: inside the body, one long flight.
Numbers and sources: physics_blood.py. Commands: see episode.py and NIEUWE_STIJL.md."""
import sys
from episode import *
import physics_blood as P
P.check(); NAME = "blood"
N = dict(you="0.0075 mm", wide=f"{P.WIDE:.0f} km", v=f"{round(P.FEEL, -1):.0f} km/s", slow="SLOW", white="2×", lap="1 minute", laps=f"{P.LAPS:,.0f}×")
LINES = [("hook", "What if you were shrunk, and surfed your own blood?", 0),
         ("b1", "Now you're as small as a red blood cell. So that's your surfboard.", .1),
         ("b2", "The heart fires you into the aorta. To you, this tunnel is six kilometres wide.", .1),
         ("b3", "You shoot off at over one metre per second. At your size, that's New York to Washington in just over a second.", .1),
         ("b4", "Then the tunnels shrink, until only one fits through at a time. Hundreds of times slower.", .1),
         ("b5", "And behind you? A white blood cell. Almost twice your size, and it eats intruders.", .15),
         ("b6", "One full lap, back to the heart, takes about a minute.", .1),
         ("b7", "And your blood never stops. Over fourteen hundred laps, every single day.", .2),
         ("outro", "Which what if next? Subscribe for tomorrow's what if.", .35)]
SKIN_L = (255, 206, 170); AMB = (1, .86, .84)
def ASSETS(): A["v"] = Vessel(); A["w"] = white_img(); A["c"] = A["v"].im; A["st"] = Street(5)
def rider(c, x, y, s, t, p, rot=0, col=(224, 36, 42), tilt=.34, splash=True):
    """The Explorer on a red cell."""
    c.save(); c.translate(x, y); c.rotate(rot); c.scale(s, s)
    if splash:
        for i in range(18): q = (t * 1.9 + i * .377) % 1; d = -1 if i % 2 else 1; c.drawCircle(d * (200 + 210 * q), 30 - 170 * q + 260 * q * q + (i % 5) * 9, 15 * (1 - q) + 3, fill((255, 120, 104), 220 * (1 - q)))
    cell(c, 0, 24, 236, tilt, 0, col); c.drawPath(oval(0, 4, 118, 20), fill((70, 0, 14), 110)); explorer(c, p, t, amb=AMB, rim=SKIN_L, rim_a=.95); c.restore()
def surf(name, T, **kw):
    ks = [(k * .55, dict(Lx=-136, Ly=-150 - 70 * (k % 2), Rx=138, Ry=-220 + 80 * (k % 2), lean=10 * (-1) ** k, head=-9 * (-1) ** k, bob=30 + 14 * (k % 2), turn=.5 * (-1) ** k)) for k in range(int(T / .55) + 2)]
    return pose(name, ks, T, {**dict(fLx=-86, fRx=84, bob=30, open=.9, brow=1, lx=.3, ly=-.3, Lx=-136, Ly=-170, Rx=136, Ry=-200), **kw})
def streaks(c, t, v=1.0, n=26, a=120, cx=560, cy=880, col=(255, 236, 224)):
    r = random.Random(9)
    for i in range(n): an = r.uniform(0, 6.283); q = (t * v * r.uniform(1.0, 1.7) + r.random()) % 1; d = 240 + 1050 * q * q; L = 60 + 330 * q; c.drawPath(curve([(cx + math.cos(an) * d, cy + math.sin(an) * d), (cx + math.cos(an) * (d + L), cy + math.sin(an) * (d + L))]), pen(3 + 7 * q, col, a * math.sin(3.14 * q)))
# ---------------------------------------------------------------- shots
def hook_a(c, t, T):
    u = t / T; cam2(c, t, 6, -7 + 12 * u, 1.03 + .04 * u); A["v"].draw(c, t, 9, size=1.25, pulse=1); streaks(c, t, 1.6); rider(c, 500 + 70 * math.sin(t * 2.4), 1500 - 40 * math.sin(t * 3.6), 1.3, t, surf("hk", T)(t), -10 * math.cos(t * 2.4)); c.restore(); solid_text(c, "SURF YOUR", 540, 330, 150, CREAM, fit=860, side=(120, 14, 30), sy=1 + .1 * jolt(t + .02)); solid_text(c, "BLOOD", 540, 500, 190, CORAL, fit=860, side=(110, 6, 24), sy=1 + .1 * jolt(t + .02))
def board_(c, t, T):
    """The cell stands next to you, just as tall. Then it tips over and you are on it."""
    u = t / T; cam2(c, t, 2, 3 - 5 * u, 1.0 + .10 * u, cy=1200); A["v"].draw(c, t, 1.2, bend=(-160, 60), size=.9, near=(150, 34, 50), far=(255, 206, 170)); k = ease((t - 2.35) / .55); j = clamp((t - 2.55) / .5); hop = math.sin(math.pi * j)
    p = pose("bd", [(0, dict(Lx=-96, Ly=-60, Rx=96, Ry=-60, lx=.9)), (.6, dict(Rx=118, Ry=-250, eR=1, head=8, open=.5, brow=1)), (1.7, dict(head=-4, lx=.9)), (2.4, dict(bob=40, Lx=-110, Ly=-60, Ry=-60)), (2.6, dict(bob=0, Lx=-130, Ly=-250, Rx=130, Ry=-250, mouth=1)), (3.1, dict(bob=34, Lx=-136, Ly=-170, Rx=136, Ry=-200, fLx=-86, fRx=84, lx=0))], T)
    S = 1.42; y0 = 1560; c.save(); c.translate(lerp(768, 540, k), lerp(y0 - 208 * S, y0 + 20 * S, k)); c.scale(S, S); cell(c, 0, 0, lerp(212, 236, k), lerp(.94, .36, k), 7 * math.sin(t * 2.1) * (1 - k)); c.restore()
    c.save(); c.translate(lerp(285, 540, ease(j)), y0 - 150 * hop * S); c.scale(S, S); explorer(c, p(t), t, amb=AMB, rim=SKIN_L, rim_a=.95); c.restore()
    a = ease((t - .5) / .3) * (1 - ease((t - 2.2) / .2))
    if a > .01: [c.drawPath(curve([(60, y), (1020, y)]), pen(5, SUNNY, 230 * a, PathEffect=skia.DashPathEffect.Make([20, 16], 0))) for y in (y0 + 6, y0 - 424 * S)]
    c.restore(); num(c, N["you"], "that's how tall you are now", t - .3, 400, CREAM, 180)
def aorta(c, t, T):
    u = t / T; o = ease((t - .15) / .45); cam2(c, t, 3 + 14 * max(0, 1 - abs(t - .4) * 3), 4 - 8 * u, 1.0 + .10 * u); A["v"].draw(c, t, 2.4, cx=540, cy=930, R=1900, bend=(60, -120), size=.34, pulse=1.4, near=(136, 16, 40), far=(255, 176, 130))
    k = 1 + 3.4 * ease((t - .1) / 1.2)                                        # the valve: three leaves swing open and pass the camera
    if k < 4.3:
        for i in range(3):
            c.save(); c.translate(540, 930); c.rotate(i * 120 - 12 + 6 * u); c.scale(k, k); c.translate(0, -560 * o); b = curve([(0, 40), (330, -170), (560, -520), (0, -900), (-560, -520), (-330, -170)], True); solid(c, b, (238, 150, 130), hi=.4, lo=.5); [c.drawPath(curve([(q * 40, 0), (q * 90, -220), (q * 140, -460)]), pen(9, (255, 206, 186), 130)) for q in (-2, -1, 0, 1, 2)]; c.restore()
    v = ease((t - .4) / 1.6); s = lerp(1.7, .30, v); rider(c, 540 + 90 * math.sin(t * 1.6) * (1 - v * .4), lerp(1900, 1120, v), s, t, surf("ao", T, lx=.1, ly=-1)(t), 6 * math.sin(t * 2.2)); c.restore(); num(c, N["wide"], "wide, seen from your size", t - 1.9, 400, SUNNY, 220)
def speed(c, t, T):
    u = t / T; cam2(c, t, 9, 9 - 18 * u, 1.05 + .08 * u, f=17); A["v"].draw(c, t, 17, bend=(260 * math.cos(t * 1.1), -120), size=1.0, pulse=1.5, near=(118, 8, 44), far=(255, 214, 160)); streaks(c, t, 2.6, 60, 200)
    p = pose("sp", [(0, dict(lean=20, Lx=-140, Ly=-120, Rx=130, Ry=-90)), (.9, dict(lean=26, head=-14)), (1.8, dict(lean=18, Ly=-180)), (2.8, dict(lean=26, Ly=-120)), (3.8, dict(lean=20, head=-6))], T, dict(fLx=-104, fRx=92, bob=52, turn=.7, lx=.8, open=1, brow=1, eye=1.12)); rider(c, 500 + 90 * math.sin(t * 1.7), 1500 + 14 * math.sin(t * 31), 1.32, t, p(t), 12 * math.cos(t * 1.7) + 1.4 * math.sin(t * 29)); c.restore(); num(c, N["v"], "that's how fast it feels", t - 2.0, 400, CREAM, 200)
def tight(c, t, T):
    """A capillary from the side: one cell wide. Everything squeezes through in single file."""
    u = t / T; cam2(c, t, 1.5, -5 + 4 * u, 1.05 + .10 * u, cy=1180); c.drawPaint(shade(lin((0, 0), (0, H), [rgb((250, 178, 150)), rgb((226, 120, 116)), rgb((150, 50, 76))]))); r = random.Random(6)
    for i in range(54):                                                       # the body's own cells around the tube
        x = (i % 6) * 250 - 120 + r.uniform(-30, 30) - t * 26; y = (i // 6) * 250 - 60 + r.uniform(-30, 30) ; pts = [(x + math.cos(a / 7 * 6.283) * 140 * r.uniform(.8, 1.08), y + math.sin(a / 7 * 6.283) * 130 * r.uniform(.8, 1.08)) for a in range(7)]; solid(c, curve(pts, True), mix((246, 164, 146), (214, 98, 118), y / H), hi=.24, lo=.2); ball(c, x + 10, y + 6, 40, (196, 84, 130), lo=.2)
    cy = 1190; h = 210; wall = lambda x, s_: cy + s_ * (h + 14 * math.sin(x * .008 + 1.2 * s_) + 8 * math.sin(x * .021 - t * 1.2)); xs = range(-200, 1300, 30); tube_ = poly([(x, wall(x, -1)) for x in xs] + [(x, wall(x, 1)) for x in reversed(xs)])
    c.drawPath(tube_, pen(64, (176, 48, 70))); c.drawPath(tube_, pen(34, (246, 150, 136))); c.drawPath(tube_, shade(lin((0, cy - h), (0, cy + h), [rgb((120, 16, 40)), rgb((226, 96, 84)), rgb((255, 176, 140)), rgb((206, 70, 70)), rgb((92, 8, 34))], [0, .2, .45, .75, 1]))); c.save(); c.clipPath(tube_, True); xo = 540 + 34 * math.sin(t * 1.3) - 40 + 60 * u
    for i in (-2, -1, 1, 2):                                                  # cells folded like parachutes
        x = xo + i * 372 + 14 * math.sin(t * 2 + i); q = 1 + .05 * math.sin(t * 3 + i); b = curve([(x + 130, cy), (x + 86, cy - 158 * q), (x - 40, cy - 192), (x - 116, cy - 150), (x - 34, cy - 60), (x - 14, cy), (x - 34, cy + 60), (x - 116, cy + 150), (x - 40, cy + 192), (x + 86, cy + 158 * q)], True); solid(c, b, (222, 36, 44), light=(-.2, -1), hi=.5, lo=.55); c.drawPath(curve([(x + 40, cy - 146), (x + 92, cy - 70), (x + 104, cy)]), pen(16, (255, 190, 176), 150, MaskFilter=blur(5)))
    p = pose("ti", [(.3, dict(Lx=-100, Ly=-190, Rx=100, Ry=-196, bad=.5)), (1.2, dict(head=8, lid=.5)), (1.8, dict(head=-8, lid=0, ly=-.6)), (2.8, dict(head=6, lx=-.8)), (3.8, dict(head=-6, lx=.6))], T, dict(Lx=-96, Ly=-170, Rx=96, Ry=-170, open=.35, mouth=-.7, brow=.4, sq=.12)); c.translate(xo, cy + 214); w = 1 + .025 * math.sin(t * 5); c.scale(1.07 * w, 1.07 / w); explorer(c, p(t), t, amb=AMB, rim=SKIN_L, rim_a=.95); c.restore(); c.restore()
    num(c, "1 AT A TIME", "in the smallest vessels", t - .9, 400, CREAM, 150) if t < T - 1.75 else num(c, "SLOW", "hundreds of times slower", t - (T - 1.72), 400, CORAL, 220)
def white(c, t, T):
    u = t / T; cam2(c, t, 4 + 5 * u, 6 - 11 * u, 1.04 + .05 * u); A["v"].draw(c, -t * .7, 5, cx=560, cy=820, bend=(-90, -60), size=.9, pulse=1, near=(96, 10, 52), far=(240, 150, 150)); s = lerp(.40, 1.52, ease(t / (T * .82))) * (1 + .03 * math.sin(t * 5)); x, y = lerp(700, 610, u), lerp(760, 960, ease(u)); im = A["w"]
    for i in range(7):                                                        # arms that reach
        a = 2.0 + (i - 3) * .42 + .1 * math.sin(t * 2 + i); L = 300 * s * (1.0 + .24 * math.sin(t * 3.1 + i * 2)); tube(c, (x + math.cos(a) * 190 * s, y + math.sin(a) * 190 * s), (x + math.cos(a) * L, y + math.sin(a) * L), 54 * s, 26 * s, (236, 226, 244))
    glow(c, x, y, 420 * s, (210, 190, 255), .4); c.save(); c.translate(x, y); c.rotate(26 * t); c.drawImageRect(im, skia.Rect.MakeXYWH(-310 * s, -310 * s, 620 * s, 620 * s), MIP, skia.Paint()); c.restore()
    p = pose("wh", [(0, dict(lx=.9, ly=-.9, turn=.3)), (.7, dict(lx=-.2, ly=.2, open=1, Lx=-130, Ly=-210, Rx=130, Ry=-120)), (1.2, dict(Ly=-120, Rx=126, Ry=-214)), (1.7, dict(Ly=-214, Ry=-120, lx=.8, ly=-.9)), (2.2, dict(Ly=-120, Ry=-214)), (2.7, dict(Ly=-214, Ry=-120, lx=-.2, ly=.3)), (3.3, dict(Ly=-120, Ry=-214)), (3.9, dict(Ly=-210, Ry=-120))], T, dict(fLx=-86, fRx=84, bob=30, open=.4, brow=1, eye=1.1)); rider(c, 380 - 40 * u, 1590 + 16 * math.sin(t * 5), 1.18, t, p(t), -8 + 5 * math.sin(t * 4)); c.restore(); num(c, "ALMOST " + N["white"], "your size", t - 1.5, 400, CREAM, 170)
def lap(c, t, T):
    u = t / T; b = max(0, math.sin(t * 6.6)) ** 3; cam2(c, t, 3 + 5 * b, -4 + 7 * u, 1.02 + .08 * u); A["v"].draw(c, t, 4, cx=560, cy=900, bend=(40, -40), size=.9, pulse=1.2, near=(130, 14, 36), far=(255, 206, 150)); glow(c, 600, 900, 760, (255, 150, 110), .7 + .25 * b); s = lerp(.55, 1.18, ease(u * 1.1)); c.save(); c.translate(620, 960); c.rotate(-6); c.scale(s, s); heart(c, t, b); c.restore()
    p = pose("la", [(.3, dict(Rx=120, Ry=-236, eR=1)), (1.0, dict(Lx=-120, Ly=-236, eL=-1, mouth=1)), (2.0, dict(head=8)), (2.6, dict(head=-6))], T, dict(fLx=-80, fRx=78, bob=26, open=.7, brow=.8, lx=.5, ly=-.5)); rider(c, 380 + 30 * math.sin(t * 2), 1610, 1.05, t, p(t), 6 * math.sin(t * 2.6)); c.restore(); num(c, N["lap"], "for one full lap", t - 1.6, 400, CREAM, 180)
def outside(c, t, T):
    """Back at full size: the laps glow through somebody in the street."""
    u = t / T; cam = Cam(0, .95 * M, -3.6 * M + 110 * u, 1180, 1.0, 2 - 4 * u); cam.begin(c); sky(c, (20, 24, 66), (96, 60, 120), (246, 150, 120), 1180); A["st"].draw(c, cam, t, [], fogc=(240, 160, 140)); c.drawPaint(fill((20, 12, 50), 80)); x, y, k = cam.at(0, 0, 0); p = pose("os", [(.4, dict(ly=.9)), (1.4, dict(ly=0, open=.4, brow=1)), (2.4, dict(head=6, mouth=1, open=.1))], T, dict(Lx=-104, Ly=-60, Rx=104, Ry=-60, ly=.6, brow=.5, fLx=-60, fRx=60)); c.save(); c.translate(x, y); c.scale(k * 1.4, k * 1.4); c.drawPath(oval(0, 4, 120, 20), fill((10, 6, 30), 130)); person(c, p(t), t, 3, 3, (.92, .84, .98))
    H0 = (12, -246); routes = ([H0, (-20, -300), (-48, -262), (-86, -236), (-100, -206), (-70, -240), H0], [H0, (30, -300), (52, -262), (86, -236), (100, -206), (72, -240), H0], [H0, (0, -200), (-20, -160), (-30, -90), (-36, -26), (-24, -90), (-10, -170), H0], [H0, (6, -200), (22, -160), (32, -90), (38, -26), (24, -90), (12, -170), H0], [H0, (-6, -300), (-22, -345), (0, -372), (22, -345), (8, -300), H0])
    for i, q in enumerate(routes):
        pa = curve(q); c.drawPath(pa, pen(7, (255, 90, 90), 120, MaskFilter=blur(3))); c.drawPath(pa, pen(2.6, (255, 170, 160), 230)); m = skia.PathMeasure(pa, False); L = m.getLength()
        for j in range(4): d = ((t * .42 + j / 4 + i * .07) % 1) * L; pt = m.getPosTan(d)[0]; pt = pt if hasattr(pt, "x") else m.getPosTan(d)[1]; glow(c, pt.x(), pt.y(), 26, (255, 200, 170), 1); c.drawCircle(pt.x(), pt.y(), 5, fill((255, 246, 236)))
    b = max(0, math.sin(t * 6.6)) ** 3; glow(c, *H0, 80 + 40 * b, (255, 90, 90), .95); c.save(); c.translate(*H0); c.scale(.085 + .012 * b, .085 + .012 * b); heart(c, t, b); c.restore(); c.restore(); c.restore(); num(c, N["laps"], "around your body, every day", t - 1.5, 400, SUNNY, 210)
def outro(c, t, T):
    u = t / T; cam2(c, t, 2, -3 + 5 * u, 1.02 + .04 * u); A["v"].draw(c, t, 3, size=1.0, pulse=1); p = pose("ou", [(.1, dict(Rx=112, Ry=-250, eR=1, mouth=1)), (.5, dict(Rx=134, Ry=-240)), (.85, dict(Rx=106, Ry=-256)), (1.2, dict(Rx=134, Ry=-240, head=-6)), (1.6, dict(Rx=108, Ry=-252, head=4))], T, dict(brow=.6, Lx=-126, Ly=-130, fLx=-80, fRx=80, bob=20)); rider(c, 540 + 30 * math.sin(t * 1.6), 1530, 1.3, t, p(t), 5 * math.sin(t * 2)); c.restore(); ending(c, t)
def shots(at, total):
    s = {k: x[0] for k, x in at.items()}
    return [(0, hook_a), (s["b1"], board_), (s["b2"], aorta), (s["b3"], speed), (s["b4"], tight), (s["b5"], white), (s["b6"], lap), (s["b7"], outside), (s["outro"], outro)]
FX = [("wind", "hook_a", 0, .7, 2.4), ("hit", "hook_a", 0, .6, 1.6), ("hit", "board_", .55, .4, 1.2), ("hit", "aorta", .15, .8, 2.0), ("wind", "aorta", .2, .6, 2.4), ("wind", "speed", 0, .9, 3.0), ("hit", "speed", 2.0, .4, 1.4), ("hit", "tight", .9, .4, 1.2), ("wind", "white", 0, .5, 2.0), ("hit", "white", 1.5, .6, 1.6), ("hit", "lap", .2, .5, 1.2), ("hit", "lap", 1.15, .5, 1.2), ("hit", "outside", 1.5, .4, 1.2), ("wind", "outro", 0, .3, 1.2)]
if __name__ == "__main__": main(sys.modules[__name__])
