"""What If 74: falling into Jupiter. Every number two ways.
Sources: NASA NSSDCA Jupiter Fact Sheet (GM 126.687e6 km3/s2, equatorial radius 71,492 km, J2 14,736e-6, rotation 9.925 h, gravity at the
equator 23.12 m/s2, 165 K and 0.16 kg/m3 at 1 bar). Galileo probe: 47.4 km/s relative to the air (NASA heat-shield paper, NTRS; the mission
page says 47.6), gas around it "twice as hot as the Sun's surface" and 58 minutes of data (NASA Science, Galileo probe). Seiff et al. 1998
(J. Geophys. Res. 103, abstract): measured to 133 km below the 1-bar level, 429 K at 22 bars, close to a dry adiabat. "Jupiter doesn't have a
true surface" (NASA Science, Jupiter Facts). Skydiver 120 mph = 193 km/h (USPA). Standard air 1.225 kg/m3, g 9.80665 m/s2."""
import math
GM, RE, J2, DAY = 1.26687e17, 7.1492e7, .014736, 9.925 * 3600
G0, G_SHEET, T1, RHO1 = 9.80665, 23.12, 165.0, .16
T22, P22, DEEP = 429.0, 22.0, 133.0                                     # Galileo probe, Seiff et al. 1998
V_PROBE, MINUTES, LON_NY = 47.4, 58, 5570.0                              # km/s, min, km (great circle, computed below)
W = 2 * math.pi / DAY; G2 = GM / RE ** 2 * (1 + 1.5 * J2) - W * W * RE   # gravity from mass, flattening and spin
def entry():
    """Falling in from far away at 5.5 km/s, 8.4 degrees under the horizon, with the spin of the planet (Galileo's path)."""
    r = RE + 450e3; v = math.sqrt(2 * GM / r + 5500 ** 2); a = math.radians(8.4); return math.hypot(v * math.cos(a) - W * r * math.cos(math.radians(6.5)), v * math.sin(a)) / 1e3
def gc(a, b): (p, l), (q, m) = [tuple(map(math.radians, x)) for x in (a, b)]; return 6371 * math.acos(math.sin(p) * math.sin(q) + math.cos(p) * math.cos(q) * math.cos(l - m))
ATLANTIC = gc((51.507, -.128), (40.713, -74.006)); TRIP = ATLANTIC / V_PROBE
KMH = 193.1 * math.sqrt(G_SHEET / G0 * 1.225 / RHO1)                     # terminal speed goes with sqrt(g / density)
def kmh2(dt=.01):
    k = G0 / (193.1 / 3.6) ** 2 / 1.225; v = 0.0                        # drag per kg and density, from the skydiver; then step by step
    for _ in range(int(400 / dt)): v += (G2 - k * RHO1 * v * v) * dt
    return v * 3.6
KG = 70 * G_SHEET / G0; KG2 = 70 * G2 / G0
ROOM = 293.15; N_ = math.log(T22 / T1) / math.log(P22)                   # measured slope of temperature with pressure
CP_R = .863 * 3.35 + .137 * 2.5; MU = .863 * 2.016e-3 + .137 * 4.0026e-3 # hydrogen and helium as the probe found them; cp of H2 near 250 K
BAR, BAR2 = (ROOM / T1) ** (1 / N_), (ROOM / T1) ** CP_R
KM, KM2 = (ROOM - T1) / ((T22 - T1) / DEEP), (ROOM - T1) / (G_SHEET / (CP_R * 8.314462 / MU)) / 1e3
SEA = (BAR * 1e5 - 101325) / (1025 * G0); ATM = BAR / 1.01325
C_END = T22 - 273.15; PART = RE / 1e3 / DEEP; PART2 = 69_911 / DEEP       # equatorial | mean radius
def near(a, b, q): assert abs(a / b - 1) < q, (a, b)
near(G2, G_SHEET, .005); near(entry(), V_PROBE, .01); near(kmh2(), KMH, .01); near(KG, KG2, .005); near(BAR, BAR2, .03); near(KM, KM2, .05); near(PART, PART2, .03); near(ATLANTIC, LON_NY, .01)
if __name__ == "__main__":
    print(f"g {G_SHEET} | {G2:.2f}; entry {V_PROBE} | {entry():.1f} km/s; London-New York {ATLANTIC:.0f} km = {TRIP:.0f} s (at 47.6: {ATLANTIC / 47.6:.0f} s)")
    print(f"falling at 1 bar {KMH:.0f} | {kmh2():.0f} km/h; 70 kg feels like {KG:.0f} | {KG2:.0f} kg")
    print(f"20 C at {BAR:.2f} | {BAR2:.2f} bar = {ATM:.1f} x Earth = {SEA:.0f} m under the sea, {KM:.0f} | {KM2:.0f} km below 1 bar; end {C_END:.0f} C; 1/{PART:.0f} | 1/{PART2:.0f} of the way")
