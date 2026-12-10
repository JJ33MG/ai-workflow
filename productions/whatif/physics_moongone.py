"""What If 10: the Moon disappears (nothing else changes). Every number two ways.
- tides (open-ocean equilibrium tide, high minus low, rigid Earth): the quadrupole formula (3/2)(GM_i/GM_E) R^4/d^3,
  and the exact tidal potential of a point mass on Earth's surface (closed form); the Sun/Moon ratio also from masses
  and distances (M/d^3) instead of GM values;
- moonlight (full Moon, outside the air): from the Moon's apparent magnitude -12.74 (E = 10^(-0.4 (m + 14.18)) lux),
  and from sunlight bounced off a sphere with geometric albedo 0.12: E_sun p (r/D)^2; candle comparison: a 1 cd candle
  gives 1/d^2 lux at d metres;
- the wobble of Earth's axis (lunisolar precession): (3/2) H cos(eps) sum(GM_i / (a_i^3 (1-e_i^2)^(3/2))) / omega,
  with the Moon's 5.145 deg orbit tilt factor (1 - 3/2 sin^2 i); checked against the observed general precession
  (IAU 2006); without the Moon: only the Sun's term, and the observed rate times the Sun's share;
- length of day: tidal braking +2.3 ms per century (Stephenson et al. 2016, from eclipses); checked with angular
  momentum: the Moon's measured drift 3.83 cm/yr (lunar laser ranging) taken out of Earth's spin; what is left without
  the Moon: the Sun's tide only, torque scaling with the square of the tidal pull (same lag assumed, a rough estimate);
  70 million years at 2.3 ms/century against fossil shells (372 days a year, de Winter et al. 2020);
- eclipses: Sun/Moon diameter ratio and distance ratio, and the angular sizes 2 asin(r/d).
Values: NASA Earth, Moon and Sun fact sheets (GM, masses, radii, distances, eccentricities, I/MR^2 0.3308, obliquity
23.44 deg, Moon albedo 0.12, magnitudes -12.74 and -26.74); IERS Conventions 2010 (H = 0.0032737949); IAU 2006
precession 5028.796 arcsec/century; NASA (obliquity range 22.1-24.5 deg over 41,000 years)."""
import math
G_E, G_M, G_S = 3.986004418e14, 4.9028e12, 1.32712440018e20       # GM, m^3/s^2
M_E, M_M, M_S = 5.9722e24, 7.346e22, 1.9885e30
R, R_M, R_S = 6.371e6, 1.7374e6, 6.957e8
D_M, D_S = 3.844e8, 1.49598e11
E_M, E_S, INC_M = 0.0549, 0.0167, math.radians(5.145)
OMEGA = 2 * math.pi / (23.9345 * 3600); OBL = math.radians(23.44); H_DYN = 0.0032737949; I_FAC = 0.3308
YEAR = 365.25 * 86400; ARCSEC = math.pi / 180 / 3600
G0 = G_E / R ** 2

# ---- tides
def tide(gm, d): return 1.5 * (gm / G_E) * R ** 4 / d ** 3
def tide_exact(gm, d):
    def U(th):
        x, y = R * math.cos(th), R * math.sin(th)
        return -gm / math.hypot(d - x, y) + gm / d + gm * x / d ** 2
    return (U(math.pi / 2) - U(0)) / G0
def sun_moon_ratio(): return (G_S / D_S ** 3) / (G_M / D_M ** 3)
def sun_moon_ratio2(): return (M_S / D_S ** 3) / (M_M / D_M ** 3)

# ---- moonlight
def lux_from_mag(m): return 10 ** (-0.4 * (m + 14.18))
def full_moon_lux(): return lux_from_mag(-12.74)
def full_moon_lux2():
    return lux_from_mag(-26.74) * 0.12 * (R_M / (D_M - R)) ** 2
def candle_m(lux): return 1 / math.sqrt(lux)

# ---- wobble (precession of the spin axis)
def prec_term(gm, a, e, inc=0.0):
    return 1.5 * H_DYN * math.cos(OBL) * gm / (a ** 3 * (1 - e * e) ** 1.5) * (1 - 1.5 * math.sin(inc) ** 2) / OMEGA
def prec_arcsec_yr(moon=True):
    w = prec_term(G_S, D_S, E_S) + (prec_term(G_M, D_M, E_M, INC_M) if moon else 0.0)
    return w * YEAR / ARCSEC
def prec_sun_only2():
    """The observed general precession (IAU 2006, 50.288 arcsec/yr) times the Sun's share of the formula."""
    s, m = prec_term(G_S, D_S, E_S), prec_term(G_M, D_M, E_M, INC_M)
    return 50.28796 * s / (s + m)
def period_yr(rate): return 360 * 3600 / rate

# ---- length of day
LOD_RATE = 2.3e-3            # s per century, tidal part (Stephenson et al. 2016)
LLR_DRIFT = 0.0383           # m per year (Williams & Boggs 2016)
def lod_from_llr():
    """Moon's orbital angular momentum mu sqrt(G(M+m) a); what it gains per second, Earth's spin (C omega) loses."""
    mu = M_E * M_M / (M_E + M_M); gm = G_E + G_M
    dL = mu * math.sqrt(gm) * 0.5 / math.sqrt(D_M) * LLR_DRIFT / YEAR
    C = I_FAC * M_E * R ** 2
    domega = dL / C
    return 2 * math.pi / OMEGA ** 2 * domega * 100 * YEAR      # s per century
def lod_sun_only(): return sun_moon_ratio() ** 2 * lod_from_llr()
def lod_sun_only2(): return LOD_RATE - lod_from_llr()
def day_then_h(myr, rate=LOD_RATE): return (86400 - myr * 1e6 / 100 * rate) / 3600
def day_fossil_h(days_per_year=372): return 365.2422 * 24 / days_per_year

# ---- eclipses
def ratios(): return R_S / R_M, D_S / D_M
def ang_deg(r, d): return math.degrees(2 * math.asin(r / d))

if __name__ == "__main__":
    tm, ts = tide_exact(G_M, D_M), tide_exact(G_S, D_S)
    print(f"tide Moon {tm * 100:.1f} cm ({tide(G_M, D_M) * 100:.1f}); Sun {ts * 100:.1f} cm ({tide(G_S, D_S) * 100:.1f})")
    print(f"Sun/Moon tidal pull {sun_moon_ratio():.3f} ({sun_moon_ratio2():.3f}); spring {100 * (tm + ts):.0f} cm, neap {100 * (tm - ts):.0f} cm,"
          f" no Moon {100 * ts:.0f} cm = {ts / (tm + ts):.2f} of spring, {ts / tm:.2f} of the Moon's")
    print(f"full Moon {full_moon_lux():.3f} lux ({full_moon_lux2():.3f}); candle at {candle_m(full_moon_lux()):.1f} m;"
          f" 0.001 lux = candle at {candle_m(0.001):.0f} m; ratio {full_moon_lux() / 0.001:.0f}x")
    p1, p0 = prec_arcsec_yr(True), prec_arcsec_yr(False)
    print(f"precession today {p1:.2f}\"/yr (observed 50.29), period {period_yr(p1):,.0f} yr ({period_yr(50.28796):,.0f});"
          f" Sun only {p0:.2f}\"/yr ({prec_sun_only2():.2f}), period {period_yr(p0):,.0f} yr ({period_yr(prec_sun_only2()):,.0f})")
    print(f"LOD: Moon's share from LLR {lod_from_llr() * 1e3:.2f} ms/cy (published tidal total 2.3); Sun only"
          f" {lod_sun_only() * 1e3:.2f} ms/cy (equal lag) / {lod_sun_only2() * 1e3:.2f} (2.3 minus Moon's share)")
    print(f"day 70 Myr ago: {day_then_h(70):.2f} h at 2.3 ms/cy; fossil shells 372 d/yr: {day_fossil_h():.2f} h")
    a, b = ratios()
    print(f"Sun {a:.0f}x wider, {b:.0f}x farther; angular Sun {ang_deg(R_S, D_S):.3f} deg, Moon {ang_deg(R_M, D_M):.3f} deg"
          f" (overhead {ang_deg(R_M, D_M - R):.3f})")
