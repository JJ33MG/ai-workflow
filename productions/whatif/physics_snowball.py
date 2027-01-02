"""It never stops, 1: a snowball that never stops rolling. Every number two ways.
Model (said in the film or the note): 30 cm of fresh snow everywhere, also on the sea; the ball takes all the snow in its own track and
presses it together; it keeps a steady 50 km/h. A real ball breaks, sticks or stops long before; that is the "what if".
Sources: fresh snow about 100 kg/m3 (mean for new snow, Helfricht et al. 2018, Hydrol. Earth Syst. Sci. 22, 2655), pressed snow 300 kg/m3 (settled snow is
200-300, wind-packed 350-400: table after Paterson, The Physics of Glaciers). Equator 40,075 km (WGS 84, radius 6378.137 km).
Eiffel Tower 330 m with antenna (toureiffel.paris). Great Pyramid 146.6 m, 2.6 million m3, about 6 million tonnes."""
import math
H, FRESH, PACKED, KMH = .30, 100.0, 300.0, 50.0
LAP = 2 * math.pi * 6378137.0; EIFFEL = 330.0; PYRAMID = 6.0e9; START = .10
def segment(r, h):
    """Cross-section of the track: the part of a circle of radius r that lies under the snow surface."""
    if h >= 2 * r: return math.pi * r * r
    return r * r * math.acos((r - h) / r) - (r - h) * math.sqrt(2 * r * h - h * h)
def roll(xs, r=START / 2):
    """Method 1: step by step (Runge-Kutta in the log of the distance), with the exact track."""
    f = lambda r: segment(r, H) * FRESH / PACKED / (4 * math.pi * r * r); out = []; x = 0.0
    for X in xs:
        while x < X - 1e-9:
            d = min(X - x, max(.005, x * .002)); a = f(r); b = f(r + a * d / 2); c = f(r + b * d / 2); e = f(r + c * d); r += d * (a + 2 * b + 2 * c + e) / 6; x += d
        out.append(2 * r)
    return out
def formula(x):
    """Method 2: a shallow track is 2/3 x width x depth, so dr/dx = k r^-1.5 and r = (2.5 k x)^(2/5)."""
    k = 2 / 3 * H * 2 * math.sqrt(2 * H) * FRESH / PACKED / (4 * math.pi); return 2 * (2.5 * k * x) ** .4
MARKS = [100.0, 1e3, 1e4, 1e5, 1e6, 1e7, LAP - 1e3, LAP]
D = dict(zip(MARKS, roll(MARKS))); LAST = D[LAP] - D[LAP - 1e3]; LAST2 = .4 * formula(LAP) / LAP * 1e3
def distance(size):
    a, b = 1.0, LAP
    for _ in range(60): m = math.sqrt(a * b); a, b = (m, b) if formula(m) < size else (a, m)
    return a
TO_EIFFEL = distance(EIFFEL); DAYS = LAP / 1e3 / KMH / 24
MASS = math.pi / 6 * D[LAP] ** 3 * PACKED; PYRAMIDS = MASS / PYRAMID
def swept(n=400000):
    """The mass again: add up the snow in the whole track instead of the volume of the ball."""
    m = 0.0; a = math.log(1e-3); b = math.log(LAP); d = (b - a) / n
    for i in range(n): x = math.exp(a + (i + .5) * d); m += segment(max(START / 2, formula(x) / 2), H) * FRESH * x * d
    return m
def check():
    for x in MARKS[1:]: assert abs(D[x] / formula(x) - 1) < (.04 if x < 5e3 else .012), (x, D[x], formula(x))
    assert abs(swept() / MASS - 1) < .03 and abs(LAST / LAST2 - 1) < .03
    assert abs(roll([TO_EIFFEL])[0] / EIFFEL - 1) < .005
if __name__ == "__main__":
    check(); print({f"{x / 1e3:.0f} km": f"{d:.2f} m ({formula(x):.2f})" for x, d in D.items()}, f"| Eiffel after {TO_EIFFEL / 1e3:.0f} km = {TO_EIFFEL / 1e3 / KMH / 24:.1f} days | lap {DAYS:.1f} days | {MASS / 1e9:.1f} Mt ({swept() / 1e9:.1f}) = {PYRAMIDS:.2f} pyramids | last km {LAST * 1000:.2f} mm ({LAST2 * 1000:.2f})")
