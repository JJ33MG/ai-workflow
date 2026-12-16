"""What If 30: a day on Earth lasts only one hour (the Earth turns once in 3,600 s). What happens at the equator?
Model: a round, rigid Earth with the equatorial radius, its mass unchanged, no air; you stand on a bathroom scale on
the equator. The scale reads your mass times what is left of gravity after the spin: g - omega^2 R.
Every number two ways:
- ground speed at the equator: 2 pi R / T, and omega R (omega = 2 pi / T); today with NASA's sidereal day and with the
  IERS / WGS84 rotation rate 7.292115e-5 rad/s;
- the spin's outward pull omega^2 R, and v^2 / R;
- gravity at the equator: GM / R^2 (round Earth), and the measured WGS84 normal gravity at the equator plus today's
  outward pull (it includes the flattening, so it is 0.16% higher);
- how much lighter: omega^2 R / g, and (T_float / T)^2;
- the day at which you float (outward pull = gravity): 2 pi sqrt(R^3 / GM), and Kepler's third law scaled from the
  Moon's own orbit (27.32 days at 384,400 km, corrected for the Moon's mass);
- your jump height at weight fraction f: h0 / f, and from the take-off speed with v^2 = 2 g h;
- at a one-hour day, how far the spin throws you if you let go: the far point of the orbit from energy and angular
  momentum (closed form), and a step-by-step simulation of the flight (RK4).
Values: NASA Earth fact sheet (equatorial radius 6,378.137 km, GM 398,600.4418 km^3/s^2, sidereal rotation 23.9345 h,
escape velocity 11.186 km/s); NASA Moon fact sheet (semi-major axis 384,400 km, sidereal period 27.3217 d, mass
0.07346e24 kg, Earth 5.9722e24 kg); WGS84 / NGA (normal gravity at the equator 9.7803253359 m/s^2, omega 7.292115e-5
rad/s); NIST (standard gravity 9.80665 m/s^2, exact); NASA (ISS: about 28,000 km/h, about 400-420 km up)."""
import math

R = 6_378_137.0                  # m, equatorial radius (NASA, WGS84)
GM = 3.986004418e14              # m^3/s^2 (NASA, WGS84)
T_SID = 23.9345 * 3600           # s, today's turn (sidereal day, NASA)
OMEGA_WGS = 7.292115e-5          # rad/s (WGS84 / IERS)
G_NORMAL_EQ = 9.7803253359       # m/s^2, measured gravity at the equator incl. today's spin (WGS84)
G_STD = 9.80665                  # NIST
V_ESC = 11_186.0                 # m/s (NASA fact sheet)
MOON_A = 384_400e3; MOON_T = 27.3217 * 86400; M_MOON, M_EARTH = 0.07346e24, 5.9722e24
ISS_KMH = 28_000; ISS_ALT = 420e3
MASS = 70.0                      # kg, the person on the scale
JUMP = 0.50                      # m, a good standing jump today
DAYS = [("24 h", T_SID), ("6 h", 6 * 3600.0), ("2 h", 2 * 3600.0), ("float", None), ("1 h", 3600.0)]

def v(T): return 2 * math.pi * R / T
def v2(T): return (2 * math.pi / T) * R
def pull(T): return (2 * math.pi / T) ** 2 * R
def pull2(T): return v(T) ** 2 / R
def g(): return GM / R ** 2
def g2(): return G_NORMAL_EQ + OMEGA_WGS ** 2 * R
def t_float(): return 2 * math.pi * math.sqrt(R ** 3 / GM)
def t_float2():  # Kepler III from the Moon: T^2 / a^3 = 4 pi^2 / (G (M + m)); scale to a = R, then remove the Moon's mass
    return MOON_T * (R / MOON_A) ** 1.5 * math.sqrt(1 + M_MOON / M_EARTH)
def lighter(T): return pull(T) / g()
def lighter2(T): return (t_float() / T) ** 2
def scale(T): return MASS * (1 - lighter(T))
def jump(T): return JUMP / (1 - lighter(T))
def jump2(T):
    u = math.sqrt(2 * g() * JUMP)  # same legs, same take-off speed
    return u ** 2 / (2 * (g() - pull(T)))
def apo(T):
    """Let go at the equator: the far point of the orbit, from energy and angular momentum."""
    vv = v(T); return R / (2 * GM / (R * vv ** 2) - 1)
def apo2(T, dt=2.0):
    """The same flight, simulated step by step (RK4, 2 s steps) until it turns back."""
    def acc(x, y):
        r3 = (x * x + y * y) ** 1.5; return -GM * x / r3, -GM * y / r3
    s = [R, 0.0, 0.0, v(T)]; rmax = R; t = 0.0
    def f(s): ax, ay = acc(s[0], s[1]); return [s[2], s[3], ax, ay]
    while True:
        k1 = f(s); k2 = f([s[i] + dt / 2 * k1[i] for i in range(4)]); k3 = f([s[i] + dt / 2 * k2[i] for i in range(4)])
        k4 = f([s[i] + dt * k3[i] for i in range(4)]); s = [s[i] + dt / 6 * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i]) for i in range(4)]
        t += dt; r = math.hypot(s[0], s[1])
        if r < rmax: return rmax, t
        rmax = r

if __name__ == "__main__":
    print(f"gravity at the equator: {g():.3f} m/s2 (round Earth, GM/R2) | {g2():.3f} (WGS84 measured + today's spin); NIST g0 {G_STD}")
    print(f"float day: {t_float():.0f} s = {t_float() / 60:.2f} min | {t_float2():.0f} s = {t_float2() / 60:.2f} min (Kepler from the Moon);"
          f" ground speed then {v(t_float()):,.0f} m/s = {v(t_float()) * 3.6:,.0f} km/h (orbit speed sqrt(GM/R) {math.sqrt(GM / R):,.0f} m/s);"
          f" ISS ~{ISS_KMH:,} km/h, at {ISS_ALT / 1e3:.0f} km sqrt(GM/r) = {math.sqrt(GM / (R + ISS_ALT)) * 3.6:,.0f} km/h")
    for name, T in DAYS:
        T = T or t_float()
        print(f"{name:>5} ({T / 3600:6.3f} h): ground {v(T):7,.1f} m/s = {v(T) * 3.6:8,.0f} km/h ({v2(T) * 3.6:8,.0f});"
              f" pull {pull(T):7.4f} m/s2 ({pull2(T):7.4f}) = {pull(T) / g():.4f} g;"
              f" lighter {lighter(T):7.2%} ({lighter2(T):7.2%}); 70 kg reads {scale(T):6.2f} kg ({MASS - scale(T):.2f} kg less);"
              + (f" jump {jump(T):.2f} m ({jump2(T):.2f})" if lighter(T) < 1 else ""))
    print(f"today, WGS84 omega: ground {OMEGA_WGS * R:.1f} m/s, pull {OMEGA_WGS ** 2 * R:.4f} m/s2")
    T = 3600.0
    print(f"1 h day: net {(pull(T) - g()):.2f} m/s2 UP = {(pull(T) - g()) / g():.2f} x today's gravity | {(lighter2(T) - 1):.2f};"
          f" ground {v(T) / V_ESC:.1%} of escape speed {V_ESC:,.0f} m/s (sqrt(2GM/R) = {math.sqrt(2 * GM / R):,.0f})")
    a1 = apo(T); a2, t2 = apo2(T)
    print(f"let go at a 1 h day: far point {a1 / 1e3:,.0f} km from the centre | simulated {a2 / 1e3:,.0f} km after {t2 / 86400:.1f} days;"
          f" = {a1 / MOON_A:.2f} x | {a2 / MOON_A:.2f} x the Moon's distance")
    print(f"latitude where you still float at a 1 h day (vertical part of the pull, omega2 R cos2(lat) = g):"
          f" {math.degrees(math.acos(math.sqrt(g() / pull(T)))):.1f} deg")
