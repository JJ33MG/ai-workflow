"""What If 44: all the water on Earth gathered into one ball. Every number two ways.

Values (official sources):
- Water: USGS Water Science School, "How Much Water is There on Earth?" and "Where is Earth's Water?" (table "One
  estimate of global water distribution", source: Igor Shiklomanov's chapter "World fresh water resources" in Peter H.
  Gleick (editor), 1993, Water in Crisis: A Guide to the World's Fresh Water Resources, Oxford University Press):
  all water 1,386,000,000 km3 (332.5 million mi3), "a sphere about 1,385 km (860 miles) in diameter"; oceans, seas and
  bays 1,338,000,000 km3 (96.54%); ice caps, glaciers and permanent snow 24,064,000 km3 (68.7% of fresh water); fresh
  groundwater 10,530,000 km3 (30.1%); soil moisture 16,500; ground ice and permafrost 300,000; fresh lakes 91,000
  (0.26%); atmosphere 12,900; swamp water 11,470; rivers 2,120 (0.006%); biological water 1,120 km3. USGS: fresh
  surface water in rivers and lakes "about 22,300 cubic miles (93,100 cubic kilometers), about 1/150th of one percent
  of total water. Yet, rivers and lakes are the sources of most of the water people use everyday."
- Earth: mean radius 6,371.0 km, volume 108.321 x 10^10 km3 (NASA Earth Fact Sheet, NSSDCA).
- Moon: mean radius 1,737.4 km (diameter 3,474.8 km), volume 2.1958 x 10^10 km3 (NASA Moon Fact Sheet, NSSDCA).
- Texas: longest straight line north to south 801 miles (Texas Almanac, Texas State Historical Association, "Length
  and Breadth of Texas"); 1 mile = 1.609344 km exactly.
- International Space Station: orbits "at an average altitude of approximately 250 miles" (NASA), about 400 km.
- Mount Everest: 8,848.86 m (joint Nepal-China survey, 2020).

Method 1 (closed form): d = (6 V / pi)^(1/3).
Method 2 (numeric): no sphere formula; the ball is cut into 20,000 thin discs (midpoint rule, pi r(z)^2 dz with
r(z)^2 = R^2 - z^2) and the diameter is found by bisection until the sliced volume equals V. Shares are computed from
the fresh-water parts added up (method 1) and from USGS's own percentages (method 2). They must agree within 0.5%.
"""
import math

ALL_KM3 = 1.386e9
OCEAN_KM3 = 1.338e9
FRESH_PARTS = {"ice caps, glaciers, snow": 24_064_000, "fresh groundwater": 10_530_000, "soil moisture": 16_500,
               "ground ice, permafrost": 300_000, "fresh lakes": 91_000, "atmosphere": 12_900, "swamp water": 11_470,
               "rivers": 2_120, "biological water": 1_120}
ICE_SHARE_OF_FRESH = 0.687                 # USGS table: ice = 68.7% of fresh water
LAKES_FRESH, RIVERS = 91_000, 2_120
LAKES_RIVERS_SHARE_OF_FRESH = (0.26 + 0.006) / 100   # USGS table percentages
USGS_D_KM = 1385.0                         # USGS: "about 1,385 km"
EARTH_R, EARTH_V = 6371.0, 108.321e10      # NASA
MOON_R, MOON_V = 1737.4, 2.1958e10         # NASA
TEXAS_MI, MI = 801, 1.609344               # Texas Almanac
ISS_KM, ISS_MI = 400.0, 250                # NASA: about 250 miles
EVEREST_KM = 8.84886


def d_closed(v): return (6 * v / math.pi) ** (1 / 3)


def sliced_volume(d, n=20_000):
    r = d / 2; dz = d / n
    return sum(math.pi * (r * r - (-r + (i + 0.5) * dz) ** 2) * dz for i in range(n))


def d_numeric(v):
    lo, hi = 0.0, 1e5
    for _ in range(60):
        mid = (lo + hi) / 2
        lo, hi = (mid, hi) if sliced_volume(mid, 4000) < v else (lo, mid)
    return lo


def fresh1(): return sum(FRESH_PARTS.values())
def fresh2(): return FRESH_PARTS["ice caps, glaciers, snow"] / ICE_SHARE_OF_FRESH
def lr1(): return LAKES_FRESH + RIVERS
def lr2(): return fresh2() * LAKES_RIVERS_SHARE_OF_FRESH


def method1():
    d = d_closed(ALL_KM3); f = fresh1(); lr = lr1()
    return {"d": d, "earth_x": 2 * EARTH_R / d, "earth_share": ALL_KM3 / (4 / 3 * math.pi * EARTH_R ** 3),
            "moon_x": 2 * MOON_R / d, "moon_share": ALL_KM3 / (4 / 3 * math.pi * MOON_R ** 3),
            "texas_km": TEXAS_MI * MI, "iss_x": d / ISS_KM,
            "fresh": f, "fresh_share": f / ALL_KM3, "d_fresh": d_closed(f),
            "lr": lr, "lr_share": lr / ALL_KM3, "d_lr": d_closed(lr), "everest_x": d_closed(lr) / EVEREST_KM,
            "ocean_share": OCEAN_KM3 / ALL_KM3}


def method2():
    d = d_numeric(ALL_KM3); f = fresh2(); lr = lr2()
    return {"d": d, "earth_x": 2 * EARTH_R / d, "earth_share": ALL_KM3 / EARTH_V,
            "moon_x": 2 * MOON_R / d, "moon_share": ALL_KM3 / MOON_V,
            "texas_km": TEXAS_MI * 1609.344 / 1000, "iss_x": d / (ISS_MI * MI),
            "fresh": f, "fresh_share": f / ALL_KM3, "d_fresh": d_numeric(f),
            "lr": lr, "lr_share": lr / ALL_KM3, "d_lr": d_numeric(lr), "everest_x": d_numeric(lr) / EVEREST_KM,
            "ocean_share": 0.9654}


def check():
    a, b = method1(), method2()
    # the ISS height is "about 250 miles" / "about 400 km" (both rounded, 0.6% apart): 1% there, 0.5% everywhere else
    bad = {k: (a[k], b[k]) for k in a if abs(a[k] / b[k] - 1) > (0.01 if k == "iss_x" else 0.005)}
    assert not bad, bad
    return a, b


if __name__ == "__main__":
    a, b = check()
    print(f"sliced-volume test: d=1000 -> {sliced_volume(1000):.6e} vs pi/6 d^3 {math.pi / 6 * 1e9:.6e}")
    print(f"all water {ALL_KM3:.4g} km3: ball {a['d']:,.1f} | {b['d']:,.1f} km (USGS: about {USGS_D_KM:,.0f})")
    print(f"oceans {a['ocean_share']:.2%} | {b['ocean_share']:.2%}")
    print(f"Texas {a['texas_km']:,.0f} km: ball {a['d'] / a['texas_km']:.2f}x | {b['d'] / b['texas_km']:.2f}x")
    print(f"Earth {2 * EARTH_R:,.0f} km: {a['earth_x']:.2f}x | {b['earth_x']:.2f}x across; share of volume {a['earth_share']:.4%} | {b['earth_share']:.4%}")
    print(f"Moon {2 * MOON_R:,.1f} km: {a['moon_x']:.2f}x | {b['moon_x']:.2f}x across; {a['moon_share']:.2%} | {b['moon_share']:.2%} of its volume"
          f" (1/{1 / a['moon_share']:.1f})")
    print(f"ISS {ISS_KM:.0f} km: ball top {a['iss_x']:.2f}x | {b['iss_x']:.2f}x higher")
    print(f"fresh {a['fresh']:,.0f} | {b['fresh']:,.0f} km3 = {a['fresh_share']:.2%} | {b['fresh_share']:.2%};"
          f" ball {a['d_fresh']:.1f} | {b['d_fresh']:.1f} km")
    print(f"lakes+rivers {a['lr']:,.0f} | {b['lr']:,.0f} km3 = {a['lr_share']:.5%} | {b['lr_share']:.5%}"
          f" (1/{1 / a['lr_share'] / 100:.0f} of one percent); ball {a['d_lr']:.1f} | {b['d_lr']:.1f} km = {a['everest_x']:.2f} | {b['everest_x']:.2f} Everests;"
          f" {ALL_KM3 / a['lr']:,.0f}x less than all water")
