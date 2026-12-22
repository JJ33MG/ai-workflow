"""Drawings only FedEx 1432 / Southwest 708 needs (22 Dec): Austin, 4 Feb 2023, freezing fog. The FedEx pilots' view
down runway 18L through the fog (approach lights, runway lights, the 737's white wingtip lights and silhouette), the
approach and the end of the runway from above on one clock (the 737 on taxiway B and the FedEx 767 miles out, the
2-mile rule), the tower's view into the fog, the morning's departures (NTSB table 2), the 19-second run-up, the two
jets side by side at true scale over the runway, the climb-out, the gap against the 767's length, the voice recorders.
Every position and time comes from NTSB AIR-24-02 (research/fedex_1432_southwest_708.md); where the report gives no
geometry (taxiway layout, wingspans, pitch) the drawing is an illustration and says so on screen."""
import math
from bbkit import *
from scenes_sas751 import _arrow, _dashed
from scenes_ac759 import jet_side, radio, GREEN_LT, WHITE_LT, RED_LT
from scenes_jal516 import plane_top

FOG_TOP, FOG_LOW = (22, 25, 32), (50, 54, 62)
NIGHT = (10, 12, 18)
SWA_C, FDX_C = AMBER, (196, 170, 255)  # Southwest amber (the jet on the runway), FedEx violet-white
MI = 5280.0  # the report's miles are statute miles (1.5 miles = 8,000 ft, p. 26)

def mix(a, b, k):
    k = max(0.0, min(1.0, k)); return tuple(int(a[i] * (1 - k) + b[i] * k) for i in range(3))

def lerp_pts(pts, T):
    """Piecewise-linear value at clock T (seconds after 06:38:00) from [(T, v...), ...]."""
    if T <= pts[0][0]: return pts[0][1:]
    for a, b in zip(pts, pts[1:]):
        if T <= b[0]:
            k = (T - a[0]) / (b[0] - a[0]); return tuple(a[i] + (b[i] - a[i]) * k for i in range(1, len(a)))
    return pts[-1][1:]

def clock(T):
    s = int(round(6 * 3600 + 38 * 60 + T)); return f"{s // 3600:02d}:{s % 3600 // 60:02d}:{s % 60:02d}"

# ---------- the NTSB timeline (T = seconds after 06:38:00 CST) ----------
# FedEx: GPS position along the runway from the 18L threshold (ft, negative = before it) and height above ground (ft).
FDX = [(47, -4.4 * MI, 1300), (58, -3.9 * MI, 1150), (73, -3.3 * MI, 980), (86, -2.8 * MI, 840), (89, -2.6 * MI, 790),
       (104, -2.0 * MI, 650), (115, -7950, 440), (130, -0.8 * MI, 300), (134, -3340, 270), (145, -650, 200), (148, 0, 100),
       (149, 150, 70), (151.5, 750, 31), (157, 2020, 190), (170, 5050, 520), (187, 9000, 1420)]
# Southwest on the taxiway: feet travelled along its path to the runway (550 ft = the hold-short line).
SWA_TWY = [(47, 0), (58, 150), (73, 370), (86, 550), (100, 640), (104, 700)]
# Southwest on the runway: GPS position from the threshold (ft) and height (ft).
SWA_RWY = [(104, 50, 0), (115, 55, 0), (134, 60, 0), (138, 120, 0), (141, 250, 0), (144, 490, 0), (146, 680, 0), (148, 900, 0),
           (149, 1020, 0), (151.5, 1430, 0), (157, 2200, 0), (164, 3500, 0), (170, 5000, 0), (174, 6300, 80), (183, 8500, 280), (187, 9500, 370)]
def fdx(T): return lerp_pts(FDX, T)
def swa_x(T): return lerp_pts(SWA_RWY, T) if T >= 104 else (None, 0)
def fdx_pitch(T): return 2.5 if T < 149 else min(11.0, 2.5 + (T - 149) * 1.4)

# Taxiway path (ft): x along the runway, y to the side (positive = towards the parallel taxiway). Illustration of figure 1.
TWY_PATH = [(400, 330), (60, 330), (20, 290), (20, 130), (20, 70), (40, 20), (55, 0)]
HOLD_Y = 130
def twy_point(dist):
    left = dist
    for a, b in zip(TWY_PATH, TWY_PATH[1:]):
        L = math.hypot(b[0] - a[0], b[1] - a[1])
        if left <= L:
            k = left / L; return (a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, math.degrees(math.atan2(b[1] - a[1], b[0] - a[0])))
        left -= L
    a, b = TWY_PATH[-2], TWY_PATH[-1]
    return (b[0], b[1], 0.0)

def glow(d, x, y, r, col, a, bg):
    """A light in fog: halo and core mixed into the fog colour by its visibility a (0..1)."""
    if a < 0.02: return
    for k, f in ((3.2, 0.16), (2.0, 0.35), (1.0, 1.0)):
        rr = r * k; d.ellipse([Q(x - rr, y - rr), Q(x + rr, y + rr)], fill=mix(bg, col, a * f))

# ---------- the FedEx pilots' view down runway 18L ----------
def fog_view(tag, T0, T1, dur, hook=False, sil=False, note="", clockshow=True):
    """Camera in the 767's cockpit (eye about 15 ft above the radio altimeter height), looking down the runway. The
    737 stands or rolls on the centre line; it shows only as far as the fog lets it. Fog density is an illustration
    (RVR that morning: 600 to 1,400 ft)."""
    F, Lv = 1500.0, 1500.0
    def draw(d, t):
        T = T0 + (T1 - T0) * min(1.0, t / dur)
        xc, h = fdx(T); hc = h + 15
        HZ = 300 + fdx_pitch(T) * 1500 * 0.0175 - 2.5 * 26
        for y in range(0, H, 6):  # the fog: dark above, lighter towards the lit ground
            k = max(0.0, min(1.0, (y - 40) / (HZ + 280)))
            d.rectangle([Q(0, y), Q(W, y + 6)], fill=mix(FOG_TOP, FOG_LOW, k))
        for i in range(5):  # slow fog banks
            yy = HZ + 40 + i * 90 + 20 * math.sin(t * 0.4 + i)
            xx = (t * 30 * (1 + i * 0.3) + i * 400) % 2600 - 400
            d.ellipse([Q(xx - 500, yy - 40), Q(xx + 500, yy + 40)], fill=mix(FOG_LOW, (70, 74, 82), 0.35))
        def P(lat, x, y=0.0):
            z = x - xc
            if z < 30: return None
            return (960 + F * lat / z, HZ + F * (hc - y) / z, z)
        g0 = P(0, max(xc + 400, -2400), 0)
        if g0:
            for k in range(6, 0, -1):  # the fog lit from below by the approach and runway lights
                rw, rh = 260 * k, 34 * k
                d.ellipse([Q(960 - rw, g0[1] - rh), Q(960 + rw, g0[1] + rh * 0.6)], fill=mix(FOG_LOW, (92, 94, 98), 0.12 * (7 - k) / 6 + 0.04))
        lights = []
        for x in range(-2400, -50, 100):  # approach light barrettes (5 lights) and the running "rabbit"
            for lat in (-12, -6, 0, 6, 12): lights.append((lat, x, 0, WHITE_LT, 1.0))
        lights.append((0, -2400 + int((t * 2.0) % 1.0 * 14) * 100, 2, (255, 255, 255), 2.2))  # the sequenced flasher, twice a second
        for lat in range(-75, 80, 10): lights.append((lat, 0, 0, GREEN_LT, 1.0))
        for x in range(0, 9001, 200):
            for lat in (-80, 80): lights.append((lat, x, 0, WHITE_LT, 1.0))
        for x in range(50, 9001, 50): lights.append((0, x, 0, WHITE_LT, 0.8))
        for x in range(100, 3001, 100):
            for lat in (-50, -44, -38, 38, 44, 50): lights.append((lat, x, 0, WHITE_LT, 0.7))
        for lat, x, y, col, s in sorted(lights, key=lambda L: -(L[1] - xc)):
            p = P(lat, x, y)
            if not p: continue
            a = min(1.0, 1.3 * math.exp(-p[2] / 2300.0))
            glow(d, p[0], p[1], max(1.6, 900 * s / p[2]), col, a, mix(FOG_TOP, FOG_LOW, 0.8))
        sx, _ = swa_x(T)
        if sx is not None:
            p0 = P(0, sx, 0)
            if p0:
                z = p0[2]; ks = min(0.9, math.exp(-z / 900.0)); kl = min(1.0, 1.6 * math.exp(-z / 1400.0))
                if sil and ks > 0.03:  # the 737 from behind: fuselage, wings, fin, engines (span about 113 ft, illustration)
                    dark = mix(FOG_LOW, NIGHT, ks)
                    def PP(lat, y): q = P(lat, sx, y); return Q(q[0], q[1])
                    d.polygon([PP(-56, 9), PP(-6, 7), PP(6, 7), PP(56, 9), PP(56, 8), PP(6, 4), PP(-6, 4), PP(-56, 8)], fill=dark)
                    c = P(0, sx, 10); r = F * 6.2 / z
                    d.ellipse([Q(c[0] - r, c[1] - r), Q(c[0] + r, c[1] + r)], fill=dark)
                    d.polygon([PP(-1.5, 14), PP(1.5, 14), PP(0.8, 41), PP(-0.8, 41)], fill=dark)
                    for lat in (-16, 16):
                        e = P(lat, sx, 5); re = F * 3.4 / z
                        d.ellipse([Q(e[0] - re, e[1] - re), Q(e[0] + re, e[1] + re)], fill=dark)
                for lat in (-56, 56):  # aft-facing white position lights on the wingtips
                    q = P(lat, sx, 9)
                    if q: glow(d, q[0], q[1], max(4.0, 2600 / z), (255, 255, 255), kl, FOG_LOW)
                q = P(-56, sx, 9)
                if sil and q and t > 1.0:
                    _arrow(d, (q[0] - 260, q[1] + 190), (q[0] - 14, q[1] + 14), PAPER, w=3)
                    d.text(Q(q[0] - 270, q[1] + 215), "\"left white position light\"", font=font("Bold", 34), fill=PAPER, anchor="mm", stroke_width=4, stroke_fill=FOG_TOP)
                if int(t * 1.1) % 2 == 0:
                    q = P(0, sx, 17)
                    if q: glow(d, q[0], q[1], max(3.0, 2000 / z), RED_LT, kl, FOG_LOW)
                if hook:
                    q = P(0, sx, 20)
                    bx, by = q[0], q[1]
                    _dashed(d, [(bx - 150, by - 90), (bx + 150, by - 90), (bx + 150, by + 50), (bx - 150, by + 50), (bx - 150, by - 90)], SWA_C, w=3)
                    d.text(Q(bx, by - 130), "SOUTHWEST 708 · 128 ON BOARD", font=font("ExtraBold", 40), fill=SWA_C, anchor="mm", stroke_width=4, stroke_fill=FOG_TOP)
                    d.text(Q(bx, by + 90), "on the runway, hidden in the fog", font=font("SemiBold", 32), fill=PAPER, anchor="mm", stroke_width=4, stroke_fill=FOG_TOP)
        # the windscreen frame: the posts at the sides, so the runway ahead stays clear
        d.polygon([Q(0, 0), Q(W, 0), Q(W, 60), Q(0, 60)], fill=NIGHT)
        d.polygon([Q(0, 60), Q(70, 60), Q(20, H - 150), Q(0, H - 150)], fill=NIGHT)
        d.polygon([Q(W, 60), Q(W - 70, 60), Q(W - 20, H - 150), Q(W, H - 150)], fill=NIGHT)
        d.rectangle([Q(0, H - 150), Q(W, H)], fill=NIGHT)
        d.text(Q(60, H - 100), tag, font=font("Bold", 26, mono=True), fill=DIM)
        if clockshow:
            d.text(Q(60, H - 52), f"{clock(T)} CST", font=font("Bold", 32, mono=True), fill=AMBER)
            d.text(Q(W - 60, H - 100), f"FEDEX 1432 · {int(h):,} FT", font=font("Bold", 32, mono=True), fill=FDX_C, anchor="rs")
            dist = -xc
            d.text(Q(W - 60, H - 52), (f"{dist / MI:.1f} MI TO THE RUNWAY" if dist > 1500 else ("OVER THE RUNWAY" if dist < 0 else f"{int(dist):,} FT TO THE RUNWAY")),
                   font=font("Bold", 28, mono=True), fill=LINE, anchor="rs")
        if note: d.text(Q(960, H - 75), note, font=font("SemiBold", 34), fill=PAPER, anchor="mm")
    return draw

# ---------- the approach and the end of the runway, from above, on one clock ----------
EVENTS = [(47, "SWA: \"we're short of one eight left… we're ready\""), (58, "Tower clears SWA for takeoff · \"3-mile final\""),
          (73, "SWA reads back · still 180 ft from the hold-short line"), (86, "SWA at the hold-short line"),
          (89, "FedEx: \"confirm cleared to land?\""), (100, "Tower: 737 \"departing prior to your arrival\""),
          (115, "SWA lined up · stopped · engine run-up"), (130, "Tower: \"confirm on the roll?\" · SWA: \"rollin' now\""),
          (134, "SWA starts to roll"), (148, "FedEx over the runway threshold"), (149, "FedEx: go-around")]

def approach_map(tag, T0, T1, dur, xr=(-450, 1550), big=1.5):
    """Top: the FedEx 767 on the approach, in miles, with the 2-mile rule. Bottom: the end of runway 18L in feet,
    taxiway B (illustration), the 737 on its NTSB path, fog over everything the tower could not see. Aircraft drawn
    `big` times their size."""
    x0, x1 = 160, 1760
    X = lambda f: x0 + (x1 - x0) * (f - xr[0]) / (xr[1] - xr[0])
    ppf = (x1 - x0) / (xr[1] - xr[0]); ycl = 610
    Yl = lambda lat: ycl + lat * ppf
    AX = lambda mi: 1760 - 1500 * mi / 5.0
    def draw(d, t):
        T = T0 + (T1 - T0) * min(1.0, t / dur)
        grid(d); stamp(d, tag)
        d.text(Q(1860, 50), f"{clock(T)} CST", font=font("Bold", 40, mono=True), fill=AMBER, anchor="ra")
        ev = [e for e in EVENTS if e[0] <= T]
        if ev: d.text(Q(960, 125), ev[-1][1], font=font("Bold", 36), fill=PAPER, anchor="mm")
        # top strip: the final approach in miles
        ya = 250
        d.line([Q(AX(5), ya), Q(AX(0), ya)], fill=DIM, width=int(3 * S))
        for m in range(0, 6):
            d.line([Q(AX(m), ya - 12), Q(AX(m), ya + 12)], fill=DIM, width=int(2 * S))
            d.text(Q(AX(m), ya + 40), f"{m} mi", font=font("Bold", 24, mono=True), fill=DIM, anchor="mm")
        _dashed(d, [(AX(2), ya - 30), (AX(2), ya + 60)], RED, w=4)
        d.text(Q(AX(2), ya + 80), "2-MILE RULE", font=font("Bold", 26, mono=True), fill=RED, anchor="mm")
        d.text(Q(AX(0) + 20, ya), "RWY 18L", font=font("Bold", 26, mono=True), fill=LINE, anchor="lm")
        fx, fh = fdx(T); mi = -fx / MI
        if mi > 0:
            px = AX(min(5.0, mi)); plane_top(d, px, ya, 0.08, 0, col=FDX_C)
            d.text(Q(px, ya - 50), f"FEDEX 1432 · {mi:.1f} mi · {int(fh)} ft", font=font("Bold", 28, mono=True), fill=FDX_C, anchor="mm")
        rolling = T >= 134
        if T >= 104 and not rolling and mi < 2.0:
            d.text(Q(AX(3.5), ya + 90), "inside 2 miles · the 737 is not rolling", font=font("ExtraBold", 34), fill=RED, anchor="mm")
        # bottom: the end of the runway
        top, bot = 400, 1000
        d.rectangle([Q(60, top), Q(1860, bot)], fill=(34, 38, 44))
        d.rectangle([Q(max(60, X(0)), Yl(-75)), Q(1860, Yl(75))], fill=(48, 50, 56))
        d.line([Q(max(60, X(0)), ycl), Q(1860, ycl)], fill=(120, 124, 130), width=int(2 * S))
        d.line([Q(X(0), Yl(-75)), Q(X(0), Yl(75))], fill=GREEN_LT, width=int(4 * S))
        for i in range(4):  # threshold bars
            for sg in (-1, 1):
                y_a, y_b = sorted((Yl(sg * (15 + i * 14)), Yl(sg * (22 + i * 14)))); d.rectangle([Q(X(10), y_a), Q(X(130), y_b)], fill=(150, 150, 150))
        for p, q in zip(TWY_PATH, TWY_PATH[1:]):
            d.line([Q(X(p[0]), Yl(p[1])), Q(X(q[0]), Yl(q[1]))], fill=(60, 62, 66), width=int(70 * ppf * S))
        d.line([Q(X(400), Yl(330)), Q(1860, Yl(330))], fill=(60, 62, 66), width=int(70 * ppf * S))
        d.line([Q(X(-10), Yl(HOLD_Y)), Q(X(50), Yl(HOLD_Y))], fill=(240, 200, 60), width=int(5 * S))
        d.text(Q(X(-30), Yl(HOLD_Y)), "hold-short line", font=font("SemiBold", 26), fill=(240, 200, 60), anchor="rm")
        d.text(Q(X(-30), Yl(230)), "TWY B", font=font("Bold", 26, mono=True), fill=LINE, anchor="rm")
        d.text(Q(X(800), Yl(-150)), "RUNWAY 18L · 9,000 FT · landing and takeoff this way →", font=font("Bold", 28), fill=LINE, anchor="mm")
        for i in range(14):  # fog streaks drifting over the field
            fxp = (i * 211 + t * 22 * (1 + i % 3)) % 2100 - 200; fy = top + 30 + (i * 97) % 560
            d.line([Q(max(60, fxp - 260), fy), Q(min(1860, fxp + 260), fy)], fill=(74, 80, 92), width=int(10 * S))
        # the aircraft as ADS-B recorded them
        if T < 104:
            x, y, ang = twy_point(lerp_pts(SWA_TWY, T)[0])
            plane_top(d, X(x), Yl(y), 110 * ppf * big / 860, ang, col=SWA_C)
            togo = max(0, 550 - lerp_pts(SWA_TWY, T)[0])
            lab = f"SOUTHWEST 708 · {int(togo)} ft to the hold-short line" if togo > 0 else "SOUTHWEST 708 · entering the runway"
            d.text(Q(X(x) + 110, Yl(y) - 40), lab, font=font("Bold", 30), fill=SWA_C, anchor="lm")
        else:
            sx, sh = swa_x(T)
            if X(sx) < 1860:
                plane_top(d, X(sx), ycl, 110 * ppf * big / 860, 0, col=SWA_C)
                st = "stopped · engine run-up" if 115 <= T < 134 else ("lining up" if T < 115 else f"rolling · {int(sx):,} ft")
                d.text(Q(min(1500, X(sx) + 120), ycl + 110), f"SOUTHWEST 708 · {st}", font=font("Bold", 30), fill=SWA_C, anchor="lm")
        if X(fx) > 60:
            plane_top(d, X(fx), ycl - 6, 180 * ppf * big / 860, 0, col=FDX_C)
            d.text(Q(max(300, X(fx)), ycl - 100), f"FEDEX 1432 · {int(fh)} ft up", font=font("Bold", 30), fill=FDX_C, anchor="mm")
        # the fog, as the tower saw it
        d.text(Q(1840, bot - 30), f"TOWER 3,700 FT AWAY · SAW NONE OF THIS · aircraft {big:g}x size · layout illustrative",
               font=font("SemiBold", 22), fill=DIM, anchor="rm")
    return draw

def tower_view(tag, dur=8.0):
    """From the tower cab: 3,700 ft to the end of runway 18L, fog to the ground, one light above it (the FedEx jet)."""
    def draw(d, t):
        d.rectangle([Q(0, 0), Q(W, H)], fill=FOG_TOP)
        for y in range(0, H, 8):
            d.rectangle([Q(0, y), Q(W, y + 8)], fill=mix(FOG_TOP, FOG_LOW, y / H))
        for i in range(6):
            xx = (t * 25 + i * 330) % 2400 - 240; yy = 520 + i * 60
            d.ellipse([Q(xx - 420, yy - 50), Q(xx + 420, yy + 50)], fill=mix(FOG_LOW, (72, 76, 84), 0.4))
        u = min(1.0, t / dur)
        glow(d, 720 + 160 * u, 300 + 160 * u, 5, WHITE_LT, 0.9 - 0.4 * u, FOG_TOP)
        d.text(Q(720 + 160 * u, 240 + 160 * u), "a light: the FedEx jet", font=font("SemiBold", 28), fill=PAPER, anchor="mm")
        for x in (0, 470, 940, 1410, 1880):  # window frames
            d.rectangle([Q(x, 0), Q(x + 40, H)], fill=NIGHT)
        d.rectangle([Q(0, 0), Q(W, 70)], fill=NIGHT); d.rectangle([Q(0, 860), Q(W, H)], fill=NIGHT)
        d.rectangle([Q(0, 820), Q(W, 860)], fill=(30, 32, 38))
        d.text(Q(60, 900), tag, font=font("Bold", 26, mono=True), fill=DIM)
        d.text(Q(960, 960), "3,700 ft to the end of runway 18L · \"couldn't see the approach end of the runway\"", font=font("Bold", 34), fill=PAPER, anchor="mm")
        d.text(Q(960, 1020), "illustration · NTSB AIR-24-02, p. 4 and 13", font=font("Medium", 24), fill=DIM, anchor="mm")
    return draw

# ---------- runway visual range ----------
def rvr(tag, vals=(("TOUCHDOWN", 0.12, 1400), ("MIDPOINT", 0.5, 600), ("ROLLOUT", 0.88, 1800)), when="06:34 · GIVEN TO FEDEX"):
    def draw(d, t):
        grid(d); stamp(d, tag)
        x0, x1, y0 = 160, 1760, 520
        d.rectangle([Q(x0, y0 - 60), Q(x1, y0 + 60)], fill=(48, 50, 56))
        for x in range(x0, x1, 60): d.rectangle([Q(x, y0 - 3), Q(x + 30, y0 + 3)], fill=(150, 150, 150))
        for i in range(8):
            fx = (i * 230 + t * 40) % 1700 + 110
            d.ellipse([Q(fx - 140, y0 - 90), Q(fx + 140, y0 + 90)], outline=(80, 86, 98), width=int(2 * S))
        for i, (name, k, v) in enumerate(vals):
            if t < 0.6 + i * 0.9: continue
            x = x0 + (x1 - x0) * k
            d.rectangle([Q(x - 8, y0 + 70), Q(x + 8, y0 + 150)], fill=LINE)
            d.text(Q(x, y0 + 190), name, font=font("Bold", 30, mono=True), fill=DIM, anchor="mm")
            d.text(Q(x, y0 + 260), f"{v:,} ft", font=font("ExtraBold", 66), fill=RED if v < 1000 else AMBER, anchor="mm")
            span = (x1 - x0) * v / 9000
            d.line([Q(x, y0 - 100), Q(min(x1, x + span), y0 - 100)], fill=AMBER, width=int(5 * S))
        d.text(Q(960, 260), "Runway visual range: how far down the runway you can see", font=font("ExtraBold", 54), fill=PAPER, anchor="mm")
        d.text(Q(960, 330), f"{when} · runway 18L is 9,000 ft long (bars to scale)", font=font("SemiBold", 30), fill=LINE, anchor="mm")
    return draw

# ---------- the morning's departures (NTSB table 2) ----------
TABLE2 = [("05:47:59", 450, False), ("05:53:50", 0, False), ("05:56:17", 200, True), ("05:59:43", 0, False), ("06:09:04", 1000, False),
          ("06:11:35", 600, False), ("06:17:01", 600, False), ("06:22:54", 450, True), ("06:28:41", 1000, False)]
def ready_chart(tag):
    def draw(d, t):
        grid(d); stamp(d, tag)
        d.text(Q(160, 170), "Where each departure was when it called ready", font=font("ExtraBold", 52), fill=PAPER)
        d.text(Q(160, 240), "distance from the hold-short line · ADS-B, NTSB table 2 (one more departure: no data)", font=font("SemiBold", 28), fill=LINE)
        X = lambda f: 520 + 1200 * f / 1000
        rows = TABLE2 + [("06:38:47", 550, "SWA708")]
        for i, (tm, dist, swa) in enumerate(rows):
            y = 320 + i * 64
            if t < 0.3 + i * 0.35: continue
            col = RED if swa == "SWA708" else (SWA_C if swa else LINE)
            d.text(Q(480, y), tm, font=font("Bold", 30, mono=True), fill=col, anchor="rm")
            d.line([Q(X(0), y), Q(X(dist), y)], fill=col, width=int(6 * S))
            d.ellipse([Q(X(dist) - 13, y - 13), Q(X(dist) + 13, y + 13)], fill=col)
            lab = "at the line" if dist == 0 else f"{dist:,} ft"
            if swa == "SWA708": lab = "550 ft · SOUTHWEST 708"
            elif swa: lab += " · Southwest"
            d.text(Q(X(dist) + 30, y), lab, font=font("Bold", 28), fill=col, anchor="lm")
        d.line([Q(X(0), 290), Q(X(0), 990)], fill=(240, 200, 60), width=int(4 * S))
        if t > 5.0: d.text(Q(1760, 1010), "2 of 9 were at the line · the incident flight was the only one to stop on the runway", font=font("Bold", 30), fill=AMBER, anchor="rm")
    return draw

# ---------- the run-up: 19 seconds standing still ----------
def runup(tag, run_s=10.0):
    def draw(d, t):
        grid(d); stamp(d, tag)
        u = min(1.0, t / run_s); sec = 19 * u
        cx, cy, r = 470, 560, 260  # the stopwatch
        d.ellipse([Q(cx - r, cy - r), Q(cx + r, cy + r)], outline=LINE, width=int(8 * S))
        d.arc([Q(cx - r, cy - r), Q(cx + r, cy + r)], -90, -90 + 360 * sec / 30, fill=SWA_C, width=int(18 * S))
        for k in range(30):
            a = math.radians(-90 + k * 12)
            d.line([Q(cx + (r - 30) * math.cos(a), cy + (r - 30) * math.sin(a)), Q(cx + (r - 8) * math.cos(a), cy + (r - 8) * math.sin(a))], fill=DIM, width=int(3 * S))
        d.text(Q(cx, cy - 10), f"{sec:4.1f} s", font=font("ExtraBold", 100, mono=True), fill=PAPER, anchor="mm")
        d.text(Q(cx, cy + 90), "groundspeed 0", font=font("Bold", 34), fill=SWA_C, anchor="mm")
        n1 = 37 + 19 * u  # N1 37% -> 56% while stopped (FDR, fn 9)
        bx = 900
        d.text(Q(bx, 300), "SOUTHWEST 708 · ENGINE POWER (N1)", font=font("Bold", 30, mono=True), fill=DIM)
        d.rectangle([Q(bx, 350), Q(bx + 820, 420)], outline=DIM, width=int(3 * S))
        d.rectangle([Q(bx, 350), Q(bx + 820 * n1 / 100, 420)], fill=SWA_C)
        d.line([Q(bx + 820 * 0.7, 330), Q(bx + 820 * 0.7, 440)], fill=PAPER, width=int(4 * S))
        d.text(Q(bx + 820 * 0.7, 470), "manual: at least 70%", font=font("SemiBold", 28), fill=PAPER, anchor="mm")
        d.text(Q(bx + 820 * n1 / 100 - 10, 385), f"{n1:.0f}%", font=font("ExtraBold", 40, mono=True), fill=BG, anchor="rm")
        gap = 8000 - 4600 * u  # FedEx to SWA: 8,000 ft when it stopped, 3,400 ft when it rolled (p. 26)
        d.text(Q(bx, 590), "FEDEX 1432 · DISTANCE TO THE 737", font=font("Bold", 30, mono=True), fill=DIM)
        d.text(Q(bx, 640), f"{int(gap / 10) * 10:,} ft", font=font("ExtraBold", 120, mono=True), fill=RED if u > 0.5 else FDX_C)
        d.text(Q(bx, 820), "\"A 30-second run-up is highly recommended", font=font("SemiBold", 32), fill=LINE)
        d.text(Q(bx, 866), "whenever possible.\" · Southwest 737 manual", font=font("SemiBold", 32), fill=LINE)
        d.text(Q(960, 1010), "06:39:55 to 06:40:14 · NTSB AIR-24-02 fn 9, p. 26 and 31", font=font("Medium", 26), fill=DIM, anchor="mm")
    return draw

# ---------- the two jets at true scale, slowed down ----------
DIM767, DIM737 = (180, 52, 16.5, 7), (110, 41, 12.3, 6)  # length, fin top, fuselage diameter, belly (rough, for the drawing)
NOTES = [(148, "06:40:28 · FedEx crosses the runway threshold · the 737 is 900 ft ahead"),
         (149, "06:40:29 · go-around · 70 ft · just 13 ft above the 737's tail height"),
         (151.5, "06:40:31 · lowest point: 31 ft · \"Southwest abort\""),
         (154.5, "06:40:34 · \"FedEx is on the go\""),
         (157, "06:40:37 · closest: 150 to 170 ft, tail to fuselage")]
def side_scale(tag, T0, T1, dur, ppf=1.7):
    """Both jets from the side at the same true scale (both axes), on their NTSB positions; the camera follows them.
    Heights are the recorded heights; pitch is an illustration."""
    yg = 900
    def draw(d, t):
        T = lerp_pts(dur, t)[0] if isinstance(dur, list) else T0 + (T1 - T0) * min(1.0, t / dur)  # dur: seconds, or keyframes [(t, T), ...]
        d.rectangle([Q(0, 0), Q(W, H)], fill=FOG_TOP)
        for y in range(0, yg, 8): d.rectangle([Q(0, y), Q(W, y + 8)], fill=mix(FOG_TOP, FOG_LOW, y / yg))
        fx, fh = fdx(T); sx, _ = swa_x(T)
        cam = (fx + sx) / 2 + 40
        Xs = lambda f: 960 + (f - cam) * ppf
        d.rectangle([Q(0, yg), Q(W, H)], fill=(30, 32, 38))
        for f in range(int(cam - 600) // 50 * 50, int(cam + 600), 50):
            if 0 <= f <= 9000: glow(d, Xs(f), yg + 6, 3, WHITE_LT, 0.8, (30, 32, 38))
        for f in range(0, 9001, 500):
            if abs(f - cam) < 560:
                d.line([Q(Xs(f), yg + 20), Q(Xs(f), yg + 50)], fill=DIM, width=int(3 * S))
                d.text(Q(Xs(f), yg + 80), "threshold" if f == 0 else f"{f:,} ft", font=font("Bold", 26, mono=True), fill=DIM, anchor="mm")
        if abs(0 - cam) < 600: d.rectangle([Q(Xs(-600), yg), Q(Xs(0), yg + 14)], fill=(22, 24, 28))
        L, fin, dia, belly = DIM737
        jet_side(d, Xs(sx - 24), yg, L, fin, dia, belly, ppf, ppf, engines=2, col=SWA_C, fill=FOG_LOW, lw=3)
        L, fin, dia, belly = DIM767
        jet_side(d, Xs(fx - 50), yg - (fh - 7) * ppf, L, fin, dia, belly, ppf, ppf, engines=2, col=FDX_C, fill=FOG_LOW, pitch=fdx_pitch(T), lw=3)
        d.text(Q(max(220, min(1700, Xs(sx))), yg - 125), f"SOUTHWEST 708 · {int(swa_speed(T))} kt", font=font("Bold", 30), fill=SWA_C, anchor="mm", stroke_width=3, stroke_fill=FOG_TOP)
        d.text(Q(max(220, min(1700, Xs(fx))), yg - (fh + 75) * ppf - 30), f"FEDEX 1432 · {int(fh)} ft", font=font("Bold", 30), fill=FDX_C, anchor="mm", stroke_width=3, stroke_fill=FOG_TOP)
        tail_y = yg - 41 * ppf
        _dashed(d, [(0, tail_y), (W, tail_y)], (120, 90, 60), w=2)
        d.text(Q(40, tail_y - 14), "top of the 737's tail · 41 ft", font=font("SemiBold", 26), fill=(200, 150, 90), anchor="ls")
        nt = [n for n in NOTES if n[0] <= T]
        if nt: d.text(Q(960, 110), nt[-1][1], font=font("ExtraBold", 40), fill=PAPER, anchor="mm", stroke_width=4, stroke_fill=FOG_TOP)
        stamp(d, tag)
        d.text(Q(1880, 1050), "same scale both ways · positions NTSB (GPS ±65 ft) · slow motion · pitch illustrative", font=font("Medium", 22), fill=DIM, anchor="rs")
    return draw

SWA_SPD = [(134, 0), (148, 60), (149, 67), (151.5, 78), (157, 100), (167, 142)]
def swa_speed(T): return lerp_pts(SWA_SPD, T)[0]

# ---------- the climb-out, heights true, distances compressed ----------
def climbout(tag, T0=146, T1=187, run_s=12.0):
    x0, x1, yg = 200, 1760, 900
    X = lambda f: x0 + (x1 - x0) * (f + 1500) / 11500
    Y = lambda h: yg - 620 * h / 1500
    marks = [(149, "F", "go-around · 70 ft"), (151.5, "F", "31 ft"), (157, "F", "closest · 190 ft"), (170, "S", "SWA lifts off · FedEx 500 ft above"),
             (183, "S", "SWA flattens its climb"), (187, "F", "1,420 ft over the far end")]
    def draw(d, t):
        grid(d); stamp(d, tag)
        d.rectangle([Q(X(0), yg), Q(X(9000), yg + 18)], fill=(60, 62, 68))
        d.text(Q(X(0), yg + 50), "threshold", font=font("SemiBold", 24), fill=DIM, anchor="mm")
        d.text(Q(X(9000), yg + 50), "far end · 9,000 ft", font=font("SemiBold", 24), fill=DIM, anchor="mm")
        for h in (500, 1000, 1500):
            d.line([Q(x0, Y(h)), Q(x1, Y(h))], fill=(30, 38, 54), width=int(2 * S))
            d.text(Q(x0 - 14, Y(h)), f"{h:,} ft", font=font("Bold", 24, mono=True), fill=DIM, anchor="rm")
        T = T0 + (T1 - T0) * min(1.0, t / run_s)
        for pts, col in ((FDX, FDX_C), ([(a, b, c) for a, b, c in SWA_RWY], SWA_C)):
            seg = [(X(x), Y(h)) for tt, x, h in pts if T0 - 4 <= tt <= T and x >= -1500]
            cur = lerp_pts(pts, T); seg.append((X(cur[0]), Y(cur[1])))
            if len(seg) >= 2: d.line([Q(*p) for p in seg], fill=col, width=int(5 * S))
            d.ellipse([Q(X(cur[0]) - 11, Y(cur[1]) - 11), Q(X(cur[0]) + 11, Y(cur[1]) + 11)], fill=col)
        for tt, who, txt in marks:
            if tt > T: continue
            x, h = (fdx(tt) if who == "F" else swa_x(tt))
            col = FDX_C if who == "F" else SWA_C
            right = X(x) > 1450
            d.text(Q(X(x) + (-14 if right else 14), Y(h) - 34 - (40 if tt in (151.5,) else 0)), txt, font=font("Bold", 26), fill=col, anchor="ra" if right else "la")
        d.text(Q(960, 140), clock(T) + " CST", font=font("Bold", 40, mono=True), fill=AMBER, anchor="mm")
        d.text(Q(1880, 1050), "heights true · distances compressed · NTSB figure 2 and p. 26-29", font=font("Medium", 24), fill=DIM, anchor="rs")
    return draw

# ---------- the gap against the length of the 767 ----------
def versus_length(tag):
    def draw(d, t):
        grid(d); stamp(d, tag)
        ppf = 6.5; xa = 960 - 90 * ppf
        plane_top(d, 960, 420, 180 * ppf / 860, 0, col=FDX_C)
        d.line([Q(xa, 600), Q(xa + 180 * ppf, 600)], fill=FDX_C, width=int(4 * S))
        for x in (xa, xa + 180 * ppf): d.line([Q(x, 580), Q(x, 620)], fill=FDX_C, width=int(4 * S))
        d.text(Q(960, 650), "Boeing 767-300 · 180 ft long", font=font("Bold", 38), fill=FDX_C, anchor="mm")
        if t > 1.5:
            k = ease((t - 1.5) / 1.2)
            for v, col, y in ((150, RED, 800), (170, AMBER, 880)):
                d.line([Q(xa, y), Q(xa + v * ppf * k, y)], fill=col, width=int(14 * S))
                d.text(Q(xa + v * ppf * k + 20, y), f"{v} ft", font=font("ExtraBold", 44), fill=col, anchor="lm")
            d.text(Q(960, 980), "between the 737's tail and the 767's fuselage, at the closest point", font=font("Bold", 36), fill=PAPER, anchor="mm")
    return draw

# ---------- the voice recorders ----------
def cvr_two(tag, run_s=9.0):
    def draw(d, t):
        grid(d); stamp(d, tag)
        u = min(1.0, t / run_s)
        for i, (name, col, line1, line2, used) in enumerate((("SOUTHWEST 708", SWA_C, "Flew on to Cancún", "2 h 28 min", 148),
                                                             ("FEDEX 1432", FDX_C, "Engines running in Austin, then Memphis", "3 h 2 min after landing", 182))):
            cx, cy, r = 480 + i * 960, 520, 230
            d.ellipse([Q(cx - r, cy - r), Q(cx + r, cy + r)], outline=DIM, width=int(16 * S))
            done = min(1.0, u * 1.25) * used / 120
            d.arc([Q(cx - r, cy - r), Q(cx + r, cy + r)], -90, -90 + 360 * min(1.0, done), fill=col, width=int(16 * S))
            d.text(Q(cx, cy - 30), "2-hour loop", font=font("ExtraBold", 52), fill=PAPER, anchor="mm")
            d.text(Q(cx, cy + 40), name, font=font("Bold", 32, mono=True), fill=col, anchor="mm")
            d.text(Q(cx, cy + r + 70), line1, font=font("Bold", 34), fill=LINE, anchor="mm")
            d.text(Q(cx, cy + r + 120), line2, font=font("SemiBold", 30), fill=DIM, anchor="mm")
            if done >= 1.0: d.text(Q(cx, cy + r + 190), "OVERWRITTEN", font=font("ExtraBold", 58), fill=RED, anchor="mm")
    return draw

# ---------- TCAS: the climb flattened ----------
def tcas(tag, run_s=7.0):
    def draw(d, t):
        grid(d); stamp(d, tag)
        u = min(1.0, t / run_s)
        cx, cy = 560, 640  # a simplified traffic display (illustration)
        for r in (160, 320):
            d.arc([Q(cx - r, cy - r), Q(cx + r, cy + r)], 200, 340, fill=DIM, width=int(3 * S))
        d.polygon([Q(cx, cy - 34), Q(cx - 22, cy + 22), Q(cx + 22, cy + 22)], outline=SWA_C, width=int(4 * S))
        tx, ty = cx - 60, cy + 120
        if int(t * 2) % 2 == 0 or t > 3: d.ellipse([Q(tx - 22, ty - 22), Q(tx + 22, ty + 22)], fill=AMBER)
        d.text(Q(tx, ty - 50), "+06", font=font("Bold", 34, mono=True), fill=AMBER, anchor="mm")
        d.text(Q(cx, 260), "TRAFFIC", font=font("ExtraBold", 54, mono=True), fill=AMBER, anchor="mm")
        d.text(Q(cx, 920), "Southwest's display: the 767 about 600 ft above (crew statement)", font=font("SemiBold", 28), fill=LINE, anchor="mm")
        vs = 1400 - 900 * ease((u - 0.3) / 0.5)
        bx = 1180
        d.text(Q(bx, 300), "SOUTHWEST CLIMB RATE", font=font("Bold", 30, mono=True), fill=DIM)
        d.rectangle([Q(bx, 360), Q(bx + 600, 430)], outline=DIM, width=int(3 * S))
        d.rectangle([Q(bx, 360), Q(bx + 600 * vs / 1500, 430)], fill=SWA_C)
        d.text(Q(bx, 520), f"{int(vs / 10) * 10:,} ft/min", font=font("ExtraBold", 90, mono=True), fill=SWA_C)
        d.text(Q(bx, 650), "\"shallowing\", to keep away from", font=font("SemiBold", 32), fill=LINE)
        d.text(Q(bx, 700), "the FedEx jet · FedEx climbed at", font=font("SemiBold", 32), fill=LINE)
        d.text(Q(bx, 750), "2,000 to 3,400 ft/min", font=font("SemiBold", 32), fill=LINE)
        d.text(Q(960, 1010), "NTSB AIR-24-02 p. 6 and 29 · display drawn as an illustration", font=font("Medium", 24), fill=DIM, anchor="mm")
    return draw

def route_map_aus(tag, run_s=6.0):
    """Memphis to Austin and Austin to Cancún. Schematic."""
    mem, aus, cun = (1180, 300), (640, 600), (1300, 900)
    def draw(d, t):
        grid(d); stamp(d, tag)
        d.polygon([Q(820, 760), Q(1050, 700), Q(1400, 690), Q(1700, 760), Q(1760, 980), Q(860, 1000)], fill=WATER, outline=LAND)
        d.text(Q(1220, 860), "Gulf of Mexico", font=font("Medium", 26), fill=DIM, anchor="mm")
        u = ease(t / run_s)
        for (a, b, col, k) in ((mem, aus, FDX_C, min(1.0, u * 1.6)), (aus, cun, SWA_C, max(0.0, u * 1.6 - 0.6))):
            if k <= 0: continue
            e = (a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k)
            d.line([Q(*a), Q(*e)], fill=col, width=int(5 * S))
        for (p, name, sub, col) in ((mem, "MEMPHIS", "FedEx 1432 · cargo · 3 pilots", FDX_C), (aus, "AUSTIN", "first arrival of the day", PAPER), (cun, "CANCÚN", "Southwest 708 · 128 on board", SWA_C)):
            d.ellipse([Q(p[0] - 10, p[1] - 10), Q(p[0] + 10, p[1] + 10)], fill=PAPER)
            d.text(Q(p[0] + 24, p[1] - 22), name, font=font("Bold", 34, mono=True), fill=PAPER)
            d.text(Q(p[0] + 24, p[1] + 22), sub, font=font("SemiBold", 30), fill=col)
        d.text(Q(1880, 1050), "schematic, not to scale", font=font("Medium", 24), fill=DIM, anchor="rs")
    return draw

def fog_card(tag):
    """06:18 weather: big -1°C, the words of the report, fog drifting across."""
    def draw(d, t):
        grid(d); stamp(d, tag)
        for i in range(7):
            xx = (t * 35 * (1 + i % 3) + i * 300) % 2400 - 240; yy = 200 + i * 120
            d.ellipse([Q(xx - 380, yy - 50), Q(xx + 380, yy + 50)], outline=(60, 66, 80), width=int(3 * S))
        d.text(Q(960, 400), "-1°C", font=font("ExtraBold", 230), fill=(170, 220, 255), anchor="mm")
        for i, l in enumerate(("FREEZING FOG", "visibility 1/4 mile · wind calm · sky hidden at 200 ft", "sunrise 07:20 · more than an hour away")):
            if t > 0.6 + i * 0.8: d.text(Q(960, 640 + i * 80), l, font=font("Bold", 48, mono=True) if i == 0 else font("Medium", 40), fill=PAPER if i == 0 else LINE, anchor="mm")
    return draw

def cat3_side(tag, dur=10.0):
    """The 767 from the side on the final approach, gear down, descending through the fog towards the runway on the
    glide path; the autopilot flies a category III approach. Illustration."""
    def draw(d, t):
        d.rectangle([Q(0, 0), Q(W, H)], fill=FOG_TOP)
        for y in range(0, H, 8): d.rectangle([Q(0, y), Q(W, y + 8)], fill=mix(FOG_TOP, FOG_LOW, min(1.0, y / 900)))
        u = min(1.0, t / dur)
        gx0, gy0, gx1, gy1 = 120, 260, 1880, 905  # the glide path, drawn steeper than 3 degrees
        _dashed(d, [(gx0, gy0), (gx1, gy1)], (120, 130, 150), w=2)
        d.rectangle([Q(1500, 905), Q(W, 925)], fill=(60, 62, 68))
        for x in range(1080, 1500, 60): glow(d, x, 915, 4, WHITE_LT, 0.55, FOG_LOW)
        glow(d, 1500, 915, 5, GREEN_LT, 0.7, FOG_LOW)
        k = 0.15 + 0.35 * u
        px, py = gx0 + (gx1 - gx0) * k, gy0 + (gy1 - gy0) * k
        L, fin, dia, belly = DIM767
        jet_side(d, px, py, L, fin, dia, belly, 3.6, 3.6, engines=2, col=FDX_C, fill=FOG_LOW, pitch=2.5, lw=4)
        for i in range(7):  # fog banks in front of everything
            xx = (t * 45 * (1 + i % 3) + i * 330) % 2500 - 300; yy = 560 + i * 60
            d.ellipse([Q(xx - 460, yy - 34), Q(xx + 460, yy + 34)], fill=mix(FOG_LOW, (78, 82, 90), 0.5))
        d.text(Q(960, 120), "AUTOPILOT AND AUTOLAND · CATEGORY III", font=font("Bold", 40, mono=True), fill=FDX_C, anchor="mm")
        d.text(Q(960, 180), "for the lowest visibility: the airplane flies itself down to the runway", font=font("SemiBold", 32), fill=PAPER, anchor="mm")
        d.text(Q(1700, 970), "RUNWAY 18L", font=font("Bold", 28, mono=True), fill=LINE, anchor="mm")
        stamp(d, tag)
        d.text(Q(1880, 1050), "illustration · glide path steepened", font=font("Medium", 22), fill=DIM, anchor="rs")
    return draw
