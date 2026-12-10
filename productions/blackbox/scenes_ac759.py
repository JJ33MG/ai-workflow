"""Drawings only Air Canada 759 needs (10 Dec): the pilots' view of San Francisco at night (runway 28R, closed 28L with
its construction lights and flashing X, taxiway C with green centre line lights and four airliners waiting), the
airport from above with the 14-degree turn onto the wrong line, the ATIS printout and the 27-page flight release,
the empty ILS box on the radio page, the crew's body clock, the radio calls, the height profile over the taxiway, the
to-scale close-up over the A340's tail, the tower's surface display, the voice recorder that was overwritten.
Illustrations; distances across the airfield are not to scale. Every number is from NTSB/AIR-18/01 (research/air_canada_759.md)."""
import math
from bbkit import *
from scenes_sas751 import _arrow, _dashed
from scenes_jal516 import _glow_dot, plane_top

NIGHT, LAND_N, BAY = (6, 9, 18), (12, 15, 20), (5, 10, 24)
ASPHALT = (30, 33, 40)
WHITE_LT, GREEN_LT, RED_LT, BLUE_LT, AMBER_LT = (255, 250, 230), (90, 235, 140), (255, 70, 60), (90, 140, 255), (255, 196, 90)
CYAN = (110, 220, 240)
SCREEN_G, SCREEN_C = (110, 240, 150), (110, 220, 240)

# ---------- the airfield in feet: r along the runways from the seawall (landing direction), x to the pilot's right ----------
THR = 650          # runway 28R displaced threshold: about 650 ft past the seawall (fn 26)
TWY_X = 520        # taxiway C centre line, right of 28R (illustration: the report gives no spacing)
L_X = -750         # runway 28L centre line, left of 28R (illustration)
QUEUE = [("UAL1", "Boeing 787", 450, "787"), ("PAL115", "Airbus A340", 1250, "a340"), ("UAL863", "Boeing 787", 2200, "787"), ("UAL1118", "Boeing 737", 2600, "737")]
# span, fuselage diameter, fin top, fuselage centre height (ft): rough published sizes, for the silhouettes only
DIMS = {"787": (197, 19, 56, 16), "a340": (197, 18.5, 55, 15), "737": (117, 12.3, 41, 10)}
PLANTS = [(L_X + (-150 if i % 2 else 150) + (i * 37) % 60, 900 + i * 300) for i in range(28)]  # 28 portable light plants

def night_view(tag, s0, s1, h0, h1, dur, labels=False, pal_at=None, climb_at=None, note="", clock=None, xshow=False):
    """The pilots' view, lined up with taxiway C. s: distance past the seawall (ft, negative over the bay), h: height
    (ft); both run from (s0, h0) to (s1, h1) over `dur` seconds. pal_at: second at which PAL115 switches on its landing
    lights. climb_at: second at which the nose comes up (go-around). clock: (start seconds after 23:00, rate)."""
    f = 3800
    def draw(d, t):
        u = min(1.0, t / dur)
        s = s0 + (s1 - s0) * u; h = h0 + (h1 - h0) * u
        pitch = 0.0 if climb_at is None or t < climb_at else min(9.0, (t - climb_at) * 4.5)
        hy = 220 + pitch * 34
        d.rectangle([Q(0, 0), Q(W, H)], fill=NIGHT)
        d.rectangle([Q(0, hy), Q(W, H)], fill=LAND_N)
        def pr(x, r, y=0.0):
            z = r - s
            if z < 12: return None
            return (960 + f * (x - TWY_X) / z, hy + f * (h - y) / z, z)
        if s < 0:  # the bay up to the seawall
            y0 = hy + f * h / (-s)
            if y0 < H:
                d.rectangle([Q(0, y0), Q(W, H)], fill=BAY)
                d.line([Q(0, y0), Q(W, y0)], fill=(40, 46, 58), width=int(2 * S))
        for i in range(90):  # the hills and town beyond the airport
            x = (i * 173) % W; yy = hy - 3 - (i * 11) % 14
            d.ellipse([Q(x - 2, yy - 2), Q(x + 2, yy + 2)], fill=(200, 150, 70) if i % 3 else (220, 210, 190))
        def strip(xc, w, r0, r1, col):
            r0 = max(r0, s + 14)
            if r1 <= r0: return
            a, b, c, e = pr(xc - w / 2, r0), pr(xc + w / 2, r0), pr(xc + w / 2, r1), pr(xc - w / 2, r1)
            if a and b and c and e: d.polygon([Q(a[0], a[1]), Q(b[0], b[1]), Q(c[0], c[1]), Q(e[0], e[1])], fill=col)
        strip(L_X, 200, 0, 11381, (20, 22, 28)); strip(0, 200, 0, 11870 + THR, ASPHALT); strip(TWY_X, 75, 400, 12330, (26, 29, 35))
        def dot(x, r, col, y=0.0, base=0.5, cap=8.0):
            p = pr(x, r, y)
            if p and -40 < p[0] < W + 40 and p[1] < H + 40:
                _glow_dot(d, p[0], p[1], min(cap, max(1.3, base * f / p[2])), col)
        # runway 28L: closed, its lights off; 28 construction light plants; the flashing X at its threshold (2.5 s on/off)
        for x, r in PLANTS: dot(x, r, (255, 255, 240), y=30, base=1.6, cap=14)
        if (t % 5.0) < 2.5:
            for k in range(-4, 5):
                dot(L_X + k * 2.3, THR + k * 2.3, WHITE_LT, base=0.35); dot(L_X + k * 2.3, THR - k * 2.3, WHITE_LT, base=0.35)
        # runway 28R: approach lights out over the bay, green threshold, edge, touchdown zone and centre line lights
        for k in range(1, 25):
            for j in range(-2, 3): dot(j * 3.5, THR - 100 * k, WHITE_LT, y=2, base=0.45)
        for j in range(-10, 11): dot(j * 10, THR, GREEN_LT, base=0.45)
        for r in range(THR, THR + 11870, 200): dot(-100, r, WHITE_LT if r < THR + 9870 else AMBER_LT); dot(100, r, WHITE_LT if r < THR + 9870 else AMBER_LT)
        for r in range(THR + 100, THR + 3000, 100):
            for sg in (-1, 1):
                for k in range(3): dot(sg * (12 + 5 * k), r, WHITE_LT, base=0.3)
        for r in range(THR + 25, THR + 11870, 50): dot(0, r, WHITE_LT if r < THR + 8870 else RED_LT, base=0.35)
        for j in range(4): dot(-140 - 25 * j, THR + 1000, RED_LT if j < 2 else WHITE_LT, y=1, base=0.6)  # PAPI on the left
        # taxiway C: green centre line lights every 50 ft; blue edge lights only where it meets the runway
        for r in range(400, 12330, 50): dot(TWY_X, r, GREEN_LT, base=0.35)
        for r in (3400, 7600, 10900):
            for k in range(6): dot(TWY_X - 40 - k * 20, r, BLUE_LT, base=0.4)
        for r in (5200,):  # flashing yellow guard lights where C crosses 1R/19L
            if (t * 2) % 1 < 0.5: dot(TWY_X - 30, r, (255, 220, 60), base=0.6); dot(TWY_X + 30, r, (255, 220, 60), base=0.6)
        # the four airliners on taxiway C, seen from behind (they face the same way)
        for i, (call, kind, r, k) in reversed(list(enumerate(QUEUE))):
            span, dia, fin, cy = DIMS[k]
            p = pr(TWY_X, r)
            if not p: continue
            sc = f / p[2]
            if span * sc > 50:  # near enough to see the shape
                g = fade((150, 156, 170), min(0.5, span * sc / 900))
                if pal_at is not None and t >= pal_at and call == "UAL1": g = (150, 150, 140)
                x0, yb = p[0], p[1]
                P = lambda xx, yy: Q(x0 + xx * sc, yb - yy * sc)
                d.line([P(-span / 2, cy - 2), P(0, cy - 6), P(span / 2, cy - 2)], fill=g, width=max(2, int(2.2 * sc * S)))
                d.ellipse([P(-dia / 2, cy + dia / 2), P(dia / 2, cy - dia / 2)], fill=(12, 14, 20), outline=g, width=max(1, int(0.6 * sc * S)))
                d.polygon([P(-1, cy + dia / 2), P(1, cy + dia / 2), P(0.8, fin), P(-0.8, fin)], fill=g)
                d.line([P(-span * 0.18, cy + 3), P(span * 0.18, cy + 3)], fill=g, width=max(2, int(1.2 * sc * S)))
                for ex in ((-0.17, 0.17) if k != "a340" else (-0.17, 0.17, -0.33, 0.33)):
                    d.ellipse([P(ex * span - 4, cy - 3), P(ex * span + 4, cy - 11)], fill=(12, 14, 20), outline=g, width=max(1, int(0.5 * sc * S)))
            dot(TWY_X - span / 2, r, RED_LT, y=cy - 2, base=0.7); dot(TWY_X + span / 2, r, GREEN_LT, y=cy - 2, base=0.7)
            dot(TWY_X, r, WHITE_LT, y=cy, base=0.8, cap=10)
            if (t * 1.1 + i * 0.3) % 1 < 0.15: dot(TWY_X, r, RED_LT, y=cy + dia / 2 + 1, base=0.9, cap=11)
            if pal_at is not None and t >= pal_at and call == "PAL115":
                for x_, b_ in ((TWY_X, 2.2), (TWY_X - 30, 1.4), (TWY_X + 30, 1.4)): dot(x_, r + 60, (255, 255, 235), y=6, base=b_, cap=40)
        if labels:
            lab = [("runway 28R: where they were cleared to land", pr(0, THR + 2600), LINE, (80, 640)),
                   ("taxiway C: green lights, four airliners waiting", pr(TWY_X, 1800, 30), GREEN_LT, (1000, 760)),
                   ("runway 28L: closed, its lights off", pr(L_X, 5000), AMBER, (80, 140))]
            for i, (txt, p, col, (tx, ty)) in enumerate(lab):
                if not p or t < 0.8 + i * 1.6: continue
                tw = d.textlength(txt, font=font("Bold", 38)) / S
                _arrow(d, (tx + tw / 2, ty + (-26 if ty > p[1] else 26)), (p[0], p[1] + (12 if ty > p[1] else -12)), col, 3)
                d.text(Q(tx, ty), txt, font=font("Bold", 38), fill=col, anchor="lm", stroke_width=5, stroke_fill=NIGHT)
        if clock:
            sec = clock[0] + clock[1] * t
            m, ss = divmod(int(sec), 60)
            d.text(Q(1860, 60), f"23:{m:02d}:{ss:02d}", font=font("Bold", 44, mono=True), fill=PAPER, anchor="ra", stroke_width=5, stroke_fill=NIGHT)
        if xshow:
            d.text(Q(960, 1000), f"{int(h)} ft", font=font("ExtraBold", 80), fill=AMBER, anchor="mm", stroke_width=6, stroke_fill=NIGHT)
        if note: d.text(Q(960, 1010 if not xshow else 900), note, font=font("SemiBold", 38), fill=PAPER, anchor="mm", stroke_width=6, stroke_fill=NIGHT)
        stamp(d, tag)
    return draw

# ---------- SFO from above (landing direction to the right; across distances exaggerated) ----------
def sfo_map(tag, mode="closed", run_s=8.0, r_from=None):
    """mode 'closed': runway 28L closed, lights off, construction and the X. 'queue': the four airliners on C.
    'turn': the 14° right turn at F101D onto the line of taxiway C. 'track': the last 5,000 ft over the taxiway."""
    view = {"closed": (-2500, 9500), "queue": (-1200, 3600), "turn": (-26000, 4000), "track": (-5000, 4000)}[mode]
    X = lambda r: 140 + 1640 * (r - view[0]) / (view[1] - view[0])
    Y = lambda x: 560 + 0.26 * x
    def draw(d, t):
        d.rectangle([Q(0, 0), Q(W, H)], fill=(14, 20, 26))
        d.rectangle([Q(0, 0), Q(X(0), H)], fill=BAY)
        d.line([Q(X(0), 120), Q(X(0), 1000)], fill=(70, 80, 96), width=int(3 * S))
        d.text(Q(X(0) - 14, 990), "seawall", font=font("SemiBold", 26), fill=DIM, anchor="rm")
        d.text(Q(max(160, X(0) - 300), 150), "SAN FRANCISCO BAY", font=font("Bold", 26, mono=True), fill=(60, 80, 110), anchor="mm")
        def runway(xc, w, r0, r1, col):
            d.rectangle([Q(X(r0), Y(xc) - w), Q(X(r1), Y(xc) + w)], fill=col)
        runway(L_X, 22, 0, 11381, (34, 36, 40)); runway(0, 22, 0, 11870 + THR, (48, 52, 60)); runway(TWY_X, 9, 400, 12330, (40, 44, 50))
        if view[1] > 3000:  # runway 1R/19L crossing
            xr = X(5200); d.rectangle([Q(xr - 14, Y(L_X) - 120), Q(xr + 14, Y(TWY_X) + 120)], fill=(40, 44, 50))
        _dashed(d, [(X(view[0]), Y(0)), (X(min(view[1], 11870 + THR)), Y(0))], (200, 200, 190), 2, 22, 18)
        for r in range(400, min(view[1], 12330), 140 if mode != "turn" else 600): d.ellipse([Q(X(r) - 2.5, Y(TWY_X) - 2.5), Q(X(r) + 2.5, Y(TWY_X) + 2.5)], fill=GREEN_LT)
        d.text(Q(X(min(view[1], 9000)) - 10, Y(0) - 34), "RUNWAY 28R", font=font("Bold", 28, mono=True), fill=LINE, anchor="rm")
        d.text(Q(X(min(view[1], 9000)) - 10, Y(TWY_X) + 36), "TAXIWAY C", font=font("Bold", 28, mono=True), fill=GREEN_LT, anchor="rm")
        d.text(Q(X(min(view[1], 9000)) - 10, Y(L_X) - 64), "RUNWAY 28L", font=font("Bold", 28, mono=True), fill=AMBER if mode == "closed" else DIM, anchor="rm")
        if mode in ("closed", "queue", "track"):
            for x, r in PLANTS:
                if view[0] < r < view[1]:
                    k = 0.6 + 0.4 * math.sin(t * 3 + r)
                    _glow_dot(d, X(r), Y(x), 5, fade((255, 250, 220), k))
            if (t % 5.0) < 2.5:
                for r in (THR, 11381 - 300):
                    if view[0] < r < view[1]:
                        x0, y0 = X(r), Y(L_X)
                        d.line([Q(x0 - 16, y0 - 16), Q(x0 + 16, y0 + 16)], fill=WHITE_LT, width=int(5 * S)); d.line([Q(x0 - 16, y0 + 16), Q(x0 + 16, y0 - 16)], fill=WHITE_LT, width=int(5 * S))
        if mode == "closed":
            if t > 1.0: d.text(Q(X(THR) + 40, Y(L_X) - 80), "closed from 23:00 · lights off · construction", font=font("Bold", 34), fill=AMBER, anchor="lm")
            if t > 3.0: d.text(Q(X(THR) + 40, Y(L_X) - 130), "flashing white X at each end: 20.5 ft wide", font=font("SemiBold", 30), fill=LINE, anchor="lm")
            if t > 5.0: d.text(Q(X(6000), Y(L_X) + 70), "28 portable light plants", font=font("SemiBold", 30), fill=(255, 240, 200), anchor="mm")
        if mode in ("queue", "track"):
            for i, (call, kind, r, k) in enumerate(QUEUE):
                if r < view[0] or r > view[1]: continue
                a = ease((t - 0.5 - i * 0.7) / 0.8) if mode == "queue" else 1.0
                if a <= 0: continue
                sc = {"787": 0.3, "a340": 0.3, "737": 0.19}[k] if mode == "queue" else {"787": 0.11, "a340": 0.11, "737": 0.07}[k]
                plane_top(d, X(r), Y(TWY_X), sc * a, 0, col=fade(LINE, a))
                if mode == "queue":
                    d.text(Q(X(r) + (40 if i == 3 else 0), Y(TWY_X) + 120 + (i == 3) * 90), call, font=font("Bold", 30, mono=True), fill=fade(PAPER, a), anchor="mm")
                    d.text(Q(X(r) + (40 if i == 3 else 0), Y(TWY_X) + 156 + (i == 3) * 90), kind, font=font("Medium", 26), fill=fade(DIM, a), anchor="mm")
            if mode == "queue" and t > 4.0: d.text(Q(X(0) + 30, 1000), "waiting to take off from runway 28R", font=font("SemiBold", 34), fill=LINE, anchor="lm")
        if mode == "turn":
            fx = -21900  # F101D: about 3.6 nm before the seawall, at about 1,100 ft
            pre = [(fx - 9000, TWY_X - 9000 * math.tan(math.radians(14)) * 0.9), (fx, TWY_X)]
            u = ease(t / run_s)
            pts = [pre[0], pre[1], (fx + (0 - fx) * 1.0, TWY_X)]
            seg = [(X(r), Y(x)) for r, x in pts]
            k = u * 2
            if k < 1: d.line([Q(*seg[0]), Q(seg[0][0] + (seg[1][0] - seg[0][0]) * k, seg[0][1] + (seg[1][1] - seg[0][1]) * k)], fill=AMBER, width=int(5 * S)); cur = (seg[0][0] + (seg[1][0] - seg[0][0]) * k, seg[0][1] + (seg[1][1] - seg[0][1]) * k)
            else:
                kk = k - 1; d.line([Q(*seg[0]), Q(*seg[1])], fill=AMBER, width=int(5 * S))
                cur = (seg[1][0] + (seg[2][0] - seg[1][0]) * kk, seg[1][1])
                d.line([Q(*seg[1]), Q(*cur)], fill=RED, width=int(5 * S))
            _dashed(d, [(X(fx - 2000), Y(0)), (X(0), Y(0))], (200, 200, 190), 2, 22, 18)
            d.text(Q(X(fx - 1500), Y(0) - 40), "runway 28R, extended", font=font("SemiBold", 28), fill=LINE, anchor="lm")
            d.ellipse([Q(seg[1][0] - 10, seg[1][1] - 10), Q(seg[1][0] + 10, seg[1][1] + 10)], fill=PAPER)
            d.text(Q(seg[1][0], seg[1][1] + 50), "F101D · 23:54:28 · about 1,100 ft", font=font("Bold", 32), fill=PAPER, anchor="mm")
            if k > 1.1: d.text(Q(seg[1][0], seg[1][1] + 100), "turn right 14° … onto the line of taxiway C", font=font("Bold", 32), fill=RED, anchor="mm")
            plane_top(d, cur[0], cur[1], 0.12, 0 if k >= 1 else -48, col=AMBER)
            d.text(Q(X(-11000), 930), "3.6 nm (about 6.7 km) from F101D to the seawall", font=font("SemiBold", 30), fill=DIM, anchor="mm")
        if mode == "track":
            pts = [(-5000, 330), (-4000, 300), (-2300, 200), (-500, 150), (450, 100), (850, 89), (1250, 60), (1550, 89), (2200, 200), (2600, 250), (4000, 420)]
            u = min(1.0, t / run_s); r0_ = view[0] if r_from is None else r_from; rr = r0_ + (view[1] - r0_) * u
            d.line([Q(X(view[0]), Y(TWY_X)), Q(X(min(rr, view[1])), Y(TWY_X))], fill=RED, width=int(5 * S))
            plane_top(d, X(rr), Y(TWY_X) - 2, 0.1, 0, col=AMBER)
            hgt = next((b + (pts[i + 1][1] - b) * (rr - a) / (pts[i + 1][0] - a) for i, (a, b) in enumerate(pts[:-1]) if a <= rr <= pts[i + 1][0]), 420)
            d.text(Q(X(rr), Y(TWY_X) - 70), f"{int(hgt)} ft", font=font("ExtraBold", 44), fill=AMBER, anchor="mm")
        d.text(Q(1880, 1050), "illustration · across distances not to scale · landing direction →", font=font("Medium", 24), fill=DIM, anchor="rm")
        stamp(d, tag)
    return draw

# ---------- paperwork ----------
ATIS = ["07/08/2017 06:21:11", "QU DDLXCXA", "ATSACXA 080621", "DAI", "AN C-FKCK", "- /ATSACXA.TI2/KSFO ARR ATIS Q",
        "0556Z SFO ATIS INFO Q 0556Z. 31012KT 10SM CLR 17/09 A2993 (TWO NINER NINER THREE)",
        "QUIET BRIDGE VA IN USE. LNDG RWYS 28R. DEPG RWYS 1L. NOTAMS... RWYS 28L, 10R",
        "CLSD. RWYS 1R, 19L CLSD. TWY J CLSD, TWY S1 CLSD. TWY F CLSD BETWEEN TWY L, RWY",
        "1L, TWY F1 CLSD BTWN TWY L, RWY 1L. RY 28L ALS OTS, RY 28L/10R CL LGTS OTS",
        "MULTIPLE CRANES UP TO 275 FEET, WEST AND SOUTH OF SFO AIRPORT. ASSC IN USE AC TVT",
        "TRNSPNDR WITH MODE C ON ALL TYS AND RWYS. READBACK OF ALL RWY HOLDING",
        "INSTRUCTIONS IS REQUIRED. ALL ACFT ARE RQRD TO INCL ACFT CLSGN IN ALL RDBKS AND<",
        "ACKMTS. ...ADVS YOU HAVE INFO Q.281B"]

def atis(tag, run_s=5.0, mark_at=6.0):
    """The ACARS printout of ATIS Quebec (NTSB figure 11): 14 lines, all capitals, one font; the closure is split over
    the end of line 8 and the start of line 9."""
    def draw(d, t):
        grid(d); stamp(d, tag)
        d.rectangle([Q(140, 150), Q(1780, 930)], fill=(232, 228, 216))
        for y in range(150, 930, 26): d.line([Q(140, y), Q(1780, y)], fill=(222, 218, 206), width=S)
        n = len(ATIS); shown = n * min(1.0, t / run_s)
        fnt = font("Bold", 25, mono=True)
        for i, line in enumerate(ATIS):
            if i >= shown: break
            part = line if i + 1 <= shown else line[: int(len(line) * (shown - i))]
            d.text(Q(180, 190 + i * 50), part, font=fnt, fill=(30, 34, 44))
            d.text(Q(1740, 190 + i * 50), str(i + 1), font=font("Medium", 20), fill=(150, 146, 136), anchor="ra")
        if t > mark_at:
            k = int((t - mark_at) * 2) % 2 == 0 or t > mark_at + 2
            w = d.textlength("RWYS 28L, 10R", font=fnt) / S
            x8 = 180 + d.textlength(ATIS[7][: ATIS[7].index("RWYS 28L")], font=fnt) / S
            box = (AMBER if k else (200, 120, 40))
            d.rectangle([Q(x8 - 6, 190 + 7 * 50 - 6), Q(x8 + w + 6, 190 + 7 * 50 + 32)], outline=box, width=int(4 * S))
            d.rectangle([Q(174, 190 + 8 * 50 - 6), Q(180 + d.textlength("CLSD.", font=fnt) / S + 6, 190 + 8 * 50 + 32)], outline=box, width=int(4 * S))
            d.text(Q(960, 990), "runway 28L closed: the end of line 8 and the start of line 9", font=font("Bold", 38), fill=AMBER, anchor="mm")
    return draw

def release(tag):
    """The flight release: 27 pages; the closure NOTAM on page 8, under the heading DESTINATION on page 7."""
    def draw(d, t):
        grid(d); stamp(d, tag)
        for i in range(27):
            a = ease((t - i * 0.05) / 0.4)
            if a <= 0: continue
            col, row = i % 9, i // 9
            x, y = 170 + col * 120, 230 + row * 190
            hot = i == 7 and t > 2.2
            d.rectangle([Q(x, y), Q(x + 96, y + 140)], fill=fade((226, 222, 210), a), outline=AMBER if hot else None, width=int(5 * S))
            for k in range(9): d.line([Q(x + 12, y + 18 + k * 13), Q(x + 84 - (k * 17) % 30, y + 18 + k * 13)], fill=fade((150, 150, 150), a), width=S)
            d.text(Q(x + 48, y + 160), str(i + 1), font=font("Bold", 24, mono=True), fill=AMBER if hot else DIM, anchor="mm")
        if t > 2.2:
            d.rounded_rectangle([Q(1290, 260), Q(1800, 760)], radius=int(16 * S), fill=(232, 228, 216))
            d.text(Q(1320, 300), "PAGE 8 · DESTINATION · SFO", font=font("Bold", 24, mono=True), fill=(120, 116, 106))
            d.text(Q(1320, 380), "**NEW**", font=font("Bold", 34, mono=True), fill=(200, 40, 40))
            d.text(Q(1320, 440), "RWY 10R/28L CLSD", font=font("Bold", 42, mono=True), fill=(20, 22, 30))
            d.text(Q(1320, 500), "23:00 to 08:00", font=font("Medium", 34), fill=(60, 60, 70))
            for k in range(6): d.line([Q(1320, 570 + k * 28), Q(1760 - (k * 53) % 120, 570 + k * 28)], fill=(170, 166, 156), width=int(3 * S))
        d.text(Q(160, 950), "the flight release: 27 pages · the closure on page 8", font=font("Bold", 40), fill=LINE)
    return draw

def radnav(tag):
    """The A320's radio navigation page: the ILS box left empty (FDR: no frequency entered)."""
    def draw(d, t):
        grid(d); stamp(d, tag)
        d.rounded_rectangle([Q(160, 140), Q(1060, 960)], radius=int(26 * S), fill=(46, 50, 58), outline=(80, 86, 96), width=int(4 * S))
        d.rectangle([Q(230, 200), Q(990, 760)], fill=(4, 6, 8))
        mono = lambda s_: font("Bold", s_, mono=True)
        d.text(Q(610, 236), "RADIO NAV", font=mono(36), fill=PAPER, anchor="mm")
        rows = [("VOR1/FREQ", "FREQ/VOR2"), ("CRS", "CRS"), ("ILS /FREQ", ""), ("CRS", ""), ("ADF1/FREQ", "FREQ/ADF2")]
        for i, (l, r) in enumerate(rows):
            y = 300 + i * 92
            d.text(Q(250, y), l, font=mono(24), fill=PAPER); d.text(Q(970, y), r, font=mono(24), fill=PAPER, anchor="ra")
            if i != 2: d.text(Q(250, y + 34), "[  ]/[   ]" if i % 2 == 0 else "[ ]", font=mono(30), fill=SCREEN_C); continue
            blink = int(t * 2) % 2 == 0
            d.rectangle([Q(246, y + 30), Q(560, y + 74)], outline=AMBER if blink else (120, 80, 20), width=int(4 * S))
            d.text(Q(258, y + 34), "[    ]/[      ]", font=mono(30), fill=SCREEN_C)
        for i in range(6):
            for side in (0, 1):
                x = 196 if side == 0 else 1004; y = 330 + i * 74
                d.rectangle([Q(x - 20, y), Q(x + 20, y + 30)], fill=(70, 76, 86))
        for i, k in enumerate("ABCDEFGHI"):
            d.rounded_rectangle([Q(290 + (i % 5) * 140, 800 + (i // 5) * 70), Q(390 + (i % 5) * 140, 850 + (i // 5) * 70)], radius=int(6 * S), fill=(70, 76, 86))
        if t > 1.5:
            d.text(Q(1140, 300), "ILS runway 28R: 111.7", font=font("ExtraBold", 54), fill=PAPER)
            d.text(Q(1140, 380), "backup guidance to the centre line", font=font("Medium", 34), fill=LINE)
        if t > 3.0:
            d.text(Q(1140, 500), "Tuned by hand on this approach:", font=font("Bold", 36), fill=AMBER)
            d.text(Q(1140, 550), "the only one in Air Canada's", font=font("Medium", 34), fill=LINE)
            d.text(Q(1140, 595), "A320 database that needed it", font=font("Medium", 34), fill=LINE)
        if t > 5.0:
            d.text(Q(1140, 720), "Not entered.", font=font("ExtraBold", 60), fill=RED)
            d.text(Q(1140, 800), "Not checked.", font=font("ExtraBold", 60), fill=RED)
    return draw

def body_clock(tag):
    """23:56 in San Francisco is 02:56 on the crew's Toronto body clock; awake for 19 and 12 hours."""
    x0, x1 = 220, 1700
    X = lambda h: x0 + (x1 - x0) * (h - 6) / 24  # 06:00 to 06:00 EDT
    def draw(d, t):
        grid(d); stamp(d, tag)
        d.text(Q(500, 210), "SAN FRANCISCO", font=font("Bold", 30, mono=True), fill=DIM, anchor="mm")
        d.text(Q(500, 310), "23:56", font=font("ExtraBold", 130, mono=True), fill=PAPER, anchor="mm")
        if t > 1.2:
            d.text(Q(1420, 210), "THE CREW'S BODY CLOCK (TORONTO)", font=font("Bold", 30, mono=True), fill=DIM, anchor="mm")
            d.text(Q(1420, 310), "02:56", font=font("ExtraBold", 130, mono=True), fill=AMBER, anchor="mm")
        if t > 2.5:
            d.rectangle([Q(X(27), 470), Q(X(29), 900)], fill=(48, 30, 40))
            d.text(Q(X(28), 930), "circadian low", font=font("SemiBold", 28), fill=(230, 120, 140), anchor="mm")
            d.line([Q(x0, 900), Q(x1, 900)], fill=DIM, width=int(3 * S))
            for h in range(6, 31, 3):
                d.line([Q(X(h), 895), Q(X(h), 910)], fill=DIM, width=int(2 * S))
                d.text(Q(X(h), 960 if h not in (27, 30) else 990), f"{h % 24:02d}:00", font=font("Bold", 24, mono=True), fill=DIM, anchor="mm")
            now = X(26 + 56 / 60)
            for i, (who, start, label, col) in enumerate((("captain", 7.75, "awake more than 19 hours", AMBER), ("first officer", 14.5, "awake more than 12 hours (after a nap)", LINE))):
                y = 560 + i * 160
                k = ease((t - 3.0 - i * 0.8) / 1.5)
                if k <= 0: continue
                d.rectangle([Q(X(start), y), Q(X(start) + (now - X(start)) * k, y + 54)], fill=fade(col, 0.85))
                d.text(Q(X(start), y - 34), f"{who} · {label}", font=font("Bold", 32), fill=col, anchor="lm")
            d.line([Q(now, 450), Q(now, 900)], fill=RED, width=int(3 * S))
    return draw

# ---------- radio ----------
def radio(tag, msgs, wrap=34):
    """msgs: (second, who, time, text, colour), shown one under another as they are said."""
    def draw(d, t):
        grid(d); stamp(d, tag)
        y = 170
        for at, who, when, txt, col in msgs:
            if t < at - 4.0: break  # the box (who, when) shows before the words, so the frame is never empty
            k = max(0.0, min(1.0, (t - at) / max(1.2, len(txt) / 28)))
            lines = textwrap.wrap(txt, wrap)
            hgt = 90 + 62 * len(lines)
            d.rounded_rectangle([Q(140, y), Q(1780, y + hgt)], radius=int(18 * S), outline=col, width=int(4 * S), fill=(16, 20, 30))
            d.text(Q(180, y + 42), who, font=font("ExtraBold", 36), fill=col, anchor="lm")
            d.text(Q(1740, y + 42), when, font=font("Bold", 30, mono=True), fill=DIM, anchor="rm")
            shown = txt[: int(len(txt) * k)]
            for j, part in enumerate(textwrap.wrap(shown, wrap)):
                d.text(Q(180, y + 100 + j * 62), part, font=font("Bold", 46, mono=True), fill=PAPER, anchor="lm")
            if 0 < k < 1:
                for b in range(18):
                    hh = 6 + 20 * abs(math.sin(b * 1.7 + t * 7))
                    d.line([Q(760 + b * 24, y + 42 - hh), Q(760 + b * 24, y + 42 + hh)], fill=fade(col, 0.6), width=int(4 * S))
            y += hgt + 30
    return draw

# ---------- the height profile over taxiway C ----------
PATH = [(-4500, 330), (-4000, 300), (-2300, 200), (-500, 150), (450, 100), (850, 89), (1250, 60), (1550, 89), (1700, 130), (2200, 200), (2600, 250), (3000, 300)]
EVENTS = [(-4000, 300, "23:55:45", "\"…cleared to land?\""), (-2300, 200, "23:55:52", "tower: \"no one on 28R but you\""),
          (-500, 150, "23:55:59", "UAL1: \"where is that guy going?\""), (450, 100, "23:56:03", "over UAL1 · 100 ft"),
          (850, 89, "23:56:05", "go-around · 89 ft"), (1250, 60, "23:56:07", "over PAL115 · about 60 ft"),
          (2200, 200, "23:56:11", "over UAL863 · 200 ft"), (2600, 250, "23:56:12", "over UAL1118 · 250 ft")]

def jet_side(d, xm, yg, L, fin, dia, belly, sx, sy, engines=2, col=LINE, fill=BG, pitch=0.0, gear=True, lw=3):
    """An airliner from the side, nose to the right, sized in feet. (xm, yg): main wheels' ground point on screen;
    sx, sy: pixels per foot across and up. belly: height of the fuselage's underside above the main wheels."""
    a = math.radians(pitch); gx = 0.48 * L
    def P(x, y):
        x, y = x - gx, y
        xr, yr = x * math.cos(a) - y * math.sin(a), x * math.sin(a) + y * math.cos(a)
        return Q(xm + xr * sx, yg - yr * sy)
    top, b = belly + dia, belly
    body = [(0, b + dia * 0.62), (0.07 * L, top), (0.86 * L, top), (0.94 * L, b + dia * 0.86), (0.985 * L, b + dia * 0.55), (L, b + dia * 0.38),
            (0.985 * L, b + dia * 0.18), (0.93 * L, b), (0.22 * L, b), (0.08 * L, b + dia * 0.42)]
    finp = [(0.05 * L, top), (0.0 * L, fin), (0.065 * L, fin), (0.2 * L, top)]
    d.polygon([P(*p) for p in finp], fill=fill); d.line([P(*p) for p in finp], fill=col, width=int(lw * S))
    d.polygon([P(0.02 * L, b + dia * 0.75), P(-0.03 * L, b + dia * 0.8), P(-0.03 * L, b + dia * 0.66), P(0.05 * L, b + dia * 0.62)], fill=fill, outline=col)
    if gear:
        for gxx in (0.48 * L, 0.88 * L):
            d.line([P(gxx, b), P(gxx, belly * 0.25)], fill=col, width=int(lw * S))
            d.ellipse([P(gxx - belly * 0.25, belly * 0.5), P(gxx + belly * 0.25, 0)], outline=col, width=int(lw * 0.8 * S))
    d.polygon([P(*p) for p in body], fill=fill); d.line([P(*p) for p in body + [body[0]]], fill=col, width=int(lw * S))
    d.polygon([P(0.34 * L, b + dia * 0.2), P(0.58 * L, b + dia * 0.2), P(0.6 * L, b + dia * 0.3), P(0.36 * L, b + dia * 0.3)], fill=fill, outline=col)
    for k in range(engines // 2):
        e0 = 0.38 * L + k * 0.1 * L
        d.rounded_rectangle([P(e0, b + dia * 0.15), P(e0 + 0.09 * L, b - dia * 0.3)], radius=2, fill=fill, outline=col, width=int(lw * 0.8 * S))
    for i in range(int(L / 7)):
        x = 0.12 * L + i * 7
        if x > 0.84 * L: break
        d.ellipse([P(x, b + dia * 0.66), P(x + 1.6, b + dia * 0.56)], outline=col)
    d.polygon([P(0.93 * L, b + dia * 0.8), P(0.975 * L, b + dia * 0.62), P(0.95 * L, b + dia * 0.6), P(0.92 * L, b + dia * 0.72)], fill=(30, 34, 44), outline=col)

SIDE = {"787": (206, 56, 19, 8), "a340": (209, 55, 18.5, 8), "737": (110, 41, 12.3, 6), "a320": (123, 39, 13, 5)}  # length, fin top, diameter, belly

def profile(tag, run_s=12.0, egpws=False, still=False):
    """The last 7,500 ft: height (ft, true) against distance past the seawall (compressed). The four airliners stand
    on taxiway C at their places from the NTSB's table 1, drawn at their true heights."""
    x0, x1, yg = 200, 1760, 860
    X = lambda r: x0 + (x1 - x0) * (r + 4500) / 7500
    Yh = lambda h: yg - 560 * h / 350
    def draw(d, t):
        grid(d); stamp(d, tag)
        d.rectangle([Q(x0, yg), Q(X(0), yg + 40)], fill=BAY); d.rectangle([Q(X(0), yg), Q(x1, yg + 40)], fill=(26, 29, 35))
        d.line([Q(X(0), yg - 10), Q(X(0), yg + 40)], fill=(90, 96, 110), width=int(3 * S))
        d.text(Q(X(0), yg + 70), "seawall", font=font("SemiBold", 26), fill=DIM, anchor="mm")
        d.text(Q(X(-2600), yg + 70), "over the bay", font=font("SemiBold", 26), fill=DIM, anchor="mm")
        d.text(Q(X(1800), yg + 70), "over taxiway C", font=font("SemiBold", 26), fill=GREEN_LT, anchor="mm")
        for h in (100, 200, 300):
            d.line([Q(x0, Yh(h)), Q(x1, Yh(h))], fill=(30, 38, 54), width=int(2 * S))
            d.text(Q(x0 - 16, Yh(h)), f"{h} ft", font=font("Bold", 24, mono=True), fill=DIM, anchor="rm")
        sx, sy = (x1 - x0) / 7500, 560 / 350
        for call, kind, r, k in QUEUE:
            L, fin, dia, belly = SIDE[k]
            jet_side(d, X(r), yg, L, fin, dia, belly, sx * 3.0, sy, engines=4 if k == "a340" else 2, col=PAPER if call == "PAL115" else LINE, lw=2, gear=False)
            d.text(Q(X(r), Yh(fin) - 22 - (30 if call in ("UAL863",) else 0)), call, font=font("Bold", 24, mono=True), fill=PAPER, anchor="mm")
        u = 1.0 if still else min(1.0, t / run_s)
        rr = -4500 + 7500 * u
        pts = [p for p in PATH if p[0] <= rr]
        nxt = next((i for i, p in enumerate(PATH) if p[0] > rr), None)
        if nxt:
            a, b = PATH[nxt - 1], PATH[nxt]; hh = a[1] + (b[1] - a[1]) * (rr - a[0]) / (b[0] - a[0]); pts.append((rr, hh))
        else: hh = PATH[-1][1]
        if len(pts) >= 2: d.line([Q(X(r), Yh(h)) for r, h in pts], fill=AMBER, width=int(5 * S))
        if not still: d.ellipse([Q(X(rr) - 12, Yh(hh) - 12), Q(X(rr) + 12, Yh(hh) + 12)], fill=AMBER)
        shown = [e for e in EVENTS if e[0] <= rr]
        for i, (r, h, when, txt) in enumerate(shown):
            d.ellipse([Q(X(r) - 8, Yh(h) - 8), Q(X(r) + 8, Yh(h) + 8)], fill=RED if r > 0 else PAPER)
        if shown and not still:
            r, h, when, txt = shown[-1]
            d.text(Q(960, 150), when, font=font("Bold", 40, mono=True), fill=AMBER, anchor="mm")
            d.text(Q(960, 208), txt, font=font("Bold", 42), fill=PAPER, anchor="mm")
        if still:
            for i, (r, h, when, txt) in enumerate(EVENTS):
                if r <= 0: continue
                d.text(Q(X(r) + (10 if i % 2 else -10), Yh(h) - 50 - (i % 2) * 40), txt.split(" · ")[-1], font=font("Bold", 26), fill=PAPER, anchor="lm" if i % 2 else "rm")
        if egpws and t > 1.0:
            ex, eh = -2600, 235
            d.ellipse([Q(X(ex) - 12, Yh(eh) - 12), Q(X(ex) + 12, Yh(eh) + 12)], fill=CYAN)
            d.text(Q(X(ex), Yh(eh) - 90), "\"CAUTION TAXIWAY, CAUTION TAXIWAY\"", font=font("ExtraBold", 38), fill=CYAN, anchor="mm")
            d.text(Q(X(ex), Yh(eh) - 44), "simulated alert · 235 ft · 2,600 ft before the seawall", font=font("SemiBold", 30), fill=CYAN, anchor="mm")
        d.text(Q(1880, 1050), "heights true · distances compressed (NTSB table 1)", font=font("Medium", 24), fill=DIM, anchor="rm")
    return draw

def closeup(tag, run_s=7.0):
    """To scale (feet): the A320 passing over the A340's fin, slowed down. NTSB: about 13.5 ft (10 to 20 ft) between
    ACA759's fuselage and PAL115's fin; the A340 is 55 ft tall."""
    ft, yg = 7.2, 930
    def draw(d, t):
        d.rectangle([Q(0, 0), Q(W, H)], fill=NIGHT); stamp(d, tag)
        d.rectangle([Q(0, yg), Q(W, H)], fill=(20, 22, 28))
        for x in range(0, W, 360): _glow_dot(d, x + 40, yg + 30, 4, GREEN_LT)
        L, fin, dia, belly = SIDE["a340"]
        jet_side(d, 1080, yg, L, fin, dia, belly, ft, ft, engines=4, col=LINE, fill=NIGHT)
        d.text(Q(1300, yg + 70), "PAL115 · Airbus A340 · 55 ft tall · waiting to take off", font=font("Bold", 34), fill=LINE, anchor="mm")
        La, fa, da, ba = SIDE["a320"]
        u = t / run_s
        fin_x = 1080 + (0.0325 * L - 0.48 * L) * ft  # the fin tip on screen
        xm = fin_x - 0.15 * La * ft + (u - 0.55) * 2200
        pitch = 0.0 if u < 0.6 else min(6.0, (u - 0.6) * 20)
        lift = 0.0 if u < 0.7 else (u - 0.7) * 60
        jet_side(d, xm, yg - (fin + 13.5 - 0.0 + lift) * ft + belly * 0 - 0 * ft, La, fa, da, 0.0001, ft, ft, engines=2, col=AMBER, fill=NIGHT, pitch=pitch, gear=False)
        d.text(Q(max(300, min(1620, xm)), yg - (fin + 13.5 + da + lift) * ft - 50), "ACA759 · Airbus A320", font=font("Bold", 36), fill=AMBER, anchor="mm")
        if 0.35 < u < 0.85:
            y_top, y_bot = yg - (fin + 13.5) * ft, yg - fin * ft
            d.line([Q(fin_x + 30, y_top), Q(fin_x + 30, y_bot)], fill=PAPER, width=int(3 * S))
            for yy in (y_top, y_bot): d.line([Q(fin_x + 14, yy), Q(fin_x + 46, yy)], fill=PAPER, width=int(3 * S))
            d.text(Q(fin_x + 60, (y_top + y_bot) / 2 + 30), "about 13.5 ft (10 to 20 ft)", font=font("ExtraBold", 46), fill=PAPER, anchor="lm", stroke_width=5, stroke_fill=NIGHT)
        d.text(Q(960, 120), "23:56:07 · drawn to scale · slow motion", font=font("Bold", 34, mono=True), fill=DIM, anchor="mm")
    return draw

def assc(tag, run_s=8.0):
    """The tower's surface display (ASSC), illustration: the ACA759 tag just right of the runway centre line, normal on
    this approach; then gone for 12 seconds. No alert. One controller on every position."""
    def draw(d, t):
        grid(d); stamp(d, tag)
        d.rounded_rectangle([Q(120, 170), Q(1180, 900)], radius=int(18 * S), fill=(4, 8, 14), outline=DIM, width=int(6 * S))
        for xc, col, name in ((-750, (36, 40, 46), "28L"), (0, (56, 62, 70), "28R"), (TWY_X, (40, 46, 52), "C")):
            y = 520 + xc * 0.22
            w = 16 if name != "C" else 7
            d.rectangle([Q(420, y - w), Q(1140, y + w)], fill=col)
            d.text(Q(1150, y), name, font=font("Bold", 24, mono=True), fill=(110, 120, 130), anchor="lm")
        for i, (call, kind, r, k) in enumerate(QUEUE):
            x = 440 + r * 0.12; y = 520 + TWY_X * 0.22
            d.rectangle([Q(x - 7, y - 7), Q(x + 7, y + 7)], fill=SCREEN_G)
        u = min(1.0, t / run_s); gone = 0.55 < u < 0.9
        x = 160 + 280 * min(1.0, u / 0.55) + (0 if u < 0.9 else 20 + 200 * (u - 0.9))
        y = 520 + 16
        if not gone:
            d.rectangle([Q(x - 9, y - 9), Q(x + 9, y + 9)], fill=SCREEN_G)
            d.line([Q(x, y), Q(x - 40, y + 90)], fill=SCREEN_G, width=int(2 * S))
            d.text(Q(x - 44, y + 110), "ACA759", font=font("Bold", 30, mono=True), fill=SCREEN_G, anchor="mm")
        else:
            d.text(Q(560, 820), "tag gone · 12 s outside the coverage", font=font("Bold", 30), fill=AMBER, anchor="mm")
        d.text(Q(650, 860), "AIRPORT SURFACE DISPLAY (ILLUSTRATION)", font=font("Bold", 24, mono=True), fill=DIM, anchor="mm")
        if t > 1.0:
            d.text(Q(1260, 260), "just right of the centre line", font=font("Bold", 36), fill=LINE)
            d.text(Q(1260, 306), "normal on this approach", font=font("Medium", 32), fill=DIM)
        if t > 3.0:
            d.text(Q(1260, 430), "No alert", font=font("ExtraBold", 64), fill=RED)
            d.text(Q(1260, 500), "not designed for a plane", font=font("Medium", 32), fill=LINE)
            d.text(Q(1260, 540), "lined up with a taxiway", font=font("Medium", 32), fill=LINE)
        if t > 5.0:
            d.text(Q(1260, 680), "One controller", font=font("ExtraBold", 56), fill=AMBER)
            d.text(Q(1260, 740), "every tower position, since 23:49", font=font("Medium", 32), fill=LINE)
    return draw

def cvr_loop(tag, run_s=8.0):
    """The voice recorder keeps the last 2 hours. The airplane flew on; the night was recorded over."""
    def draw(d, t):
        grid(d); stamp(d, tag)
        cx, cy, r = 560, 560, 300
        d.ellipse([Q(cx - r, cy - r), Q(cx + r, cy + r)], outline=DIM, width=int(18 * S))
        u = min(1.0, t / run_s)
        a0 = -90 + 340 * u
        if u < 0.85: d.arc([Q(cx - r, cy - r), Q(cx + r, cy + r)], a0, a0 + 30, fill=RED, width=int(18 * S))
        sweep = 360 * ((t * 0.5) % 1)
        d.arc([Q(cx - r, cy - r), Q(cx + r, cy + r)], sweep, sweep + 8, fill=PAPER, width=int(22 * S))
        d.text(Q(cx, cy - 40), "2 hours", font=font("ExtraBold", 80), fill=PAPER, anchor="mm")
        d.text(Q(cx, cy + 40), "then it records over itself", font=font("Medium", 32), fill=LINE, anchor="mm")
        if u < 0.85:
            ang = math.radians(a0 + 15)
            d.text(Q(cx + (r + 70) * math.cos(ang), cy + (r + 70) * math.sin(ang)), "23:56", font=font("Bold", 34, mono=True), fill=RED, anchor="mm")
        d.text(Q(1060, 300), "The airplane flew on", font=font("ExtraBold", 56), fill=PAPER)
        n = int(8 * u)
        for i in range(8):
            d.rectangle([Q(1060 + i * 90, 400), Q(1130 + i * 90, 450)], fill=AMBER if i < n else (40, 46, 58))
        d.text(Q(1060, 500), f"{n} flights · more than 41 hours of data on the FDR", font=font("Bold", 32), fill=LINE)
        if u > 0.85:
            d.text(Q(1060, 640), "Voice recording:", font=font("Bold", 44), fill=LINE)
            d.text(Q(1060, 710), "overwritten", font=font("ExtraBold", 80), fill=RED)
    return draw

def route(tag, run_s=7.0):
    """Toronto to San Francisco, thunderstorms about midway (21:45 PDT). Schematic."""
    tor, sfo = (1600, 420), (330, 560)
    def draw(d, t):
        grid(d); stamp(d, tag)
        u = ease(t / run_s)
        pts = [(tor[0] + (sfo[0] - tor[0]) * k / 40, tor[1] + (sfo[1] - tor[1]) * k / 40 - 140 * math.sin(math.pi * k / 40)) for k in range(41)]
        n = max(2, int(41 * u))
        for (cx, cy) in ((980, 330), (1040, 290), (930, 300), (1010, 360)):  # storm cells
            for k, col in ((70, (40, 60, 40)), (46, (60, 100, 50)), (24, (180, 150, 50))):
                d.ellipse([Q(cx - k, cy - k * 0.8), Q(cx + k, cy + k * 0.8)], fill=col)
        d.text(Q(990, 200), "thunderstorms · about 21:45 PDT", font=font("SemiBold", 30), fill=(200, 200, 140), anchor="mm")
        d.line([Q(*p) for p in pts[:n]], fill=AMBER, width=int(5 * S))
        x, y = pts[n - 1]; d.ellipse([Q(x - 12, y - 12), Q(x + 12, y + 12)], fill=AMBER)
        for (px, py), name, sub in ((tor, "TORONTO", "took off about 18:58 PDT · 49 min late"), (sfo, "SAN FRANCISCO", "planned to land 23:03")):
            d.ellipse([Q(px - 10, py - 10), Q(px + 10, py + 10)], fill=PAPER)
            d.text(Q(px, py + 50), name, font=font("Bold", 36, mono=True), fill=PAPER, anchor="mm")
            d.text(Q(px, py + 96), sub, font=font("Medium", 30), fill=LINE, anchor="mm")
        if t > run_s * 0.6: d.text(Q(960, 900), "both pilots start to feel tired", font=font("Bold", 44), fill=AMBER, anchor="mm")
    return draw
