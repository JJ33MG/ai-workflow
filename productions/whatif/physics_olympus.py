"""What If 35: you climb Olympus Mons on Mars, from the foot of its flank to the summit, on foot.
Model: an even slope from the edge to the summit (the real edge has cliffs up to 6 km; left out); Olympus Mons as a
round shield 600 km across (NASA JPL), 21.9 km high (ESA, from NASA's MOLA laser altimeter; "towers some 22 km above the
surrounding plains", ESA 2013). Mars a sphere of NASA's mean radius. Your eyes 1.8 m above the ground.
Every number two ways:
- height: 21.9 km / Everest 8,849 m, and the same with ESA's "about 2.5 times higher than Everest";
- the base: area of a 600 km circle, and NASA's measured area (more than 320,000 km2, Wu et al. 1984, NASA NTRS);
  both against Italy (301,340 km2, CIA World Factbook); the outline of Italy drawn in the video is checked with the
  shoelace formula on an equal-area projection;
- the slope: atan(rise / run), and from the length of the slope (asin(rise / length));
- the effort: the same lifting work on Earth, as a height: g_Mars x h / g_Earth (NASA's surface gravities), and from the
  potential energy GM (1/r1 - 1/r2) with gravity weakening with height (NASA GM and radii);
- the walk: Naismith's rule (5 km/h on the flat + 1 h per 600 m of climb, the climb part scaled by Mars's gravity) and
  Tobler's hiking function (6 e^(-3.5 |slope + 0.05|) km/h), 8 hours a day;
- the horizon: d = sqrt(2 R h + h^2) (straight line) and R acos(R / (R + h)) (along the ground);
- the hidden summit: the curve's drop s^2 / (2 R) under your line of sight along the slope, and an exact 2D geometry of the
  slope on a round Mars (elevation angles from your eye to every point of the flank).
Values: NASA Mars and Earth fact sheets (surface gravity 3.73 and 9.82 m/s^2; GM 0.042828e6 and 0.39860e6 km^3/s^2; mean
radius 3,389.5 and 6,371.0 km); NASA JPL PIA00300 (over 600 km at the base, scarp up to 6 km); ESA Mars Express (21.9 km,
about 22 km above the plains); NASA NTRS 19840053979 (area > 3.2e5 km2, diameter > 600 km); Everest 8,848.86 m (Nepal-China
survey 2020); CIA World Factbook (Italy 301,340 km2); U.S. DOJ 2010 ADA Standards 405.2 (ramp at most 1:12); World Athletics
(marathon 42.195 km); Naismith 1892 (Scottish Mountaineering Club Journal); Tobler 1993 (NCGIA Technical Report 93-1)."""
import math

G_E, G_M = 9.82, 3.73                      # m/s^2 (NASA fact sheets)
GM_E, GM_M = 3.9860e14, 4.2828e13          # m^3/s^2 (NASA)
R_E, R_M = 6371.0e3, 3389.5e3              # m, mean radius (NASA)
H_OM = 21_900.0                            # m, Olympus Mons summit above the plains (ESA, MOLA)
BASE = 600_000.0                           # m across (NASA JPL)
AREA_NASA = 320_000.0                      # km^2, measured (NASA NTRS 1984: "more than 3.2 x 10^5")
SCARP = 6000.0                             # m, the edge cliffs (NASA JPL), left out of the walk
EVEREST = 8848.86                          # m
ITALY = 301_340.0                          # km^2 (CIA World Factbook)
RAMP = 1 / 12                              # steepest wheelchair ramp (ADA 405.2)
MARATHON = 42.195                          # km
EYE = 1.8                                  # m
DAY_H = 8.0                                # hours of walking a day
RUN = BASE / 2                             # m from the edge to the summit (map distance)

# -------- height
RATIO_EV = H_OM / EVEREST
# -------- base
AREA_CIRCLE = math.pi * (BASE / 2e3) ** 2  # km^2
# Italy, simplified outline (lon, lat): mainland, Sicily, Sardinia. Drawn in the video at the same km scale as the circle.
ITALY_LL = [
    [(7.5, 43.8), (8.9, 44.4), (9.8, 44.1), (10.3, 43.5), (10.5, 42.9), (11.2, 42.4), (11.8, 42.1), (12.3, 41.7), (13.0, 41.25),
     (13.7, 41.2), (14.2, 40.8), (14.8, 40.6), (15.0, 40.25), (15.6, 40.0), (15.8, 39.5), (16.1, 38.9), (15.9, 38.6), (15.65, 38.0),
     (16.1, 37.93), (16.6, 38.4), (17.2, 38.9), (17.1, 39.4), (16.6, 39.6), (16.5, 39.75), (16.9, 40.4), (17.3, 40.45),
     (17.95, 40.05), (18.37, 39.8), (18.5, 40.15), (17.95, 40.65), (16.85, 41.13), (15.9, 41.55), (16.2, 41.9), (15.0, 42.0),
     (14.2, 42.47), (13.6, 43.5), (12.57, 44.07), (12.3, 44.5), (12.5, 44.95), (12.3, 45.4), (13.1, 45.75), (13.8, 45.65),
     (13.7, 46.5), (12.3, 47.0), (11.5, 47.0), (10.5, 46.6), (10.1, 46.25), (9.0, 46.4), (8.5, 46.2), (7.8, 45.9), (7.0, 45.9),
     (7.1, 45.2), (6.6, 44.5), (7.0, 44.1)],
    [(12.4, 37.8), (12.6, 38.1), (13.3, 38.2), (14.5, 38.05), (15.6, 38.27), (15.2, 37.6), (15.1, 37.1), (15.3, 37.05),
     (15.1, 36.7), (14.4, 36.8), (13.5, 37.2), (12.6, 37.6)],
    [(8.2, 41.1), (9.2, 41.25), (9.8, 40.5), (9.65, 39.2), (9.0, 39.0), (8.4, 39.0), (8.4, 40.0), (8.15, 40.6)],
]
LAT0 = 42.0
def italy_km(lon, lat):                     # equal-area (sinusoidal) projection around lon 12.5, km
    k = 111.195
    return (lon - 12.5) * k * math.cos(math.radians(lat)), (lat - LAT0) * k
def shoelace(poly):
    a = 0.0
    for (x1, y1), (x2, y2) in zip(poly, poly[1:] + poly[:1]): a += x1 * y2 - x2 * y1
    return abs(a) / 2
ITALY_DRAWN = sum(shoelace([italy_km(*p) for p in poly]) for poly in ITALY_LL)
# -------- slope
SLOPE = math.degrees(math.atan(H_OM / RUN))
SLOPE_LEN = math.hypot(H_OM, RUN)
SLOPE2 = math.degrees(math.asin(H_OM / SLOPE_LEN))
RAMP_DEG = math.degrees(math.atan(RAMP))
ONE_IN = RUN / H_OM                         # 1 m up for every ... m along the map
# -------- effort
EQ_EARTH = G_M * H_OM / G_E                 # m: the same lifting work on Earth
def pot(GM, r1, r2): return GM * (1 / r1 - 1 / r2)        # J per kg
EQ_EARTH2 = None
def eq_earth2():
    w = pot(GM_M, R_M, R_M + H_OM)          # J/kg on Mars
    lo, hi = 0.0, 50_000.0                  # the Earth height with the same J/kg (gravity weakening with height too)
    for _ in range(100):
        mid = (lo + hi) / 2
        lo, hi = (mid, hi) if pot(GM_E, R_E, R_E + mid) < w else (lo, mid)
    return lo
EQ_EARTH2 = eq_earth2()
# -------- the walk
def naismith(run_m, rise_m, g=G_M): return run_m / 5000 + rise_m / (600 * G_E / g)
def tobler(run_m, rise_m):
    v = 6 * math.exp(-3.5 * abs(rise_m / run_m + 0.05))   # km/h
    return run_m / 1000 / v, v
T_NAI = naismith(RUN, H_OM)
T_TOB, V_TOB = tobler(RUN, H_OM)
T_NAI_EARTH = naismith(RUN, H_OM, G_E)
HOURS = (T_NAI + T_TOB) / 2
DAYS_NAI, DAYS_TOB = T_NAI / DAY_H, T_TOB / DAY_H
MARATHONS = SLOPE_LEN / 1000 / MARATHON
# -------- the horizon
def horizon(R, h): return math.sqrt(2 * R * h + h * h)
def horizon2(R, h): return R * math.acos(R / (R + h))
HOR_M, HOR_E = horizon(R_M, EYE), horizon(R_E, EYE)
# -------- the hidden summit: your line of sight up the slope
DROP = RUN ** 2 / (2 * R_M)                 # m the round planet falls away under a straight line over 300 km
def flank(s):                               # a point of the flank s m (along the ground) up from you, in Mars-centred 2D
    a = s / R_M; r = R_M + H_OM * s / RUN
    return r * math.sin(a), r * math.cos(a)
def sightline():
    """Exact: elevation angle from your eye (at the edge, 1.8 m up) to every point of the flank; returns the skyline
    distance (the farthest point you see up the slope), and how far the summit lies below the line to the skyline."""
    ex, ey = 0.0, R_M + EYE
    def ang(s):
        x, y = flank(s)
        # angle above the local horizontal at the eye (the horizontal at the eye is the x axis here)
        return math.atan2(y - ey, x - ex)
    best, best_s = -9.0, 0.0
    s = 1.0
    while s <= RUN:
        a = ang(s)
        if a > best: best, best_s = a, s
        s *= 1.002
    sx, sy = flank(RUN)
    # distance of the summit below the line from the eye at angle `best`
    nx, ny = -math.sin(best), math.cos(best)          # unit normal pointing up from the line
    below = -((sx - ex) * nx + (sy - ey) * ny)
    return best_s, below, math.degrees(best), math.degrees(ang(RUN))
SKY_S, BELOW, SKY_DEG, SUM_DEG = sightline()
DROP_APPROX = RUN ** 2 / (2 * R_M)          # same as DROP; kept for the print (method 1)

if __name__ == "__main__":
    print(f"height: {H_OM / 1e3:.1f} km / Everest {EVEREST:,.0f} m = {RATIO_EV:.2f}x | ESA 'about 2.5 times' -> {2.5 * EVEREST / 1e3:.1f} km")
    print(f"base: circle 600 km {AREA_CIRCLE:,.0f} km2 = {AREA_CIRCLE / ITALY:.0%} of Italy | NASA measured >{AREA_NASA:,.0f} km2 = {AREA_NASA / ITALY:.0%};"
          f" the drawn Italy outline {ITALY_DRAWN:,.0f} km2 = {ITALY_DRAWN / ITALY:.0%} of the official {ITALY:,.0f}")
    print(f"slope: atan {SLOPE:.2f} deg | asin(rise/length) {SLOPE2:.2f} deg; 1 m up every {ONE_IN:.1f} m; slope {SLOPE_LEN / 1e3:.1f} km long;"
          f" steepest wheelchair ramp 1:12 = {RAMP_DEG:.2f} deg; Olympus/ramp {math.tan(math.radians(SLOPE)) / RAMP:.2f}")
    print(f"effort: same lifting work on Earth {EQ_EARTH / 1e3:.2f} km (g ratio) | {EQ_EARTH2 / 1e3:.2f} km (potential GM(1/r1-1/r2));"
          f" Everest from the sea {EVEREST / 1e3:.2f} km: {EQ_EARTH / EVEREST:.0%} | {EQ_EARTH2 / EVEREST:.0%}")
    print(f"walk: Naismith (climb scaled to Mars) {T_NAI:.1f} h | Tobler {T_TOB:.1f} h ({V_TOB:.2f} km/h); {DAYS_NAI:.1f} | {DAYS_TOB:.1f} days of {DAY_H:.0f} h;"
          f" (Naismith with Earth gravity {T_NAI_EARTH:.1f} h); {MARATHONS:.1f} marathons along the slope")
    print(f"horizon (eye {EYE} m): Mars {HOR_M / 1e3:.2f} km | arc {horizon2(R_M, EYE) / 1e3:.2f} km; Earth {HOR_E / 1e3:.2f} km | arc {horizon2(R_E, EYE) / 1e3:.2f} km")
    print(f"hidden summit: curve drop over {RUN / 1e3:.0f} km s^2/2R {DROP_APPROX / 1e3:.1f} km | exact geometry: skyline {SKY_S / 1e3:.2f} km up the slope"
          f" (= the horizon distance), summit {BELOW / 1e3:.1f} km below your line of sight; angles skyline {SKY_DEG:.2f} deg, summit {SUM_DEG:.2f} deg")
