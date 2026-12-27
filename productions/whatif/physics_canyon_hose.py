"""What If 67: "What if you filled the Grand Canyon with a garden hose?" Every number two ways.
Values (sources):
  CANYON_M3   4.17e12 m^3       volume of the Grand Canyon: "5.45 trillion cubic yards (4.17 trillion cubic meters)" (US
                                National Park Service, Grand Canyon National Park, Park Statistics; the figure is in the
                                2007 and 2008 editions, also used in What If 31)
  RIVER       278 mi, 300 ft    river miles in the park and the Colorado's average width there (NPS, Park Statistics)
  HOSE_GPM    11 US gal/min     "a 100-foot, 5/8-inch hose will deliver 11 gallons of water a minute" at a household
                                pressure of about 40 psi (Iowa State University Extension, 28 Jun 1996, Hose care)
  range       9-17 US gal/min   longer hose or lower pressure | short hose at high pressure: sensitivity only
  US gallon   3.785411784 L     exact (NIST); 231 cubic inches; 1 yard = 0.9144 m exactly
  POOL        2,500 m^3         Olympic pool, 50 m x 25 m x 2 m (World Aquatics facilities rules; 2 m is the shallowest)
  PEOPLE      8.2 billion       UN DESA, World Population Prospects 2024
  LIFE        73 years          global life expectancy at birth, 73.3 years in 2024 (same UN report)
  T_REX       66 million years  the end of the dinosaurs, T. rex included: 66.0 million years ago (Natural History Museum,
                                London)
  EVAP        1.896 m a year    average evaporation at Lake Mead, just below the canyon, 2010-2019 (USGS Open-File Report
                                2021-1022): for the "in reality" line only
Method 1 (metric): litres a minute -> m^3 a year -> volume / flow.
Method 2 (US units, through pools): cubic inches a minute -> cubic yards a day -> days per pool x number of pools; the canyon
          in cubic yards.
Both: about 42 days for a pool, 1.7 billion pools, 4 cm on the river bed after a 73-year life, a third full after 66 million
years, about 190 million years to fill, 8.5 days if each of 8.2 billion people holds one hose.
Assumptions: the canyon starts empty and closed like a bathtub, the river is off, no leaks, no evaporation, no rain, the hose
never stops. In reality one hose keeps only a pond of about 1.2 hectares alive under Lake Mead's evaporation.
"""
GAL_L, YEAR_D = 3.785411784, 365.25
CANYON_M3, CANYON_YD3 = 4.17e12, 5.45e12
HOSE_GPM, GPM_LOW, GPM_HIGH = 11.0, 9.0, 17.0
POOL_M3, PEOPLE, LIFE, T_REX, EVAP = 2500.0, 8.2e9, 73.0, 66e6, 1.896
RIVER_M, RIVER_W = 278 * 1609.344, 300 * 0.3048

# method 1: metric
LPM = HOSE_GPM * GAL_L
M3_S = LPM / 60000
M3_Y = M3_S * 86400 * YEAR_D
YEARS = CANYON_M3 / M3_Y
LIVES = YEARS / LIFE
DAYS_ALL = CANYON_M3 / (M3_S * PEOPLE) / 86400
POOL_DAYS = POOL_M3 / (M3_S * 86400)
POOLS = CANYON_M3 / POOL_M3
LIFE_CM = LIFE * M3_Y / (RIVER_M * RIVER_W) * 100
REX_SHARE = T_REX * M3_Y / CANYON_M3
POND_HA = M3_Y / EVAP / 1e4

# method 2: cubic inches and cubic yards, through pools
YD3_D = HOSE_GPM * 231 / 46656 * 1440               # cubic yards a day
POOL_YD3 = POOL_M3 / 0.9144 ** 3
POOL_DAYS2 = POOL_YD3 / YD3_D
POOLS2 = CANYON_YD3 / POOL_YD3
YEARS2 = POOLS2 * POOL_DAYS2 / YEAR_D
LIVES2 = CANYON_YD3 / (LIFE * YEAR_D * YD3_D)
DAYS_ALL2 = POOLS2 / PEOPLE * POOL_DAYS2            # each person fills 0.2 of a pool
LIFE_CM2 = LIFE * YEAR_D * YD3_D * 27 / (278 * 5280 * 300) * 30.48
REX_SHARE2 = (T_REX * YEAR_D / POOL_DAYS2) / POOLS2
POND_HA2 = YD3_D * 27 * YEAR_D / (EVAP / 0.3048) / 43560 * 0.40468564224   # acres -> hectares

def years_at(gpm): return YEARS * HOSE_GPM / gpm
def days_all_at(gpm): return DAYS_ALL * HOSE_GPM / gpm
def close(a, b, tol=0.005): return abs(a - b) / max(abs(a), abs(b)) <= tol

def check():
    for a, b in ((YEARS, YEARS2), (DAYS_ALL, DAYS_ALL2), (POOL_DAYS, POOL_DAYS2), (POOLS, POOLS2), (LIFE_CM, LIFE_CM2),
                 (REX_SHARE, REX_SHARE2), (POND_HA, POND_HA2), (LIVES, LIVES2)): assert close(a, b), (a, b)
    assert round(YEARS / 1e7) == round(YEARS2 / 1e7) == 19
    assert round(DAYS_ALL, 1) == round(DAYS_ALL2, 1) == 8.5
    assert round(LIVES / 1e6, 1) == round(LIVES2 / 1e6, 1) == 2.6
    assert round(POOL_DAYS) == 42 and round(POOLS / 1e9, 1) == 1.7
    assert round(LIFE_CM) == 4 and 0.33 < REX_SHARE < 0.36 and round(POND_HA, 1) == 1.2

if __name__ == "__main__":
    check()
    print(f"hose {LPM:.2f} L/min = {M3_S * 1000:.3f} L/s = {M3_Y:,.0f} m3/yr | {YD3_D:.2f} yd3/day")
    print(f"pool {POOL_DAYS:.2f} | {POOL_DAYS2:.2f} days; pools {POOLS:.4e} | {POOLS2:.4e}")
    print(f"life {LIFE_CM:.2f} | {LIFE_CM2:.2f} cm on the river bed ({LIFE * M3_Y:,.0f} m3)")
    print(f"T. rex share {REX_SHARE:.3f} | {REX_SHARE2:.3f}")
    print(f"one hose {YEARS / 1e6:.1f} | {YEARS2 / 1e6:.1f} million years; everybody {DAYS_ALL:.2f} | {DAYS_ALL2:.2f} days")
    for g in (GPM_LOW, GPM_HIGH): print(f"  at {g:.0f} gal/min: {years_at(g) / 1e6:.0f} million years, {days_all_at(g):.1f} days")
    print(f"lifetimes {LIVES / 1e6:.2f} | {LIVES2 / 1e6:.2f} million")
    print(f"pond kept alive by one hose {POND_HA:.2f} | {POND_HA2:.2f} ha")
