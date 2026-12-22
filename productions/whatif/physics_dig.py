"""What If 46: digging a hole to the centre of the Earth with a shovel. Every number two ways.

Values (official or measured sources):
- Earth: volumetric mean radius 6,371.0 km (NASA, Earth Fact Sheet, NSSDCA).
- Layers: crust 0-40 km, mantle 40-2,890 km, liquid outer core 2,890-5,150 km, solid inner core 5,150 km to the centre
  (USGS, "The Interior of the Earth", General Interest Publication, table after Anderson 1989, Theory of the Earth).
- Digging rate: ILO recommended productivity norms for excavation by hand, m3 per worker-day: soft soil ("easily
  excavated with a shovel or hoe") 5.0, rock ("sledge hammer and chisels required") 0.8 (Steidl, D. 1998, Productivity
  Norms for Labour-Based Construction, ASSIST Information Service Technical Brief No. 2, International Labour
  Organisation, Tables M1 and M5; country median for soft soil 5.00).
- ASSUMPTION (no source): a round shaft 1 m across, one worker, one worker-day of digging every day of the year, and the
  dirt is carried away for you (the ILO norm is for excavation only, not for hauling up a deep shaft).
- Kola Superdeep Borehole: SG-3 reached 12,262 m in 1989; drilling started May 1970; the temperature at the bottom was
  180 C instead of the expected 100 C and the rock crept back into the hole (EarthDate, Bureau of Economic Geology,
  University of Texas at Austin, episode 216 "Kola Superdeep"); 0.19% of the way to the centre (same source).
- Mount Everest: 8,848.86 m (China-Nepal survey, 2020).
- Core temperature: iron melts at 6,230 +/- 500 K at the inner-core boundary (330 GPa): about 5,960 C, "about 6,000 C"
  (Anzellini et al. 2013, Science 340:464-466, ESRF).
- Sun: the photosphere is about 5,500 C (NASA, Sun facts).
- Pressure at the centre: 363.85 GPa (PREM, Dziewonski & Anderson 1981, Phys. Earth Planet. Inter. 25:297-356);
  1 atm = 101,325 Pa (NIST). Gravity at the centre is zero: all the mass pulls outward equally (Newton's shell theorem).

Method 1 (closed form): metres per day = rate / (pi d^2 / 4); days = depth / metres per day; years = days / 365.25.
Method 2 (numeric): dig day by day; each day the shaft below the current bottom is cut in 1 cm slices, each slice's volume
summed numerically until the day's rate is used up; record the day each depth (Kola, Moho, core, centre) is passed.
The two methods must agree within 0.1%.
"""
import math

R_KM = 6371.0                          # NASA Earth Fact Sheet
LAYERS = [("crust", 0.0, 40.0), ("mantle", 40.0, 2890.0), ("outer core", 2890.0, 5150.0), ("inner core", 5150.0, R_KM)]  # USGS
RATE_SOFT, RATE_ROCK = 5.0, 0.8        # m3 per worker-day, ILO (Steidl 1998)
HOLE_D = 1.0                           # m, assumption
KOLA_M, KOLA_START, KOLA_END = 12262.0, 1970, 1989
KOLA_C, KOLA_EXPECT_C = 180.0, 100.0
EVEREST = 8848.86
CORE_K, CORE_K_ERR = 6230.0, 500.0     # Anzellini 2013
SUN_C = 5500.0                         # NASA
P_CENTRE = 363.85e9                    # Pa, PREM
ATM = 101325.0
YEAR = 365.25
NOW = 2026


def area(d=HOLE_D): return math.pi * d * d / 4


def method1(rate=RATE_SOFT):
    mpd = rate / area()
    r = {"m_per_day": mpd, "days": R_KM * 1000 / mpd}
    r["years"] = r["days"] / YEAR
    r["kola_days"] = KOLA_M / mpd; r["kola_years"] = r["kola_days"] / YEAR
    for nm, _, bot in LAYERS: r[f"{nm}_years"] = bot * 1000 / mpd / YEAR
    return r


def method2(rate=RATE_SOFT, slice_m=0.01):
    """Day-by-day digging: each day removes `rate` m3 in slices of slice_m, the slice volume summed as area x thickness
    with the area taken numerically from the circle (midpoint rule on the radius)."""
    n = 200; rr = HOLE_D / 2
    a_num = sum(2 * math.pi * ((i + 0.5) * rr / n) * (rr / n) for i in range(n))      # circle area, numerically
    v_slice = a_num * slice_m
    marks = {"kola": KOLA_M, **{nm: bot * 1000 for nm, _, bot in LAYERS}}
    hit, depth, day, left = {}, 0.0, 0, 0.0
    goal = R_KM * 1000
    slices_per_day = rate / v_slice                                                   # whole and partial slices
    while depth < goal:
        day += 1
        depth += slices_per_day * slice_m
        for k, m in marks.items():
            if k not in hit and depth >= m:
                over = (depth - m) / (slices_per_day * slice_m)                       # fraction of today not needed
                hit[k] = day - over
    r = {"m_per_day": slices_per_day * slice_m, "days": hit["inner core"], "years": hit["inner core"] / YEAR,
         "kola_days": hit["kola"], "kola_years": hit["kola"] / YEAR}
    for nm, _, _ in LAYERS: r[f"{nm}_years"] = hit[nm] / YEAR
    return r


def core_c(): return CORE_K - 273.15


if __name__ == "__main__":
    for rate, nm in ((RATE_SOFT, "soft soil"), (RATE_ROCK, "rock")):
        m1, m2 = method1(rate), method2(rate)
        print(f"--- {nm}: {rate} m3/day in a {HOLE_D} m shaft")
        for k in ("m_per_day", "days", "years", "kola_days", "kola_years", "crust_years", "mantle_years", "outer core_years"):
            a, b = m1[k], m2[k]
            print(f"{k:>16}: {a:,.3f} (method 1) | {b:,.3f} (method 2)  diff {b / a - 1:+.4%}")
            assert abs(b / a - 1) < 1e-3, k
        print(f"start year if finishing in {NOW}: {NOW - m1['years']:.0f} ({'BC' if NOW - m1['years'] < 0 else 'AD'}"
              f" {abs(NOW - m1['years']):.0f})")
    m1 = method1()
    print(f"depth {R_KM:,.0f} km = {R_KM * 1000 / EVEREST:.0f} Everests ({EVEREST} m)")
    print(f"Kola {KOLA_M:,.0f} m = {KOLA_M / (R_KM * 1000):.2%} of the way; drilled {KOLA_END - KOLA_START} years;"
          f" you {m1['kola_years']:.1f} years ({KOLA_END - KOLA_START - m1['kola_years']:.0f} years sooner)")
    print(f"core {CORE_K:.0f} +/- {CORE_K_ERR:.0f} K = {core_c():,.0f} C vs Sun's surface {SUN_C:,.0f} C"
          f" (+{core_c() - SUN_C:,.0f} C)")
    print(f"pressure at the centre {P_CENTRE / 1e9:.1f} GPa = {P_CENTRE / ATM / 1e6:.2f} million atm")
    print(f"Kola 180 C vs expected 100 C: {KOLA_C / KOLA_EXPECT_C:.1f}x")
