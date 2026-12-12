"""What If 17: all the ice on Earth melts. Every number two ways.
Ice volumes (land ice only; floating sea ice and ice shelves already displace their own weight of water):
- Antarctica: about 27 million km3 (Bedmap2, Fretwell et al. 2013, The Cryosphere 7:375); sea-level equivalent
  57.9 +- 0.9 m (BedMachine Antarctica, Morlighem et al. 2020, Nature Geoscience 13:132).
- Greenland: 2.99 +- 0.02 million km3, sea-level equivalent 7.42 +- 0.05 m (BedMachine v3, Morlighem et al. 2017,
  GRL 44:11051).
- Glaciers and ice caps outside the ice sheets: 158,000 +- 41,000 km3, 0.32 +- 0.08 m (Farinotti et al. 2019,
  Nature Geoscience 12:168). These three are the values IPCC AR6 WG1 (ch. 2 and 9) uses.
- Densities: glacier ice 917 kg/m3, seawater 1025 kg/m3. Ocean area 361 million km2 (NOAA). The published papers
  convert with 361.8 Gt of ice per mm of sea level (ice 916.7, seawater 1027 kg/m3).
- Average ocean depth 3,682 m (NOAA Ocean Service).
- Rise today: 4.4 mm a year, NASA's long-term rate from the satellite record since 1993 (0.44 cm/yr; NASA Sea Level
  Change portal, 2026); the ocean-mass part (melting ice and land water) about 2 mm a year (same portal).
- Heights: Statue of Liberty ground to top of pedestal 46.94 m, heel to top of head 33.86 m, ground to torch 93 m
  (US National Park Service, Statue Statistics). A 20-storey building: about 3 m a floor = 60 m (assumption).
- Great Pyramid of Giza: completed around 2560 BC, so about 4,590 years ago (shown as a timeline mark).
- City elevations (Wikipedia / Wikidata P2044): Amsterdam -2 m, London 11 m, Paris 28 m (lowest point 27 m, along
  the Seine; highest 127 m), Berlin 34 m.
Honest framing: the 66 m is a global average with the oceans kept at today's area. Real seas would rise unevenly
(the pull of the ice sheets' own mass goes away, the land under them rises slowly), and flooded land makes the ocean
a little larger. "How long" uses today's rate only: no forecast."""
import math

V_ANT, V_GRL, V_GLA = 27.0e6, 2.99e6, 0.158e6          # km3 of ice
SLE_ANT, SLE_GRL, SLE_GLA = 57.9, 7.42, 0.32           # m, published
RHO_ICE, RHO_SEA = 917.0, 1025.0
OCEAN_KM2 = 361e6
GT_PER_MM = 361.8                                      # Gt of ice for 1 mm of sea level
OCEAN_DEPTH = 3682.0
RATE_MM = 4.4                                          # mm a year, total rise today
RATE_MASS_MM = 2.0                                     # mm a year, the ocean-mass part
FLOOR_M = 3.0
LIB_PED, LIB_BODY, LIB_TORCH = 46.94, 33.86, 93.0
PYRAMID_BC = 2560
CITIES = (("Amsterdam", -2.0), ("London", 11.0), ("Paris", 28.0), ("Berlin", 34.0))

def v_total(): return V_ANT + V_GRL + V_GLA                         # km3
def cube_km(v): return v ** (1 / 3)
def naive_m(v=None):                                               # ice -> seawater volume, spread over the ocean
    v = v_total() if v is None else v
    return v * RHO_ICE / RHO_SEA / OCEAN_KM2 * 1000
def sle_m(): return SLE_ANT + SLE_GRL + SLE_GLA
def years(rate=RATE_MM): return sle_m() * 1000 / rate
def depth_share(): return sle_m() / OCEAN_DEPTH
def floors(): return sle_m() / FLOOR_M
def over_city(elev): return sle_m() - elev

if __name__ == "__main__":
    # 1. ice as cubes: the cube root, and a second way by bisection on the edge length
    for name, v in (("Antarctica", V_ANT), ("Greenland", V_GRL), ("glaciers", V_GLA), ("all", v_total())):
        lo, hi = 0.0, 1000.0
        for _ in range(60):
            mid = (lo + hi) / 2; lo, hi = (mid, hi) if mid ** 3 < v else (lo, mid)
        print(f"{name}: {v / 1e6:.3f} M km3, cube {cube_km(v):.1f} km | bisection {lo:.1f} km")
    # 2. naive rise: volume x density ratio / ocean area; second way: mass in Gt / 361.8 Gt per mm
    gt = v_total() * RHO_ICE / 1000                                # km3 x t/m3 -> Gt
    sea_km3 = gt / (RHO_SEA / 1000)                                # Gt -> km3 of seawater
    print(f"naive: {naive_m():.2f} m | via mass: {gt / 1e6:.2f} M Gt = {sea_km3 / 1e6:.2f} M km3 seawater / ocean ="
          f" {sea_km3 / OCEAN_KM2 * 1000:.2f} m; papers' 361.8 Gt/mm: {gt / GT_PER_MM / 1000:.2f} m; density ratio {RHO_ICE / RHO_SEA:.3f}")
    # 3. per ice sheet: naive from volume vs published SLE; the gap is ice that already sits below sea level
    for name, v, s in (("Antarctica", V_ANT, SLE_ANT), ("Greenland", V_GRL, SLE_GRL), ("glaciers", V_GLA, SLE_GLA)):
        n1 = naive_m(v); n2 = v * 0.9167 / GT_PER_MM / 1000         # the papers' own constants (Gt per mm)
        print(f"  {name}: volume says {n1:.2f} m | papers' constants {n2:.2f} m; published {s} m, gap {n1 - s:+.2f} m")
    print(f"published total: {sle_m():.2f} m | summed in mm {sum(x * 1000 for x in (SLE_ANT, SLE_GRL, SLE_GLA)) / 1000:.2f} m;"
          f" uncertainty +- {math.sqrt(0.9 ** 2 + 0.05 ** 2 + 0.08 ** 2):.1f} m")
    # 4. heights: floors and the Statue of Liberty; second way: water above the heel as a share of her body
    above_heel = sle_m() - LIB_PED
    print(f"floors: {floors():.1f} (3 m each) | {sle_m() / 60 * 20:.1f}; Liberty: water {above_heel:.1f} m above her heel ="
          f" {above_heel / LIB_BODY:.0%} of heel-to-head; torch {LIB_TORCH - sle_m():.0f} m above water")
    # 5. cities: water depth = rise - elevation; second way: elevation as a share of the rise
    for c, e in CITIES:
        print(f"  {c} ({e:+.0f} m): {over_city(e):.0f} m of water | {sle_m() * (1 - e / sle_m()):.0f} m")
    # 6. time: m / (mm per year); second way: stepping year by year; and with only the ocean-mass part
    lvl, y = 0.0, 0
    while lvl < sle_m(): lvl += RATE_MM / 1000; y += 1
    pyr = 2026 + PYRAMID_BC - 1
    print(f"pyramids: {pyr:,} years ago; melt time = {years() / pyr:.2f}x | {years() / (2026 + PYRAMID_BC):.2f}x")
    print(f"years at {RATE_MM} mm/yr: {years():,.0f} | stepped {y:,}; at {RATE_MASS_MM} mm/yr (ice and land water only): {years(RATE_MASS_MM):,.0f}")
    # 7. the ocean itself: share of the average depth; second way: volumes (rise x area vs depth x area)
    print(f"ocean: {depth_share():.2%} of {OCEAN_DEPTH:.0f} m | volume {sle_m() / 1000 * OCEAN_KM2 / 1e6:.1f} M km3 of"
          f" {OCEAN_DEPTH / 1000 * OCEAN_KM2 / 1e6:,.0f} M km3 = {sle_m() / 1000 * OCEAN_KM2 / (OCEAN_DEPTH / 1000 * OCEAN_KM2):.2%}")
