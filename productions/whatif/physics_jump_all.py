"""What If 13: every person on Earth jumps at the same time. Every number two ways.
Values:
- People: 8.3 billion, the UN World Population Prospects 2024 medium variant for 2026 (8.16 billion on 1 July 2024,
  growing about 0.85 % a year; WPP 2024 Summary of Results).
- Mass: 62 kg each, the global adult average (Walpole et al. 2012, "The weight of nations", BMC Public Health 12:439:
  287 million tonnes over 4.63 billion adults = 62.0 kg). Children weigh less, so this is the generous end.
- Jump: 40 cm of rise of the centre of mass (a typical untrained standing vertical jump), g = 9.80665 m/s2 (standard).
- Earth: 5.9722e24 kg (NASA Earth fact sheet).
- Hydrogen atom: diameter 2 x Bohr radius = 1.0584e-10 m (CODATA 2018, a0 = 5.29177e-11 m). Proton: charge radius
  0.8409 fm (CODATA 2018), so 1.68e-15 m across.
- Fingernails grow 3.47 mm a month (Yaemsiri et al. 2010, J Eur Acad Dermatol Venereol 24:420).
- Earthquakes: radiated energy log10 E(J) = 1.5 M + 4.8 (Gutenberg-Richter, as used by USGS); second way: seismic moment
  M0 = 10^(1.5 Mw + 9.1) N m (Hanks & Kanamori 1979) and E = M0 / 20,000 (Kanamori 1977). TNT: 4.184e9 J per tonne.
- Space: Luxembourg 2,586 km2 (STATEC).
- Airport: Atlanta (ATL), the world's busiest, 106,302,208 passengers in 2025 (ACI World, July 2026).
Honest framing: spread over the globe, "up" points every which way, so the pushes mostly cancel (not exactly: most
people live in the northern hemisphere). So everyone stands in one place. The landing energy goes mostly into legs,
shoes and soil, not into seismic waves: equal energy, not a real quake."""
import math

N = 8.3e9
MASS = 62.0
H_JUMP = 0.40
G = 9.80665
M_EARTH = 5.9722e24
H_ATOM = 2 * 5.29177e-11
PROTON = 2 * 0.8409e-15
NAIL = 3.47e-3 / (365.25 / 12 * 86400)     # m/s
LUX_KM2 = 2586.0
ATL_PAX = 106_302_208
TNT_T = 4.184e9

def people_mass(): return N * MASS                       # kg
def takeoff(): return math.sqrt(2 * G * H_JUMP)           # m/s
def airtime(): return 2 * takeoff() / G                   # s
def earth_speed(): return people_mass() * takeoff() / M_EARTH
def earth_shift(): return people_mass() * H_JUMP / (M_EARTH + people_mass())   # centre of mass stays put
def energy(): return people_mass() * G * H_JUMP           # J, landing = take-off kinetic energy
def magnitude(e=None): return (math.log10(e or energy()) - 4.8) / 1.5
def lux_density(): return N / (LUX_KM2 * 1e6)            # people per m2
def airport_years(): return N / ATL_PAX

if __name__ == "__main__":
    M = people_mass()
    # 1. mass: product, and a second way from Walpole's totals (287 Mt / 4.63 bn adults) scaled to 8.3 bn
    print(f"people: {M / 1e9:.1f} million tonnes | Walpole per-adult {287e9 / 4.63e9:.1f} kg -> {287e9 / 4.63e9 * N / 1e9:.1f} Mt;"
          f" Earth / people = {M_EARTH / M:.3g}")
    # 2. take-off speed: sqrt(2gh), and a second way by stepping a ball up until it stops
    v = takeoff(); dt = 1e-6; y, u = 0.0, v
    while u > 0: u -= G * dt; y += u * dt
    print(f"take-off: {v:.3f} m/s = {v * 3.6:.1f} km/h | stepped rise {y:.4f} m; airtime {airtime():.3f} s | from h: {2 * math.sqrt(2 * H_JUMP / G):.3f} s")
    # 3. Earth's speed: momentum p / M_E, and a second way from the fixed centre of mass: Earth's position is
    #    -M/(M+M_E) times the people's height above the ground, differentiated numerically at take-off
    hgt = lambda t: v * t - G * t * t / 2; d = 1e-7
    v2 = M / (M + M_EARTH) * (hgt(d) - hgt(0)) / d
    print(f"earth speed: {earth_speed():.3e} m/s | centre of mass {v2:.3e} m/s;"
          f" fingernail {NAIL:.3e} m/s, {NAIL / earth_speed():,.0f}x faster")
    # 4. Earth's shift: fixed centre of mass, and a second way by integrating Earth's speed over the climb
    t_up = v / G; n = 100000; s = 0.0
    for i in range(n):
        tt = (i + 0.5) * t_up / n; s += M * (v - G * tt) / M_EARTH * t_up / n
    print(f"earth shift: {earth_shift():.4e} m | integrated {s:.4e} m; = 1/{H_ATOM / earth_shift():,.0f} of a hydrogen atom,"
          f" {earth_shift() / PROTON:.1f} protons across")
    # 5. energy: mgh and 1/2 m v^2; magnitude two ways; TNT
    e1, e2 = energy(), 0.5 * M * v * v
    mw = magnitude(e1); m0 = e1 * 2e4; mw2 = (math.log10(m0) - 9.1) / 1.5
    print(f"energy: {e1:.3e} J | {e2:.3e} J; magnitude (GR) {mw:.2f} | via moment {mw2:.2f}; TNT {e1 / TNT_T:,.0f} t")
    print(f"  per person: {MASS * G * H_JUMP:.0f} J")
    # 6. space: density in Luxembourg; second way: area each, and a square side at 4 per m2
    print(f"Luxembourg: {lux_density():.2f} people/m2 | {LUX_KM2 * 1e6 / N:.2f} m2 each; at 4/m2 a square {math.sqrt(N / 4) / 1000:.1f} km wide")
    # 7. the way home: per year, and per day at 2025 pace
    per_day = ATL_PAX / 365
    print(f"airport: {airport_years():.1f} years | {N / per_day:,.0f} days = {N / per_day / 365.25:.1f} y at {per_day:,.0f} a day;"
          f" the jump took {airtime():.2f} s")
