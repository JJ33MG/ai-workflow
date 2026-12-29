"""What If 56 v2, one extra fact on top of physics_gravity_off.py: you were in the air (a jump) when gravity switched off.
  JUMP    0.40 m   an ordinary standing jump: how high it would have carried you in normal gravity (assumption, said on screen)
  Leaving the ground at v0 = sqrt(2 g h) = 2.8 m/s; gravity goes off at that very moment, so v0 never fades (Newton 1).
  Up after 5 s: v0 T + the 0.42 m the ground curves away.  Then g returns: still moving up, over the top, and down.
  Method 1: energy. Method 2: time steps, with air drag (person falling feet first, terminal speed 55-60 m/s: m 75 kg, CdA 0.35 m2).
  Not included: the air's own push (near the ground the air is still, news from above comes at the speed of sound)."""
import math
from physics_gravity_off import method1, G_EQ, T
JUMP = 0.40; V0 = math.sqrt(2 * G_EQ * JUMP); _a = method1(); UP0 = _a["v"] ** 2 / 6_378_137.0 * T
RISE = V0 * T + _a["rise"]; U = V0 + UP0; TOP = RISE + U * U / (2 * G_EQ); LAND = math.sqrt(U * U + 2 * G_EQ * RISE)
def steps(cda=0.35, m=75.0, rho=1.2, dt=1e-5):
    h, u, t, w = 0.0, V0, 0.0, 7.292115e-5 ** 2 * 6_378_137.0
    while t < T: u += w * dt; h += u * dt; t += dt
    up = h
    while h > 0: u -= (G_EQ + .5 * rho * cda / m * u * abs(u)) * dt; h += u * dt; t += dt
    return up, -u, t - T
if __name__ == "__main__":
    print("v0", V0, "up", RISE, "top", TOP, "land", LAND, LAND * 3.6, "km/h"); 
    for a in ((0.0,), (.35,), (.7,)): r = steps(*a); print("steps CdA", a, "up", r[0], "land", r[1] * 3.6, "km/h", "after", r[2], "s")
    r0, r = steps(0.0), steps(); assert abs(r0[0] / RISE - 1) < .01 and abs(r0[1] / LAND - 1) < .01 and abs(r[1] / LAND - 1) < .05
