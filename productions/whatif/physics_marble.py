"""What If 34: "What if the Sun were the size of a marble?" Every number computed two ways.
Values:
  SUN_R    695,700 km          the Sun's volumetric mean radius (NASA Sun fact sheet; IAU 2015 Resolution B3 nominal)
  SUN_ANG  1,919 arcsec        the Sun's apparent diameter at 1 au (NASA Sun fact sheet) -- method 2 for its size
  AU       149,597,870.7 km    the astronomical unit, Earth's mean distance from the Sun (IAU 2012 Resolution B2)
  EARTH    6,371.0 km          Earth's volumetric mean radius (NASA Earth fact sheet); WGS 84 equator 6,378.137 km and
                               pole 6,356.752 km -- method 2: the volumetric radius (a^2 c)^(1/3)
  JUPITER  69,911 km           volumetric mean radius (NASA Jupiter fact sheet; equator 71,492, pole 66,854 km);
           778.479e6 km        semimajor axis (NASA fact sheet) | 5.20288700 au (JPL approximate planetary elements)
  NEPTUNE  24,622 km           volumetric mean radius (NASA Neptune fact sheet; equator 24,764, pole 24,341 km);
           4,514.953e6 km      semimajor axis (NASA fact sheet) | 30.06992276 au (JPL approximate planetary elements)
  VOYAGER  1 light-day         Voyager 1 crossed one light-day from Earth on 18 Nov 2026 (NASA news release "NASA's Voyager 1
                               Makes History Reaching One Light-Day From Earth"); c = 299,792.458 km/s exactly (SI, NIST)
  PROXIMA  4.2465 light-years  ESO / ESA Gaia (NASA rounds to 4.24); method 2 from the Gaia DR3 parallax 768.0665 mas
           0.1542 solar radii  Proxima's radius (ESO), a red dwarf
  LY       c x Julian year     365.25 d x 86,400 s (IAU)
  ISS      ~400 km             NASA: average altitude about 250 miles (400 km)
  Comparisons: fine sand 0.125-0.25 mm (USGS / Wentworth grain-size scale); a football pitch 105 m long (FIFA/IFAB
  recommended 105 x 68 m); a car about 4.5 m long; a marble 1.5 cm (assumption: the brief's marble).
Assumptions: average (mean) distances, everything lined up for the picture (the planets are really spread round the Sun);
sizes are mean diameters.
"""
import math

MARBLE_MM = 15.0
SUN_R, SUN_ANG, AU = 695_700.0, 1919.0, 149_597_870.7
R_EARTH, EARTH_EQ, EARTH_PO = 6_371.0, 6_378.137, 6_356.752
R_JUP, JUP_EQ, JUP_PO, A_JUP, A_JUP_AU = 69_911.0, 71_492.0, 66_854.0, 778.479e6, 5.20288700
R_NEP, NEP_EQ, NEP_PO, A_NEP, A_NEP_AU = 24_622.0, 24_764.0, 24_341.0, 4_514.953e6, 30.06992276
C = 299_792.458
LY = C * 365.25 * 86_400
LIGHT_DAY = C * 86_400
PROX_LY, PROX_PLX_MAS, PROX_R = 4.2465, 768.0665, 0.1542
ISS, PITCH, CAR = 400.0, 105.0, 4.5

SUN_D = 2 * SUN_R


def k():
    """Method 1: one scale factor, model millimetres per real kilometre."""
    return MARBLE_MM / SUN_D


def mm1(km): return km * k()                                   # method 1: real km x scale
def mm2(km): return km / SUN_D * MARBLE_MM                     # method 2: in Sun diameters, x 15 mm


def sun_d_b():
    """Method 2 for the Sun's size: its apparent diameter seen from 1 au."""
    return 2 * AU * math.tan(math.radians(SUN_ANG / 3600) / 2)


def vol_r(a, c): return (a * a * c) ** (1 / 3)               # volumetric radius of a flattened planet


def prox_km_b():
    """Method 2 for Proxima's distance: parsecs from the Gaia parallax, 1 pc = 648000/pi au."""
    pc = 1000 / PROX_PLX_MAS
    return pc * 648_000 / math.pi * AU


if __name__ == "__main__":
    print(f"scale: 1 : {SUN_D * 1e6 / MARBLE_MM:,.0f} (1 mm = {1 / k():,.0f} km) | via angular size, Sun {sun_d_b():,.0f} km"
          f" -> 1 : {sun_d_b() * 1e6 / MARBLE_MM:,.0f}")
    print(f"sizes (volumetric radius | from equator and pole): Earth {R_EARTH} | {vol_r(EARTH_EQ, EARTH_PO):.1f}; Jupiter {R_JUP:,.0f}"
          f" | {vol_r(JUP_EQ, JUP_PO):,.0f}; Neptune {R_NEP:,.0f} | {vol_r(NEP_EQ, NEP_PO):,.0f} km")
    for name, d in (("Earth", 2 * R_EARTH), ("Jupiter", 2 * R_JUP), ("Neptune", 2 * R_NEP), ("Proxima", PROX_R * SUN_D)):
        print(f"  {name:8s} diameter {d:>11,.0f} km -> {mm1(d):.3f} mm | {mm2(d):.3f} mm")
    for name, d1, d2 in (("Earth", AU, AU), ("Jupiter", A_JUP, A_JUP_AU * AU), ("Neptune", A_NEP, A_NEP_AU * AU)):
        print(f"  {name:8s} distance {d1:.4e} km -> {mm1(d1) / 1000:.3f} m | {mm2(d2) / 1000:.3f} m (JPL au)")
    print(f"  Voyager 1, 1 light-day = {LIGHT_DAY:,.0f} km = {LIGHT_DAY / AU:.2f} au -> {mm1(LIGHT_DAY) / 1000:.1f} m"
          f" | {LIGHT_DAY / AU * mm1(AU) / 1000:.1f} m (Earth's model distance x au)")
    p1, p2 = PROX_LY * LY, prox_km_b()
    print(f"  Proxima {PROX_LY} ly = {p1:.5e} km | parallax {p2:.5e} km ({p2 / LY:.4f} ly) -> {mm1(p1) / 1e6:.1f} km |"
          f" {mm2(p2) / 1e6:.1f} km; NASA 4.24 ly -> {mm1(4.24 * LY) / 1e6:.1f} km")
    pk = mm1(p1) / 1e6
    print(f"comparisons: Earth grain {mm1(2 * R_EARTH):.3f} mm in fine sand 0.125-0.25 mm; Jupiter {mm1(A_JUP) / 1000:.1f} m"
          f" = {mm1(A_JUP) / 1000 / CAR:.2f} cars; Neptune {mm1(A_NEP) / 1000:.1f} m = {mm1(A_NEP) / 1000 / PITCH:.2f} pitch"
          f" (centre spot to goal line {PITCH / 2} m); Voyager {mm1(LIGHT_DAY) / 1000:.0f} m = {mm1(LIGHT_DAY) / 1000 / PITCH:.2f} pitches;"
          f" Proxima {pk:.0f} km vs ISS {ISS:.0f} km: {pk / ISS:.2f}x, {pk - ISS:.0f} km higher; at 110 km/h {pk / 110:.1f} h")
    print(f"emptiness: Proxima / Neptune's orbit {p1 / A_NEP:,.0f}x; the whole planet family within {mm1(A_NEP) / 1000:.0f} m,"
          f" then {pk * 1000 - mm1(A_NEP) / 1000:,.0f} m of nothing")
