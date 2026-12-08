"""What If 2: a ball dropped from rest at height h above the ground, no air, Earth's gravity weakening with distance
(GM/r^2, Earth not rotating, no Moon). Fall time and impact speed, two ways: the closed-form radial free fall and a
numerical integration (velocity Verlet). GM and R from NASA's Earth fact sheet."""
import math
GM = 3.986004418e14; R = 6.371e6

def exact(h):
    r0 = R + h
    v = math.sqrt(2 * GM * (1 / R - 1 / r0))
    x = R / r0
    t = math.sqrt(r0 ** 3 / (2 * GM)) * (math.sqrt(x * (1 - x)) + math.acos(math.sqrt(x)))
    return t, v

def numeric(h):
    """Velocity Verlet with a step that shrinks as the ball gets close to the ground or goes fast."""
    r, v, t = R + h, 0.0, 0.0
    a = -GM / r ** 2
    while r > R:
        dt = min(30.0, 0.002 * math.sqrt(r ** 3 / GM), 0.002 * math.sqrt(2 * h / 9.81), max(1e-5, 0.002 * (r - R) / max(abs(v), 1e-3)))
        r += v * dt + 0.5 * a * dt * dt
        na = -GM / r ** 2; v += 0.5 * (a + na) * dt; a = na; t += dt
    return t, -v

if __name__ == "__main__":
    for h in [1, 10, 100, 1e3, 1e4, 1e5, 1e6, 1e7, 1e8, 3.844e8]:
        te, ve = exact(h); tn, vn = numeric(h)
        print(f"{h:>12,.0f} m  t={te:12.2f}s ({tn:12.2f})  v={ve*3.6:10.1f} km/h ({vn*3.6:10.1f})")
