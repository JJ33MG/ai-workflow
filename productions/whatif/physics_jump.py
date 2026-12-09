"""What If 8: the same jump on every world. Take-off speed from a 0.5 m jump on Earth, v0 = sqrt(2 g h); then on each
body, two ways:
- height: (1) uniform gravity h = v0^2 / 2g; (2) energy with gravity weakening with height (Newton):
  v0^2/2 = GM (1/R - 1/(R+h))  ->  h = R v0^2 / (v_esc^2 - v0^2); escape when v0 >= v_esc = sqrt(2GM/R);
- hang time (up and down): (1) uniform gravity 2 v0 / g; (2) the radial motion integrated step by step (velocity
  Verlet, inverse-square), and for the inverse-square case also the closed-form radial Kepler time (as physics_drop.py).
The value shown is the inverse-square one (it only differs for the tiny bodies).
Values: NASA planetary fact sheets (GM and equatorial radius; their "surface gravity" is GM/R_eq^2: Earth 9.80,
Moon 1.62, Mars 3.71, Jupiter 24.79 at the 1-bar cloud level, Pluto 0.62); Deimos: GM 9.62e4 m3/s2 (JPL, Jacobson
2010) and mean radius 6.2 km (NASA); it is irregular and spins, so its numbers are rounded in the video; Bennu: OSIRIS-REx, Scheeres et al. 2019
(GM 4.892 m3/s2) and Lauretta et al. 2019 (mean radius 245 m)."""
import math
# name: (GM m3/s2, radius m)
BODIES = {
    "Earth": (3.986004e14, 6.378137e6),
    "Jupiter": (1.26686534e17, 7.1492e7),
    "Mars": (4.28284e13, 3.3962e6),
    "Moon": (4.9028e12, 1.7381e6),
    "Pluto": (8.696e11, 1.188e6),
    "Deimos": (9.62e4, 6.2e3),
    "Bennu": (4.892, 245.0),
}
H_EARTH = 0.5
def g(name): GM, R = BODIES[name]; return GM / R ** 2
V0 = math.sqrt(2 * g("Earth") * H_EARTH)

def flat(name): return V0 ** 2 / (2 * g(name)), 2 * V0 / g(name)
def vesc(name): GM, R = BODIES[name]; return math.sqrt(2 * GM / R)
def height(name):
    GM, R = BODIES[name]; ve2 = 2 * GM / R
    return math.inf if V0 * V0 >= ve2 else R * V0 * V0 / (ve2 - V0 * V0)
def hang_closed(name):
    """Time to fall from rest at R+h to R (closed form, radial Kepler), doubled."""
    GM, R = BODIES[name]; h = height(name)
    if h == math.inf: return math.inf
    r0 = R + h; x = R / r0
    return 2 * math.sqrt(r0 ** 3 / (2 * GM)) * (math.sqrt(x * (1 - x)) + math.acos(math.sqrt(x)))
def hang_numeric(name, n=200000):
    GM, R = BODIES[name]
    if V0 >= vesc(name): return math.inf, None
    r, v, t = R, V0, 0.0; dt = flat(name)[1] / n * (1 + 3 * height(name) / R); top = R
    a = -GM / r ** 2
    while True:
        r += v * dt + 0.5 * a * dt * dt; na = -GM / r ** 2; v += 0.5 * (a + na) * dt; a = na; t += dt; top = max(top, r)
        if r <= R and v < 0: return t - (R - r) / abs(v), top - R

if __name__ == "__main__":
    print(f"take-off speed {V0:.3f} m/s = {V0 * 3.6:.1f} km/h  (Earth g = {g('Earth'):.3f})")
    for nm in BODIES:
        hf, tf = flat(nm); hn = height(nm); th, (tn, top) = hang_closed(nm), hang_numeric(nm)
        print(f"{nm:8s} g={g(nm):8.4f}  v_esc={vesc(nm):9.3f} m/s  height {hf:10.2f} m (flat) {hn:10.2f} m (Newton; sim {top if top is not None else math.inf:10.2f})"
              f"  hang {tf:9.2f} s (flat) {th:9.2f} s (closed) {tn:9.2f} s (sim)")
    print("Bennu: leaves for good at", f"{math.sqrt(V0 ** 2 - vesc('Bennu') ** 2):.3f} m/s far away; escape speed {vesc('Bennu') * 100:.1f} cm/s")
