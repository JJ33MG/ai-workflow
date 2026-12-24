"""What If 57: every cell in your body in one line. Every number two ways.

Inputs:
- cells in the body: 3.72e13 (Bianconi, Piovesan, Facchin et al. 2013, "An estimation of the number of cells in the human
  body", Ann Hum Biol 40(6):463, organ by organ). Newer count: 3.0e13 for the 70 kg "reference man" (Sender, Fuchs & Milo
  2016, "Revised estimates for the number of human and bacteria cells in the body", PLoS Biol 14:e1002533). Bacteria are
  not counted (they are not your cells).
- red blood cells: 2.5e13, 84% of the human cells (Sender et al. 2016, from blood volume x red cell count); in Bianconi's
  count they are 70% (Sender et al. 2016, quoting [1]) = 2.6e13. Check: 5 L of blood (Guyton & Hall, Textbook of Medical
  Physiology, ch. 14) x 5.2 million per mm3 (men; women 4.7 million; Guyton & Hall ch. 33) = 2.6e13.
- sizes: a typical cell taken as 10 um across (the round size the question uses; most human tissue cells are 10-20 um,
  red blood cells smaller). Red blood cell 7.5 um (common textbook value; Diez-Silva et al. 2010, MRS Bull 35:382, 7.5-8.7
  um) | 7.8 um (Guyton & Hall ch. 33).
- red cell life span about 120 days (Guyton & Hall ch. 33); production rate quoted as about 2.4 million per second
  (Wikipedia "Red blood cell", 2 million per second: Stanford Blood Center).
- Earth: equatorial circumference 40,075 km (NASA Earth fact sheet; | 2 pi x 6,378.137 km), mean diameter 12,742 km
  (2 x 6,371.0 km, NASA). Earth-Moon mean distance 384,400 km (NASA Moon fact sheet; | Kepler's third law with the
  sidereal month 27.321661 d and GM(Earth+Moon) 403,503 km3/s2).
- people: 8,300,678,396 on 1 July 2026 (UN World Population Prospects 2024, medium variant).

Method 1: counts x size, in km directly. Method 2: via cells per kilometre / per day (a different route to the same km).
"""
import math

CELLS, CELLS_SENDER = 3.72e13, 3.0e13
RBC, RBC_BIANCONI_SHARE = 2.5e13, 0.70
BLOOD_L, RBC_PER_MM3 = 5.0, 5.2e6
CELL_UM, RBC_UM, RBC_UM_GH = 10.0, 7.5, 7.8
LIFE_D, QUOTED_PER_S = 120, 2.4e6
EARTH_KM, EARTH_D_KM, MOON_KM = 40_075.0, 12_742.0, 384_400.0
PEOPLE = 8_300_678_396
YEAR_S = 365.25 * 86400


def line_km(n, um): return n * um * 1e-6 / 1000                       # method 1: metres -> km
def line_km2(n, um): return n / (1e3 / (um * 1e-6))                   # method 2: n / cells per km
def moon_kepler():
    T = 27.321661 * 86400; return (403_503.2 * T * T / (4 * math.pi ** 2)) ** (1 / 3)

L_ALL = line_km(CELLS, CELL_UM); L_SENDER = line_km(CELLS_SENDER, CELL_UM)
L_RBC = line_km(RBC, RBC_UM); L_RBC_GH = line_km(RBC, RBC_UM_GH)
N_EARTH = L_ALL / EARTH_KM; F_MOON = L_ALL / MOON_KM; SHORT = MOON_KM - L_ALL
COUNT_YEARS = CELLS / YEAR_S
PER_PERSON = CELLS / PEOPLE
RBC_PER_S = RBC / (LIFE_D * 86400)
GROW_MS = RBC_PER_S * RBC_UM * 1e-6; GROW_KMH = GROW_MS * 3.6
KM_PER_DAY = RBC / LIFE_D * RBC_UM * 1e-9
MOON_DAYS = MOON_KM / KM_PER_DAY; MOON_MONTHS = MOON_DAYS / (365.25 / 12)


def check():
    assert abs(line_km(CELLS, CELL_UM) - line_km2(CELLS, CELL_UM)) < 1e-6 * L_ALL
    assert abs(L_ALL - 372_000) < 1
    assert abs(2 * math.pi * 6378.137 - EARTH_KM) < 1 and abs(moon_kepler() - MOON_KM) / MOON_KM < 0.005
    assert abs(SHORT / EARTH_D_KM - 1) < 0.05                                      # short by about one Earth across
    assert abs(CELLS / (86400 * 365.2425) - COUNT_YEARS) / COUNT_YEARS < 0.001 and 1.1e6 < COUNT_YEARS < 1.2e6
    rbc2 = BLOOD_L * 1e6 * RBC_PER_MM3                                             # 5 L = 5e6 mm3
    assert abs(rbc2 - RBC) / RBC < 0.06 and abs(RBC_BIANCONI_SHARE * CELLS - RBC) / RBC < 0.06
    assert 0.45 < L_RBC / MOON_KM < 0.55 and 0.45 < L_RBC_GH / MOON_KM < 0.55 and 0.45 < line_km(RBC_BIANCONI_SHARE * CELLS, RBC_UM) / MOON_KM < 0.55
    assert abs(RBC_PER_S - QUOTED_PER_S) / QUOTED_PER_S < 0.02
    assert abs(KM_PER_DAY / 24 - GROW_KMH) < 1e-9                                  # per day route == per second route
    assert 7.5 < MOON_MONTHS < 8.5 and 7.5 < MOON_KM / (KM_PER_DAY * RBC_UM_GH / RBC_UM) / 30.44 < 8.5
    return True


if __name__ == "__main__":
    check()
    print(f"all cells: {CELLS:.3g} x {CELL_UM} um = {L_ALL:,.0f} km (| {line_km2(CELLS, CELL_UM):,.0f}); Sender 3.0e13: {L_SENDER:,.0f} km")
    print(f"  {N_EARTH:.2f} x Earth ({EARTH_KM:,.0f} | {2 * math.pi * 6378.137:,.0f}); Moon {F_MOON:.1%}; short {SHORT:,.0f} km"
          f" = {SHORT / EARTH_D_KM:.2f} Earth diameters; Moon {MOON_KM:,.0f} | Kepler {moon_kepler():,.0f}")
    print(f"count 1/s: {COUNT_YEARS:,.0f} years | {CELLS / (86400 * 365.2425):,.0f}; per person on Earth {PER_PERSON:,.0f}")
    print(f"RBC {RBC:.2g} (| 5 L x 5.2M/mm3 = {BLOOD_L * 1e6 * RBC_PER_MM3:.3g}; | 70% x 3.72e13 = {0.7 * CELLS:.3g});"
          f" share Sender {RBC / CELLS_SENDER:.0%}, of 3.72e13 {RBC / CELLS:.0%}")
    print(f"RBC line @7.5 {L_RBC:,.0f} km ({L_RBC / MOON_KM:.1%} Moon, {L_RBC / EARTH_KM:.2f} Earths) | @7.8 {L_RBC_GH:,.0f} ({L_RBC_GH / MOON_KM:.1%})")
    print(f"made per s {RBC_PER_S:,.0f} (quoted 2.4M); line grows {GROW_MS:.1f} m/s = {GROW_KMH:.0f} km/h (| {KM_PER_DAY:,.0f} km/day / 24 = {KM_PER_DAY / 24:.1f});"
          f" @7.8: {GROW_KMH * 7.8 / 7.5:.0f} km/h; Moon in {MOON_DAYS:.0f} d = {MOON_MONTHS:.2f} months (@7.8 {MOON_DAYS * 7.5 / 7.8:.0f} d);"
          f" a year {KM_PER_DAY * 365.25:,.0f} km")
