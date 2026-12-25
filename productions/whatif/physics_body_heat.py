"""What If 65: "What if your body heat could power a light bulb?" Every number two ways.
Not What If 41 (catching all the sunlight) or 22 (one lightning bolt for your home): this one is your own body heat,
and the twist that, kilo for kilo, you give off thousands of times more heat than the Sun.
Values:
  FOOD        2,000 kcal a day   the reference daily intake on food labels (US FDA Daily Value, 21 CFR 101.9)
                                                                                                    -- method 1
  KCAL        4,184 J            thermochemical calorie (NIST SP 811)
  MET         58.2 W/m2          1 met, a seated person at rest (ANSI/ASHRAE Standard 55, Thermal Environmental
                                 Conditions for Human Occupancy)                                    -- method 2
  SKIN        1.8 m2             the average adult body surface ASHRAE 55 uses with the met (DuBois area)
  MASS        70 kg              reference adult
  LED         10 W               one LED bulb (the assumption; ten of them = 100 W)
  PHONE       15 Wh              one phone battery (the assumption); check: 4,000 mAh x 3.85 V = 15.4 Wh
  PEOPLE      8.2 billion        world population 2024 (UN World Population Prospects 2024)
  WORLD_TWH   about 31,700 TWh   world electricity generation in 2025, derived from Ember's Global Electricity
                                 Review 2026 two ways: renewables 10,730 TWh = 33.8% -> 31,750 TWh | demand grew
                                 849 TWh = 2.8% -> 31,170 TWh. Average power 3,560-3,620 GW.
  SUN_W       3.828e26 W         solar luminosity (NASA Sun fact sheet: 382.8 x 10^24 J/s; IAU 2015 nominal value)
  SUN_KG      1.9884e30 kg       mass of the Sun (NASA Sun fact sheet: 1,988,400 x 10^24 kg)
  check for the Sun              solar constant 1,361 W/m2 (IAU 2015 nominal) over a sphere of 1 au
                                 (149,597,870,700 m, IAU 2012) = 3.828e26 W; GM_sun 1.3271244e20 m3/s2 (IAU 2015
                                 nominal) / G 6.67430e-11 (CODATA 2018) = 1.9884e30 kg. NASA's own line "mean energy
                                 production 0.1925 x 10^-3 J/kg s" is the same number.
  EARTH_KG    5.9722e24 kg       NASA Earth fact sheet (the Sun = 332,900 Earths)
Results (method 1: food | method 2: ASHRAE met):
  body heat 96.9 | 104.8 W ("about 100 W"; 8% apart, both rest values); ten 10 W LED bulbs (9.7 | 10.5);
  a day 2.32 | 2.51 kWh (2,000 kcal = 8.368 MJ = 2.324 kWh); phone charges 155 | 168 at 15 Wh ("about 150";
  151 at 15.4 Wh); 8.2 billion people 794 | 859 GW ("about 800 GW") = 22% | 24% of the world's average electricity
  (3,620 GW; "more than a fifth"); per kilogram 1.38 | 1.50 W; the Sun 0.0001925 W per kg (both ways);
  you / the Sun = 7,190 | 7,770 ("about 7,000 times", spoken "thousands of times").
"""
import math

FOOD_KCAL, KCAL_J, DAY_S = 2000.0, 4184.0, 86400.0
MET_W_M2, SKIN_M2, MASS_KG = 58.2, 1.8, 70.0
LED_W, PHONE_WH, PHONE_MAH, PHONE_V = 10.0, 15.0, 4000.0, 3.85
PEOPLE = 8.2e9
WORLD_REN_TWH, WORLD_REN_SHARE, WORLD_GROW_TWH, WORLD_GROW_SHARE = 10730.0, 0.338, 849.0, 0.028
SUN_W, SUN_KG, EARTH_KG = 3.828e26, 1.9884e30, 5.9722e24
S0, AU_M, GM_SUN, G = 1361.0, 149_597_870_700.0, 1.3271244e20, 6.67430e-11
NASA_SUN_W_KG = 0.1925e-3


def world_gw():
    """World electricity 2025 as average power, two derivations from Ember's review (GW)."""
    a = WORLD_REN_TWH / WORLD_REN_SHARE                       # 31,746 TWh
    b = WORLD_GROW_TWH / WORLD_GROW_SHARE + WORLD_GROW_TWH    # 31,170 TWh
    return a / 8.760, b / 8.760, a, b                         # TWh / 8,760 h = TW -> x1000 = GW


def sun_w_kg():
    """The Sun's heat per kilogram, two ways: NASA's luminosity / mass | the solar constant over 1 au / (GM / G)."""
    a = SUN_W / SUN_KG
    b = S0 * 4 * math.pi * AU_M ** 2 / (GM_SUN / G)
    return a, b


def _from_watts(w, sun):
    gw_a, gw_b, _, _ = world_gw()
    day_kwh = w * 24 / 1000
    return {"watts": w, "bulbs": w / LED_W, "day_kwh": day_kwh, "phones": day_kwh * 1000 / PHONE_WH,
            "world_gw": w * PEOPLE / 1e9, "world_share": w * PEOPLE / 1e9 / gw_a, "w_kg": w / MASS_KG,
            "sun_w_kg": sun, "ratio": w / MASS_KG / sun}


def method1():
    """Food: 2,000 kcal a day, all of it heat at rest; the Sun from NASA's luminosity and mass."""
    return _from_watts(FOOD_KCAL * KCAL_J / DAY_S, sun_w_kg()[0])


def method2():
    """ASHRAE 55: 1 met = 58.2 W per m2 of skin x 1.8 m2; the Sun from the solar constant and GM / G."""
    return _from_watts(MET_W_M2 * SKIN_M2, sun_w_kg()[1])


def check():
    a, b = method1(), method2()
    for k in a: assert abs(a[k] / b[k] - 1) < 0.10, (k, a[k], b[k])          # food vs met: 8% apart
    s1, s2 = sun_w_kg()
    assert abs(s1 / s2 - 1) < 0.002 and abs(s1 / NASA_SUN_W_KG - 1) < 0.002   # the Sun agrees three ways
    assert abs(FOOD_KCAL * KCAL_J / 3.6e6 - a["day_kwh"]) < 1e-9             # 8.368 MJ = 2.324 kWh
    assert abs(PHONE_MAH * PHONE_V / 1000 / PHONE_WH - 1) < 0.05              # 15.4 Wh vs 15 Wh
    g1, g2, _, _ = world_gw(); assert abs(g1 / g2 - 1) < 0.03
    assert 90 < a["watts"] < 110 and 9 < a["bulbs"] < 11 and 145 < a["phones"] < 170
    assert 780 < a["world_gw"] < 870 and 0.2 < a["world_share"] < 0.25 and 0.2 < b["world_share"] < 0.25
    assert 7000 < a["ratio"] < 8000 and 7000 < b["ratio"] < 8000
    assert 332_000 < SUN_KG / EARTH_KG < 334_000
    return a, b


if __name__ == "__main__":
    a, b = check()
    for k in a: print(f"{k:12s} {a[k]:>16,.6f} {b[k]:>16,.6f}")
    print("world GW", [round(x) for x in world_gw()], "sun W/kg", sun_w_kg(), "sun/earth", round(SUN_KG / EARTH_KG))
    print("phones at 15.4 Wh", round(a["day_kwh"] * 1000 / (PHONE_MAH * PHONE_V / 1000)))
