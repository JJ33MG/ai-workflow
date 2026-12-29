"""What If 70: shrunk to the size of a red blood cell, surfing your own blood.
Sources (read as search excerpts of the pages, 29 Dec 2026):
  red cell 7.5 um across                      OpenStax (Red Blood Cell Size and Dimensions); PMC10890884 gives about 8 um
  ascending aorta 26.7 mm men, 25.5 women      SCMR normal values, 2025 update (PMC12159681): MRI mean of the two, 26.1 mm
  peak speed in it 1.28 m/s                    Doppler, healthy people (PubMed 1570726); MRI 1.07 m/s for ages 21-39 (PMC5702593)
  capillary 4-10 um                            StatPearls, Histology, Blood Vascular System (NBK553217)
  speed aorta / capillary 30 / 0.026 cm/s      OpenStax Biology 2e, 40.4;   25 cm/s / 1 mm/s   OpenStax College Physics 2e, 12.4
  neutrophil 12-15 um                          StatPearls, Histology, White Blood Cell (NBK563148); 10-12 um OpenStax A&P 18.4
  5 L of blood, 5 L a minute at rest           StatPearls NBK470455 (cardiac output)
  you 1.70 m; New York - Washington DC great circle from the coordinates of both city halls
Method 1 scales lengths by you / red cell; method 2 counts body lengths (time and distance in 'yous')."""
import math
YOU, RBC, AORTA, V, V_LOW = 1.70, 7.5e-6, (26.7e-3 + 25.5e-3) / 2, 1.28, 1.07; NEUT = (12e-6, 15e-6); SLOW = (30 / .026, 25 / .1); BLOOD, FLOW = 5.0, 5.0
K = YOU / RBC
def gc(a, b, R=6371.0088):
    (p, l), (q, m) = [(math.radians(x), math.radians(y)) for x, y in (a, b)]; return 2 * R * math.asin(math.sqrt(math.sin((q - p) / 2) ** 2 + math.cos(p) * math.cos(q) * math.sin((m - l) / 2) ** 2))
def gc2(a, b, R=6371.0088):
    f = lambda p, l: (math.cos(math.radians(p)) * math.cos(math.radians(l)), math.cos(math.radians(p)) * math.sin(math.radians(l)), math.sin(math.radians(p))); return R * math.acos(sum(x * y for x, y in zip(f(*a), f(*b))))
NYC, DC = (40.7128, -74.0060), (38.8951, -77.0364)
WIDE = AORTA * K / 1000; WIDE2 = AORTA / RBC * YOU / 1000
FEEL = V * K / 1000; FEEL2 = (V / RBC) * YOU / 1000; FEEL_LOW = V_LOW * K / 1000
NY_DC = gc(NYC, DC); TRIP = NY_DC / FEEL; TRIP_LOW = NY_DC / FEEL_LOW
BIG = tuple(n / RBC for n in NEUT); LAP = BLOOD / FLOW * 60; LAPS = 86400 / LAP; LAPS2 = FLOW * 1440 / BLOOD
def check():
    assert abs(WIDE / WIDE2 - 1) < 1e-9 and abs(FEEL / FEEL2 - 1) < 1e-9 and abs(NY_DC / gc2(NYC, DC) - 1) < 1e-6 and LAPS == LAPS2
    assert 5.7 < WIDE < 6.1 and 1.05 < TRIP < TRIP_LOW < 1.4
if __name__ == "__main__":
    check(); print(f"scale {K:,.0f}x | aorta {WIDE:.2f} km | feels {FEEL:.0f} ({FEEL_LOW:.0f}) km/s | NY-DC {NY_DC:.0f} km in {TRIP:.2f}-{TRIP_LOW:.2f} s | white cell {BIG[0]:.1f}-{BIG[1]:.1f}x | slower {SLOW} | lap {LAP:.0f} s | {LAPS:.0f} laps a day")
