"""What If 66: every ant on Earth merged into one giant ant. Every number two ways.

Sources
  N_ANTS   20 x 10^15 ants (20 quadrillion, "conservatively") and
  C_MT     12 megatons of dry carbon, about 20% of human biomass, more than all wild birds and mammals together:
           Schultheiss et al. 2022, PNAS 119(40) e2201550119, "The abundance, biomass, and distribution of ants on Earth".
  DRY_OF_WET 0.30, C_OF_DRY 0.50   the same paper's own supplement: dry weight = 30% of wet weight (70% water), carbon =
           50% of dry weight. Checks: wood ants are 69.7% water (J. Exp. Biol. 2018, 221, jeb182501); Bar-On, Phillips &
           Milo 2018 (PNAS) also take carbon as 15% of an arthropod's wet weight (their public notebook).
  DRY_ANT_MG 1.24  mean dry weight of a worker over 534 species in the same paper (seen in secondary reports; its
           supplement gives the matching 0.62 mg of carbon per ant).
  HUMANS_MT  390 Mt living weight of all humans: Greenspoon et al. 2023, PNAS, "The global biomass of wild mammals".
  PEOPLE   8.2 billion (UN World Population Prospects 2024).
  The model ant is a real one: the red wood ant Formica polyctena, workers of 10.3 +- 1.0 mg with a thorax of
  3.1 +- 0.3 mm (Reinhardt, Weihmann & Blickhan 2009, J. Exp. Biol. 212:2426, N = 8).
  THORAX_SHARE 0.38  thorax as a share of the whole body (head + thorax + waist + gaster), measured by us on two side-view
           photos of the same species group: AntWeb specimen CASENT0127733 (F. lugubris, with a 1 mm scale bar: 2.2 + 2.8 +
           0.3 + 2.1 mm = 7.4 mm) and a live F. rufa worker (Wikimedia Commons). So 3.1 mm of thorax = an ant of ~8.2 mm;
           the published range for F. polyctena workers is 4.0-8.5 mm (Collingwood 1979, via AntWiki).
  HEIGHT_SHARE 1/3  height of its back above the ground as a share of body length: OUR estimate from photos of standing
           worker ants (they give about 0.3 to 0.45, depending on how high the ant stands). An assumption, not a published value.
  NECK     5,000 x body weight: what the neck joint of a field ant (Formica exsectoides) can take before it fails (Nguyen,
           Lilly & Castro 2014, J. Biomechanics).
  EMPIRE   Empire State Building 381 m to the roof, 443 m to the tip (1,250 and 1,454 ft, esbnyc.com).
  RHO      1.07 g/cm3 for a living ant (assumption: between water, 1.0, and chitin/protein, 1.3-1.4, at 70% water).
"""
import math

N_ANTS, C_MT, DRY_OF_WET, C_OF_DRY, DRY_ANT_MG = 20e15, 12.0, 0.30, 0.50, 1.24
HUMANS_MT, PEOPLE = 390.0, 8.2e9
ANT_MG, THORAX_MM, THORAX_SHARE, HEIGHT_SHARE = 10.3, 3.1, 0.38, 1 / 3
NECK, EMPIRE_ROOF, EMPIRE_TIP, RHO = 5000, 381.0, 443.0, 1.07
ANT_MM = THORAX_MM / THORAX_SHARE

# Body parts as shares of the body length (long, high, wide), read off the same two photos; ellipsoids
PARTS = {"gaster": (0.30, 0.20, 0.20), "thorax": (0.38, 0.14, 0.13), "head": (0.27, 0.15, 0.20)}
# six legs: ~8 mm long on an 8.2 mm ant; a femur of 0.27 x 0.043 of the body length, the rest 0.67 x 0.022 (cylinders)
LEG = ((0.27, 0.043), (0.67, 0.022))


def shape():
    """Volume of an ant with body length 1."""
    body = sum(math.pi / 6 * a * b * c for a, b, c in PARTS.values())
    return body + 6 * sum(l * math.pi / 4 * w * w for l, w in LEG)


def out(mt, length_m):
    kg = mt * 1e9
    longer = length_m / (ANT_MM / 1000)
    return {"alive_mt": mt, "per_person_m": N_ANTS / PEOPLE / 1e6, "of_humans_pct": 100 * mt / HUMANS_MT,
            "mean_ant_mg": kg * 1e6 / N_ANTS, "heavier": kg / (ANT_MG * 1e-6), "longer": longer,
            "length_m": length_m, "height_m": length_m * HEIGHT_SHARE}


def method1():
    """Carbon -> dry -> living weight, then the cube root of (all ants / one real wood ant)."""
    mt = C_MT / C_OF_DRY / DRY_OF_WET
    return out(mt, (mt * 1e9 / (ANT_MG * 1e-6)) ** (1 / 3) * ANT_MM / 1000)


def method2():
    """Number of ants x mean dry weight -> living weight; then the ant's own shape filled with that volume (no reference
    weight and no scaling law: the length for which the ant-shaped body holds it, by bisection)."""
    mt = N_ANTS * DRY_ANT_MG * 1e-6 / DRY_OF_WET / 1e9
    vol = mt * 1e9 / (RHO * 1000); lo, hi = 1.0, 1e5
    for _ in range(80):
        mid = (lo + hi) / 2
        if shape() * mid ** 3 < vol: lo = mid
        else: hi = mid
    return out(mt, lo)


def check():
    a, b = method1(), method2()
    for k in a: assert abs(a[k] / b[k] - 1) < 0.05, (k, a[k], b[k])
    assert round(a["alive_mt"]) == 80 and abs(a["of_humans_pct"] - 20) < 1.5     # the paper's own "20% of human biomass"
    assert 1500 < a["length_m"] < 1700 and a["height_m"] > EMPIRE_TIP
    assert a["longer"] > 10 * NECK                                              # load per leg area grows with the length
    return a, b


if __name__ == "__main__":
    a, b = check()
    print(f"model ant {ANT_MM:.2f} mm, {ANT_MG} mg; the shape at that length weighs {shape() * ANT_MM ** 3 * RHO:.1f} mg")
    for k in a: print(f"{k:14s} {a[k]:>26,.2f} {b[k]:>26,.2f}")
    L = a["longer"]
    print("length for a model ant of 7.4 / 8.5 mm at 10.3 mg:", [round(x / 1000 * L) for x in (7.4, 8.5)])
    print("length for 9.3 / 11.3 mg (1 s.d.):", [round((80e9 / (m * 1e-6)) ** (1 / 3) * ANT_MM / 1000) for m in (9.3, 11.3)])
    print("height at 0.30 / 0.45 of the length:", [round(a["length_m"] * h) for h in (0.30, 0.45)])
    print("Empire State tip is reached at a height share of", round(EMPIRE_TIP / a["length_m"], 2))
