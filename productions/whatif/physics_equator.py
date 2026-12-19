"""What If 38: walking all the way around the Earth. Every number two ways.

Distance: the equator, 2 * pi * a with a = 6,378,137 m (WGS84, the radius NASA's Earth fact sheet gives: 6,378.137 km;
IERS Conventions 2010 give a = 6,378,136.6 m, 1.4 m shorter around): 40,075.017 km.
Walking speed: 5 km/h = 1.39 m/s, a normal comfortable pace for healthy adults (Bohannon & Andrews 2011, "Normal walking
speed: a descriptive meta-analysis", Physiotherapy 97(3):182-189; 41 studies, 23,111 people; means up to 1.43 m/s at
ages 40-49). Walking 8 hours a day. A year = 365.25 days.
Steps: 75 cm a step (an assumption, as in What If 12); check: about 2,000 steps a mile is the usual pedometer figure
(Hoeger et al. 2008, ACSM's Health & Fitness Journal 12(1): 1,732 for men to 2,371 for women per mile).
Shoes: walking/running shoes are replaced every 300-500 miles = 483-805 km (American Academy of Podiatric Sports
Medicine; APMA the same); shown: 805 km a pair (the kind end), so "at least 50 pairs".
Marathon: 42.195 km (World Athletics).
Land on the equator: Natural Earth 1:10m land polygons, the line lat = 0 cut against them (shapely): 77.0 degrees =
8,572 km = 21.4% (1:50m land: 8,510 km, 21.2%); of that, 190 km is lake (Lake Victoria; Natural Earth 1:10m lakes).
Known walk: Guinness World Records, "First circumnavigation by walking": David Kunst (USA), 20 June 1970 to
5 October 1974, 23,250 km (14,450 miles) through four continents.
Twist: walking around a sphere of radius R, your head goes round a circle of radius R + h, your feet R: the head walks
2 pi (R + h) - 2 pi R = 2 pi h farther, whatever R is. h = 1.70 m (head height, an assumption): 10.68 m."""
import datetime as dt, math
from decimal import Decimal, getcontext

A_M = 6_378_137.0               # WGS84 equatorial radius, m
EQ_KM = 2 * math.pi * A_M / 1000
V_KMH = 5.0
HOURS_A_DAY = 8
STEP_M = 0.75
SHOE_KM = 500 * 1.609344        # 500 miles, the kind end of 300-500
SHOE_KM_SHORT = 300 * 1.609344
MARATHON_KM = 42.195
KUNST_KM, KUNST_START, KUNST_END = 23_250.0, dt.date(1970, 6, 20), dt.date(1974, 10, 5)
HEAD_M = 1.70
YEAR_D = 365.25
# land along the equator, Natural Earth 1:10m (longitude ranges, degrees; computed with shapely from ne_10m_land)
LAND_SEGMENTS = [(-91.60, -91.25), (-80.11, -51.06), (-49.74, -49.37), (9.34, 42.89), (99.71, 103.81), (109.16, 117.52)]
LAND_DEG_10M, LAND_DEG_50M, LAKE_DEG = 77.007, 76.450, 1.703

def marathons(): return EQ_KM / MARATHON_KM
def hours(): return EQ_KM / V_KMH
def nonstop_days(): return hours() / 24
def daily_days(): return hours() / HOURS_A_DAY
def daily_years(): return daily_days() / YEAR_D
def steps(): return EQ_KM * 1000 / STEP_M
def pairs(): return EQ_KM / SHOE_KM
def land_km(deg=LAND_DEG_10M): return deg / 360 * EQ_KM
def head_extra(): return 2 * math.pi * HEAD_M
def kunst_years(): return (KUNST_END - KUNST_START).days / YEAR_D

if __name__ == "__main__":
    # 0. the equator: WGS84 radius, and a second way: the IERS 2010 radius (and the mean-radius circle for scale)
    print(f"equator: WGS84 {EQ_KM:,.3f} km | IERS 2010 {2 * math.pi * 6378.1366:,.3f} km | marathons {marathons():.1f} | {EQ_KM / MARATHON_KM:.1f}")
    # 1. non-stop: hours -> days, and a second way by adding the hours to a calendar
    start = dt.datetime(2027, 1, 1); end = start + dt.timedelta(hours=hours())
    print(f"non-stop: {hours():,.0f} h = {nonstop_days():.1f} days | calendar: leave {start:%d %b %Y}, arrive {end:%d %b %Y %H:%M} = {(end - start).total_seconds() / 86400:.1f} days")
    # 2. 8 h a day: hours / 8, and a second way: 40 km a day, day by day on a calendar
    per_day = V_KMH * HOURS_A_DAY; d = 0; km = 0.0
    while km < EQ_KM: km += per_day; d += 1
    end8 = start + dt.timedelta(days=d)
    print(f"8 h/day: {daily_days():.1f} days = {daily_years():.2f} years | {per_day:.0f} km a day: day {d}, arrive {end8:%d %b %Y} ({(end8 - start).days / YEAR_D:.2f} y)")
    # 3. steps: distance / step length; second way: cadence (steps/min at 5 km/h with 75 cm steps) x minutes walked
    cad = V_KMH * 1000 / 60 / STEP_M
    print(f"steps: {steps() / 1e6:.1f} million | cadence {cad:.1f}/min x {hours() * 60:,.0f} min = {cad * hours() * 60 / 1e6:.1f} million;"
          f" 2,000 a mile check: {EQ_KM / 1.609344 * 2000 / 1e6:.1f} million; at 10,000 a day: {steps() / 1e4 / YEAR_D:.1f} years | {steps() / 1e4:,.0f} days")
    # 4. shoes: km / km per pair; second way: days of walking per pair (8 h a day) and pairs as days / that
    days_pair = SHOE_KM / per_day
    print(f"shoes: {pairs():.1f} pairs (500 mi) | a new pair every {days_pair:.1f} walking days -> {daily_days() / days_pair:.1f};"
          f" at 300 mi: {EQ_KM / SHOE_KM_SHORT:.1f} pairs")
    # 5. land: Natural Earth 1:10m and 1:50m, and the segment list summed again
    seg = sum(b - a for a, b in LAND_SEGMENTS)
    print(f"land: 10m {land_km():,.0f} km = {LAND_DEG_10M / 360:.1%} | 50m {land_km(LAND_DEG_50M):,.0f} km = {LAND_DEG_50M / 360:.1%};"
          f" big pieces {seg:.2f} deg = {seg / 360 * EQ_KM:,.0f} km; lake {land_km(LAKE_DEG):,.0f} km; land at 40 km a day: {land_km() / per_day:.0f} days")
    # 6. Kunst: dates -> years, and his km per walking day vs ours
    kd = (KUNST_END - KUNST_START).days
    print(f"Kunst: {kd} days = {kunst_years():.2f} years, {KUNST_KM:,.0f} km = {KUNST_KM / kd:.1f} km per calendar day |"
          f" equator / Kunst = {EQ_KM / KUNST_KM:.2f}x; us at 40 km a day: {daily_years():.2f} years")
    # 7. twist: 2 pi h, and a second way: the two circles subtracted with 40-digit decimals, on Earth and on a basketball
    getcontext().prec = 40
    PI = Decimal("3.141592653589793238462643383279502884197")
    for name, R in (("Earth", Decimal(A_M)), ("basketball", Decimal("0.12")), ("Jupiter", Decimal(71_492_000))):
        diff = 2 * PI * (R + Decimal(str(HEAD_M))) - 2 * PI * R
        print(f"head vs feet on {name}: 2 pi h = {head_extra():.3f} m | circles subtracted = {float(diff):.3f} m")
