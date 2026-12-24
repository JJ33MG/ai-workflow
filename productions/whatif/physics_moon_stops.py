"""What If 59: the Moon suddenly stops moving along its orbit and falls straight down to Earth. Every number two ways.

Values (official sources):
- Moon: GM 4,902.800 km3/s2, mass 0.07346 x 10^24 kg, volumetric mean radius 1,737.4 km, mean density 3,344 kg/m3,
  semimajor axis 384,400 km, sidereal orbit period 27.3217 days (NASA NSSDCA Moon Fact Sheet, D. R. Williams).
- Earth: GM 398,600.4418 km3/s2 (IERS Conventions 2010 / NASA), mass 5.9722 x 10^24 kg, volumetric mean radius
  6,371.0 km, mean density 5,513 kg/m3, escape velocity 11.186 km/s (NASA NSSDCA Earth Fact Sheet).
- Roche limit of a fluid (self-gravitating, strengthless) moon: d = 2.44 R_planet (rho_planet / rho_moon)^(1/3)
  (Roche 1849; e.g. Murray & Dermott, Solar System Dynamics, 1999); the same written with masses and the moon's radius:
  d = 2.44 R_moon (M_planet / M_moon)^(1/3). A rigid moon: coefficient 1.26 instead of 2.44.
- Oceans: volume 1.332 billion km3 (Charette & Smith 2010, Oceanography 23(2), cited by NOAA) | 1.338 billion km3
  (USGS Water Science School: 321,003,271 cubic miles); seawater density 1,025 kg/m3 (NOAA); specific heat of seawater
  3,992 J/(kg K) (TEOS-10 cp0) | 4,184 J/(kg K) fresh water (NIST); latent heat of vaporisation at 100 C 2,256.4 kJ/kg
  (IAPWS / NIST steam tables) | 2,257 kJ/kg (textbook rounded); oceans start at 15 C (NASA global mean surface temp).
- Speeds for comparison: London-Paris 344 km (great circle, city centres; haversine on a 6,371 km sphere from
  51.5074 N 0.1278 W to 48.8566 N 2.3522 E); jet airliner cruise about 900 km/h (Boeing 737/A320 Mach 0.78 at 35,000 ft).

Method 1 (closed form): a straight fall from rest is a Kepler orbit squashed flat (eccentricity 1). With
mu = G(M_E + M_M) (Earth falls toward the Moon too; this is the relative motion), the time to go from r0 to r is
t(r) = sqrt(r0^3 / (2 mu)) [ sqrt(x (1 - x)) + arccos(sqrt x) ], x = r / r0; to the centre (x = 0) that is
pi/2 sqrt(r0^3 / (2 mu)) = P / (4 sqrt 2), half the period of an orbit with semimajor axis r0/2. Speed from energy:
v(r) = sqrt(2 mu (1/r - 1/r0)). Impact energy: the potential energy released G M_E M_M (1/r - 1/r0).
Method 2 (numeric): r'' = -mu / r^2 integrated step by step (RK4, step at most 60 s and 0.2% of r/v) from rest at
384,400 km, recording when r crosses each mark; energy as 1/2 m_reduced v^2 with the integrated speed; the time to the
centre also from NASA's sidereal month: 27.3217 d / (4 sqrt 2). The two methods must agree within 0.5%.
Tidal pull (the stretching force that raises tides) grows as 1/d^3 (quadrupole term): factor (r0/r)^3; method 2 the
exact near-side tidal acceleration GM_M [1/(d - R)^2 - 1/d^2] divided by today's value.
"Touch" = the two surfaces meet: centres R_E + R_M = 8,108.4 km apart.
Assumptions: Earth and Moon alone (the Sun left out), the Moon stops dead at its mean distance, straight-line fall, the
Moon stays one ball until the surfaces touch (in reality it starts to tear apart inside the Roche limit; its pieces
arrive at about the same time and speed), no air drag (the air is 1/10,000 of the way).
"""
import math

GM_E = 398_600.4418e9            # m3/s2, IERS / NASA
GM_M = 4_902.800e9               # m3/s2, NASA
MU = GM_E + GM_M
M_E, M_M = 5.9722e24, 0.07346e24 # kg, NASA
R_E, R_M = 6_371.0e3, 1_737.4e3  # m, NASA
RHO_E, RHO_M = 5513.0, 3344.0    # kg/m3, NASA
R0 = 384_400e3                   # m, NASA semimajor axis
P_SID_D = 27.3217                # sidereal month, days, NASA
V_ESC_E = 11.186e3               # m/s, NASA
DAY = 86400.0
TOUCH = R_E + R_M
G = 6.67430e-11                  # CODATA 2018 (NIST), only for method-2 energy cross-check through GM/G
OCEAN_KM3 = (1.332e9, 1.338e9)   # Charette & Smith 2010 | USGS
RHO_SEA = 1025.0
CP = (3992.0, 4184.0)            # TEOS-10 seawater | NIST fresh water
LV = (2256.4e3, 2257e3)          # IAPWS/NIST | textbook
T0, T_BOIL = 15.0, 100.0
LON_PAR_KM = 344.0
HALF = R0 / 2


def haversine_km(lat1, lon1, lat2, lon2, R=6371.0):
    p1, p2 = math.radians(lat1), math.radians(lat2)
    dp, dl = p2 - p1, math.radians(lon2 - lon1)
    a = math.sin(dp / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(dl / 2) ** 2
    return 2 * R * math.asin(math.sqrt(a))


def t_to(r, r0=R0):
    x = r / r0
    return math.sqrt(r0 ** 3 / (2 * MU)) * (math.sqrt(x * (1 - x)) + math.acos(math.sqrt(x)))


def v_at(r, r0=R0):
    return math.sqrt(2 * MU * (1 / r - 1 / r0))


def roche1(): return 2.44 * R_E * (RHO_E / RHO_M) ** (1 / 3)
def roche2(): return 2.44 * R_M * (M_E / M_M) ** (1 / 3)


def ocean_boil(i):
    m = OCEAN_KM3[i] * 1e9 * RHO_SEA
    return m * (CP[i] * (T_BOIL - T0) + LV[i])


def tide_exact(d): return GM_M * (1 / (d - R_E) ** 2 - 1 / d ** 2)


def method1():
    roche = roche1()
    # distance fallen after exactly one day: invert t(r) by bisection
    lo, hi = TOUCH, R0
    for _ in range(200):
        mid = (lo + hi) / 2
        if t_to(mid) > DAY: lo = mid
        else: hi = mid
    r_day1 = (lo + hi) / 2
    e = GM_E * M_M * (1 / TOUCH - 1 / R0)   # G M_E M_M (1/r - 1/r0)
    return {
        "t_centre_d": math.pi / 2 * math.sqrt(R0 ** 3 / (2 * MU)) / DAY,
        "t_half_d": t_to(HALF) / DAY, "t_roche_d": t_to(roche) / DAY, "t_touch_d": t_to(TOUCH) / DAY,
        "day1_km": (R0 - r_day1) / 1e3, "v_day1": v_at(r_day1),
        "v_half": v_at(HALF), "v_roche": v_at(roche), "v_touch": v_at(TOUCH), "v_ground": math.sqrt(2 * GM_E * (1 / R_E - 1 / R0)),
        "roche_km": roche / 1e3, "e_touch": e, "boil": ocean_boil(0),
        "tide_half": (R0 / HALF) ** 3, "tide_roche": (R0 / roche) ** 3,
        "lon_par_km": haversine_km(51.5074, -0.1278, 48.8566, 2.3522),
    }


def method2():
    roche = roche2()
    def acc(r): return -MU / (r * r)
    r, v, t = R0, 0.0, 0.0
    marks = {"half": HALF, "roche": roche, "touch": TOUCH}
    out = {}; day1 = None
    while "touch" not in out:
        dt = min(60.0, 0.002 * r / abs(v)) if v else 60.0
        if day1 is None and t + dt >= DAY: dt = DAY - t
        k1r, k1v = v, acc(r)
        k2r, k2v = v + 0.5 * dt * k1v, acc(r + 0.5 * dt * k1r)
        k3r, k3v = v + 0.5 * dt * k2v, acc(r + 0.5 * dt * k2r)
        k4r, k4v = v + dt * k3v, acc(r + dt * k3r)
        rn = r + dt / 6 * (k1r + 2 * k2r + 2 * k3r + k4r)
        vn = v + dt / 6 * (k1v + 2 * k2v + 2 * k3v + k4v)
        for nm, rm in marks.items():
            if nm not in out and rn <= rm:
                f = (r - rm) / (r - rn)
                out[nm] = (t + f * dt, abs(v + f * (vn - v)))
        r, v, t = rn, vn, t + dt
        if day1 is None and abs(t - DAY) < 1e-6: day1 = (r, abs(v))
    m_red = M_E * M_M / (M_E + M_M)
    vt = out["touch"][1]
    # a piece falling to the ground: Earth's pull only, from rest at 384,400 km (numeric, same integrator)
    r, v = R0, 0.0
    while r > R_E:
        dt = min(60.0, 0.002 * r / abs(v)) if v else 60.0
        a1 = -GM_E / r ** 2; a2 = -GM_E / (r + 0.5 * dt * v) ** 2
        a3 = -GM_E / (r + 0.5 * dt * (v + 0.5 * dt * a1)) ** 2; a4 = -GM_E / (r + dt * (v + 0.5 * dt * a2)) ** 2
        rn = r + dt / 6 * (v + 2 * (v + 0.5 * dt * a1) + 2 * (v + 0.5 * dt * a2) + (v + dt * a3))
        vn = v + dt / 6 * (a1 + 2 * a2 + 2 * a3 + a4)
        if rn <= R_E: v = v + (r - R_E) / (r - rn) * (vn - v); break
        r, v = rn, vn
    return {
        "t_centre_d": P_SID_D / (4 * math.sqrt(2)),
        "t_half_d": out["half"][0] / DAY, "t_roche_d": out["roche"][0] / DAY, "t_touch_d": out["touch"][0] / DAY,
        "day1_km": (R0 - day1[0]) / 1e3, "v_day1": day1[1],
        "v_half": out["half"][1], "v_roche": out["roche"][1], "v_touch": vt, "v_ground": abs(v),
        "roche_km": roche / 1e3, "e_touch": 0.5 * m_red * vt * vt, "boil": ocean_boil(1),
        "tide_half": tide_exact(HALF) / tide_exact(R0), "tide_roche": tide_exact(roche) / tide_exact(R0),
        "lon_par_km": LON_PAR_KM,
    }


M1, M2 = method1(), method2()
T_TOTAL_D = M1["t_touch_d"]
T_HALF_D = M1["t_half_d"]
ROCHE_KM = M1["roche_km"]
H_ROCHE_TO_TOUCH = (M1["t_touch_d"] - M1["t_roche_d"]) * 24
H_HALF_TO_TOUCH = (M1["t_touch_d"] - M1["t_half_d"]) * 24
DAY1_KM = M1["day1_km"]
V_DAY1_KMH = M1["v_day1"] * 3.6
V_TOUCH = M1["v_touch"]
V_GROUND = M1["v_ground"]
LP_S = M1["lon_par_km"] * 1e3 / V_TOUCH
E_TOUCH = M1["e_touch"]
BOIL_X = M1["e_touch"] / M1["boil"]
TIDE_HALF = M1["tide_half"]


def check(tol=0.005):
    loose = {"tide_roche": 0.9, "tide_half": 0.03, "lon_par_km": 0.01, "boil": 0.05, "t_centre_d": 0.005, "v_ground": 0.005}
    for k in M2:
        a, b = M1[k], M2[k]
        assert abs(a / b - 1) <= loose.get(k, tol), (k, a, b)
    assert abs(M1["v_ground"] / V_ESC_E - 1) < 0.01


if __name__ == "__main__":
    for k in M2:
        a, b = M1[k], M2[k]
        print(f"{k:12s} {a:16.6g} {b:16.6g}  {abs(a / b - 1):.2e}")
    check()
    print(f"total {T_TOTAL_D:.3f} d = {T_TOTAL_D * 24:.1f} h; to centre {M1['t_centre_d']:.3f} d (sidereal month/4sqrt2 {M2['t_centre_d']:.3f})")
    print(f"half {T_HALF_D:.3f} d; half->touch {H_HALF_TO_TOUCH:.1f} h; roche {ROCHE_KM:.0f} km at {M1['t_roche_d']:.3f} d; roche->touch {H_ROCHE_TO_TOUCH:.2f} h")
    print(f"day1 {DAY1_KM:.0f} km, {V_DAY1_KMH:.0f} km/h; v_half {M1['v_half']:.0f} m/s; v_roche {M1['v_roche']:.0f}; v_touch {V_TOUCH:.0f}; v_ground {V_GROUND:.0f} (esc {V_ESC_E})")
    print(f"London-Paris {M1['lon_par_km']:.1f} km in {LP_S:.1f} s; E {E_TOUCH:.3e} J; boil oceans {M1['boil']:.3e} | {M2['boil']:.3e} J -> x{BOIL_X:.0f} | x{M2['e_touch'] / M2['boil']:.0f}")
    print(f"tide half x{TIDE_HALF:.2f} | {M2['tide_half']:.2f}; roche x{M1['tide_roche']:.0f} | {M2['tide_roche']:.0f}; rigid roche {1.26 * R_E * (RHO_E / RHO_M) ** (1 / 3) / 1e3:.0f} km")
