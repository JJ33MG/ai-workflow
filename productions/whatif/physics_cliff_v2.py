"""What If 45 in the new style: the numbers the film adds to physics_cliff_miranda.py, each two ways.
- the fall after 1 s and after 60 s from the top of the cliff: (1) constant g at the top, (2) RK4 with g = GM / r^2
- how big Uranus stands in Miranda's sky: (1) asin(R / d), (2) sampled sight lines that just miss the planet.
  Uranus: equatorial radius 25,559 km (NASA NSSDCA Uranus Fact Sheet); Miranda's orbit: 129.9 thousand km (NASA NSSDCA Uranian
  Satellite Fact Sheet).
- speed halfway down the cliff: energy | RK4."""
import math
from physics_cliff_miranda import *
R_U, ORBIT = 25_559e3, 129.9e6
def drop1(t): return .5 * g_at(R + H) * t * t
def run(t_end=None, h_end=None, dt=.01):
    r, v, t = R + H, 0.0, 0.0; f = lambda r_, v_: (-v_, g_at(r_))
    while (t_end is None or t < t_end - 1e-9) and (h_end is None or r - R > h_end):
        k1 = f(r, v); k2 = f(r + dt / 2 * k1[0], v + dt / 2 * k1[1]); k3 = f(r + dt / 2 * k2[0], v + dt / 2 * k2[1]); k4 = f(r + dt * k3[0], v + dt * k3[1])
        r += dt / 6 * (k1[0] + 2 * k2[0] + 2 * k3[0] + k4[0]); v += dt / 6 * (k1[1] + 2 * k2[1] + 2 * k3[1] + k4[1]); t += dt
    return dict(fall=R + H - r, v=v, t=t)
ONE, MIN = drop1(1), drop1(60)
DIA = 2 * math.degrees(math.asin(R_U / ORBIT))
def dia2():
    lo, hi = 0.0, math.pi / 2
    for _ in range(60):
        a = (lo + hi) / 2; miss = ORBIT * math.sin(a) > R_U; lo, hi = (lo, a) if miss else (a, hi)
    return 2 * math.degrees(lo)
HALF_V = math.sqrt(2 * GM * (1 / (R + H / 2) - 1 / (R + H)))
assert abs(run(1)["fall"] / ONE - 1) < .01 and abs(run(60)["fall"] / MIN - 1) < .01 and abs(dia2() - DIA) < .01 and abs(run(h_end=H / 2)["v"] / HALF_V - 1) < .005
if __name__ == "__main__":
    print(f"after 1 s {ONE * 100:.2f} | {run(1)['fall'] * 100:.2f} cm; after 60 s {MIN:.1f} | {run(60)['fall']:.1f} m; Uranus {DIA:.2f} | {dia2():.2f} deg = {DIA / .53:.0f} x the full Moon (0.53 deg)")
    print(f"halfway {HALF_V * 3.6:.0f} | {run(h_end=H / 2)['v'] * 3.6:.0f} km/h; top weight {70 * g_at(R + H) / G0:.2f} kg; Earth after 60 s without air {.5 * G0 * 3600 / 1e3:.1f} km")
