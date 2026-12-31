"""What If 43 in the new style: Earth suddenly stops moving around the Sun. Builds on physics_fall_sun.py (sources there: IAU 2012 B2,
NASA Sun/Earth/Venus/Mercury fact sheets); here only what the new film adds. Every number two ways, assert that both agree.
- ORBIT  29.78 km/s: 2 pi AU / sidereal year, against NASA's mean orbital velocity.
- DAY1   how far we fall in the first 24 hours: closed form and RK4 (old file), then in Earth widths.
- LAST   how wide and how bright the Sun is exactly one day before we touch its surface: Kepler's radial fall solved by bisection,
         against an RK4 run of the whole fall that is read back 24 h before the hit.
- BOIL   average temperature of a grey Earth at Mercury's distance: NASA's black-body 254.0 K for Earth scaled with 1/sqrt(distance),
         against Stefan-Boltzmann with NASA's irradiance at Mercury (9,082.7 W/m2) and Earth's Bond albedo 0.294. The seas themselves
         warm up more slowly: the film says "hot enough to boil water", not "the seas are gone".
- NYLON  New York (40.71 N 74.01 W) to London (51.51 N 0.13 W): haversine and the vector angle on a 6,371 km sphere (airport to airport: 5,540 km).
- YEARS  the energy of the blow (1/2 m v2) in years of sunshine: from the numeric impact speed, and as G M m (1/R - 1/AU).
Assumptions: the stop itself hurts nobody, Earth starts at 1 AU at rest, no Moon, no drag, Earth stays in one piece until the hit."""
import math
import physics_fall_sun as F
A1, A2 = F.method1(), F.method2(); SIG = 5.670374e-8
def orbit(): return 2 * math.pi * F.AU / (F.YEAR_D * F.DAY) / 1e3, F.V_ORBIT / 1e3
def widths(): return tuple(x["day1_km"] / (2 * F.R_EARTH / 1e3) for x in (A1, A2))
def last_a(days=1.0):
    T = F.t_to(F.R_SUN) - days * F.DAY; lo, hi = F.R_SUN, F.AU
    for _ in range(200):
        m = (lo + hi) / 2
        if F.t_to(m) > T: lo = m                                       # still too close to the Sun: that moment is later
        else: hi = m
    return lo
def last_b(days=1.0):
    r, v, t, tr = F.AU, 0.0, 0.0, []; acc = lambda r: -F.GM / r ** 2
    while r > F.R_SUN:
        tr.append((t, r)); dt = min(120.0, .002 * r / abs(v)) if v else 120.0
        k1, l1 = v, acc(r); k2, l2 = v + dt / 2 * l1, acc(r + dt / 2 * k1); k3, l3 = v + dt / 2 * l2, acc(r + dt / 2 * k2); k4, l4 = v + dt * l3, acc(r + dt * k3)
        r += dt / 6 * (k1 + 2 * k2 + 2 * k3 + k4); v += dt / 6 * (l1 + 2 * l2 + 2 * l3 + l4); t += dt
    T = tr[-1][0] + (tr[-1][1] - F.R_SUN) / (tr[-1][1] - r) * (t - tr[-1][0]) - days * F.DAY
    for (a, x), (b, y) in zip(tr, tr[1:]):
        if a <= T < b: return x + (y - x) * (T - a) / (b - a)
def boil():
    return 254.0 * math.sqrt(F.AU / F.A_MERCURY) - 273.15, (F.IRR["mercury"] * (1 - .294) / 4 / SIG) ** .25 - 273.15
def nylon():
    a, b, c, d = map(math.radians, (40.71, -74.01, 51.51, -.13)); h = math.sin((c - a) / 2) ** 2 + math.cos(a) * math.cos(c) * math.sin((d - b) / 2) ** 2
    u = lambda p, l: (math.cos(p) * math.cos(l), math.cos(p) * math.sin(l), math.sin(p)); return 2 * 6371 * math.asin(math.sqrt(h)), 6371 * math.acos(sum(x * y for x, y in zip(u(a, b), u(c, d))))
def years():
    e = F.GM * F.M_EARTH * (1 / F.R_SUN - 1 / F.AU); return A2["e_hit"] / F.L_SUN / F.YEAR_S, e / F.L_SUN / F.YEAR_S
R1 = last_a(); WIDE = F.AU / R1; BRIGHT = WIDE ** 2; WIDE_M = F.AU / F.A_MERCURY; NY = nylon()[0]; NY_S = NY / (A1["v_hit"] / 1e3); YEARS = years()[0]
def check():
    same = lambda p, tol=.01: abs(p[0] / p[1] - 1) < tol
    assert same(orbit(), .002) and same(widths(), .002) and same((R1, last_b()), .002) and same(nylon(), .001) and same(years(), .001) and same(boil(), .02)
    assert 41 < A1["t_venus_d"] < 41.3 and 56.9 < A1["t_mercury_d"] < 57.1 and 64.4 < A1["t_hit_d"] < 64.6 and round(A1["v_hit"] / 1e3) == 616 and round(A1["day1_km"], -3) == 22000
    assert 9 < WIDE < 10 and 80 < BRIGHT < 90 and round(NY_S) == 9 and round(YEARS) == 94 and min(boil()) > 100 and 1.9 < A1["irr_venus"] < 2 and 6.5 < A1["irr_mercury"] < 7
if __name__ == "__main__":
    print("orbit km/s", orbit(), "\nday 1 km", A1["day1_km"], A2["day1_km"], "in Earth widths", widths(), "\none day before the hit, million km", R1 / 1e9, last_b() / 1e9, "Sun wider", WIDE, "brighter", BRIGHT)
    print("Sun at Venus / Mercury wider", F.AU / F.A_VENUS, WIDE_M, "brighter", A1["irr_venus"], A1["irr_mercury"], "\nmean temperature at Mercury's distance, C", boil(), "\nNew York-London km", nylon(), "seconds", NY_S, "\nyears of sunshine", years()); check(); print("ok")
