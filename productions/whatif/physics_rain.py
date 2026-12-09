"""What If 6: a raindrop as big as a car (4 m across, the length of a small car), falling from a cloud 2 km up.
Real drops (up to ~6 mm; bigger ones break up): fall speed from Gunn & Kinzer's 1949 measurements, checked with the fit
of Atlas, Srivastava & Sekhon (1973), v = 9.65 - 10.3 exp(-0.6 D[mm]) m/s.
Pretend drops (a ball of water that somehow keeps its round shape): force balance weight = drag,
v_t = sqrt(4 D rho_w g / (3 rho_air Cd)), Cd 0.47 (a smooth ball below the drag crisis; with Cd 0.2 the big ones fall a
little faster, see below). Speed when it hits after 2 km, two ways: the closed form for quadratic drag in constant air,
v = v_t sqrt(1 - exp(-2 g h / v_t^2)), and an RK4 integration with air density changing with height (ISA).
Break-up, two criteria: the Weber number We = rho_air v^2 D / sigma (air pressure against surface tension) and the Bond
number Bo = rho_w g D^2 / sigma (weight against surface tension), each compared with a real 6 mm drop that is just
breaking up. Number of ordinary 2 mm drops in it: volume ratio, and (D/d)^3.
Values: g 9.80665 (NIST standard gravity), water 1000 kg/m^3, air ISA sea level 1.225 kg/m^3, sigma 0.0728 N/m (water
at 20 C), TNT 4.184 MJ/kg (NIST), largest hailstone 20.3 cm (Vivian, SD, 2010, NOAA), UN world population ~8.2 billion."""
import math
g = 9.80665; RHO_W = 1000.0; RHO_A = 1.225; SIGMA = 0.0728; CD = 0.47; H_CLOUD = 2000.0
GK = {0.5: 2.06, 1.0: 4.03, 1.5: 5.33, 2.0: 6.49, 3.0: 8.06, 4.0: 8.83, 5.0: 9.09, 5.8: 9.17}  # Gunn & Kinzer, mm -> m/s

def atlas(d_mm): return 9.65 - 10.3 * math.exp(-0.6 * d_mm)
def gk(d_mm):
    ks = sorted(GK)
    for a, b in zip(ks, ks[1:]):
        if a <= d_mm <= b: return GK[a] + (GK[b] - GK[a]) * (d_mm - a) / (b - a)
    return GK[ks[-1]]
def mass(D): return RHO_W * math.pi / 6 * D ** 3
def vt(D, cd=CD, rho=RHO_A): return math.sqrt(4 * D * RHO_W * g / (3 * rho * cd))
def hit_closed(D, h=H_CLOUD, cd=CD):
    v = vt(D, cd); return v * math.sqrt(1 - math.exp(-2 * g * h / v ** 2))
def isa_rho(z):
    T = 288.15 - 0.0065 * z; return 1.225 * (T / 288.15) ** 4.2559
def hit_rk4(D, h=H_CLOUD, cd=CD, dt=0.001):
    """Falling from rest at height h; drag uses the air density at the current height (ISA). Returns speed, time."""
    m = mass(D); A = math.pi * D * D / 4
    def acc(z, v): return -g + 0.5 * isa_rho(z) * cd * A * v * v / m  # v is downward speed (positive): drag up
    z, v, t = h, 0.0, 0.0
    f = lambda z, v: (-v, g - 0.5 * isa_rho(z) * cd * A * v * v / m)
    while z > 0:
        k1 = f(z, v); k2 = f(z + dt / 2 * k1[0], v + dt / 2 * k1[1]); k3 = f(z + dt / 2 * k2[0], v + dt / 2 * k2[1]); k4 = f(z + dt * k3[0], v + dt * k3[1])
        z += dt / 6 * (k1[0] + 2 * k2[0] + 2 * k3[0] + k4[0]); v += dt / 6 * (k1[1] + 2 * k2[1] + 2 * k3[1] + k4[1]); t += dt
    return v, t
def weber(D, v): return RHO_A * v * v * D / SIGMA
def bond(D): return RHO_W * g * D * D / SIGMA

SIZES = [(0.002, "2 mm"), (0.006, "6 mm"), (0.203, "20 cm"), (1.0, "1 m"), (4.0, "4 m")]

if __name__ == "__main__":
    for d in (1, 2, 4, 5.8):
        print(f"real {d} mm: Gunn-Kinzer {gk(d):.2f} m/s, Atlas fit {atlas(d):.2f} m/s = {gk(d) * 3.6:.0f} km/h")
    for D, lab in SIZES[2:]:
        vc = hit_closed(D); vr, tr = hit_rk4(D)
        print(f"{lab:>6}: mass {mass(D):,.1f} kg, terminal {vt(D):6.1f} m/s = {vt(D) * 3.6:5.0f} km/h; hits after 2 km at "
              f"{vc * 3.6:5.0f} km/h (RK4 with ISA air {vr * 3.6:5.0f} km/h, {tr:.1f} s); Cd 0.2: {hit_closed(D, cd=0.2) * 3.6:.0f} km/h")
    print(f"no air from 2 km: {math.sqrt(2 * g * H_CLOUD) * 3.6:.0f} km/h")
    D = 4.0; v, _ = hit_rk4(D); E = 0.5 * mass(D) * v * v
    print(f"4 m drop: {mass(D) / 1e3:.1f} t, energy {E:.3e} J = {E / 4.184e6:.0f} kg TNT")
    we6 = weber(0.006, gk(5.8)); bo6 = bond(0.006)
    print(f"6 mm drop: We {we6:.1f}, Bo {bo6:.2f}; 4 m drop at impact: We {weber(D, v):.3e} ({weber(D, v) / we6:,.0f}x), Bo {bond(D):.3e} ({bond(D) / bo6:,.0f}x)")
    print(f"capillary length {math.sqrt(SIGMA / (RHO_W * g)) * 1e3:.2f} mm")
    n1 = mass(D) / mass(0.002); n2 = (D / 0.002) ** 3
    print(f"2 mm drops in it: {n1:.3e} (ratio of cubes {n2:.3e})")
    for D_, lab in SIZES:
        print(f"   {lab}: speed ratio to 1 m drop {math.sqrt(D_ / 1.0):.2f}")
