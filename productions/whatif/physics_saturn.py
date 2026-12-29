"""What If 71: Saturn takes the Moon's place (same distance, 384,400 km between the centres).
Sources: NASA NSSDC Saturn Fact Sheet and Moon Fact Sheet (radius 60,268 km at 1 bar, mass 568.32e24 kg, geometric albedo 0.499; JPL's sheet says
0.47; Moon 1,737.4 km, 0.07346e24 kg, 0.12; semi-major axis 384,400 km); A ring outer edge 136,775 km (NASA PDS Ring-Moon Systems Node); IAU 2015 B3 (GM of Earth);
sunlit Moon at full about 0.25 lux; Mount Fuji 3,776 m (Geospatial Information Authority of Japan).
Method 1 formulas; method 2: angles by projecting onto a sphere numerically, orbit by stepping the motion, tide from the difference of two pulls."""
import math
G = 6.6743e-11; D = 384.4e6; RS, MS, PS = 60.268e6, 568.32e24, .499; RM, MM, PM = 1.7374e6, .07346e24, .12; RING = 136.775e6; RE, ME = 6.3710e6, 5.9722e24
ang = lambda r: 2 * math.degrees(math.asin(r / D)); SAT, MOON = ang(RS), ang(RM); WIDER = SAT / MOON
RINGS = 2 * math.degrees(math.atan(RING / D)); PART = RINGS / 180
BRIGHT = (RS / RM) ** 2 * PS / PM; BRIGHT_LOW = (RS / RM) ** 2 * .47 / PM; LUX = .25 * BRIGHT
EARTHS = MS / ME; MONTH = 2 * math.pi * math.sqrt(D ** 3 / (G * (MS + ME))) / 86400; PULL = MS / MM
TIDE = 1.5 * (MS / ME) * (RE / D) ** 3 * RE; TIDE_MOON = 1.5 * (MM / ME) * (RE / D) ** 3 * RE
def month2(dt=4.0):
    x, y = D, 0.0; mu = G * (MS + ME); v = math.sqrt(mu / D); vx, vy = 0.0, v; t = 0.0; a = lambda x, y: (-mu * x / (x * x + y * y) ** 1.5, -mu * y / (x * x + y * y) ** 1.5); ax, ay = a(x, y)
    while True:
        y0 = y; vx += ax * dt / 2; vy += ay * dt / 2; x += vx * dt; y += vy * dt; ax, ay = a(x, y); vx += ax * dt / 2; vy += ay * dt / 2; t += dt
        if y0 < 0 <= y: return t / 86400
def tide2(m, n=20000):
    """Work done by the difference in pull (point minus centre) from the low-water circle to the high-water point, over surface gravity."""
    w = 0.0; g = G * ME / RE ** 2; px, py = 0.0, RE
    for i in range(1, n + 1):
        th = math.pi / 2 * (1 - i / n); qx, qy = RE * math.cos(th), RE * math.sin(th); mx, my = (px + qx) / 2, (py + qy) / 2; dx, dy = D - mx, -my; r3 = (dx * dx + dy * dy) ** 1.5
        w += (G * m * dx / r3 - G * m / D ** 2) * (qx - px) + (G * m * dy / r3) * (qy - py); px, py = qx, qy
    return w / g
def ang2(r, n=400000):
    """Largest angle between the centre and any point of the ball's outline, by search."""
    return 2 * max(math.degrees(math.atan2(r * math.sin(a), D - r * math.cos(a))) for a in (math.pi / 2 * i / n for i in range(n)))
def check():
    assert abs(month2() / MONTH - 1) < 2e-3 and abs(tide2(MS) / TIDE - 1) < .02 and abs(ang2(RS, 20000) / SAT - 1) < 1e-4 and .4 < TIDE_MOON < .6
    assert 34 < WIDER < 36 and .20 < PART < .23 and 4600 < BRIGHT_LOW < BRIGHT < 5200 and 7700 < PULL < 7760 and RING < D and TIDE > 3776
if __name__ == "__main__":
    check(); print(f"Saturn {SAT:.2f} deg ({ang2(RS, 20000):.2f}), Moon {MOON:.3f}, {WIDER:.1f}x | rings {RINGS:.1f} deg = {PART:.3f} of the sky | {BRIGHT_LOW:.0f}-{BRIGHT:.0f}x, {LUX:.0f} lux | {EARTHS:.1f} Earths | month {MONTH:.3f} d ({month2():.3f}) | pull {PULL:.0f}x | tide {TIDE:.0f} m ({tide2(MS):.0f}), Moon {TIDE_MOON:.2f} m")
