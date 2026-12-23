"""What If 53: "Every planet fits between Earth and the Moon." Checked honestly, every number two ways.
Values (NASA NSSDCA planetary fact sheets, version of 11 Jan 2024):
  body      volumetric mean radius   equatorial / polar radius (km)
  Mercury   2,439.7 km               2,440.5 / 2,438.3
  Venus     6,051.8 km               6,051.8 / 6,051.8
  Earth     6,371.0 km               6,378.137 / 6,356.752 (WGS 84)
  Moon      1,737.4 km               1,738.1 / 1,736.0
  Mars      3,389.5 km               3,396.2 / 3,376.2
  Jupiter   69,911 km                71,492 / 66,854 (1 bar level)
  Saturn    58,232 km                60,268 / 54,364 (1 bar level)
  Uranus    25,362 km                25,559 / 24,973 (1 bar level)
  Neptune   24,622 km                24,764 / 24,341 (1 bar level)
  Pluto     1,188 km                 1,188 / 1,188
  Moon's orbit (NASA Moon fact sheet): semimajor axis 384,400 km (centre to centre), mean perigee 363,300 km,
  mean apogee 405,500 km, eccentricity 0.0549.
Method 1: mean diameter = 2 x the volumetric mean radius from the fact sheets; perigee/apogee as listed.
Method 2: mean radius rebuilt from the equatorial and polar radii as the radius of the sphere with the same volume,
  (a^2 c)^(1/3); perigee/apogee from a(1 - e) and a(1 + e).
Side note (not the headline): the planetary fact sheet's "Diameter" row is the EQUATORIAL diameter; with those
  the seven planets add up to 387,941 km, which does not even fit the 384,400 km centre-to-centre gap.
Assumptions: planets side by side in a straight line, touching; mean diameters (gas giants at the 1 bar level).
"""
PLANETS = {  # name: (mean radius, equatorial, polar)
    "Mercury": (2_439.7, 2_440.5, 2_438.3), "Venus": (6_051.8, 6_051.8, 6_051.8), "Mars": (3_389.5, 3_396.2, 3_376.2),
    "Jupiter": (69_911.0, 71_492.0, 66_854.0), "Saturn": (58_232.0, 60_268.0, 54_364.0),
    "Uranus": (25_362.0, 25_559.0, 24_973.0), "Neptune": (24_622.0, 24_764.0, 24_341.0),
}
EARTH, MOON, PLUTO = (6_371.0, 6_378.137, 6_356.752), (1_737.4, 1_738.1, 1_736.0), (1_188.0, 1_188.0, 1_188.0)
A, PERI, APO, ECC = 384_400.0, 363_300.0, 405_500.0, 0.0549
EQ_DIAM = {"Mercury": 4_879, "Venus": 12_104, "Mars": 6_792, "Jupiter": 142_984, "Saturn": 120_536, "Uranus": 51_118,
           "Neptune": 49_528}   # planetary fact sheet "Diameter" row (equatorial)


def r(b, m=1): return b[0] if m == 1 else (b[1] ** 2 * b[2]) ** (1 / 3)
def diam(name, m=1): return 2 * r(PLANETS[name], m)
def total(m=1): return sum(diam(n, m) for n in PLANETS)
def peri(m=1): return PERI if m == 1 else A * (1 - ECC)
def apo(m=1): return APO if m == 1 else A * (1 + ECC)
def surf(dist, m=1): return dist - r(EARTH, m) - r(MOON, m)


def numbers(m=1):
    t = total(m)
    return dict(
        mercury=diam("Mercury", m), venus=diam("Venus", m), mars=diam("Mars", m), jupiter=diam("Jupiter", m),
        saturn=diam("Saturn", m), uranus=diam("Uranus", m), neptune=diam("Neptune", m), pluto=2 * r(PLUTO, m),
        small=diam("Mercury", m) + diam("Venus", m) + diam("Mars", m), total=t,
        left_centre=A - t, surf_mean=surf(A, m), short_mean=t - surf(A, m),
        surf_peri=surf(peri(m), m), short_peri=t - surf(peri(m), m),
        surf_apo=surf(apo(m), m), left_apo=surf(apo(m), m) - t,
        earths=A / (2 * r(EARTH, m)), eq_total=sum(EQ_DIAM.values()),
    )


N = numbers(1)


def check():
    a, b = numbers(1), numbers(2)
    for k in a:
        tol = 0.002 * max(abs(a[k]), 1) if k not in ("left_centre", "short_mean", "left_apo", "short_peri") else 250
        assert abs(a[k] - b[k]) <= tol, (k, a[k], b[k])
    assert a["left_centre"] > a["pluto"] and a["short_mean"] > 0 and a["short_peri"] > 0 and a["left_apo"] > 0
    assert a["eq_total"] > A
    return a, b


if __name__ == "__main__":
    a, b = check()
    for k in a: print(f"{k:12s} {a[k]:12,.1f} {b[k]:12,.1f}")
