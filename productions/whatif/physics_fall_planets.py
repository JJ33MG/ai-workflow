"""What If 52: "What if you fell off a ten-storey roof on every planet?" Impact speed and fall time, no air, two ways.
(Not physics_jump.py: What If 8 is the same jump on every world; this is a fall of 30 m and the impact.)
Method 1: uniform gravity with the listed surface gravity: v = sqrt(2 g h), t = sqrt(2 h / g).
Method 2: Newton's inverse-square gravity from GM and the radius, the fall from R + h to R integrated step by step
          (velocity Verlet); the impact speed also from energy, v^2 = 2 GM (1/R - 1/(R+h)).
Values:
  H        30 m                 a ten-storey roof (about 3 m per storey)
  Moon     g 1.62 m/s2; GM 4,902.8 km3/s2, equatorial radius 1,738.1 km      (NASA Moon fact sheet)
  Mars     g 3.71 m/s2 (equator); GM 42,828 km3/s2, equatorial radius 3,396.2 km  (NASA Mars fact sheet)
  Earth    g 9.80665 m/s2 (CODATA 2018 standard gravity, quoted on the NASA Earth fact sheet);
           GM 398,600.4 km3/s2, equatorial radius 6,378.137 km (NASA Earth fact sheet; WGS 84)
  Jupiter  g 24.79 m/s2 at the 1-bar cloud level, equator; GM 126,686,534 km3/s2, equatorial radius 71,492 km
           (NASA Jupiter fact sheet). Jupiter has no solid ground: below the clouds you keep falling.
  Sun      g 274.0 m/s2 at the photosphere; GM 132,712e6 km3/s2, radius 695,700 km (NASA Sun fact sheet; IAU 2015 B3)
  Comparisons: 50 km/h town speed limit and 130 km/h motorway limit (France / most EU countries, national codes);
  80 km/h country road (France, Code de la route R413-2); Shinkansen E5 top service speed 320 km/h (JR East);
  Burj Khalifa 828 m tall (CTBUH). 1 m/s = 3.6 km/h; 1 mph = 1.609344 km/h (NIST).
Assumptions: no air (on Earth air slows a 30 m fall only a few per cent; on Jupiter and the Sun there is no surface:
the cloud tops and the visible surface are used), you start from rest, gravity at the equator.
"""
import math

H = 30.0
G_LISTED = {"Moon": 1.62, "Mars": 3.71, "Earth": 9.80665, "Jupiter": 24.79, "Sun": 274.0}
BODIES = {  # GM m3/s2, radius m
    "Moon": (4.9028e12, 1.7381e6),
    "Mars": (4.2828e13, 3.3962e6),
    "Earth": (3.986004e14, 6.378137e6),
    "Jupiter": (1.26686534e17, 7.1492e7),
    "Sun": (1.32712e20, 6.957e8),
}
ORDER = ["Earth", "Moon", "Mars", "Jupiter", "Sun"]
BURJ, SHINKANSEN, MOTORWAY, TOWN, COUNTRY, MPH = 828.0, 320.0, 130.0, 50.0, 80.0, 1.609344


def m1(name):
    g = G_LISTED[name]; return math.sqrt(2 * g * H), math.sqrt(2 * H / g)


def m2(name, n=20000):
    GM, R = BODIES[name]
    r, v, t = R + H, 0.0, 0.0
    a = -GM / r ** 2
    dt = m1(name)[1] / n
    while r > R:
        r_new = r + v * dt + 0.5 * a * dt * dt
        a_new = -GM / r_new ** 2
        v_new = v + 0.5 * (a + a_new) * dt
        if r_new <= R:                       # interpolate the last step to the ground
            f = (r - R) / (r - r_new); t += f * dt; v = v + f * (v_new - v); break
        r, v, a, t = r_new, v_new, a_new, t + dt
    v_energy = math.sqrt(2 * GM * (1 / R - 1 / (R + H)))
    return -v, t, v_energy


def kmh(name): return m1(name)[0] * 3.6
def secs(name): return m1(name)[1]
def earth_equiv(name): return H * G_LISTED[name] / G_LISTED["Earth"]   # same impact energy on Earth, from height


def check():
    for name in ORDER:
        v1, t1 = m1(name); v2, t2, ve = m2(name)
        print(f"  {name:8s} v {v1 * 3.6:7.1f} | {v2 * 3.6:7.1f} | energy {ve * 3.6:7.1f} km/h   t {t1:5.2f} | {t2:5.2f} s"
              f"   g {G_LISTED[name]:7.3f} | GM/R2 {BODIES[name][0] / BODIES[name][1] ** 2:7.3f}")
        for a, b in ((v1, v2), (v1, ve), (t1, t2)): assert abs(b / a - 1) < 0.01, name
    e1 = earth_equiv("Sun"); GMs, Rs = BODIES["Sun"]; GMe, Re = BODIES["Earth"]
    e2 = H * (GMs / Rs ** 2) / (GMe / Re ** 2)
    print(f"  Sun 30 m = Earth from {e1:.0f} | {e2:.0f} m (Burj Khalifa {BURJ:.0f} m)")
    assert abs(e2 / e1 - 1) < 0.01


if __name__ == "__main__":
    check()
    for n in ORDER:
        print(f"{n}: {kmh(n):.0f} km/h ({kmh(n) / MPH:.0f} mph), {secs(n):.2f} s, like falling {earth_equiv(n):.1f} m on Earth")
