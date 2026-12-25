"""What If 62: every road on Earth joined into one straight road. Every number two independent ways.

Sources (checked 25 Dec 2026):
  Roads      CIA World Factbook, World > Transportation > Roadways: total 64,285,009 km (2013 estimate; paved and
             unpaved, summed by country). Read on indexmundi.com/world/roadways.html (a mirror of the Factbook entry).
             No newer official world total was found. Cross-check (not official): Wikipedia "List of countries by road
             network size" sums the latest country figures to 64,718,646 km (2024), 0.7% more.
  Earth      NASA Earth fact sheet: equatorial circumference 40,075 km, equatorial radius 6,378.137 km,
             perihelion 147.095 and aphelion 152.100 million km, GM 398,600.4 km3/s2.
  Moon       NASA Moon fact sheet: mean distance 384,400 km, sidereal month 27.3217 days, mass ratio 0.0123.
  Sun        IAU 2012 Resolution B2: 1 au = 149,597,870.7 km (rounded 149.6 million km); light time 499.004784 s;
             c = 299,792.458 km/s (SI, exact).
  Venus      NASA Venus fact sheet: semi-major axis 108.210, aphelion 108.941 million km. NASA Venus Facts: "at its
             nearest to Earth, Venus is about 38 million kilometers" away.
  Lifetime   UN World Population Prospects 2024: global life expectancy at birth 73.3 years in 2024.
Assumptions: 100 km/h and 5 km/h without ever stopping; a year is 365.2425 days.
"""
import math

ROAD_KM = 64_285_009            # CIA World Factbook, 2013 estimate
ROAD_KM_WIKI = 64_718_646       # cross-check only: sum of the latest country figures (Wikipedia, 2024)
EARTH_KM, EARTH_R_KM = 40_075, 6378.137
MOON_KM = 384_400
AU_KM = 149_597_870.7
SUN_KM = 149.6e6                # the rounded value used on screen
C_KMS, AU_LIGHT_S = 299_792.458, 499.004784
VENUS_A, VENUS_APH, EARTH_PERI = 108.210e6, 108.941e6, 147.095e6
VENUS_NASA = 38e6
DRIVE_KMH, WALK_KMH = 100, 5
YEAR_D = 365.2425
LIFE_YEARS = 73.3               # UN WPP 2024


def moon_kepler():
    """The Moon's distance from its month (Kepler's third law), independent of the fact-sheet value."""
    T = 27.3217 * 86400; gm = 398_600.4 * (1 + 0.0123)
    return (gm * T * T / (4 * math.pi ** 2)) ** (1 / 3)


N_EARTH = ROAD_KM / EARTH_KM                               # method 1: fact-sheet circumference
N_EARTH_2 = ROAD_KM / (2 * math.pi * EARTH_R_KM)           # method 2: 2 pi r
N_MOON = ROAD_KM / MOON_KM                                 # method 1: fact-sheet distance
N_MOON_2 = ROAD_KM / moon_kepler()                         # method 2: distance from Kepler
F_SUN = ROAD_KM / SUN_KM                                   # method 1: 149.6 million km
F_SUN_2 = ROAD_KM / (C_KMS * AU_LIGHT_S)                   # method 2: light time x c
VENUS_MIN = EARTH_PERI - VENUS_APH                         # the closest the two orbits come: 38.2 million km
VENUS_MEAN = AU_KM - VENUS_A                               # between the mean orbits: 41.4 million km
PAST_VENUS = ROAD_KM - VENUS_MIN
DRIVE_H = ROAD_KM / DRIVE_KMH
DRIVE_YEARS = DRIVE_H / 24 / YEAR_D                        # method 1: hours -> days -> years
DRIVE_YEARS_2 = ROAD_KM / (DRIVE_KMH * 24 * YEAR_D)        # method 2: km in a year of driving (876,582 km)
WALK_YEARS = ROAD_KM / WALK_KMH / 24 / YEAR_D
WALK_YEARS_2 = DRIVE_YEARS_2 * DRIVE_KMH / WALK_KMH        # method 2: 20 times slower than the car
KM_PER_DRIVE_YEAR = DRIVE_KMH * 24 * YEAR_D
LIGHT_S = ROAD_KM / C_KMS                                  # light needs 214 s for the road


def check():
    assert abs(ROAD_KM_WIKI / ROAD_KM - 1) < 0.01
    assert abs(N_EARTH - N_EARTH_2) / N_EARTH < 0.001 and 1600 < N_EARTH < 1610
    assert abs(N_MOON - N_MOON_2) / N_MOON < 0.005 and 166 < N_MOON < 168
    assert abs(F_SUN - F_SUN_2) < 0.001 and 0.425 < F_SUN < 0.435
    assert abs(VENUS_MIN - VENUS_NASA) / VENUS_NASA < 0.02 and VENUS_MIN < VENUS_MEAN < ROAD_KM
    assert abs(DRIVE_YEARS - DRIVE_YEARS_2) < 1e-6 and 73.2 < DRIVE_YEARS < 73.5
    assert abs(DRIVE_YEARS - LIFE_YEARS) < 0.1
    assert abs(WALK_YEARS - WALK_YEARS_2) < 1e-6 and 1460 < WALK_YEARS < 1470
    return True


if __name__ == "__main__":
    check()
    print(f"road {ROAD_KM:,} km (cross-check {ROAD_KM_WIKI:,}, {ROAD_KM_WIKI / ROAD_KM - 1:+.1%})")
    print(f"Earth x {N_EARTH:,.1f} | {N_EARTH_2:,.1f} (2 pi r = {2 * math.pi * EARTH_R_KM:,.0f} km)")
    print(f"Moon x {N_MOON:.1f} | {N_MOON_2:.1f} (Kepler {moon_kepler():,.0f} km)")
    print(f"Sun {F_SUN:.2%} | {F_SUN_2:.2%} (c x 499.004784 s = {C_KMS * AU_LIGHT_S:,.0f} km)")
    print(f"Venus closest {VENUS_MIN / 1e6:.1f} M km (NASA about 38; mean orbits {VENUS_MEAN / 1e6:.1f}); road goes {PAST_VENUS / 1e6:.1f} M km past")
    print(f"drive {DRIVE_H:,.0f} h = {DRIVE_H / 24:,.0f} days = {DRIVE_YEARS:.2f} y | {DRIVE_YEARS_2:.2f} ({KM_PER_DRIVE_YEAR:,.0f} km a year); life {LIFE_YEARS}")
    print(f"walk {WALK_YEARS:,.0f} y | {WALK_YEARS_2:,.0f}; start year {2026 - WALK_YEARS:.0f}; light {LIGHT_S:.0f} s")
