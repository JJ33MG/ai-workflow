"""What If 63: "One fluffy white cloud weighs as much as a hundred elephants." How much one ordinary fair-weather
(cumulus) cloud weighs, and why it does not fall. Every number two ways (method 1 | method 2).
Values:
  SIDE       1 km              a typical fair-weather cumulus taken as 1 km x 1 km x 1 km. USGS Water Science School,
                               "How Much Does a Cloud Weigh?": "A 1 cubic kilometer (km3) cloud contains 1 billion cubic
                               meters"; the estimate is Peggy LeMone's (NCAR), GLOBE Scientists' Blog "Watching Clouds"
                               (globe.gov; seen as a search excerpt only, the page itself could not be opened here)
  LWC        0.5 g/m3          liquid water in a cumulus cloud: "a density of about 0.5 gram per cubic meter" (USGS, same
                               page); LeMone: "0.5 gram per cubic meter times 1,000,000,000 cubic meter = 500,000,000
                               grams or 500,000 kilograms". USGS: "1,000,000,000 x 0.5 = 500,000,000 grams ... about
                               500,000 kilograms or 1.1 million pounds (about 551 tons)".
  TSP        5 mL              one metric teaspoon (US teaspoon 4.93 mL, NIST Handbook 44 Appendix C); water 1 g/mL
  ELEPHANT   5,000 kg          African bush elephant: "between 4,500 kg and 6,100 kg" (Britannica, "How much does an
                               elephant weigh?"); LeMone's own comparison uses about 100 elephants
  B747_LB    987,000 lb        Boeing 747-8 maximum take-off weight, 987,000 lb (447,696 kg): Boeing's figure as quoted
                               in Wikipedia "Boeing 747-8" (Boeing's own page NOT read here)
  R_DROP     10 micrometres    radius of a typical cloud droplet (Stull, Practical Meteorology, ch. 7: sample
                               "R = 10 um"; US National Weather Service lesson: a cloud droplet is 0.02 mm across)
  MU         1.8e-5 Pa s       dynamic viscosity of air near 15-20 C (Sutherland's law gives 1.73e-5 at 275 K)
  STULL_K    1.19e8 /(m s)     Stull, Practical Meteorology 7.6.1.1: cloud droplets fall at w = k R^2 -> 1.2 cm/s at 10 um
  ISA        International Standard Atmosphere (ICAO Doc 7488 / US Standard Atmosphere 1976): sea level 288.15 K,
             101,325 Pa, 1.225 kg/m3, lapse rate 6.5 K per km, R = 287.053 J/(kg K), g = 9.80665 m/s2
  BURJ       828 m             Burj Khalifa (Council on Tall Buildings and Urban Habitat)
Results (method 1 | method 2):
  cloud volume 1e9 m3 (1 km3 x 1e9 | 1000 x 1000 x 1000 cubes of 1 m)
  water 500,000 kg = 500 t (volume x LWC | 1.1 million lb x 0.45359237 = 498,952 kg, USGS's rounded pounds)
  half a gram = 0.10 teaspoon (metric 5 mL | US 4.93 mL -> 0.10)
  elephants 100 (at 5,000 kg) | 82-111 over Britannica's range 4,500-6,100 kg
  Boeing 747-8 full: 447.7 t (lb x 0.45359237 | Wikipedia's kg) -> the cloud is 1.12 of them: "more than a full jumbo"
  droplet fall speed 1.21 cm/s (Stokes: 2 r^2 g (rho_w - rho_air) / (9 mu)) | 1.19 cm/s (Stull's k R^2)
  time to sink 1 km: 23.0 h | 23.3 h ("almost a day")
  air density at 2 km: 1.0065 kg/m3 (ISA pressure, then ideal gas) | 1.0065 (ISA density power law from 1.225)
  air in the same cubic kilometre: 1.0065 billion kg = 1.0 million tonnes; 2,013 times the water (both methods)
"""
import math

SIDE_M = 1000.0
LWC_G = 0.5
USGS_LB, USGS_SHORT_TONS = 1.1e6, 551
LB = 0.45359237
TSP_ML, TSP_US_ML = 5.0, 4.92892
ELEPHANT, ELEPHANT_LO, ELEPHANT_HI = 5000.0, 4500.0, 6100.0
B747_LB, B747_KG_WIKI = 987_000, 447_696
R_DROP = 10e-6
MU, RHO_W, G = 1.8e-5, 1000.0, 9.80665
STULL_K = 1.19e8
T0, P0, RHO0, LAPSE, R_AIR = 288.15, 101325.0, 1.225, 0.0065, 287.053
CLOUD_ALT = 2000.0
BURJ = 828.0


def rho_air_1(h=CLOUD_ALT):
    """ISA: temperature and pressure at height h, then the ideal gas law."""
    T = T0 - LAPSE * h
    p = P0 * (T / T0) ** (G / (LAPSE * R_AIR))
    return p / (R_AIR * T)


def rho_air_2(h=CLOUD_ALT):
    """ISA density power law straight from the sea-level density."""
    return RHO0 * (1 - LAPSE * h / T0) ** (G / (LAPSE * R_AIR) - 1)


def stokes(r=R_DROP, mu=MU):
    return 2 * r * r * G * (RHO_W - rho_air_1()) / (9 * mu)


def stull(r=R_DROP):
    return STULL_K * r * r


def sutherland(T):
    return 1.458e-6 * T ** 1.5 / (T + 110.4)


def method1():
    vol = (SIDE_M / 1000) ** 3 * 1e9                # km3 -> m3
    water = vol * LWC_G / 1000                      # kg
    v = stokes()
    air = vol * rho_air_1()
    return {"vol": vol, "water_kg": water, "tsp": LWC_G / TSP_ML, "elephants": water / ELEPHANT, "b747_kg": B747_LB * LB,
            "jets": water / (B747_LB * LB), "v": v, "fall_h": SIDE_M / v / 3600, "rho_air": rho_air_1(), "air_kg": air,
            "ratio": air / water}


def method2():
    n = int(SIDE_M) * int(SIDE_M) * int(SIDE_M)     # count the 1 m cubes
    water_count = n * LWC_G / 1000
    water = USGS_LB * LB                            # USGS's pounds back to kilograms
    assert abs(water_count / water - 1) < 0.005
    v = stull()
    air = n * rho_air_2()
    return {"vol": float(n), "water_kg": water, "tsp": LWC_G / TSP_US_ML, "elephants": water / ELEPHANT, "b747_kg": float(B747_KG_WIKI),
            "jets": water / B747_KG_WIKI, "v": v, "fall_h": SIDE_M / v / 3600, "rho_air": rho_air_2(), "air_kg": air,
            "ratio": air / water_count}


def check():
    a, b = method1(), method2()
    for k in a:
        assert abs(a[k] / b[k] - 1) < 0.03, (k, a[k], b[k])
    assert abs(USGS_SHORT_TONS * 2000 * LB / a["water_kg"] - 1) < 0.005          # USGS "about 551 tons" (short tons)
    # the claims in the narration
    assert a["water_kg"] == 500_000                                               # "five hundred tonnes"
    assert 0.095 < a["tsp"] < 0.105                                               # "a tenth of a teaspoon"
    assert a["elephants"] == 100 and 80 < a["water_kg"] / ELEPHANT_HI and a["water_kg"] / ELEPHANT_LO < 112
    assert 1.05 < a["jets"] < 1.2                                                 # "more than a fully loaded jumbo jet"
    assert SIDE_M > BURJ                                                          # "taller than the Burj Khalifa"
    for v in (a["v"], b["v"], stokes(mu=sutherland(T0 - LAPSE * CLOUD_ALT))):
        assert 0.0095 < v < 0.0135                                                # "about one centimetre a second"
        assert 20 < SIDE_M / v / 3600 < 29                                        # "almost a day" to sink one kilometre
    assert 0.99e9 < a["air_kg"] < 1.02e9                                          # "a million tonnes" of air
    assert 1950 < a["ratio"] < 2050                                               # "two thousand times more"
    return a, b


if __name__ == "__main__":
    a, b = check()
    for k in a: print(f"{k:10s} {a[k]:.6g} | {b[k]:.6g}")
    print("stokes with Sutherland viscosity at 2 km:", round(stokes(mu=sutherland(275.15)) * 100, 2), "cm/s")
