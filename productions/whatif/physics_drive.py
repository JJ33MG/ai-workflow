"""What If 25: "What if you could drive your car straight up: how long until you reach space?" Every number computed two ways.
Values:
  KARMAN   100 km            the Karman line, boundary of space used by the FAI (Federation Aeronautique Internationale,
                             "The 100 km Boundary for Astronautics", ICARE)
  US_LINE  50 statute miles  = 80.47 km: astronaut wings of the US Air Force, NASA (since 2005) and the FAA (McDowell,
                             "The edge of space: Revisiting the Karman Line", Acta Astronautica 151 (2018) 668-677)
  MILE     1.609344 km       international mile (exact)
  EVEREST  8.84886 km        Mount Everest, joint China-Nepal announcement 8 Dec 2020
  CRUISE   11 km             airliner cruise, about 36,000 ft: the tropopause of the U.S. Standard Atmosphere 1976 (11 km =
                             36,089 ft); typical airliner cruise 31,000-38,000 ft = 9.4-11.6 km
  ISS      400-420 km        International Space Station, "approximately 250 miles" (NASA) = 402 km, "roughly 250 miles
                             (400 km)" (NASA Science); 420 km as the upper end of its usual altitude
  V_ISS_N  17,500 mph        "about 17,500 mph (28,000 kilometers per hour)", once around Earth every 90 minutes (NASA, Spot
                             the Station FAQ)
  CAR      120 km/h          motorway speed (assumption; e.g. the limit on Czech, French and Italian motorways is 130,
                             Belgium/Netherlands 120-130)
  WALK     5 km/h            walking pace, about 1.4 m/s (comfortable gait speed of adults ~1.3-1.4 m/s, Bohannon 1997,
                             Age Ageing 26:15)
  BIKE     20 km/h           steady bike pace (assumption)
  COMMUTE  25 min            average one-way commute in the EU, 2019 (Eurostat, LFS ad hoc module 2019)
  GM       3.986004418e14 m3/s2  Earth's gravitational parameter (IERS / WGS84);  R_E 6,371.0 km mean radius (IUGG)
  G0       9.80665 m/s2      standard gravity
  ISS_T    92.9 min          ISS orbital period (about 15.5 orbits a day; NASA "every 90 minutes")
  Cities   straight-line (great-circle) distances from city-centre coordinates: Prague (Old Town Square 50.0875 N 14.4214 E),
           Dresden (Frauenkirche 51.0519 N 13.7416 E), London (Charing Cross 51.5073 N 0.1276 W), Birmingham (Victoria Square
           52.4797 N 1.9027 W), New York (City Hall 40.7128 N 74.0060 W), Philadelphia (City Hall 39.9526 N 75.1652 W);
           method 1 haversine on the mean sphere (6,371.0088 km), method 2 Vincenty on the WGS84 ellipsoid
"""
import math

KARMAN, MILE, US_MILES = 100.0, 1.609344, 50.0
US_LINE = US_MILES * MILE
EVEREST, CRUISE, ISS_LO, ISS_HI = 8.84886, 11.0, 400.0, 420.0
CAR, WALK, BIKE, COMMUTE = 120.0, 5.0, 20.0, 25.0
GM, R_E, G0, ISS_T = 3.986004418e14, 6371.0e3, 9.80665, 92.9
V_ISS_MPH = 17500.0
CITIES = {"Prague": (50.0875, 14.4214), "Dresden": (51.0519, 13.7416), "London": (51.5073, -0.1276),
          "Birmingham": (52.4797, -1.9027), "New York": (40.7128, -74.0060), "Philadelphia": (39.9526, -75.1652)}
PAIRS = [("Prague", "Dresden"), ("London", "Birmingham"), ("New York", "Philadelphia")]


def hours(km, kmh=CAR): return km / kmh
def minutes(km, kmh=CAR): return km / kmh * 60
def secs_ms(km, kmh=CAR): return km * 1000 / (kmh / 3.6)          # method 2: metres over metres per second
def v_orbit(h_km): return math.sqrt(GM / (R_E + h_km * 1e3))        # circular orbit speed, m/s
def v_orbit_g(h_km):                                                 # method 2: v^2 / r = g(r), g = g0 (R/r)^2
    r = R_E + h_km * 1e3; return math.sqrt(G0 * (R_E / r) ** 2 * r)
def v_period(h_km, t_min=ISS_T): return 2 * math.pi * (R_E + h_km * 1e3) / (t_min * 60)


def haversine(a, b, R=6371.0088):
    (la1, lo1), (la2, lo2) = [(math.radians(x), math.radians(y)) for x, y in (a, b)]
    h = math.sin((la2 - la1) / 2) ** 2 + math.cos(la1) * math.cos(la2) * math.sin((lo2 - lo1) / 2) ** 2
    return 2 * R * math.asin(math.sqrt(h))


def vincenty(p1, p2):
    a, f = 6378137.0, 1 / 298.257223563; b = a * (1 - f)
    L = math.radians(p2[1] - p1[1]); U1 = math.atan((1 - f) * math.tan(math.radians(p1[0]))); U2 = math.atan((1 - f) * math.tan(math.radians(p2[0])))
    sU1, cU1, sU2, cU2 = math.sin(U1), math.cos(U1), math.sin(U2), math.cos(U2); lam = L
    for _ in range(200):
        sl, cl = math.sin(lam), math.cos(lam)
        ss = math.hypot(cU2 * sl, cU1 * sU2 - sU1 * cU2 * cl); cs = sU1 * sU2 + cU1 * cU2 * cl; sig = math.atan2(ss, cs)
        sa = cU1 * cU2 * sl / ss; c2a = 1 - sa * sa; c2m = cs - 2 * sU1 * sU2 / c2a if c2a else 0
        C = f / 16 * c2a * (4 + f * (4 - 3 * c2a)); prev = lam
        lam = L + (1 - C) * f * sa * (sig + C * ss * (c2m + C * cs * (-1 + 2 * c2m * c2m)))
        if abs(lam - prev) < 1e-12: break
    u2 = c2a * (a * a - b * b) / (b * b); A = 1 + u2 / 16384 * (4096 + u2 * (-768 + u2 * (320 - 175 * u2))); B = u2 / 1024 * (256 + u2 * (-128 + u2 * (74 - 47 * u2)))
    ds = B * ss * (c2m + B / 4 * (cs * (-1 + 2 * c2m * c2m) - B / 6 * c2m * (-3 + 4 * ss * ss) * (-3 + 4 * c2m * c2m)))
    return b * A * (sig - ds) / 1000


def dist(x, y): return haversine(CITIES[x], CITIES[y])


def mmss(m): return f"{int(m)} min {round((m % 1) * 60):02d} s"


if __name__ == "__main__":
    print(f"US line {US_MILES:.0f} mi = {US_LINE:.2f} km | {US_MILES * 5280 * 0.3048 / 1000:.2f} km (ft x 0.3048)")
    # 1. motorway times: km / km/h x 60 | metres / (km/h / 3.6) seconds
    for name, km in (("Everest", EVEREST), ("cruise", CRUISE), ("80 km", 80.0), ("US 50 mi", US_LINE), ("Karman", KARMAN),
                     ("ISS 400", ISS_LO), ("ISS 402 (250 mi)", 250 * MILE), ("ISS 420", ISS_HI)):
        m = minutes(km); s = secs_ms(km)
        print(f"  120 km/h to {name:16s} {km:8.3f} km: {m:7.2f} min = {mmss(m)} = {m / 60:.2f} h | {s:8.1f} s = {s / 60:7.2f} min")
    # 2. other speeds: km / km/h | metres / m/s
    for name, v in (("walk", WALK), ("bike", BIKE), ("car", CAR)):
        print(f"  {name:4s} {v:5.0f} km/h: 100 km {hours(KARMAN, v):6.2f} h | {secs_ms(KARMAN, v) / 3600:6.2f} h;"
              f" 80 km {hours(80, v):5.2f} h; ISS 400-420 km {hours(ISS_LO, v):.1f}-{hours(ISS_HI, v):.1f} h")
    print(f"  walk: {hours(KARMAN, WALK) / 24:.2f} days non-stop; {WALK / 3.6:.2f} m/s")
    # 3. commutes: 50 min / 25 min | 100 km at 120 km/h vs 2 x 25 min of driving at 120 km/h (= 50 km each)
    print(f"commutes {minutes(KARMAN) / COMMUTE:.2f} | {KARMAN / (CAR * COMMUTE / 60):.2f}; there and back = {2 * COMMUTE:.0f} min")
    # 4. straight-line city distances: haversine | Vincenty WGS84; ratio to 100 km and 80 km
    for x, y in PAIRS:
        h1, h2 = dist(x, y), vincenty(CITIES[x], CITIES[y])
        print(f"  {x}-{y}: {h1:6.1f} km | {h2:6.1f} km; x{h1 / KARMAN:.2f} the Karman line, x{h1 / US_LINE:.2f} the 80 km line;"
              f" at 120 km/h {minutes(h1):.0f} min")
    # 5. orbit speed at 400-420 km: sqrt(GM / r) | g(r) r with g0 (R/r)^2 | 2 pi r / period; NASA 17,500 mph
    for h in (ISS_LO, ISS_HI):
        v1, v2, v3 = v_orbit(h), v_orbit_g(h), v_period(h)
        print(f"  orbit at {h:.0f} km: {v1 / 1000:.3f} km/s = {v1 * 3.6:,.0f} km/h | {v2 / 1000:.3f} km/s | period {ISS_T} min: {v3 / 1000:.3f} km/s;"
              f" period from GM {2 * math.pi * math.sqrt((R_E + h * 1e3) ** 3 / GM) / 60:.1f} min")
    vn = V_ISS_MPH * MILE
    print(f"NASA 17,500 mph = {vn:,.0f} km/h = {vn / 3.6 / 1000:.2f} km/s; 28,000 km/h = {28000 / 3.6 / 1000:.2f} km/s;"
          f" x car {28000 / CAR:.0f} | {v_orbit(ISS_HI) * 3.6 / CAR:.0f} (physics) | {vn / CAR:.0f} (17,500 mph)")
    print(f"  at 7.7 km/s: 100 km in {KARMAN * 1000 / 7700:.0f} s; once around ({2 * math.pi * 6371 + 2 * math.pi * 410:,.0f} km at 410 km)"
          f" in {2 * math.pi * (R_E + 410e3) / 7660 / 60:.0f} min; Prague-Dresden in {dist('Prague', 'Dresden') * 1000 / 7700:.0f} s")
    # 6. drive up, stop: you fall back (thought experiment, no air): free fall from 100 km, constant g vs g falling with height
    t1 = math.sqrt(2 * KARMAN * 1e3 / G0); v1 = math.sqrt(2 * G0 * KARMAN * 1e3)
    r1 = R_E + KARMAN * 1e3; v2 = math.sqrt(2 * GM * (1 / R_E - 1 / r1))
    print(f"fall from 100 km (no air): {t1:.0f} s, {v1 * 3.6:,.0f} km/h | energy with GM: {v2 * 3.6:,.0f} km/h;"
          f" g at 100 km {G0 * (R_E / r1) ** 2:.2f} m/s2 = {(R_E / r1) ** 2 * 100:.0f}% | at 400 km {(R_E / (R_E + 4e5)) ** 2 * 100:.0f}%")
