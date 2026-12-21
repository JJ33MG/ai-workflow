"""What If 43: Earth suddenly stops moving around the Sun and falls straight in. Every number two ways.

Values (official sources):
- Distance: 1 astronomical unit = 149,597,870,700 m exactly (IAU 2012 Resolution B2). Earth's semimajor axis 149.598
  million km (NASA Earth fact sheet).
- Sun: GM = 132,712 x 10^6 km3/s2, volumetric mean radius 695,700 km, escape velocity 617.6 km/s, luminosity
  382.8 x 10^24 J/s, mass 332,900 Earths (NASA NSSDCA Sun Fact Sheet, D. R. Williams, updated 9 May 2024).
- Earth: mass 5.9722 x 10^24 kg, volumetric mean radius 6,371.0 km, mean orbital speed 29.78 km/s, sidereal year
  365.256 days (NASA Earth / Venus fact sheets).
- Venus: semimajor axis 108.210 million km, solar irradiance 2,601.3 W/m2; Mercury: 57.909 million km, 9,082.7 W/m2;
  Earth 1,361.0 W/m2 (NASA Venus and Mercury fact sheets).
- Gravity at your feet: standard g = 9.80665 m/s2 (NIST, CODATA).

Method 1 (closed form): a straight fall is a Kepler orbit squashed flat (eccentricity 1) whose long axis is 1 AU, so its
semimajor axis is AU/2 and, by Kepler's third law, its period is P_year / 2^(3/2); the fall is half of it:
t_centre = P_year / (4 sqrt 2), with P_year = 2 pi sqrt(AU^3 / GM) (Kepler's third law). Time to reach distance r from r0:
t(r) = sqrt(r0^3 / (2 GM)) [ sqrt(x (1 - x)) + arccos(sqrt x) ], x = r / r0. Speed v(r) = sqrt(2 GM (1/r - 1/r0)) (energy).
Method 2 (numeric): r'' = -GM / r^2 integrated step by step (RK4, step 0.2% of r/v, at most 60 s) from rest at 1 AU,
recording when r crosses Venus's and Mercury's orbits and the Sun's surface. The two methods must agree within 0.1%.
Cross-checks: the fall-to-centre time from NASA's sidereal year / (4 sqrt 2); the impact speed against NASA's escape
velocity 617.6 km/s; sunlight ratios from the inverse-square law against NASA's irradiance values.
Assumptions: Earth alone (the Moon left out), starts at exactly 1 AU at rest, the Sun a point mass down to its surface,
no drag from the Sun's corona, Earth treated as a point (its 6,371 km radius shortens the fall by under a second).
"""
import math

AU = 149_597_870_700.0             # m, IAU 2012 B2
GM = 132_712e6 * 1e9               # m3/s2, NASA Sun fact sheet
R_SUN = 695_700e3                  # m, NASA
V_ESC_NASA = 617.6e3               # m/s, NASA
L_SUN = 382.8e24                   # W, NASA
MASS_RATIO = 332_900               # Sun / Earth, NASA
M_EARTH = 5.9722e24                # kg, NASA
R_EARTH = 6_371.0e3                # m, NASA
V_ORBIT = 29.78e3                  # m/s, NASA Earth mean orbital speed
YEAR_D = 365.256                   # sidereal year, days, NASA
A_VENUS, A_MERCURY = 108.210e9, 57.909e9          # m, NASA
IRR = {"earth": 1361.0, "venus": 2601.3, "mercury": 9082.7}   # W/m2, NASA
G_EARTH = 9.80665                  # m/s2, NIST
DAY = 86400.0
YEAR_S = 365.25 * DAY              # Julian year for "years of sunshine"


def t_to(r, r0=AU):
    x = r / r0
    return math.sqrt(r0 ** 3 / (2 * GM)) * (math.sqrt(x * (1 - x)) + math.acos(math.sqrt(x)))


def v_at(r, r0=AU):
    return math.sqrt(2 * GM * (1 / r - 1 / r0))


def method1():
    p_year = 2 * math.pi * math.sqrt(AU ** 3 / GM)
    v = v_at(R_SUN)
    return {
        "p_year_d": p_year / DAY,
        "t_centre_d": p_year / (4 * math.sqrt(2)) / DAY,
        "t_venus_d": t_to(A_VENUS) / DAY, "t_mercury_d": t_to(A_MERCURY) / DAY, "t_hit_d": t_to(R_SUN) / DAY,
        "v_hit": v, "e_hit": 0.5 * M_EARTH * v * v,
        "g_sun": GM / AU ** 2, "day1_km": 0.5 * GM / AU ** 2 * DAY ** 2 / 1e3,
        "irr_venus": (AU / A_VENUS) ** 2, "irr_mercury": (AU / A_MERCURY) ** 2,
        "v_venus": v_at(A_VENUS), "v_mercury": v_at(A_MERCURY),
    }


def method2():
    def acc(r): return -GM / (r * r)
    r, v, t = AU, 0.0, 0.0
    marks = {"venus": A_VENUS, "mercury": A_MERCURY, "hit": R_SUN}
    out = {}; r_day1 = None
    while "hit" not in out:
        dt = min(60.0, 0.002 * r / abs(v)) if v else 60.0
        if r_day1 is None and t + dt >= DAY: dt = DAY - t
        k1r, k1v = v, acc(r)
        k2r, k2v = v + 0.5 * dt * k1v, acc(r + 0.5 * dt * k1r)
        k3r, k3v = v + 0.5 * dt * k2v, acc(r + 0.5 * dt * k2r)
        k4r, k4v = v + dt * k3v, acc(r + dt * k3r)
        rn = r + dt / 6 * (k1r + 2 * k2r + 2 * k3r + k4r)
        vn = v + dt / 6 * (k1v + 2 * k2v + 2 * k3v + k4v)
        for nm, rm in marks.items():
            if nm not in out and rn <= rm:
                f = (r - rm) / (r - rn)                       # linear interpolation inside the step
                out[nm] = (t + f * dt, abs(v + f * (vn - v)))
        r, v, t = rn, vn, t + dt
        if r_day1 is None and abs(t - DAY) < 1e-6: r_day1 = r
    vh = out["hit"][1]
    return {"t_venus_d": out["venus"][0] / DAY, "t_mercury_d": out["mercury"][0] / DAY, "t_hit_d": out["hit"][0] / DAY,
            "v_hit": vh, "e_hit": 0.5 * M_EARTH * vh * vh, "day1_km": (AU - r_day1) / 1e3,
            "v_venus": out["venus"][1], "v_mercury": out["mercury"][1],
            "irr_venus": IRR["venus"] / IRR["earth"], "irr_mercury": IRR["mercury"] / IRR["earth"],
            "t_centre_d": YEAR_D / (4 * math.sqrt(2))}


if __name__ == "__main__":
    m1, m2 = method1(), method2()
    for k in m2:
        a, b = m1[k], m2[k]
        print(f"{k:12s} {a:16.6g} {b:16.6g}  {abs(a / b - 1):.2e}")
    print(f"P_year from GM: {m1['p_year_d']:.3f} d (NASA sidereal {YEAR_D})")
    print(f"g_sun {m1['g_sun'] * 1000:.2f} mm/s2 = 1/{G_EARTH / m1['g_sun']:.0f} of g")
    print(f"days: Venus {m1['t_venus_d']:.2f}, Mercury {m1['t_mercury_d']:.2f}, hit {m1['t_hit_d']:.3f}, centre {m1['t_centre_d']:.3f}")
    print(f"centre - surface: {(m1['t_centre_d'] - m1['t_hit_d']) * 24 * 60:.1f} min; Mercury -> hit {m1['t_hit_d'] - m1['t_mercury_d']:.2f} d")
    v = m1["v_hit"]
    print(f"v_hit {v / 1e3:.1f} km/s (NASA esc {V_ESC_NASA / 1e3}) = {v * 3.6 / 1e6:.2f} million km/h = {v / V_ORBIT:.1f}x orbit speed;"
          f" Earth's diameter in {2 * R_EARTH / v:.1f} s")
    print(f"v at Venus {m1['v_venus'] / 1e3:.1f} km/s, Mercury {m1['v_mercury'] / 1e3:.1f} km/s")
    e = m1["e_hit"]
    print(f"E {e:.3e} J = {e / L_SUN / YEAR_S:.1f} years of sunshine ({e / L_SUN / DAY:.0f} days); Earth/Sun mass 1/{MASS_RATIO}")
    print(f"sunlight Venus {m1['irr_venus']:.3f} / {m2['irr_venus']:.3f}, Mercury {m1['irr_mercury']:.3f} / {m2['irr_mercury']:.3f}")
