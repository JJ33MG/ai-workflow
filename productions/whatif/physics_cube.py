"""What If 31: every human on Earth packed into one cube. Every number two ways.
People: about 8.2 billion (UN DESA, World Population Prospects 2024, Summary of Results: "8.2 billion in 2024";
medium variant mid-2025 8.23 billion).
Body: average adult body mass 62.0 kg (Walpole et al. 2012, "The weight of nations: an estimation of adult human biomass",
BMC Public Health 12:439, Table 3: world adult population 4,630 million, biomass 287,017 million kg, average 62.0 kg).
Every person is counted as an average adult (children make the real cube a bit smaller; see the note). Density: the body
is taken as dense as water, 1,000 kg/m^3 (we just about float; measured whole-body density is about 0.98-1.07 kg/L, which
moves the cube's side by less than 2.5%). Packed with no gaps.
Carry-on bag: IATA recommended cabin baggage size 56 x 45 x 25 cm (63 L). Olympic pool: 50 m x 25 m x 2 m (World Aquatics
minimum depth) = 2,500 m^3. Empire State Building: 1,250 ft (381 m) to the roof, 1,454 ft (443 m) to the tip (Empire State
Building official site). Burj Khalifa: 828 m (Emaar / CTBUH). Central Park: 843 acres, 2.5 miles long, 0.5 mile wide
(NYC Parks / Central Park Conservancy). Grand Canyon: volume 5.45 trillion cubic yards = 4.17 trillion m^3, about a mile
deep (NPS, Grand Canyon National Park "Park Statistics")."""
import math

PEOPLE = 8.2e9                 # UN WPP 2024
PEOPLE_2025 = 8.23e9           # UN WPP 2024, medium variant, mid-2025
MASS = 62.0                    # kg, Walpole et al. 2012
ADULTS_M, BIOMASS_MKG = 4630.0, 287017.0   # the same table: millions of adults, millions of kg
RHO = 1000.0                   # kg/m^3 (as dense as water)
CARRY = (0.56, 0.45, 0.25)     # IATA cabin bag, m
POOL_M3 = 50 * 25 * 2
ESB_ROOF, ESB_TIP = 381.0, 443.0
FT = 0.3048
BURJ = 828.0
PARK_L, PARK_W = 2.5 * 1609.344, 0.5 * 1609.344
PARK_ACRES, ACRE_M2 = 843, 4046.8564224
CANYON_M3 = 4.17e12
CANYON_YD3, YD3_M3 = 5.45e12, 0.9144 ** 3
CANYON_DEEP = 1609.344         # "about a mile deep"

def vol(n=1): return n * MASS / RHO                   # m^3
def side(n=1): return vol(n) ** (1 / 3)
def side2(n=1):
    """Method 2: no cube root. Bisection on s^3 = total mass / density, the mass added up from the biomass table."""
    target = n * (BIOMASS_MKG / ADULTS_M) / RHO
    lo, hi = 0.0, 1e5
    for _ in range(200):
        mid = (lo + hi) / 2
        lo, hi = (mid, hi) if mid ** 3 < target else (lo, mid)
    return lo
def pools(n): return vol(n) / POOL_M3
def canyon_cubes(): return CANYON_M3 / vol(PEOPLE)
def park_fit(): return PARK_L / side(PEOPLE)

if __name__ == "__main__":
    # 1. you: mass / density | the biomass table's average; cube side | bisection; vs the carry-on bag
    cb = CARRY[0] * CARRY[1] * CARRY[2]
    print(f"you: {vol() * 1000:.1f} L, side {side() * 100:.1f} cm | {BIOMASS_MKG / ADULTS_M:.2f} kg -> {side2() * 100:.1f} cm;"
          f" carry-on {cb * 1000:.1f} L ({vol() / cb:.0%} of it)")
    # 2. a million: side | side(you) x 100 (a million = 100^3); in Olympic pools | m^3 / 2,500
    print(f"1 million: {vol(1e6):,.0f} m^3, side {side(1e6):.2f} m | {side() * 100:.2f} m | {side2(1e6):.2f} m;"
          f" {pools(1e6):.1f} pools | {1e6 * 0.062 / 2500:.1f}")
    # 3. a billion: side | side(million) x 10 (1000x the people = 10x the side); vs the Empire State Building
    print(f"1 billion: {vol(1e9):.3e} m^3, side {side(1e9):.1f} m | {side(1e6) * 10:.1f} m | {side2(1e9):.1f} m;"
          f" Empire State roof {ESB_ROOF} m ({1250 * FT:.1f}), tip {ESB_TIP} m ({1454 * FT:.1f})")
    # 4. everyone: volume and side | total mass in tonnes / density; | bisection; vs Burj Khalifa; 2025 count
    m_t = PEOPLE * MASS / 1000
    print(f"everyone {PEOPLE:.2e}: {vol(PEOPLE):.4e} m^3 = {vol(PEOPLE) / 1e9:.3f} km^3 | {m_t:.3e} t = {m_t / 1e9 * 1000 / RHO:.3f} km^3;"
          f" side {side(PEOPLE):.1f} m | {side2(PEOPLE):.1f} m | {side(1e9) * (PEOPLE / 1e9) ** (1 / 3):.1f} m;"
          f" Burj {BURJ} m ({side(PEOPLE) / BURJ:.1%}); with 8.23 billion {side(PEOPLE_2025):.1f} m;"
          f" density 0.98..1.07: {side(PEOPLE) * (1000 / 980) ** (1 / 3):.0f}..{side(PEOPLE) * (1000 / 1070) ** (1 / 3):.0f} m")
    # 5. Central Park: width vs side; cubes along its length | its area / the cube's footprint
    area = PARK_ACRES * ACRE_M2
    print(f"park {PARK_L:,.0f} x {PARK_W:,.0f} m: cube {side(PEOPLE):.0f} m wide ({side(PEOPLE) / PARK_W:.1%} of the width);"
          f" {park_fit():.2f} along | area {area / 1e6:.2f} km^2 / {side(PEOPLE) ** 2 / 1e6:.3f} = {area / side(PEOPLE) ** 2:.2f}")
    # 6. Grand Canyon: m^3 / cube | cubic yards x 0.7646; share filled
    print(f"canyon: {canyon_cubes():,.0f} cubes | {CANYON_YD3 * YD3_M3 / vol(PEOPLE):,.0f}; one cube fills {1 / canyon_cubes():.4%};"
          f" cube {side(PEOPLE):.0f} m vs a mile deep {CANYON_DEEP:,.0f} m")
