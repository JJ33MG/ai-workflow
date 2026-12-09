"""What If 9: the Earth twice as wide, made of the same stuff (same mean density). Every number two ways.
- surface gravity: (1) g = (4/3) pi G rho R, so 2x; (2) mass from density and volume, M = rho (4/3) pi (2R)^3 = 8 M,
  then GM/(2R)^2;
- your weight: a 70 kg person on a bathroom scale (it shows m g / g_today);
- a jump with the same take-off speed (0.5 m today): v0^2/2g, and energy with inverse-square gravity (as physics_jump.py);
- a ball thrown at 50 km/h at 45 degrees, no air: range v^2/g, and a step-by-step simulation;
- a drop from 10 m: impact speed sqrt(2 g h) and the simulation;
- the horizon for eyes 1.7 m up: sqrt(2Rh + h^2) (straight line), and the arc along the ground R acos(R/(R+h));
- orbital speed at the surface sqrt(GM/R) and sqrt(gR); escape speed sqrt(2GM/R);
- rocket to a low orbit, ideal (no air, no gravity losses): Tsiolkovsky mass ratio exp(dv/ve) with ve = 4.4 km/s
  (hydrogen/oxygen, the RS-25's vacuum Isp of 452 s), and the same by burning the rocket step by step.
Values: NASA Earth fact sheet (GM 3.986004e14 m3/s2, mean radius 6,371 km, mean density 5,513 kg/m3); G from CODATA
2018 (NIST); g0 9.80665 (NIST); RS-25 Isp 452.3 s in vacuum (NASA)."""
import math
G = 6.67430e-11; GM = 3.986004418e14; R = 6.371e6; G0 = 9.80665
RHO = GM / G / (4 / 3 * math.pi * R ** 3)   # 5,513 kg/m3
VE = 452.3 * G0

def g1(k): return 4 / 3 * math.pi * G * RHO * (k * R)
def g2(k): M = RHO * 4 / 3 * math.pi * (k * R) ** 3; return G * M / (k * R) ** 2
V_JUMP = math.sqrt(2 * g1(1) * 0.5)
def jump(k): return V_JUMP ** 2 / (2 * g1(k))
def jump2(k):
    GMk = g2(k) * (k * R) ** 2; Rk = k * R; ve2 = 2 * GMk / Rk
    return Rk * V_JUMP ** 2 / (ve2 - V_JUMP ** 2)
def throw(k, kmh=50): return (kmh / 3.6) ** 2 / g1(k)
def throw2(k, kmh=50, dt=1e-5):
    v = kmh / 3.6; x = y = 0.0; vx = vy = v / math.sqrt(2); gg = g2(k)
    while True:
        x += vx * dt; vy -= gg * dt / 2; y += vy * dt; vy -= gg * dt / 2
        if y < 0: return x - vx * (-y / vy) if vy else x
def drop(k, h=10): return math.sqrt(2 * g1(k) * h)
def drop2(k, h=10, dt=1e-6):
    y, v, gg = h, 0.0, g2(k)
    while y > 0: v += gg * dt; y -= v * dt
    return v
def horizon(k, h=1.7): Rk = k * R; return math.sqrt(2 * Rk * h + h * h)
def horizon2(k, h=1.7): Rk = k * R; return Rk * math.acos(Rk / (Rk + h))
def v_orbit(k): return math.sqrt(g2(k) * (k * R) ** 2 / (k * R))
def v_orbit2(k): return math.sqrt(g1(k) * k * R)
def v_esc(k): return math.sqrt(2) * v_orbit(k)
def mass_ratio(dv): return math.exp(dv / VE)
def mass_ratio2(dv, steps=200000):
    """Burn a rocket of 1 kg payload+structure in tiny steps: each burnt bit dm gives dv = ve dm / m. Find start mass."""
    lo, hi = 1.0, 1e4
    for _ in range(60):
        m0 = (lo + hi) / 2; m = m0; v = 0.0; dm = (m0 - 1) / steps
        for _ in range(steps): v += VE * dm / (m - dm / 2); m -= dm
        lo, hi = (m0, hi) if v < dv else (lo, m0)
    return m0

if __name__ == "__main__":
    print(f"density {RHO:.0f} kg/m3")
    for k in (1, 2):
        print(f"--- {k}x as wide: g {g1(k):.3f} ({g2(k):.3f}) m/s2; 70 kg reads {70 * g1(k) / g1(1):.0f} kg")
        print(f"jump {jump(k):.3f} m ({jump2(k):.3f}), hang {2 * V_JUMP / g1(k):.2f} s;  throw 50 km/h {throw(k):.2f} m ({throw2(k):.2f})")
        print(f"drop 10 m: {drop(k) * 3.6:.1f} km/h ({drop2(k) * 3.6:.1f});  horizon {horizon(k) / 1e3:.2f} km ({horizon2(k) / 1e3:.2f})")
        vo = v_orbit(k)
        print(f"orbit speed {vo / 1e3:.2f} km/s ({v_orbit2(k) / 1e3:.2f}); escape {v_esc(k) / 1e3:.2f} km/s")
        print(f"ideal rocket to orbit: mass ratio {mass_ratio(vo):.2f} ({mass_ratio2(vo, 20000):.2f}) -> fuel {100 * (1 - 1 / mass_ratio(vo)):.1f}% of lift-off mass, {mass_ratio(vo) - 1:.1f} kg fuel per kg of rocket+payload")
