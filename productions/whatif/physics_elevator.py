"""What If 33: "What if you took an elevator to the Moon?" Every number computed two ways.
Values:
  D        384,400 km          the Moon's mean distance, centre to centre (NASA Moon fact sheet: semimajor axis 0.3844e6 km)
  R_E      6,371.0 km          Earth's volumetric mean radius (NASA Earth fact sheet)
  R_M      1,737.4 km          the Moon's volumetric mean radius (NASA Moon fact sheet)
  GM_E     398,600.4 km3/s2    Earth (NASA Earth fact sheet; IERS 3.986004418e14 m3/s2)
  GM_M     4,902.8 km3/s2      Moon (NASA Moon fact sheet)
  M_E/M_M  5.9722e24 / 0.07346e24 kg (NASA fact sheets) -- method 2 for the equal-pull point (masses instead of GM)
  G_MOON   1.62 m/s2           the Moon's surface gravity (NASA Moon fact sheet)
  V        1,260 m/min         the world's fastest elevator, Guangzhou CTF Finance Centre: 1,260 m/min = 75.6 km/h = 21 m/s
                               (Hitachi press releases 2 Jun 2017 and 27 Sep 2019; GUINNESS WORLD RECORDS "fastest lift");
                               it rides 440 m to the 95th floor in about 42 s (Hitachi)
  EVEREST  8,848.86 m          Nepal and China joint survey, 2020
  SPACE    100 km              the Karman line (FAI)
  ISS      ~400 km             NASA: the station orbits at an average altitude of about 250 miles (400 km)
  GPS      20,200 km           GPS.gov: GPS satellites fly in medium Earth orbit at an altitude of approximately 20,200 km
  GEO      35,786 km           geostationary altitude (NOAA / ESA)
  SONG     3 min               a pop song (assumption)
  APOLLO11 launch 16 Jul 1969 13:32 UTC, landing 20 Jul 1969 20:17:40 UTC (NASA Apollo 11 mission timeline)
Assumptions: a cable that holds; the lift rides at its record speed all the way, never stopping (start and stop ignored);
Earth and Moon held still (no spin, no orbit); the ride runs from the ground to the Moon's surface along the line
between their centres; weight = what a bathroom scale in the cabin reads = Earth's pull minus the Moon's.
"""
import math

D, R_E, R_M = 384_400.0, 6_371.0, 1_737.4
GM_E, GM_M, M_E, M_M, G_MOON = 398_600.4, 4_902.8, 5.9722e24, 0.07346e24, 1.62
V_MMIN = 1260.0
V_KMH, V_MS = V_MMIN * 60 / 1000, V_MMIN / 60                 # 75.6 km/h, 21 m/s
EVEREST, SPACE, ISS, GPS, GEO, SONG_MIN, KG = 8.84886, 100.0, 400.0, 20_200.0, 35_786.0, 3.0, 70.0
RIDE = D - R_E - R_M                                           # ground to the Moon's surface, km


def t_h(km): return km / V_KMH                                 # method 1: km / (km/h)
def t_s(km): return km * 1000 / V_MS                           # method 2: metres / (m/s)


def g_net(r):
    """Pull on you at r km from Earth's centre (towards the Earth positive), m/s2: Earth's pull minus the Moon's."""
    return (GM_E / r ** 2 - GM_M / (D - r) ** 2) * 1000


def weight(h_km, kg=KG):
    """Bathroom-scale reading at altitude h. Method 1: Earth's and Moon's pull from GM. """
    return kg * g_net(R_E + h_km) / g_net(R_E)


def weight_b(h_km, kg=KG):
    """Method 2: the inverse-square ratio (R/(R+h))^2 for the Earth alone (the Moon's pull is < 0.1% below GEO)."""
    return kg * (R_E / (R_E + h_km)) ** 2


def balance_a():
    """Method 1, closed form from the masses: r/(D-r) = sqrt(M_E/M_M)."""
    k = math.sqrt(M_E / M_M); return D * k / (k + 1)


def balance_b():
    """Method 2, bisection on g_net(r) = 0 with the GM values."""
    lo, hi = R_E + 1, D - R_M - 1
    for _ in range(200):
        mid = (lo + hi) / 2
        lo, hi = (mid, hi) if g_net(mid) > 0 else (lo, mid)
    return (lo + hi) / 2


def dhm(hours):
    d = int(hours // 24); h = int(hours % 24); m = int(round(hours * 60 % 60))
    return f"{d} d {h} h {m} min" if d else f"{h} h {m} min"


if __name__ == "__main__":
    print(f"speed: 1,260 m/min = {V_KMH:.1f} km/h = {V_MS:.1f} m/s; Hitachi 440 m in ~42 s (at full speed {440 / V_MS:.0f} s + start/stop)")
    print(f"ride: Moon {D:,.0f} km centre to centre; ground to Moon's surface {RIDE:,.1f} km ({RIDE / D:.1%}); "
          f"x{D / (2 * math.pi * 6378.137):.2f} round the equator")
    for name, km in (("Everest", EVEREST), ("space 100 km", SPACE), ("ISS 400 km", ISS), ("GPS 20,200 km", GPS),
                     ("geostationary", GEO), ("ride (to the surface)", RIDE), ("full 384,400 km", D)):
        h, s = t_h(km), t_s(km)
        print(f"  {name:22s} {km:>11,.2f} km: {h:>10,.3f} h = {dhm(h):>16s} = {h / 24:8.2f} d | {s:>13,.0f} s = {s / 86400:8.2f} d")
    for name, km in (("ground", 0), ("Everest", EVEREST), ("ISS", ISS), ("GPS", GPS), ("GEO", GEO)):
        print(f"  weight of {KG:.0f} kg at {name:8s}: {weight(km):6.2f} kg (Earth+Moon) | {weight_b(km):6.2f} kg (Earth, (R/r)^2)"
              f" = {weight(km) / KG:.1%}")
    ba, bb = balance_a(), balance_b()
    alt = bb - R_E
    print(f"pulls cancel at {ba:,.0f} km from Earth's centre (masses) | {bb:,.0f} km (GM, bisection); altitude {alt:,.0f} km"
          f" = {alt / RIDE:.1%} of the ride, {D - bb:,.0f} km from the Moon's centre; reached after {t_h(alt) / 24:.1f} d | {t_s(alt) / 86400:.1f} d")
    gm_surf = GM_M / R_M ** 2 * 1000
    print(f"on arrival (Moon's surface): pull {-g_net(D - R_M):.3f} m/s2 towards the Moon (Earth's share {GM_E / (D - R_M) ** 2 * 1000:.5f});"
          f" GM/r2 {gm_surf:.3f} | NASA 1.62; 70 kg reads {KG * -g_net(D - R_M) / 9.80665:.1f} kg | {KG * G_MOON / 9.80665:.1f} kg"
          f" (scale calibrated to NIST g0 9.80665)")
    print(f"  last stretch 'down' to the Moon: {RIDE - alt:,.0f} km, {t_h(RIDE - alt) / 24:.1f} days")
    # robustness: in the frame that turns with the Moon (once a month) the balance point is L1 (centrifugal term added)
    w2 = (GM_E + GM_M) / D ** 3; xc = D * GM_M / (GM_E + GM_M); lo, hi = R_E + 1, D - R_M - 1
    for _ in range(200):
        mid = (lo + hi) / 2; f = GM_E / mid ** 2 - GM_M / (D - mid) ** 2 - w2 * (mid - xc); lo, hi = (mid, hi) if f > 0 else (lo, mid)
    print(f"  turning with the Moon: L1 at {lo:,.0f} km from Earth's centre, {(lo - R_E) / RIDE:.1%} of the ride, day {t_h(lo - R_E) / 24:.0f}")
    mins = t_h(RIDE) * 60
    print(f"songs of {SONG_MIN:.0f} min: {mins / SONG_MIN:,.0f} | {t_s(RIDE) / (SONG_MIN * 60):,.0f}; months {t_h(RIDE) / 24 / 30.44:.1f}")
    from datetime import datetime
    ap = (datetime(1969, 7, 20, 20, 17, 40) - datetime(1969, 7, 16, 13, 32)).total_seconds()   # NASA Apollo 11 timeline, UTC
    print(f"Apollo 11, launch to landing: {ap / 86400:.2f} d = {ap / 3600:.1f} h; the lift takes {t_h(RIDE) * 3600 / ap:.0f}x as long;"
          f" light {D * 1000 / 299_792_458:.2f} s")
