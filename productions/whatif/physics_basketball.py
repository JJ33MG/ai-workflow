"""What If 47: the Earth shrunk to a basketball. Every number two ways.

Values (official sources):
- The ball: size 7, circumference 29.5 in = 749.3 mm (NBA ball; FIBA Official Basketball Rules, Basketball Equipment:
  size 7 is 749-780 mm, so 749.3 mm is the small end of FIBA's range; at 780 mm every scaled length is 4% larger).
- Earth: volumetric mean radius 6,371.0 km; volume 108.321 x 10^10 km^3 (NASA NSSDCA Earth Fact Sheet).
- Moon: volumetric mean radius 1,737.4 km; mean Earth-Moon distance (semi-major axis) 384,400 km (NASA NSSDCA Moon
  Fact Sheet). Distance measured centre to centre.
- Mount Everest 8,848.86 m (Nepal-China survey 2020). Challenger Deep about 10,935 m below sea level (NOAA Ocean
  Exploration; Greenaway et al. 2021: 10,935 +/- 6 m).
- Kármán line 100 km, the edge of space used by the FAI (Fédération Aéronautique Internationale). The ISS orbits at
  about 400 km (NASA: "approximately 250 miles / 400 km").
- The air: U.S. Standard Atmosphere 1976 (NOAA/NASA/USAF; identical to ISO 2533 up to 32 km): sea level 101,325 Pa,
  288.15 K, lapse rates -6.5 / 0 / +1.0 / +2.8 K/km from 0 / 11 / 20 / 32 km geopotential, g0 9.80665 m/s^2,
  R* 8.31432 J/(mol K), M 0.0289644 kg/mol, r0 6,356.766 km. The share of all the air's mass above a height is the
  pressure there divided by the pressure at sea level (hydrostatic balance; the small fall of g with height is
  inside the geopotential altitude).
- Comparisons: a tennis ball is 6.54-6.86 cm across (ITF Rules of Tennis, Appendix I); the FIBA three-point line is
  6.75 m from the basket (FIBA Official Basketball Rules, Art. 2); a credit card is 0.76 mm thick (ISO/IEC 7810, ID-1);
  a one-euro coin is 2.33 mm thick (European Central Bank); a sheet of 80 g/m^2 copy paper is about 0.1 mm (an
  assumption: a 500-sheet ream is about 5 cm).
- People who have travelled to the Moon: 24 on Apollo 8 and 10-17 (NASA) plus the 4 of Artemis II (April 2026, NASA):
  28.

Method 1 (radius): scale = ball radius / Earth's mean radius; every length is multiplied by it. The heights where half
and 99% of the air lie below come from the closed-form barometric formula of the Standard Atmosphere, layer by layer,
solved for the pressure.
Method 2 (volume): scale = cube root of (ball volume / Earth's volume from the fact sheet), a separate NASA number.
The air heights come from integrating the hydrostatic equation dp/dz = -p g(z) M / (R* T(z)) step by step (RK4) in
geometric height with g falling as 1/r^2, then bisecting for the pressure. The two must agree.
"""
import math

BALL_CIRC = 0.7493                  # m, NBA 29.5 in; FIBA size 7: 0.749-0.780 m
FIBA_RANGE = (0.749, 0.780)
EARTH_R = 6371.0e3                  # m, NASA
EARTH_V = 108.321e10 * 1e9          # m^3, NASA
MOON_R, MOON_D = 1737.4e3, 384400e3 # m, NASA
EVEREST, TRENCH = 8848.86, 10935.0  # m
KARMAN, ISS = 100e3, 400e3          # m
TENNIS = (0.0654, 0.0686)           # m, ITF
THREE_PT = 6.75                     # m, FIBA
CARD, EURO, PAPER = 0.76e-3, 2.33e-3, 0.1e-3   # m
MOON_PEOPLE = 24 + 4

# U.S. Standard Atmosphere 1976 (= ISO 2533 to 32 km)
P0, T0, G0, RSTAR, MAIR, R0 = 101325.0, 288.15, 9.80665, 8.31432, 0.0289644, 6356766.0
LAYERS = [(0.0, -6.5e-3), (11000.0, 0.0), (20000.0, 1.0e-3), (32000.0, 2.8e-3), (47000.0, 0.0), (51000.0, -2.8e-3), (71000.0, -2.0e-3)]


def _layer_bases():
    out = []; T, P = T0, P0
    for j, (hb, L) in enumerate(LAYERS):
        out.append((hb, L, T, P))
        if j + 1 < len(LAYERS):
            dh = LAYERS[j + 1][0] - hb
            if L == 0: P = P * math.exp(-G0 * MAIR * dh / (RSTAR * T))
            else: P = P * (T / (T + L * dh)) ** (G0 * MAIR / (RSTAR * L)); T = T + L * dh
    return out


def p_closed(z):
    """Pressure at geometric height z (m), closed form per layer."""
    h = R0 * z / (R0 + z)
    hb, L, Tb, Pb = [b for b in _layer_bases() if b[0] <= h][-1]
    if L == 0: return Pb * math.exp(-G0 * MAIR * (h - hb) / (RSTAR * Tb))
    return Pb * (Tb / (Tb + L * (h - hb))) ** (G0 * MAIR / (RSTAR * L))


def T_at(z):
    h = R0 * z / (R0 + z)
    hb, L, Tb, _ = [b for b in _layer_bases() if b[0] <= h][-1]
    return Tb + L * (h - hb)


def p_rk4(z_top, dz=10.0):
    """Pressure at geometric height z_top by integrating dp/dz = -p g(z) M / (R* T(z)) (RK4)."""
    f = lambda z, p: -p * G0 * (R0 / (R0 + z)) ** 2 * MAIR / (RSTAR * T_at(z))
    z, p = 0.0, P0
    n = max(1, int(round(z_top / dz))); dz = z_top / n
    for _ in range(n):
        k1 = f(z, p); k2 = f(z + dz / 2, p + dz / 2 * k1); k3 = f(z + dz / 2, p + dz / 2 * k2); k4 = f(z + dz, p + dz * k3)
        p += dz / 6 * (k1 + 2 * k2 + 2 * k3 + k4); z += dz
    return p


def height_below(share, pfun):
    """The height under which `share` of all the air's mass lies (bisection on p(z)/p0 = 1 - share)."""
    lo, hi = 0.0, 80000.0
    for _ in range(40):
        mid = (lo + hi) / 2
        if pfun(mid) / P0 > 1 - share: lo = mid
        else: hi = mid
    return (lo + hi) / 2


def scaled(scale, half, p99):
    m = {"scale": scale, "half_km": half / 1e3, "p99_km": p99 / 1e3}
    m["ball_d_cm"] = 2 * EARTH_R * scale * 100
    m["per_1000km_mm"] = 1e6 * scale * 1e3
    m["everest_mm"] = EVEREST * scale * 1e3
    m["trench_mm"] = TRENCH * scale * 1e3
    m["half_mm"] = half * scale * 1e3
    m["p99_mm"] = p99 * scale * 1e3
    m["karman_mm"] = KARMAN * scale * 1e3
    m["iss_mm"] = ISS * scale * 1e3
    m["moon_d_cm"] = 2 * MOON_R * scale * 100
    m["moon_dist_m"] = MOON_D * scale
    m["moon_gap_m"] = (MOON_D - EARTH_R - MOON_R) * scale     # surface to surface
    m["earths_to_moon"] = MOON_D / (2 * EARTH_R)
    return m


def method1():
    s = BALL_CIRC / (2 * math.pi) / EARTH_R
    return scaled(s, height_below(0.5, p_closed), height_below(0.99, p_closed))


def method2():
    rb = BALL_CIRC / (2 * math.pi)
    s = (4 / 3 * math.pi * rb ** 3 / EARTH_V) ** (1 / 3)
    return scaled(s, height_below(0.5, lambda z: p_rk4(z, 20.0)), height_below(0.99, lambda z: p_rk4(z, 20.0)))


if __name__ == "__main__":
    a, b = method1(), method2()
    for k in a:
        print(f"{k:16s} {a[k]:14.6g} {b[k]:14.6g}  diff {abs(a[k] / b[k] - 1) * 100:.3f}%")
    print("paper sheets: half", a["half_mm"] / (PAPER * 1e3), "99%", a["p99_mm"] / (PAPER * 1e3), "karman / euro", a["karman_mm"] / (EURO * 1e3),
          "iss / euro", a["iss_mm"] / (EURO * 1e3), "moon / three-point", a["moon_dist_m"] / THREE_PT)
    print("at FIBA 780 mm:", {k: round(v * 0.780 / BALL_CIRC, 3) for k, v in a.items() if k.endswith(("mm", "cm", "_m"))})
