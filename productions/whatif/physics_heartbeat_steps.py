"""What If 60: "What if every heartbeat were one step?" Every number two ways.
Not What If 19 (all the blood the heart pumps in a lifetime, litres): this one counts the beats themselves as steps.
Values:
  BEATS_DAY  100,000          "the average heart beats 100,000 times a day" (American Heart Association, heart facts;
                              NHLBI's "How the Heart Beats": a resting rate of 60 to 100 beats a minute is normal)
                                                                                                         -- method 1
  RATE       70 a minute      a resting rate inside the normal 60-100 range (NHLBI; AHA), counted minute by minute
                                                                                                         -- method 2
  LIFE       70 years         the AHA's own frame: "in a 70-year lifetime, an average human heart beats more than
                              2.5 billion times" (AHA heart facts infographic). Check: 100,000 x 365.25 x 70 = 2.56 bn.
  STEP       0.75 m           one walking step (the assumption of What If 12 and 38); check: about 2,000 steps a mile
                              (Hoeger et al. 2008, ACSM's Health & Fitness Journal 12(1)) = 0.80 m
  EQUATOR    40,075 km        2 pi x 6,378.137 km (WGS84 / NASA Earth fact sheet)
  MOON       384,400 km       mean Earth-Moon distance (NASA Moon fact sheet)
  MARATHON   42.195 km        World Athletics
  YEAR       365.25 days
Results (method 1 | method 2):
  a day 75.0 | 75.6 km (1.78 | 1.79 marathons); a year 27,394 | 27,612 km (68% | 69% of the equator);
  the Moon reached after 14.0 | 13.9 years; 70 years 2.56 | 2.58 billion beats, 1.92 | 1.93 million km,
  47.9 | 48.2 times around the Earth, 4.99 | 5.03 times the Moon's distance (2.5 times there and back).
For the viewer's choice at the end (not answered on screen): breaths, 12-20 a minute at rest (StatPearls NBK470309),
15 a minute = 21,600 a day = 16.2 km a day at the same step, so the heartbeat walk is about 4.6 times longer.
"""
BEATS_DAY, RATE, LIFE_Y, STEP_M = 100_000, 70.0, 70.0, 0.75
EQUATOR_KM, MOON_KM, MARATHON_KM, YEAR_D = 40_075.017, 384_400.0, 42.195, 365.25
BREATHS_MIN = 15.0


def method1():
    """Per day from the AHA's 100,000 beats, times the step."""
    day_km = BEATS_DAY * STEP_M / 1000
    year_km = day_km * YEAR_D
    beats = BEATS_DAY * YEAR_D * LIFE_Y
    life_km = beats * STEP_M / 1000
    return {"day_km": day_km, "marathons": day_km / MARATHON_KM, "year_km": year_km, "year_pct": 100 * year_km / EQUATOR_KM,
            "moon_years": MOON_KM / year_km, "beats": beats, "life_km": life_km, "earths": life_km / EQUATOR_KM,
            "moons": life_km / MOON_KM, "moon_back": life_km / (2 * MOON_KM)}


def method2():
    """Minute by minute at 70 beats a minute: count the steps per minute, then add up the minutes."""
    m_per_min = RATE * STEP_M
    minutes_day, minutes_year = 24 * 60, 24 * 60 * YEAR_D
    day_km = m_per_min * minutes_day / 1000
    year_km = m_per_min * minutes_year / 1000
    beats = RATE * minutes_year * LIFE_Y
    life_km = m_per_min * minutes_year * LIFE_Y / 1000
    # the Moon: minutes until the steps add up to 384,400 km, in years
    moon_years = MOON_KM * 1000 / m_per_min / minutes_year
    return {"day_km": day_km, "marathons": day_km / MARATHON_KM, "year_km": year_km, "year_pct": 100 * year_km / EQUATOR_KM,
            "moon_years": moon_years, "beats": beats, "life_km": life_km, "earths": life_km / EQUATOR_KM,
            "moons": life_km / MOON_KM, "moon_back": life_km / (2 * MOON_KM)}


def breaths_day_km():
    return BREATHS_MIN * 24 * 60 * STEP_M / 1000


def check():
    a, b = method1(), method2()
    for k in a: assert abs(a[k] / b[k] - 1) < 0.015, (k, a[k], b[k])      # 100,000 a day vs 70 a minute: 0.8% apart
    assert a["beats"] > 2.5e9 and b["beats"] > 2.5e9                       # matches the AHA's "more than 2.5 billion"
    assert 1.7 < a["marathons"] < 2 and 13.5 < a["moon_years"] < 14.5 and 4.9 < a["moons"] < 5.1
    return a, b


if __name__ == "__main__":
    a, b = check()
    for k in a: print(f"{k:12s} {a[k]:>18,.3f} {b[k]:>18,.3f}")
    print("breaths km/day", round(breaths_day_km(), 1), "ratio", round(a["day_km"] / breaths_day_km(), 1))
