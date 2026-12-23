"""What If 54: "What if all the air on Earth disappeared?" Every number two ways.
Values (sources):
  M_ATM     5.1480e18 kg       total mean mass of the atmosphere (Trenberth & Smith 2005, J. Climate 18, 864; NCAR/NOAA);
                               method 2: global mean surface pressure 985.50 hPa (same paper) x Earth's area / g
  R_EARTH   6,371.0 km         volumetric mean radius (NASA Earth fact sheet) -> area 4 pi R^2 = 5.10e14 m^2
  G0        9.80665 m/s^2      standard gravity (CGPM 1901, NIST)
  P0        101,325 Pa         standard sea-level pressure (ISO 2533 / US Standard Atmosphere 1976)
  Column    P0 / g = 10.3 t of air above each square metre at sea level; method 2: the US Standard Atmosphere 1976
            density profile integrated upward (rho = p M / (R T)) from 0 to 100 km -> the same 10.3 t.
            Same as a 10.3 m column of fresh water (1,000 kg/m^3): what divers call "one atmosphere every 10 m".
  Sunlight  1,361 W/m^2        above the air: IAU 2015 Resolution B3 nominal total solar irradiance; method 2:
                               L_sun / (4 pi au^2) with L_sun = 3.828e26 W (IAU 2015 B3), au = 149,597,870.7 km (IAU 2012)
            1,000 W/m^2        on the ground, clear sky, Sun 48 deg high (air mass 1.5): ASTM G173-03 reference spectrum,
                               global tilt (integral 1,000.4 W/m^2); method 2: IEC 60904-3 / "standard test conditions"
                               for solar panels, 1,000 W/m^2 -> about 36% more sunlight without air (an estimate:
                               clear sky, that Sun height)
  Water     vapour pressure at 37 C (body temperature): method 1 Wagner & Pruss saturation-pressure equation
            (IAPWS 1992 / J. Phys. Chem. Ref. Data 22, 783 (1993), the basis of NIST's steam tables) = 6.29 kPa;
            method 2 Antoine equation with the NIST Chemistry WebBook parameters for water (Bridgeman & Aldrich 1964,
            304-333 K: A 5.20389, B 1733.926, C -39.485, p in bar) = 6.28 kPa. With no air at all (0 Pa) water at body
            temperature is above its boiling point.
  Armstrong 6.3 kPa is reached at about 19 km (US Standard Atmosphere 1976: method 1 the closed-form layer formulas in
            geopotential height, converted to geometric; method 2 numerical integration dp/dz = -p M g(z) / (R T) in
            geometric height with g falling off as (r/(r+z))^2). Mount Everest 8,848.86 m (China-Nepal survey 2020).
  Conscious about 10 s         NASA SP-3006 Bioastronautics Data Book (Parker & West 1973): useful consciousness in a
                               vacuum 9-11 s; FAA AC 61-107B (Times of Useful Consciousness): 9-12 s at 50,000 ft.
  Oceans    The oceans start to boil until the water vapour above them presses as hard as their vapour pressure.
            Earth's mean surface temperature 15 C (288 K, NASA Earth fact sheet) -> vapour pressure 1.71 kPa
            (IAPWS) | 1.69 kPa (NIST Antoine, Stull 1947, 255.9-373 K: A 4.6543, B 1435.264, C -64.848).
            Vapour mass needed: p A / g = about 8.9e16 kg. Method 1: as a volume of seawater (1,025 kg/m^3) spread over
            the ocean's area 361 million km^2 (NOAA). Method 2: the water column that weighs p (p / (rho g)) times
            Earth's area / ocean area. Both: about 24 cm of ocean, about 1/15,000 of the mean depth 3,682 m (NOAA,
            Charette & Smith 2010) or of the volume 1.335e9 km^3 (NOAA/USGS). The new steam air presses about 60 times
            less than today's (1.7 vs 101.3 kPa). An estimate: it ignores the surface cooling and freezing as it boils,
            vapour freezing out at the poles and the water's own heat budget.
Assumptions: all air removed at once, nothing else changes; oceans at Earth's mean surface temperature.
"""
import math

M_ATM, PS_MEAN = 5.1480e18, 98_550.0
R_EARTH, G0, P0 = 6_371_000.0, 9.80665, 101_325.0
AREA = 4 * math.pi * R_EARTH ** 2
TSI, L_SUN, AU = 1361.0, 3.828e26, 149_597_870_700.0
GROUND_SUN_ASTM, GROUND_SUN_IEC = 1000.4, 1000.0
EVEREST = 8848.86
OCEAN_AREA, OCEAN_DEPTH, OCEAN_VOL, RHO_SW = 361e12, 3682.0, 1.335e18, 1025.0
T_BODY, T_SURF = 37.0, 15.0
CONSC = (9, 11, 12)                     # NASA 9-11 s, FAA 9-12 s

# US Standard Atmosphere 1976 constants
R_STAR, M_AIR, R0 = 8.31432, 0.0289644, 6_356_766.0
LAYERS = [(0, 288.15, -0.0065, 101_325.0), (11_000, 216.65, 0.0, 22_632.06), (20_000, 216.65, 0.001, 5_474.889),
          (32_000, 228.65, 0.0028, 868.0187), (47_000, 270.65, 0.0, 110.9063), (51_000, 270.65, -0.0028, 66.93887),
          (71_000, 214.65, -0.002, 3.95642)]


def psat_iapws(tc):
    T = tc + 273.15; Tc, pc = 647.096, 22.064e6; t = 1 - T / Tc
    a = (-7.85951783, 1.84408259, -11.7866497, 22.6807411, -15.9618719, 1.80122502)
    s = a[0] * t + a[1] * t ** 1.5 + a[2] * t ** 3 + a[3] * t ** 3.5 + a[4] * t ** 4 + a[5] * t ** 7.5
    return pc * math.exp(Tc / T * s)


def psat_antoine(tc):
    T = tc + 273.15
    A, B, C = (5.20389, 1733.926, -39.485) if T >= 304 else (4.6543, 1435.264, -64.848)
    return 10 ** (A - B / (T + C)) * 1e5


def p_std(hgeo):
    """US Standard Atmosphere 1976 pressure at geopotential height hgeo (m)."""
    hb, Tb, L, pb = [l for l in LAYERS if l[0] <= hgeo][-1]
    if L == 0: return pb * math.exp(-G0 * M_AIR * (hgeo - hb) / (R_STAR * Tb))
    return pb * (Tb / (Tb + L * (hgeo - hb))) ** (G0 * M_AIR / (R_STAR * L))


def T_std(hgeo):
    hb, Tb, L, pb = [l for l in LAYERS if l[0] <= hgeo][-1]
    return Tb + L * (hgeo - hb)


def alt_for_p_1(p):
    lo, hi = 0.0, 80_000.0
    for _ in range(100):
        mid = (lo + hi) / 2
        lo, hi = (mid, hi) if p_std(mid) > p else (lo, mid)
    h = (lo + hi) / 2
    return R0 * h / (R0 - h)           # geopotential -> geometric


def alt_for_p_2(p, dz=1.0):
    z, pp = 0.0, P0
    while pp > p:
        hg = R0 * z / (R0 + z)
        g = G0 * (R0 / (R0 + z)) ** 2
        pp -= pp * M_AIR * g / (R_STAR * T_std(hg)) * dz
        z += dz
    return z


def column_2(dz=10.0):
    """Mass of air above 1 m^2: integrate the 1976 density from 0 to 86 km (geometric)."""
    m, z = 0.0, 0.0
    while z < 86_000:
        hg = R0 * z / (R0 + z)
        m += p_std(hg) * M_AIR / (R_STAR * T_std(hg)) * dz; z += dz
    return m


def ocean_loss(tc):
    p = psat_iapws(tc)
    m = p * AREA / G0
    d1 = m / RHO_SW / OCEAN_AREA                                   # m of ocean (volume over area)
    d2 = p / (RHO_SW * G0) * AREA / OCEAN_AREA                       # hydrostatic column, spread over the ocean
    f1, f2 = m / RHO_SW / OCEAN_VOL, d2 / OCEAN_DEPTH
    return p, m, d1, d2, f1, f2


MASS_T = M_ATM / 1000                                  # tonnes
MASS2_T = PS_MEAN * AREA / G0 / 1000
COLUMN_T = P0 / G0 / 1000
COLUMN2_T = column_2() / 1000
TSI2 = L_SUN / (4 * math.pi * AU ** 2)
BRIGHTER = TSI / GROUND_SUN_ASTM - 1
P_BODY, P_BODY2 = psat_iapws(T_BODY), psat_antoine(T_BODY)
ARM1, ARM2 = alt_for_p_1(P_BODY), alt_for_p_2(P_BODY)
P_SEA, MV, D1, D2, F1, F2 = ocean_loss(T_SURF)
P_SEA2 = psat_antoine(T_SURF)
THINNER = P0 / P_SEA


def check():
    assert abs(MASS2_T / MASS_T - 1) < 0.01, (MASS_T, MASS2_T)
    assert abs(COLUMN2_T / COLUMN_T - 1) < 0.01, (COLUMN_T, COLUMN2_T)
    assert abs(TSI2 / TSI - 1) < 0.002, TSI2
    assert abs(P_BODY2 / P_BODY - 1) < 0.01, (P_BODY, P_BODY2)
    assert abs(ARM2 / ARM1 - 1) < 0.005, (ARM1, ARM2)
    assert abs(P_SEA2 / P_SEA - 1) < 0.02, (P_SEA, P_SEA2)
    assert abs(D2 / D1 - 1) < 0.01 and abs(F2 / F1 - 1) < 0.02, (D1, D2, F1, F2)
    return True


if __name__ == "__main__":
    check()
    print(f"atmosphere {MASS_T:.4e} t | {MASS2_T:.4e} t (mean surface pressure)")
    print(f"column {COLUMN_T:.2f} t | {COLUMN2_T:.2f} t per m^2  (= {COLUMN_T:.1f} m of fresh water)")
    print(f"TSI {TSI} | {TSI2:.1f} W/m^2; ground {GROUND_SUN_ASTM} | {GROUND_SUN_IEC}; brighter {BRIGHTER * 100:.1f}%")
    print(f"vapour p 37C {P_BODY:.1f} | {P_BODY2:.1f} Pa = {P_BODY / P0 * 100:.1f}% of sea level")
    print(f"Armstrong {ARM1:.0f} | {ARM2:.0f} m = {ARM1 / EVEREST:.2f} x Everest")
    print(f"ocean 15C p {P_SEA:.0f} | {P_SEA2:.0f} Pa; vapour {MV:.3e} kg; depth {D1 * 100:.1f} | {D2 * 100:.1f} cm; "
          f"fraction 1/{1 / F1:,.0f} | 1/{1 / F2:,.0f}; {THINNER:.0f}x thinner")
