"""What If 24: "What if you climbed stairs from sea level to the top of Mount Everest?" Every number computed two ways.
Values:
  H        8,848.86 m        Mount Everest, joint China-Nepal announcement of 8 Dec 2020 (Xinhua / Nepal Survey Department;
                             2020 GNSS + trigonometric survey), shown rounded as 8,849 m
  RISER    0.175 m           one stair step: the middle of the usual 17-18 cm riser (US IBC 2021 1011.5.2: at most 7 in =
                             178 mm; UK Approved Document K: 150-220 mm); 17 and 18 cm shown as the range
  FLOOR    3.0 m             floor-to-floor height of a typical (residential) building (CTBUH height calculator: about
                             3.1 m residential, 3.9 m office); 3 m used, office floors shown as the range
  BURJ     828 m             Burj Khalifa, tallest building in the world (CTBUH Skyscraper Center)
  PACE     1 step per second a steady, non-stop stair pace (assumption); cross-check: Naismith's rule, 1 hour per 600 m of
                             ascent (W. Naismith 1892, used by mountain rescue and the UK Ordnance Survey)
  MASS     75 kg             body mass of the climber (assumption)
  G0       9.80665 m/s2      standard gravity (SI); g at 8.8 km is 0.28% lower, ignored (shown in the check)
  EFF      25%               net muscle efficiency of uphill work and stair climbing: "with positive slope eta_net reaches
                             maximally approximately 25%, the value for stair climbing corresponds to it" (Boning, Maassen &
                             Steinach, The Efficiency of Muscular Exercise, Dtsch Z Sportmed 68 (2017) 203-214,
                             doi:10.5960/dzsm.2017.295); 20% shown as the low case
  ACSM     1.8 mL O2/kg/m    oxygen cost of lifting the body one metre (vertical term of the ACSM stepping equation,
                             VO2 = 0.2 f + 1.33 x 1.8 h f + 3.5 mL/kg/min; ACSM's Guidelines for Exercise Testing and
                             Prescription), with ~5 kcal per litre of O2 (ACSM convention; 4.8-5.0 by RER)
  KCAL     4184 J            one food calorie (kcal), thermochemical
  BANANA   105 kcal          one medium banana, 118 g (USDA FoodData Central / USDA SNAP-Ed)
  CHOC     535 kcal          a 100 g bar of milk chocolate (USDA FoodData Central SR Legacy, "Candies, milk chocolate")
  DAY      2,000 kcal        a day of food (the US FDA Daily Value reference diet)
  P0, T0, L, M, R  101,325 Pa, 288.15 K, 6.5 K/km, 0.0289644 kg/mol, 8.31446 J/(mol K): the U.S. Standard Atmosphere 1976
                             (NOAA / NASA / USAF), troposphere layer (valid to 11 km)
  O2       20.95%            share of oxygen in dry air, the same at every height (U.S. Standard Atmosphere 1976)
  PH2O     6.3 kPa           water vapour in the lungs at 37 C (47 Torr), subtracted for the air that reaches the lungs
  MEASURED 253 Torr          barometric pressure measured on the summit (Pizzo, 24 Oct 1981, AMREE; West et al., J Appl
                             Physiol 54 (1983) 1188; 251-253 Torr in May and October, West et al., J Appl Physiol 86 (1999) 1062)
"""
import math

H, RISER, FLOOR, BURJ = 8848.86, 0.175, 3.0, 828.0
RISER_LO, RISER_HI, FLOOR_OFFICE = 0.17, 0.18, 3.9
STEP_S, NAISMITH = 1.0, 600.0
MASS, G0, EFF, EFF_LO, ACSM_ML, KCAL_PER_L = 75.0, 9.80665, 0.25, 0.20, 1.8, 5.0
KCAL, BANANA, CHOC, DAY = 4184.0, 105.0, 535.0, 2000.0
P0, T0, LAPSE, M_AIR, R_GAS = 101325.0, 288.15, 0.0065, 0.0289644, 8.31446
O2, PH2O, TORR = 0.2095, 6.3e3, 101325.0 / 760
MEASURED_TORR = 253.0
R_EARTH = 6371e3


def steps(riser=RISER): return H / riser
def floors(fl=FLOOR): return H / fl
def burjs(): return H / BURJ
def hours(): return steps() * STEP_S / 3600
def hours_naismith(): return H / NAISMITH
def work_j(): return MASS * G0 * H                       # potential energy m g h
def work_kcal(): return work_j() / KCAL
def burn_kcal(eff=EFF): return work_kcal() / eff        # what the muscles burn for the climb
def burn_acsm_kcal(): return ACSM_ML * MASS * H / 1000 * KCAL_PER_L
def pressure(h=H): return P0 * (1 - LAPSE * h / T0) ** (G0 * M_AIR / (R_GAS * LAPSE))   # barometric formula
def share(h=H): return pressure(h) / P0
def o2_lungs(h=H): return (pressure(h) - PH2O) * O2      # inspired O2 partial pressure


if __name__ == "__main__":
    # 1. steps: H / riser | count per floor: floors x (3 m / 0.175 m)
    print(f"steps {steps():,.1f} | {floors() * (FLOOR / RISER):,.1f}; range 18 cm {steps(RISER_HI):,.0f} - 17 cm {steps(RISER_LO):,.0f};"
          f" at 8,849 m {8849 / RISER:,.0f}")
    # 2. floors: H / 3 m | steps / steps-per-floor
    print(f"floors {floors():,.1f} | {steps() / (FLOOR / RISER):,.1f}; office floors (3.9 m) {floors(FLOOR_OFFICE):,.0f};"
          f" steps per floor {FLOOR / RISER:.1f}")
    # 3. Burj Khalifas: H / 828 | floors x 3 m / 828
    print(f"Burj Khalifas {burjs():.2f} | {floors() * FLOOR / BURJ:.2f}")
    # 4. time: steps x 1 s | the same height at Naismith's 600 m an hour
    t = hours(); print(f"time {t:.2f} h = {int(t)} h {round((t % 1) * 60)} min | Naismith {hours_naismith():.2f} h;"
                       f" vertical speed {H / t:.0f} m/h, {RISER * 60:.1f} m/min")
    # 5. energy: m g h | the same as kg x height x 9.80665 / 4184 by hand; with g falling with height (g0 (R/(R+h))^2)
    w = work_j(); g_mean = G0 * R_EARTH / (R_EARTH + H)    # average of g(h) over 0..H for the inverse square
    print(f"work {w / 1e6:.3f} MJ = {work_kcal():,.0f} kcal | {MASS * H * 9.80665 / 4184:,.0f} kcal;"
          f" with g falling with height {MASS * g_mean * H / KCAL:,.0f} kcal")
    print(f"  = {work_kcal() / BANANA:.1f} bananas | {work_kcal() / CHOC:.2f} chocolate bars (100 g)")
    # 6. burned: work / 25% | ACSM vertical term 1.8 mL O2 per kg per m x 5 kcal/L (implied efficiency below)
    b, b2 = burn_kcal(), burn_acsm_kcal(); eff_acsm = G0 / (ACSM_ML * KCAL_PER_L * KCAL / 1000)
    print(f"burned {b:,.0f} kcal (25%) | ACSM {b2:,.0f} kcal (implies {eff_acsm * 100:.1f}% efficiency); at 20% {burn_kcal(EFF_LO):,.0f};"
          f" x{1 / EFF:.0f} the work, {b - work_kcal():,.0f} kcal as heat")
    print(f"  = {b / BANANA:.0f} bananas | {b / CHOC:.1f} bars | {b / DAY:.1f} days of food (2,000 kcal)")
    # whole day on the stairs (ACSM full stepping equation at 60 steps/min, incl. resting and the stepping itself)
    f = 60 / STEP_S; vo2 = 0.2 * f + ACSM_ML * RISER * f + 3.5
    tot = vo2 * MASS * hours() * 60 / 1000 * KCAL_PER_L
    print(f"  whole climb incl. resting: {vo2:.1f} mL/kg/min = {vo2 / 3.5:.1f} MET, {tot:,.0f} kcal in {hours():.1f} h;"
          f" mechanical power {MASS * G0 * RISER / STEP_S:.0f} W")
    # 7. pressure at the top: barometric formula (lapse rate) | isothermal exponential with the layer's mean temperature
    p1 = pressure(); t_top = T0 - LAPSE * H; t_mean = (T0 - t_top) / math.log(T0 / t_top)   # log-mean temperature
    hs = R_GAS * t_mean / (M_AIR * G0); p2 = P0 * math.exp(-H / hs)
    print(f"pressure {p1 / 1000:.2f} kPa = {share() * 100:.1f}% | exp(-h/{hs:.0f} m) {p2 / 1000:.2f} kPa = {p2 / P0 * 100:.1f}%;"
          f" top {t_top - 273.15:.1f} C; measured {MEASURED_TORR * TORR / 1000:.1f} kPa = {MEASURED_TORR / 760 * 100:.1f}%")
    for hh in (0, 2000, 4000, 5364, 8000, H): print(f"  {hh:>7,.0f} m: {pressure(hh) / 1000:5.1f} kPa  {share(hh) * 100:4.0f}%  floor {hh / FLOOR:,.0f}")
    # 8. oxygen: O2 share stays 20.95%, so O2 per breath falls with the pressure | in the lungs (minus water vapour)
    print(f"O2 partial {O2 * p1 / 1000:.1f} vs {O2 * P0 / 1000:.1f} kPa = {p1 / P0 * 100:.0f}%; in the lungs {o2_lungs() / 1000:.1f}"
          f" vs {o2_lungs(0) / 1000:.1f} kPa = {o2_lungs() / o2_lungs(0) * 100:.0f}%; measured summit {(MEASURED_TORR * TORR - PH2O) * O2 / TORR:.0f} Torr")
