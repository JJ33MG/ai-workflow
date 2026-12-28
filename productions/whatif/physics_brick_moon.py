"""What If 68: a tower of toy bricks to the Moon. Every number two ways; check() fails when they disagree.
Sources: brick height 9.6 mm (LUGNET brick dimensions FAQ: 48/5 mm); 2x2 brick 1.152 g and an average maximum load of 4,240 N
(Open University engineering department for BBC News, 4 Dec 2012: "375,000 bricks", "432 kg", a tower of about 3.5 km); Eiffel
Tower 330 m (toureiffel.paris); edge of space 100 km (Karman line, FAI); Moon 384,400 km on average (NASA Moon fact sheet), its month
27.3217 days; world population 8.2 billion in 2024 (UN World Population Prospects 2024)."""
import math
BRICK_M = 0.0096; BRICK_KG = 0.001152; MAX_N = 4240.0; G = 9.80665
PERSON_M = 1.75; EIFFEL_M = 330.0; SPACE_M = 100_000.0; MOON_KM = 384_400.0
PEOPLE = 8.2e9; YEAR_D = 365.2425
N_PERSON = PERSON_M / BRICK_M
N_EIFFEL = EIFFEL_M / BRICK_M
N_CRUSH = MAX_N / G / BRICK_KG            # bricks one brick can carry
CRUSH_KM = N_CRUSH * BRICK_M / 1000
LOAD_KG = MAX_N / G
N_SPACE = SPACE_M / BRICK_M
N_MOON = MOON_KM * 1000 / BRICK_M
YEARS = N_MOON / (86400 * YEAR_D)         # one brick a second, day and night
EACH = N_MOON / PEOPLE
FIVE_KM = 5 * PEOPLE * BRICK_M / 1000

def close(a, b, tol=0.01): assert abs(a / b - 1) < tol, (a, b)
def check():
    per_m = 1000 / 9.6                                       # 104.17 bricks in a metre
    close(N_PERSON, 1.75 * per_m); close(N_EIFFEL, 330 * per_m); close(N_SPACE, 100_000 * per_m)
    close(N_CRUSH, 375_000)                                  # the BBC / Open University figure
    close(LOAD_KG, 432); close(CRUSH_KM, 3.5, 0.04)          # the BBC rounds to 3.5 km
    GM = 398_600.4418 + 4902.8; T = 27.3217 * 86400          # the Moon's distance from its month (Kepler)
    a = (GM * T * T / (4 * math.pi ** 2)) ** (1 / 3)
    close(a, MOON_KM); close(a * 1e6 / 9.6, N_MOON)
    close(YEARS, (N_MOON / 3600 / 24) / YEAR_D)
    day_km = 86400 * 9.6 / 1e6                               # the tower grows 829 m a day
    close(YEARS, MOON_KM / day_km / YEAR_D)
    assert 4.8 < EACH < 5 and FIVE_KM > MOON_KM and FIVE_KM > a   # five bricks each are enough
    close(EACH, a / (PEOPLE * 9.6e-6))
if __name__ == "__main__":
    check()
    for k in ("N_PERSON", "N_EIFFEL", "N_CRUSH", "CRUSH_KM", "LOAD_KG", "N_SPACE", "N_MOON", "YEARS", "EACH", "FIVE_KM"): print(k, f"{globals()[k]:,.2f}")
