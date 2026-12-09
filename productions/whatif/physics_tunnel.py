"""What If 4: jump into a tunnel straight through the Earth (pole to pole, so no Coriolis push), no air, no friction.
Two Earths:
- uniform density (the textbook case): g grows linearly with r, so the fall is simple harmonic motion; one way takes
  pi*sqrt(R^3/GM) (closed form), checked with a step-by-step integration (velocity Verlet);
- the real Earth, density from PREM (Dziewonski & Anderson 1981, the Preliminary Reference Earth Model): g(r) = G M(r)/r^2
  with M(r) integrated from the density. The PREM mass is checked against NASA's GM/G and its moment of inertia
  against NASA's 0.3308 MR^2. Fall time two ways: the energy integral t = int dr / v(r) (closed-form v from the
  potential) and the same velocity Verlet integration; both give the times when the depths of each step are passed.
- a shallow straight tunnel London-Paris (a chord, not through the centre), integrated along the chord in PREM gravity:
  about the same 42 minutes as the uniform Earth (near the surface g is nearly constant, so the along-tunnel pull
  grows linearly with distance from the midpoint).
Values: NASA Earth fact sheet (GM, mean radius 6,371 km, I/MR^2 0.3308); G CODATA 2018 (NIST); PREM layer boundaries
(core-mantle boundary 3,480 km from the centre = 2,891 km deep). Kola Superdeep Borehole 12,262 m (deepest hole);
ISS altitude ~400 km (NASA)."""
import math
G = 6.67430e-11; GM = 3.986004418e14; R = 6.371e6; G0 = GM / R ** 2
CMB = 3.480e6  # core-mantle boundary radius (PREM)

# PREM density (g/cm^3) as polynomials in x = r / 6371 km, layer tops in km
PREM = [(1221.5, (13.0885, 0, -8.8381)), (3480.0, (12.5815, -1.2638, -3.6426, -5.5281)),
        (5701.0, (7.9565, -6.4761, 5.5283, -3.0807)), (5771.0, (5.3197, -1.4836)), (5971.0, (11.2494, -8.0298)),
        (6151.0, (7.1089, -3.8045)), (6346.6, (2.6910, 0.6924)), (6356.0, (2.900,)), (6368.0, (2.600,)), (6371.0, (1.020,))]

def rho(r):
    km = r / 1e3; x = r / R
    for top, c in PREM:
        if km <= top + 1e-9: return 1000 * sum(a * x ** i for i, a in enumerate(c))
    return 0.0

N = 64000
_RS = [R * i / N for i in range(N + 1)]
def _cum(f):
    out = [0.0]
    for i in range(N):  # Simpson on each step (midpoint value)
        a, b = _RS[i], _RS[i + 1]; m = (a + b) / 2
        out.append(out[-1] + (b - a) / 6 * (f(a) + 4 * f(m) + f(b)))
    return out
_M = _cum(lambda r: 4 * math.pi * r * r * rho(r))
M_PREM = _M[-1]
I_PREM = _cum(lambda r: 8 * math.pi / 3 * r ** 4 * rho(r))[-1]

def g_prem(r):
    r = abs(r)
    if r < 1: return 0.0
    i = min(N - 1, int(r / R * N)); f = (r - _RS[i]) / (_RS[i + 1] - _RS[i])
    return G * (_M[i] * (1 - f) + _M[i + 1] * f) / (r * r)

def g_uniform(r): return G0 * abs(r) / R

# potential difference from the surface: phi(r) = int_r^R g dr  (so v^2 = 2 phi)
_PHI = [0.0] * (N + 1)
for i in range(N - 1, -1, -1):
    a, b = _RS[i], _RS[i + 1]; _PHI[i] = _PHI[i + 1] + (b - a) / 6 * (g_prem(a) + 4 * g_prem((a + b) / 2) + g_prem(b))
def v_prem(r):
    i = min(N - 1, int(r / R * N)); f = (r - _RS[i]) / (_RS[i + 1] - _RS[i])
    return math.sqrt(max(0.0, 2 * (_PHI[i] * (1 - f) + _PHI[i + 1] * f)))

def t_energy(depth, model="prem"):
    """Time to fall from the surface to a depth, t = int dr / v. Near the start v ~ sqrt(2 g0 s): substitute s = u^2."""
    if model == "uniform":
        # x(t) = R cos(w t): depth = R (1 - cos w t)
        w = math.sqrt(G0 / R); return math.acos(1 - depth / R) / w
    n = 200000; t = 0.0; U = math.sqrt(depth)
    for k in range(n):  # s = u^2, ds = 2u du, midpoint rule in u
        u = (k + 0.5) * U / n; s = u * u; r = R - s
        v = v_prem(r) if r > 0 else v_prem(-r)
        t += 2 * u / v * (U / n)
    return t

def fall_numeric(g, marks, dt=0.02):
    """Velocity Verlet along the tunnel; returns {depth: (time, speed)} at each mark, and the time to the far side."""
    x, v, t = R, 0.0, 0.0
    acc = lambda x: -math.copysign(g(x), x)
    a = acc(x); out = {}; todo = sorted(marks)
    while True:
        x += v * dt + 0.5 * a * dt * dt; na = acc(x); v += 0.5 * (a + na) * dt; a = na; t += dt
        while todo and R - x >= todo[0]:
            out[todo.pop(0)] = (t, abs(v))
        if v > 0 and t > 10:  # turned round at the far side
            return out, t - dt / 2, x

def chord_time(d_surface):
    """Straight tunnel between two points d_surface apart on the ground (along the surface). Integrate the motion along
    the chord with the PREM pull; time from one end to the other."""
    th = d_surface / R / 2; half = R * math.sin(th); h = R * math.cos(th)  # half-length, distance of the chord from the centre
    s, v, t, dt = -half, 0.0, 0.0, 0.05
    acc = lambda s: -g_prem(math.hypot(s, h)) * s / math.hypot(s, h)
    a = acc(s)
    while True:
        s += v * dt + 0.5 * a * dt * dt; na = acc(s); v += 0.5 * (a + na) * dt; a = na; t += dt
        if v < 0: return t - dt / 2, 2 * half, R - h

def haversine(a, b):
    (la1, lo1), (la2, lo2) = [(math.radians(p), math.radians(q)) for p, q in (a, b)]
    h = math.sin((la2 - la1) / 2) ** 2 + math.cos(la1) * math.cos(la2) * math.sin((lo2 - lo1) / 2) ** 2
    return 2 * R * math.asin(math.sqrt(h))
LONDON, PARIS = (51.5074, -0.1278), (48.8566, 2.3522)

# the step marks (depth in m)
DEPTH_1MIN = None
def steps():
    out = {}
    out["t_through_uniform"] = math.pi * math.sqrt(R ** 3 / GM)
    out["v_max_uniform"] = math.sqrt(G0 * R)
    out["t_through_prem"] = 2 * t_energy(R)
    out["v_max_prem"] = v_prem(0.0)
    out["t_cmb"] = t_energy(R - CMB); out["v_cmb"] = v_prem(CMB); out["g_cmb"] = g_prem(CMB)
    return out

if __name__ == "__main__":
    print(f"PREM mass {M_PREM:.4e} kg vs NASA GM/G {GM / G:.4e} ({(M_PREM / (GM / G) - 1) * 100:+.2f}%)")
    print(f"PREM I/MR^2 {I_PREM / (M_PREM * R * R):.4f} (NASA 0.3308)")
    print(f"surface g (PREM) {g_prem(R):.3f}, g0=GM/R^2 {G0:.3f}; max g {max(g_prem(r) for r in _RS[1:]):.3f} at "
          f"{max(_RS[1:], key=g_prem) / 1e3:.0f} km radius; g at CMB {g_prem(CMB):.3f}")
    s = steps()
    print(f"uniform: one way {s['t_through_uniform'] / 60:.2f} min, v_max {s['v_max_uniform'] * 3.6:,.0f} km/h")
    print(f"PREM (energy integral): one way {s['t_through_prem'] / 60:.2f} min, v_max {s['v_max_prem'] * 3.6:,.0f} km/h")
    marks = [12262, 400e3, R - CMB, R]
    for name, g in (("uniform", g_uniform), ("prem", g_prem)):
        out, tt, xend = fall_numeric(g, marks)
        print(f"{name} Verlet: far side at {tt / 60:.2f} min (ends {abs(xend) / 1e3:.1f} km from centre)")
        for m in marks:
            te = t_energy(m, name)
            print(f"   depth {m / 1e3:8.1f} km: t {out[m][0] / 60:7.3f} min (energy integral {te / 60:7.3f}), v {out[m][1] * 3.6:9,.0f} km/h")
    # depth and speed after one minute and five minutes (PREM), two ways: Verlet and inverting the energy integral
    for T in (60, 300):
        x, v, t, dt = R, 0.0, 0.0, 0.001
        a = -g_prem(x)
        while t < T - 1e-9:
            x += v * dt + 0.5 * a * dt * dt; na = -math.copysign(g_prem(x), x); v += 0.5 * (a + na) * dt; a = na; t += dt
        lo, hi = 0, R
        for _ in range(60):
            mid = (lo + hi) / 2
            if t_energy(mid) < T: lo = mid
            else: hi = mid
        print(f"after {T} s: depth {(R - x) / 1e3:.2f} km (energy integral {lo / 1e3:.2f}), v {abs(v) * 3.6:,.0f} km/h "
              f"(sqrt(2 phi) {v_prem(R - lo) * 3.6:,.0f}); flat-Earth 1/2 g t^2 {0.5 * G0 * T * T / 1e3:.2f} km")
    d = haversine(LONDON, PARIS); tc, L, deep = chord_time(d)
    print(f"London-Paris: {d / 1e3:.0f} km on the ground, tunnel {L / 1e3:.0f} km long, {deep / 1e3:.1f} km deep at the middle, "
          f"{tc / 60:.2f} min (PREM, along the chord); uniform formula {s['t_through_uniform'] / 60:.2f} min")
    for dd in (1000e3, 5000e3, 10000e3):
        print(f"   chord {dd / 1e3:.0f} km on the ground: {chord_time(dd)[0] / 60:.2f} min")
    print(f"tunnel length {2 * R / 1e3:,.0f} km; a jet at 900 km/h: {2 * R / 1e3 / 900:.1f} h")
    print(f"half a low orbit at the surface: {math.pi * math.sqrt(R ** 3 / GM) / 60:.2f} min")
