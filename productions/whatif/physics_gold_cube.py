"""What If 61: "What if all the gold ever mined were melted into one cube?" Every number two ways.
Not What If 31 (every human packed into one cube, 798 m): this one is a metal, and the cube is tiny.
Values:
  GOLD_T     224,200 tonnes   total above-ground stock, end-Q3 2026 (World Gold Council, "Above-ground stock",
                              gold.org/goldhub/data/how-much-gold, updated 3 Nov 2026; source Metals Focus, Refinitiv
                              GFMS, WGC). The same page's text still says "around 222,600 tonnes ... a cube of pure gold
                              would only measure around 22.6 metres on each side" and "around two-thirds has been mined
                              since 1950": both tonnages give 22.6 m (22.64 | 22.59 m). End-2024 was about 216,265 t
                              (22.37 m).
  RHO        19.32 g/cm3      density of pure gold at 20 C (CRC Handbook of Chemistry and Physics; NIST lists the same
                              19.32 g/cm3) = 19,320 kg/m3 = 19.32 kg per litre                              -- method 1
  TROY_OZ    31.1034768 g     the troy ounce, exact by definition (NIST Handbook 44, Appendix C); one troy ounce of
                              gold is 31.1034768 / 19.32 = 1.610 cm3                                         -- method 2
  WATER      1.000 kg/L       water, rounded (0.998 kg/L at 20 C, CRC): gold is 19.3 times denser
  POOL       2,500 m3         Olympic pool 50 m x 25 m x 2 m (World Aquatics minimum depth; as in What If 31)
  COURT      23.77 m          length of a tennis court; 10.97 m wide for doubles (ITF Rules of Tennis, rule 1)
  STOREY     3.1 m            floor-to-floor height of a residential building (CTBUH height calculator)
  EIFFEL     330 m tall, first floor at 57 m, square base of 125 m (Societe d'Exploitation de la Tour Eiffel,
                              toureiffel.paris key figures)
  MINED_2025 3,672 tonnes     mine production in 2025 (WGC, Gold Demand Trends Q4 and Full Year 2025: 3,671.6 t);
                              for the note only, not in the video
Results (method 1 | method 2):
  volume 11,605 | 11,605 m3; edge of the cube 22.64 | 22.64 m (cube root | bisection on the pool count);
  4.64 | 4.64 Olympic pools; one litre of gold 19.32 kg = 19.3 litres of water;
  the cube is 95% of a tennis court's length, 7.3 storeys, 40% of the height of the Eiffel Tower's first floor.
"""
GOLD_T, GOLD_T_TEXT, GOLD_T_2024 = 224_200.0, 222_600.0, 216_265.0
RHO_G_CM3 = 19.32
TROY_OZ_G = 31.1034768
POOL_M3 = 50 * 25 * 2
COURT_L, COURT_W = 23.77, 10.97
STOREY_M = 3.1
EIFFEL_H, EIFFEL_F1, EIFFEL_BASE = 330.0, 57.0, 125.0
MINED_2025_T = 3_672.0
SINCE_1950 = 2 / 3


def method1(tonnes=GOLD_T):
    """Mass over density in SI units, then the cube root."""
    kg = tonnes * 1000
    vol = kg / (RHO_G_CM3 * 1000)                     # m3
    edge = vol ** (1 / 3)
    return {"vol_m3": vol, "edge_m": edge, "pools": vol / POOL_M3, "litre_kg": RHO_G_CM3 * 1000 / 1000,
            "court_pct": 100 * edge / COURT_L, "storeys": edge / STOREY_M, "floor_pct": 100 * edge / EIFFEL_F1}


def method2(tonnes=GOLD_T):
    """Count the troy ounces, give each its 1.61 cm3, count the pools, and find the edge by bisection
    (the cube whose volume is that many pools), without a cube root."""
    ounces = tonnes * 1e6 / TROY_OZ_G
    cm3_per_oz = TROY_OZ_G / RHO_G_CM3
    litres = ounces * cm3_per_oz / 1000
    pools = litres / (POOL_M3 * 1000)
    lo, hi = 0.0, 1000.0
    for _ in range(80):
        mid = (lo + hi) / 2
        if mid * mid * mid < pools * POOL_M3: lo = mid
        else: hi = mid
    edge = (lo + hi) / 2
    litre_kg = 1000 / cm3_per_oz * TROY_OZ_G / 1000   # ounces in a litre x grams each
    return {"vol_m3": litres / 1000, "edge_m": edge, "pools": pools, "litre_kg": litre_kg,
            "court_pct": 100 * edge / COURT_L, "storeys": edge / STOREY_M, "floor_pct": 100 * edge / EIFFEL_F1}


def check():
    a, b = method1(), method2()
    for k in a: assert abs(a[k] / b[k] - 1) < 1e-6, (k, a[k], b[k])
    assert round(a["edge_m"], 1) == 22.6 == round(method1(GOLD_T_TEXT)["edge_m"], 1)   # the WGC's own "around 22.6 metres"
    assert a["edge_m"] < COURT_L and a["edge_m"] < EIFFEL_F1 and 4.5 < a["pools"] < 5
    assert 7 <= a["storeys"] < 7.5
    return a, b


if __name__ == "__main__":
    a, b = check()
    for k in a: print(f"{k:10s} {a[k]:>14,.3f} {b[k]:>14,.3f}")
    for t in (GOLD_T_TEXT, GOLD_T_2024): print(f"{t:,.0f} t -> edge {method1(t)['edge_m']:.2f} m, pools {method1(t)['pools']:.2f}")
    v = MINED_2025_T * 1000 / (RHO_G_CM3 * 1000)
    print(f"2025 mined {MINED_2025_T:,.0f} t = {v:.0f} m3 = a cube of {v ** (1 / 3):.2f} m; {100 * MINED_2025_T / GOLD_T:.1f}% of the stock")
