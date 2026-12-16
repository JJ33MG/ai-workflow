"""What If 28: drinking the whole ocean. Every number two ways.
Ocean: NOAA National Ocean Service, "How much water is in the ocean?" (oceanservice.noaa.gov/facts/oceanwater.html):
NOAA's National Geophysical Data Center estimates 1,335,000,000 km^3 (321,003,271 cubic miles) in the ocean. USGS Water
Science School, "How much water is there on Earth?" (Gleick 1996): oceans, seas and bays 1,338,000,000 km^3, 96.5% of all
water; all of Earth's water 1,386,000,000 km^3, a sphere about 1,385 km across.
Drinking: 2 litres a day (the everyday rule of thumb; EFSA 2010 sets total water intake at 2.0 L/day for women and 2.5 L for
men, food included). Olympic pool 50 m x 25 m x 2 m (World Aquatics minimum depth) = 2,500 m^3 = 2.5 million litres.
People: about 8.2 billion (UN World Population Prospects 2024: 8.2 billion in 2025). Age of the universe 13.8 billion
years (Planck 2018: 13.787 Gyr). First dinosaurs: about 230 million years ago, Late Triassic (Natural History Museum,
London; Britannica). Ocean surface 361 million km^2 (NOAA; Charette & Smith 2010, Oceanography 23(2): 361.9e6 km^2).
Rivers to the ocean: about 40,000 km^3 a year (Trenberth et al. 2007, J. Hydrometeorology 8: 758, global water cycle:
runoff 40 x 10^3 km^3/yr). Human hair about 0.07 mm thick.
Salt: NOAA Ocean Service, "Can humans drink seawater?": the kidneys can only make urine that is less salty than seawater,
so to get rid of the salt you must pee more water than you drank. Seawater about 3.5% salt (35 g/kg, NOAA)."""
import math

OCEAN_KM3 = 1.335e9            # NOAA / NGDC
OCEAN_MI3 = 321_003_271        # NOAA, the same estimate in cubic miles
OCEAN_KM3_USGS = 1.338e9       # USGS
ALL_WATER_KM3, ALL_WATER_D_KM = 1.386e9, 1385.0   # USGS sphere of all water
KM_PER_MI = 1.609344
L_DAY = 2.0
YEAR_D = 365.25
LIFE_Y = 80
POOL_M3 = 50 * 25 * 2          # 2,500 m^3
PEOPLE = 8.2e9
UNIVERSE_Y = 13.8e9
DINO_MY = 230
OCEAN_AREA_KM2 = 361e6
RIVERS_KM3_Y = 40_000.0
HAIR_MM = 0.07
EARTH_D_KM, MOON_D_KM = 12_742.0, 3_474.8

def ocean_l(): return OCEAN_KM3 * 1e12                 # 1 km^3 = 1e9 m^3 = 1e12 L
def year_l(): return L_DAY * YEAR_D
def life_l(): return year_l() * LIFE_Y
def pool_l(): return POOL_M3 * 1000
def pool_years(): return pool_l() / year_l()
def ocean_pools(): return ocean_l() / pool_l()
def ball_d_km(): return (6 * OCEAN_KM3 / math.pi) ** (1 / 3)
def alone_years(): return ocean_l() / year_l()
def universes(): return alone_years() / UNIVERSE_Y
def all_day_l(): return PEOPLE * L_DAY
def all_day_pools(): return all_day_l() / pool_l()
def all_years(): return ocean_l() / (all_day_l() * YEAR_D)
def all_year_km3(): return all_day_l() * YEAR_D / 1e12
def drop_mm_year(): return all_year_km3() / OCEAN_AREA_KM2 * 1e6   # km -> mm
def river_ratio(): return RIVERS_KM3_Y / all_year_km3()
def river_minutes(): return all_year_km3() / RIVERS_KM3_Y * YEAR_D * 24 * 60

if __name__ == "__main__":
    # 1. the ocean in litres: km^3 x 1e12 | cubic miles x 1.609344^3; USGS range
    print(f"ocean: {ocean_l():.4e} L | {OCEAN_MI3 * KM_PER_MI ** 3:.4e} km^3 -> {OCEAN_MI3 * KM_PER_MI ** 3 * 1e12:.4e} L;"
          f" USGS {OCEAN_KM3_USGS * 1e12:.4e} L ({OCEAN_KM3_USGS / OCEAN_KM3 - 1:+.2%})")
    # 2. one person: a year, a lifetime | per day x days
    print(f"you: {year_l():.1f} L a year, {life_l():,.0f} L in {LIFE_Y} y | {L_DAY} x {LIFE_Y * YEAR_D:,.0f} days = {L_DAY * LIFE_Y * YEAR_D:,.0f} L")
    # 3. one Olympic pool: L / (L a year) | days / 365.25
    print(f"pool {pool_l():,.0f} L: {pool_years():,.0f} years | {pool_l() / L_DAY:,.0f} days = {pool_l() / L_DAY / YEAR_D:,.0f} y;"
          f" a lifetime is {life_l() / pool_l():.1%} of a pool (1/{pool_l() / life_l():.0f})")
    # 4. the ocean in pools | km^3 / 2.5e-6 km^3; as a ball: d = (6V/pi)^(1/3) | scaled from USGS 1,385 km for all water
    print(f"ocean = {ocean_pools():.3e} pools | {OCEAN_KM3 / (POOL_M3 / 1e9):.3e};"
          f" ball {ball_d_km():,.0f} km | {ALL_WATER_D_KM * (OCEAN_KM3 / ALL_WATER_KM3) ** (1 / 3):,.0f} km;"
          f" Earth {EARTH_D_KM:,.0f} km ({EARTH_D_KM / ball_d_km():.1f} x), Moon {MOON_D_KM:,.0f} km ({MOON_D_KM / ball_d_km():.1f} x)")
    # 5. alone: L / (L a year) | pools x years per pool; in universe ages
    print(f"alone: {alone_years():.3e} years | {ocean_pools() * pool_years():.3e}; = {universes():,.0f} x the age of the universe"
          f" | {OCEAN_KM3 * 1e12 / L_DAY / YEAR_D / UNIVERSE_Y:,.0f}")
    # 6. everyone: people x 2 L; time: L / (L a day) | alone-time / people
    print(f"everyone: {all_day_l():.3e} L a day = {all_day_pools():,.0f} pools a day; {all_years() / 1e6:.1f} million years"
          f" | {alone_years() / PEOPLE / 1e6:.1f} million; first dinosaurs about {DINO_MY} million years ago")
    # 7. how far the ocean drops: km^3 a year / area | (L a day / m^2 of ocean) x days
    per_day_mm = all_day_l() / 1000 / (OCEAN_AREA_KM2 * 1e6) * 1000
    print(f"drop: {all_year_km3():.2f} km^3 a year -> {drop_mm_year():.4f} mm a year | {per_day_mm * YEAR_D:.4f} mm;"
          f" a hair ({HAIR_MM} mm) every {HAIR_MM / drop_mm_year():.1f} years")
    # 8. rivers put it back: ratio | minutes of river flow for one year of everyone's drinking
    print(f"rivers: {river_ratio():,.0f} x faster | a year of drinking back in {river_minutes():.0f} min"
          f" ({RIVERS_KM3_Y / YEAR_D / 24 / 60:.1f} km^3 a minute; {all_year_km3() / (RIVERS_KM3_Y / YEAR_D / 24 / 60):.0f} min)")
