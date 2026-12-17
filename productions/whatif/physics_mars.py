"""What If 32: skydiving on Mars. You (with suit and rig, 90 kg) jump from 4,000 m above the ground, like a normal skydive on
Earth, fall freely to 1,000 m and open a round parachute. What changes on Mars?
Model: drag = 1/2 rho Cd A v^2; a belly-down skydiver has a drag area Cd*A = 0.5 m^2 (assumption, gives the familiar ~190 km/h on
Earth); a round parachute Cd = 0.75 (assumption) that must land you at 5 m/s (18 km/h, assumption: a normal round-canopy
landing). Air density falls with height: Earth with the U.S. Standard Atmosphere 1976, Mars exponentially with NASA's
11.0 km scale height. Ground on Mars at the mean radius (the fact-sheet pressure is given there).
Every number two ways:
- gravity: NASA fact sheet surface gravity, and GM / r^2 from NASA's GM and mean radius;
- air at the ground: NASA's surface density (Mars ~0.016 kg/m^3; Earth 1.225, U.S. Standard Atmosphere), and the ideal gas
  law rho = p M / (R T) from NASA's surface pressure, mean molecular weight and mean temperature (R from NIST);
- the Earth height with Mars's ground air: the U.S. Standard Atmosphere 1976 layer formulas, and the log-interpolated
  table values (30 km 1.841e-2, 32 km 1.322e-2 kg/m^3);
- top speed (terminal velocity): sqrt(2 m g / (rho CdA)) (NASA Glenn's terminal velocity equation), and a simulated fall
  (RK4) until the speed stops growing; the Mars/Earth ratio also as sqrt(g ratio x density ratio);
- the 4 km jump (to 1 km, and to the ground with no parachute): RK4 with air thinning with height (0.01 s steps), and a
  simple Euler integration with 0.001 s steps;
- the parachute: area from the landing-speed equation, and Earth's area scaled by (top-speed ratio)^2.
Values: NASA Mars fact sheet (surface gravity 3.73 m/s^2, Earth 9.82; GM 0.042828e6 km^3/s^2, mean radius 3389.5 km; Earth
GM 0.39860e6, 6371.0 km; surface pressure 6.36 mb; surface density ~0.016 kg/m^3; scale height 11.0 km; average
temperature ~214 K; mean molecular weight 43.49); U.S. Standard Atmosphere 1976 (NOAA/NASA/USAF: sea level 1.225 kg/m^3,
101,325 Pa, 288.15 K, M 28.9644 g/mol); NIST (gas constant 8.314462618 J/(mol K), standard gravity 9.80665 m/s^2); NASA
JPL (Perseverance parachute 21.5 m wide; still 306 km/h when the rockets start); NASA (speed of sound on Mars about
240 m/s, measured by Perseverance); NPS (Statue of Liberty, base to torch, 46 m); Mount Everest 8,849 m (2020 survey)."""
import math

G_E, G_M = 9.82, 3.73                      # m/s^2, NASA fact sheet (mean surface gravity)
GM_E, GM_M = 3.9860e14, 4.2828e13          # m^3/s^2 (NASA)
R_E, R_M = 6371.0e3, 3389.5e3              # m, mean radius (NASA)
RHO_E, RHO_M = 1.225, 0.016                # kg/m^3, ground air (US Std Atm 1976; NASA Mars fact sheet)
P_E, T_E, MM_E = 101_325.0, 288.15, 0.0289644
P_M, T_M, MM_M = 636.0, 214.0, 0.04349     # Pa (6.36 mb), K, kg/mol (NASA Mars fact sheet)
RGAS = 8.314462618                         # NIST
H_M = 11.0e3                               # m, Mars scale height (NASA)
MASS = 90.0                                # kg: you, suit and rig
CDA = 0.5                                  # m^2, belly-down skydiver
CD_CHUTE, V_LAND = 0.75, 5.0               # round parachute, landing speed m/s
EXIT, OPEN = 4000.0, 1000.0                # m above the ground
NASA_CHUTE = 21.5                          # m, Perseverance's parachute (NASA JPL)
SOUND_M = 240.0                            # m/s, speed of sound on Mars (NASA)
EVEREST, LIBERTY = 8849.0, 46.0

def g_check(GM, R): return GM / R ** 2
def rho_gas(p, M, T): return p * M / (RGAS * T)

# U.S. Standard Atmosphere 1976, the layers up to 47 km
_L = [(0, 288.15, -0.0065, 101325.0), (11000, 216.65, 0.0, 22632.06), (20000, 216.65, 0.001, 5474.889), (32000, 228.65, 0.0028, 868.0187)]
def rho_earth(h):
    g0, M, R = 9.80665, 0.0289644, RGAS
    b = max(i for i, l in enumerate(_L) if h >= l[0]) if h >= 0 else 0
    hb, Tb, Lb, pb = _L[b]
    if Lb == 0: T = Tb; p = pb * math.exp(-g0 * M * (h - hb) / (R * Tb))
    else: T = Tb + Lb * (h - hb); p = pb * (Tb / T) ** (g0 * M / (R * Lb))
    return p * M / (R * T)
def rho_mars(h): return RHO_M * math.exp(-h / H_M)
def earth_height_for(rho):                 # method 1: bisection on the standard-atmosphere formulas
    lo, hi = 0.0, 47000.0
    for _ in range(80):
        mid = (lo + hi) / 2
        lo, hi = (mid, hi) if rho_earth(mid) > rho else (lo, mid)
    return lo
def earth_height_for2(rho):                # method 2: log-interpolation of the printed table, 30 and 32 km
    r30, r32 = 1.841e-2, 1.322e-2
    return 30000 + 2000 * math.log(r30 / rho) / math.log(r30 / r32)

def v_term(g, rho, cda=CDA, m=MASS): return math.sqrt(2 * m * g / (rho * cda))
def v_term_sim(g, rho, cda=CDA, m=MASS, dt=0.01):
    v = 0.0
    def a(v): return g - 0.5 * rho * cda * v * v / m
    for _ in range(2_000_000):
        k1 = a(v); k2 = a(v + dt / 2 * k1); k3 = a(v + dt / 2 * k2); k4 = a(v + dt * k3)
        nv = v + dt / 6 * (k1 + 2 * k2 + 2 * k3 + k4)
        if abs(nv - v) < 1e-9: return nv
        v = nv
    return v

def fall(g, rhof, h0=EXIT, h1=OPEN, dt=0.01):
    """RK4: from h0 down to h1; returns (time s, speed m/s, the time the speed passed 99% of the local top speed or None)."""
    def f(s): h, v = s; return (-v, g - 0.5 * rhof(h) * CDA * v * v / MASS)
    s = (h0, 0.0); t = 0.0
    while True:
        k1 = f(s); k2 = f((s[0] + dt / 2 * k1[0], s[1] + dt / 2 * k1[1])); k3 = f((s[0] + dt / 2 * k2[0], s[1] + dt / 2 * k2[1]))
        k4 = f((s[0] + dt * k3[0], s[1] + dt * k3[1]))
        n = (s[0] + dt / 6 * (k1[0] + 2 * k2[0] + 2 * k3[0] + k4[0]), s[1] + dt / 6 * (k1[1] + 2 * k2[1] + 2 * k3[1] + k4[1]))
        if n[0] <= h1:
            u = (s[0] - h1) / (s[0] - n[0]); return t + u * dt, s[1] + u * (n[1] - s[1])
        s = n; t += dt
def fall2(g, rhof, h0=EXIT, h1=OPEN, dt=0.001):
    h, v, t = h0, 0.0, 0.0
    while h > h1:
        v += (g - 0.5 * rhof(h) * CDA * v * v / MASS) * dt; h -= v * dt; t += dt
    return t, v
def track(g, rhof, h0=EXIT, h1=OPEN, dt=0.05):
    """(t, height, speed) samples of the fall, for the animation."""
    h, v, t, out = h0, 0.0, 0.0, [(0.0, h0, 0.0)]
    while h > h1:
        v += (g - 0.5 * rhof(h) * CDA * v * v / MASS) * dt; h -= v * dt; t += dt; out.append((t, max(h, h1), v))
    return out

def chute_area(g, rho): return 2 * MASS * g / (rho * CD_CHUTE * V_LAND ** 2)
def diam(A): return 2 * math.sqrt(A / math.pi)
def nasa_chute_land():                      # your landing speed under NASA's 21.5 m parachute on Mars
    return math.sqrt(2 * MASS * G_M / (RHO_M * CD_CHUTE * math.pi * (NASA_CHUTE / 2) ** 2))

VT_E, VT_M = v_term(G_E, RHO_E), v_term(G_M, RHO_M)
A_E, A_M = chute_area(G_E, RHO_E), chute_area(G_M, RHO_M)
JUMP_E, JUMP_M = fall(G_E, rho_earth), fall(G_M, rho_mars)
SPLAT_E, SPLAT_M = fall(G_E, rho_earth, h1=0.0), fall(G_M, rho_mars, h1=0.0)
H_EQ = earth_height_for(RHO_M)

if __name__ == "__main__":
    print(f"gravity: Mars {G_M} | GM/r2 {g_check(GM_M, R_M):.3f}; Earth {G_E} | {g_check(GM_E, R_E):.3f}; ratio {G_M / G_E:.3f} | {g_check(GM_M, R_M) / g_check(GM_E, R_E):.3f};"
          f" {MASS:.0f} kg feels like {MASS * G_M / G_E:.1f} kg | {MASS * g_check(GM_M, R_M) / g_check(GM_E, R_E):.1f} kg")
    print(f"ground air: Earth {RHO_E} | ideal gas {rho_gas(P_E, MM_E, T_E):.4f}; Mars {RHO_M} | ideal gas {rho_gas(P_M, MM_M, T_M):.4f};"
          f" Earth/Mars {RHO_E / RHO_M:.1f}x | {rho_gas(P_E, MM_E, T_E) / rho_gas(P_M, MM_M, T_M):.1f}x thinner = {RHO_M / RHO_E:.2%}")
    print(f"Earth height with Mars's ground air: {earth_height_for(RHO_M) / 1e3:.1f} km (US Std Atm formulas) | {earth_height_for2(RHO_M) / 1e3:.1f} km (table)"
          f" = {earth_height_for(RHO_M) / EVEREST:.1f} Everests; with the ideal-gas 0.0155: {earth_height_for(rho_gas(P_M, MM_M, T_M)) / 1e3:.1f} km")
    vs_e, vs_m = v_term_sim(G_E, RHO_E), v_term_sim(G_M, RHO_M)
    print(f"top speed Earth: {VT_E:.1f} m/s = {VT_E * 3.6:.0f} km/h | simulated {vs_e:.1f} m/s; Mars: {VT_M:.1f} m/s = {VT_M * 3.6:,.0f} km/h | simulated {vs_m:.1f}")
    print(f"  ratio {VT_M / VT_E:.2f} | sqrt(g ratio x density ratio) {math.sqrt(G_M / G_E * RHO_E / RHO_M):.2f};"
          f" Mars top speed = {VT_M / SOUND_M:.2f} x the speed of sound there ({SOUND_M * 3.6:.0f} km/h); with the ideal-gas density {v_term(G_M, rho_gas(P_M, MM_M, T_M)) * 3.6:,.0f} km/h")
    for name, a, b in (("Earth", JUMP_E, fall2(G_E, rho_earth)), ("Mars", JUMP_M, fall2(G_M, rho_mars))):
        print(f"4 km -> 1 km, {name}: {a[0]:.1f} s, {a[1]:.1f} m/s = {a[1] * 3.6:.0f} km/h | Euler {b[0]:.1f} s, {b[1] * 3.6:.0f} km/h")
    for name, a, b in (("Earth", SPLAT_E, fall2(G_E, rho_earth, h1=0)), ("Mars", SPLAT_M, fall2(G_M, rho_mars, h1=0))):
        print(f"4 km -> ground, no parachute, {name}: {a[0]:.1f} s, {a[1] * 3.6:.0f} km/h | Euler {b[0]:.1f} s, {b[1] * 3.6:.0f} km/h")
    print(f"  Mars/Earth impact {SPLAT_M[1] / SPLAT_E[1]:.2f}x; in vacuum from 4 km on Mars {math.sqrt(2 * G_M * EXIT) * 3.6:.0f} km/h")
    print(f"parachute (land at {V_LAND} m/s, Cd {CD_CHUTE}): Earth {A_E:.1f} m2 = {diam(A_E):.1f} m wide; Mars {A_M:,.0f} m2 = {diam(A_M):.1f} m wide | scaled {A_E * (VT_M / VT_E) ** 2:,.0f} m2;"
          f" area x{A_M / A_E:.1f}, width x{diam(A_M) / diam(A_E):.2f}; = {diam(A_M) / NASA_CHUTE:.2f} x NASA's 21.5 m, {diam(A_M) / LIBERTY:.2f} x the Statue of Liberty (46 m)")
    print(f"you under NASA's 21.5 m parachute on Mars: land at {nasa_chute_land():.1f} m/s = {nasa_chute_land() * 3.6:.0f} km/h"
          f" | scaled {V_LAND * diam(A_M) / NASA_CHUTE:.1f} m/s (= a fall from {nasa_chute_land() ** 2 / (2 * 9.80665):.1f} m on Earth)")
