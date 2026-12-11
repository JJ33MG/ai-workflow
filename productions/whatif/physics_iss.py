"""What If 14: a coin dropped from the International Space Station. Every number two ways.
Earth: GM 3.986004418e14 m3/s2, mean radius 6,371 km, g0 9.80665 m/s2 (NASA Earth fact sheet, NIST). ISS: about
400-420 km up, about 7.66 km/s, about 92-93 minutes a lap, about 16 laps a day (NASA ISS facts and figures); here a
circular orbit 420 km up, no air drag, Earth not spinning (speeds relative to the Earth's centre).
Coin: 1 euro, 7.50 g, 23.25 mm wide, 2.33 mm thick (European Central Bank); it is copper alloys (nickel brass ring,
cupronickel/nickel core), so for melting copper values (CRC Handbook: c 0.385 J/gK, melts 1,085 C, latent heat
205 J/g), checked against iron (0.449 J/gK, 1,538 C, 247 J/g) and aluminium (0.897 J/gK, 660 C, 397 J/g).
Comparisons: a rifle bullet about 940 m/s (5.56 mm NATO, M855), an airliner about 900 km/h (cruise), the fastest
recorded pitch 105.8 mph = 47.3 m/s (Aroldis Chapman, 2010, MLB Statcast), Amsterdam-Paris great circle."""
import math

GM, R, G0 = 3.986004418e14, 6.371e6, 9.80665
H = 420e3
r0 = R + H
COIN_KG, COIN_D = 7.5e-3, 23.25e-3
BULLET, PLANE_KMH, PITCH = 940.0, 900.0, 47.3
PERIGEE_H = 100e3                     # the Karman line: where the air starts to grab hard enough

def g_alt(): return GM / r0 ** 2
def v_circ(): return math.sqrt(GM / r0)
def period(): return 2 * math.pi * math.sqrt(r0 ** 3 / GM)
def laps_day(): return 86400 / period()
def fall_1s(): return 0.5 * g_alt()                      # metres fallen in the first second
def curve_1s(): x = v_circ(); return r0 - math.sqrt(r0 ** 2 - x ** 2)   # how far the Earth's surface drops away over 1 s of flight
def drift(dv=1.0):
    """Coin thrown backward at dv: how much lower on the far side (km) and how far ahead after one lap (km), exact two-body."""
    v = v_circ() - dv; a = 1 / (2 / r0 - v * v / GM); rp = 2 * a - r0
    Tc = 2 * math.pi * math.sqrt(a ** 3 / GM)
    return (r0 - rp) / 1e3, (period() - Tc) * v_circ() / 1e3, period() - Tc
def deorbit_dv(hp=PERIGEE_H):
    rp = R + hp; a = (r0 + rp) / 2
    return v_circ() - math.sqrt(GM * (2 / r0 - 1 / a))
def fall_time(hp=PERIGEE_H):
    a = (r0 + R + hp) / 2; return math.pi * math.sqrt(a ** 3 / GM)
def v_perigee(hp=PERIGEE_H):
    rp = R + hp; a = (r0 + rp) / 2; return math.sqrt(GM * (2 / rp - 1 / a))
def ke(v=None): v = v_circ() if v is None else v; return 0.5 * COIN_KG * v * v
def melt_per_kg(c, tm, lf): return c * 1000 * (tm - 20) + lf * 1000
MELT_CU = melt_per_kg(0.385, 1085, 205)
def car_kmh(m=1000): return math.sqrt(2 * ke() / m) * 3.6

def hav(lat1, lon1, lat2, lon2):
    p1, p2, dl = math.radians(lat1), math.radians(lat2), math.radians(lon2 - lon1)
    return 2 * R * math.asin(math.sqrt(math.sin((p2 - p1) / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(dl / 2) ** 2)) / 1e3

def sim(x, y, vx, vy, t_end, stop=None, dt=0.5):
    """Velocity Verlet around a point-mass Earth."""
    t = 0.0; r = math.hypot(x, y); ax, ay = -GM * x / r ** 3, -GM * y / r ** 3
    while t < t_end:
        x += vx * dt + 0.5 * ax * dt * dt; y += vy * dt + 0.5 * ay * dt * dt
        r = math.hypot(x, y); nx, ny = -GM * x / r ** 3, -GM * y / r ** 3
        vx += 0.5 * (ax + nx) * dt; vy += 0.5 * (ay + ny) * dt; ax, ay = nx, ny; t += dt
        if stop and stop(x, y, vx, vy, t): break
    return x, y, vx, vy, t

if __name__ == "__main__":
    v = v_circ(); T = period()
    # 1. height: 420 km; compare Amsterdam (52.3676 N, 4.9041 E) - Paris (48.8566 N, 2.3522 E)
    print(f"height {H / 1e3:.0f} km | Amsterdam-Paris great circle {hav(52.3676, 4.9041, 48.8566, 2.3522):.0f} km; Earth radius / height = {R / H:.1f}")
    # 2. gravity: GM/r^2 and g0 (R/r)^2
    print(f"gravity {g_alt():.3f} m/s2 = {g_alt() / G0 * 100:.1f}% | g0 (R/r)^2 {G0 * (R / r0) ** 2:.3f} = {(R / r0) ** 2 * 100:.1f}%;"
          f" a 70 kg astronaut 'weighs' {70 * g_alt() / G0:.0f} kg there")
    # 3. speed: sqrt(GM/r) and sqrt(g r) with g from g0 (R/r)^2
    print(f"speed {v:.1f} m/s = {v * 3.6:,.0f} km/h | sqrt(g r) {math.sqrt(G0 * (R / r0) ** 2 * r0):.1f} m/s;"
          f" x bullet {v / BULLET:.1f}, x airliner {v * 3.6 / PLANE_KMH:.1f}; Amsterdam-Paris in {hav(52.3676, 4.9041, 48.8566, 2.3522) * 1e3 / v:.0f} s")
    # 4. the first second: falls 1/2 g t^2; the Earth curves away over v*1 s by r - sqrt(r^2 - x^2) (and x^2/2r)
    print(f"1 s: falls {fall_1s():.2f} m | flies {v / 1e3:.2f} km sideways, the ground curves away {curve_1s():.2f} m (x^2/2r {v * v / 2 / r0:.2f} m)")
    # 5. period: Kepler and a simulated lap (time to come back to the start angle)
    xs, ys, *_ , ts = sim(r0, 0, 0, v, 7000, stop=lambda x, y, vx, vy, t: t > T / 2 and y >= 0 and x > 0, dt=0.05)  # back past the start
    print(f"period {T / 60:.2f} min (Kepler) | simulation {ts / 60:.2f} min; 2 pi r / v {2 * math.pi * r0 / v / 60:.2f} min;"
          f" laps a day {laps_day():.2f}; 16 sunrises")
    # 6. thrown backward at 1 m/s: exact orbit vs simulation of coin and station side by side
    dlow, dahead, dt_ = drift(1.0)
    xc, yc, *_ = sim(r0, 0, 0, v - 1.0, T, dt=0.05); xi, yi, *_ = sim(r0, 0, 0, v, T, dt=0.05)
    ang = math.atan2(yc, xc) - math.atan2(yi, xi)
    half = sim(r0, 0, 0, v - 1.0, T / 2, dt=0.05)
    print(f"1 m/s back: {dlow:.2f} km lower on the far side, lap {dt_:.2f} s shorter, {dahead:.1f} km ahead after one lap"
          f" | simulation: {(r0 - math.hypot(half[0], half[1])) / 1e3:.2f} km lower half a lap on, {ang * r0 / 1e3:.1f} km ahead after one lap;"
          f" small-dv formulas 4r dv/v = {4 * r0 / v / 1e3:.2f} km, 3 T dv = {3 * T / 1e3:.1f} km")
    # 7. to bring it down: vis-viva Hohmann-like burn to a 100 km perigee; small-dv check v dr/(4r); and simulation
    dv = deorbit_dv()
    def low(x, y, vx, vy, t): return math.hypot(x, y) < R + PERIGEE_H + 1 or (t > 100 and x * vx + y * vy > 0)
    xd, yd, vxd, vyd, td = sim(r0, 0, 0, v - dv, 9000, stop=low, dt=0.05)
    print(f"to 100 km: dv {dv:.1f} m/s = {dv * 3.6:.0f} km/h ({dv / PITCH:.1f}x fastest pitch) | small-dv {v * (H - PERIGEE_H) / (4 * r0):.1f} m/s;"
          f" fall time {fall_time() / 60:.1f} min (simulation {td / 60:.1f} min, lowest {(math.hypot(xd, yd) - R) / 1e3:.1f} km);"
          f" arrives {math.degrees(math.atan2(yd, xd)) % 360:.0f} deg round, at {v_perigee():.0f} m/s ({math.hypot(vxd, vyd):.0f})")
    for hp in (80e3, 50e3, 0): print(f"   perigee {hp / 1e3:.0f} km: dv {deorbit_dv(hp):.0f} m/s")
    # 8. energy of the coin vs melting: copper, iron, aluminium
    for nm, c, tm, lf in (("copper", 0.385, 1085, 205), ("iron", 0.449, 1538, 247), ("aluminium", 0.897, 660, 397)):
        m = melt_per_kg(c, tm, lf)
        print(f"   {nm}: melt {m / 1e3:.0f} kJ/kg -> {COIN_KG * m:.0f} J for the coin; KE at orbit / melt = {ke() / (COIN_KG * m):.0f}x,"
              f" at perigee {ke(v_perigee()) / (COIN_KG * m):.0f}x")
    print(f"KE {ke() / 1e3:.0f} kJ (1/2 m v^2) | per kg {0.5 * v * v / 1e6:.1f} MJ/kg x 7.5 g = {0.5 * v * v * COIN_KG / 1e3:.0f} kJ;"
          f" = a 1 t car at {car_kmh():.0f} km/h; boil copper (2,562 C, 4,730 J/g): {ke() / (COIN_KG * (385 * 2542 + 205e3 + 4.73e6)):.1f}x")
    # crude heating check: Sutton-Graves stagnation heating on the coin's face, exponential air (H 7.2 km), flat coin face-on
    rho0, Hs, k = 1.225, 7200.0, 1.7415e-4; A = math.pi * (COIN_D / 2) ** 2; Cd = 1.2; rn = COIN_D / 2
    x, y, vx, vy = xd, yd, vxd, vyd; Q = 0; qmax = 0; t = 0; dt = 0.002
    while math.hypot(x, y) > R and math.hypot(vx, vy) > 300 and t < 2000:
        r = math.hypot(x, y); h = r - R; rho = rho0 * math.exp(-h / Hs); s = math.hypot(vx, vy)
        q = k * math.sqrt(rho / rn) * s ** 3; qmax = max(qmax, q); Q += q * A * dt
        d = 0.5 * rho * s * s * Cd * A / COIN_KG
        vx += (-GM * x / r ** 3 - d * vx / s) * dt; vy += (-GM * y / r ** 3 - d * vy / s) * dt; x += vx * dt; y += vy * dt; t += dt
    print(f"heating check (crude): peak {qmax / 1e6:.1f} MW/m2 (a coin glowing at 1,085 C radiates ~{0.8 * 5.67e-8 * 1358 ** 4 / 1e3:.0f} kW/m2),"
          f" heat into one face {Q / 1e3:.0f} kJ vs {COIN_KG * MELT_CU / 1e3:.1f} kJ to melt; slowed below 300 m/s at {(math.hypot(x, y) - R) / 1e3:.0f} km")
