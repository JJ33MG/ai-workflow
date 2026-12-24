"""What If 58: "The world eats a Great Pyramid of rice every 34 hours." All the rice the world eats in ONE day, piled up.
Every number two ways (method 1 | method 2, independent sources for each input).
Values:
  CONS_USDA  538.2 million t   global rice domestic and residual use 2026/27, milled basis, USDA ERS "Rice Outlook:
                               November 2026" (RCS-26j, Global 2026/27 Domestic and Residual Use)          -- method 1
  CONS_FAO   558.6 million t   world rice utilization 2026/27, milled equivalent, FAO Cereal Supply and Demand Brief,
                               release 4 Dec 2026                                                           -- method 2
                               (the two agencies count differently, e.g. seed, waste and residual; 3.8% apart)
  RHO_1      0.812 t/m3        loose (poured, not packed) bulk density of milled rice: the middle of the measured range
                               0.777-0.847 g/ml, Bhattacharya, Sowbhagya & Indudhara Swamy, "Some physical properties of
                               paddy and rice and their interrelations", J. Sci. Food Agric. 23(2):171-186, 1972
                               (rounder grains pack denser; paddy 0.563-0.642)                             -- method 1
  RHO_2      0.769 t/m3        bulk density of milled rice of a Kashmir cultivar, 769.01 kg/m3 (published grain-
                               property study, as quoted in search results; NOT read in full here)          -- method 2
                               The claims are also checked over the whole range 0.75-0.85 t/m3 (check()).
  POP        8,300,678,396 (UN World Population Prospects 2024, mid-2026) | 8,092,034,511 (US Census Bureau clock, 1 Jan 2026)
  PYRAMID    Great Pyramid of Giza, original size: base 230.33 m, height 146.6 m (method 1, metres, Britannica) |
             756 ft base, 481 ft height (method 2, feet x 0.3048, Britannica/Smithsonian): V = base^2 x height / 3
  LIBERTY    92.99 m           Statue of Liberty, ground to torch: 305 ft 1 in (US National Park Service)
  EIFFEL     330 m             Eiffel Tower with antennas (SETE, Eiffel Tower operator, since 2022)
  BURJ       828 m             Burj Khalifa (Council on Tall Buildings and Urban Habitat)
  PITCH      105 m x 68 m      football pitch (FIFA Football Stadiums guidelines / IFAB Law 1 recommended size)
Results (method 1 | method 2):
  per day 1.474 | 1.529 million t; per person 178 | 189 g a day; volume a day 1.81 | 1.99 million m3;
  cube side 122 | 126 m; depth on a pitch 254 | 278 m; share of the Great Pyramid 0.70 | 0.77; a Great Pyramid every
  34.2 | 31.3 hours; one year 663 | 726 million m3, a cube 872 | 899 m; 256 | 280 Great Pyramids a year.
"""
import math

CONS_USDA, CONS_FAO = 538.2e6, 558.6e6
RHO_1, RHO_2 = 0.812, 0.769
RHO_LO, RHO_HI = 0.75, 0.85
POP_UN, POP_CENSUS = 8_300_678_396, 8_092_034_511
PYR_BASE_M, PYR_H_M = 230.33, 146.6
PYR_BASE_FT, PYR_H_FT = 756, 481
LIBERTY, EIFFEL, BURJ = 92.99, 330.0, 828.0
PITCH_L, PITCH_W = 105.0, 68.0
DAYS = 365.25


def pyr_m(): return PYR_BASE_M ** 2 * PYR_H_M / 3
def pyr_ft(): return (PYR_BASE_FT * 0.3048) ** 2 * (PYR_H_FT * 0.3048) / 3


def calc(cons, rho, pop, pyr):
    day_t = cons / DAYS
    v_day = day_t / rho
    v_year = cons / rho
    return {"year_t": cons, "day_t": day_t, "per_person_g": day_t * 1e6 / pop, "v_day": v_day,
            "cube_day": v_day ** (1 / 3), "pitch_m": v_day / (PITCH_L * PITCH_W), "pyr_share": v_day / pyr,
            "pyr_hours": 24 * pyr / v_day, "v_year": v_year, "cube_year": v_year ** (1 / 3), "pyr_year": v_year / pyr,
            "pyr": pyr, "rho": rho}


def method1(): return calc(CONS_USDA, RHO_1, POP_UN, pyr_m())
def method2(): return calc(CONS_FAO, RHO_2, POP_CENSUS, pyr_ft())


def pyr_fill_height(share):
    """Height (fraction of the pyramid's height) up to which a pyramid filled from the bottom holds `share` of its volume."""
    return 1 - (1 - share) ** (1 / 3)


def check():
    a, b = method1(), method2()
    assert abs(a["pyr"] / b["pyr"] - 1) < 0.01, (a["pyr"], b["pyr"])
    for k in ("day_t", "per_person_g", "v_day", "cube_day", "pitch_m", "pyr_share", "pyr_hours", "cube_year", "pyr_year"):
        assert abs(a[k] / b[k] - 1) < 0.11, (k, a[k], b[k])
    # the claims in the narration, over both consumption figures and the whole density range 0.75-0.85
    for cons in (CONS_USDA, CONS_FAO):
        for rho in (RHO_LO, RHO_1, RHO_2, RHO_HI):
            r = calc(cons, rho, POP_UN, pyr_m())
            assert 1.45e6 < r["day_t"] < 1.55e6                     # "one and a half million tonnes a day"
            assert 115 < r["cube_day"] < 130 and r["cube_day"] > LIBERTY   # "about 120 m, taller than the Statue of Liberty"
            assert 235 < r["pitch_m"] < 290 and r["pitch_m"] < EIFFEL      # "about 250 m deep", below the Eiffel Tower top
            assert 0.65 < r["pyr_share"] < 0.80                     # "nearly three quarters of the Great Pyramid"
            assert 30 < r["pyr_hours"] < 37                         # "a Great Pyramid every 34 hours" (31-37 h)
            assert r["cube_year"] > BURJ                            # "a year: a cube taller than the Burj Khalifa"
    return a, b


if __name__ == "__main__":
    a, b = check()
    for k in a: print(f"{k:14s} {a[k]:>18,.3f} {b[k]:>18,.3f}")
    print("fill height for share", round(pyr_fill_height(a["pyr_share"]), 3))
