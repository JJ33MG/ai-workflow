"""What If 41: catching all the sunlight that hits Earth. Every number two ways.

Values (sources):
- Sunlight at the top of the atmosphere: total solar irradiance 1,360.8 +/- 0.5 W/m2 at the 2008 solar minimum, measured
  by SORCE/TIM (NASA) (Kopp G, Lean JL 2011, "A new, lower value of total solar irradiance: Evidence and climate
  significance", Geophys Res Lett 38, L01706); rounded 1,361 W/m2, the IAU 2015 nominal value (Resolution B3).
- Earth: volumetric mean radius 6,371.0 km (NASA Earth Fact Sheet, NSSDCA).
- Humanity's energy: total energy supply 592 EJ in 2024, a record, +2% (Energy Institute, Statistical Review of World
  Energy 2025; the 2026 edition puts 2025 just over 600 EJ: sensitivity below).
- People: 8.16 billion in 2024 (UN DESA, World Population Prospects 2024).
- Food: 2,000 kcal a day, the reference intake on nutrition labels (US FDA Daily Value; EU 1169/2011 uses 2,000 kcal too);
  1 kcal = 4.184 kJ (thermochemical calorie, NIST SP 811).
- Solar panels: about 70 countries have "excellent conditions" where long-term average PV output exceeds 4.5 kWh per kWp
  per day (World Bank / ESMAP / Solargis 2020, "Global Photovoltaic Power Potential by Country"); the Sahara is among the
  highest (> 5.5 kWh/kWp a day, satellite PV yields, ACP 2020 preprint), so 4.5 is cautious. Module power: 200 W per
  m2 at standard test conditions (1,000 W/m2, IEC 61215), i.e. a 20%-efficient module (commercial modules today are
  about 20-23%, Fraunhofer ISE Photovoltaics Report). Panel area only, no spacing between rows, and the panels'
  electricity is set equal to ALL of humanity's energy supply (a generous target: much of today's supply is lost as heat
  in power plants and engines).
- Comparisons: Spain 505,990 km2 (INE, Spain's statistics office); Sahara about 9.2 million km2 (Encyclopaedia
  Britannica); an old incandescent light bulb 100 W.

Method 1 (formulas): power = S x pi R^2 (the disc Earth shows the Sun); humanity's power = energy a year / seconds a
year; time = humanity's year / sunlight power; panel area = yearly energy in kWh / (yield kWh/kWp a year x kWp per m2).
Method 2 (numbers by brute force): the sunlit half of a sphere of radius R cut into 0.1-degree cells, each catching
S x cos(angle to the Sun) x its own area, summed; the year of humanity's energy is poured in second by second (minute
steps) until the sunlight caught matches it; food and humanity in watt-hours a day instead of joules a second; the panel
area from the average power in W divided by the average W per m2 a module gives over 24 hours.
"""
import math
import numpy as np

S = 1361.0                    # W/m2, Kopp & Lean 2011 / IAU 2015
R = 6371.0e3                  # m, NASA Earth Fact Sheet
E_YEAR_EJ = 592.0             # EJ in 2024, Energy Institute Statistical Review 2025
E_YEAR_2025_EJ = 600.0        # "just over 600 EJ" in 2025 (Statistical Review 2026): sensitivity only
PEOPLE = 8.16e9               # UN WPP 2024
KCAL_DAY, KCAL_J = 2000.0, 4184.0
YIELD_DAY = 4.5               # kWh per kWp a day, World Bank/Solargis "excellent" threshold
KWP_M2 = 0.200                # kWp per m2 of module (20% at 1,000 W/m2)
SPAIN_KM2, SAHARA_KM2, BULB_W = 505_990.0, 9.2e6, 100.0
YEAR_S = 365.25 * 86400


def method1():
    m = {}
    m["disc_km2"] = math.pi * R ** 2 / 1e6
    m["sun_w"] = S * math.pi * R ** 2
    m["human_w"] = E_YEAR_EJ * 1e18 / YEAR_S
    m["ratio"] = m["sun_w"] / m["human_w"]
    m["minutes"] = E_YEAR_EJ * 1e18 / m["sun_w"] / 60
    m["food_w"] = KCAL_DAY * KCAL_J / 86400
    m["per_person_w"] = m["human_w"] / PEOPLE
    m["person_food_x"] = m["per_person_w"] / m["food_w"]
    m["sun_per_person_w"] = m["sun_w"] / PEOPLE
    m["bulbs_m2"] = S / BULB_W
    kwh = E_YEAR_EJ * 1e18 / 3.6e6
    m["area_km2"] = kwh / (YIELD_DAY * 365.25 * KWP_M2) / 1e6
    m["side_km"] = math.sqrt(m["area_km2"])
    m["spain_x"] = m["area_km2"] / SPAIN_KM2
    m["sahara_share"] = m["area_km2"] / SAHARA_KM2
    return m


def method2(step_deg=0.1):
    m = {}
    # the sunlit hemisphere, Sun overhead at lat 0, lon 0: cell area R^2 cos(lat) dlat dlon, light S cos(lat) cos(lon)
    d = math.radians(step_deg)
    lat = np.radians(np.arange(-90 + step_deg / 2, 90, step_deg))
    lon = np.radians(np.arange(-90 + step_deg / 2, 90, step_deg))
    cl = np.cos(lat)
    area = (R ** 2) * cl * d * d                      # per lon cell, for each lat row
    m["disc_km2"] = float((area[:, None] * cl[:, None] * np.cos(lon)[None, :]).sum()) / 1e6
    m["sun_w"] = S * m["disc_km2"] * 1e6
    # humanity: per day in watt-hours, then back to watts
    wh_day = E_YEAR_EJ * 1e18 / 3600 / 365.25
    m["human_w"] = wh_day / 24
    m["ratio"] = m["sun_w"] / m["human_w"]
    # pour sunlight in minute by minute until a year of humanity's energy is there
    need, got, minutes = E_YEAR_EJ * 1e18, 0.0, 0
    while got < need:
        got += m["sun_w"] * 60; minutes += 1
    m["minutes"] = minutes - (got - need) / (m["sun_w"] * 60)
    m["food_w"] = KCAL_DAY * 1.162222 / 24             # 1 kcal = 1.162222 Wh (4,184 J / 3,600)
    m["per_person_w"] = wh_day / PEOPLE / 24
    m["person_food_x"] = m["per_person_w"] / m["food_w"]
    m["sun_per_person_w"] = m["sun_w"] / PEOPLE
    m["bulbs_m2"] = S / BULB_W
    w_m2 = KWP_M2 * 1000 * YIELD_DAY / 24              # average W per m2 of module over day and night
    m["area_km2"] = m["human_w"] / w_m2 / 1e6
    m["side_km"] = m["area_km2"] ** 0.5
    m["spain_x"] = m["area_km2"] / SPAIN_KM2
    m["sahara_share"] = m["area_km2"] / SAHARA_KM2
    return m


if __name__ == "__main__":
    m1, m2 = method1(), method2()
    for k in ("disc_km2", "sun_w", "human_w", "ratio", "minutes", "food_w", "per_person_w", "person_food_x",
              "sun_per_person_w", "area_km2", "side_km", "spain_x", "sahara_share"):
        a, b = m1[k], m2[k]
        print(f"{k:>16}: {a:,.4g} (method 1) | {b:,.4g} (method 2)  diff {b / a - 1:+.3%}")
        assert abs(b / a - 1) < 0.01, k
    print(f"sunlight {m1['sun_w'] / 1e15:,.0f} PW = {m1['sun_w'] / 1e12:,.0f} TW; humanity {m1['human_w'] / 1e12:.2f} TW")
    print(f"each m2 facing the Sun: {S:.0f} W = {m1['bulbs_m2']:.1f} old 100 W bulbs")
    print(f"a year of humanity in {m1['minutes']:.1f} min; with 2025 (600 EJ): {m1['minutes'] * E_YEAR_2025_EJ / E_YEAR_EJ:.1f} min")
    print(f"food {m1['food_w']:.1f} W; each person uses {m1['per_person_w']:,.0f} W = {m1['person_food_x']:.1f}x food;"
          f" sunlight per person {m1['sun_per_person_w'] / 1e6:.1f} MW = {m1['sun_per_person_w'] / m1['food_w']:,.0f}x food")
    print(f"panels: {m1['area_km2']:,.0f} km2, a square {m1['side_km']:.0f} km on a side = {m1['spain_x']:.2f}x Spain,"
          f" {m1['sahara_share']:.1%} of the Sahara, {m1['area_km2'] * 1e6 / (math.pi * R ** 2):.2%} of the disc")
    print(f"sensitivity: 5.5 kWh/kWp/day (Sahara) -> {m1['area_km2'] * YIELD_DAY / 5.5:,.0f} km2;"
          f" 600 EJ -> {m1['area_km2'] * E_YEAR_2025_EJ / E_YEAR_EJ:,.0f} km2")
