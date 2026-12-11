"""What If 15: keeping every breath of a lifetime. Every number two ways.
Breathing: a resting adult breathes 12-20 times a minute with a tidal volume of about 500 mL (StatPearls, NCBI
Bookshelf: "Physiology, Respiratory Rate" NBK537306, "Physiology, Tidal Volume" NBK482502, "Abnormal Respirations"
NBK470309). Shown: 15 a minute (one breath every 4 s) and 0.5 L, so 7.5 L a minute.
Life: WHO Global Health Observatory, life expectancy at birth, both sexes, global, 2023: 73.3 years (WHOSIS_000001);
shown: 73 years.
Olympic pool: 50 m x 25 m x 2 m (World Aquatics minimum depth) = 2,500 m3.
Party balloon: an 11-inch latex balloon holds about 0.5 cubic feet = 14.2 L (helium fill charts); as a 27.9 cm
sphere it would be 11.4 L. Said as "about 800 a day" (760-950).
Hindenburg (LZ 129): gas capacity 7,062,000 cubic feet = 200,000 m3 (airships.net, Zeppelin data).
Statue of Liberty: 305 ft 1 in = 93 m from the ground to the torch (US National Park Service).
Oxygen: dry air is 20.95% O2 (NOAA/standard atmosphere); exhaled air about 16% O2 and 4% CO2 (standard physiology
textbooks). Uptake: 21 - 16 = 5% of the air; with the Haldane correction (exhaled volume a little smaller) 5.2%.
Check by food energy: 2,000-2,500 kcal a day at 4.8 kcal per litre of O2 (RQ 0.8) = 11,000-14,000 m3 a life.
Air density: 1.204 kg/m3 at 20 C and 1013.25 hPa (ideal gas, M = 28.96 g/mol); O2 1.33 kg/m3 at 20 C.
Boeing 747-400 maximum take-off weight 396,890 kg (875,000 lb, Boeing airport planning document)."""
import math

RATE = 15.0               # breaths a minute
TIDAL_L = 0.5             # litres a breath
YEARS = 73.0
YEAR_D = 365.25
POOL_M3 = 2500.0
BALLOON_L = 14.2          # 11-inch party balloon, 0.5 ft3
HINDENBURG_M3 = 7_062_000 * 0.3048 ** 3
LIBERTY_M = (305 + 1 / 12) * 0.3048
O2_IN, O2_OUT, CO2_OUT = 0.2095, 0.16, 0.04
R, P0, T20 = 8.314462618, 101_325.0, 293.15
RHO_AIR = P0 * 0.028965 / (R * T20)
RHO_O2 = P0 * 0.031998 / (R * T20)
BODY_KG = 70.0
B747_KG = 396_890.0

def minutes(): return YEARS * YEAR_D * 24 * 60
def per_day(): return RATE * 24 * 60
def breaths(): return RATE * minutes()
def litres(): return breaths() * TIDAL_L
def m3(): return litres() / 1000
def pools(): return m3() / POOL_M3
def sphere_d(v=None): v = m3() if v is None else v; return (6 * v / math.pi) ** (1 / 3)
def o2_m3(frac=O2_IN - O2_OUT): return m3() * frac
def air_t(): return m3() * RHO_AIR / 1000
def own_weight_days(): return BODY_KG / (per_day() * TIDAL_L / 1000 * RHO_AIR)

if __name__ == "__main__":
    # 1. breaths a day and a life: rate x minutes; second way: one breath every 60/RATE s, seconds / period
    period = 60 / RATE; secs = YEARS * YEAR_D * 86400
    print(f"a day: {per_day():,.0f} | {86400 / period:,.0f}")
    print(f"a life: {breaths() / 1e6:.1f} million | {secs / period / 1e6:.1f} million; range 12-20/min: "
          f"{12 * minutes() / 1e6:.0f}-{20 * minutes() / 1e6:.0f} million; counting one a second: {breaths() / YEAR_D / 86400:.1f} years")
    # 2. air: breaths x 0.5 L; second way: minute ventilation 7.5 L/min x minutes
    print(f"air: {litres() / 1e6:.1f} million L | {RATE * TIDAL_L * minutes() / 1e6:.1f} million L = {m3():,.0f} m3")
    # 3. a day in balloons: litres / 14.2; second way: an 11-inch sphere
    day_l = per_day() * TIDAL_L; sph = 4 / 3 * math.pi * (11 * 2.54 / 2) ** 3 / 1000
    print(f"a day: {day_l:,.0f} L = {day_l / BALLOON_L:.0f} balloons (0.5 ft3) | {day_l / sph:.0f} (11-inch sphere, {sph:.1f} L);"
          f" a life: {litres() / BALLOON_L / 1e6:.1f} million balloons")
    # 4. one breath as a ball: diameter from the volume, two formulas (6V/pi and the radius)
    print(f"one breath ball: {sphere_d(TIDAL_L / 1000) * 100:.1f} cm | {2 * (3 * TIDAL_L / 1000 / (4 * math.pi)) ** (1 / 3) * 100:.1f} cm")
    # 5. pools: m3 / 2,500; second way: the pool's own dimensions
    print(f"pools: {pools():.1f} | {m3() / (50 * 25 * 2):.1f}")
    # 6. one big balloon: diameter two ways; Statue of Liberty and Hindenburg (m3 and cubic feet)
    print(f"big balloon: {sphere_d():.1f} m | {2 * (3 * m3() / (4 * math.pi)) ** (1 / 3):.1f} m; Statue of Liberty {LIBERTY_M:.1f} m"
          f" ({sphere_d() / LIBERTY_M:.0%})")
    print(f"Hindenburg {HINDENBURG_M3:,.0f} m3: {m3() / HINDENBURG_M3:.2f}x | {m3() / 0.3048 ** 3 / 7_062_000:.2f}x")
    # 7. oxygen: 21 - 16 %; second way: Haldane (nitrogen in = nitrogen out); third: food energy
    n2_out = 1 - O2_OUT - CO2_OUT; vi_per_ve = n2_out / (1 - O2_IN - 0.0004)
    hal = (vi_per_ve * O2_IN - O2_OUT) / vi_per_ve      # O2 taken up per litre breathed in
    print(f"O2 kept: {O2_IN - O2_OUT:.2%} -> {o2_m3():,.0f} m3 = {o2_m3() / POOL_M3:.1f} pools, {o2_m3() * RHO_O2 / 1000:.1f} t |"
          f" Haldane {hal:.2%} -> {o2_m3(hal):,.0f} m3")
    for kcal in (2000, 2500):
        print(f"  food check {kcal} kcal/day / 4.8 kcal/L: {kcal / 4.8 * YEARS * YEAR_D / 1000:,.0f} m3"
              f" (= {kcal / 4.8 / 1440 * 1000:.0f} mL/min vs breaths {RATE * TIDAL_L * (O2_IN - O2_OUT) * 1000:.0f} mL/min)")
    # 8. weight: ideal-gas density vs the table value 1.204; per day and per life
    print(f"air density: {RHO_AIR:.4f} kg/m3 (ideal gas) | 1.204 (table); O2 {RHO_O2:.3f}")
    kg_day = day_l / 1000 * RHO_AIR
    print(f"a day: {kg_day:.1f} kg; own weight (70 kg) every {own_weight_days():.2f} days | {BODY_KG / (day_l / 1000 * 1.204):.2f}")
    print(f"a life: {air_t():.0f} t | {m3() * 1.204 / 1000:.0f} t = {air_t() * 1000 / BODY_KG:,.0f}x your weight;"
          f" 747-400 MTOW {B747_KG / 1000:.0f} t: {air_t() * 1000 / B747_KG:.0%}")
