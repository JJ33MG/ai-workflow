"""What If 73: Yellowstone erupts like its biggest time (Huckleberry Ridge, 2.08 million years ago).
Sources: volume 2,450 km3 (NPS "Super Volcanoes"; USGS Summary of Yellowstone Eruption History); Mount St. Helens 18 May 1980 about 1 km3 of ash (USGS Fact Sheet / PP 1250; NPS and an older
USGS sheet use a smaller baseline and get 6,000 to 10,000 times, so "more than two thousand times" holds for every baseline); land + water area of the USA 9.83 million km2 (US Census Bureau);
Everest 8,848.86 m (survey of Nepal and China 2020); ash model for a smaller, 330 km3 eruption: metres near by, millimetres to centimetres on the East Coast (Mastin and others 2014, USGS);
upper magma body 5 to 17 km down, 90 by 40 km (USGS), 5-15 % melt, newest estimate at most 16-20 % (USGS YVO 2023), so at least 80 % solid; chance about 1 in 730,000 a year (USGS, with their own warning
that two intervals are thin evidence).  USGS: the biggest eruption may have come in stages; we count it as one."""
import math
VOL, HELENS, USA, EVEREST, MELT, ODDS = 2450.0, 1.0, 9.83e6, 8.84886, .20, 730000
CUBE = VOL ** (1 / 3); PART = EVEREST / CUBE; TIMES = VOL / HELENS; LAYER = VOL / USA * 1e5; SOLID = 1 - MELT
def cube2(lo=1.0, hi=50.0):
    for _ in range(60): m = (lo + hi) / 2; lo, hi = (m, hi) if m * m * m < VOL else (lo, m)
    return lo
def layer2(): return 2450e9 / (9.83e6 * 1e6) * 100                          # m3 over m2, in cm
def odds2(): return 1 / (.00014 / 100)                                       # from USGS's percentage
def check(): assert abs(cube2() - CUBE) < 1e-6 and abs(layer2() / LAYER - 1) < 1e-9 and 13 < CUBE < 14 and .63 < PART < .68 and 24 < LAYER < 26 and abs(odds2() / ODDS - 1) < .03
if __name__ == "__main__": check(); print(f"cube {CUBE:.2f} km ({cube2():.2f}) | Everest {PART:.2f} of it | {TIMES:.0f}x St. Helens | {LAYER:.1f} cm ({layer2():.1f}) on the USA | {SOLID:.0%} solid | 1 in {ODDS:,} ({odds2():,.0f})")
