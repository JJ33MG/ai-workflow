"""The Sticks, engine 2 (29 Dec 2026, Jarne: better dressed, a little 3D, arms that move better, a text bar on top).
The old episodes keep using sticks_kit.py; this module stands on its own. Needs skia-python (LIFE_LESSONS.md, "Running").

How it moves: an Actor has KEYS (time, {param: target}). Every parameter runs through its own second-order spring
(frequency, damping, response), so anticipation, overshoot and follow-through come by themselves, and body, head, hands and
hair arrive at different moments. Arms and legs are two-bone inverse kinematics: a key says where the HAND or FOOT goes, the
elbow or knee follows, and a hand can never leave its arm (it is drawn at the solved wrist).
Units: pixels of a 1080x1920 frame at zoom 1. An actor's origin is the floor between the feet."""
import math, os, random, subprocess, sys
import numpy as np
import skia
HERE = os.path.dirname(os.path.abspath(__file__))
W, H, FPS, SUB = 1080, 1920, 30, 4
INK = (36, 29, 38)
OL = 6.0                       # outline
def rgb(c, a=255): return skia.Color(int(c[0]), int(c[1]), int(c[2]), int(a))
def mix(a, b, k): return tuple(a[i] + (b[i] - a[i]) * k for i in range(3))
def dark(c, k=0.25): return mix(c, (40, 22, 60), k)      # shade goes to plum, not to grey
def lite(c, k=0.25): return mix(c, (255, 246, 222), k)
def clamp(x, a=0.0, b=1.0): return max(a, min(b, x))
def ease(x): x = clamp(x); return x * x * (3 - 2 * x)

# ---------- paint helpers ----------
def fill(col, a=255, **kw): return skia.Paint(AntiAlias=True, Color=rgb(col, a), **kw)
def pen(w, col=INK, a=255):
    return skia.Paint(AntiAlias=True, Color=rgb(col, a), Style=skia.Paint.kStroke_Style, StrokeWidth=w,
                      StrokeCap=skia.Paint.kRound_Cap, StrokeJoin=skia.Paint.kRound_Join)
def soft(col, a, r): return skia.Paint(AntiAlias=True, Color=rgb(col, a), MaskFilter=skia.MaskFilter.MakeBlur(skia.kNormal_BlurStyle, r))
def lin(p0, p1, cols, pos=None): return skia.GradientShader.MakeLinear([skia.Point(*p0), skia.Point(*p1)], cols, pos)
def rad(p, r, cols, pos=None): return skia.GradientShader.MakeRadial(skia.Point(*p), r, cols, pos)
def poly(pts, close=True):
    p = skia.Path(); p.moveTo(*pts[0])
    for q in pts[1:]: p.lineTo(*q)
    if close: p.close()
    return p
def curve(pts, close=False):
    """A smooth line through the points (Catmull-Rom)."""
    n = len(pts); p = skia.Path(); p.moveTo(*pts[0])
    g = (lambda i: pts[i % n]) if close else (lambda i: pts[max(0, min(n - 1, i))])
    for i in range(n if close else n - 1):
        a, b, c, d = g(i - 1), g(i), g(i + 1), g(i + 2)
        p.cubicTo(b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6, c[0] - (d[0] - b[0]) / 6, c[1] - (d[1] - b[1]) / 6, c[0], c[1])
    if close: p.close()
    return p
def rrect(x0, y0, x1, y1, r): p = skia.Path(); p.addRoundRect(skia.Rect.MakeLTRB(x0, y0, x1, y1), r, r); return p
def oval(cx, cy, rx, ry): p = skia.Path(); p.addOval(skia.Rect.MakeLTRB(cx - rx, cy - ry, cx + rx, cy + ry)); return p
def shape(c, path, col, light=(-0.6, -0.8), ol=OL, shade=0.22, hi=0.14):
    """A filled, outlined shape with a soft light side and shade side (the 2.5D look)."""
    b = path.getBounds(); cx, cy = b.centerX(), b.centerY(); k = max(b.width(), b.height()) / 2
    pa = fill(col); pa.setShader(lin((cx + light[0] * k, cy + light[1] * k), (cx - light[0] * k, cy - light[1] * k),
                                     [rgb(lite(col, hi)), rgb(col), rgb(dark(col, shade))], [0, 0.45, 1]))
    c.drawPath(path, pa)
    if ol: c.drawPath(path, pen(ol))

# ---------- springs ----------
SPRING = {  # frequency (Hz), damping, response (<0 = a small wind-up first)
    "x": (2.6, 1.0, 0), "y": (2.6, 1.0, 0), "hip": (2.4, .8, -.15), "hx": (2.0, .85, -.2), "lean": (2.3, .62, -.35), "turn": (3.2, .8, 0),
    "tilt": (2.1, .5, 0), "nod": (2.4, .55, -.2), "hand": (3.0, .58, -.3), "foot": (4.0, 1.0, 0), "face": (6.0, 1.0, 0), "cam": (1.1, 1.0, 0), "k": (4.0, 1.0, 0)}
GROUP = {**{k: "hand" for k in ("Lx", "Ly", "Rx", "Ry")}, **{k: "foot" for k in ("fLx", "fLy", "fRx", "fRy")},
         **{k: "face" for k in ("lx", "ly", "bi", "bo", "smile", "lid", "eye", "open")}, "wL": "k", "wR": "k", "eL": "k", "eR": "k",
         **{k: "hand" for k in ("wLx", "wLy", "wRx", "wRy")}, "cx": "cam", "cy": "cam", "z": "cam", "rot": "cam"}
STEP = {"sit", "kL", "kR", "gL", "gR"}     # switched, not animated: knees, hand shape, sitting. eL/eR (elbow side) glide from 1 to -1: the elbow swings round, it never pops

def simulate(defaults, keys, seconds, spring=None):
    """Targets -> one filtered pose per frame. A target is a number (a step) or (number, seconds) for a timed move."""
    n = int(seconds * FPS) + 2; dt = 1 / (FPS * SUB); out = [dict() for _ in range(n)]
    keys = sorted(keys, key=lambda k: k[0])
    for name, v0 in defaults.items():
        ev = [(t, k[name]) for t, k in keys if name in k]
        if name in STEP:
            for i in range(n):
                v = v0
                for t, q in ev:
                    if t <= i / FPS + 1e-6: v = q
                out[i][name] = v
            continue
        def target(t):
            v = v0
            for te, q in ev:
                if te > t + 1e-9: break
                if isinstance(q, tuple): v = v + (q[0] - v) * ease((t - te) / q[1])
                else: v = q
            return v
        f, z, r = (spring or {}).get(name) or SPRING.get(GROUP.get(name, name), SPRING["face"])
        k1, k2, k3 = z / (math.pi * f), 1 / (2 * math.pi * f) ** 2, r * z / (2 * math.pi * f)
        x0 = target(0.0); y, yd, xp = x0, 0.0, x0
        for i in range(n):
            out[i][name] = y
            for s in range(SUB):
                x = target((i + (s + 1) / SUB) / FPS); xd = (x - xp) / dt
                xd = max(-6000, min(6000, xd)); xp = x
                kk = max(k2, dt * dt / 2 + dt * k1 / 2, dt * k1)
                y += dt * yd; yd += dt * (x + k3 * xd - y - k1 * yd) / kk
    return out

def ik(s, t, a, b, sign):
    """Two bones from s to t: returns (joint, end). The end is pulled back when the target is out of reach."""
    dx, dy = t[0] - s[0], t[1] - s[1]; d = math.hypot(dx, dy) or 1e-6
    D = max(abs(a - b) + 3, min(a + b - 1.5, d)); ux, uy = dx / d, dy / d
    e = (s[0] + ux * D, s[1] + uy * D)
    m = (a * a - b * b + D * D) / (2 * D); h = math.sqrt(max(0, a * a - m * m)) * sign
    return (s[0] + ux * m - uy * h, s[1] + uy * m + ux * h), e

# ---------- the family ----------
SPEC = {
    "finn": dict(r=98, legs=(84, 84), torso=182, sh=54, hem=74, arm=(80, 74), shirt=(250, 200, 52), pants=(72, 104, 168), shoe=(214, 70, 60), sleeve=.62, shorts=True, w=24),
    "lena": dict(r=96, legs=(170, 166), torso=262, sh=66, hem=82, arm=(122, 112), shirt=(84, 152, 112), pants=(74, 84, 130), shoe=(150, 82, 70), sleeve=1.62, shorts=False, w=28),
    "rob": dict(r=98, legs=(178, 172), torso=284, sh=80, hem=90, arm=(128, 118), shirt=(240, 128, 46), pants=(96, 82, 72), shoe=(74, 62, 66), sleeve=1.62, shorts=False, w=30),
    "mia": dict(r=94, legs=(146, 142), torso=232, sh=60, hem=74, arm=(106, 98), shirt=(146, 100, 196), pants=(60, 58, 84), shoe=(244, 240, 232), sleeve=1.7, shorts=False, w=27),
    "grandpa": dict(r=96, legs=(160, 154), torso=258, sh=72, hem=88, arm=(120, 110), shirt=(168, 74, 78), pants=(112, 106, 118), shoe=(96, 122, 120), sleeve=1.62, shorts=False, w=29),
}
WHITE_HAIR = (246, 243, 250)
HAIR = (50, 38, 46)
SKIN, SKIN2 = (255, 252, 246), (222, 206, 214)

def defaults(who):
    s = SPEC[who]; reach = sum(s["arm"])
    return dict(x=540, y=1480, hip=0, hx=0, lean=0, turn=0, tilt=0, nod=0, lx=0, ly=0, bi=0, bo=0, smile=.25, lid=0, eye=1, open=0,
                Lx=-s["sh"] - 22, Ly=reach * .93, Rx=s["sh"] + 22, Ry=reach * .93, wLx=0, wLy=0, wRx=0, wRy=0, wL=0, wR=0,
                fLx=-s["hem"] * .42, fLy=0, fRx=s["hem"] * .42, fRy=0, eL=1, eR=-1, kL=0, kR=0, sit=0, gL="rest", gR="rest")

_QUIET = []                 # (from, to) of every spoken line in the shot that is being made; plan() fills it
def calm(ts, seconds, spans=None):
    """Blinks (.17 s each) that never fall on a spoken line: one that would is moved to just after it, or left out at a cut."""
    out = []
    for b in ts:
        for q0, q1 in (_QUIET if spans is None else spans):
            if b + .17 > q0 - .06 and b < q1 + .06: b = q1 + .08
        if b + .17 <= seconds - .05 and (not out or b - out[-1] > .5): out.append(b)
    return out

class Actor:
    """who, keys, the spoken audio (envelope), props in the hands: held={"R": fn(c)} drawn in the hand's own axes."""
    def __init__(self, who, keys, start=None, held=None, post=None, phase=0.0, scale=1.0, blink=True, spring=None, coat=None, wet=False):
        self.who, self.keys, self.held, self.post, self.phase, self.scale = who, keys, held or {}, post, phase, scale
        self.d0 = {**defaults(who), **(start or {})}; self.spring = spring; self.blink = blink; self.voice = None; self.coat = coat; self.wet = wet
    def prepare(self, seconds):
        self.st = simulate(self.d0, self.keys, seconds, self.spring); rnd = random.Random(self.who + str(self.phase)); self.blinks = []
        t = rnd.uniform(.5, 1.6)
        while t < seconds: self.blinks.append(t); t += rnd.uniform(1.7, 3.6)
        self.blinks = calm(self.blinks, seconds)
        n = len(self.st); self.sway = [0.0] * n; v = y = 0.0   # hair follows the head late (a loose spring on the head's x)
        hx = [p["x"] + p["hx"] + math.sin(math.radians(p["lean"])) * 300 + p["turn"] * 40 for p in self.st]
        for i in range(1, n):
            acc = (hx[i] - 2 * hx[i - 1] + hx[max(0, i - 2)])
            v = v * .80 - y * .22 - acc * .55; y = max(-22, min(22, y + v)); self.sway[i] = y
        return self
    def pose(self, t):
        i = max(0, min(len(self.st) - 1, int(round(t * FPS)))); p = dict(self.st[i]); p["sway"] = self.sway[i]
        p["breath"] = math.sin((t + self.phase) * 2 * math.pi * .32)
        p["lean"] += .5 * math.sin((t + self.phase) * 1.3) + (9 * clamp(p["turn"] * 2.5, -1, 1) if self.who == "grandpa" else 0); p["tilt"] += .7 * math.sin((t + self.phase) * 1.7 + 1)
        if self.blink:
            for b in self.blinks:
                if 0 <= t - b < .17: p["lid"] = max(p["lid"], 1 - abs((t - b) - .08) / .09)
        if self.voice:
            o, w = self.voice(t); p["open"] = max(p["open"], o); p["wide"] = w
            p["nod"] += 5 * o; p["tilt"] += 1.6 * o * math.sin(t * 5 + self.phase)
        if self.post: self.post(t, p)
        return p
    def draw(self, c, t, defer=None): return draw_person(c, self, self.pose(t), t, defer)

def bent(a, j, e, r=.42):
    """shoulder-elbow-wrist as one path with a rounded elbow."""
    p = skia.Path(); p.moveTo(*a)
    q = (j[0] + (a[0] - j[0]) * r, j[1] + (a[1] - j[1]) * r); s = (j[0] + (e[0] - j[0]) * r, j[1] + (e[1] - j[1]) * r)
    p.lineTo(*q); p.quadTo(j[0], j[1], *s); p.lineTo(*e); return p
def part(path, a, b):
    m = skia.PathMeasure(path, False); L = m.getLength(); out = skia.Path(); m.getSegment(a * L, b * L, out, True); return out
def tube(c, path, w, col, ol=OL):
    c.drawPath(path, pen(w + 2 * ol)); c.drawPath(path, pen(w, dark(col, .26)))
    c.save(); c.translate(-w * .10, -w * .10); c.drawPath(path, pen(w * .66, col)); c.restore()

FINGERS = {  # capsules in the hand's axes: x = along the forearm. (x0,y0,x1,y1,width)
    "rest": [(4, -7, 23, -7, 11), (4, 1, 26, 1, 11), (4, 8, 22, 8, 10), (0, -8, 12, -19, 10)],
    "open": [(2, -8, 27, -20, 10), (4, 0, 32, -1, 10), (2, 8, 27, 17, 10), (-2, -10, 8, -27, 10)],
    "fist": [(4, -7, 14, -7, 13), (4, 2, 16, 2, 13), (3, 9, 13, 9, 12), (4, -12, 15, -12, 10)],
    "point": [(4, -8, 37, -9, 10), (4, 2, 14, 3, 13), (3, 9, 12, 10, 12), (4, 0, 14, -1, 9)]}
def hand(c, pt, ang, mode, side, prop=None, k=1.0, ol=OL):       # a big hand in an insert: ol ~ 10 / k keeps the line normal
    c.save(); c.translate(*pt); c.rotate(math.degrees(ang)); c.scale(k, k)
    if prop: prop(c)
    if side < 0: c.scale(1, -1)
    caps = FINGERS[mode]
    c.drawCircle(4, 0, 15 + ol * .8, fill(INK))
    for x0, y0, x1, y1, w in caps: c.drawLine(x0, y0, x1, y1, pen(w + ol * 1.7))
    c.drawCircle(4, 0, 15, fill(SKIN))
    for x0, y0, x1, y1, w in caps: c.drawLine(x0, y0, x1, y1, pen(w, SKIN))
    c.drawArc(skia.Rect.MakeLTRB(-9, -13, 19, 13), 60, 90, False, pen(4, SKIN2))
    if mode in ("fist", "point"):
        for y in (-2.5, 5.5): c.drawLine(9, y, 17, y, pen(2.2, INK, 150))
    c.restore()

def shoe(c, x, y, face, col, lift=0.0):
    c.save(); c.translate(x, y); c.rotate(lift * face); c.scale(face, 1)
    p = curve([(-22, -30), (4, -32), (22, -22), (44, -16), (48, -3), (20, 0), (-22, 0), (-28, -14)], True)
    shape(c, p, col); c.drawLine(-24, -4, 45, -4, pen(5, (250, 246, 238))); c.drawLine(-26, 0, 46, 0, pen(4.5))
    c.drawLine(6, -27, 14, -17, pen(3.4, (255, 255, 255))); c.restore()

def sock(c, x, y, face, lift=0.0):
    c.save(); c.translate(x, y); c.rotate(lift * face); c.scale(face, 1)
    shape(c, curve([(-17, -34), (9, -34), (14, -20), (36, -15), (41, -4), (16, 0), (-16, 0), (-22, -14)], True), (250, 246, 238)); c.drawPath(curve([(26, -17), (30, -8), (27, -1)]), pen(6, (214, 70, 60))); c.drawLine(-15, -27, 9, -27, pen(5, (214, 70, 60))); c.restore()

def draw_person(c, A, p, t, defer=None):
    """Draws one member of the family. defer="L"/"R" (or "LR", both): that arm is not drawn but returned as a function (hugs, tables)."""
    who, s, k = A.who, SPEC[A.who], A.scale
    c.save(); c.translate(p["x"], p["y"]); c.scale(k, k)
    toL = lambda q: ((q[0] - p["x"]) / k, (q[1] - p["y"]) / k)
    T = p["turn"]; la, lb = s["legs"]; stand = la + lb - 5
    hipY = -(stand - max(-4, p["hip"])) - 26; hip = (p["hx"], hipY); ln = math.radians(p["lean"])
    def body(x, y):           # torso axes (origin = hip, y up is negative) -> actor
        return hip[0] + x * math.cos(ln) - y * math.sin(ln), hip[1] + x * math.sin(ln) + y * math.cos(ln)
    tor = s["torso"] * (1 + .008 * p["breath"]); face = 1 if T >= 0 else -1
    coat = A.coat; shirt = coat or s["shirt"]
    # --- soft contact shadow, stronger under each planted foot
    ground = min(1, max(.25, 1 - p.get("air", 0) / 160))
    mid = (p["fLx"] + p["fRx"]) / 2 * .5 + hip[0] * .5
    c.drawOval(skia.Rect.MakeLTRB(mid - s["hem"] * 1.7, -16, mid + s["hem"] * 1.95, 24), soft((44, 22, 50), 78 * ground, 13))
    for q in "LR":
        g = clamp(1 + p["f" + q + "y"] / 60)
        c.drawOval(skia.Rect.MakeLTRB(p["f" + q + "x"] - 34, -7, p["f" + q + "x"] + 46, 11), soft((36, 18, 42), 110 * g * ground, 5))
    # --- arms (solved first, drawn at their depth)
    neck = body(0, -tor); arms = {}
    def arm(q):
        sd = -1 if q == "L" else 1
        sh = body(sd * (s["sh"] - 12) * (1 - .30 * abs(T)) + T * 10, -tor + 28)
        tgt = (neck[0] + p[q + "x"], neck[1] + p[q + "y"])
        if p["w" + q] > .001: wq = toL((p["w" + q + "x"], p["w" + q + "y"])); tgt = tuple(tgt[i] + (wq[i] - tgt[i]) * clamp(p["w" + q]) for i in (0, 1))
        j, e = ik(sh, tgt, *s["arm"], p["e" + q]); arms[q] = (sh, j, e, sd)
        return sh, j, e, sd
    for q in "LR": arm(q)
    def draw_arm(q):
        sh, j, e, sd = arms[q]; path = bent(sh, j, e); w = s["w"]
        c.drawPath(path, pen(13)); c.save(); c.translate(-2, -2); c.drawPath(path, pen(3.2, (96, 82, 98))); c.restore()
        full = s["sleeve"] if not coat else 1.7
        tube(c, part(path, 0, min(.97, full / 2)), w, shirt)
        # folds on the inside of a bent elbow
        a1 = math.atan2(j[1] - sh[1], j[0] - sh[0]); a2 = math.atan2(e[1] - j[1], e[0] - j[0]); bend = abs((a2 - a1 + math.pi) % (2 * math.pi) - math.pi)
        if full > 1.1 and bend > .6:
            bi = ((sh[0] + e[0]) / 2 - j[0], (sh[1] + e[1]) / 2 - j[1]); L = math.hypot(*bi) or 1; u = (bi[0] / L, bi[1] / L); n = (-u[1], u[0])
            for o in (-6, 5): c.drawLine(j[0] + u[0] * w * .42 + n[0] * o, j[1] + u[1] * w * .42 + n[1] * o, j[0] + u[0] * w * .08 + n[0] * o * 1.7, j[1] + u[1] * w * .08 + n[1] * o * 1.7, pen(3.2, dark(shirt, .55)))
        if full > 1.1:
            cu = part(path, .80 if full < 1.68 else .82, min(.97, full / 2)); c.drawPath(cu, pen(w + 3, dark(shirt, .34)))
        hand(c, e, a2, p["g" + q], sd * (1 if a2 > -2.6 else 1), A.held.get(q), .94 if who == "finn" else 1.06)
    # --- hair behind the body
    hcx, hcy = body(0, -tor); r = s["r"]
    hc = (hcx + math.sin(ln) * r * .5 + T * 7, hcy - r * .93 + p["nod"]); tilt = p["tilt"] + p["lean"] * .35
    if who == "grandpa": hc = (hc[0] + 16 * clamp(T * 2.5, -1, 1), hc[1] + 12); tilt = p["tilt"] + (p["lean"] - 9 * clamp(T * 2.5, -1, 1)) * .35       # head forward, chin up
    def head_axes(): c.save(); c.translate(*hc); c.translate(0, r * .8); c.rotate(tilt); c.translate(0, -r * .8); c.scale(r / 100, r / 100)
    if who == "mia":
        head_axes(); sw = p["sway"]
        shape(c, curve([(-104, -20), (-112, 70), (-104 + sw, 172), (-40 + sw, 186), (40 + sw, 186), (104 + sw, 172), (112, 70), (104, -20)], True), HAIR); c.restore()
    back = "R" if T >= 0 else "L"; front = "L" if T >= 0 else "R"
    if abs(T) > .12 and back not in (defer or ""): draw_arm(back)
    # --- legs (behind the garment; in front of it when somebody sits with the knees up)
    def draw_legs():
        for q in ((back, front)):
            sd = -1 if q == "L" else 1
            h0 = (hip[0] + sd * s["hem"] * .46 * (1 - .25 * abs(T)), hip[1] - 4); ft = (p["f" + q + "x"], min(0, p["f" + q + "y"]))
            sign = p["k" + q] or (-face if abs(T) > .1 else -sd); an = (ft[0] - 4 * face, ft[1] - 26)
            j, e = ik(h0, an, la, lb, sign); path = bent(h0, j, e, .3)
            c.drawPath(path, pen(13)); lw = s["w"] + 7
            tube(c, part(path, 0, .60 if s["shorts"] else .95), lw, s["pants"])
            if s["shorts"]: c.drawPath(part(path, .86, .99), pen(19)); c.drawPath(part(path, .87, .99), pen(11, (250, 246, 238)))
            if p.get("sock" + q): sock(c, e[0], e[1] + 26, face if abs(T) > .1 else sd, p.get("pitch" + q, 0))       # the shoe is somewhere else
            else: shoe(c, e[0], e[1] + 26, face if abs(T) > .1 else sd, s["shoe"], p.get("pitch" + q, 0))
    if not p.get("sit"): draw_legs()
    # --- torso: a real garment, shaded, with folds that follow the bend
    c.save(); c.translate(*hip); c.rotate(p["lean"])
    sh, hem = s["sh"], s["hem"]; b = T * 7
    if coat: hem += 14
    low = 30 if coat else 16
    P = curve([(-sh * .62, -tor + 3), (-sh * .98, -tor + 26), (-sh * 1.06 + b, -tor * .55), (-hem * .98 + b, -tor * .12), (-hem, low - 6), (-hem * .5, low + 5), (hem * .5, low + 5),
               (hem, low - 6), (hem * .98 + b, -tor * .12), (sh * 1.06 + b, -tor * .55), (sh * .98, -tor + 26), (sh * .62, -tor + 3)], True)
    pa = fill(shirt); pa.setShader(lin((-hem, 0), (hem, 0), [rgb(lite(shirt, .16)), rgb(shirt), rgb(dark(shirt, .24))], [0, .5, 1])); c.drawPath(P, pa)
    c.save(); c.clipPath(P, doAntiAlias=True); m = T * sh * .42
    clothes(c, who, s, tor, hem, m, coat, shirt)
    dk = dark(shirt, .5)
    fo = clamp(.35 + abs(p["lean"]) / 22 + p["hip"] / 220); sd = 1 if p["lean"] >= 0 else -1       # folds gather on the side the body bends to
    for y, L, o in ((-.42, 30, 0), (-.30, 42, 6), (-.17, 34, 0)):
        c.drawPath(curve([(sd * (hem + 2), tor * y), (sd * (hem - L * .55), tor * y + 9 + o), (sd * (hem - L), tor * y + 3)]), pen(3.6, dk, 190 * fo))
    c.drawPath(curve([(-hem * .55, 8), (-hem * .5, -14), (-hem * .56, -34)]), pen(3.2, dk, 120))
    c.drawOval(skia.Rect.MakeLTRB(-r * .8 + T * 8, -tor - 40, r * .8 + T * 14, -tor + 40), soft((44, 22, 50), 88, 12))   # the head's shadow on the chest
    if A.wet:
        for i in range(7): c.drawLine(-hem + 22 + i * 24, -tor * .8 + (i * 53 % 120), -hem + 18 + i * 24, -tor * .8 + (i * 53 % 120) + 20, pen(3.4, (210, 228, 244), 170))
    c.restore(); c.drawPath(P, pen(OL)); c.restore()
    if p.get("sit"): draw_legs()
    if abs(T) <= .12 and back not in (defer or ""): draw_arm(back)
    # --- head
    n0 = body(0, -tor + 8); c.drawLine(n0[0], n0[1], hc[0], hc[1] + r * .8, pen(26)); c.drawLine(n0[0], n0[1], hc[0], hc[1] + r * .8, pen(14, SKIN2))
    head_axes(); draw_head(c, who, p, t); c.restore()
    out = None
    if front not in (defer or ""): draw_arm(front)
    if defer:
        mat = c.getTotalMatrix()
        def out(cc): cc.save(); cc.setMatrix(mat); [draw_arm(q) for q in (back, front) if q in defer]; cc.restore()
    c.restore()
    W_ = lambda q: (p["x"] + q[0] * k, p["y"] + q[1] * k)
    return {"head": W_(hc), "L": W_(arms["L"][2]), "R": W_(arms["R"][2]), "arm": out, "pose": p, "r": r * k}

def clothes(c, who, s, tor, hem, m, coat, shirt):
    top = -tor
    if coat:                                    # a buttoned raincoat with a collar and a belt
        c.drawLine(m, top, m * .8, 60, pen(4)); c.drawRect(skia.Rect.MakeLTRB(-hem - 20, -tor * .36, hem + 20, -tor * .36 + 24), fill(dark(coat, .3))); c.drawRect(skia.Rect.MakeLTRB(-hem - 20, -tor * .36, hem + 20, -tor * .36 + 24), pen(3.5))
        for y in (.80, .62, .48, .18): c.drawCircle(m + 13, -tor * y, 5.5, fill(INK))
        for sd in (-1, 1): shape(c, poly([(m, top + 46), (m + sd * 46, top + 26), (m + sd * 34, top - 6), (m, top + 6)]), lite(coat, .2), ol=4)
    elif who == "finn":                         # tee with a white collar and a star
        c.drawPath(curve([(m - 36, top + 2), (m, top + 24), (m + 36, top + 2)]), pen(17)); c.drawPath(curve([(m - 36, top + 2), (m, top + 24), (m + 36, top + 2)]), pen(9, (255, 250, 240)))
        q = []; cy = -tor * .50
        for i in range(10): a = -math.pi / 2 + i * math.pi / 5; rr = 27 if i % 2 == 0 else 12; q.append((m * 1.25 + rr * math.cos(a) * .95, cy + rr * math.sin(a)))
        c.drawPath(poly(q), fill((224, 82, 62))); c.drawPath(poly(q), pen(4))
        c.drawLine(-hem - 9, 4, hem + 9, 4, pen(3, dark(shirt, .4), 170))
    elif who == "lena":                         # open cardigan over a cream top, buttons, pockets
        c.drawPath(poly([(m - 34, top - 6), (m + 34, top - 6), (m + 20, -tor * .30), (m + 24, 60), (m - 24, 60), (m - 20, -tor * .30)]), fill((252, 240, 218)))
        c.drawPath(curve([(m - 36, top - 6), (m - 21, -tor * .42), (m - 25, 60)]), pen(5)); c.drawPath(curve([(m + 36, top - 6), (m + 21, -tor * .42), (m + 25, 60)]), pen(5))
        c.drawPath(curve([(m - 28, top + 2), (m, top + 24), (m + 28, top + 2)]), pen(4))
        for y in (.62, .42, .22): c.drawCircle(m - 34, -tor * y, 5.5, fill((250, 214, 120))); c.drawCircle(m - 34, -tor * y, 5.5, pen(2.6))
        for sd in (-1, 1): x = m * .5 + sd * 52; c.drawPath(curve([(x - 19, -tor * .20), (x - 19, -tor * .04), (x + 19, -tor * .04), (x + 19, -tor * .20)]), pen(3.6)); c.drawLine(x - 21, -tor * .20, x + 21, -tor * .20, pen(6, dark(shirt, .35)))
    elif who == "rob":                          # checked shirt with a placket
        for x in range(-120, 121, 34): c.drawLine(x + m * .5, top - 9, x + m * .5, 40, pen(9, (255, 214, 150), 110))
        for y in range(0, int(tor) + 60, 34): c.drawLine(-120, top + y, 120, top + y, pen(9, (170, 60, 30), 90))
        c.drawLine(m - 9, top, m - 9, 40, pen(3.5)); c.drawLine(m + 11, top, m + 11, 40, pen(3.5))
        for y in (.72, .52, .32, .12): c.drawCircle(m + 1, -tor * y, 4.6, fill((255, 246, 230)))
        for sd in (-1, 1): shape(c, poly([(m, top + 30), (m + sd * 42, top + 30), (m + sd * 36, top - 8), (m, top + 4)]), shirt, ol=4)
    elif who == "grandpa":                      # open cardigan, light shirt, bow tie, a pocket on each side
        c.drawPath(poly([(m - 40, top - 6), (m + 40, top - 6), (m + 26, -tor * .34), (m + 26, 60), (m - 26, 60), (m - 26, -tor * .34)]), fill((226, 234, 246)))
        for x in (-22, 0, 22): c.drawLine(m + x, top, m + x, 60, pen(3, (168, 190, 222)))
        for y in (.60, .42, .24): c.drawCircle(m, -tor * y, 4.4, fill((255, 252, 246))); c.drawCircle(m, -tor * y, 4.4, pen(2.4))
        for sd in (-1, 1): c.drawPath(curve([(m + sd * 42, top - 6), (m + sd * 25, -tor * .44), (m + sd * 27, 60)]), pen(17)); c.drawPath(curve([(m + sd * 42, top - 6), (m + sd * 25, -tor * .44), (m + sd * 27, 60)]), pen(8, dark(shirt, .32)))
        for sd in (-1, 1): shape(c, curve([(m, top + 26), (m + sd * 30, top + 10), (m + sd * 33, top + 42)], True), (62, 92, 140), ol=4)
        c.drawCircle(m, top + 26, 7, fill((62, 92, 140))); c.drawCircle(m, top + 26, 7, pen(3.6))
        for sd in (-1, 1): x = m * .5 + sd * 58; c.drawPath(curve([(x - 19, -tor * .20), (x - 19, -tor * .04), (x + 19, -tor * .04), (x + 19, -tor * .20)]), pen(3.6)); c.drawLine(x - 21, -tor * .20, x + 21, -tor * .20, pen(6, dark(shirt, .35)))
    elif who == "mia":                          # hoodie: strings and a pouch
        c.drawPath(curve([(m - 44, top - 2), (m, top + 34), (m + 44, top - 2)]), pen(20, dark(shirt, .3))); c.drawPath(curve([(m - 44, top + 8), (m, top + 44), (m + 44, top + 8)]), pen(4))
        for sd in (-1, 1): c.drawLine(m + sd * 15, top + 38, m + sd * 17, top + 88, pen(5, (246, 240, 250)))
        c.drawPath(poly([(m * .6 - 34, -tor * .36), (m * .6 + 34, -tor * .36), (m * .6 + 52, -8), (m * .6 - 52, -8)]), pen(4.5))

def draw_head(c, who, p, t=0.0):
    """The head in its own axes, radius 100. Features slide over the ball with `turn`, which reads as a real turn."""
    T = max(-1, min(1, p["turn"])); sw = p.get("sway", 0); fx = T * 36
    for sd in (-1, 1):                                       # ears: the one we turn away from comes forward
        vis = 1 - max(0, sd * T) * 1.1
        if vis > .15 and who != "mia": shape(c, oval(sd * 97 - T * 16, 12, 17 * vis, 22), SKIN, ol=5.5, shade=.12)
    if who == "lena":                                        # bun behind the head
        b = (-T * 40 + sw * 1.1, -124 + abs(sw) * .2); shape(c, curve([(b[0] + 45 * math.cos(a * math.pi / 5) * (1 + .05 * (a % 2)), b[1] + 40 * math.sin(a * math.pi / 5) * (1 + .05 * (a % 2))) for a in range(10)], True), HAIR, hi=.2)
        c.drawPath(curve([(b[0] - 26, b[1] - 8), (b[0], b[1] - 22), (b[0] + 24, b[1] - 4)]), pen(4, (104, 84, 98))); c.drawPath(curve([(b[0] - 18, b[1] + 12), (b[0] + 4, b[1] - 2), (b[0] + 20, b[1] + 12)]), pen(4, (104, 84, 98)))
        c.drawLine(b[0] - 24, b[1] + 31, b[0] + 26, b[1] + 31, pen(9, (222, 92, 84)))
    ball = oval(0, 0, 100, 100); pa = fill(SKIN)
    pa.setShader(rad((-34, -40), 172, [rgb((255, 255, 255)), rgb(SKIN), rgb(SKIN2), rgb((196, 172, 192))], [0, .48, .82, 1])); c.drawPath(ball, pa)
    c.save(); c.clipPath(ball, doAntiAlias=True)
    c.drawOval(skia.Rect.MakeLTRB(-78 + T * 26, -66, 82 + T * 26, -6), soft((60, 30, 60), 46, 9))        # the hair's shadow on the forehead
    for sd in (-1, 1): c.drawCircle(fx + sd * 56, 34, 17, soft((255, 120, 110), 92 if who in ("finn", "mia") else 58, 8))
    c.restore(); c.drawPath(ball, pen(OL + 1))
    # eyes
    q = 1 - .26 * abs(T); lx, ly = p["lx"] * 9, p["ly"] * 9; lid = clamp(p["lid"]); es = p["eye"]
    for sd in (-1, 1):
        ex, ey = fx + sd * 33 * q + lx, -2 + ly; rx, ry = 10.5 * es * (1 - (.22 * max(0, sd * T))), 17 * es * (1 - lid)
        if p.get("joy", 0) > .5: c.drawPath(curve([(ex - 15, ey + 7), (ex, ey - 8), (ex + 15, ey + 7)]), pen(6.8))      # eyes shut with laughing
        elif ry < 3.2: c.drawPath(curve([(ex - 14, ey + 3), (ex, ey + 9), (ex + 14, ey + 3)]), pen(6.4))
        else:
            c.drawOval(skia.Rect.MakeLTRB(ex - rx, ey - ry + lid * 9, ex + rx, ey + ry + lid * 3), fill(INK))
            c.drawCircle(ex - 3.2 + p["lx"] * 2, ey - ry * .42 + lid * 8, 3.7 * es, fill((255, 255, 255)))
            if lid > .22: c.drawLine(ex - 15, ey - ry + lid * 8, ex + 15, ey - ry + lid * 8, pen(5.4))
            if who in ("lena", "mia"): c.drawLine(ex + sd * rx, ey - ry * .55 + lid * 8, ex + sd * (rx + 9), ey - ry * .85 + lid * 8 - 3, pen(4.6))
        if p.get("bags"): c.drawPath(curve([(ex - 13, ey + 24), (ex, ey + 29), (ex + 13, ey + 24)]), pen(3.2, (150, 122, 150), 200))
    # mouth: closed = a curve; open = lips around teeth and tongue, driven by the voice
    mx, my = fx * 1.06, 45; o, w = clamp(p["open"]), p.get("wide", 0.0); sm = p["smile"]
    if o < .10:
        ww = 23 + 6 * abs(sm); lp = skia.Path(); lp.moveTo(mx - ww * q, my - sm * 12); lp.quadTo(mx, my + sm * 28, mx + ww * q, my - sm * 12); c.drawPath(lp, pen(6.6))
        if sm > .55:
            for sd in (-1, 1): c.drawPath(curve([(mx + sd * (ww * q + 5), my - sm * 13 - 7), (mx + sd * (ww * q + 8), my - sm * 13 + 1), (mx + sd * (ww * q + 3), my - sm * 13 + 8)]), pen(3.8))
        if p.get("tongue", 0) > .5: shape(c, curve([(mx + 6, my + 6), (mx + 27, my + 2), (mx + 29, my + 19), (mx + 17, my + 26), (mx + 7, my + 19)], True), (238, 118, 124), ol=4.5)   # tongue out: working hard
    else:
        ww = (23 + 11 * w + 5 * max(0, sm)) * q; hh = 7 + 40 * o; up = my - sm * 9
        lip = curve([(mx - ww, up), (mx, up - 5 + sm * 6 - (4 if w < 0 else 0)), (mx + ww, up), (mx + ww * .72, up + hh * .72), (mx, up + hh), (mx - ww * .72, up + hh * .72)], True)
        c.drawPath(lip, fill((112, 30, 48))); c.save(); c.clipPath(lip, doAntiAlias=True)
        c.drawOval(skia.Rect.MakeLTRB(mx - ww * .7, up + hh * .56, mx + ww * .7, up + hh * 1.5), fill((236, 112, 112)))
        if o > .2 or sm > .4:
            c.drawRect(skia.Rect.MakeLTRB(mx - ww, up - 12, mx + ww, up + 4 + hh * .16), fill((255, 255, 255)))
            if who == "finn": c.drawRect(skia.Rect.MakeLTRB(mx + 3, up - 12, mx + 14, up + 6 + hh * .16), fill((112, 30, 48)))   # the lost tooth of S1E10
        c.restore(); c.drawPath(lip, pen(5.8))
    hair_front(c, who, T, sw, p)
    if who == "grandpa":                                     # moustache (rides up a little when he talks) and round glasses
        ay = my - 15 - 5 * clamp(p["open"]); L_ = lambda sd: curve([(mx, ay - 9), (mx + sd * 22, ay - 13), (mx + sd * 44, ay - 1), (mx + sd * 55, ay + 7), (mx + sd * 34, ay + 11), (mx + sd * 12, ay + 7), (mx, ay + 3)], True)
        for sd in (-1, 1): shape(c, L_(sd), WHITE_HAIR, ol=4.6, shade=.12)
        gx = lambda sd: fx + sd * 35 * q
        for sd in (-1, 1):
            c.drawPath(oval(gx(sd), 0, 29 * (1 - .12 * max(0, sd * T)), 28), fill((214, 236, 250), 60)); c.drawPath(oval(gx(sd), 0, 29 * (1 - .12 * max(0, sd * T)), 28), pen(6.4, (92, 66, 58)))
            c.drawLine(gx(sd) - 17, -8, gx(sd) - 9, -18, pen(4, (255, 255, 255), 210))
            if sd * T < .5: c.drawLine(gx(sd) + sd * 29, -3, sd * 94 - T * 14, -6, pen(5.6, (92, 66, 58)))
        c.drawPath(curve([(gx(-1) + 28, -4), (fx, -9), (gx(1) - 28, -4)]), pen(6, (92, 66, 58)))
    for sd in (-1, 1):                                       # brows over the hair, so a fringe never hides the expression
        ex = fx + sd * 33 * q; br = -36 + ly * .3; a, b = (ex + sd * 21, br - p["bo"] * 15), (ex - sd * 14, br - p["bi"] * 15)
        
        if who == "grandpa": a, b = (a[0] + sd * 3, a[1] - 5), (b[0], b[1] - 5); c.drawPath(curve([a, ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - 6), b]), pen(19)); c.drawPath(curve([a, ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - 6), b]), pen(11, WHITE_HAIR)); continue
        c.drawPath(curve([a, ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - 5), b]), pen(8, HAIR))

def hair_front(c, who, T, sw, p):
    hl = (110, 90, 104)
    if who == "finn":
        f = T * 30; k = sw * .9
        pts = [(-103, 2), (-98, -52), (-66, -92), (-40 + k * .6, -112), (-34 + k * 1.6, -142), (-12 + k * .7, -114), (4 + k * 2, -152), (22 + k * .7, -112), (44 + k * 1.6, -132), (56, -96), (92, -62), (103, 2)]
        p1 = skia.Path(); p1.moveTo(*pts[0])
        for a, b in zip(pts, pts[1:]): p1.quadTo((a[0] + b[0]) / 2 - 4, (a[1] + b[1]) / 2 - 6, *b)
        for x, y in ((88, -36), (62 + f, -62), (44 + f, -34), (18 + f, -62), (-6 + f, -36), (-32 + f, -62), (-54 + f, -34), (-84, -44)): p1.lineTo(max(-99, min(99, x)), y)
        p1.close(); shape(c, p1, HAIR, hi=.10, ol=5.5); c.drawPath(curve([(-66, -72), (-40, -92), (-8, -99)]), pen(5, hl)); c.drawPath(curve([(-74, -58), (-68, -66), (-62, -72)]), pen(4, hl))
    elif who == "lena":
        f = T * 26; pt = -26 + f
        a = curve([(pt, -98), (-60, -92), (-101, -44), (-106, 14), (-96, 32), (-88, -4), (-66 + f * .4, -40), (pt - 6, -62)], True)
        b = curve([(pt, -98), (40, -96), (98, -48), (106, 14), (97, 32), (88, -2), (74 + f * .3, -34), (30 + f * .6, -56), (pt + 4, -78)], True)
        shape(c, b, HAIR, hi=.10, ol=5.5); shape(c, a, HAIR, hi=.10, ol=5.5)
        c.drawPath(curve([(pt + 20, -86), (50, -78), (82, -44)]), pen(4.5, hl)); c.drawPath(curve([(pt - 14, -86), (-58, -72), (-86, -36)]), pen(4.5, hl))
        if p.get("messy"):                                  # strands that came loose on a bad day
            for x0, x1, y1 in ((pt + 4, pt + 26, -24), (-94, -114, 58)): c.drawPath(curve([(x0, -84 if y1 < 0 else 10), ((x0 + x1) / 2 + 9 + sw * .5, (y1 - 84) / 2 if y1 < 0 else 40), (x1 + sw, y1)]), pen(5.6, HAIR))
    elif who == "rob":
        shape(c, curve([(-103, -26), (-104, 16), (-90, 20), (-86, -30)], True), HAIR, ol=5); shape(c, curve([(103, -26), (104, 16), (90, 20), (86, -30)], True), HAIR, ol=5)
        cap = curve([(-107, -26), (-98, -78), (-50, -114), (0, -120), (50, -114), (98, -78), (107, -26), (0, -40)], True); shape(c, cap, (240, 128, 46))
        sd = 1 if T >= 0 else -1; x = T * 60; shape(c, curve([(x - 74, -38), (x + sd * 20, -30), (x + sd * 104, -30), (x + sd * 118, -40), (x + sd * 96, -54), (x, -62), (x - 74, -48)], True), (214, 104, 34))
        c.drawCircle(0, -119, 8, fill((214, 104, 34))); c.drawCircle(0, -119, 8, pen(4)); c.drawPath(curve([(T * 30, -116), (T * 46, -90), (T * 48, -58)]), pen(3.4, (190, 84, 24)))
        for i in range(9): c.drawCircle(T * 36 - 44 + i * 11, 76 + (i * 7 % 9) - abs(i - 4) * 2.4, 2, fill((150, 130, 140)))
    elif who == "grandpa":                                 # bald on top, white tufts over the ears, three hairs that never lie down
        for sd in (-1, 1):
            o = -T * 14; k = 1 - .35 * max(0, sd * T); shape(c, curve([(sd * 84 + o, -62), (sd * (84 + 26 * k) + o, -58), (sd * (84 + 42 * k) + o, -30), (sd * (84 + 34 * k) + o, -8), (sd * (84 + 38 * k) + o, 14), (sd * (84 + 14 * k) + o, 24), (sd * 86 + o, 4), (sd * 88 + o, -30)], True), WHITE_HAIR, ol=5, shade=.14)
        for x, h, b in ((-16, 26, -10), (2, 34, 4), (20, 24, 14)): c.drawPath(curve([(x + T * 14, -98), (x + b * .4 + T * 14 + sw * .4, -98 - h * .6), (x + b + T * 14 + sw, -98 - h)]), pen(9)); c.drawPath(curve([(x + T * 14, -96), (x + b * .4 + T * 14 + sw * .4, -98 - h * .6), (x + b + T * 14 + sw, -98 - h)]), pen(4, WHITE_HAIR))
        c.drawPath(curve([(-52 + T * 10, -66), (-34 + T * 10, -78), (-10 + T * 10, -82)]), pen(7, (255, 255, 255), 230))
        for y, w in ((-62, 26), (-52, 34)): c.drawPath(curve([(T * 30 - w, y), (T * 30, y - 5), (T * 30 + w, y)]), pen(3, (196, 170, 186), 170))
    elif who == "mia":
        f = T * 26; shape(c, curve([(-104, 20), (-106, -46), (-60, -100), (0, -112), (60, -100), (106, -46), (104, 20), (90, 6), (84, -34), (50 + f, -30), (10 + f, -40), (-34 + f, -26), (-84, -30), (-90, 6)], True), HAIR, hi=.1, ol=5.5)
        c.drawPath(curve([(-62, -80), (-24, -96), (20, -98)]), pen(5, hl)); c.drawCircle(74, -70, 11, fill((250, 200, 60))); c.drawCircle(74, -70, 11, pen(4))

# ---------- together ----------
def kneel(face, w=0):
    """Pose for a grown-up on both knees (face 1 = looks right), as low as a child: knees on the floor, feet behind."""
    return dict(hip=178, hx=-6 * face, fLx=-face * 142 - 12, fRx=-face * 142 + 18, kL=-face, kR=-face)
def walk(p, x0, stride=84, lift=26):
    """Post helper: real steps for somebody whose x moves. The standing foot stays put on the floor, the other one swings past."""
    d = p["x"] - x0; s = 1 if d >= 0 else -1; u = abs(d) / (2 * stride)
    for q, o in (("R", .25), ("L", .75)):
        f = (u + o) % 1; st = f < .5; k = f * 2 if st else (f - .5) * 2
        p["f" + q + "x"] += s * (stride / 2 - stride * k if st else -stride / 2 + stride * ease(k)); p["f" + q + "y"] -= 0 if st else lift * math.sin(math.pi * k)
def embrace(c, t, big, small, hold=1.0):
    """A hug between two actors who face each other. Drawn in the order in which arms really cross: the big one (with the far
    arm, whose hand comes out behind the small one's back), the small one, then the small one's near arm round the big one's
    ribs and on top the big one's near arm round the small one's back. Until hold = 1 the arms are still in front of nobody."""
    near = lambda A: "L" if A.pose(t)["turn"] >= 0 else "R"
    a = big.draw(c, t, defer=near(big)); b = small.draw(c, t, defer=near(small)); b["arm"](c); a["arm"](c); return a, b
def creases(c, x, y, face=1, al=170, col=INK):
    """Cloth pulled together under a hand that squeezes."""
    for a, L in ((-34, 30), (0, 38), (34, 30)): q = math.radians(a); c.drawPath(curve([(x + face * 30 * math.cos(q), y + 30 * math.sin(q)), (x + face * (30 + L * .5) * math.cos(q), y + (30 + L * .5) * math.sin(q) + 3), (x + face * (30 + L) * math.cos(q), y + (30 + L) * math.sin(q))]), pen(3.4, col, al))

# ---------- Biscuit ----------
DOG, DOG2, DOG3 = (204, 156, 100), (150, 104, 66), (246, 226, 196)
def _dog_head(c, t, x, y, br, look, tilt, sad, tongue, bl, chew=0.0, hold=None, face=1, puff=0.0, shut=False):
    """The head (origin between the ears' roots and the chin). chew 0-1 = how wide the jaw works, puff = a full cheek, hold(c) = something
    between the teeth, drawn upright and never mirrored; shut = asleep."""
    c.save(); c.translate(x, y); c.rotate(tilt); c.drawPath(curve([(-50, 42), (0, 62), (50, 40)]), pen(24)); c.drawPath(curve([(-50, 42), (0, 62), (50, 40)]), pen(14, (214, 70, 60))); c.drawCircle(14, 70, 12, fill((250, 206, 84))); c.drawCircle(14, 70, 12, pen(4))
    e = br * 2 + tilt * .5
    def ear(sx, s): c.save(); c.translate(sx, -66); c.rotate(s * (-8 + 10 * sad) + e); shape(c, curve([(-20, -4), (16 * -s, -14), (26, 6), (24, 66), (0, 92), (-24, 64)], True), DOG2); c.restore()
    ear(72, 1)
    shape(c, curve([(-74, -10), (-60, -70), (0, -92), (56, -76), (78, -20), (84, 22), (50, 52), (-34, 50), (-66, 28)], True), DOG)    # head
    c.drawPath(curve([(6, -90), (22, -60), (14, -30), (34, -14)]), pen(26, DOG3))
    j_ = chew * (.5 + .5 * math.sin(t * 17)); gr = 5 * chew * math.sin(t * 8.5)                                                      # jaw goes down and a little sideways
    if chew or hold:
        jaw = curve([(20, 40), (30 + gr, 56 + 24 * j_), (56 + gr, 66 + 26 * j_), (84 + gr, 54 + 24 * j_), (94, 34)], True); shape(c, jaw, DOG3, ol=5)
        if j_ > .15: c.drawPath(curve([(30, 44), (58 + gr, 50 + 20 * j_), (88, 40)], True), fill((112, 30, 48)))
    if hold: c.save(); c.translate(66 + gr, 48 + 7 * j_); c.scale(face, 1); c.rotate(-tilt * face); hold(c); c.restore()
    shape(c, curve([(6, 10), (40, -8), (92, -2), (102, 26), (70, 52), (22, 50)], True), DOG3, ol=5)
    if puff: q = puff * (.8 + .2 * math.sin(t * 17)); ck = oval(20 - 3 * gr, 26, 27 + 7 * q, 23 + 7 * q); c.drawPath(ck, fill(lite(DOG, .10))); c.drawArc(ck.getBounds(), 20, 170, False, pen(5)); c.drawArc(ck.getBounds(), 215, 40, False, pen(4, (255, 236, 206)))
    if tongue: shape(c, curve([(50, 46), (74, 44), (72, 78), (60, 84), (50, 74)], True), (238, 118, 124), ol=5)
    if not (chew or hold): c.drawPath(curve([(62, 26), (64, 40), (46, 46), (30, 40)]), pen(5)); c.drawPath(curve([(64, 38), (80, 42), (92, 32)]), pen(5))
    shape(c, oval(78, 6, 19, 14), INK, ol=0); c.drawOval(skia.Rect.MakeLTRB(68, -4, 80, 3), fill((255, 255, 255), 170))
    for ex in (-12, 42):
        if shut: c.drawPath(curve([(ex - 11, -28), (ex, -21), (ex + 11, -28)]), pen(6))
        elif bl: c.drawLine(ex - 10, -26, ex + 10, -26, pen(6))
        else: c.drawOval(skia.Rect.MakeLTRB(ex - 9 + look[0] * 5, -40 + look[1] * 5, ex + 9 + look[0] * 5, -14 + look[1] * 5), fill(INK)); c.drawCircle(ex - 3 + look[0] * 7, -32 + look[1] * 6, 3.4, fill((255, 255, 255)))
        s = 1 if ex > 15 else -1; c.drawLine(ex + s * 13, -56 + 10 * sad, ex - s * 8, -58 - 6 * sad, pen(6, DOG2))
    ear(-62, -1)
    c.restore()
def dog(c, x, y, t, k=1.0, face=1, look=(0, 0), tilt=0.0, wag=0.0, sad=0.0, tongue=False, lift=0.0, blinks=(1.1, 3.4, 5.9), chew=0.0, hold=None, puff=0.0, shut=False):
    """Biscuit sitting (three-quarter). face = 1 looks right. wag 0-1, sad 0-1 (ears and brows down)."""
    c.save(); c.translate(x, y); c.scale(k * face, k); br = math.sin(t * 2.4)
    c.drawOval(skia.Rect.MakeLTRB(-130, -14, 120, 22), soft((44, 22, 50), 110, 11))
    a = math.sin(t * 13) * 22 * wag; c.save(); c.translate(-92, -34); c.rotate(a - 18); tail = curve([(0, 0), (-38, -10), (-62, -40), (-60, -66)]); c.drawPath(tail, pen(34)); c.drawPath(tail, pen(22, DOG)); c.restore()
    shape(c, curve([(-104, -6), (-112, -70), (-70, -150), (-6, -186), (46, -170), (64, -100), (62, -6), (0, 2)], True), DOG)          # body
    shape(c, curve([(10, -150), (54, -140), (64, -84), (44, -34), (14, -60)], True), DOG3, ol=0, shade=.1)
    shape(c, curve([(-104, -4), (-116, -50), (-78, -88), (-34, -62), (-30, -4)], True), DOG); shape(c, curve([(-70, 2), (-66, -20), (-16, -22), (-4, 2)], True), DOG3, ol=5)    # haunch, paw
    for px in (14, 52): p = curve([(px, -84), (px + 2, -14)]); c.drawPath(p, pen(38)); c.drawPath(p, pen(26, DOG)); shape(c, curve([(px - 18, 2), (px - 14, -20), (px + 18, -22), (px + 30, 0)], True), DOG3, ol=5)
    _dog_head(c, t, 34, -196 + br * 1.6 - lift, br, look, tilt, sad, tongue, any(0 <= (t % 7) - b < .15 for b in blinks), chew, hold, face, puff, shut)
    c.restore()

def dog_blinks(seconds, seed=1): r = random.Random(seed); return calm([.7 + i * 2.3 + r.uniform(0, .9) for i in range(int(seconds / 2.3) + 1)], seconds)
def dog_stand(c, x, y, t, k=1.0, face=1, moved=0.0, go=0.0, head=0.0, look=(0, 0), tilt=0.0, wag=0.0, sad=0.0, tongue=False, blinks=(), chew=0.0, hold=None, puff=0.0, crouch=0.0, stretch=0.0):
    """Biscuit on four legs, side view. x moves with the walk: moved = the distance covered so far, go 0-1 = walking (feet lift and stay
    put on the floor in turn). head 0 = up, 1 = nose near the floor. crouch 0-1 = front down; stretch = neck forward (px). Returns the mouth."""
    c.save(); c.translate(x, y); c.scale(k * face, k); br = math.sin(t * 2.4); S = 62; u = moved / (2 * S * k); bob = go * 5 * abs(math.sin(u * 2 * math.pi)); cr = 34 * crouch
    c.drawOval(skia.Rect.MakeLTRB(-178, -14, 120, 20), soft((44, 22, 50), 110, 11))
    def leg(x0, o, back, col):
        f = (u + o) % 1; st = f < .5; w = f * 2 if st else (f - .5) * 2; fx = x0 + go * (S * .62 * (1 - 2 * w) if st else S * .62 * (2 * ease(w) - 1)); fy = 0 if st else -go * 24 * math.sin(math.pi * w)
        top = (x0 + (-6 if back else 4), -118 - bob + (0 if back else cr)); kn = ((top[0] + fx) / 2 + (-20 if back else 9) - (6 if fy else 0), -58 + fy * .8 + (0 if back else cr * .5)); p = curve([top, kn, (fx, -14 + fy)])
        c.drawOval(skia.Rect.MakeLTRB(fx - 28, -6, fx + 38, 10), soft((36, 18, 42), 90 * (1 + fy / 40), 5)); c.drawPath(p, pen(41 if back else 38)); c.drawPath(p, pen(28 if back else 26, col))
        c.save(); c.translate(fx, fy); c.rotate(-fy * .5); shape(c, curve([(-18, 2), (-15, -20), (16, -22), (32, 0)], True), DOG3 if col == DOG else dark(DOG3, .2), ol=5); c.restore()
    leg(-88, .5, True, dark(DOG, .22)); leg(52, .75, False, dark(DOG, .22))
    a = math.sin(t * 13) * 24 * wag; c.save(); c.translate(-134, -168 - bob); c.rotate(a - 14 - 96 * clamp(sad - .35) * (1 - wag)); tail = curve([(0, 0), (-34, -16), (-52, -48), (-46, -76)]); c.drawPath(tail, pen(34)); c.drawPath(tail, pen(22, DOG)); c.restore()
    hx, hy = 92 + 34 * head + stretch, -246 + 116 * head + br * 1.6 - bob * 1.4 + cr; n = curve([(44, -158 + cr), ((44 + hx) / 2 - 8, (hy - 118) / 2 + 2 + cr * .5), (hx - 18, hy + 26)]); c.drawPath(n, pen(92))
    c.save(); c.translate(0, -bob); c.rotate(cr * .16)
    shape(c, curve([(-146, -110), (-150, -166), (-104, -200), (-30, -198 - br), (44, -204), (84, -172), (78, -112), (30, -86), (-40, -92 + br), (-104, -84)], True), DOG)
    c.drawPath(curve([(-92, -98), (-40, -104 + br), (24, -100)]), pen(13, DOG3)); c.restore()
    leg(-112, 0, True, DOG)
    c.drawPath(n, pen(78, DOG)); leg(30, .25, False, DOG); c.drawPath(curve([(28, -140 + cr), (32, -116 + cr)]), pen(26, DOG))      # neck and body are one shape: the neck's outline lies behind the body
    _dog_head(c, t, hx, hy, br, look, tilt, sad, tongue, any(0 <= t - b < .15 for b in blinks), chew, hold, face, puff); c.restore()
    r = math.radians(tilt); return x + face * k * (hx + 66 * math.cos(r) - 48 * math.sin(r)), y + k * (hy + 66 * math.sin(r) + 48 * math.cos(r))
def dog_bed(c, x, y, k=1.0, front=False, col=(92, 142, 150)):
    """His basket: once behind him, once with front=True."""
    c.save(); c.translate(x, y); c.scale(k, k)
    if not front: c.drawOval(skia.Rect.MakeLTRB(-196, -16, 204, 24), soft((44, 22, 50), 130, 11)); shape(c, oval(0, -58, 184, 56), dark(col, .2)); c.drawPath(oval(0, -46, 150, 38), fill((250, 232, 204)))
    else:
        p = curve([(-186, -66), (-150, -34), (0, -22), (150, -34), (186, -66), (178, -14), (120, 4), (0, 8), (-120, 4), (-178, -14)], True); shape(c, p, col); c.drawPath(curve([(-150, -14), (0, -4), (150, -14)]), pen(4, dark(col, .4)))
        for q in (-1, 0, 1): c.drawCircle(q * 74, -10 - 3 * abs(q), 7, fill((250, 232, 204)))
    c.restore()
def dog_sleep(c, x, y, t, k=1.0, face=1, sad=.5):
    """Asleep, curled up, chin on the edge (fits in dog_bed: draw between the two halves). Three z's float up."""
    c.save(); c.translate(x, y); c.scale(k * face, k); br = math.sin(t * 2.0)
    shape(c, curve([(-146, -30), (-152, -84), (-96, -126 - 3 * br), (-10, -130 - 4 * br), (62, -96), (70, -34), (0, -18), (-90, -18)], True), DOG); c.drawPath(curve([(-120, -34), (-126, -74), (-84, -88), (-52, -58)]), pen(5, DOG2))
    tail = curve([(-128, -40), (-84, -26), (-30, -30), (4, -44)]); c.drawPath(tail, pen(34)); c.drawPath(tail, pen(22, DOG)); c.save(); c.translate(0, 0); c.scale(.92, .92); _dog_head(c, t, 72, -98, br, (0, 0), 4 + br, sad, False, False, shut=True); c.restore(); c.restore()
    for i in range(3): u = (t * .42 + i / 3) % 1; text(c, "z", x + face * k * (120 + 34 * math.sin(u * 5 + i)), y - k * (190 + 130 * u), 44 + 34 * u, (255, 250, 232), a=250 * math.sin(math.pi * u))

# ---------- camera, light, text bar ----------
class Camera:
    def __init__(self, start, keys=(), spring=None, cuts=()):
        """keys glide (spring); cuts = [(t, dict)] jump to another framing inside the shot, like an editor would."""
        self.d, self.k, self.s, self.cuts = {"cx": 540, "cy": 960, "z": 1.0, "rot": 0, "shake": 0, **start}, list(keys), spring, list(cuts)
    def prepare(self, sec): self.st = simulate(self.d, self.k, sec, self.s); return self
    def at(self, t):
        p = dict(self.st[max(0, min(len(self.st) - 1, int(round(t * FPS))))])
        for t0, q in self.cuts:
            if t >= t0: p.update(q); p["z"] *= 1 + .035 * (t - t0)
        s = p["shake"]
        p["cx"] += 3.0 * math.sin(t * .9) + s * math.sin(t * 71); p["cy"] += 2.4 * math.sin(t * 1.17 + 1) + s * math.sin(t * 83 + 1); return p
def layer(c, cam, depth, fn):
    """depth < 1 = far (moves less), 1 = the actors, > 1 = close to the lens."""
    z = cam["z"] ** (.55 + .45 * depth); c.save(); c.translate(540, 960); c.rotate(cam["rot"]); c.scale(z, z)
    c.translate(-(540 + (cam["cx"] - 540) * depth), -(960 + (cam["cy"] - 960) * depth)); fn(c); c.restore()

_grain = None
def grade(c, tint=(255, 246, 232), amb=(150, 128, 170), pool=(540, 760), rad_=1150, glow=0.0, glowc=(255, 214, 140), vig=.42, k=1.0):
    """One light for the whole picture: a warm pool, plum shade around it (multiply), a glow (screen), vignette, paper grain."""
    global _grain
    p = skia.Paint(BlendMode=skia.BlendMode.kMultiply); p.setShader(rad(pool, rad_, [rgb(tint), rgb(mix(tint, amb, .35 * k)), rgb(mix(tint, amb, k))], [0, .55, 1])); c.drawPaint(p)
    if glow: p = skia.Paint(BlendMode=skia.BlendMode.kScreen); p.setShader(rad(pool, rad_ * .7, [rgb(glowc, 255 * glow), rgb(glowc, 0)], [0, 1])); c.drawPaint(p)
    p = skia.Paint(); p.setShader(rad((540, 900), 1240, [rgb((20, 10, 30), 0), rgb((20, 10, 30), 0), rgb((20, 10, 30), 255 * vig)], [0, .55, 1])); c.drawPaint(p)
    if _grain is None:
        n = np.random.default_rng(3).integers(108, 148, (H // 2, W // 2, 1), np.uint8); a = np.concatenate([n, n, n, np.full_like(n, 255)], 2); _grain = skia.Image.fromarray(a.copy(), colorType=skia.kRGBA_8888_ColorType)
    c.drawImageRect(_grain, skia.Rect.MakeWH(W, H), skia.SamplingOptions(skia.FilterMode.kLinear), skia.Paint(BlendMode=skia.BlendMode.kSoftLight, Alphaf=.38))

_tf = None
def typeface():
    global _tf
    if _tf is None: _tf = skia.Typeface.MakeFromFile(os.path.join(HERE, "fonts", "Fredoka-SemiBold.woff")) or sys.exit("Fredoka font missing")
    return _tf
def text(c, s, x, y, size, col=INK, center=True, a=255):
    f = skia.Font(typeface(), size); f.setEdging(skia.Font.Edging.kAntiAlias); w = text_w(f, s); q = x - (w / 2 if center else 0)
    for word in s.split(" "): c.drawString(word, q, y, f, fill(col, a)); q += text_w(f, word + " ")
    return w
def text_w(f, s):
    """Fredoka's space is narrow ("I just" read as "Ijust"): every space gets 12% of the size extra."""
    return f.measureText(s) + s.count(" ") * f.getSize() * .12
def wrap(s, size, width):
    f = skia.Font(typeface(), size); out = [""]
    for w in s.split():
        q = (out[-1] + " " + w).strip()
        if text_w(f, q) <= width: out[-1] = q
        else: out.append(w)
    if len(out) == 2:                                       # balance two lines
        ws = s.split(); out = list(min(((" ".join(ws[:i]), " ".join(ws[i:])) for i in range(1, len(ws))), key=lambda q: max(text_w(f, q[0]), text_w(f, q[1]))))
    return out
TAB = {"finn": (250, 200, 52), "lena": (84, 152, 112), "rob": (240, 128, 46), "mia": (146, 100, 196), "grandpa": (168, 74, 78)}
def text_bar(c, s, who, age, left, mouth=(0, 0)):
    """The bar on top: a cream note with the speaker's own head on the corner, talking along. y 205-420, clear of YouTube's
    top row, the buttons on the right (from y ~900) and the title at the bottom (from y ~1500)."""
    size = 66; lines = wrap(s, size, 790); f = skia.Font(typeface(), size); w = max(text_w(f, q) for q in lines); lh = 76
    bw, bh = w + 190, lh * len(lines) + 50; x0 = 540 - bw / 2 + 14; y0 = 214 + (152 - lh * len(lines)) / 2 * .6
    a = min(age / .16, 1); pop = 1 + .10 * math.sin(min(age / .26, 1) * math.pi) * (1 - .4 * a) - .16 * (1 - a); al = clamp(age / .07) * clamp(left / .07)
    c.save(); c.translate(540, y0 + bh / 2); c.scale(pop, pop); c.rotate(-.7); c.translate(-540, -y0 - bh / 2)
    lay = skia.Paint(Alphaf=al); c.saveLayer(None, lay)
    p = rrect(x0, y0, x0 + bw, y0 + bh, 38); c.save(); c.translate(0, 12); c.drawPath(p, soft((20, 8, 30), 120, 10)); c.restore()
    c.drawPath(p, fill((255, 249, 236))); c.save(); c.clipPath(p, doAntiAlias=True); c.drawRect(skia.Rect.MakeLTRB(x0, y0, x0 + 104, y0 + bh), fill(TAB[who])); c.drawRect(skia.Rect.MakeLTRB(x0, y0 + bh - 9, x0 + bw, y0 + bh), fill(dark((255, 249, 236), .14))); c.restore(); c.drawPath(p, pen(6.5))
    for i, q in enumerate(lines): text(c, q, x0 + 104 + (bw - 104) / 2, y0 + 25 + lh * i + 58, size)
    c.save(); c.translate(x0 + 48, y0 + bh / 2 + 6); c.rotate(-4 + 3 * mouth[0]); c.scale(.62, .62)
    draw_head(c, who, {**defaults(who), "turn": .35, "smile": .3, "open": mouth[0], "wide": mouth[1], "sway": 0}); c.restore()
    c.restore(); c.restore()

# ---------- voice ----------
SR = 24000
def speak(d, key, who, chunks, voices):
    """Kokoro per chunk [(text, speed factor, pause after)]. Returns (samples, [(start, end, text)])."""
    import soundfile as sf
    sys.path.insert(0, os.path.join(HERE, "..", "tts")); v, sp, pitch = voices[who]; out, marks, at = [], [], 0.0
    for i, (txt, f, pause) in enumerate(chunks):
        import hashlib
        h = hashlib.md5(f"{txt}|{v}|{sp * f}|{pitch}".encode()).hexdigest()[:8]; path = f"{d}/{key}_{i}_{h}.mp3"
        if not os.path.exists(path):
            from say import say as kokoro
            kokoro(txt, v, path, speed=sp * f, pitch=pitch)
        raw = subprocess.run(["ffmpeg", "-v", "error", "-i", path, "-f", "f32le", "-ac", "1", "-ar", str(SR), "-"], capture_output=True, check=True).stdout
        a = np.frombuffer(raw, np.float32).copy(); on = np.where(np.abs(a) > .012)[0]; a = a[max(0, on[0] - 480): on[-1] + 1400]     # tight ends: the pauses are ours
        n = len(a) / SR; marks.append((at, at + n, txt)); out += [a, np.zeros(int(pause * SR), np.float32)]; at += n + pause
    return np.concatenate(out), marks
def mouth_curve(a):
    """Audio -> (open, wide) per frame at 30 fps: loudness opens the jaw, bright sound spreads the lips, dark sound rounds them."""
    hop = SR // FPS; n = len(a) // hop + 1; o, w = np.zeros(n), np.zeros(n); pk = np.percentile(np.abs(a), 99.3) + 1e-6
    for i in range(n):
        s = a[max(0, i * hop - hop // 2): i * hop + hop]
        if len(s) < 200: continue
        o[i] = min(1, (np.sqrt((s ** 2).mean()) / pk * 2.5)) ** .8; sp = np.abs(np.fft.rfft(s * np.hanning(len(s)))); fr = np.fft.rfftfreq(len(s), 1 / SR)
        lo, hi = sp[(fr > 300) & (fr < 900)].sum(), sp[(fr > 1700) & (fr < 3600)].sum(); w[i] = clamp((hi / (lo + 1e-6) - .55) * 1.3, -1, 1)
    o = np.where(o < .09, 0, o); o2 = o.copy()
    for i in range(1, n): o2[i] = max(o[i], o2[i - 1] * .52)
    w = np.convolve(w, [.25, .5, .25], "same"); return o2, w

# ---------- sound effects: shaped noise and very short metal pings (never a tone the video check would hear) ----------
def _rng(n): return np.random.default_rng(n)
def noise(sec, lo, hi, seed=1):
    n = int(sec * SR); f = np.fft.rfft(_rng(seed).normal(size=n)); fr = np.fft.rfftfreq(n, 1 / SR); f *= np.exp(-((np.log(fr + 1) - math.log((lo * hi) ** .5)) / (.5 * math.log(hi / lo) + .2)) ** 2); a = np.fft.irfft(f, n); return a / (np.abs(a).max() + 1e-9)
def clink(seed=1, sec=.30, base=2100):
    t = np.arange(int(sec * SR)) / SR; r = _rng(seed); a = sum(r.uniform(.4, 1) * np.sin(2 * np.pi * base * m * t + r.uniform(0, 6)) * np.exp(-t * r.uniform(16, 34)) for m in (1, 1.47, 2.09, 2.83, 3.61)); a += noise(sec, 2000, 8000, seed) * np.exp(-t * 90) * 2; return a / np.abs(a).max()
def thump(seed=1, sec=.22, lo=60, hi=260): t = np.arange(int(sec * SR)) / SR; return noise(sec, lo, hi, seed) * np.exp(-t * 22) * np.minimum(1, t * 900)
def whoosh(sec=.34, seed=3, lo=400, hi=2600): n = int(sec * SR); return noise(sec, lo, hi, seed) * np.sin(np.linspace(0, np.pi, n)) ** 2
def rain(sec, seed=5): n = int(sec * SR); a = noise(sec, 900, 7000, seed); fade = np.minimum(1, np.minimum(np.arange(n), np.arange(n)[::-1]) / (.08 * SR)); return a * fade * .7

# ---------- build ----------
class Shot:
    """lines spoken in it, pause before/after, and make(times) -> (camera, draw(c, t, cam)); times = {line: (start, end)}."""
    def __init__(self, keys, make, pre=.12, post=.25, gap=.18): self.keys, self.make, self.pre, self.post, self.gap = keys, make, pre, post, gap
_S = None
def _render(i):
    shots, bars, voices = _S; t = i / FPS
    sh = next((s for s in shots if s["a"] <= t + 1e-6 < s["b"]), shots[-1]); lt = t - sh["a"]
    sf = skia.Surface(W, H); c = sf.getCanvas(); c.clear(rgb((40, 30, 44))); sh["draw"](c, lt, sh["cam"].at(lt))
    for a, b, txt, who, key in bars:
        if a <= t < b: text_bar(c, txt, who, t - a if a > .001 else 9, b - t, voices[key](t)); break
    im = sf.makeImageSnapshot().toarray(colorType=skia.kRGBA_8888_ColorType); return im[:, :, :3].tobytes()

def plan(d, lines, shots, voices, faces):
    """Times everything from the audio. Returns (shots, bars, voice curves, audio pieces, total)."""
    os.makedirs(d, exist_ok=True); L = {k: (who, *speak(d, k, who, ch, voices)) for k, who, ch in lines}; t = 0.0; plan_, bars, vc, audio = [], [], {}, []
    for s in shots:
        a = t; cur = t + s.pre; times = {}
        for j, k in enumerate(s.keys):
            who, smp, marks = L[k]; n = len(smp) / SR; st = cur
            o, w = mouth_curve(smp); vc[k] = (lambda tt, o=o, w=w, st=st: (float(o[int((tt - st) * FPS + .5)]), float(w[int((tt - st) * FPS + .5)])) if 0 <= (tt - st) * FPS + .5 < len(o) else (0.0, 0.0))
            audio.append((st, smp, 1.0)); times[k] = (st - a, st - a + marks[-1][1]); times[k + "#"] = [(m[0] + st - a, m[1] + st - a) for m in marks]
            for i, (m0, m1, txt) in enumerate(marks): bars.append([st + m0 - .05, st + (marks[i + 1][0] - .05 if i + 1 < len(marks) else m1 + .22), txt, faces[who], k])
            cur += marks[-1][1] + s.gap
        b = (cur - s.gap if s.keys else cur) + s.post; b = round(b * FPS) / FPS; times["end"] = b - a
        voice = lambda k, a=a: (lambda tt: vc[k](tt + a))
        _QUIET[:] = [m for k in s.keys for m in times[k + "#"]]
        cam, draw, sfx = s.make(times, b - a, voice); cam.prepare(b - a); plan_.append(dict(a=a, b=b, draw=draw, cam=cam)); audio += [(a + q, x, v) for q, x, v in sfx]; t = b
    if bars[0][0] < .5: bars[0][0] = 0.0
    for a, b in zip(bars, bars[1:]): a[1] = min(a[1], b[0])
    return plan_, bars, vc, audio, t

def mix_audio(audio, total, path):
    import soundfile as sf
    out = np.zeros(int(total * SR) + SR)
    for at, a, v in audio: i = int(max(0, at) * SR); e = min(len(out), i + len(a)); out[i:e] += a[:e - i] * v
    out = out[:int(total * SR)]; n = noise(total, 80, 500, 9) * .004; out += n[:len(out)]; m = np.abs(out).max(); sf.write(path, (out / max(1, m * 1.02)).astype(np.float32), SR)

def build(d, lines, shots, voices, faces, out_mp4, only=None):
    """only=(from, to) renders a part. Two workers, frames go straight to ffmpeg (nothing on disk)."""
    global _S
    from multiprocessing import Pool
    sys.path.insert(0, os.path.join(HERE, ".."))
    p, bars, vc, audio, total = plan(d, lines, shots, voices, faces); _S = (p, bars, vc); mix_audio(audio, total, f"{d}/audio.wav")
    from captions import write_srt
    write_srt([(a, b, s) for a, b, s, _, _ in bars], out_mp4.replace(".mp4", ".srt"))
    fr = range(int(round(total * FPS))) if not only else range(int(only[0] * FPS), int(only[1] * FPS))
    cmd = ["ffmpeg", "-y", "-v", "error", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-", *([] if only else ["-i", f"{d}/audio.wav"]),
           "-c:v", "libx264", "-threads", "2", "-pix_fmt", "yuv420p", "-crf", "19", "-preset", "medium", *(["-c:a", "aac", "-b:a", "192k"] if not only else []), "-movflags", "+faststart", out_mp4]
    ff = subprocess.Popen(cmd, stdin=subprocess.PIPE)
    with Pool(2) as pool:
        for b in pool.imap(_render, fr, chunksize=6): ff.stdin.write(b)
    ff.stdin.close(); assert ff.wait() == 0
    if not only:
        from master import master
        m = master(out_mp4); print(f"{total:.2f} s -> {out_mp4} {m}")
def still(d, lines, shots, voices, faces, times, out):
    """One contact sheet of the given moments (seconds)."""
    global _S
    from PIL import Image
    p, bars, vc, audio, total = plan(d, lines, shots, voices, faces); _S = (p, bars, vc); print("total", round(total, 2), "shots", [round(s["a"], 2) for s in p]); ims = []
    for t in times: ims.append(Image.frombytes("RGB", (W, H), _render(int(t * FPS))))
    return ims
