"""What If 39: never cutting your hair. Every number two ways.

Values (medical sources):
- Growth: scalp hair grows about 1 cm a month, steadily, for 3 to 5 years (anagen); then a brief catagen and a 2-4 month
  telogen, when the old hair is shed; of about 150,000 scalp hairs 90% are in anagen; 50 to 100 hairs are shed a day
  (Wolfram LJ 2003, "Human hair: a unique physicochemical composite", J Am Acad Dermatol 48(6 Suppl):S106-14, quoted in
  Harvard BioNumbers BNID 114257).
- Count and cycle: most people have about 100,000 scalp hairs; anagen lasts 2 to 8 years, catagen 4 to 6 weeks, telogen
  2 to 3 months; each follicle goes through 10 to 30 cycles in its lifetime; shedding 100-150 telogen hairs a day is
  normal (Harrison S, Bergfeld W 2009, "Diffuse hair loss: its triggers and management", Cleveland Clinic Journal of
  Medicine 76(6):361-367).
- Life: 73.3 years, world life expectancy at birth 2024 (UN DESA, World Population Prospects 2024).
- Comparisons: a FIBA basketball court is 28 m long (FIBA Official Basketball Rules); Mount Everest 8,848.86 m (Nepal-
  China survey 2020); the International Space Station orbits about 400 km up (NASA); longest hair ever measured 5.627 m,
  Xie Qiuping, 8 May 2004 (Guinness World Records). Your height: 1.70 m (an assumption, a round adult height).

Model: 100,000 hairs (the lower, Cleveland Clinic number; Wolfram's 150,000 would make every total 1.5x larger), 1 cm a
month, a typical anagen of 4 years (middle of Wolfram's 3-5), the longest 8 years (Cleveland Clinic), catagen 5 weeks,
telogen 3 months. A year = 365.25 days, a month = a twelfth of it.

Method 1 (continuum): length = rate x time; all hairs together = hairs x share growing x rate x time, with Wolfram's
measured share of 90% growing. Method 2 (follicle by follicle): 100,000 follicles, each with its own random start in
its cycle, simulated day by day over a life: every growing day adds 1/365.25 of 12 cm; a hair is shed at the end of
telogen. What is grown, what is on the head at the end and how many fall out a day are counted, not assumed. The two
must agree within a few percent (method 2's growing share comes from the cycle, 92%, not from Wolfram's 90%).
"""
import numpy as np

RATE_CM_MONTH = 1.0                    # Wolfram 2003
RATE_CM_YEAR = 12 * RATE_CM_MONTH
HAIRS = 100_000                        # Cleveland Clinic J Med 2009
ANAGEN_SHARE = 0.90                    # Wolfram 2003
ANAGEN_TYP, ANAGEN_MAX, ANAGEN_MIN = 4.0, 8.0, 2.0   # years: Wolfram 3-5 (middle), CCJM 2-8
CATAGEN_Y, TELOGEN_Y = 5 / 52.18, 0.25
LIFE = 73.3                            # UN WPP 2024
YEAR_D = 365.25
HEIGHT = 1.70                          # m, assumption
COURT, EVEREST, ISS, RECORD = 28.0, 8848.86, 400.0, 5.627   # m, m, km, m
RULER = 30.0                           # cm, a school ruler


def method1():
    m = {}
    m["per_day_mm"] = RATE_CM_YEAR * 10 / YEAR_D
    m["naive_m"] = RATE_CM_YEAR * LIFE / 100
    m["max_m"] = RATE_CM_YEAR * ANAGEN_MAX / 100
    m["typ_m"] = RATE_CM_YEAR * ANAGEN_TYP / 100
    m["min_m"] = RATE_CM_YEAR * ANAGEN_MIN / 100
    m["all_day_m"] = HAIRS * ANAGEN_SHARE * RATE_CM_YEAR / YEAR_D / 100
    m["all_year_km"] = HAIRS * ANAGEN_SHARE * RATE_CM_YEAR / 100 / 1000
    m["all_life_km"] = m["all_year_km"] * LIFE
    cyc = ANAGEN_TYP + CATAGEN_Y + TELOGEN_Y
    m["cycles"] = LIFE / cyc
    m["shed_day"] = HAIRS / (cyc * YEAR_D)
    # on the head at one moment: growing hairs are on average half-grown, resting ones full length
    g = ANAGEN_TYP / cyc
    m["on_head_km"] = HAIRS * (g * m["typ_m"] / 2 + (1 - g) * m["typ_m"]) / 1000
    m["on_head_share"] = m["on_head_km"] / m["all_life_km"]
    return m


def method2(seed=39, days=None):
    """Follicle by follicle, day by day (in whole days; numpy over the 100,000 follicles)."""
    rng = np.random.default_rng(seed)
    a_d, c_d, t_d = (round(x * YEAR_D) for x in (ANAGEN_TYP, CATAGEN_Y, TELOGEN_Y))
    cyc = a_d + c_d + t_d
    days = days or round(LIFE * YEAR_D)
    phase0 = rng.integers(0, cyc, HAIRS)          # where each follicle starts in its cycle
    per_day = RATE_CM_YEAR / YEAR_D / 100         # m a day
    # growing days of a follicle from day 0 to `days`: whole cycles plus the growing part of the last one
    def grown_days(ph0, n):
        full, rest = (ph0 + n) // cyc, (ph0 + n) % cyc
        upto = full * a_d + np.minimum(rest, a_d)            # growing days since the follicle's own cycle 0 began
        before = np.minimum(ph0, a_d)                        # growing days before day 0
        return upto - before
    gd = grown_days(phase0, days)
    total_km = gd.sum() * per_day / 1000
    end = (phase0 + days) % cyc
    length_now = np.minimum(end, a_d) * per_day               # hair on the head at the end (resting hairs at full length)
    on_head_km = length_now.sum() / 1000
    sheds = ((phase0 + days) // cyc - phase0 // cyc).sum()   # a hair falls out at each cycle end
    per_day_sheds = sheds / days
    one_year = grown_days(phase0, round(YEAR_D)).sum() * per_day / 1000
    one_day = grown_days(phase0, 1).sum() * per_day
    growing_share = (end < a_d).mean()
    # one follicle, never shed: the naive length (sum of daily growth, day by day)
    naive_m = np.full(round(LIFE * YEAR_D), per_day).sum()
    return {"all_life_km": total_km, "on_head_km": on_head_km, "shed_day": per_day_sheds, "all_year_km": one_year,
            "all_day_m": one_day, "growing_share": growing_share, "naive_m": naive_m, "max_m": a_d * per_day * ANAGEN_MAX / ANAGEN_TYP,
            "cycles": days / cyc, "on_head_share": on_head_km / total_km}


if __name__ == "__main__":
    m1, m2 = method1(), method2()
    print(f"growth: {RATE_CM_MONTH} cm/month = {RATE_CM_YEAR} cm/year = {m1['per_day_mm']:.3f} mm/day; ruler {RULER:.0f} cm in"
          f" {RULER / RATE_CM_YEAR:.1f} years")
    for k, unit in (("naive_m", "m"), ("all_day_m", "m"), ("all_year_km", "km"), ("all_life_km", "km"), ("on_head_km", "km"),
                    ("on_head_share", ""), ("shed_day", "/day"), ("cycles", "")):
        a, b = m1[k], m2[k]
        print(f"{k:>14}: {a:,.3f} {unit} (method 1) | {b:,.3f} {unit} (method 2)  diff {b / a - 1:+.1%}")
        assert abs(b / a - 1) < 0.05, k
    print(f"method 2 growing share {m2['growing_share']:.3f} (cycle) vs {ANAGEN_SHARE} (Wolfram)")
    print(f"naive {m1['naive_m']:.2f} m = {m1['naive_m'] / HEIGHT:.1f}x a {HEIGHT} m person")
    print(f"longest: {ANAGEN_MAX:.0f} y x {RATE_CM_YEAR:.0f} cm = {m1['max_m']:.2f} m | {m2['max_m']:.2f} m; typical {ANAGEN_TYP:.0f} y"
          f" {m1['typ_m']:.2f} m; shortest {ANAGEN_MIN:.0f} y {m1['min_m']:.2f} m; naive / longest {m1['naive_m'] / m1['max_m']:.1f}x;"
          f" record {RECORD} m = {RECORD / m1['max_m']:.1f}x the longest normal")
    print(f"a day: {m1['all_day_m']:.1f} m vs basketball court {COURT:.0f} m ({m1['all_day_m'] / COURT:.2f}x)")
    print(f"a year: {m1['all_year_km']:.2f} km vs Everest {EVEREST / 1000:.2f} km ({m1['all_year_km'] * 1000 / EVEREST:.2f}x)")
    for nm, m in (("method 1", m1), ("method 2", m2)):
        print(f"a life ({nm}): {m['all_life_km']:.0f} km = {m['all_life_km'] / ISS:.2f}x the ISS orbit ({ISS:.0f} km)")
    print(f"cycles per follicle in a life: {m1['cycles']:.1f} (CCJM: 10-30); shed {m1['shed_day']:.0f}/day (Wolfram 50-100)")
    print(f"on the head at once: {m1['on_head_km']:.1f} km = {m1['on_head_share']:.1%} | {m2['on_head_km']:.1f} km = {m2['on_head_share']:.1%};"
          f" fell out: {1 - m2['on_head_share']:.0%}")
    print(f"sensitivity: 150,000 hairs (Wolfram): life {m1['all_life_km'] * 1.5:.0f} km; anagen 3-5 y changes the length on the head"
          f" and the shed rate, not the life total")
