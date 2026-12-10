"""What If 12: walking to the Moon. Every number two ways.
Distance: 384,400 km, the Moon's mean distance (semi-major axis, centre to centre; NASA Moon fact sheet). Walking on a
straight road at 5 km/h. Equator 40,075.017 km (WGS84, 2*pi*a). Speed of light 299,792.458 km/s (exact, SI/NIST).
Energy of walking, two sources:
- ACSM metabolic equation for level walking: VO2 = 0.1 * speed (m/min) + 3.5 ml/kg/min (ACSM's Guidelines for Exercise
  Testing and Prescription); 1 L O2 ~ 5 kcal. Net (the walking itself, the 0.1 term): 0.50 kcal/kg/km; gross (with
  resting): 0.71 kcal/kg/km at 5 km/h.
- 2024 Adult Compendium of Physical Activities (Herrmann et al. 2024, pacompendium.com, code 17190): walking
  2.8-3.4 mph (4.5-5.5 km/h), level, moderate pace, 3.8 MET; 1 MET ~ 1 kcal/kg/h -> 3.8 / 5 km/h = 0.76 kcal/kg/km
  gross, 0.56 net (minus 1 MET resting). (The 2011 Compendium had 3.5 MET: 0.70 gross, 0.50 net.)
So 0.50-0.56 kcal per kg per km net (the extra for walking), 0.71-0.76 gross; shown: the middle of the net range,
0.53, for a 70 kg walker, said as "about 14 million" (13.5-15.1 million).
Shoes: walking/running shoes are usually replaced every 300-500 miles = 480-800 km (American Academy of Podiatric
Sports Medicine, aapsm.org/replace_shoes.html; APMA gives the same range); shown: 800 km per pair (the kind end).
Apollo 11: launch 16 Jul 1969 13:32 UTC, lunar orbit 19 Jul 1969 17:22 UTC (NASA mission timeline): about 3 days."""
import datetime as dt, math

D_KM = 384_400.0
V_WALK = 5.0            # km/h
HOURS_A_DAY = 8
STEP_M = 0.75
EQUATOR_KM = 2 * math.pi * 6378.137   # WGS84 equatorial radius
KCAL_NET, KCAL_GROSS = 0.53, 0.735     # kcal per kg per km
MASS = 70.0
SHOE_KM = 800.0
V_CAR = 100.0
C_KMS = 299_792.458
YEAR_D = 365.25

def nonstop_years(): return D_KM / V_WALK / 24 / YEAR_D
def daily_years(): return D_KM / V_WALK / HOURS_A_DAY / YEAR_D
def steps(): return D_KM * 1000 / STEP_M
def around_equator(): return D_KM / EQUATOR_KM
def kcal(per=KCAL_NET): return per * MASS * D_KM
def pairs(): return D_KM / SHOE_KM
def car_days(): return D_KM / V_CAR / 24
def light_s(): return D_KM / C_KMS

if __name__ == "__main__":
    # 1. time non-stop: hours -> years, and a second way by adding the hours to a calendar date
    h = D_KM / V_WALK; start = dt.datetime(2027, 1, 1); end = start + dt.timedelta(hours=h)
    print(f"non-stop: {h:,.0f} h = {nonstop_years():.2f} years | calendar: leave {start:%d %b %Y}, arrive {end:%d %b %Y} = {(end - start).days / YEAR_D:.2f} y")
    # 2. 8 h a day: days of walking -> years; second way: km per day (40) and day count
    per_day = V_WALK * HOURS_A_DAY; days = D_KM / per_day; end8 = start + dt.timedelta(days=days)
    print(f"8 h/day: {daily_years():.2f} years | {per_day:.0f} km a day, {days:,.0f} days, arrive {end8:%b %Y} ({(end8 - start).days / YEAR_D:.2f} y); leave at 20, arrive at {20 + daily_years():.0f}")
    # 3. steps: distance / step length; second way: cadence (steps/min at 5 km/h) x minutes
    cad = V_WALK * 1000 / 60 / STEP_M
    print(f"steps: {steps() / 1e6:.1f} million | cadence {cad:.1f}/min x {h * 60:,.0f} min = {cad * h * 60 / 1e6:.1f} million;"
          f" at 10,000 a day: {steps() / 1e4 / YEAR_D:.0f} years")
    # 4. equator: WGS84 equator and the mean-radius circle
    print(f"equator: {around_equator():.2f} times (WGS84 {EQUATOR_KM:,.0f} km) | mean radius 6371 km: {D_KM / (2 * math.pi * 6371):.2f};"
          f" Earths in a row: {D_KM / 12742:.1f}")
    # 5. energy: ACSM equation and Compendium MET, net and gross, for 70 kg
    vmin = V_WALK * 1000 / 60
    acsm_net = 0.1 * vmin * 60 / V_WALK / 1000 * 5      # ml/kg/min -> L/kg/km -> kcal/kg/km
    acsm_gross = (0.1 * vmin + 3.5) * 60 / V_WALK / 1000 * 5
    met_gross, met_net = 3.8 / V_WALK, (3.8 - 1) / V_WALK
    print(f"kcal/kg/km: ACSM net {acsm_net:.3f} gross {acsm_gross:.3f} | Compendium net {met_net:.3f} gross {met_gross:.3f}")
    for nm, per in (("net ACSM", acsm_net), ("net Compendium", met_net), ("net shown", KCAL_NET), ("gross ACSM", acsm_gross), ("gross Compendium", met_gross)):
        print(f"  {nm}: {kcal(per) / 1e6:.1f} million kcal = {kcal(per) / 2000 / YEAR_D:.1f} years of 2,000 kcal days")
    print(f"  per walking day (8 h, net): {KCAL_NET * MASS * per_day:,.0f} kcal extra")
    # 6. shoes: km / km per pair; second way: steps per pair
    print(f"shoes: {pairs():.0f} pairs (800 km) .. {D_KM / 480:.0f} pairs (480 km) | steps/pair {SHOE_KM * 1000 / STEP_M:,.0f} -> {steps() / (SHOE_KM * 1000 / STEP_M):.0f};"
          f" a new pair every {SHOE_KM / per_day:.0f} walking days")
    # 7. car: hours / 24; second way: seconds
    print(f"car 100 km/h: {car_days():.1f} days | {D_KM / (V_CAR / 3600) / 86400:.1f} days = {car_days() / 30.44:.1f} months")
    # 8. light: km / c; second way: scaled from the light time of one AU (499.004784 s for 149,597,870.7 km, IAU)
    print(f"light: {light_s():.3f} s | from the AU light time: {D_KM / 149_597_870.7 * 499.004784:.3f} s")
    ap = dt.datetime(1969, 7, 19, 17, 22) - dt.datetime(1969, 7, 16, 13, 32)
    print(f"Apollo 11 to lunar orbit: {ap.total_seconds() / 3600:.1f} h = {ap.total_seconds() / 86400:.2f} days")
    # surface to surface (not used, said as an assumption)
    print(f"surface to surface: {D_KM - 6371 - 1737.4:,.0f} km -> non-stop {(D_KM - 6371 - 1737.4) / V_WALK / 24 / YEAR_D:.2f} y")
