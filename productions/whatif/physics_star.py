"""What If 18: flying to the nearest star, Proxima Centauri. Every number two ways.
Values:
- Distance: 4.24 light-years (NASA "Proxima Centauri b" and ESO; ESO's parallax gives 4.2465 ly).
- Light-year: the distance light travels in a Julian year, c = 299,792.458 km/s (exact, SI) x 365.25 x 86,400 s
  (IAU) = 9,460,730,472,580.8 km.
- Earth: equator 40,075.017 km (WGS 84).
- Speeds: car 100 km/h, airliner 900 km/h (cruise), Voyager 1 about 17 km/s relative to the Sun (NASA JPL, Voyager
  mission status: about 61,000 km/h), Parker Solar Probe 191.2 km/s, the fastest object ever built (NASA, perihelion of
  24 Dec 2024: 692,000 km/h).
- Time comparisons: the dinosaurs died out 66.0 million years ago (International Chronostratigraphic Chart, K-Pg
  boundary), Homo sapiens about 300,000 years (Smithsonian Human Origins), the first writing about 3200 BC (Sumerian
  cuneiform), a generation 25 years.
- Scale model: the Sun 1,391,400 km across (NASA Sun fact sheet, 2 x 695,700 km), Earth 12,742 km (NASA), Proxima
  0.1542 solar radii (ESO), 1 au = 149,597,870.7 km (IAU 2012). The Sun as a 1 mm grain of sand on Dam Square,
  Amsterdam; Dam Square to Alkmaar (Waagplein) 30.3 km great circle.
- "Tonight" is mid-December 2026 (2026.95).
Honest framing: every trip nonstop, in a straight line, at a constant speed (Parker reaches its record only close to
the Sun, and nothing aims at Proxima: Voyager 1 is heading elsewhere). Proxima also moves, a little, during the trip;
ignored."""
import math

C = 299_792.458                      # km/s, exact
JY = 365.25 * 86400                  # s, Julian year
LY_KM = C * JY                       # km
D_LY = 4.24
EQUATOR = 40_075.017
CAR, PLANE = 100.0, 900.0            # km/h
VOYAGER, PARKER = 17.0, 191.2        # km/s
DINO, SAPIENS, WRITING_BC, GEN = 66.0e6, 300_000, 3200, 25
SUN_D, EARTH_D, PROX_R, AU = 1_391_400.0, 12_742.0, 0.1542, 149_597_870.7
GRAIN_MM = 1.0
NOW = 2026.95
DAM = (52.37310, 4.89322)
TOWNS = {"Haarlem": (52.3812, 4.6369), "Zandvoort": (52.3713, 4.5331), "Hilversum": (52.2259, 5.1813),
         "Alkmaar": (52.6324, 4.7534), "Utrecht": (52.0907, 5.1214), "Purmerend": (52.5050, 4.9597)}

def d_km(): return D_LY * LY_KM
def laps(): return d_km() / EQUATOR
def years_kmh(v): return d_km() / v / (JY / 3600)          # v in km/h
def years_kms(v): return d_km() / v / JY                    # v in km/s
def car(): return years_kmh(CAR)
def plane(): return years_kmh(PLANE)
def voyager(): return years_kms(VOYAGER)
def parker(): return years_kms(PARKER)
def generations(): return voyager() / GEN
def scale(): return GRAIN_MM / SUN_D                         # mm per km
def model_earth_cm(): return AU * scale() / 10
def model_proxima_km(): return d_km() * scale() / 1e6
def light_left(): return NOW - D_LY
def reply(): return NOW + 2 * D_LY

def haversine(a, b, R=6371.0088):
    p1, p2 = math.radians(a[0]), math.radians(b[0]); dl = math.radians(b[1] - a[1])
    h = math.sin((p2 - p1) / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(dl / 2) ** 2
    return 2 * R * math.asin(math.sqrt(h))

def flat(a, b):                      # equirectangular, a second way for short distances
    x = math.radians(b[1] - a[1]) * math.cos(math.radians((a[0] + b[0]) / 2)); y = math.radians(b[0] - a[0])
    return 6371.0088 * math.hypot(x, y)

if __name__ == "__main__":
    # 0. light-year: c x Julian year, and a second way from the parsec (IAU: 1 pc = 648000/pi au, 1 pc = 3.26156 ly)
    pc_km = 648000 / math.pi * AU
    print(f"light-year: {LY_KM:,.1f} km | from the parsec {pc_km / 3.261563777:,.0f} km")
    # 1. distance: product, and a second way in au (63,241 au per ly)
    au_per_ly = LY_KM / AU
    print(f"Proxima: {d_km():.4e} km | {D_LY * au_per_ly:,.0f} au x au = {D_LY * au_per_ly * AU:.4e} km;"
          f" laps of the equator {laps():.4g} | Moon trips {d_km() / 384_400:.3g}")
    # 2-5. travel times: distance / speed, and a second way as 4.24 years x (speed of light / speed)
    c_kmh = C * 3600
    for name, y1, y2 in (("car", car(), D_LY * c_kmh / CAR), ("plane", plane(), D_LY * c_kmh / PLANE),
                         ("Voyager", voyager(), D_LY * C / VOYAGER), ("Parker", parker(), D_LY * C / PARKER)):
        print(f"{name}: {y1:,.0f} years | {y2:,.0f} years")
    print(f"  car / dinosaurs {car() / DINO:.2f}; plane / Homo sapiens {plane() / SAPIENS:.1f}x;"
          f" Voyager {generations():,.0f} generations | stepped {sum(1 for _ in range(0, int(voyager()), GEN)):,};"
          f" Parker vs writing ({WRITING_BC + 2026} y): {parker() / (WRITING_BC + 2026):.2f}x, would have left in {NOW - parker():.0f} = {-(NOW - parker()):.0f} BC")
    # Voyager as a fraction of light speed, second check on its time
    print(f"  Voyager = {VOYAGER / C:.3e} c -> {D_LY / (VOYAGER / C):,.0f} y; km a year {VOYAGER * JY:.3e}")
    # 6. scale model: ratio, and a second way via the Sun's angular size (Sun 0.5332 deg seen from 1 au ->
    #    a 1 mm grain seen at the same angle sits at 1 mm / tan(angle) = Earth's model distance)
    ang = 2 * math.atan(SUN_D / 2 / AU)
    print(f"model: Earth {model_earth_cm():.2f} cm away | {GRAIN_MM / (2 * math.tan(ang / 2)) / 10:.2f} cm;"
          f" Earth {EARTH_D * scale() * 1000:.1f} micrometres; Proxima {model_proxima_km():.2f} km |"
          f" {D_LY * au_per_ly * model_earth_cm() / 1e5:.2f} km; Proxima grain {PROX_R * GRAIN_MM:.3f} mm (radius ratio = diameter ratio)")
    for t, ll in TOWNS.items(): print(f"  Dam -> {t}: {haversine(DAM, ll):.1f} km | flat {flat(DAM, ll):.1f} km")
    # 7. light: 4.24 years; left in, and a reply; second way: distance / c in seconds
    print(f"light: {d_km() / C / JY:.3f} y = {D_LY:.2f} y = 4 y {0.24 * 12:.1f} months; left Proxima {light_left():.2f} "
          f"(Sep 2022); hello now -> reply {reply():.2f} | {NOW + 2 * d_km() / C / JY:.2f}")
