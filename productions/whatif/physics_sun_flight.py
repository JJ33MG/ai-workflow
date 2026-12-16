"""What If 29: "What if you flew a passenger jet to the Sun?" Every number computed two ways.
Values:
  AU       149,597,870.7 km   the astronomical unit, the mean Earth-Sun distance (IAU 2012 Resolution B2); NASA: "about
                              93 million miles (150 million kilometers)"
  JET      900 km/h           cruise of a long-haul passenger jet: Boeing 747-400 Mach 0.85 at 35,000 ft = 913 km/h
                              (Boeing 747-400 data), 787 Mach 0.85; rounded to 900 km/h (assumption)
  FUEL_L   216,840 L          usable fuel of a Boeing 747-400, 57,285 US gal (Boeing, 747-400 Airplane Characteristics for
                              Airport Planning D6-58326)
  RANGE    13,450 km          its range with 416 passengers, 7,260 nmi (Boeing 747-400 data)
  GAL_S    1 US gal / s       "a Boeing 747 uses approximately 1 gallon of fuel (about 4 liters) every second" (HowStuffWorks,
                              How much fuel does an international plane use for a trip?) -- method 2 for the fuel
  POOL     2,500 m3           an Olympic pool, 50 m x 25 m x 2 m minimum depth (World Aquatics FR 2.1-2.3)
  MEALS    3 a day            one meal every 8 hours (assumption)
  EARTH_C  40,075 km          Earth's equatorial circumference (NASA Earth fact sheet, radius 6,378.137 km)
  C        299,792.458 km/s   speed of light (SI, exact)
  V_EARTH  29.78 km/s         Earth's mean orbital speed (NASA Earth fact sheet); NASA: "about 67,000 miles per hour"
  YEAR     365.25 d           Julian year; sidereal year 365.256 d for the orbit
  GM_SUN   1.32712440018e20 m3/s2  heliocentric gravitational constant (IAU 2009/2015, TDB-compatible)
  R_SUN    695,700 km         nominal solar radius (IAU 2015 Resolution B3)
  GEN      25-30 years        a human generation (assumption; typical mean age of parents at birth)
  NASA     "It takes 55 times more energy to go to the Sun than it does to go to Mars" (NASA Goddard SVS 13017,
           Parker Solar Probe: It's Surprisingly Hard to Go to the Sun, 2018)
"""
import math

AU, JET, C = 149_597_870.7, 900.0, 299_792.458
FUEL_L, RANGE_KM, GAL_L, GAL_S = 216_840.0, 13_450.0, 3.785411784, 1.0
POOL_M3, MEALS_DAY, EARTH_C = 2500.0, 3, 40_075.0
V_EARTH, YEAR_D, SID_D, GM_SUN, R_SUN = 29.78, 365.25, 365.256363, 1.32712440018e20, 695_700.0


def hours(km=AU, v=JET): return km / v                       # method 1: km / km/h
def secs(km=AU, v=JET): return km * 1000 / (v / 3.6)        # method 2: metres / m/s
def years(): return hours() / 24 / YEAR_D
def days(): return hours() / 24
def meals(): return days() * MEALS_DAY
def meals_b(): return hours() / (24 / MEALS_DAY)             # method 2: one every 8 hours
def fuel_l(): return AU * FUEL_L / RANGE_KM                  # method 1: litres per km of a full tank over its range
def fuel_l_b(): return secs() * GAL_S * GAL_L                # method 2: 1 US gallon every second
def tanks(): return AU / RANGE_KM
def pools(x=None): return (x or fuel_l()) / 1000 / POOL_M3
def v_earth_kmh(): return V_EARTH * 3600                     # NASA value
def v_earth_b(): return 2 * math.pi * AU / (SID_D * 86400) * 3600   # method 2: one circle a year
def v_earth_c(): return math.sqrt(GM_SUN / (AU * 1e3)) * 3.6        # method 3: circular orbit speed


if __name__ == "__main__":
    h, s = hours(), secs()
    print(f"distance: {AU:,.1f} km = {AU / 1.609344:,.0f} miles; x{AU / EARTH_C:,.0f} around the Earth | {AU * 1000 / (2 * math.pi * 6378137):,.0f}")
    print(f"flight at {JET:.0f} km/h: {h:,.0f} h = {days():,.0f} days = {years():.2f} years | {s:,.0f} s = {s / 31_557_600:.2f} years;"
          f" at 913 km/h {AU / 913 / 24 / YEAR_D:.2f} y, at 850 {AU / 850 / 24 / YEAR_D:.2f} y")
    lt = AU / C
    print(f"light: {lt:.1f} s = {int(lt // 60)} min {lt % 60:.0f} s | {AU * 1000 / 299792458:.1f} s; jet / light {h * 3600 / lt:,.0f} x")
    print(f"generations: {years() / 25:.2f} of 25 y, {years() / 30:.2f} of 30 y; round trip {2 * years():.1f} y")
    print(f"meals: {meals():,.0f} | {meals_b():,.0f}; films of 2 h {h / 2:,.0f}")
    f1, f2 = fuel_l(), fuel_l_b()
    print(f"fuel: {FUEL_L / RANGE_KM:.2f} L/km x AU = {f1 / 1e9:.2f} billion L | 1 gal/s x {s:,.0f} s = {f2 / 1e9:.2f} billion L"
          f" ({f2 / f1 - 1:+.0%}); {FUEL_L / RANGE_KM * JET / 3600:.2f} L/s at 900 km/h")
    print(f"  tanks: {tanks():,.0f} | {f1 / FUEL_L:,.0f}; Olympic pools {pools():,.0f} | {pools(f2):,.0f}; mass at 0.8 kg/L {f1 * 0.8 / 1e9:.2f} Mt")
    ve = v_earth_kmh()
    print(f"Earth's speed: {ve:,.0f} km/h (NASA 29.78 km/s) | {v_earth_b():,.0f} (2 pi AU / year) | {v_earth_c():,.0f} (sqrt GM/r);"
          f" NASA 67,000 mph = {67000 * 1.609344:,.0f} km/h; x jet {ve / JET:.0f} | {v_earth_b() / JET:.0f}")
    # to fall to the Sun's surface you must lose almost all of it: speed at 1 AU of an orbit that just touches the Sun
    r1, r2 = AU * 1e3, R_SUN * 1e3
    va = math.sqrt(2 * GM_SUN * r2 / (r1 * (r1 + r2))) / 1000
    print(f"  orbit grazing the Sun: {va:.2f} km/s left at 1 AU -> must cancel {V_EARTH - va:.1f} km/s = {(V_EARTH - va) / V_EARTH:.0%} of it;"
          f" escape from 1 AU needs {math.sqrt(2 * GM_SUN / r1) / 1000 - V_EARTH:.1f} km/s extra")
    print(f"  crossing the Sun at 900 km/h: {2 * R_SUN / JET / 24:.0f} days")
