"""What If 49: a single grain of sand hits Earth at 99% of the speed of light. Every number two ways.

Values (sources):
- Speed of light c = 299,792,458 m/s, exact (NIST CODATA, SI definition of the metre).
- The grain: quartz, the commonest sand mineral, density 2.65 g/cm3 (alpha-quartz at room temperature; Open University
  "Minerals and the crystalline state" 3.5: specific gravity 2.65). Size: a sphere 0.5 mm across, the boundary between
  medium sand (0.25-0.5 mm) and coarse sand (0.5-1 mm) on the Wentworth (1922) scale that USGS uses (USGS Open-File
  Report 2006-1195, sediment nomenclature). A smaller grain scales every energy down with its volume (d^3).
- TNT: 1 ton of TNT = 4.184e9 J (NIST SP 811, Appendix B.8, by convention).
- Hiroshima: about 15 kt (Malik, Los Alamos LA-8819, "The yields of the Hiroshima and Nagasaki nuclear explosions",
  1985, OSTI 1489669; uncertainty about 20%; RERF DS02 gives 16 +/- 2 kt).
- A large nuclear reactor: about 1,000 MW electric (US EIA: the US fleet averages 971 MWe to just under 1,000 MW per
  unit; large designs 550-1,500 MW).
- Earth's equatorial circumference: 2 pi x 6,378.137 km = 40,075 km (NASA Earth Fact Sheet, equatorial radius).
- A car crash: an assumption, a 1,500 kg car at 100 km/h.
- The air above us: sea-level pressure 101,325 Pa and g = 9.80665 m/s2 (US Standard Atmosphere 1976, NOAA/NASA/USAF;
  NIST); its layers (base heights, temperatures, lapse rates) for method 2.
- What really happens: cosmic rays strike the top of the atmosphere and turn into showers of particles there (NASA,
  Astronomy Picture of the Day, 14 Aug 2006, "Cosmic Rays"; the primary is absorbed in the air, secondaries reach the
  ground). The grain is our assumption-free part: the air column in its path weighs about 11,700 times the grain.

Method 1 (closed form): KE = (gamma - 1) m c^2, gamma = 1 / sqrt(1 - beta^2); the speed for a target energy:
beta = sqrt(1 - 1/gamma^2) with gamma = 1 + E / (m c^2); the air column = p0 / g.
Method 2 (independent route): KE = sqrt((p c)^2 + (m c^2)^2) - m c^2 with p = gamma m v, evaluated via the work integral
KE = integral of v dp from 0 to p (numerical, 200,000 steps); the speed for a target energy by bisection on method 2's
energy; the air column by integrating the US Standard Atmosphere 1976 density layer by layer from 0 to 86 km.
"""
import math

C = 299_792_458.0                 # m/s, NIST (exact)
RHO_Q = 2650.0                    # kg/m3, quartz
D_MM = 0.5                        # mm, grain diameter (Wentworth medium/coarse boundary)
BETA = 0.99
TNT_T = 4.184e9                   # J per ton of TNT, NIST SP 811
HIRO_KT = 15.0                    # kt, LA-8819
REACTOR_W = 1.0e9                 # W, EIA ~1,000 MW
EARTH_CIRC_KM = 2 * math.pi * 6378.137   # NASA
CAR_KG, CAR_KMH = 1500.0, 100.0   # assumption
P0, G0 = 101_325.0, 9.80665       # Pa, m/s2 (USSA 1976)

MASS = RHO_Q * math.pi / 6 * (D_MM / 1000) ** 3          # kg
AREA = math.pi * (D_MM / 2000) ** 2                       # m2, cross-section
CAR_J = 0.5 * CAR_KG * (CAR_KMH / 3.6) ** 2
HIRO_J = HIRO_KT * 1000 * TNT_T


def gamma(b): return 1 / math.sqrt(1 - b * b)


def method1():
    m = {}
    m["mass_mg"] = MASS * 1e6
    m["grains_per_g"] = 1e-3 / MASS
    m["v_kms"] = BETA * C / 1000
    m["laps_per_s"] = m["v_kms"] / EARTH_CIRC_KM
    m["gamma"] = gamma(BETA)
    m["rest_j"] = MASS * C * C
    m["ke"] = (m["gamma"] - 1) * m["rest_j"]
    m["newton"] = 0.5 * MASS * (BETA * C) ** 2
    m["ratio_newton"] = m["ke"] / m["newton"]
    m["tnt_t"] = m["ke"] / TNT_T
    m["cars"] = m["ke"] / CAR_J
    m["reactor_s"] = m["ke"] / REACTOR_W
    m["hiro_ratio"] = HIRO_J / m["ke"]
    g_h = 1 + HIRO_J / m["rest_j"]
    m["beta_hiro"] = math.sqrt(1 - 1 / g_h ** 2)
    m["one_minus_beta_hiro"] = 1 / (g_h ** 2 * (1 + m["beta_hiro"]))   # 1 - beta without round-off
    m["column"] = P0 / G0                                              # kg of air above each m2
    m["air_ratio"] = m["column"] * AREA / MASS
    return m


def ke_work(beta, n=200_000):
    """KE as the work integral of v dp (p = gamma m v), midpoint rule over the speed."""
    tot, b0 = 0.0, 0.0
    for i in range(1, n + 1):
        b1 = beta * i / n
        p0, p1 = gamma(b0) * MASS * b0 * C, gamma(b1) * MASS * b1 * C
        tot += 0.5 * (b0 + b1) * C * (p1 - p0)
        b0 = b1
    return tot


def ke_pc(beta):
    p = gamma(beta) * MASS * beta * C
    return math.sqrt((p * C) ** 2 + (MASS * C * C) ** 2) - MASS * C * C


# US Standard Atmosphere 1976 layers: base height (m, geopotential), base temperature (K), lapse rate (K/m)
LAYERS = [(0, 288.15, -0.0065), (11000, 216.65, 0.0), (20000, 216.65, 0.001), (32000, 228.65, 0.0028),
          (47000, 270.65, 0.0), (51000, 270.65, -0.0028), (71000, 214.65, -0.002), (84852, 186.946, 0.0)]
R_AIR = 287.05287                # J/(kg K), USSA 1976 (8.31432 / 0.0289644)


def column_ussa(top=86000.0, dz=1.0):
    """Mass of the air column above 1 m2, integrating the USSA 1976 density from 0 to `top` (geopotential m)."""
    tot, p = 0.0, P0
    for j, (hb, tb, lr) in enumerate(LAYERS):
        ht = LAYERS[j + 1][0] if j + 1 < len(LAYERS) else top
        z = hb
        while z < min(ht, top):
            zm = z + dz / 2
            T = tb + lr * (zm - hb)
            if lr == 0: pz = p * math.exp(-G0 * (zm - hb) / (R_AIR * tb))
            else: pz = p * (T / tb) ** (-G0 / (R_AIR * lr))
            tot += pz / (R_AIR * T) * dz
            z += dz
        T = tb + lr * (ht - hb)
        p = p * math.exp(-G0 * (ht - hb) / (R_AIR * tb)) if lr == 0 else p * (T / tb) ** (-G0 / (R_AIR * lr))
    return tot


def method2():
    m = {}
    m["ke"] = ke_work(BETA)
    m["ke_pc"] = ke_pc(BETA)
    lo, hi = 0.99, 1.0 - 1e-12                      # bisection for the Hiroshima speed, on 1 - beta (log scale)
    a, b = math.log(1 - hi), math.log(1 - lo)
    for _ in range(200):
        mid = (a + b) / 2; om = math.exp(mid)
        g = 1 / math.sqrt(om * (2 - om))
        if (g - 1) * MASS * C * C > HIRO_J: a = mid
        else: b = mid
    m["one_minus_beta_hiro"] = math.exp((a + b) / 2)
    m["column"] = column_ussa()
    m["tnt_t"] = m["ke"] / TNT_T
    m["reactor_s"] = m["ke"] / REACTOR_W
    m["cars"] = m["ke"] / CAR_J
    m["hiro_ratio"] = HIRO_J / m["ke"]
    m["air_ratio"] = m["column"] * AREA / MASS
    return m


if __name__ == "__main__":
    a, b = method1(), method2()
    for k in sorted(a):
        print(f"{k:22s} {a[k]:.6g}" + (f"   | {b[k]:.6g}  ({b[k] / a[k] - 1:+.2e})" if k in b else ""))
    print("ke_pc", b["ke_pc"], "beta_hiro %", 100 * (1 - a["one_minus_beta_hiro"]))
    for k in ("ke", "tnt_t", "reactor_s", "cars", "hiro_ratio", "one_minus_beta_hiro"):
        assert abs(b[k] / a[k] - 1) < 1e-3, k
    assert abs(b["ke_pc"] / a["ke"] - 1) < 1e-6
    assert abs(b["column"] / a["column"] - 1) < 0.01
    print("both methods agree")
