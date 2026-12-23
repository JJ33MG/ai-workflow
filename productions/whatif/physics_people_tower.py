"""What If 51: "What if every person on Earth stood on each other's heads?" Every number two ways.
Stacking: each person stands with their feet on the top of the head below, so each one adds a full standing height
(stature, feet to crown). Nobody is squashed, nobody falls, and everyone counts at adult height (children would make the
tower shorter; the note says so).
Values:
  POP_UN     8,300,678,396      world population on 1 July 2026, UN World Population Prospects 2024, medium variant
                                (as shown by the Worldometers clock, which uses WPP 2024)                   -- method 1
  POP_CENSUS 8,092,034,511      world population on 1 January 2026, US Census Bureau World Population Clock
                                (Census press release, 30 Dec 2025)                                          -- method 2
  MEN, WOMEN 171.3 cm, 159.5 cm global mean adult height of people born in 1996, NCD Risk Factor Collaboration,
                                "A century of trends in adult human height", eLife 2016;5:e13410 (Our World in Data,
                                "Average adult height by year of birth: World"). Method 1 uses their mean 165.4 cm per
                                person; method 2 stacks men and women alternately and counts pair by pair.
  EVEREST    8,848.86 m         summit height, joint China-Nepal survey announced 8 Dec 2020
  ISS        ~400 km            typical altitude of the International Space Station (NASA: about 250 miles = 402 km;
                                it flies 370-460 km). Used 400 km.
  GEO        35,786 km          geostationary altitude above the equator (42,164 km orbit radius - 6,378 km, ESA/NASA)
  MOON       384,400 km         mean Earth-Moon distance (NASA Moon fact sheet)
  AU         149,597,870.7 km   astronomical unit, the mean Earth-Sun distance (IAU 2012 Resolution B2)
Results (method 1 | method 2):
  per person 1.654 m | 1.654 m; Everest 5,350 | 5,350 people; ISS 241,800 | 241,800; GEO 21.6 | 21.6 million;
  Moon 232 | 232 million people (2.8% | 2.9% of humanity); whole tower 13.73 | 13.38 million km (the two population
  sources differ by 2.5%); 35.7 | 34.8 times the Moon's distance; 9.2% | 8.9% of the way to the Sun.
"""
import math

POP_UN, POP_CENSUS = 8_300_678_396, 8_092_034_511
MEN_CM, WOMEN_CM = 171.3, 159.5
EVEREST_M, ISS_KM, GEO_KM, MOON_KM, AU_KM = 8_848.86, 400.0, 35_786.0, 384_400.0, 149_597_870.7

H1 = (MEN_CM + WOMEN_CM) / 2 / 100                     # m per person, method 1


def people_div(height_m):
    """Method 1: people needed = height / mean stature (rounded up)."""
    return math.ceil(height_m / H1)


def people_pairs(height_m):
    """Method 2: stack a man, then a woman, pair by pair in centimetres, and count who first reaches the height."""
    pair_cm = MEN_CM + WOMEN_CM
    target_cm = height_m * 100
    pairs = int(target_cm // pair_cm)
    left = target_cm - pairs * pair_cm
    n = 2 * pairs
    if left > 0: n += 1 if left <= MEN_CM else 2
    return n


def method1():
    tower_km = POP_UN * H1 / 1000
    return {"per_person_m": H1, "everest": people_div(EVEREST_M), "iss": people_div(ISS_KM * 1000),
            "geo": people_div(GEO_KM * 1000), "moon": people_div(MOON_KM * 1000), "tower_km": tower_km,
            "moons": tower_km / MOON_KM, "sun_pct": 100 * tower_km / AU_KM,
            "moon_share_pct": 100 * people_div(MOON_KM * 1000) / POP_UN, "pop": POP_UN}


def method2():
    pairs, odd = divmod(POP_CENSUS, 2)
    tower_km = (pairs * (MEN_CM + WOMEN_CM) + odd * MEN_CM) / 100_000
    return {"per_person_m": (MEN_CM + WOMEN_CM) / 200, "everest": people_pairs(EVEREST_M),
            "iss": people_pairs(ISS_KM * 1000), "geo": people_pairs(GEO_KM * 1000), "moon": people_pairs(MOON_KM * 1000),
            "tower_km": tower_km, "moons": tower_km / MOON_KM, "sun_pct": 100 * tower_km / AU_KM,
            "moon_share_pct": 100 * people_pairs(MOON_KM * 1000) / POP_CENSUS, "pop": POP_CENSUS}


def check():
    a, b = method1(), method2()
    for k in ("per_person_m", "everest", "iss", "geo", "moon"):
        assert abs(a[k] / b[k] - 1) < 1e-3, (k, a[k], b[k])
    for k in ("tower_km", "moons", "sun_pct", "moon_share_pct"):        # two population sources, 2.5% apart
        assert abs(a[k] / b[k] - 1) < 0.03, (k, a[k], b[k])
    assert a["sun_pct"] < 10 and b["sun_pct"] < 10                      # "not even a tenth of the way to the Sun"
    return a, b


if __name__ == "__main__":
    a, b = check()
    for k in a: print(f"{k:16s} {a[k]:>18,.4f} {b[k]:>18,.4f}")
