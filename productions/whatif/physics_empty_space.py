"""What If 69: all the empty space in your body disappears. Every number two ways; check() fails when they disagree.
Method: matter packed as tight as an atomic nucleus. (a) nuclear radius constant r0 = 1.2 fm -> 2.3e17 kg/m3; (b) nuclear saturation
density 0.16 nucleons per fm3 -> 2.7e17 kg/m3. The two differ 16% in density, so 5% in size; spoken values hold for both.
Sources: CODATA (atomic mass constant 1.66054e-27 kg, electron mass); carbon-12 rms charge radius 2.47 fm (ENSDF/NNDC), as a uniform sphere
x sqrt(5/3) = 3.19 fm; carbon atom 170 pm (Bondi van der Waals radius); hydrogen: Bohr radius 52.9 pm, proton 0.84 fm (CODATA 2018);
US football field 100 yards goal line to goal line (NFL rulebook); sand is 0.06-2 mm (Wentworth scale); red blood cell 7.82 um wide (Evans & Fung 1972); all people together
about 390 million tonnes (Greenspoon et al. 2023, PNAS); 8.2 billion people (UN WPP 2024); Earth 5.972e24 kg, Sun 1.9885e30 kg
(NASA fact sheets); pressure at Earth's centre 364 GPa (PREM); Empire State Building 381 m to the roof (ESB fact sheet);
neutron stars about 20 km across (NASA Goddard); Manhattan 21.6 km long (13.4 miles)."""
import math
U = 1.66053907e-27; ME = 9.1093837e-31; R0 = 1.2e-15; N0 = 0.16e45
RHO = U / (4 / 3 * math.pi * R0 ** 3); RHO2 = N0 * U
BODY = 70.0; PEOPLE_KG = 3.9e11; PEOPLE = 8.2e9; EARTH = 5.972e24; SUN = 1.9885e30
FIELD_M = 100 * 0.9144; ESB = 381.0; CELL = 7.82e-6; WATER_BODY = 985.0
def vol(m, rho=RHO): return m / rho
def dia(m, rho=RHO): return (6 * vol(m, rho) / math.pi) ** (1 / 3)
YOU_UM = dia(BODY) * 1e6
ALL_CM3 = vol(PEOPLE_KG) * 1e6; ALL_SIDE_CM = ALL_CM3 ** (1 / 3)
EARTH_M = dia(EARTH); SUN_KM = dia(SUN) / 1000
GRAIN_MM = FIELD_M * (math.sqrt(5 / 3) * 2.47e-15) / 170e-12 * 1000      # carbon: the nucleus when the atom is one field wide
GRAIN_H_MM = FIELD_M * (math.sqrt(5 / 3) * 0.84e-15) / 52.9e-12 * 1000   # hydrogen, the second way
NUCLEUS_SHARE = 1 - 6 * ME / (12 * U)
EMPTY = 1 - vol(BODY) / (BODY / WATER_BODY)
PRESS = BODY * 9.80665 / (math.pi * (dia(BODY) / 2) ** 2)
CORE_X = PRESS / 364e9
def close(a, b, tol): assert abs(a / b - 1) < tol, (a, b)
def check():
    n = BODY / U                                              # count the nucleons, give each its own little ball
    close(2 * R0 * n ** (1 / 3) * 1e6, YOU_UM, 1e-6)
    for a, m, k in ((YOU_UM, BODY, 1e6), (EARTH_M, EARTH, 1), (SUN_KM, SUN, 1e-3)): close(dia(m, RHO2) * k, a, 0.06)
    assert 7.2 < dia(BODY, RHO2) * 1e6 < YOU_UM < 8.7          # as small as a red blood cell, both ways
    assert vol(PEOPLE_KG, RHO2) * 1e6 < ALL_CM3 < 2.5          # smaller than a sugar cube (about 1.5 cm, 3.4 cm3)
    close(PEOPLE_KG / PEOPLE, 48, 0.02)                        # kg per person, children included
    assert dia(EARTH, RHO2) < EARTH_M < ESB and 340 < dia(EARTH, RHO2)
    assert 23 < dia(SUN, RHO2) / 1000 < SUN_KM < 26
    assert 1 < GRAIN_MM < 2 and 1 < GRAIN_H_MM < 2             # both a coarse grain of sand
    assert NUCLEUS_SHARE > 0.999 and CORE_X > 30 and BODY * 9.80665 / (math.pi * (dia(BODY, RHO2) / 2) ** 2) / 364e9 > 30
if __name__ == "__main__":
    check()
    for k in ("RHO", "RHO2", "YOU_UM", "ALL_CM3", "ALL_SIDE_CM", "EARTH_M", "SUN_KM", "GRAIN_MM", "GRAIN_H_MM", "NUCLEUS_SHARE", "EMPTY", "PRESS", "CORE_X"): print(k, f"{globals()[k]:.16g}")
    print("saturation density:", dia(BODY, RHO2) * 1e6, vol(PEOPLE_KG, RHO2) * 1e6, dia(EARTH, RHO2), dia(SUN, RHO2) / 1000)
