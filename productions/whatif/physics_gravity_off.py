"""What If 56: "What if gravity switched off for five seconds?" Every number two ways.
Gravity (of the Earth, the Moon and the Sun) is gone for T = 5 s, then back. Everything keeps the speed it had and moves
in a straight line (Newton's first law); nothing else changes (the Earth stays in one piece, the ground keeps turning).
Values (sources):
  R_EQ      6,378,137 m          Earth's equatorial radius, WGS 84 (NGA TR8350.2)
  OMEGA     7.292115e-5 rad/s    Earth's rotation rate, WGS 84 / IERS Conventions 2010            -- method 2 speed
  DAY_SID   86,164.0989 s        stellar day (rotation relative to the stars), IERS Conventions 2010 -- method 1 speed
  Speed at the equator: 2 pi R / day = 465.1 m/s | omega R = 465.1 m/s. In 5 s: 2,325 m = 2.3 km in a straight line.
  C_SOUND   343 m/s              speed of sound in dry air at 20 C (331.3 m/s x sqrt(293.15/273.15), ISO 9613-1 basis)
            -> 465 m/s = 1.36x the speed of sound.
  Rise above the ground: the ground keeps turning under you, you go straight on, so the ground curves away below you.
            Method 1 (geometry): sqrt(R^2 + (v T)^2) - R = 0.424 m. Method 2 (kinematics, rotating frame): the
            centripetal acceleration omega^2 R = 0.0339 m/s^2 no longer pulls you round: 1/2 omega^2 R T^2 = 0.424 m.
            Both: about 42 cm, less than half a metre, while you travelled 2.3 km.
  Air       Air is held down by gravity and pushed up by its own pressure; the two balance exactly (hydrostatic balance,
            dp/dz = -rho g). With gravity off, only the push is left: every parcel of air accelerates upward at g.
            Method 1: g0 = 9.80665 m/s^2 (CGPM 1901, NIST) -> 1/2 g T^2 = 122.6 m, 49 m/s after 5 s.
            Method 2: the pressure gradient itself, -(1/rho) dp/dz at 5 km in the US Standard Atmosphere 1976 (pressure
            from the layer formula at geometric 4.9 and 5.1 km, rho = p M / (R* T)) -> 9.79 m/s^2 -> 122.4 m.
            Valid for air away from the ground: at the ground the air cannot rise until air from above has left, and
            that news travels at the speed of sound (1.7 km in 5 s), so the estimate is for the sky 2-8 km up. An ideal
            fluid, no friction: an estimate. Statue of Liberty 93 m, ground to torch (US National Park Service: 305 ft 1 in).
  Moon      MOON_R 384,400 km mean distance, MOON_V 1.022 km/s mean orbital speed (NASA Moon fact sheet).
            In 5 s it moves 5.11 km. It leaves its curved path by 1/2 a T^2:
            Method 1: a = v^2 / r = 2.72e-3 m/s^2 -> 3.4 cm. Method 2: a = G (M_E + M_M) / r^2 with GM_E =
            3.986004418e14 m^3/s^2 (IERS 2010) and M_M / M_E = 0.0123000371 (IAU 2009) -> 2.73e-3 m/s^2 -> 3.4 cm.
  Back      Gravity returns: you are 0.424 m above the ground and still drifting up at omega^2 R T = 0.17 m/s.
            g at the equator 9.780 m/s^2 (WGS 84 normal gravity 9.7803253359 m/s^2), of which omega^2 R is already
            part. Method 1 (energy): v = sqrt(u^2 + 2 g h) = 2.9 m/s. Method 2: small time steps until you hit the
            ground. A drop like stepping off a chair (from 0.43 m the free-fall speed is 2.9 m/s).
Assumptions: gravity off for exactly 5 s everywhere, then back; the Earth holds together; equator, standing still.
"""
import math

R_EQ, OMEGA, DAY_SID = 6_378_137.0, 7.292115e-5, 86_164.0989
T = 5.0
C_SOUND = 331.3 * math.sqrt(293.15 / 273.15)
G0, G_EQ = 9.80665, 9.7803253359
MOON_R, MOON_V = 384_400e3, 1022.0
GM_E, MOON_RATIO = 3.986004418e14, 0.0123000371
LIBERTY = (305 + 1 / 12) * 0.3048

# US Standard Atmosphere 1976, lowest layer
R_STAR, M_AIR, R0, T0, LAPSE, P0 = 8.31432, 0.0289644, 6_356_766.0, 288.15, -0.0065, 101_325.0


def ussa(zg):
    """pressure (Pa) and temperature (K) at geometric height zg (m), troposphere."""
    h = R0 * zg / (R0 + zg)
    t = T0 + LAPSE * h
    return P0 * (t / T0) ** (-G0 * M_AIR / (R_STAR * LAPSE)), t


def method1():
    v = 2 * math.pi * R_EQ / DAY_SID
    d = v * T
    rise = math.sqrt(R_EQ ** 2 + d ** 2) - R_EQ
    air = 0.5 * G0 * T ** 2
    a_moon = MOON_V ** 2 / MOON_R
    u = v ** 2 / R_EQ * T                       # upward drift relative to the ground at t = 5 s
    land = math.sqrt(u ** 2 + 2 * G_EQ * rise)
    return dict(v=v, dist=d, mach=v / C_SOUND, rise=rise, air=air, air_v=G0 * T, moon_d=MOON_V * T,
                moon_off=0.5 * a_moon * T ** 2, land=land)


def method2():
    v = OMEGA * R_EQ
    d = v * T
    ac = OMEGA ** 2 * R_EQ
    rise = 0.5 * ac * T ** 2
    z1, z2 = 4_900.0, 5_100.0
    (p1, t1), (p2, t2) = ussa(z1), ussa(z2)
    pm, tm = ussa(5_000.0)
    rho = pm * M_AIR / (R_STAR * tm)
    a_air = -(p2 - p1) / (z2 - z1) / rho
    a_moon = GM_E * (1 + MOON_RATIO) / MOON_R ** 2
    # time steps: start at rise, moving up at u, gravity G_EQ back (net, the rotation already inside it)
    h, u, dt = rise, ac * T, 1e-5
    while h > 0:
        u -= G_EQ * dt; h += u * dt
    return dict(v=v, dist=d, mach=v / C_SOUND, rise=rise, air=0.5 * a_air * T ** 2, air_v=a_air * T,
                moon_d=MOON_V * T, moon_off=0.5 * a_moon * T ** 2, land=abs(u), a_air=a_air)


def check():
    a, b = method1(), method2()
    for k in ("v", "dist", "mach", "rise", "air", "air_v", "moon_d", "moon_off", "land"):
        assert abs(a[k] / b[k] - 1) < 0.01, (k, a[k], b[k])
    assert a["rise"] < 0.5 and a["air"] > LIBERTY
    return a, b


if __name__ == "__main__":
    a, b = check()
    for k in a: print(f"{k:10s} {a[k]:>14,.4f} {b[k]:>14,.4f}")
    print("a_air", b["a_air"], "liberty", LIBERTY, "c_sound", C_SOUND)
