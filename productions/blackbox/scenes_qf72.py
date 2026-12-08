"""Drawings only Qantas 72 needs (8 Dec): the A330 tipping nose down, the cabin where everyone not belted goes to the
ceiling, the three ADIRUs feeding the flight computers, the angle-of-attack spikes and the 1.2-second memory, the ECAM
messages that would not stop, the altitude dips, and the orbits down to Learmonth. Illustrations, not to scale; every
number is from the ATSB report (research/qantas_72.md)."""
import math
from bbkit import *

SKY = (20, 28, 44)
OCEAN = (16, 34, 58)

def a330(d, cx, cy, s=1.0, pitch=0.0, col=LINE):
    plane_side(d, cx, cy, s=s, col=col, engines=2, nose_down=pitch)

def pitch_down(tag, max_deg=8.4, g_min=-0.80):
    """The aircraft over the ocean tips nose down (degrees exaggerated x2 to be visible) with a g meter that drops."""
    def draw(d, t):
        d.rectangle([Q(0, 700), Q(W, H)], fill=OCEAN); grid(d); stamp(d, tag)
        k = math.sin(math.pi * min(1, max(0, (t - 0.6) / 2.2))) if t > 0.6 else 0  # down, then back
        a330(d, 900, 420 + 90 * k, s=1.3, pitch=2 * max_deg * k, col=PAPER)
        # g meter
        gx, gy = 1640, 300
        d.text(Q(gx, gy - 120), "VERTICAL G", font=font("Bold", 26, mono=True), fill=DIM, anchor="mm")
        g = 1 - (1 - g_min) * k
        for v in (1, 0, -1):
            y = gy + 170 * (1 - v) / 1
            d.line([Q(gx - 60, y), Q(gx - 30, y)], fill=DIM, width=int(3 * S))
            d.text(Q(gx - 80, y), f"{v:+d}" if v else "0", font=font("Bold", 24, mono=True), fill=DIM, anchor="rm")
        y = gy + 170 * (1 - g)
        d.rectangle([Q(gx - 20, gy), Q(gx + 20, y)] if y > gy else [Q(gx - 20, y), Q(gx + 20, gy)], fill=RED if g < 0 else AMBER)
        d.text(Q(gx + 40, y), f"{g:+.2f} g", font=font("ExtraBold", 40), fill=RED if g < 0 else LINE, anchor="lm")
        d.text(Q(900, 820), f"nose down {max_deg * k:.1f}°", font=font("Bold", 40), fill=RED if k > 0.2 else DIM, anchor="mm")
    return draw

def cabin(tag, upset_at=1.2):
    """A cabin seen from the side: belted passengers stay, unbelted ones are thrown to the ceiling at the upset."""
    def draw(d, t):
        grid(d); stamp(d, tag)
        d.rounded_rectangle([Q(160, 260), Q(1760, 860)], radius=int(220 * S), outline=LINE, width=int(4 * S))
        d.line([Q(200, 760), Q(1720, 760)], fill=DIM, width=int(3 * S))  # floor
        d.rectangle([Q(220, 300), Q(1700, 340)], outline=DIM, width=int(3 * S))  # overhead lockers
        k = ease((t - upset_at) / 0.35) if t > upset_at else 0
        back = ease((t - upset_at - 1.6) / 0.8) if t > upset_at + 1.6 else 0
        for i in range(10):
            x = 300 + i * 140
            belted = i % 3 != 1
            d.rectangle([Q(x - 30, 620), Q(x + 30, 760)], outline=DIM, width=int(3 * S))  # seat
            lift = 0 if belted else (260 * k * (1 - back))
            y = 600 - lift
            col = GREEN if belted else RED
            d.ellipse([Q(x - 22, y - 70), Q(x + 22, y - 26)], outline=col, width=int(4 * S))
            d.line([Q(x, y - 26), Q(x, y + 40)], fill=col, width=int(4 * S))
            if belted: d.line([Q(x - 30, y + 30), Q(x + 30, y + 30)], fill=GREEN, width=int(5 * S))
        d.text(Q(560, 940), "belted: stayed in the seat", font=font("SemiBold", 34), fill=GREEN, anchor="mm")
        d.text(Q(1360, 940), "not belted: thrown up", font=font("SemiBold", 34), fill=RED, anchor="mm")
    return draw

def adirus(tag, bad=True, label="three ADIRUs feed the flight computers"):
    """Three air data inertial reference units feed the flight control primary computers; ADIRU 1 sends spikes."""
    def draw(d, t):
        grid(d); stamp(d, tag)
        for i in range(3):
            y = 260 + i * 220
            hot = bad and i == 0
            d.rounded_rectangle([Q(220, y), Q(640, y + 150)], radius=int(18 * S), outline=RED if hot else LINE, width=int(5 * S))
            d.text(Q(430, y + 50), f"ADIRU {i + 1}", font=font("ExtraBold", 50), fill=RED if hot else PAPER, anchor="mm")
            d.text(Q(430, y + 108), "speed · altitude · angle of attack", font=font("Medium", 22), fill=DIM, anchor="mm")
            for j in range(6):  # data flowing to the computers
                u = ((t * 0.6 + j / 6 + i * 0.13) % 1.0)
                x = 660 + u * 560; yy = y + 75 + (u * (530 - (y + 75)))
                spike = hot and j % 2 == 0
                d.ellipse([Q(x - 9, yy - 9), Q(x + 9, yy + 9)], fill=RED if spike else LINE)
        d.rounded_rectangle([Q(1240, 420), Q(1720, 640)], radius=int(18 * S), outline=AMBER, width=int(5 * S))
        d.text(Q(1480, 500), "FLIGHT", font=font("ExtraBold", 46), fill=AMBER, anchor="mm")
        d.text(Q(1480, 560), "COMPUTERS", font=font("ExtraBold", 46), fill=AMBER, anchor="mm")
        d.text(Q(1480, 610), "FCPC (PRIM)", font=font("Bold", 24, mono=True), fill=DIM, anchor="mm")
        d.text(Q(960, 960), label, font=font("SemiBold", 36), fill=LINE, anchor="mm")
    return draw

def aoa_spikes(tag, show_memory=True):
    """Angle of attack over time: a calm line with spikes. Each spike makes the computer hold a memorised value for 1.2 s;
    a second spike exactly 1.2 s later slips through."""
    def draw(d, t):
        grid(d); stamp(d, tag)
        x0, x1, y0 = 200, 1720, 640
        d.line([Q(x0, y0), Q(x1, y0)], fill=DIM, width=int(3 * S))
        d.text(Q(x0, y0 + 50), "time →", font=font("Medium", 26), fill=DIM)
        d.text(Q(x0, 220), "ANGLE OF ATTACK FROM ADIRU 1", font=font("Bold", 28, mono=True), fill=DIM)
        u = min(1, t / 6.0)
        spikes = [0.3, 0.3 + 0.12, 0.7]  # the second one 1.2 s after the first (scaled)
        pts = []
        for i in range(201):
            f = i / 200
            if f > u: break
            v = 0.0
            for s in spikes:
                if abs(f - s) < 0.006: v = 1.0
            pts.append((x0 + (x1 - x0) * f, y0 - 60 - 300 * v))
        if len(pts) > 1: d.line([Q(*p) for p in pts], fill=RED, width=int(5 * S))
        if show_memory:
            for n, s in enumerate(spikes[:2]):
                if u >= s:
                    xa, xb = x0 + (x1 - x0) * s, x0 + (x1 - x0) * (s + 0.12)
                    d.rectangle([Q(xa, 700), Q(xb, 740)], fill=AMBER if n == 0 else RED)
                    if n == 0: d.text(Q(xa, 790), "spike 1: holds the old value 1.2 s", font=font("Bold", 30), fill=AMBER, anchor="lm")
                    else: d.text(Q(xa, 850), "spike 2, exactly 1.2 s later: let through", font=font("Bold", 30), fill=RED, anchor="lm")
    return draw

ECAM = ["AUTO FLT AP OFF", "NAV IR 1 FAULT", "F/CTL PRIM 3 FAULT", "NAV IR 1 FAULT", "F/CTL PRIM 1 PITCH FAULT",
        "F/CTL ALTN LAW (PROT LOST)", "NAV IR 1 FAULT", "NAV GPS FAULT", "NAV IR 1 FAULT", "F/CTL PRIM 3 FAULT"]

def ecam(tag):
    """The warning screen: amber messages that keep coming, with STALL and OVERSPEED flashing."""
    def draw(d, t):
        grid(d); stamp(d, tag)
        d.rounded_rectangle([Q(380, 200), Q(1540, 860)], radius=int(20 * S), fill=(8, 10, 14), outline=DIM, width=int(4 * S))
        n = int(t * 1.6) + 1
        shown = [ECAM[i % len(ECAM)] for i in range(n)][-8:][::-1]  # newest on top
        for i, m in enumerate(shown):
            d.text(Q(440, 250 + i * 70), m, font=font("Bold", 40, mono=True), fill=AMBER if i else (255, 210, 80))
        if int(t * 3) % 2 == 0:
            d.text(Q(1480, 800), "STALL", font=font("ExtraBold", 44), fill=RED, anchor="rm")
        if int(t * 2.3) % 2 == 1:
            d.text(Q(1480, 740), "OVERSPEED", font=font("ExtraBold", 40), fill=RED, anchor="rm")
        d.text(Q(960, 950), "a chime with almost every message", font=font("SemiBold", 34), fill=LINE, anchor="mm")
    return draw

def dips(tag, first=True):
    """Altitude around 37,000 ft: the first dip (690 ft over 23 s) and the second (400 ft over 15 s)."""
    def draw(d, t):
        grid(d); stamp(d, tag)
        x0, x1 = 220, 1700
        Y = lambda drop: 300 + drop * 0.6
        d.line([Q(x0, Y(0)), Q(x1, Y(0))], fill=DIM, width=int(2 * S))
        d.text(Q(x0 - 20, Y(0)), "37,000 ft", font=font("Bold", 26, mono=True), fill=DIM, anchor="rm")
        u = min(1, t / 4.0)
        def dip(xa, w, depth, col):
            pts = []
            for i in range(101):
                f = i / 100
                if f > u: break
                drop = depth * math.sin(math.pi * f) ** 1.6
                pts.append(Q(xa + w * f, Y(drop)))
            if len(pts) > 1: d.line(pts, fill=col, width=int(6 * S))
        dip(320, 620, 690, RED)
        d.text(Q(630, Y(690) + 50), "1st: −690 ft in 23 s", font=font("Bold", 34), fill=RED, anchor="mm")
        if not first:
            dip(1060, 420, 400, AMBER)
            d.text(Q(1270, Y(400) + 50), "2nd: −400 ft in 15 s", font=font("Bold", 34), fill=AMBER, anchor="mm")
    return draw

def orbits(tag):
    """Learmonth on the coast: the A330 spirals down in wide left orbits, then a straight-in approach to runway 36."""
    def draw(d, t):
        d.rectangle([Q(0, 0), Q(W, H)], fill=OCEAN); grid(d); stamp(d, tag)
        coast = [(1180, 0), (1240, 220), (1210, 420), (1290, 640), (1260, 860), (1320, H), (W, H), (W, 0)]
        d.polygon([Q(*p) for p in coast], fill=(46, 58, 54))
        lx, ly = 1340, 560
        d.ellipse([Q(lx - 10, ly - 10), Q(lx + 10, ly + 10)], fill=AMBER)
        d.text(Q(lx + 22, ly - 34), "Learmonth", font=font("Bold", 34), fill=AMBER)
        u = min(1, t / 6.0)
        pts = []
        end = None
        for i in range(301):
            f = i / 300
            if f > u: break
            if f < 0.7:
                a = f / 0.7 * 3 * 2 * math.pi
                r = 240 - 120 * f / 0.7
                pts.append((760 + r * math.cos(a), 560 - r * math.sin(a)))
                end = pts[-1]
            else:  # out to the south, then straight in to runway 36 (heading north)
                g = (f - 0.7) / 0.3
                ex, ey = end or (880, 560)
                if g < 0.5: h = g / 0.5; pts.append((ex + (lx - ex) * h, ey + (ly + 280 - ey) * h))
                else: h = (g - 0.5) / 0.5; pts.append((lx, ly + 280 - 280 * h))
        if len(pts) > 1: d.line([Q(*p) for p in pts], fill=AMBER, width=int(4 * S))
        d.text(Q(760, 920), "wide left orbits, below 330 knots", font=font("SemiBold", 34), fill=LINE, anchor="mm")
    return draw

def ocean_map(tag, progress_s=5.0):
    """Singapore to Perth along the coast of Western Australia; the upset 154 km west of Learmonth."""
    places = {"Singapore": (330, 160), "Learmonth": (1210, 640), "Perth": (1290, 960)}
    def draw(d, t):
        d.rectangle([Q(0, 0), Q(W, H)], fill=OCEAN); grid(d); stamp(d, tag)
        wa = [(1180, 380), (1260, 470), (1230, 640), (1300, 760), (1270, 900), (1320, H), (W, H), (W, 380)]
        d.polygon([Q(*p) for p in wa], fill=(46, 58, 54))
        d.polygon([Q(*p) for p in [(260, 120), (420, 110), (430, 200), (300, 230)]], fill=(46, 58, 54))
        for n, (x, y) in places.items():
            d.ellipse([Q(x - 9, y - 9), Q(x + 9, y + 9)], fill=LINE)
            d.text(Q(x + 20, y - 34), n, font=font("SemiBold", 30), fill=LINE)
        u = ease(t / progress_s)
        a, b = places["Singapore"], (1020, 640)
        cur = (a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u)
        d.line([Q(*a), Q(*cur)], fill=AMBER, width=int(4 * S))
        if u > 0.98:
            d.ellipse([Q(b[0] - 16, b[1] - 16), Q(b[0] + 16, b[1] + 16)], outline=RED, width=int(5 * S))
            d.text(Q(b[0] - 20, b[1] + 40), "154 km west of Learmonth", font=font("Bold", 30), fill=RED, anchor="rm")
        d.polygon([Q(cur[0] - 14, cur[1] - 7), Q(cur[0] + 16, cur[1]), Q(cur[0] - 14, cur[1] + 7)], fill=AMBER)
    return draw
