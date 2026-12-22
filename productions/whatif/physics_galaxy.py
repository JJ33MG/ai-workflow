"""What If 48: driving across the Milky Way at highway speed (120 km/h). Every number two ways.

Values (official / peer-reviewed sources):
- Speed: 120 km/h, a motorway limit (assumption), non-stop, in a straight line.
- Light: c = 299,792.458 km/s (exact, SI / NIST); a light-year is the distance light travels in a Julian year of
  365.25 days of 86,400 s (IAU) = 9,460,730,472,580.8 km.
- Moon: mean distance (semi-major axis) 384,400 km (NASA Moon Fact Sheet, NSSDCA).
- Sun: 1 astronomical unit = 149,597,870.7 km exactly (IAU 2012 Resolution B2); light needs 499.004784 s for it.
- Voyager 1: reached one light-day from Earth on 18 Nov 2026, after more than 49 years of travel (NASA news release
  "NASA's Voyager 1 Makes History Reaching One Light-Day From Earth"); one light-day = c x 86,400 s = 25.9 billion km.
- Nearest star, Proxima Centauri: parallax 768.0665 mas (ESA Gaia DR3, Gaia Collaboration 2023) -> 1.3020 pc =
  4.2465 light-years (ESO gives the same 4.2465 ly). A parsec is 648,000/pi au (IAU 2015 Resolution B2).
- Centre of the Galaxy (Sagittarius A*): R0 = 8.178 kpc (GRAVITY Collaboration 2019, A&A 625, L10) = 26,670 ly;
  cross-check: R0 = 8.15 kpc from maser parallaxes (Reid et al. 2019, ApJ 885, 131).
- The disk: about 100,000 light-years across (NASA Science, "The Milky Way Galaxy").
- The Sun's orbit: circular speed at the Sun 236 km/s (Reid et al. 2019, ApJ 885, 131).
- Comparisons: a life 73.3 years (UN DESA, World Population Prospects 2024, world life expectancy at birth 2024); the
  Great Pyramid of Giza finished about 2560 BC (about 4,590 years ago in 2026; Smithsonian / Egyptian chronology);
  Homo sapiens about 300,000 years (Smithsonian Human Origins; Hublin et al. 2017, Nature 546: 289); the universe
  13.787 billion years (Planck 2018 results VI, A&A 641, A6).

Method 1 (kilometres): every distance in km, divided by 120 km/h -> hours, / 8,766 (hours in a Julian year) -> years.
Method 2 (light travel time): every distance as the time light needs for it (light-seconds, light-days, light-years),
times c / v; the car is v/c = 1.112 x 10^-7 of light speed, so it needs 8.99 million years per light-year. The two
use different data chains (km and the parsec via the au in method 1; light-time per au, light-day and pc -> ly factor
3.26156 in method 2) and must agree to 0.1%.
"""
import math

V_KMH = 120.0
C = 299_792.458                       # km/s, exact
JY_S = 365.25 * 86400                 # s
HOURS_Y = 365.25 * 24                 # 8,766 h
LY_KM = C * JY_S
AU_KM = 149_597_870.7
AU_LS = 499.004784                    # light-seconds per au (IAU)
PC_AU = 648_000 / math.pi
PC_LY = 3.26156                       # rounded factor, used only in method 2
MOON_KM = 384_400.0
LIGHT_DAY_KM = C * 86400
PROXIMA_MAS = 768.0665
R0_KPC, R0_KPC_REID = 8.178, 8.15
DISK_LY = 100_000.0
THETA0 = 236.0                        # km/s
LIFE, PYRAMID_BC, YEAR_NOW, SAPIENS, UNIVERSE = 73.3, 2560, 2026, 300_000, 13.787e9

STOPS = ["moon", "sun", "voyager", "proxima", "centre", "disk"]


def method1():
    km = {"moon": MOON_KM, "sun": AU_KM, "voyager": LIGHT_DAY_KM,
          "proxima": 1000 / PROXIMA_MAS * PC_AU * AU_KM,
          "centre": R0_KPC * 1000 * PC_AU * AU_KM, "disk": DISK_LY * LY_KM}
    yrs = {k: v / V_KMH / HOURS_Y for k, v in km.items()}
    m = {"km": km, "years": yrs, "days_moon": km["moon"] / V_KMH / 24}
    m["lap_years"] = 2 * math.pi * km["centre"] / THETA0 / JY_S
    m["sun_kmh"] = THETA0 * 3600
    m["sun_x_car"] = m["sun_kmh"] / V_KMH
    return m


def method2():
    beta = V_KMH / 3600 / C                                   # the car as a fraction of light speed
    light_s = {"moon": MOON_KM / C, "sun": AU_LS, "voyager": 86400.0,
               "proxima": 1000 / PROXIMA_MAS * PC_LY * JY_S,
               "centre": R0_KPC * 1000 * PC_LY * JY_S, "disk": DISK_LY * JY_S}
    yrs = {k: s / beta / JY_S for k, s in light_s.items()}
    m = {"beta": beta, "years": yrs, "days_moon": light_s["moon"] / beta / 86400, "years_per_ly": 1 / beta}
    m["lap_years"] = 2 * math.pi * R0_KPC * 1000 * PC_LY / (THETA0 / C)
    m["sun_kmh"] = THETA0 / C * C * 3600
    m["sun_x_car"] = THETA0 / C / beta
    return m


def comparisons(y):
    return {"lifetimes": y["sun"] / LIFE, "pyramids": y["voyager"] / (YEAR_NOW + PYRAMID_BC),
            "humanity": y["proxima"] / SAPIENS, "universe_centre": y["centre"] / UNIVERSE, "universe_disk": y["disk"] / UNIVERSE}


if __name__ == "__main__":
    a, b = method1(), method2()
    for k in STOPS:
        print(f"{k:8s} {a['km'][k]:.6e} km  {a['years'][k]:.6e} y | {b['years'][k]:.6e} y  ratio {a['years'][k] / b['years'][k]:.5f}")
        assert abs(a["years"][k] / b["years"][k] - 1) < 1e-3
    print(f"moon days {a['days_moon']:.2f} | {b['days_moon']:.2f}; months {a['days_moon'] / 30.4375:.2f}")
    print(f"years per light-year {a['years']['disk'] / DISK_LY:.4e} | {b['years_per_ly']:.4e}; v/c {b['beta']:.4e}")
    print(f"centre ly {R0_KPC * 1000 * PC_AU * AU_KM / LY_KM:.0f} | {R0_KPC * 1000 * PC_LY:.0f}; Proxima ly {1000 / PROXIMA_MAS * PC_AU * AU_KM / LY_KM:.4f}")
    print(f"lap {a['lap_years']:.4e} | {b['lap_years']:.4e}; sun {a['sun_kmh']:.0f} km/h | {b['sun_kmh']:.0f}; x car {a['sun_x_car']:.0f} | {b['sun_x_car']:.0f}")
    print("comparisons", {k: round(v, 2) for k, v in comparisons(a["years"]).items()}, "|", {k: round(v, 2) for k, v in comparisons(b["years"]).items()})
    print(f"Reid R0 cross-check: centre {R0_KPC_REID * 1000 * PC_LY * a['years']['disk'] / DISK_LY:.4e} y")
