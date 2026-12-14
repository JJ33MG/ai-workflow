"""What If 23: "What if you followed one ray of light out of the Sun's core?" Every number computed two ways.
Values:
  R_SUN   695,700 km         IAU 2015 Resolution B3 nominal solar radius (NASA Sun fact sheet)
  F_RZ    0.70               top of the radiative zone at 70% of the radius (NASA/Marshall "The Solar Interior":
                             core = inner 25%, radiative zone 25%-70%, convection zone the outer 30%)
  ELL     1 mm               round mean free path (step between bounces) for the headline;
  ELL_IN  0.01 cm, ELL_OUT 0.3 cm  NASA Sun-Earth Day 2007 "Ancient Sunlight" (S. Odenwald): the free path grows from
                             0.01 cm at the core to 0.3 cm near the top; most careful answers 10,000-170,000 years
                             (Mitalas & Sills 1992, ApJ 401, 759: ~170,000 years; NASA Sun facts page: about 170,000
                             years from the core to the top of the convection zone)
  C       299,792,458 m/s    speed of light (SI)
  AU      149,597,870.7 km   IAU 2012 Resolution B2
  LY      9.4607e15 m        light year (Julian year x c)
  GC      8.178 kpc = 26,670 ly  distance to the centre of the Milky Way (GRAVITY Collaboration 2019, A&A 625, L10)
  History (years before 2026): Great Pyramid of Giza completed c. 2560 BC (Britannica) -> ~4,600; first writing,
          Sumerian cuneiform c. 3200 BC (Britannica) -> ~5,200; last mammoths on Wrangel Island until ~4,000 years ago
          (Vartanyan et al. 1993, Nature 362, 337; mainland Siberia ~10,000 years ago and earlier).
Random walk: N steps of fixed length l end on average sqrt(N) * l from the start, so getting R away takes N = (R/l)^2
steps, a zigzag path of N*l = R^2/l, and a time t = R^2/(l*c). Second method: NASA's shells, the free path growing from
0.1 mm at the centre to 3 mm at the top (even in log), solved as a first-passage time and checked with a Monte Carlo walk.
"""
import math
import numpy as np

R_SUN, F_RZ, C, AU, LY, JY = 695_700e3, 0.70, 299_792_458.0, 149_597_870_700.0, 9.4607e15, 365.25 * 86400
R = F_RZ * R_SUN                      # 487,000 km: centre to the top of the radiative zone
ELL, ELL_IN, ELL_OUT = 1e-3, 1e-4, 3e-3
GC_LY = 8178 * 3.0857e16 / LY         # 26,670 ly
NOW = 2026
PYRAMID, WRITING, MAMMOTH = NOW + 2560, NOW + 3200, 4000      # years ago
RANGE = (10_000, 170_000)             # NASA Sun-Earth Day 2007 / Mitalas & Sills 1992 / NASA Sun facts


def steps(r=R, l=ELL): return (r / l) ** 2
def path_m(r=R, l=ELL): return r * r / l
def walk_s(r=R, l=ELL): return r * r / (l * C)
def walk_years(r=R, l=ELL): return walk_s(r, l) / JY
def straight_s(r=R): return r / C
def light_s(): return AU / C


def ell_profile(x):
    """Free path at fraction x of the radiative-zone radius: 0.1 mm at the centre growing evenly in log to 3 mm."""
    return ELL_IN * (ELL_OUT / ELL_IN) ** x


def _shell_time(prof, Rr, n=200_000):
    """Mean time (in units of length / c) for a walker starting at the centre to reach radius Rr, when the step length is
    prof(r / Rr). Each step of length l moves <r^2> by l^2 in a time l/c, so the walk spreads like D(r) = l(r) c / 6, and the
    mean first-passage time from the centre (dT/dr = -(6 / r^2) * integral_0^r s^2 / l(s) ds / c) is
    T = integral_0^Rr (6 / r^2) integral_0^r s^2 / l(s) ds dr / c. Constant l gives back Rr^2 / (l c)."""
    x = (np.arange(n) + 0.5) / n; r = x * Rr; dr = Rr / n
    inner = np.cumsum(r * r / prof(x) * dr)
    return float(np.sum(6 * inner / (r * r) * dr))


def shells_years():
    """Second method, the shells of NASA's page: the free path grows from 0.1 mm at the centre to 3 mm at the top."""
    return _shell_time(ell_profile, R) / C / JY


def mc_steps(radius, trials, seed=1, dims=3):
    """Monte Carlo: unit steps in random directions until the walker is `radius` steps from the start."""
    rng = np.random.default_rng(seed)
    pos = np.zeros((trials, dims)); n = np.zeros(trials); alive = np.ones(trials, bool)
    while alive.any():
        k = alive.sum(); v = rng.normal(size=(k, dims)); v /= np.linalg.norm(v, axis=1)[:, None]
        pos[alive] += v; n[alive] += 1
        alive[alive] = np.linalg.norm(pos[alive], axis=1) < radius
    return n.mean()


def mc_shells(scale=1200.0, trials=400, seed=7):
    """Monte Carlo of the same varying free path, shrunk: the zone is `scale` core-steps across (the real one is 4.87e12)
    and the step grows 30x outward. Returns simulated time / _shell_time; time ~ R^2, so the check carries over."""
    rng = np.random.default_rng(seed)
    pos = np.zeros((trials, 3)); t = np.zeros(trials); alive = np.ones(trials, bool)
    while alive.any():
        k = alive.sum(); v = rng.normal(size=(k, 3)); v /= np.linalg.norm(v, axis=1)[:, None]
        x = np.linalg.norm(pos[alive], axis=1) / scale
        l = (ELL_OUT / ELL_IN) ** np.minimum(x, 1)       # step in units of the core step
        pos[alive] += v * l[:, None]; t[alive] += l
        alive[alive] = np.linalg.norm(pos[alive], axis=1) < scale
    return t.mean() / _shell_time(lambda x: (ELL_OUT / ELL_IN) ** x, scale, 20000)


if __name__ == "__main__":
    print(f"radiative zone top R = {R / 1e3:,.0f} km ({F_RZ:.0%} of {R_SUN / 1e3:,.0f} km)")
    # 1. steps: (R/l)^2 | Monte Carlo of the square law (3D, unit steps): mean steps to get 10, 30, 100 steps away
    print(f"steps at 1 mm: {steps():.3e} | log10 = 2*log10({R / ELL:.3e}) = {2 * math.log10(R / ELL):.2f}")
    for rad, tr in ((10, 4000), (30, 1500), (100, 300)):
        print(f"  MC 3D: {rad} steps away takes {mc_steps(rad, tr):,.0f} steps (rule: {rad * rad:,})")
    print(f"  MC 2D drunk: 10 m away takes {mc_steps(10, 4000, 3, 2):,.0f} one-metre steps; 100 m: {mc_steps(100, 200, 4, 2):,.0f}")
    # 2. zigzag path: N*l | R^2/l, in light years, vs the galactic centre
    print(f"path {steps() * ELL / 1e3:.3e} km | {path_m() / 1e3:.3e} km = {path_m() / LY:,.0f} ly; galactic centre {GC_LY:,.0f} ly")
    # 3. time: R^2/(l c) | path / c | steps x (l/c)
    print(f"walk at 1 mm: {walk_years():,.0f} y | {path_m() / C / JY:,.0f} y | {steps() * ELL / C / JY:,.0f} y; straight: {straight_s():.2f} s")
    for l in (ELL_OUT, 2.5e-3, ELL, 0.15e-3, ELL_IN):
        print(f"  step {l * 1e3:.2f} mm -> {walk_years(l=l):,.0f} years")
    print(f"  steps giving the published range: {walk_s() * ELL / (RANGE[0] * JY) * 1e3:.2f} mm -> 10,000 y,"
          f" {walk_s() * ELL / (RANGE[1] * JY) * 1e3:.3f} mm -> 170,000 y")
    # 4. second method: shells with the free path growing 0.1 -> 3 mm | Monte Carlo of the same profile (shrunk)
    sh = shells_years()
    print(f"constant 1 mm through the shell formula: {_shell_time(lambda x: np.ones_like(x) * ELL, R) / C / JY:,.0f} y (= {walk_years():,.0f})")
    print(f"shells 0.1->3 mm: {sh:,.0f} years | Monte Carlo of the same walk / formula = {mc_shells():.3f} (shrunk 1200 core steps, 400 walkers)")
    # 5. comparisons
    wy = walk_years()
    print(f"vs written history ({WRITING:,} y): {wy / WRITING:.1f}x; pyramid {PYRAMID:,} y ago; mammoths until {MAMMOTH:,} y ago")
    print(f"start of the walk: {NOW - wy:,.0f} (1 mm) | {NOW - RANGE[0]:,} to {NOW - RANGE[1]:,} (range)")
    # 6. last leg: au / c | 8 min x 60 + s
    ls = light_s(); print(f"surface to Earth {ls:.1f} s = {int(ls // 60)} min {ls % 60:.0f} s | {AU / 1e3 / 299_792.458:.1f} s")
