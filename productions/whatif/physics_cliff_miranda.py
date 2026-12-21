"""What If 45: jumping off Verona Rupes, the tallest known cliff in the Solar System, on Uranus's moon Miranda.
Every number two ways.

Values (official sources):
- Cliff height: 20 km. NASA Astronomy Picture of the Day, 27 Nov 2016, "Verona Rupes: Tallest Known Cliff in the Solar
  System" (apod.nasa.gov/apod/ap161127.html): "estimated to be 20 kilometers deep -- ten times the depth of the Earth's
  Grand Canyon ... it would take about 12 minutes ... to fall from the top, reaching the bottom at ... about 200
  kilometers per hour ... might be survivable given proper airbag protection". NASA's Miranda page (science.nasa.gov/
  uranus/moons/miranda) says the fault canyons are "as much as 12 times as deep as the Grand Canyon". Lower estimate: the
  Voyager 2 caption of the same cliff (NASA/JPL Photojournal PIA00044, 1996) says "the fault may be 5 km (3 mi) high";
  that case is computed too and named in the assumptions. We use the 20 km of NASA's APOD.
- Miranda: mass 0.66 x 10^20 kg, radii 240 x 234.2 x 232.9 km (NASA NSSDCA Uranian Satellite Fact Sheet, D. R. Williams,
  updated 11 Mar 2023). Mean radius = geometric mean of the three axes;
  mean density 1,200 kg/m3 (same sheet) gives g a second way: g = 4/3 pi G rho R.
- Constant of gravitation G = 6.67430e-11 m3 kg-1 s-2 and standard gravity g0 = 9.80665 m/s2 (NIST CODATA 2018).
- Mount Everest 8,848.86 m (joint Nepal-China survey, announced 8 Dec 2020).
- Earth comparison: the same 20 km on Earth with no air (g0), and the height on Earth that gives the same impact speed.
- Everyday speeds: a car in town at 50 km/h (WHO: maximum 50 km/h on urban roads, WHO speed-management guidance / Global
  Status Report on Road Safety); a skydiver in freefall: "an average terminal velocity of 120 mph" (United States
  Parachute Association, Skydiver's Information Manual, Category D, Estimating Freefall Time).
- Miranda has no atmosphere (NASA): no drag, and a parachute has nothing to push against.

Gravity is NOT constant over this drop: the cliff is 20 km tall on a moon of 236 km radius, so at the top gravity is
(R / (R + h))^2 = 85% of the surface value. Both methods use the full inverse-square law (base of the cliff at the mean
radius); the constant-g answer (APOD's simple estimate) is printed beside it to show the difference (~4% in speed).

Method 1 (closed form, radial Kepler fall from rest at r0 = R + h to R):
  v = sqrt(2 GM (1/R - 1/r0)),  t = sqrt(r0^3 / (2 GM)) * [ sqrt(x (1 - x)) + arccos(sqrt(x)) ],  x = R / r0.
Method 2 (numeric): the same fall integrated step by step (RK4, 0.05 s) with g(r) = GM / r^2.
The two must agree within 0.1%.
"""
import math

G_N = 6.67430e-11                          # NIST CODATA 2018
G0 = 9.80665                               # m/s2, NIST
M = 0.66e20                                # kg, NASA fact sheet
AXES = (240.0e3, 234.2e3, 232.9e3)         # m, NASA fact sheet
R = (AXES[0] * AXES[1] * AXES[2]) ** (1 / 3)
GM = G_N * M
H = 20_000.0                               # m, NASA APOD 27 Nov 2016
H_LOW = 5_000.0                            # m, NASA/JPL PIA00044 ("may be 5 km")
EVEREST = 8848.86                          # m
CAR_KMH = 50.0                             # WHO urban maximum
SKYDIVER_MPH = 120.0                       # USPA average terminal velocity
SKYDIVER_KMH = SKYDIVER_MPH * 1.609344
RHO_NASA = 1200.0                          # kg/m3, NASA fact sheet mean density (second way to g)
PERSON_KG = 70.0                           # an example adult, for the "you weigh" comparison


def g_at(r): return GM / (r * r)


def method1(h=H):
    r0 = R + h; x = R / r0
    v = math.sqrt(2 * GM * (1 / R - 1 / r0))
    t = math.sqrt(r0 ** 3 / (2 * GM)) * (math.sqrt(x * (1 - x)) + math.acos(math.sqrt(x)))
    gs = g_at(R)
    return {"g": gs, "g_top": g_at(r0), "v": v, "t": t,
            "v_const": math.sqrt(2 * gs * h), "t_const": math.sqrt(2 * h / gs)}


def method2(h=H, dt=0.05):
    """RK4 on (r, speed) from R + h down to R; returns impact speed and time."""
    r, v, t = R + h, 0.0, 0.0
    f = lambda r_, v_: (-v_, g_at(r_))
    while True:
        k1 = f(r, v); k2 = f(r + dt / 2 * k1[0], v + dt / 2 * k1[1])
        k3 = f(r + dt / 2 * k2[0], v + dt / 2 * k2[1]); k4 = f(r + dt * k3[0], v + dt * k3[1])
        dr = dt / 6 * (k1[0] + 2 * k2[0] + 2 * k3[0] + k4[0]); dv = dt / 6 * (k1[1] + 2 * k2[1] + 2 * k3[1] + k4[1])
        if r + dr <= R:
            u = (r - R) / -dr; return {"v": v + dv * u, "t": t + dt * u, "g": GM / R ** 2}
        r += dr; v += dv; t += dt


def earth(h=H):
    """The same drop on Earth with no air (constant g0: 20 km is 0.3% of Earth's radius)."""
    return {"v": math.sqrt(2 * G0 * h), "t": math.sqrt(2 * h / G0)}


def same_speed_height(v): return v * v / (2 * G0)


if __name__ == "__main__":
    m1, m2 = method1(), method2()
    print(f"Miranda: R {R / 1e3:.1f} km, GM {GM / 1e9:.3f} km3/s2, g {m1['g']:.4f} m/s2 = {m1['g'] / G0:.2%} of Earth"
          f" (1/{G0 / m1['g']:.0f}); at the top {m1['g_top']:.4f} ({m1['g_top'] / m1['g']:.0%})")
    g_rho = 4 / 3 * math.pi * G_N * RHO_NASA * R
    print(f"g check: GM/R^2 {m1['g']:.4f} | 4/3 pi G rho R with NASA's mean density {RHO_NASA} kg/m3: {g_rho:.4f}"
          f" ({g_rho / m1['g'] - 1:+.1%}, the fact sheet rounds mass and density)")
    assert abs(g_rho / m1["g"] - 1) < 0.01
    for k, unit in (("v", "m/s"), ("t", "s")):
        a, b = m1[k], m2[k]
        print(f"{k}: {a:.3f} {unit} (closed form) | {b:.3f} {unit} (RK4)  diff {b / a - 1:+.4%}")
        assert abs(b / a - 1) < 0.001, k
    print(f"fall {m1['t'] / 60:.1f} min, impact {m1['v']:.1f} m/s = {m1['v'] * 3.6:.0f} km/h;"
          f" constant g would say {m1['t_const'] / 60:.1f} min, {m1['v_const'] * 3.6:.0f} km/h (APOD: ~12 min, ~200 km/h)")
    print(f"height: {H / EVEREST:.2f} Everests; you weigh like {PERSON_KG * m1['g'] / G0:.2f} kg on Earth")
    e = earth()
    print(f"Earth, 20 km, no air: {e['t']:.0f} s, {e['v']:.0f} m/s = {e['v'] * 3.6:,.0f} km/h; Miranda takes {m1['t'] / e['t']:.0f}x longer")
    print(f"same impact speed on Earth (no air) from {same_speed_height(m1['v']):.0f} m")
    print(f"vs car in town {CAR_KMH:.0f} km/h: {m1['v'] * 3.6 / CAR_KMH:.1f}x; vs skydiver {SKYDIVER_KMH:.0f} km/h:"
          f" {m1['v'] * 3.6 / SKYDIVER_KMH:.2f}x")
    lo1, lo2 = method1(H_LOW), method2(H_LOW)
    assert abs(lo1["v"] / lo2["v"] - 1) < 1e-3 and abs(lo1["t"] / lo2["t"] - 1) < 1e-3
    print(f"5 km case (PIA00044): {lo1['t'] / 60:.1f} min, {lo1['v'] * 3.6:.0f} km/h (RK4 {lo2['t'] / 60:.1f} min, {lo2['v'] * 3.6:.0f} km/h)")
