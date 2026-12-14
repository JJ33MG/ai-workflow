"""What If 22: "What if you could catch one lightning bolt: how long would it power your home?" Every number two ways.
Values (what each source says, word for word where it gives a number):
  E_FLASH 1e9 J        the round value used here for one typical flash ("about a billion joules"). Official anchors:
                       NWS Albuquerque, North American Monsoon Lightning: "The average flash could light an incandescent
                       100-watt light bulb for more than 3 months." NWS Key West, Thunderstorm Hazards: "The average
                       lightning strike has enough energy to light a 100 watt bulb for 3 months." (3 months of 100 W =
                       0.79 billion J, so "more than 3 months" means more than 0.79 billion J; 1 billion J = 3.8 months.)
                       Higher estimates go up to 5 billion J per flash: shown as the high case.
  V_FLASH 300e6 V      NWS "How Powerful Is Lightning?" and NOAA JetStream FAQ: "A typical lightning flash is about
                       300 million Volts and about 30,000 Amps."
  Q_FLASH 7.5 C        median charge lowered to ground by a whole negative cloud-to-ground flash (Berger, Anderson &
                       Kroninger 1975, Electra 41, 23-37; as tabulated in Rakov & Uman 2003, Lightning: Physics and Effects)
  HOME    10,791 kWh   US EIA FAQ "How much electricity does an American home use?": "In 2022, the average annual amount of
                       electricity sold to (purchased by) a U.S. residential electric-utility customer was 10,791
                       kilowatthours (kWh), an average of about 899 kWh per month."
  FLASH_RATE 44 /s     global mean flash rate, all lightning (cloud and ground), NASA Optical Transient Detector:
                       Christian et al. 2003, J. Geophys. Res. 108(D1), 4005: 44 +- 5 flashes per second. NOAA JetStream:
                       "NASA satellite research indicates that these storms produce lightning flashes about 40 times a
                       second worldwide."
  PHONE   15.4 Wh      assumption: a typical phone battery, 4,000 mAh at 3.85 V (charging losses left out)
  KETTLE  1 litre      water from 20 C to 100 C, c = 4,186 J/(kg K), every joule into the water
  EV      18 kWh/100 km assumption: a typical electric car, energy from the plug
  London (51.5074 N, 0.1278 W) to Rome (41.9028 N, 12.4964 E) and Paris (48.8566 N, 2.3522 E): great-circle distance on a
                       6,371 km sphere (haversine and spherical law of cosines)
"""
import math

E_FLASH, E_HIGH = 1e9, 5e9
V_FLASH, Q_FLASH = 300e6, 7.5
BULB_W, MONTH_D = 100.0, 365.25 / 12
HOME_KWH_Y, HOME_KWH_M = 10_791.0, 899.0
FLASH_RATE = 44.0
PHONE_MAH, PHONE_V = 4000, 3.85
KETTLE_L, C_WATER, DT = 1.0, 4186.0, 80.0
EV_KWH_100 = 18.0
KWH = 3.6e6
R_EARTH = 6371.0
LONDON, PARIS, ROME = (51.5074, -0.1278), (48.8566, 2.3522), (41.9028, 12.4964)


def kwh(e=E_FLASH): return e / KWH
def bulb_days(e=E_FLASH): return e / BULB_W / 86400
def bulb3_j(): return BULB_W * 3 * MONTH_D * 86400                     # NWS "100 W for 3 months" in joules
def half_qv(): return 0.5 * Q_FLASH * V_FLASH                             # a capacitor discharged from V
def phone_wh(): return PHONE_MAH / 1000 * PHONE_V
def phones(e=E_FLASH): return kwh(e) * 1000 / phone_wh()
def kettle_j(): return KETTLE_L * C_WATER * DT
def kettles(e=E_FLASH): return e / kettle_j()
def ev_km(e=E_FLASH): return kwh(e) / EV_KWH_100 * 100
def home_day(): return HOME_KWH_Y / 365.25
def home_days(e=E_FLASH): return kwh(e) / home_day()
def world_w(): return FLASH_RATE * E_FLASH
def home_w(): return HOME_KWH_Y * KWH / (365.25 * 86400)
def homes_all(): return world_w() / home_w()
def per_year(): return FLASH_RATE * 365.25 * 86400


def haversine(a, b):
    p1, p2 = math.radians(a[0]), math.radians(b[0]); dp = p2 - p1; dl = math.radians(b[1] - a[1])
    h = math.sin(dp / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(dl / 2) ** 2
    return 2 * R_EARTH * math.asin(math.sqrt(h))


def cosines(a, b):
    p1, p2 = math.radians(a[0]), math.radians(b[0]); dl = math.radians(b[1] - a[1])
    return R_EARTH * math.acos(math.sin(p1) * math.sin(p2) + math.cos(p1) * math.cos(p2) * math.cos(dl))


if __name__ == "__main__":
    # 1. the flash: stated 1e9 J | NWS bulb check (100 W x 3 months) | physics check 1/2 Q V
    print(f"flash {E_FLASH:.2e} J | NWS bulb 3 months = {bulb3_j():.3e} J (so 'more than 3 months' >= that) | 1/2 Q V = {half_qv():.3e} J")
    print(f"bulb time of 1e9 J: {bulb_days():.1f} days = {bulb_days() / MONTH_D:.2f} months | {E_FLASH / 100 / 3600 / 24 / 30.44:.2f}")
    # 2. kWh: J / 3.6e6 | W x h: 1e9 J = 1e9 W s = 1e9 / 3600 Wh / 1000
    print(f"energy {kwh():.1f} kWh | {E_FLASH / 3600 / 1000:.1f} kWh; high case {kwh(E_HIGH):.0f} kWh")
    # 3. phone: kWh x 1000 / Wh | J / (Wh x 3600)
    print(f"phone {phone_wh():.2f} Wh: {phones():,.0f} charges | {E_FLASH / (phone_wh() * 3600):,.0f}; once a day {phones() / 365.25:.1f} years")
    # 4. kettle: J / (m c dT) | kWh / (m c dT / 3.6e6)
    print(f"kettle {kettle_j():,.0f} J = {kettle_j() / KWH:.4f} kWh: {kettles():,.0f} | {kwh() / (kettle_j() / KWH):,.0f}")
    # 5. EV: kWh / (kWh per km) | in J per km: 18 kWh/100 km = 648 kJ/km
    print(f"EV {ev_km():,.0f} km | {E_FLASH / (EV_KWH_100 * KWH / 100):,.0f} km; London-Rome {haversine(LONDON, ROME):,.0f} km | {cosines(LONDON, ROME):,.0f} km;"
          f" London-Paris {haversine(LONDON, PARIS):,.0f} | {cosines(LONDON, PARIS):,.0f} km")
    # 6. home: per day from the year figure | from the month figure (899 kWh / average month)
    print(f"home {home_day():.2f} kWh/day: {home_days():.2f} days | {kwh() / (HOME_KWH_M / MONTH_D):.2f} days; high case {home_days(E_HIGH):.0f} days")
    # 7. the world: 44 flashes/s x 1e9 J = W; homes = W / average home power | per day: kWh/day of all lightning / kWh per home per day
    print(f"all lightning {world_w() / 1e9:.0f} GW; home {home_w() / 1000:.3f} kW: {homes_all() / 1e6:.1f} million homes"
          f" | {FLASH_RATE * 86400 * kwh() / home_day() / 1e6:.1f} million; NOAA's 40/s: {40 * E_FLASH / home_w() / 1e6:.1f} million")
    print(f"flashes a year {per_year() / 1e9:.2f} billion | {FLASH_RATE * 31_557_600 / 1e9:.2f}; a year of all lightning {per_year() * E_FLASH / KWH / 1e9:.0f} TWh")
