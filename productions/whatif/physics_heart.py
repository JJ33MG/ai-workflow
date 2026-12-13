"""What If 19: keeping all the blood your heart pumps in a lifetime. Every number two ways.
Heart: resting stroke volume 60-100 mL in healthy adults (StatPearls, NCBI Bookshelf: "Physiology, Stroke Volume"
NBK547686); cardiac output = heart rate x stroke volume, about 5-6 L a minute at rest (StatPearls "Physiology, Cardiac
Output" NBK470455); normal resting heart rate 60-100 beats a minute (American Heart Association). Shown: 70 mL a beat
and 70 beats a minute, so 4.9 L a minute.
Blood: an adult has about 5 litres of blood, roughly 70 mL per kg (StatPearls "Physiology, Blood Volume" NBK526077);
second way: Nadler's formula (1962) for a 1.75 m, 70 kg man.
Life: WHO Global Health Observatory, life expectancy at birth, both sexes, global, 2023: 73.3 years; shown: 73.
Bathtub: about 150 L in a full standard bath (a 170 x 70 cm tub holds 150-220 L to the overflow).
Olympic pool: 50 m x 25 m x 2 m (World Aquatics minimum depth) = 2,500 m3.
Fuel tanker truck: a large articulated road tanker carries 36,000 L (UK fuel distributors' fleet specs; large tank
trucks 21,000-44,000 L); an articulated truck is at most 16.5 m long (EU Directive 96/53/EC).
Marathon 42.195 km (World Athletics). Leaning Tower of Pisa 55.86 m (low side) to 56.67 m (high side) (Opera della
Primaziale Pisana)."""
import math

SV_L = 0.070              # litres a beat
HR = 70.0                 # beats a minute
YEARS = 73.0
YEAR_D = 365.25
BODY_KG, BODY_M = 70.0, 1.75
BLOOD_L = 0.070 * BODY_KG # 70 mL per kg = 4.9 L
BATH_L = 150.0
POOL_M3 = 2500.0
TANKER_L = 36_000.0
TRUCK_M = 16.5
MARATHON_KM = 42.195
PISA_M = 55.86            # low side; 56.67 on the high side
CAN_L = 0.330             # a soda can

def minutes(): return YEARS * YEAR_D * 24 * 60
def per_min(): return SV_L * HR
def per_day(): return per_min() * 24 * 60
def per_year(): return per_day() * YEAR_D
def beats(): return HR * minutes()
def litres(): return beats() * SV_L
def m3(): return litres() / 1000
def pools(): return m3() / POOL_M3
def baths_day(): return per_day() / BATH_L
def tankers(): return litres() / TANKER_L
def queue_km(): return tankers() * TRUCK_M / 1000
def cube_m(): return m3() ** (1 / 3)
def laps(): return litres() / BLOOD_L

if __name__ == "__main__":
    # 1. a minute: SV x HR; second way: one beat every 60/HR s, 60 s / period x SV; check: cardiac index 3 L/min/m2 x DuBois BSA
    period = 60 / HR
    bsa = 0.007184 * BODY_KG ** 0.425 * (BODY_M * 100) ** 0.725
    print(f"a minute: {per_min():.2f} L | {60 / period * SV_L:.2f} L; cardiac index check 2.5-3.5 x {bsa:.2f} m2 = "
          f"{2.5 * bsa:.1f}-{3.5 * bsa:.1f} L/min; StatPearls 5-6 L/min")
    # 2. blood volume: 70 mL/kg; second way: Nadler (male) 0.3669 h^3 + 0.03219 w + 0.6041
    nad = 0.3669 * BODY_M ** 3 + 0.03219 * BODY_KG + 0.6041
    print(f"blood: {BLOOD_L:.2f} L | Nadler {nad:.2f} L; one beat = {SV_L / CAN_L:.0%} of a 330 mL can;"
          f" one lap of all your blood every {BLOOD_L / per_min():.2f} min | {BLOOD_L / SV_L * period / 60:.2f} min")
    # 3. a day: L/min x 1440; second way: beats a day x SV
    print(f"a day: {per_day():,.0f} L | {HR * 1440 * SV_L:,.0f} L = {baths_day():.1f} baths | {HR * 1440 / (BATH_L / SV_L):.1f};"
          f" a tanker every {TANKER_L / per_day():.1f} days")
    # 4. a year: day x 365.25; second way: seconds in a year / period x SV
    yr_s = YEAR_D * 86400
    print(f"a year: {per_year() / 1e6:.3f} million L | {yr_s / period * SV_L / 1e6:.3f}; = {per_year() / 1000 / POOL_M3:.2f} pools"
          f" | {per_year() / 1000 / (50 * 25 * 2):.2f}")
    # 5. a life: beats x SV; second way: year x 73
    secs = YEARS * yr_s
    print(f"beats: {beats() / 1e9:.3f} billion | {secs / period / 1e9:.3f}; range 60-100 bpm: {60 * minutes() / 1e9:.1f}-{100 * minutes() / 1e9:.1f}")
    print(f"a life: {litres() / 1e6:.1f} million L | {per_year() * YEARS / 1e6:.1f} = {m3():,.0f} m3 = {pools():.1f} pools"
          f" | {m3() / (50 * 25 * 2):.1f}; range SV 60-100 mL at 70 bpm: {0.06 * HR * minutes() / 1e6:.0f}-{0.1 * HR * minutes() / 1e6:.0f} million L")
    # 6. tankers and the queue: L / 36,000 x 16.5 m; second way: m3 / 36 m3, metres / marathon
    print(f"tankers: {tankers():,.0f} | {m3() / 36:,.0f}; queue {queue_km():.1f} km | {m3() / 36 * TRUCK_M / 1000:.1f} km"
          f" = {queue_km() / MARATHON_KM:.2f} marathons")
    # 7. one cube: V^(1/3) two ways; Pisa
    print(f"cube: {cube_m():.2f} m | {math.exp(math.log(m3()) / 3):.2f} m; Pisa {PISA_M} - 56.67 m ({cube_m() / PISA_M:.0%})")
    # 8. the twist: all of it is the same blood: life volume / 4.9 L; second way: minutes in a life / minutes a lap
    print(f"laps: {laps() / 1e6:.1f} million | {minutes() / (BLOOD_L / per_min()) / 1e6:.1f}; with Nadler {litres() / nad / 1e6:.1f};"
          f" with 5.0 L {litres() / 5.0 / 1e6:.1f}")
