"""What If 59, remade in the new picture (kit2.py + worlds.py, 29 Dec 2026): "What if the Moon stopped moving and fell to Earth?"
World: deep space, cut against street level. Every number is the old episode's own, imported from physics_moon_stops.py.
Commands as in ep11_trench_v2.py: say | plan | stills 0.5,1.2 | render out.mp4 | sound out.mp4
Words: the old lines, without the spoken list of assumptions (now one line on screen), plus one sentence that says why the Moon
breaks ("The near side is pulled harder than the far side", the old card's own line)."""
import math, os, re, subprocess, sys
import numpy as np
from kit2 import *
from worlds import *
import physics_moon_stops as P
D = os.environ.get("WN", "/tmp/claude-0/wn") + "/moon"; VOICE = ("am_michael", 1.15); DAY = 86400.0
T_TOUCH = P.t_to(P.TOUCH) / DAY; T_HALF = P.t_to(P.HALF) / DAY; ROCHE = P.roche1(); LEFT = (P.t_to(P.TOUCH) - P.t_to(ROCHE)) / 60; V_HIT = P.v_at(P.TOUCH)
E_HIT = P.G * P.M_E * P.M_M * (1 / P.TOUCH - 1 / P.R0); BOIL = E_HIT / P.ocean_boil(0)
def r_at(days):
    lo, hi = P.TOUCH, P.R0
    for _ in range(60): m = (lo + hi) / 2; lo, hi = (m, hi) if P.t_to(m) > days * DAY else (lo, m)
    return lo
R1 = r_at(1.0); N = dict(far=f"{P.R0 / 1e3:,.0f} km", day1=f"{round((P.R0 - R1) / 1e3, -2):,.0f} km", jet=f"{P.v_at(R1) * 3.6:,.0f} km/h", half=f"{T_HALF:.1f}", rest=f"{(T_TOUCH - T_HALF) * 24:.0f} h", tide=f"{(P.R0 / P.HALF) ** 3:.0f}×",
                         roche=f"{round(ROCHE / 1e3, -2):,.0f} km", left=f"{LEFT:.0f} min", hit=f"{T_TOUCH:.1f} days", v=f"{V_HIT / 1e3:.1f} km/s", lp=f"{P.LON_PAR_KM * 1e3 / V_HIT:.0f} s", boil=f"{round(BOIL, -2):,.0f}×")
LINES = [("hook", "What if the Moon stopped moving, and fell to Earth?", 0),
         ("s0a", "It's three hundred eighty-four thousand kilometres away. On day one, it falls only ten thousand.", 0),
         ("s0b", "But it's already as fast as a jet airliner.", 0),
         ("s1a", "After almost four days, it's halfway.", 0), ("s1b", "The tides pull eight times harder.", .15), ("s1c", "And the second half takes just twenty-one hours.", 0),
         ("s2a", "Eighteen thousand kilometres out, Earth's tides start tearing the Moon apart.", 0), ("s2b", "The near side is pulled harder than the far side.", 0), ("s2c", "Twenty-two minutes left.", .35),
         ("s3a", "Four point eight days after it stopped, it hits.", .75), ("s3b", "Almost ten kilometres per second. London to Paris in thirty-five seconds.", 0),
         ("s4", "The twist: the crash releases about a thousand times the energy it takes to boil every ocean on Earth.", .35),
         ("outro", "Which what if next? Subscribe for tomorrow's what if.", .35)]
LEAD, GAP = .08, .14
def dur(p): return float(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", p]))
def plan():
    t = 0; at = {}
    for k, _, hold in LINES: L = dur(f"{D}/v/{k}.wav"); at[k] = (t, t + LEAD, L); t += LEAD + L + GAP + hold
    return at, round(t * FPS) / FPS

A = {}; FIRE = (255, 132, 54); SPACE = (.96, .95, 1.0)
def assets():
    if A: return
    A["moon"] = moon_tex(); A["moonW"] = moon_tex(light=(-.35, .55, .75), warm=(1.0, .86, .72), amb=.16); A["earth"] = earth_tex(1500, 34, 2); A["earthS"] = earth_tex(700, 20, -20); A["dead"] = earth_tex(1500, 34, 2, dead=1.0)
    A["st"] = Stars(); A["br"] = Broken(64, 8, 90); A["brS"] = Broken(40, 5, 90); A["deb"] = Debris(18, 2, 102); A["deb2"] = Debris(34, 6, 98, speed=(700, 1500), size=(4, 15))
    A["c1"] = skyline(3, h=700, lo=.35, hi=.8, col=(92, 74, 110), win=6, bw=(46, 96), lit_=.22); A["c2"] = skyline(5, h=980, lo=.3, hi=.86, col=(58, 50, 88), win=8, bw=(80, 150)); A["c3"] = skyline(9, h=900, lo=.16, hi=.5, col=(30, 28, 58), win=11, bw=(130, 230), lit_=.4)
    A["d2"] = skyline(15, w=2000, h=1100, lo=.35, hi=.8, col=(66, 78, 112), win=9, bw=(100, 170), rim=(200, 220, 240)); A["d3"] = skyline(19, w=2000, h=900, lo=.4, hi=.7, col=(40, 50, 82), win=13, bw=(190, 270), rim=(200, 220, 240), lit_=.4)
def num(c, txt, sub, t, y=430, col=CREAM, size=190, x=540, fit=880, sub2=None):
    """The fixed number read-out: letters that land, one line under them."""
    k = spring(t, 2.6, .42) if t > 0 else 0
    if k <= .01: return
    solid_text(c, txt, x, y, size, col, fit=fit, sx=k, sy=k * (1 + .08 * jolt(t)))
    if sub: small(c, sub, x, y + 92, 66, w="ExtraBold", a=ease((t - .12) / .2), fit=fit)
    if sub2: small(c, sub2, x, y + 160, 50, a=ease((t - .2) / .2), fit=fit)
_p = {}
def pose(name, ks, T, start=None):
    if name not in _p: _p[name] = Pose(ks, T + .5, start)
    return _p[name]
def cam2(c, t, amp=0, roll=0, zoom=1.0, cx=540, cy=900, f=13):
    c.save(); dx, dy = amp * math.sin(t * f * 2.1 + 1) + amp * .5 * math.sin(t * 41), amp * math.sin(t * f * 2.7) + amp * .5 * math.sin(t * 37 + 2)
    c.translate(cx + dx, cy + dy); c.rotate(roll + amp * .02 * math.sin(t * 19)); k = zoom * 1.05; c.scale(k, k); c.translate(-cx, -cy)
def dusk(c, hot=0.0):
    c.drawPaint(shade(lin((0, -100), (0, 1500), [rgb(mix((20, 18, 58), (52, 12, 26), hot)), rgb(mix((90, 46, 108), (150, 34, 34), hot)), rgb(mix((236, 122, 96), (255, 128, 50), hot)), rgb(mix((255, 196, 130), (255, 220, 130), hot))], [0, .42, .8, 1])))
def roof(c, y, x0=-100, x1=1200):
    c.drawRect(skia.Rect.MakeLTRB(x0, y, x1, H + 200), shade(lin((0, y), (0, y + 420), [rgb((66, 56, 92)), rgb((26, 24, 52)), rgb((14, 14, 34))], [0, .25, 1]))); c.drawRect(skia.Rect.MakeLTRB(x0, y - 26, x1, y + 6), fill((108, 84, 116))); c.drawRect(skia.Rect.MakeLTRB(x0, y - 26, x1, y - 18), fill((255, 184, 130)))
    for x in range(int(x0), int(x1), 150): c.drawRect(skia.Rect.MakeLTRB(x, y + 60, x + 3, H + 200), fill((10, 10, 28), 120))
def doom(c, t, mx, my, mr, crack, hot, gap=0, y=1560, layers=(1330, 1420, 1610), zoom=1.0, img="moonW", debris=1.0, hide=False):
    """The street-level picture: a Moon far too big behind a city at dusk."""
    dusk(c, hot); A["st"].draw(c, t, a=.6 * (1 - hot)); glow(c, mx, my, mr * 1.75, mix((255, 170, 120), FIRE, hot), .75)
    if gap > 0: A["br"].draw(c, A[img], mx, my, mr, crack, gap, t)
    else: A["br"].draw(c, A[img], mx, my, mr, crack, 0, t)
    c.drawRect(skia.Rect.MakeLTRB(-200, my - mr, W + 200, layers[0]), shade(lin((0, my + mr * .1), (0, layers[0]), [rgb((255, 150, 100), 0), rgb(mix((255, 168, 116), (255, 140, 60), hot), 150)])))
    if debris: A["deb"].draw(c, t, debris)
    strip(c, A["c1"], mx * .1 + 480, layers[0], zoom); c.drawRect(skia.Rect.MakeLTRB(-200, layers[0] - 330, W + 200, layers[0] + 40), shade(lin((0, layers[0] - 330), (0, layers[0]), [rgb((255, 170, 120), 0), rgb((255, 150, 104), 120)])))
    strip(c, A["c2"], mx * .2 + 420, layers[1], zoom * 1.05); strip(c, A["c3"], mx * .3 + 400, layers[2] + 60, zoom * 1.1)

# ---------------------------------------------------------------- shots
def hook_a(c, t, T):
    u = t / T; r = 470 + 120 * u ** 1.3; my = 560 + 90 * u
    cam2(c, t + 2, 6 + 10 * u, 1.5 - 3 * u, 1.0 + .06 * u); doom(c, t + 1.2, 560, my, r, .55 + .45 * u, .35 + .35 * u, layers=(1290, 1400, 1640))
    roof(c, 1500); cam = Cam(y=0, hor=1500, z=-F * 1.45); p = pose("ha", [(0, dict(head=-6)), (.25, dict(Lx=-130, Ly=-240, Rx=130, Ry=-240, eL=-1, eR=1, lean=-4))], T, dict(Lx=-104, Ly=-150, Rx=104, Ry=-150))
    stand(c, cam, -130, 0, 0, p(t), t, amb=(.86, .66, .72), rim=(255, 190, 130), rim_a=.95, back=True); c.restore()
    k = clamp((t - .5) / .15)
    if k > 0: solid_text(c, "What if", 540, 330, 140, CREAM, alpha=k); solid_text(c, "THE MOON", 540, 500, 190, CREAM, alpha=k, fit=900, sy=1 + .1 * jolt(t - .5))
def hook_b(c, t, T):
    u = ease(t / T); cam2(c, t, 3, -4 + 3 * u, 1.0); c.drawPaint(fill((3, 4, 14))); A["st"].draw(c, t, dy=-t * 160, streak=46)
    globe(c, A["earth"], 540, 1560 - 90 * u, 560 + 90 * u); glow(c, 540, 1010 + 40 * u, 420, FIRE, .5)
    A["br"].draw(c, A["moon"], 540, 720 + 130 * u, 320 + 20 * u, .5 + .5 * u, .02 + .10 * u, t); A["deb2"].draw(c, t, .8); c.restore()
    solid_text(c, "FELL", 540, 400, 250, CORAL, sy=1 + .14 * jolt(t), dirn=(.2, 1)); small(c, "to Earth?", 540, 492, 78, w="ExtraBold")
# the gap between the two surfaces is to scale, the sizes of the discs are not
M_Y, E_Y, ER, MR = 530.0, 1330.0, 140.0, 64.0; T_Y = E_Y - ER - MR
def sy(r): return T_Y - (T_Y - M_Y) * (r - P.TOUCH) / (P.R0 - P.TOUCH)
def lane(c, t, r, tail=0.0, ghost=0.0):
    c.drawPaint(shade(rad((540, 1500), 1600, [rgb((24, 44, 98)), rgb((8, 12, 38)), rgb((3, 4, 16))], [0, .5, 1]))); A["st"].draw(c, t)
    for i in range(0, 31): y = lerp(M_Y, E_Y - ER - 8, i / 30); c.drawRect(skia.Rect.MakeLTRB(537, y, 543, y + 12), fill((170, 196, 240), 110))
    globe(c, A["earthS"], 540, E_Y, ER)
    if ghost: c.drawCircle(540, M_Y, MR, pen(2.5, SUNNY, 230 * ghost, PathEffect=skia.DashPathEffect.Make([7, 5], 0)))
    if tail: c.drawPath(poly([(540 - MR, sy(r)), (540 + MR, sy(r)), (540, sy(r) - tail)]), shade(lin((0, sy(r)), (0, sy(r) - tail), [rgb(FIRE, 230), rgb(FIRE, 0)]), BlendMode=skia.BlendMode.kScreen))
    globe(c, A["moon"], 540, sy(r), MR, (255, 240, 210), .5)
def stop(c, t, T):
    """The Moon races sideways, then stops dead."""
    s = .95; x = lerp(-420, 540, outq(clamp(t / s))); cam2(c, max(0, t - s), 16 * math.exp(-6 * max(0, t - s)) if t > s else 0, 0, 1 + .05 * t / T); c.drawPaint(fill((3, 4, 14))); A["st"].draw(c, t, dx=-min(t, s) * 260)
    globe(c, A["earthS"], 540, 1530, 190)
    if t < s:
        for i in range(9): y = 860 - 230 + i * 58; c.drawPath(curve([(x - 300 - 80 * (i % 3), y), (x - 900, y)]), pen(6, (200, 220, 255), 120 * (1 - t / s)))
    globe(c, A["moon"], x, 860, 270, (220, 226, 255), .25); c.restore(); num(c, N["far"], "away from us", t - .55, 410, CREAM, 170)
def day1(c, t, T):
    e = ease((t - .25) / 1.5); r = lerp(P.R0, R1, e); z = (1 + 1.5 * ease(t / (T * .55))) * (1 + .13 * t / T); c.save(); c.translate(540, lerp(M_Y, 850, ease(t / (T * .55)))); c.scale(z, z); c.translate(-540, -M_Y); lane(c, t, r, ghost=ease(t / .3))
    y0, y1 = sy(P.R0), sy(r); [c.drawPath(curve([(612, y), (650, y)]), pen(3, SUNNY)) for y in (y0, y1)]; c.drawPath(curve([(640, y0), (640, y1)]), pen(3, SUNNY)); c.restore()
    num(c, "−" + N["day1"], "after day 1", t - .3, 400, SUNNY, 150, fit=860); small(c, "gap to scale, sizes not", 540, 1525, 36, a=.9)
def plane(c, k=1.0):
    solid(c, poly([(-215, -20), (-262, -120), (-222, -120), (-150, -22)]), CORAL); b = skia.Path(); b.moveTo(-250, -8); b.cubicTo(-200, -34, -100, -40, 150, -40); b.cubicTo(230, -40, 262, -14, 262, 2); b.cubicTo(250, 24, 200, 28, 120, 28); b.lineTo(-100, 28); b.cubicTo(-180, 24, -230, 8, -250, -8); b.close(); solid(c, b, (236, 240, 248), light=(-.1, -1)); c.save(); c.clipPath(b, True); c.drawRect(skia.Rect.MakeLTRB(-260, 8, 270, 16), fill(CORAL)); c.restore()
    for i in range(17): c.drawPath(rrect(-150 + i * 20, -20, -141 + i * 20, -7, 3), fill((40, 60, 100)))
    c.drawPath(poly([(208, -28), (238, -20), (244, -10), (208, -12)]), fill((40, 60, 100))); solid(c, poly([(30, 8), (-90, 96), (-130, 96), (-50, 8)]), (196, 204, 220)); solid(c, rrect(-46, 40, 26, 72, 15), (120, 130, 160)); solid(c, poly([(-200, -8), (-262, 22), (-236, 24), (-160, -4)]), (196, 204, 220))
def jet(c, t, T):
    u = t / T; cam2(c, t, 3, -3 + 2 * u, 1.02); c.drawPaint(shade(lin((0, 0), (0, H), [rgb((10, 14, 48)), rgb((44, 62, 134)), rgb((240, 158, 130))], [0, .6, 1]))); A["st"].draw(c, t, dx=-t * 300, a=.7)
    globe(c, A["moon"], 610 - 70 * u, 1010, 520, (255, 226, 200), .4)
    for i in range(16):
        x = ((i * 331 - t * (700 + 40 * (i % 5))) % 1700) - 300; y = 1420 + (i * 97) % 420; c.drawPath(oval(x, y, 210, 52), skia.Paint(AntiAlias=True, Color=rgb(mix((255, 214, 196), (150, 130, 190), (y - 1420) / 420), 170), MaskFilter=blur(26)))
    for i in range(8): y = 640 + i * 105; x = ((i * 413 - t * 2600) % 1700) - 300; c.drawPath(curve([(x, y), (x + 260, y)]), pen(5, (255, 255, 255), 90))
    c.save(); c.translate(lerp(330, 600, ease(u)), 1130 + 10 * math.sin(t * 3)); c.rotate(-5 + 1.5 * math.sin(t * 2)); c.scale(1.35, 1.35); plane(c); c.restore(); c.restore(); num(c, N["jet"], "after one day", t - .1, 400, CORAL, 180)
def half_a(c, t, T):
    e = ease(t / (T * .75)); d = lerp(1.0, T_HALF, e); r = P.R0 if d <= 0 else r_at(d); c.save(); c.translate(540, sy(P.HALF)); z = 1 + .07 * t / T; c.scale(z, z); c.translate(-540, -sy(P.HALF)); lane(c, t, r, tail=60 + 50 * e)
    if e > .9: a = 255 * ease((t - T * .68) / .2); c.drawPath(curve([(640, sy(P.HALF)), (1010, sy(P.HALF))]), pen(5, SUNNY, a))
    c.restore(); solid_text(c, f"day {d:.1f}", 540, 370, 170, SUNNY); small(c, "halfway down", 835, sy(P.HALF) - 24, 56, a=ease((t - T * .68) / .2), w="ExtraBold", fit=400); small(c, "gap to scale, sizes not", 540, 1525, 36, a=.9)
def flood(c, t, T):
    u = t / T; e = ease(u * 1.1); cam2(c, t, 4 + 4 * u, 2 - 3 * u, 1.0 + .05 * u); c.drawPaint(shade(lin((0, 0), (0, 1400), [rgb((22, 32, 66)), rgb((74, 104, 142)), rgb((196, 206, 206))]))); globe(c, A["moon"], 760, 740, 215, (220, 236, 255), .5)
    strip(c, A["d2"], 460, 1500); lv = lerp(1520, 1130, e); water(c, lv - 30, t, (52, 104, 124), (150, 206, 206), 12, seed=1)
    strip(c, A["d3"], 700, 1900, .92); f = water(c, lv + 130, t * 1.1, (30, 78, 100), (112, 180, 186), 20, seed=4)
    y = f(330); c.save(); c.translate(330, y - 22); c.rotate(.5 * math.degrees(math.atan2(f(420) - f(240), 180))); c.scale(1.5, 1.5); solid(c, poly([(-150, -30), (150, -30), (112, 42), (-112, 42)]), CREAM, light=(-.2, -1)); c.drawRect(skia.Rect.MakeLTRB(-142, -18, 142, -8), fill(CORAL)); c.restore()
    p = pose("fl", [(0, dict(brow=1)), (.5, dict(Rx=112, Ry=-262, eR=1, open=.8, lean=5)), (1.1, dict(lean=-6, Lx=-120, Ly=-170))], T, dict(open=.6, brow=.8, Lx=-126, Ly=-130)); c.save(); c.translate(330, y - 60); c.scale(.92, .92); c.clipRect(skia.Rect.MakeLTRB(-400, -700, 400, -12)); explorer(c, p(t), t, amb=(.86, .9, .94), rim=(210, 236, 255)); c.restore()
    water(c, lv + 370, t * 1.25, (18, 54, 78), (90, 156, 168), 26, seed=8)
    for i in range(20): q = (t * 1.3 + i * .37) % 1; x = 620 + (i * 71) % 420; c.drawCircle(x + 60 * (q - .5), lv + 90 - 260 * q + 330 * q * q, 5 + (i % 4) * 2, fill((240, 250, 250), 210 * (1 - q)))
    c.restore(); num(c, N["tide"], "stronger tides", t - .05, 440, CORAL, 300)
def half_b(c, t, T):
    e = clamp(t / (T - .35)); d = lerp(T_HALF, T_TOUCH - .02, e); r = r_at(d); v = P.v_at(r) / V_HIT; cam2(c, t, 8 * v, 0, 1.0); lane(c, t, r, tail=90 + 330 * v); c.restore()
    solid_text(c, N["rest"], 540, 360, 210, CORAL, sy=1 + .1 * jolt(t)); small(c, "for the second half", 540, 446, 64, w="ExtraBold"); small(c, f"{P.v_at(r) * 3.6:,.0f} km/h", 820, clamp(sy(r) + 18, 560, 1330), 60, SUNNY, "ExtraBold")
def tear_a(c, t, T):
    u = t / T; cam2(c, t, 3 + 9 * ease(u), 3 - 4 * u, 1 + .10 * u); c.drawPaint(fill((3, 4, 14))); A["st"].draw(c, t, dy=-t * 40); globe(c, A["earth"], 540, 2130 - 60 * u, 760, a=.7); glow(c, 540, 1080, 620, FIRE, .25 + .45 * u)
    A["br"].draw(c, A["moon"], 540, 900, 400, ease(u * 1.3), max(0, u - .52) * .42, t, stretch=.10 * ease(u)); 
    if u > .5: A["deb2"].draw(c, t, ease((u - .5) * 3) * .8)
    c.restore(); num(c, N["roche"], "from Earth's centre", t - .05, 340, CREAM, 170)
def arrow(c, x, y, L, w, col, a=1.0):
    c.drawPath(poly([(x - w / 2, y), (x + w / 2, y), (x + w / 2, y + L), (x + w * 1.25, y + L), (x, y + L + w * 1.5), (x - w * 1.25, y + L), (x - w / 2, y + L)]), skia.Paint(AntiAlias=True, Color=rgb((0, 0, 10), 130 * a), MaskFilter=blur(10))); solid(c, poly([(x - w / 2, y), (x + w / 2, y), (x + w / 2, y + L), (x + w * 1.25, y + L), (x, y + L + w * 1.5), (x - w * 1.25, y + L), (x - w / 2, y + L)]), col, light=(-1, 0))
def tear_b(c, t, T):
    e = ease(t / (T * .8)); s = .02 + .20 * e; cam2(c, t, 2 + 4 * e, 0, 1.0); c.drawPaint(fill((4, 6, 20))); A["st"].draw(c, t); globe(c, A["earth"], 540, 2260, 800, a=.7); glow(c, 540, 1130, 420, FIRE, .5 * e)
    A["br"].draw(c, A["moon"], 540, 850, 300, .3 + .7 * e, 0, t, stretch=s); b = 1 + .08 * math.sin(t * 9)
    a1 = spring(t - .1, 2.4, .5) if t > .1 else 0; a2 = spring(t - 1.3, 2.4, .5) if t > 1.3 else 0
    if a1 > .02: arrow(c, 540, 1030, 190 * a1 * b, 74 * a1, CORAL); small(c, "near side", 262, 1190, 58, w="ExtraBold"); small(c, "PULLED HARD", 262, 1250, 48, CORAL, "Black")
    if a2 > .02: arrow(c, 540, 560, 50 * a2 * b, 38 * a2, SUNNY); small(c, "far side", 225, 540, 58, w="ExtraBold"); small(c, "pulled less", 225, 600, 50, SUNNY, "Bold")
    c.restore(); solid_text(c, "IT RIPS", 540, 350, 190, CREAM, sx=1, sy=1 + .1 * jolt(t))
def left(c, t, T):
    u = t / T; cam2(c, t, 9 + 9 * u, -2 + 3 * u, 1.04 + .08 * u); doom(c, t, 540, 640, 560 + 60 * u, 1, .8, gap=.05 + .06 * u, layers=(1270, 1380, 1640), debris=1.0); roof(c, 1450)
    cam = Cam(y=0, hor=1450, z=-F * 1.25); p = pose('lf', [(0, dict(lean=3)), (.3, dict(Lx=-92, Ly=-215, Rx=92, Ry=-215, eL=-1, eR=1, lean=-4, open=.9)), (1.0, dict(lean=4, head=6))], T, dict(brow=1, open=.6, eye=1.12, Lx=-100, Ly=-170, Rx=100, Ry=-170)); stand(c, cam, 0, 0, 0, p(t), t, amb=(.92, .74, .74), rim=(255, 190, 130), rim_a=.95)
    c.restore(); s = max(0, LEFT * 60 - t * 24); solid_text(c, f"{int(s // 60)}:{int(s % 60):02d}", 540, 480, 270, CREAM, side=(110, 20, 16)); small(c, "minutes left", 540, 575, 68, w="ExtraBold")
def hit_a(c, t, T):
    h = T * .52; u = clamp(t / h); q = t - h; cam2(c, t, 5 if q < 0 else 34 * math.exp(-2.2 * q) + 5, -5, 1.0); c.drawPaint(fill((3, 4, 14))); A["st"].draw(c, t); R = 900; ex, ey = 540, 1900; globe(c, A["earth"], ex, ey, R, a=.8)
    d = lerp(520, 0, u ** 1.4) if q < 0 else -90 * outq(q * .9); mx, my = 600 + d * .25, ey - R - 250 * .72 - d
    if q < .9: glow(c, mx, my + 130, 560, FIRE, .7); c.saveLayerAlpha(None, int(255 * clamp(1 - q * 2.2))); A["brS"].draw(c, A["moon"], mx, my, 250, 1, .10 + .14 * u + max(0, q) * 1.1, t); c.restore()
    if q > 0:
        ix, iy = 590, ey - R + 20; e = outq(q * .8); c.save(); clip = oval(ex, ey, R); c.save(); c.clipPath(clip, True)
        for k, al in ((1.0, 255), (.82, 170), (.6, 110)): c.drawPath(oval(ix, iy + 60 * e, 900 * e * k, 620 * e * k), pen(46 * (1 - e * .5), mix((255, 240, 200), FIRE, 1 - k + .2), al * clamp(1.7 - q), MaskFilter=blur(14)))
        c.translate(ix, iy + 40 * e); c.scale(1, .72); c.drawCircle(0, 0, 640 * e + 1, shade(rad((0, 0), 640 * e + 1, [rgb((255, 246, 214)), rgb((255, 150, 50), 245), rgb((214, 60, 16), 150), rgb((190, 40, 10), 0)], [0, .4, .75, 1]))); c.restore()
        for i in range(46):
            r = random.Random(i); an = math.radians(-90 + r.uniform(-78, 78)); v = r.uniform(420, 1250); s_ = outq(q * .55) * v; px, py = ix + math.cos(an) * s_, iy + math.sin(an) * s_ + 130 * q * q; L = 70 + 160 * math.exp(-2 * q); w = r.uniform(4, 15)
            c.drawPath(poly([(px - w * math.sin(an), py + w * math.cos(an)), (px + w * math.sin(an), py - w * math.cos(an)), (px - math.cos(an) * L, py - math.sin(an) * L)]), shade(lin((px, py), (px - math.cos(an) * L, py - math.sin(an) * L), [rgb((255, 220, 140)), rgb((255, 80, 20), 0)]), BlendMode=skia.BlendMode.kScreen)); c.drawCircle(px, py, w, fill((255, 238, 200)))
        glow(c, ix, iy, 1000 * (1 + q * .3), (255, 214, 150), clamp(1.3 - q * .5)); c.restore(); c.drawPaint(fill((255, 250, 236), 255 * math.exp(-7 * q)))
    c.restore()
    if q < 0: solid_text(c, f"day {lerp(T_TOUCH - .004, T_TOUCH, u):.1f}", 540, 350, 190, CREAM)
    else: solid_text(c, "IMPACT", 540, 370, 230, CORAL, fit=900, sy=1 + .12 * jolt(q)); small(c, f"after {N['hit']}", 540, 470, 68, w="ExtraBold", a=ease((q - .2) / .2))
def big_ben(c, col): solid(c, rrect(-34, -470, 34, 0, 2), col, light=(-1, 0)); solid(c, rrect(-44, -520, 44, -420, 3), lite(col, .08), light=(-1, 0)); solid(c, poly([(-44, -520), (44, -520), (12, -610), (0, -690), (-12, -610)]), col, light=(-1, 0)); c.drawCircle(0, -470, 30, fill((255, 236, 180))); c.drawPath(curve([(0, -492), (0, -470), (14, -462)]), pen(5, NAVY)); [c.drawRect(skia.Rect.MakeLTRB(-22 + i * 18, -400, -14 + i * 18, -20), fill(dark(col, .4), 150)) for i in range(3)]
def eiffel(c, col):
    p = skia.Path(); p.moveTo(-150, 0); p.cubicTo(-90, -130, -34, -330, -9, -640); p.lineTo(9, -640); p.cubicTo(34, -330, 90, -130, 150, 0); p.lineTo(88, 0); p.cubicTo(66, -110, -66, -110, -88, 0); p.close(); solid(c, p, col, light=(-1, 0)); c.save(); c.clipPath(p, True)
    y = 0
    while y > -620: h = 26 + 60 * (1 + y / 640); w_ = 160 * (1 + y / 660) ** 1.5 + 8; [c.drawPath(curve(q), pen(3.4, (255, 176, 120), 150)) for q in ([(-w_, y), (w_ * .8, y - h)], [(w_, y), (-w_ * .8, y - h)])]; y -= h
    c.restore(); solid(c, rrect(-84, -196, 84, -176, 3), lite(col, .1)); solid(c, rrect(-46, -346, 46, -330, 3), lite(col, .1)); c.drawPath(curve([(0, -640), (0, -720)]), pen(6, col))
def streak(c, t, T):
    """A piece of the Moon at impact speed: 344 km while the clock runs 35 seconds."""
    a, b = T * .40, T * .93; u = clamp((t - a) / (b - a)); cam2(c, t, 4 + 14 * (0 < u < 1), 0, 1.02); dusk(c, .75); A["deb"].draw(c, t, .9)
    strip(c, A["c1"], 500, 1460, .8, tint=((120, 30, 40), .35)); c.drawRect(skia.Rect.MakeLTRB(-100, 1418, W + 100, H + 200), shade(lin((0, 1418), (0, 1700), [rgb((58, 22, 42)), rgb((26, 12, 30))])))
    for x, f, nm in ((200, big_ben, "London"), (845, eiffel, "Paris")): c.save(); c.translate(x, 1420); c.scale(.92, .92); f(c, (96, 60, 78)); c.restore(); small(c, nm, x, 1498, 60, w="ExtraBold")
    x = lerp(-160 if u <= 0 else 200, 850, u); y = 700 - 60 * math.sin(u * math.pi)
    if u > 0:
        L = 760 * min(1, u * 3); c.drawPath(poly([(x, y - 62), (x, y + 62), (x - L, y + 26)]), shade(lin((x, 0), (x - L, 0), [rgb((255, 236, 170)), rgb((255, 120, 40), 190), rgb((255, 60, 20), 0)], [0, .3, 1]), BlendMode=skia.BlendMode.kScreen, MaskFilter=blur(8))); glow(c, x, y, 420, FIRE, .9)
        c.save(); c.translate(x, y); c.rotate(t * 130); c.scale(96, 96); q = poly([(-1, -.3), (-.72, -.78), (-.3, -.98), (.3, -.85), (.72, -.62), (.95, -.2), (.86, .5), (.35, .92), (-.15, .98), (-.7, .7), (-.95, .2)]); c.save(); c.clipPath(q, True); c.drawImageRect(A["moon"], skia.Rect.MakeXYWH(-1.5, -1.3, 4.4, 4.4), MIP, skia.Paint()); c.restore(); c.drawPath(q, pen(.07, (255, 150, 60), 230, MaskFilter=blur(.03))); c.restore()
    c.restore()
    if t < a: num(c, N["v"], "at impact", t, 400, CREAM, 210)
    else: solid_text(c, f"{P.LON_PAR_KM * 1e3 / V_HIT * u:.0f} s", 540, 400, 230, SUNNY); small(c, "London to Paris", 540, 495, 66, w="ExtraBold")
def boil(c, t, T):
    e = ease((t - .5) / (T * .42)); u = t / T; cam2(c, t, 3 + 5 * e, -4 + 6 * u, 1.0 + .06 * u); c.drawPaint(fill((3, 4, 14))); A["st"].draw(c, t); x, y, r = 540, 1040, 440
    if e > 0: glow(c, x, y, r * 2.1, FIRE, .65 * e)
    globe(c, A["earth"], x, y, r, mix((110, 180, 255), (255, 120, 50), e), .6, rot=-6 * u)
    if e > 0: c.save(); cl = skia.Path(); cl.addPath(oval(x + 60, y - r, r * 2.35 * e)); c.clipPath(cl, True); globe(c, A["dead"], x, y, r, None, rot=-6 * u); c.restore()
    if 0 < e < 1: c.save(); c.clipPath(oval(x, y, r), True); c.drawPath(oval(x + 60, y - r, r * 2.35 * e), pen(30, (255, 236, 190), 230, MaskFilter=blur(11))); c.restore()
    for i in range(120):                                                       # the seas leave as steam, wisps straight outward
        rr = random.Random(i); an = rr.uniform(0, 6.283); b0 = .6 + rr.random() * T * .62; q = (t - b0) / 1.7
        if 0 < q < 1: d = r * (.93 + .42 * outq(q)); L = 60 + 170 * q; wd = 16 + 34 * q; c.save(); c.translate(x + math.cos(an) * d, y + math.sin(an) * d); c.rotate(math.degrees(an) + 14 * math.sin(t * 2 + i)); c.drawPath(oval(0, 0, L, wd), skia.Paint(AntiAlias=True, Color=rgb((255, 236, 222), 54 * math.sin(q * math.pi)), MaskFilter=blur(25))); c.restore()
    c.restore(); k = clamp((t - T * .22) / (T * .33)); n = 10 ** (3 * ease(k))
    if t > T * .18: v = round(n, -2) if n > 950 else (round(n, -1) if n > 100 else round(n)); solid_text(c, f"≈{v:,.0f}×" if k >= 1 else f"{v:,.0f}×", 540, 380, 230, CORAL if k >= 1 else CREAM, fit=900, sy=1 + (.12 * jolt(t - T * .55) if k >= 1 else 0)); small(c, "the energy to boil every ocean", 540, 478, 62, w="ExtraBold", fit=900)
def outro(c, t, T):
    u = t / T; cam2(c, t, 1.5, 3 - 4 * u, 1.0 + .04 * u); c.drawPaint(fill((3, 4, 14))); A["st"].draw(c, t, dx=t * 20); glow(c, 760, 1420, 850, FIRE, .5); globe(c, A["dead"], 760, 1420, 380, (255, 120, 50), .7, rot=t * 3)
    r = random.Random(4)
    for i in range(170): an = r.uniform(0, 6.283) + t * .12; d = r.uniform(480, 740); px, py = 760 + math.cos(an) * d, 1420 + math.sin(an) * d * .30 - (math.cos(an) * d) * .18; hid = math.sin(an) < 0 and math.hypot(px - 760, py - 1420) < 380; s_ = r.uniform(3, 14); hid or c.drawPath(poly([(px - s_, py), (px, py - s_ * .8), (px + s_, py - 2), (px + s_ * .3, py + s_)]), fill(mix((190, 170, 160), FIRE, r.random() * .6)))
    p = pose("out", [(.1, dict(Rx=112, Ry=-250, eR=1, open=.5, lx=.3, ly=-.5)), (.7, dict(Lx=-130, Ly=-170, head=6)), (1.4, dict(head=-5, open=.1, mouth=.9))], T, dict(brow=.6, fLx=-60, fRx=52, fRy=-22)); c.save(); c.translate(320, 1240 + 14 * math.sin(t * 2)); c.rotate(-12 + 5 * math.sin(t * 1.2)); c.scale(1.15, 1.15); explorer(c, p(t), t, amb=(1, .84, .82), rim=FIRE, rim_a=.9); c.restore(); c.restore()
    solid_text(c, "Which", 540, 330, 150, CREAM, fit=900); solid_text(c, "what if next?", 540, 480, 160, CORAL, fit=900, sy=1 + .1 * jolt(t - .3)); pill(c, "SUBSCRIBE for tomorrow's what if", 540, 605, 46, s=spring(t - 1.12, 2.4, .5) if t > 1.12 else .001)

def shots(at, total):
    s = {k: x[0] for k, x in at.items()}; v = {k: x[1] for k, x in at.items()}
    return [(0, hook_a), (1.75, hook_b), (s["s0a"], stop), (v["s0a"] + 2.75, day1), (s["s0b"], jet), (s["s1a"], half_a), (s["s1b"], flood), (s["s1c"], half_b), (s["s2a"], tear_a), (s["s2b"], tear_b), (s["s2c"], left),
            (s["s3a"], hit_a), (s["s3b"], streak), (s["s4"], boil), (s["outro"], outro)]
def draw(surf, i, sh, total):
    t = i / FPS; j = max(k for k, x in enumerate(sh) if x[0] <= t + 1e-6); a = sh[j][0]; b = sh[j + 1][0] if j + 1 < len(sh) else total
    c = surf.getCanvas(); c.resetMatrix(); c.clear(rgb((3, 4, 14))); c.save(); sh[j][1](c, t - a, b - a); c.restore(); brand(c)
    if sh[j][1] in (stop,): small(c, "the Moon stops dead and falls straight in; the Sun is left out", 540, 1250, 40, a=.95, fit=880)
    finish(surf, i, bloom=.5)
FX = [("wind", "hook_a", 0, .5, 1.6), ("hit", "hook_b", 0, .6, 1.8), ("wind", "stop", 0, .4, 1.0), ("hit", "stop", .95, .5, 1.4), ("wind", "jet", 0, .5, 1.6), ("wind", "flood", 0, .5, 1.8), ("wind", "half_b", .4, .5, 1.6), ("hit", "tear_a", 1.6, .5, 1.6), ("hit", "tear_b", .1, .35, 1.0), ("wind", "left", 0, .5, 1.6), ("hit", "hit_a", "h", .8, 2.4), ("wind", "streak", 2.0, .6, 1.6), ("hit", "boil", .5, .5, 1.8), ("wind", "outro", 0, .3, 1.2)]
if __name__ == "__main__":
    cmd = sys.argv[1]; os.makedirs(f"{D}/v", exist_ok=True)
    if cmd == "say":
        from say import say
        [say(x, VOICE[0], f"{D}/v/{k}.mp3", speed=VOICE[1]) for k, x, _ in LINES]; sys.exit()
    at, total = plan(); sh = shots(at, total)
    if cmd == "plan": print(N, total); print("\n".join(f"{a:6.2f} {f.__name__}" for a, f in sh)); sys.exit()
    surf = skia.Surface(W, H)
    if cmd in ("stills", "render"): assets()
    if cmd == "stills":
        subprocess.run(["rm", "-rf", f"{D}/st"]); os.makedirs(f"{D}/st")
        for x in sys.argv[2].split(","): i = int(round(float(x) * FPS)); draw(surf, i, sh, total); surf.makeImageSnapshot().save(f"{D}/st/{i:05d}.jpg", skia.kJPEG, 88)
    if cmd == "render":
        n = int(round(total * FPS)); ff = subprocess.Popen(["ffmpeg", "-y", "-v", "error", "-f", "rawvideo", "-pix_fmt", "rgba", "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-", "-c:v", "libx264", "-preset", "medium", "-crf", "20", "-maxrate", "6200k", "-bufsize", "9000k", "-pix_fmt", "yuv420p", "-threads", "2", f"{D}/pic.mp4"], stdin=subprocess.PIPE)
        for i in range(n):
            draw(surf, i, sh, total); ff.stdin.write(surf.makeImageSnapshot().toarray(colorType=skia.kRGBA_8888_ColorType).tobytes())
            if i % 150 == 0: print(i, n, flush=True)
        ff.stdin.close(); assert ff.wait() == 0
    if cmd in ("render", "sound"):
        from mix import mix, AAC, loudness
        from ep11_trench_v2 import srt as _s
        import ep11_trench_v2 as E11
        out = sys.argv[2]; st = {f.__name__: a for a, f in sh}; ln = {f.__name__: (sh[k + 1][0] if k + 1 < len(sh) else total) - a for k, (a, f) in enumerate(sh)}
        fx = [(k, max(0, st[n] + (ln[n] * .52 if d == "h" else d) - (.05 if k == "wind" else 0)), g, L) for k, n, d, g, L in FX]
        m = mix([(f"{D}/v/{k}.wav", at[k][1]) for k, _, _ in LINES], fx, f"{D}/../music.mp3", total, f"{D}/audio.wav", f"{D}/mixwork"); subprocess.run(["rm", "-rf", f"{D}/mixwork"])
        subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", f"{D}/pic.mp4", "-i", f"{D}/audio.wav", "-map", "0:v:0", "-map", "1:a:0", "-c:v", "copy", *AAC, "-t", f"{total:.3f}", "-movflags", "+faststart", out], check=True)
        E11.LINES = LINES; _s(at, out[:-4] + ".srt"); print(m, "file", loudness(out), "length", total)
