"""What If 7: the Sun disappears. Every number two ways.
- light time: AU / c (IAU 2012 au, exact c from NIST), and Earth's distance at the moment from the orbit (a(1-e cos E)
  averaged over a year, numerically) / c;
- Earth's speed: vis-viva sqrt(G(Msun+Mearth)/a), and one orbit's length / one sidereal year;
- distances flown in a straight line (the old Sun at the origin): sqrt(a^2 + (v t)^2), and the same by stepping the
  position forward (no force);
- land cooling: a column of air (all of it, 10.3 t per m2, cp 1004) on top of rock and soil (k 2.0 W/mK, rho*c
  2.0 MJ/m3K), losing heat to space as today's planet does (239 W/m2 at 15 C, so emission eps*sigma*T^4 with
  eps = 0.605, i.e. today's greenhouse effect kept), the ground's own heat 47 TW / Earth's area coming up from below.
  Solved (1) with finite differences in the ground (300 m deep, 0.5 m cells) and (2) treating the ground as a
  half-space with the Duhamel integral (closed-form step response). Also run with no greenhouse at all (eps = 1),
  which cools faster: a bracket.
- the end: the surface where only Earth's inner heat is left, sigma*T^4 = q: closed form, and Newton's method.
Values: NASA Earth and Sun fact sheets (GM, a, sidereal year, solar constant 1361 W/m2, Bond albedo 0.306, mean
surface 288 K); IAU 2012 au; NIST: c, sigma (CODATA 2018), g0; Davies & Davies 2010 (Solid Earth): 47 TW of
heat flow; Proxima Centauri 4.2465 light years (ESA Gaia); record cold -89.2 C, Vostok 1983 (WMO)."""
import math
import numpy as np
C = 299_792_458.0; AU = 149_597_870_700.0; SIG = 5.670374419e-8
GM_SUN = 1.32712440018e20; GM_E = 3.986004418e14; GM_M = 4.9028e12; A_E = 1.49598e11; ECC = 0.0167
YEAR_SID = 365.256363 * 86400; LY = 9.4607304725808e15; PROXIMA_LY = 4.2465
S0, ALB, T0 = 1361.0, 0.306, 288.0
ABS = S0 * (1 - ALB) / 4; EPS = ABS / (SIG * T0 ** 4)
CA = 101325 / 9.80665 * 1004; K, RC = 2.0, 2.0e6; QG = 47e12 / 5.10e14

def light_time(): return AU / C
def light_time2():
    """Mean of the Earth-Sun distance over time on an ellipse (Kepler's equation solved numerically) / c."""
    n = 200000; Ms = np.linspace(0, 2 * math.pi, n, endpoint=False); E = Ms.copy()
    for _ in range(30): E = E - (E - ECC * np.sin(E) - Ms) / (1 - ECC * np.cos(E))
    return float(np.mean(A_E * (1 - ECC * np.cos(E)))) / C
def speed(): return math.sqrt((GM_SUN + GM_E + GM_M) / A_E)
def speed2(): return 2 * math.pi * A_E / YEAR_SID * (1 + ECC ** 2 / 4)  # circumference of the ellipse / year (Ramanujan, to e^2)
def dist_from_sun(t): return math.hypot(A_E, speed() * t)
def dist_from_sun2(t, steps=10000):
    x, y, vx, vy, dt = A_E, 0.0, 0.0, speed(), t / steps
    for _ in range(steps): x += vx * dt; y += vy * dt
    return math.hypot(x, y)
def time_to_reach(r): return math.sqrt(r * r - A_E * A_E) / speed()

def olr(T, mode): return ABS * (T / T0) ** 4 if mode == "today" else SIG * T ** 4

def cool_fd(days, mode="today", depth=300.0, n=600, dt=300.0):
    dz = depth / n; T = np.full(n, T0); Ts = T0; t = 0.0; out = {}; marks = sorted(days); mi = 0
    while mi < len(marks):
        flux = np.empty(n + 1); flux[0] = K * (T[0] - Ts) / (dz / 2)
        flux[1:n] = K * (T[1:] - T[:-1]) / dz; flux[n] = QG   # heat moving up across each face
        Ts += dt * (-olr(Ts, mode) + flux[0]) / CA
        T += dt * (flux[1:] - flux[:-1]) / (RC * dz); t += dt
        while mi < len(marks) and t >= marks[mi] * 86400 - 1e-6: out[marks[mi]] = Ts; mi += 1
    return out

def cool_duhamel(days, mode="today", dt=3600.0):
    """Half-space ground: heat up into the surface q = -sqrt(k rho c / pi) * integral Ts'(tau)/sqrt(t-tau) dtau,
    Ts' constant over each step (exact weights), each step solved implicitly with Newton."""
    e = math.sqrt(K * RC / math.pi); N = int(max(days) * 86400 / dt)
    T = np.empty(N + 1); T[0] = T0; r = np.zeros(N + 1); tg = np.arange(N + 1) * dt; wn = 2 * math.sqrt(dt)
    for n_ in range(1, N + 1):
        tn = n_ * dt
        hist = float(np.dot(r[1:n_], 2 * (np.sqrt(tn - tg[0:n_ - 1]) - np.sqrt(tn - tg[1:n_]))))
        x = T[n_ - 1]
        for _ in range(20):
            g = CA * (x - T[n_ - 1]) / dt + olr(x, mode) - QG + e * (hist + (x - T[n_ - 1]) / dt * wn)
            x -= g / (CA / dt + 4 * olr(x, mode) / x + e * wn / dt)
        T[n_] = x; r[n_] = (x - T[n_ - 1]) / dt
    return {d: T[int(round(d * 86400 / dt))] for d in days}

def final_T(q=QG): return (q / SIG) ** 0.25
def final_T2(q=QG):
    x = 100.0
    for _ in range(60): x -= (SIG * x ** 4 - q) / (4 * SIG * x ** 3)
    return x

if __name__ == "__main__":
    print(f"light: {light_time():.1f} s = {light_time() // 60:.0f} min {light_time() % 60:.1f} s   (mean distance over a year: {light_time2():.1f} s)")
    v = speed(); print(f"speed: {v / 1e3:.3f} km/s ({speed2() / 1e3:.3f}) = {v * 3.6:,.0f} km/h; Paris-New York 5,837 km in {5.837e6 / v:.0f} s")
    for lab, t in (("1 day", 86400), ("1 week", 7 * 86400), ("1 month", 30 * 86400), ("1 year", 365.25 * 86400)):
        print(f"{lab}: flown {v * t / 1e9:,.2f} million km = {v * t / 3.844e8:.1f} Moon distances; from the old Sun {dist_from_sun(t) / AU:.3f} au ({dist_from_sun2(t) / AU:.3f})")
    print(f"crosses Jupiter's orbit (5.2 au, a = 778.5e6 km) after {time_to_reach(7.785e11) / 86400:.0f} days")
    print(f"as far as Proxima Centauri after {PROXIMA_LY * LY / v / YEAR_SID * 365.256363 / 365.25:,.0f} years")
    print(f"eps (today's greenhouse) = {EPS:.3f}; air column {CA:.3e} J/m2K; inner heat {QG:.4f} W/m2")
    days = [1, 7, 30, 365]
    for mode in ("today", "none"):
        a, b = cool_fd(days, mode), cool_duhamel(days, mode)
        print(mode, "  ".join(f"day {d}: {a[d] - 273.15:6.1f} C ({b[d] - 273.15:6.1f})" for d in days))
    print(f"end, only inner heat: {final_T():.1f} K = {final_T() - 273.15:.0f} C ({final_T2():.1f} K); with 44 TW: {final_T(44e12 / 5.1e14):.1f} K")
