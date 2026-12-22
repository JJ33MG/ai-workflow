"""What If 50: "What if the Sun were the size of a basketball -- where would the nearest star be?" Every number two ways.
(Not physics_basketball.py: that is What If 47, the Earth as a basketball.)
Values:
  BALL     29.5 in = 749.3 mm   circumference of the official NBA ball (size 7); FIBA Official Basketball Rules
                                (Basketball Equipment): size 7 is 749-780 mm round -- method 2 uses the FIBA lower bound
                                749 mm. Diameter = circumference / pi = 23.85 cm
  SUN_R    695,700 km           the Sun's volumetric mean radius (NASA Sun fact sheet; IAU 2015 Resolution B3 nominal)
  SUN_ANG  1,919 arcsec         the Sun's apparent diameter at 1 au (NASA Sun fact sheet) -- method 2 for its size
  AU       149,597,870.7 km     astronomical unit (IAU 2012 Resolution B2)
  EARTH    6,371.0 km           volumetric mean radius (NASA Earth fact sheet); method 2 from WGS 84 a = 6,378.137 km,
                                c = 6,356.752 km: (a^2 c)^(1/3)
  JUPITER  69,911 km            volumetric mean radius (NASA fact sheet; equator 71,492, pole 66,854 km);
           778.479e6 km         semimajor axis (NASA fact sheet) | 5.20288700 au (JPL approximate planetary elements)
  NEPTUNE  24,622 km            volumetric mean radius (NASA fact sheet; equator 24,764, pole 24,341 km);
           4,514.953e6 km       semimajor axis (NASA fact sheet) | 30.06992276 au (JPL approximate planetary elements)
  PROXIMA  4.2465 light-years   ESO / ESA Gaia (NASA rounds to 4.24) | Gaia DR3 parallax 768.0665 mas (method 2)
           0.1542 solar radii   Proxima's radius (ESO)
  LY       c x Julian year      c = 299,792.458 km/s (SI, NIST), 365.25 d x 86,400 s (IAU)
  Places (Wikipedia coordinates): Madison Square Garden, New York 40.750556 N, 73.993611 W; Empire State Building
  40.748440 N, 73.985664 W; the Colosseum, Rome 41.890169 N, 12.492269 E. Distances method 1: haversine on the IUGG
  mean Earth sphere R = 6,371.0088 km; method 2: Vincenty's inverse formula on the WGS 84 ellipsoid.
  Comparisons: NBA court 94 ft = 28.65 m long (NBA Official Rules, rule 1); a US quarter 24.26 mm across (US Mint);
  a table-tennis ball 40 mm (ITTF Handbook 2.3.1); gravel "granule" 2-4 mm (Wentworth grade scale, USGS).
Assumptions: mean distances, everything lined up for the picture (the planets really are spread round the Sun).
"""
import math

BALL_C_NBA, BALL_C_FIBA = 29.5 * 25.4, 749.0          # mm
SUN_R, SUN_ANG, AU = 695_700.0, 1919.0, 149_597_870.7
R_EARTH, EARTH_EQ, EARTH_PO = 6_371.0, 6_378.137, 6_356.752
R_JUP, JUP_EQ, JUP_PO, A_JUP, A_JUP_AU = 69_911.0, 71_492.0, 66_854.0, 778.479e6, 5.20288700
R_NEP, NEP_EQ, NEP_PO, A_NEP, A_NEP_AU = 24_622.0, 24_764.0, 24_341.0, 4_514.953e6, 30.06992276
C = 299_792.458
LY = C * 365.25 * 86_400
PROX_LY, PROX_PLX_MAS, PROX_R = 4.2465, 768.0665, 0.1542
MSG, ESB, COLOSSEUM = (40.750556, -73.993611), (40.748440, -73.985664), (41.890169, 12.492269)
COURT, QUARTER, PINGPONG = 28.65, 24.26, 40.0          # m, mm, mm

SUN_D = 2 * SUN_R
BALL_D = BALL_C_NBA / math.pi                           # mm


def sun_d_b(): return 2 * AU * math.tan(math.radians(SUN_ANG / 3600) / 2)
def k1(): return BALL_D / SUN_D                          # method 1: model mm per real km (NBA ball, NASA radius)
def k2(): return (BALL_C_FIBA / math.pi) / sun_d_b()     # method 2: FIBA lower bound, Sun from its angular size
def vol_r(a, c): return (a * a * c) ** (1 / 3)
def prox_km_b(): return 1000 / PROX_PLX_MAS * 648_000 / math.pi * AU   # Gaia parallax, 1 pc = 648000/pi au


def haversine(p, q, R=6_371.0088):
    la1, lo1, la2, lo2 = map(math.radians, (*p, *q))
    a = math.sin((la2 - la1) / 2) ** 2 + math.cos(la1) * math.cos(la2) * math.sin((lo2 - lo1) / 2) ** 2
    return 2 * R * math.asin(math.sqrt(a))


def vincenty(p, q, a=6_378.137, f=1 / 298.257223563):
    b = a * (1 - f)
    L = math.radians(q[1] - p[1])
    U1, U2 = math.atan((1 - f) * math.tan(math.radians(p[0]))), math.atan((1 - f) * math.tan(math.radians(q[0])))
    sU1, cU1, sU2, cU2 = math.sin(U1), math.cos(U1), math.sin(U2), math.cos(U2)
    lam = L
    for _ in range(200):
        sl, cl = math.sin(lam), math.cos(lam)
        ss = math.hypot(cU2 * sl, cU1 * sU2 - sU1 * cU2 * cl)
        cs = sU1 * sU2 + cU1 * cU2 * cl
        sig = math.atan2(ss, cs)
        sa = cU1 * cU2 * sl / ss
        c2a = 1 - sa * sa
        c2m = cs - 2 * sU1 * sU2 / c2a if c2a else 0.0
        Cc = f / 16 * c2a * (4 + f * (4 - 3 * c2a))
        lp, lam = lam, L + (1 - Cc) * f * sa * (sig + Cc * ss * (c2m + Cc * cs * (-1 + 2 * c2m * c2m)))
        if abs(lam - lp) < 1e-12: break
    u2 = c2a * (a * a - b * b) / (b * b)
    A = 1 + u2 / 16384 * (4096 + u2 * (-768 + u2 * (320 - 175 * u2)))
    B = u2 / 1024 * (256 + u2 * (-128 + u2 * (74 - 47 * u2)))
    ds = B * ss * (c2m + B / 4 * (cs * (-1 + 2 * c2m * c2m) - B / 6 * c2m * (-3 + 4 * ss * ss) * (-3 + 4 * c2m * c2m)))
    return b * A * (sig - ds)


def model(km, method=1):
    """Model size in mm for a real size in km."""
    return km * (k1() if method == 1 else k2())


# the numbers the video uses (method 1)
SCALE = SUN_D * 1e6 / BALL_D                             # 1 : SCALE
KM_PER_MM = SUN_D / BALL_D
M_EARTH_D = model(2 * R_EARTH)                            # mm
M_EARTH = model(AU) / 1000                                # m
M_JUP_D = model(2 * R_JUP)                                # mm
M_JUP = model(A_JUP) / 1000                               # m
M_NEP_D = model(2 * R_NEP)                                # mm
M_NEP = model(A_NEP) / 1000                               # m
M_PROX_D = model(PROX_R * SUN_D)                          # mm
M_PROX = model(PROX_LY * LY) / 1e6                        # km
D_ESB = haversine(MSG, ESB) * 1000                        # m
D_ROME = haversine(MSG, COLOSSEUM)                        # km
RATIO = PROX_LY * LY / A_NEP


def check():
    """Both methods side by side; asserts they agree within 1 %."""
    rows = [
        ("scale 1:", SUN_D * 1e6 / BALL_D, sun_d_b() * 1e6 / (BALL_C_FIBA / math.pi)),
        ("Earth mm", model(2 * R_EARTH), model(2 * vol_r(EARTH_EQ, EARTH_PO), 2)),
        ("Earth m", model(AU) / 1000, model(AU, 2) / 1000),
        ("Jupiter mm", model(2 * R_JUP), model(2 * vol_r(JUP_EQ, JUP_PO), 2)),
        ("Jupiter m", model(A_JUP) / 1000, model(A_JUP_AU * AU, 2) / 1000),
        ("Neptune mm", model(2 * R_NEP), model(2 * vol_r(NEP_EQ, NEP_PO), 2)),
        ("Neptune m", model(A_NEP) / 1000, model(A_NEP_AU * AU, 2) / 1000),
        ("Proxima mm", model(PROX_R * SUN_D), model(PROX_R * SUN_D, 2)),
        ("Proxima km", model(PROX_LY * LY) / 1e6, model(prox_km_b(), 2) / 1e6),
        ("MSG-ESB m", haversine(MSG, ESB) * 1000, vincenty(MSG, ESB) * 1000),
        ("MSG-Rome km", haversine(MSG, COLOSSEUM), vincenty(MSG, COLOSSEUM)),
        ("Proxima/Neptune", PROX_LY * LY / A_NEP, prox_km_b() / (A_NEP_AU * AU)),
    ]
    for name, a, b in rows:
        print(f"  {name:16s} {a:>16,.3f} | {b:>16,.3f}  ({(b / a - 1) * 100:+.2f} %)")
        assert abs(b / a - 1) < 0.01, name
    return rows


if __name__ == "__main__":
    print(f"ball: {BALL_C_NBA:.1f} mm round -> {BALL_D:.1f} mm across; 1 mm = {KM_PER_MM:,.0f} km")
    check()
    print(f"Earth {M_EARTH_D:.1f} mm, {M_EARTH:.1f} m = {M_EARTH / COURT * 100:.0f}% of an NBA court ({COURT} m); Jupiter"
          f" {M_JUP_D:.1f} mm vs quarter {QUARTER} mm, {M_JUP:.0f} m = {M_JUP / COURT:.1f} courts; Neptune {M_NEP_D:.1f} mm,"
          f" {M_NEP:.0f} m vs Empire State {D_ESB:.0f} m ({M_NEP - D_ESB:.0f} m past it); Proxima {M_PROX_D:.1f} mm vs"
          f" ping-pong {PINGPONG} mm, {M_PROX:,.0f} km vs MSG-Colosseum {D_ROME:,.0f} km ({(M_PROX / D_ROME - 1) * 100:+.2f} %);"
          f" Proxima/Neptune {RATIO:,.0f}x")
